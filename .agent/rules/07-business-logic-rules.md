---
name: 07-business-logic-rules
description: "Business logic rules cho Mini-OMS: status workflow, chốt đơn flow, phone normalize, combo parsing, COD calculation, fail reasons. Đọc khi implement bất kỳ business rule nào."
type: rule
scope: business-logic
---

# Business Logic Rules — Mini-OMS

## 1. Phone Normalization

```javascript
function normalizePhone(raw) {
  if (!raw) return '';
  let s = String(raw).trim().replace(/[\s\-\.]/g, '');
  
  // Bỏ country code prefix
  if (s.startsWith('84'))  s = '0' + s.slice(2);
  if (s.startsWith('+84')) s = '0' + s.slice(3);
  
  // 9 digits → thêm 0
  if (/^\d{9}$/.test(s)) s = '0' + s;
  
  // Validate: phải là 10 digits bắt đầu 0
  if (!/^0\d{9}$/.test(s)) {
    return { normalized: s, warning: 'SĐT không đúng định dạng: ' + raw };
  }
  
  return { normalized: s, warning: null };
}

// Test cases:
// '84973792368' → '0973792368'
// '+84985814241'→ '0985814241'
// '985814241'   → '0985814241'  (9 digits)
// '0909080908'  → '0909080908'  (giữ nguyên)
// '929296907'   → '0929296907'  (9 digits)
```

## 2. COD (Thu hộ) Calculation

```javascript
function parseCOD(productText) {
  if (!productText) return { cod: null, warning: 'Không có text sản phẩm' };
  
  // Priority order: "229k" > "229,000" > "1.5tr"
  const kMatch  = productText.match(/(\d+(?:[.,]\d+)?)\s*k\b/i);
  const trMatch = productText.match(/(\d+(?:[.,]\d+)?)\s*tr(?:iệu)?\b/i);
  const fullMatch = productText.match(/(\d{3,}(?:[.,]\d{3})+)/);
  
  let cod = null;
  if (kMatch)    cod = Math.round(parseFloat(kMatch[1].replace(',', '.')) * 1000);
  else if (trMatch) cod = Math.round(parseFloat(trMatch[1].replace(',', '.')) * 1000000);
  else if (fullMatch) cod = parseInt(fullMatch[1].replace(/[.,]/g, ''));
  
  return {
    cod,
    warning: cod === null ? 'Không parse được COD từ: ' + productText.slice(0,50) : null
  };
}

// Templates → 4 cột tiền trong Data_Orders:
// Giá        = Master_Product.Price (đơn giá)
// Giảm Giá   = 0 (Sale edit nếu cần)
// Thu hộ     = parseCOD(productText).cod
// Khai giá   = 0 (mặc định)
```

## 3. Quantity & Combo Parsing

```javascript
// Combo rule: qty thực tế giao = paid + free
// VD: "Mua 5 cây + TẶNG 1 CÂY" → qty=6, skuNote="Mua 5 + Tặng 1"

function parseQuantity(productText) {
  const paidM = productText.match(/mua\s+(\d+)/i);
  const freeM = productText.match(/t[aặ]ng\s+(\d+)/i);
  
  const qtyPaid = paidM ? parseInt(paidM[1]) : 1; // default 1
  const qtyFree = freeM ? parseInt(freeM[1]) : 0;
  const total   = qtyPaid + qtyFree;
  
  return {
    qtyPaid,
    qtyFree,
    total,
    skuNote: qtyFree > 0 ? `Mua ${qtyPaid} + Tặng ${qtyFree}` : null,
    freeship: /free\s*ship/i.test(productText)
  };
}

// QUAN TRỌNG: total (bao gồm tặng) là số lượng ghi vào cột "Số lượng" trong Data_Orders
// Kho xuất = tổng thực tế, không phải chỉ paid
```

## 4. SKU Resolution Rules

```javascript
// Priority:
// 1. Model Code + Color Code + Size → exact match
// 2. Model + Color → best match (không cần size)
// 3. Model only, 1 SKU duy nhất → auto resolve (không cần màu)
// 4. Model only, nhiều SKU → BLOCK, hiện ⚠️ Thiếu màu

function hasColorVariants(modelCode, brandCode, masterProducts) {
  // Kiểm tra xem model có nhiều SKU khác nhau về màu không
  const skus = masterProducts.filter(p =>
    p.brandCode === brandCode && p.modelCode === modelCode
  );
  return skus.length > 1; // nhiều hơn 1 = có biến thể màu
}

function isSkuResolvable(parseResult, masterProducts) {
  if (parseResult.sku) return true; // đã resolve được
  if (!parseResult.modelCode) return false; // không có model code
  
  // Kiểm tra single SKU
  const hasMuliple = hasColorVariants(parseResult.modelCode, parseResult.brandCode, masterProducts);
  if (!hasMuliple) return true; // single SKU → auto resolve sau
  
  // Nhiều SKU: cần màu
  return parseResult.colorCode !== null;
}

function getSkuWarning(parseResult, masterProducts) {
  if (parseResult.sku) return null;
  if (!parseResult.modelCode) return '⚠️ Không xác định được sản phẩm';
  const hasMultiple = hasColorVariants(parseResult.modelCode, parseResult.brandCode, masterProducts);
  if (hasMultiple && !parseResult.colorCode) return '⚠️ Thiếu màu — cần chọn trước khi chốt';
  return null;
}
```

## 5. Status Workflow Rules

```
NEW → CALL_1 → CALL_2 → CALL_3 → CONFIRMED
                                → FAILED
NEW → CALL_1 → CONFIRMED
NEW → CALL_1 → FAILED
```

### Transitions cho phép

| Từ | Được phép chuyển sang |
|----|----------------------|
| `NEW` | `CALL_1` |
| `CALL_1` | `CALL_2`, `CONFIRMED`, `FAILED` |
| `CALL_2` | `CALL_3`, `CONFIRMED`, `FAILED` |
| `CALL_3` | `CONFIRMED`, `FAILED` |
| `CONFIRMED` | không được chuyển |
| `FAILED` | không được chuyển |

```javascript
const VALID_TRANSITIONS = {
  'NEW':      ['CALL_1'],
  'CALL_1':   ['CALL_2',   'CONFIRMED', 'FAILED'],
  'CALL_2':   ['CALL_3',   'CONFIRMED', 'FAILED'],
  'CALL_3':   ['CONFIRMED','FAILED'],
  'CONFIRMED':[], // terminal
  'FAILED':   []  // terminal
};

function canTransition(currentStatus, newStatus) {
  return (VALID_TRANSITIONS[currentStatus] || []).includes(newStatus);
}
```

### Validation khi chuyển sang CONFIRMED

```javascript
function validateForConfirm(lead, masterProducts) {
  const errors = [];
  
  if (!lead._sku) {
    // Nếu chưa có SKU, kiểm tra có thể resolve không
    const hasMuliple = lead._modelCode
      ? hasColorVariants(lead._modelCode, lead._Brand, masterProducts)
      : true;
    
    if (!lead._modelCode) {
      errors.push('Chưa xác định được sản phẩm (thiếu Model Code)');
    } else if (hasMuliple && !lead._colorCode) {
      errors.push('⚠️ Thiếu màu sắc — sản phẩm có nhiều biến thể màu, phải chọn trước khi chốt');
    }
    // hasMuliple=false + !colorCode: tự resolve sau, không lỗi
  }
  if (!lead['Điện thoại'] || lead['Điện thoại'].length < 10) {
    errors.push('Số điện thoại không hợp lệ');
  }
  if (!lead['Tên tỉnh/TP']) {
    errors.push('Địa chỉ: chưa xác định Tỉnh/TP');
  }
  if (!lead['Tên quận/huyện']) {
    errors.push('Địa chỉ: chưa xác định Quận/Huyện');
  }
  if (!lead._cod) {
    errors.push('Chưa xác định giá trị thu hộ (COD)');
  }
  
  return { valid: errors.length === 0, errors };
}
```

### Validation khi chuyển sang FAILED

```javascript
const FAIL_REASONS = ['NO_ANSWER', 'NOT_BUY', 'HIGH_PRICE', 'WRONG_NUMBER', 'OTHER'];

function validateForFail(params) {
  if (!params.failReason || !FAIL_REASONS.includes(params.failReason)) {
    return { valid: false, error: 'Phải chọn lý do thất bại' };
  }
  if (params.failReason === 'OTHER' && !params.failNote?.trim()) {
    return { valid: false, error: 'Phải nhập lý do cụ thể khi chọn Khác' };
  }
  return { valid: true };
}
```

### Status Log — Append only

```javascript
function appendStatusLog(existingLogJson, entry) {
  let log = [];
  try { log = JSON.parse(existingLogJson || '[]'); } catch(e) {}
  
  log.push({
    status: entry.status,
    by:     entry.saleEmail,
    at:     entry.timestamp, // ISO string
    note:   entry.note || null
  });
  
  return JSON.stringify(log);
}
```

## 6. Order ID Generation

```javascript
// Format: SO + YYYYMMDD + 4-digit sequence (resets daily)
// VD: SO20260416001, SO20260416002, ...

function generateOrderId() {
  const tz    = 'Asia/Ho_Chi_Minh';
  const today = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
  const props = PropertiesService.getScriptProperties();
  const key   = 'ORDER_SEQ_' + today;
  
  // Reset về 1 nếu ngày mới
  const last = props.getProperty(key);
  const seq  = last ? parseInt(last) + 1 : 1;
  props.setProperty(key, String(seq));
  
  return 'SO' + today + String(seq).padStart(4, '0');
}
```

## 7. Import Validation Rules

```javascript
// Trước khi chấp nhận import:
function validateImportParams(params) {
  const errors = [];
  
  // Brand phải active
  const brand = getBrandConfig(params.brandCode);
  if (!brand || brand.Active !== 'YES') {
    errors.push('Brand không tồn tại hoặc không active: ' + params.brandCode);
  }
  
  // Profile phải tồn tại
  const mappings = getMapping(params.brandCode, params.profileName);
  if (!mappings || mappings.length === 0) {
    errors.push('Profile không tồn tại: ' + params.profileName);
  }
  
  // CSV phải có ít nhất 1 data row
  const lines = (params.csvText || '').split('\n').filter(Boolean);
  if (lines.length < 2) {
    errors.push('File CSV không có dữ liệu (cần ít nhất 1 row sau header)');
  }
  
  return { valid: errors.length === 0, errors };
}
```

## 8. Ghi Chú (Notes) Mapping Rules

```
Cột "Loại" (LadiPage) → _product_type → resolve Model Code + GHI VÀO "Ghi chú" (col 25)
Cột "Ghi chú đóng gói" → KHÔNG lấy từ CSV, Sale nhập thủ công khi chốt → "Ghi chú đóng gói" (col 27)
```

```javascript
// Đồng thời:
// 1. productType → ProductParser → modelCode (để resolve SKU)
// 2. productType raw text → cột "Ghi chú" trong Data_Orders (nguyên xi)
function mapNotes(lead) {
  return {
    'Ghi chú':          lead._product_type || '',  // Loại → col 25
    'Ghi chú đóng gói': lead._PackingNote  || ''   // Sale nhập → col 27
  };
}
```

## 9. Batch Import — BatchId Rules

```javascript
// BatchId = Brand + Profile + Timestamp
// VD: ALL_LadiPage_20260416T103045
function generateBatchId(brandCode, profileName) {
  const ts = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd\'T\'HHmmss');
  return `${brandCode}_${profileName}_${ts}`;
}

// Tất cả rows trong cùng 1 lần import share BatchId
// Dùng BatchId để:
// - Rollback (xóa toàn bộ batch nếu import sai)
// - Filter view theo batch
// - Audit trail
```

## 10. Export Rules

```javascript
// Chỉ export rows có _Status = 'CONFIRMED'
// Không export FAILED, NEW, CALL_x

// Export scoped theo Brand (mỗi brand export riêng, không trộn)
// File output: [BrandCode]_export_[YYYYMMDD_HHMMSS].csv

function getExportableOrders(brandCode) {
  const { headers, rows } = getAllOrders();
  const brandIdx  = headers.indexOf('_Brand');
  const statusIdx = headers.indexOf('_Status');
  const exportedIdx = headers.indexOf('_Exported');
  
  return rows.filter(r =>
    r[brandIdx]  === brandCode &&
    r[statusIdx] === 'CONFIRMED' &&
    !r[exportedIdx]  // chưa export lần nào
  );
}

// Sau khi export: đánh dấu _Exported = timestamp
// Cho phép export lại nếu cần (không block, chỉ warn)
```
