# API REFERENCE — Mini-OMS GAS Functions

> Tài liệu tất cả functions expose qua `google.script.run` từ WebApp.html.  
> Tất cả functions đều return `{ data, error }`.

---

## Convention

```javascript
// Return structure — BẮT BUỘC mọi function
{ data: <result|null>, error: <string|null> }

// Frontend gọi qua helper
callGAS('functionName', params, { onSuccess, onError, onFinally });

// Nếu error !== null → frontend hiện error message
// Không bao giờ throw, không bao giờ return undefined
```

---

## Settings API

### `setupWorkingSheet(urlOrId)`

Tạo working copy từ Google Sheet gốc.

| | |
|---|---|
| **Input** | `String` — URL hoặc Spreadsheet ID |
| **Success** | `{ id: String, url: String, name: String }` |
| **Errors** | "Không thể truy cập sheet. Kiểm tra quyền chia sẻ." |

```javascript
// Ví dụ
callGAS('setupWorkingSheet', 'https://docs.google.com/spreadsheets/d/1abc.../', {
  onSuccess: r => showSuccess('Sheet ready: ' + r.data.name),
  onError: err => showError(err)
});
```

### `getSettings()`

Lấy cấu hình hiện tại.

| | |
|---|---|
| **Input** | none |
| **Success** | `{ spreadsheetId, spreadsheetName, spreadsheetUrl, userRole }` |

---

## Brand API

### `getBrands()`

Lấy tất cả brands active.

| | |
|---|---|
| **Input** | none |
| **Success** | `[{ brandCode, brandName, partnerCode, maKho, bizType }]` |

### `createBrand(params)`

Tạo brand mới. **Admin only.**

| | |
|---|---|
| **Input** | `{ brandCode, brandName, partnerCode, maKho, bizType }` |
| **Success** | `{ brandCode }` |
| **Errors** | "Chức năng này yêu cầu quyền Admin", "Brand code đã tồn tại" |

### `toggleBrandActive(brandCode)`

Bật/tắt brand. **Admin only.**

| | |
|---|---|
| **Input** | `String` brandCode |
| **Success** | `{ brandCode, active: 'YES'|'NO' }` |

---

## Profile API

### `getProfiles(brandCode)`

Lấy profiles của brand.

| | |
|---|---|
| **Input** | `String` brandCode |
| **Success** | `[{ profileName, version, mappingCount }]` |

### `detectSchemaDiff(params)`

So sánh CSV headers với mapping hiện tại.

| | |
|---|---|
| **Input** | `{ brandCode, profileName, csvText }` |
| **Success** | `{ matched: [], added: [], removed: [], fuzzy: [{ incoming, existing, score }] }` |
| **Notes** | `removed.length > 0` → phải update mapping trước khi import |

```javascript
// Ví dụ call
callGAS('detectSchemaDiff', { brandCode: 'ALL', profileName: 'LadiPage', csvText }, {
  onSuccess: diff => {
    if (diff.data.removed.length > 0) {
      showBlockError('Thiếu cột bắt buộc: ' + diff.data.removed.join(', '));
    } else {
      renderDiffBanner(diff.data);
    }
  }
});
```

---

## Import API

### `importLeadsBatch(params)`

Import CSV vào Data_Leads.

| | |
|---|---|
| **Input** | `{ csvText: String, brandCode: String, profileName: String }` |
| **Success** | `{ count: Number, batchId: String, warnings: [] }` |
| **Errors** | "Brand không tồn tại", "Profile không tồn tại", "File CSV trống", "File quá lớn (max 5MB)" |
| **Notes** | Tự động parse product + address + phone |

```javascript
// Success response ví dụ:
{
  data: {
    count: 47,
    batchId: 'ALL_LadiPage_20260416T103045',
    warnings: [
      'Row 3: Không parse được COD',
      'Row 12: Address confidence NONE'
    ]
  },
  error: null
}
```

### `rollbackBatch(batchId)`

Xóa toàn bộ rows với batchId. **Admin only.**

| | |
|---|---|
| **Input** | `String` batchId |
| **Success** | `{ deleted: Number }` |

---

## Leads API

### `getLeadsPage(params)`

Lấy leads theo trang, scoped theo brand + status.

| | |
|---|---|
| **Input** | `{ brandCode: String, status?: String, search?: String, page?: Number, pageSize?: Number }` |
| **Success** | `{ data: rows[][], headers: String[], total: Number, page: Number, pageSize: Number }` |
| **Defaults** | `page=1, pageSize=100` |

```javascript
// Ví dụ
callGAS('getLeadsPage', {
  brandCode: 'ALL',
  status: 'NEW',
  page: 1,
  pageSize: 100
}, { onSuccess: r => renderLeads(r.data.data, r.data.headers) });
```

### `getLeadById(leadId)`

Lấy 1 lead đầy đủ thông tin.

| | |
|---|---|
| **Input** | `String` leadId |
| **Success** | `{ lead: Object, headers: String[] }` |

### `updateLeadStatus(params)`

Cập nhật status + các fields kèm theo.

| | |
|---|---|
| **Input** | `{ leadId, status, failReason?, failNote?, packingNote?, colorCode?, qty?, phone?, sale? }` |
| **Success** | `{ leadId, newStatus, updatedAt }` |
| **Errors** | "Transition không hợp lệ", "Thiếu màu sắc", "Thiếu địa chỉ tỉnh/TP", "Phải chọn lý do thất bại" |

```javascript
// Chốt đơn
callGAS('updateLeadStatus', {
  leadId:      'LEAD_1713245678123',
  status:      'CONFIRMED',
  colorCode:   'OR',
  packingNote: 'Bọc bong bóng, dán kín',
  sale:        'sale1@gmail.com'
}, { onSuccess: r => updateRowInTable(r.data) });

// Thất bại
callGAS('updateLeadStatus', {
  leadId:     'LEAD_1713245679999',
  status:     'FAILED',
  failReason: 'OTHER',
  failNote:   'Khách đã mua ở chỗ khác'
}, { onSuccess: r => updateRowInTable(r.data) });
```

### `getStatusLog(leadId)`

Lấy lịch sử status của lead.

| | |
|---|---|
| **Input** | `String` leadId |
| **Success** | `[{ status, by, at, note }]` |

---

## Export API

### `exportOrders(params)`

Xuất CSV 50 cột cho các orders đã chọn.

| | |
|---|---|
| **Input** | `{ leadIds: String[], brandCode: String }` |
| **Success** | `{ csvContent: String, filename: String, count: Number }` |
| **Notes** | Tự động đánh dấu `_Exported` timestamp |

```javascript
callGAS('exportOrders', {
  leadIds: selectedLeadIds,
  brandCode: 'ALL'
}, {
  onSuccess: r => {
    triggerDownload(r.data.csvContent, r.data.filename);
    // filename: 'ALL_export_20260416_103045.csv'
  }
});

// Frontend trigger download
function triggerDownload(content, filename) {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
```

---

## Product Catalog API

### `getMasterProducts(brandCode)`

Lấy danh sách SKU của brand.

| | |
|---|---|
| **Input** | `String` brandCode |
| **Success** | `[{ sku, productName, modelCode, colorKeywords, size, price }]` |

### `importMasterProducts(params)`

Import product catalog từ CSV. **Admin only.**

| | |
|---|---|
| **Input** | `{ csvText, brandCode, replace?: Boolean }` |
| **Success** | `{ imported, skipped, errors }` |

---

## Dashboard API

### `getDashboardStats(brandCode)`

Thống kê tổng quan.

| | |
|---|---|
| **Input** | `String` brandCode |
| **Success** | `{ total, confirmed, failed, confirmRate, recent: [] }` |

```javascript
// Success response
{
  data: {
    total: 142,
    confirmed: 89,
    failed: 23,
    confirmRate: 79.5,
    recent: [
      { leadId, name, status, updatedAt }
    ]
  }
}
```

---

## Error Codes

| Message | Nguyên nhân |
|---------|------------|
| "Chưa cấu hình Spreadsheet. Vào Cài Đặt..." | PropertiesService thiếu SPREADSHEET_ID |
| "Chức năng này yêu cầu quyền Admin" | User role là SALE, action cần ADMIN |
| "Brand không tồn tại hoặc không active" | brandCode sai hoặc inactive |
| "Profile không tồn tại" | Chưa tạo mapping cho Brand × Profile |
| "Transition không hợp lệ" | VD: cố chuyển CONFIRMED → CALL_1 |
| "Thiếu màu sắc" | SKU cần màu nhưng colorCode null |
| "Thiếu địa chỉ tỉnh/TP" | _province trống |
| "Phải chọn lý do thất bại" | FAILED nhưng failReason trống |
| "File quá lớn (max 5MB)" | csvText > 5MB |
| "leadId không hợp lệ" | leadId không phải string hoặc rỗng |
| "Có lỗi xảy ra. Thử lại hoặc liên hệ Admin." | Lỗi chung không xác định |
