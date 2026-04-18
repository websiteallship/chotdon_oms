---
name: 04-security-rules
description: "Security rules cho Mini-OMS: bảo vệ Google Sheets, không lộ Spreadsheet ID, validate input, access control đơn giản, logging an toàn."
type: rule
scope: security
---

# Security Rules — Mini-OMS

## 1. Spreadsheet ID — Không bao giờ hardcode

```javascript
// ❌ TUYỆT ĐỐI KHÔNG
const SPREADSHEET_ID = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';

// ✅ LUÔN lấy từ PropertiesService
function getSpreadsheetId() {
  const id = PropertiesService.getScriptProperties()
    .getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Chưa cấu hình Spreadsheet. Vào Cài Đặt → paste link sheet.');
  return id;
}
```

**Lý do:** Script có thể bị share, SpreadsheetID trong source code = bất kỳ ai có access script đều đọc được data.

## 2. Không sửa file gốc — Clone bắt buộc

```javascript
// ✅ ĐÚNG: Luôn làm việc trên clone
function initWorkingSheet(sourceUrl) {
  const sourceId = _extractId(sourceUrl);
  
  // Verify source exists và readable
  try {
    SpreadsheetApp.openById(sourceId).getName();
  } catch(e) {
    throw new Error('Không thể truy cập sheet. Kiểm tra quyền chia sẻ.');
  }
  
  // Clone
  const source = SpreadsheetApp.openById(sourceId);
  const clone  = source.copy('[OMS-WORK] ' + source.getName());
  
  // Save clone ID, NOT source ID
  PropertiesService.getScriptProperties()
    .setProperty('SPREADSHEET_ID', clone.getId());
  
  return clone.getUrl();
}
```

**Checklist:**
- [ ] Không có `setValues()` trên sheet lấy từ URL gốc user paste
- [ ] Clone ID được save, source ID không được persist

## 3. Input Validation — Tất cả input từ Frontend

```javascript
// Frontend → GAS qua google.script.run → phải validate ở GAS

function updateLeadStatus(params) {
  // Validate types
  if (typeof params.leadId !== 'string' || !params.leadId) {
    return { data: null, error: 'leadId không hợp lệ' };
  }
  if (!['NEW','CALL_1','CALL_2','CALL_3','CONFIRMED','FAILED']
      .includes(params.status)) {
    return { data: null, error: 'Status không hợp lệ: ' + params.status };
  }
  if (params.status === 'FAILED' && !params.failReason) {
    return { data: null, error: 'Phải chọn lý do thất bại' };
  }
  
  // Proceed
  return _doUpdateStatus(params);
}
```

### CSV Import Validation

```javascript
function parseCsvImport(csvText, brandCode, profileName) {
  // Kiểm tra kích thước
  if (!csvText || csvText.length === 0) {
    return { data: null, error: 'File CSV trống' };
  }
  if (csvText.length > 5 * 1024 * 1024) { // 5MB
    return { data: null, error: 'File quá lớn (tối đa 5MB)' };
  }
  
  // Kiểm tra brandCode hợp lệ
  const validBrands = _getActiveBrands();
  if (!validBrands.includes(brandCode)) {
    return { data: null, error: 'Brand không hợp lệ: ' + brandCode };
  }
  
  // Proceed
  return _doImport(csvText, brandCode, profileName);
}
```

## 4. Access Control (Phân quyền đơn giản)

```javascript
// Roles: ADMIN (full access) | SALE (chỉ chốt đơn)
// Lưu trong PropertiesService: USER_ROLES = JSON array

function getCurrentUserRole() {
  const email = Session.getActiveUser().getEmail();
  const rolesJson = PropertiesService.getScriptProperties()
    .getProperty('USER_ROLES') || '{}';
  const roles = JSON.parse(rolesJson);
  return roles[email] || 'SALE'; // default SALE
}

function requireAdmin() {
  if (getCurrentUserRole() !== 'ADMIN') {
    throw new Error('Chức năng này yêu cầu quyền Admin');
  }
}

// Các function yêu cầu ADMIN
function deleteAllLeads() {
  requireAdmin();
  // ...
}

function updateConfigMapping(params) {
  requireAdmin();
  // ...
}

function setupWorkingSheet(url) {
  requireAdmin();
  // ...
}
```

**Các action cần ADMIN:**
- Setup/thay Spreadsheet
- Import/xóa Master_Product
- Thay đổi Config_Mapping
- Xóa batch leads/orders

**Các action SALE có thể làm:**
- Xem leads (scoped by Brand assign)
- Cập nhật status (CALL_1 → CALL_2 → ...)
- Chốt đơn (CONFIRMED)
- Export CSV của đơn mình phụ trách

## 5. Logging — Không log dữ liệu nhạy cảm

```javascript
// ❌ KHÔNG log thông tin khách hàng raw
console.log('Processing lead:', row); // row chứa tên, SĐT, địa chỉ

// ✅ Log structure, không log content
console.log('[importLeads] Processing row:', { rowIndex: i, brand: brandCode, profile: profileName });

// ❌ KHÔNG log spreadsheet ID trong production
console.log('Using sheet:', spreadsheetId);

// ✅ Chỉ log partial ID
console.log('Using sheet:', spreadsheetId.slice(0, 8) + '...');
```

## 6. Error Messages — Không lộ chi tiết nội bộ

```javascript
// ❌ Trả về raw error cho frontend
return { error: e.message, stack: e.stack };

// ✅ Wrap với message user-friendly
function _handleError(e, context) {
  console.error(`[${context}] Error:`, e.message, e.stack);
  
  // Map known errors → friendly messages
  if (e.message.includes('not found')) return 'Không tìm thấy dữ liệu';
  if (e.message.includes('Permission')) return 'Không có quyền truy cập';
  if (e.message.includes('Spreadsheet')) return 'Lỗi kết nối Google Sheets';
  
  return 'Có lỗi xảy ra. Thử lại hoặc liên hệ Admin.';
}
```

## 7. Frontend Security (WebApp.html)

```javascript
// ❌ KHÔNG dùng innerHTML với data từ GAS (XSS risk)
cell.innerHTML = lead.name; // nếu lead.name chứa <script>...</script>

// ✅ Dùng textContent
cell.textContent = lead.name;
// Hoặc escape trước
function escHtml(s) {
  return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
cell.innerHTML = `<strong>${escHtml(lead.name)}</strong>`;
```

## 8. File Upload (CSV Import)

```javascript
// Validate phía frontend trước khi gửi lên GAS
function validateCsvFile(file) {
  const MAX_SIZE = 5 * 1024 * 1024; // 5MB
  const ALLOWED_TYPES = ['text/csv', 'text/plain', 'application/csv'];
  const ALLOWED_EXTS = ['.csv'];
  
  if (file.size > MAX_SIZE) {
    return 'File quá lớn (tối đa 5MB)';
  }
  const ext = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
  if (!ALLOWED_EXTS.includes(ext)) {
    return 'Chỉ hỗ trợ file .csv';
  }
  return null; // null = OK
}
```

## 9. Secrets trong Web App

```javascript
// ❌ KHÔNG nhúng credentials vào HTML output
function doGet(e) {
  const html = `<script>const API_KEY = "${PropertiesService...}"</script>`; // BAD
}

// ✅ Credentials chỉ sống trong GAS server-side
// Frontend gọi function GAS → GAS dùng credentials → return data
```

## Security Checklist trước khi deploy

- [ ] Không có Spreadsheet ID hardcode trong source
- [ ] Clone workflow đúng (không write vào source)
- [ ] Tất cả GAS functions có input validation
- [ ] Admin-only functions gọi `requireAdmin()` đầu tiên
- [ ] Frontend dùng `textContent` thay `innerHTML` cho user data
- [ ] Không log dữ liệu khách hàng (tên, SĐT, địa chỉ)
- [ ] Error messages không lộ stack trace ra frontend
- [ ] File upload có kiểm tra size + extension
