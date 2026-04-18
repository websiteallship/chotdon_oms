---
name: 02-gas-coding-standards
description: "Coding standards cho Google Apps Script trong dự án Mini-OMS: naming convention, error handling, quota management, testing patterns."
type: rule
scope: gas
---

# GAS Coding Standards — Mini-OMS

Áp dụng cho tất cả file `.gs` trong project. Đọc cùng với skill `gas-oms-dev`.

## Naming Conventions

```javascript
// Functions: camelCase, verb-noun
function getLeadsByBrand(brandCode) {}
function parseProductText(text, productType) {}
function buildCsvRow(orderData) {}

// Constants: UPPER_SNAKE_CASE  
const MAX_RETRY = 3;
const CACHE_TTL_SECONDS = 21600;
const SHEET_NAMES = { DATA_LEADS: 'Data_Leads' };

// Private helpers: underscore prefix (convention)
function _normalizePhone(raw) {}
function _fuzzyMatch(norm, candidates) {}

// Boolean: is/has/can prefix
function isValidPhone(phone) {}
function hasRequiredFields(row) {}
```

## File Responsibility

| File | Chứa gì | KHÔNG chứa gì |
|------|---------|---------------|
| `Code.gs` | `doGet()`, `onOpen()`, router functions | Business logic |
| `Config.gs` | Constants, PropertiesService helpers | Computation |
| `FieldMapping.gs` | Map CSV headers → target columns | Product/Address logic |
| `ProductParser.gs` | SKU/qty/COD/combo parsing | Address logic |
| `AddressParser.gs` | VN address fuzzy matching | Product logic |
| `ExportEngine.gs` | CSV row builder, file download | Parsing logic |

## Error Handling — Bắt buộc

```javascript
// ✅ ĐÚNG: Tất cả backend functions phải return { data, error }
function importLeadsBatch(params) {
  try {
    const result = _processImport(params);
    return { data: result, error: null };
  } catch(e) {
    console.error('[importLeadsBatch]', e.message, e.stack);
    return { data: null, error: e.message };
  }
}

// ❌ SAI: throw raw, không bắt
function importLeadsBatch(params) {
  return _processImport(params); // nếu lỗi → frontend crash
}
```

## Batch Operations — Rule tuyệt đối

```javascript
// ✅ ĐÚNG: 1 read call, process in memory
function getFilteredLeads(brandCode, status) {
  const data = getSheet(SHEET_NAMES.DATA_LEADS)
    .getDataRange().getValues(); // 1 API call
  const [headers, ...rows] = data;
  const bIdx = headers.indexOf('_Brand');
  const sIdx = headers.indexOf('_Status');
  return rows.filter(r => r[bIdx] === brandCode && r[sIdx] === status);
}

// ❌ SAI: loop từng row
function getFilteredLeads(brandCode) {
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  for (let i = 2; i <= sheet.getLastRow(); i++) {
    const brand = sheet.getRange(i, 1).getValue(); // BAD! N API calls
  }
}
```

## Column Index — LUÔN dùng headers.indexOf()

```javascript
// ✅ ĐÚNG
const data = sheet.getDataRange().getValues();
const headers = data[0];
const brandIdx  = headers.indexOf('_Brand');    // safe
const statusIdx = headers.indexOf('_Status');   // safe
const row = data[5];
const brand = row[brandIdx];

// ❌ SAI — vị trí cột thay đổi là vỡ
const brand = row[0];   // hardcoded index
const status = row[3];  // hardcoded index
```

## CacheService — Master_Location

```javascript
// Master_Location (10.7K rows) PHẢI cache — không query mỗi lần
function parseAddressGAS(rawAddress) {
  // getLocations() tự cache; không bao giờ query sheet trực tiếp trong loop
  const locations = getMasterLocation(); // từ Cache hoặc Sheet
  return parseAddress(rawAddress, locations);
}
```

## PropertiesService — Config

```javascript
// ✅ ĐÚNG: dùng PropertiesService
const id = PropertiesService.getScriptProperties()
  .getProperty('SPREADSHEET_ID');

// ❌ SAI: hardcode
const SPREADSHEET_ID = '1abc...xyz'; // KHÔNG BAO GIỜ
```

## Logging — Có cấu trúc

```javascript
// Dùng prefix để dễ filter trong GAS logs
console.log('[FieldMapping] applyMapping:', { profile, headerCount: headers.length });
console.warn('[ProductParser] colorCode null:', { brandCode, productText });
console.error('[AddressParser] parse failed:', { rawAddress, error: e.message });
```

## Hàm exposed cho Frontend (google.script.run)

Tất cả hàm mà HTML gọi qua `google.script.run` phải:
1. Nằm trong `Code.gs` (hoặc file top-level, không phải library)
2. Return `{ data, error }` structure
3. Nhận params dạng plain object (không phải class instance)
4. Không return `undefined` — phải return `null` nếu không có data

```javascript
// Ví dụ đúng — hàm exposed cho frontend
function getLeadsPage(params) {
  // params = { brandCode, status, page, pageSize }
  try {
    const { brandCode, status, page = 1, pageSize = 100 } = params;
    const all = _getAllLeads(brandCode, status);
    const start = (page - 1) * pageSize;
    const data = all.slice(start, start + pageSize);
    return { data, total: all.length, page, pageSize, error: null };
  } catch(e) {
    console.error('[getLeadsPage]', e);
    return { data: null, total: 0, error: e.message };
  }
}
```

## GAS Quota Awareness

| Thao tác | Limit | Rule |
|----------|-------|------|
| Spreadsheet read | unlimited (rate limited) | Batch, không loop |
| Spreadsheet write | 300/min | Batch setValues() |
| CacheService put | 100KB/value | Chunk >90KB |
| Script runtime | 6 phút | Paginate large data |
| URL Fetch | 20K/day | Không gọi trong loop |

## Code Organization trong mỗi file

```javascript
// === HEADER COMMENT ===
// File: ProductParser.gs
// Purpose: Parse product text → SKU, qty, COD (Module 2)
// Dependencies: Config.gs (SHEET_NAMES), FieldMapping.gs-agnostic

// === CONSTANTS (file-scoped) ===
const _QTY_PAID_RE = /mua\s+(\d+)/i;

// === PUBLIC FUNCTIONS (exposed / called by other .gs) ===
function parseProductGAS(params) { ... }
function getMasterProducts(brandCode) { ... }

// === PRIVATE HELPERS ===
function _extractQty(text) { ... }
function _resolveColorCode(colorText, productText) { ... }
function _resolveSKU(opts) { ... }
```

## Testing trong GAS

```javascript
// Viết test functions có prefix Test_ hoặc runTest
function TestProductParser() {
  const cases = [
    { input: { productText: 'Mua 2 cây dao cắt 229k', productType: 'Mẫu 5018', brandCode: 'ALL' },
      expected: { quantity: 2, cod: 229000 } },
  ];
  let pass = 0;
  cases.forEach((tc, i) => {
    const result = parseProductGAS(tc.input);
    const ok = Object.entries(tc.expected).every(([k,v]) => result[k] === v);
    if (ok) pass++;
    else console.warn(`Case ${i} FAIL:`, result, 'expected:', tc.expected);
  });
  console.log(`TestProductParser: ${pass}/${cases.length} passed`);
}
```
