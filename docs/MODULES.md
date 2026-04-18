# MODULES — Mini-OMS GAS Backend

> Tài liệu chi tiết GAS modules: trách nhiệm, dependencies, public API, logic chính.
> **Status:** Module 0–4 ✅ Implemented | Module 5 ⬜ Planned (Phase 3)

---

## Module Map

```
Config.gs         → Module 0: Constants + Helpers               ✅ (229 lines)
FieldMapping.gs   → Module 1: Dynamic mapping + CSV parser      ✅ (296 lines)
ProductParser.gs  → Module 2: Product parsing + SKU resolve     ✅ (286 lines)
AddressParser.gs  → Module 3: Address parsing + CacheService    ✅ (334 lines)
ExportEngine.gs   → Module 4: CSV generation + Dashboard stats  ✅ (265 lines)
Code.gs           → Module 0b: Entry point + all exposed APIs   ✅ (827 lines)
Tests.gs          → Test suite — 7 test groups, 39+ assertions  ✅ (333 lines)
SourceSync.gs     → Module 5: Multi-source sync (Phase 3)       ⬜ Planned
WebApp.html       → Frontend SPA                                ✅ (1581 lines)
```

---

## Module 0 — Config.gs ✅

**Trách nhiệm:** Chứa toàn bộ constants và helper functions dùng chung.
**Không chứa:** Business logic, computation.

### Constants

```javascript
const SHEET_NAMES = {
  CONFIG_BRAND:    'Config_Brand',
  CONFIG_MAPPING:  'Config_Mapping',
  MASTER_PRODUCT:  'Master_Product',
  MASTER_LOCATION: 'Master_Location',
  DATA_LEADS:      'Data_Leads',
  DATA_ORDERS:     'Data_Orders'
};

const STATUS_CODES = {
  NEW:       'NEW',
  CALL_1:    'CALL_1',
  CALL_2:    'CALL_2',
  CALL_3:    'CALL_3',
  CONFIRMED: 'CONFIRMED',
  FAILED:    'FAILED'
};

const FAIL_REASONS = ['NO_ANSWER','NOT_BUY','HIGH_PRICE','WRONG_NUMBER','OTHER'];

const VALID_TRANSITIONS = {
  'NEW':      ['CALL_1'],
  'CALL_1':   ['CALL_2', 'CONFIRMED', 'FAILED'],
  'CALL_2':   ['CALL_3', 'CONFIRMED', 'FAILED'],
  'CALL_3':   ['CONFIRMED', 'FAILED'],
  'CONFIRMED':[], 'FAILED':[]
};

const EXPORT_COLUMNS = [...]; // 50 cột theo Template_Import_OR.csv

// CacheService config
const CACHE_TTL            = 21600;  // 6 hours
const MAX_CACHE_CHUNK_SIZE = 90000;  // 90KB per chunk (limit 100KB)
const CACHE_KEY_PREFIX     = 'LOCATION_';
```

### Helper Functions

| Function | Return | Mô tả |
|----------|--------|-------|
| `getSpreadsheetId()` | String | Lấy từ PropertiesService, throw nếu chưa setup |
| `setSpreadsheetId(id)` | void | Lưu vào PropertiesService |
| `extractSpreadsheetId(url)` | String | Extract ID từ URL hoặc raw ID |
| `getSheetMode()` | String | `'clone'` hoặc `'direct'` |
| `setSheetMode(mode)` | void | Lưu mode vào PropertiesService |
| `getSheetInfo()` | Object\|null | `{id, name, url, mode}` hoặc null |
| `getSheet(name)` | Sheet | getByName hoặc insertSheet |
| `getSpreadsheet()` | Spreadsheet | openById từ PropertiesService |
| `nowVN()` | String | `YYYY-MM-DD HH:mm:ss` VN timezone |
| `todayVN()` | String | `YYYYMMDD` VN timezone |
| `getCurrentUser()` | String | Email hoặc `'anonymous'` |
| `rowToObj(headers, row)` | Object | Array row → object keyed by headers |
| `readSheetAsObjects(name)` | `{headers, rows}` | Đọc sheet → array of objects |
| `appendRows(name, rows)` | void | Batch write rows vào cuối sheet |
| `updateCell(name, row, col, val)` | void | Update 1 cell (1-based index) |

---

## Module 1 — FieldMapping.gs ✅

**Trách nhiệm:** Map cột CSV nguồn → cột target theo Config_Mapping. Detect schema diff. Parse CSV. Normalize phone.
**Dependencies:** Config.gs

### Public API

#### `getMapping(brandCode, profileName)` → Array

```javascript
// Trả về list mapping rules cho 1 profile (version mới nhất)
// Return: [{ sourceColumn, targetColumn, transform, required, defaultValue }]
getMapping('ALL', 'LadiPage')
```

#### `applyMapping(headers, rawRow, brandCode, profileName)` → Object

```javascript
// Map 1 raw CSV row → structured object
// Tích hợp: product_parse, address_parse, phone_normalize, sku_resolve
// Return: { mapped: {}, extra: {}, warnings: [] }
```

#### `detectSchemaDiff(brandCode, profileName, incomingHeaders)` → Object

```javascript
// So sánh headers CSV vs Config_Mapping hiện tại
// Return: { matched, added, removed, fuzzy }
// Import BLOCK khi removed.length > 0
```

#### `normalizePhone(raw)` → String

```javascript
// Chuẩn hóa SĐT VN → 10 chữ số bắt đầu 0
// Hỗ trợ: +84, 84, 9-digit auto-prepend 0
// Return: '0xxxxxxxxx' hoặc ''
```

#### `parseCsvText(csvText)` → `{headers, rows}`

```javascript
// Minimal CSV parser, hỗ trợ quoted fields
// rows = array of objects {header: value}
```

### Transforms

| Code | Mô tả | Ví dụ |
|------|-------|-------|
| `none` | Copy thẳng | - |
| `phone_normalize` | Chuẩn hóa SĐT VN | `84973...` → `0973...` |
| `product_parse` | Gửi sang ProductParser | → qty, COD, freeship, SKU |
| `sku_resolve` | Lưu raw vào _product_type | → model code / loại |
| `address_parse` | Gửi sang AddressParser | → tỉnh/huyện/xã/street |

---

## Module 2 — ProductParser.gs ✅

**Trách nhiệm:** Bóc tách thông tin sản phẩm từ free-text → SKU, qty, COD, color.
**Dependencies:** Config.gs, Master_Product sheet

### Public API

#### `parseProductGAS(params)` → Object

```javascript
// params: { productText, productType, colorText, sizeText, brandCode, masterProducts? }
// Return: { sku, skuName, price, modelCode, colorCode, size,
//           quantity, qtyPaid, qtyFree, cod, freeship,
//           skuNote, packingNote, brandCode, warnings[] }
```

#### `getMasterProducts(brandCode)` → Array

#### `hasColorVariants(modelCode, brandCode, masterProducts)` → Boolean

#### `getSkuWarning(parseResult, masterProducts)` → String|null

#### `resolveSKU({brandCode, modelCode, colorCode, size, masterProducts})` → Object|null

### SKU Resolution Logic (4 Levels)

```
Level 1: Model + Color + Size → exact match → BEST
Level 2: Model + Color        → first match  → GOOD
Level 3: Model, single SKU   → auto-resolve  → OK (no color needed)
Level 4: Model, multi SKU    → null SKU + WARNING "Thiếu màu"
Level 5: No model            → null SKU + WARNING "Không xác định sản phẩm"
```

### Color Code Mapping

| Color Text (input) | Code | Brands |
|-------------------|------|--------|
| Đen Nhám, Matte Black | `MB` | ZPT |
| Đen, Đen Trơn, Black | `BK` | ZPT |
| Nâu, Brown | `BR` | ZPT |
| Xám, Grey | `GY` | ZPT |
| Xanh Navy, Navy | `NV` | ZPT |
| Cá Sấu, Crocodile | `CR` | ZPT |
| Cam, Orange | `OR` | ALL, ZPT |
| Xanh Dương, Xanh, Blue | `BL` | ALL |

### Regex Patterns

| Pattern | Regex | Ví dụ |
|---------|-------|-------|
| QTY_PAID | `/mua\s+(\d+)/i` | "Mua 5 cây" → 5 |
| QTY_FREE | `/t[aặ]ng\s+(\d+)/i` | "Tặng 1 cây" → 1 |
| PRICE_K | `/(\d+(?:[.,]\d+)?)\s*k\b/i` | "229k" → 229000 |
| PRICE_TR | `/(\d+(?:[.,]\d+)?)\s*tr/i` | "1.5tr" → 1500000 |
| FREESHIP | `/free\s*ship/i` | "FREESHIP" → true |
| MODEL_CODE | `/(?:mẫu|model)?\s*(\d{4})/i` | "Mẫu 5018" → 5018 |
| SIZE | `/\bsize\s*(\d+)\b/i` | "SIZE 39" → 39 |

---

## Module 3 — AddressParser.gs ✅

**Trách nhiệm:** Parse địa chỉ VN free-text → tỉnh/huyện/xã + street.
**Dependencies:** Config.gs, Master_Location (via CacheService)

### Public API

#### `parseAddressGAS(rawAddress)` → Object

```javascript
// Return: { province, provinceCode, district, districtCode,
//           ward, wardCode, street, confidence, warnings[] }
// confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'
```

#### `getMasterLocation()` → Array

```javascript
// Đọc từ CacheService (6h TTL), fallback về sheet nếu cache miss
// → [{ wardCode, ward, districtCode, district, provinceCode, province }, ...]
// 10,776 records, chunked cache (90KB/chunk)
```

#### `invalidateLocationCache()` → void

### Algorithm

```
Input: "174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM"

Bước 1: Split by comma → ['174 Thích Quảng Đức', 'P.4', 'Q.Phú Nhuận', 'TPHCM']
Bước 2: Normalize mỗi segment → lowercase, bỏ dấu, bỏ prefix admin
         'tphcm' → strip prefix → 'hcm' → alias map → 'ho chi minh'
Bước 3: Reverse scan (từ segment cuối):
         Segment[-1] 'TPHCM' → match Province (Levenshtein ≤ 2)
Bước 4: Filter districts thuộc province, match 'Q.Phú Nhuận' → 'Quận Phú Nhuận'
Bước 5: Filter wards thuộc district, match 'P.4' → 'Phường 4'
Bước 6: Street = segments không dùng = '174 Thích Quảng Đức'
```

### Province Aliases

| Input | Normalized |
|-------|-----------| 
| TPHCM, TP.HCM, HCM, Sài Gòn | ho chi minh |
| HN | ha noi |
| Q.1, Q1, Quận 1 | quan 1 |
| P.4, F4, Phường 4 | phuong 4 |
| TT. (Thị trấn) | thi tran |

---

## Module 4 — ExportEngine.gs ✅

**Trách nhiệm:** Build CSV row 50 cột đúng chuẩn Template_Import_OR.csv + Dashboard stats.
**Dependencies:** Config.gs, Data_Leads, Config_Brand

### Public API

#### `generateOrderId()` → String

```javascript
// Format: SO + YYYYMMDD + 4-digit sequence (reset mỗi ngày)
// → 'SO202604160001', 'SO202604160002', ...
```

#### `buildCSVRow(leadData, brandConfig)` → Array[50]

#### `exportOrdersToCSV(leadIds, brandCode)` → `{csvContent, exportedIds}`

#### `markAsExported(leadIds)` → void

#### `getBrandConfig(brandCode)` → Object

#### `getDashboardStatsData(brandCode)` → Object

```javascript
// Return: { total, confirmed, failed, confirmRate, recent[] }
// recent: 10 đơn gần nhất → { id, name, sku, status, at }
```

### Column Mapping (50 cột)

| # | Column | Source |
|---|--------|--------|
| 0 | Mã OR đối tác | `generateOrderId()` |
| 1 | SKU (Barcode) | `_sku` |
| 2 | Mã SKU đối tác | `_sku` (same) |
| 3 | ĐVT | `""` |
| 4 | Số lượng | `_qty` |
| 7 | Loại | Hardcode `"Order"` |
| 8 | Mã kho | `Config_Brand.Ma_Kho` |
| 9 | BizType | `Config_Brand.BizType` |
| 12 | Người mua | `Người mua` |
| 13 | Điện thoại | `Điện thoại` |
| 15 | Địa chỉ giao hàng | raw |
| 16-18 | Tên phường/xã, quận/huyện, tỉnh/TP | parsed names |
| 19 | Địa chỉ | `_street` |
| 20-21 | Quận/huyện code, Phường/xã code | parsed codes |
| 24 | Ghi chú | `_product_type` |
| 26 | Ghi chú đóng gói | `_PackingNote` |
| 27 | Giá | `_price` |
| 29 | Thu hộ | `_cod` |

---

## Module 5 — SourceSync.gs ⬜ *(Phase 3 — Planned)*

**Trách nhiệm:** Quản lý registry nguồn, sync data từ external Google Sheets, fingerprint dedup.
**Dependencies:** Config.gs, FieldMapping.gs, ProductParser.gs, AddressParser.gs

*(API design documented — see Phase 3 roadmap for details)*

---

## Module 0b — Code.gs ✅

**Trách nhiệm:** Entry point, Web App serving, expose backend functions cho frontend, validation logic.

### Web App Entry

```javascript
function doGet(e) {
  return HtmlService.createTemplateFromFile('WebApp')
    .evaluate()
    .setTitle('Mini-OMS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
```

### Functions Exposed (google.script.run) — ALL IMPLEMENTED

| Function | Params | Return | Status |
|----------|--------|--------|--------|
| `setupWorkingSheet(urlOrId)` | String | `{ data: { id, url, name, mode, sheetsInitialized }, error }` | ✅ |
| `setupDirectSheet(urlOrId)` | String | `{ data: { id, url, name, mode, sheetsInitialized }, error }` | ✅ |
| `initializeSheets()` | none | `{ data: { sheets: [{name, status, rows}] }, error }` | ✅ |
| `getSettings()` | none | `{ data: { spreadsheetId, name, url, mode, userRole }, error }` | ✅ |
| `getBrands()` | none | `{ data: brands[], error }` | ✅ |
| `getProfiles(brandCode)` | String | `{ data: profiles[], error }` | ✅ |
| `detectSchemaDiffFn(params)` | `{ brandCode, profileName, csvText }` | `{ data: diffResult, error }` | ✅ |
| `importLeadsBatch(params)` | `{ csvText, brandCode, profileName }` | `{ data: { count, batchId, warnings }, error }` | ✅ |
| `getLeadsPage(params)` | `{ brandCode, status, search, page, pageSize }` | `{ data: { data, headers, total, page }, error }` | ✅ |
| `getLeadById(leadId)` | String | `{ data: { lead, headers }, error }` | ✅ |
| `updateLeadStatus(params)` | `{ leadId, status, failReason?, failNote?, packingNote?, colorCode?, qty?, phone? }` | `{ data: { leadId, newStatus }, error }` | ✅ |
| `exportOrders(params)` | `{ leadIds[], brandCode }` | `{ data: { csvContent, filename, count }, error }` | ✅ |
| `getDashboardStats(brandCode)` | String | `{ data: stats, error }` | ✅ |
| `getMasterProductsFn(brandCode)` | String | `{ data: products[], error }` | ✅ |
| `rollbackBatch(batchId)` | String | `{ data: { deleted }, error }` | ✅ |

### Internal Functions (Code.gs)

| Function | Mô tả |
|----------|-------|
| `validateForConfirm(lead, masterProducts)` | Validate: SKU, phone, province, district, COD |
| `getUserRole()` | PropertiesService → 'Admin' / 'Sale' |
| `buildLeadsHeaders(csvHeaders)` | System cols + CSV source cols |
| `setLeadField(sheet, rowNum, headers, colName, value)` | Update 1 field by column name |

All functions return `{ data, error }` format. Nếu `error !== null` → frontend show error.

---

## Tests.gs ✅

| Test Group | Cases | Description |
|-----------|-------|-------------|
| `TestPhoneNormalize()` | 7 | 84/+84 prefix, 9-digit, spaces, invalid |
| `TestProductParserALL()` | 7 | COD parse, qty, freeship, combo, model variants |
| `TestProductParserZPT()` | 5 | Size + color variants, full price format |
| `TestAddressParser()` | 5 | Full address, aliases (TPHCM/HN), empty input |
| `TestSchemaDiff()` | 3 | Matched, added, removed columns |
| `TestExportEngine()` | 2 | 50 cols output, CSV comma escape |
| `TestStatusWorkflow()` | 10 | State transitions, validateForConfirm |
| `RunAllTests()` | — | Master runner |

*Cập nhật lần cuối: 2026-04-17*
