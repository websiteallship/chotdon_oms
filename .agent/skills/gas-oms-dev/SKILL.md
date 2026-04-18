---
name: gas-oms-dev
description: "Google Apps Script (GAS) development patterns for Mini-OMS: Web App serving, SpreadsheetApp batch ops, CacheService, PropertiesService, HtmlService. Chuyên biệt cho dự án tool_import_oms với kiến trúc Brand→Profile→Data trên Google Sheets."
risk: low
source: custom
license: MIT
metadata:
  author: tool_import_oms
  version: "1.0"
  project: Mini-OMS
---

# Google Apps Script — Mini-OMS Development

Skill chuyên biệt cho dự án Mini-OMS. Áp dụng khi viết bất kỳ file `.gs` nào trong project.

## Kiến trúc Project

```
Code.gs          → doGet() serve Web App, onOpen() menu
Config.gs        → constants: SHEET_NAMES, DEFAULT_VALUES
FieldMapping.gs  → Module 1: Dynamic mapping per Profile
ProductParser.gs → Module 2: Product/SKU/COD parser
AddressParser.gs → Module 3: VN address parser (fuzzy)
ExportEngine.gs  → Module 4: CSV generator (50 cols)
WebApp.html      → Frontend: Shoelace + Tailwind + Lucide
```

## Sheet Names (constants)

```javascript
const SHEET_NAMES = {
  CONFIG_BRAND:   'Config_Brand',
  CONFIG_MAPPING: 'Config_Mapping',
  MASTER_PRODUCT: 'Master_Product',
  MASTER_LOCATION:'Master_Location',
  DATA_LEADS:     'Data_Leads',
  DATA_ORDERS:    'Data_Orders'
};
```

## Web App Entry Point

```javascript
// Code.gs
function doGet(e) {
  return HtmlService.createTemplateFromFile('WebApp')
    .evaluate()
    .setTitle('Mini-OMS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Include partial HTML files
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}
```

## SpreadsheetApp Patterns

### Luôn dùng batch operations (KHÔNG loop read/write)

```javascript
// ✅ ĐÚNG — đọc 1 lần, process trong memory
function getLeads(brandCode) {
  const ss = SpreadsheetApp.openById(getSpreadsheetId());
  const sheet = ss.getSheetByName(SHEET_NAMES.DATA_LEADS);
  const data = sheet.getDataRange().getValues(); // 1 call
  const headers = data[0];
  const rows = data.slice(1);
  return rows.filter(r => r[headers.indexOf('_Brand')] === brandCode);
}

// ❌ SAI — loop read từng cell = quota exceeded
function wrong() {
  for (let i = 2; i <= sheet.getLastRow(); i++) {
    const val = sheet.getRange(i, 1).getValue(); // BAD
  }
}
```

### Batch write

```javascript
function appendLeads(rows) {
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  if (rows.length === 0) return;
  sheet.getRange(
    sheet.getLastRow() + 1, 1,
    rows.length, rows[0].length
  ).setValues(rows); // 1 call cho toàn bộ batch
}
```

### getOrCreate Sheet

```javascript
function getSheet(name) {
  const ss = SpreadsheetApp.openById(getSpreadsheetId());
  return ss.getSheetByName(name) || ss.insertSheet(name);
}
```

## PropertiesService — Lưu Config

```javascript
// Lưu Spreadsheet ID (không bao giờ hardcode)
function setSpreadsheetId(id) {
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', id);
}

function getSpreadsheetId() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Chưa cấu hình Spreadsheet ID. Vào Cài Đặt để paste link.');
  return id;
}

// Extract ID từ URL người dùng paste
function extractSpreadsheetId(urlOrId) {
  const match = urlOrId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : urlOrId.trim();
}
```

## CacheService — Cache Master_Location (10.7K rows)

```javascript
const CACHE_KEY_PREFIX = 'LOCATION_';
const CACHE_TTL = 21600; // 6 hours
const CHUNK_SIZE = 90000; // bytes per chunk (CacheService limit 100KB)

function getCachedLocations() {
  const cache = CacheService.getScriptCache();
  const meta = cache.get('LOCATION_META');
  if (!meta) return null;
  
  const { chunks } = JSON.parse(meta);
  let jsonStr = '';
  for (let i = 0; i < chunks; i++) {
    jsonStr += cache.get(CACHE_KEY_PREFIX + i) || '';
  }
  return JSON.parse(jsonStr);
}

function cacheLocations(locations) {
  const cache = CacheService.getScriptCache();
  const jsonStr = JSON.stringify(locations);
  const chunks = [];
  
  for (let i = 0; i < jsonStr.length; i += CHUNK_SIZE) {
    chunks.push(jsonStr.slice(i, i + CHUNK_SIZE));
  }
  
  const entries = { 'LOCATION_META': JSON.stringify({ chunks: chunks.length }) };
  chunks.forEach((c, i) => entries[CACHE_KEY_PREFIX + i] = c);
  cache.putAll(entries, CACHE_TTL);
}

function getMasterLocation() {
  let locations = getCachedLocations();
  if (locations) return locations;
  
  const sheet = getSheet(SHEET_NAMES.MASTER_LOCATION);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  locations = data.slice(1).map(row => ({
    wardCode:     row[headers.indexOf('WardCode')],
    ward:         row[headers.indexOf('WardName')],
    districtCode: row[headers.indexOf('DistrictCode')],
    district:     row[headers.indexOf('DistrictName')],
    provinceCode: row[headers.indexOf('ProvinceCode')],
    province:     row[headers.indexOf('ProvinceName')]
  }));
  
  cacheLocations(locations);
  return locations;
}
```

## google.script.run — Frontend → Backend

```javascript
// Trong WebApp.html — pattern chuẩn với error handling
function callBackend(fnName, args, onSuccess, onError) {
  let runner = google.script.run
    .withSuccessHandler(result => {
      if (result && result.error) {
        onError(result.error);
      } else {
        onSuccess(result);
      }
    })
    .withFailureHandler(err => onError(err.message || 'Lỗi không xác định'));
  
  runner[fnName](args);
}

// Ví dụ sử dụng
callBackend('importLeads', { brandCode: 'ALL', profileName: 'LadiPage', csvText },
  (result) => showSuccess(`Đã import ${result.count} leads`),
  (err) => showError(err)
);
```

## Session & User

```javascript
function getCurrentUser() {
  try {
    return Session.getActiveUser().getEmail();
  } catch(e) {
    return 'anonymous';
  }
}
```

## Error Handling Pattern

```javascript
// Tất cả backend functions phải return { data, error } structure
function importLeads(params) {
  try {
    // ... logic
    return { data: result, error: null };
  } catch(e) {
    console.error('importLeads failed:', e);
    return { data: null, error: e.message };
  }
}
```

## Timestamp & ID Generation

```javascript
function generateOrderId() {
  const now = new Date();
  const props = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyyyMMdd');
  const seqKey = 'SEQ_' + today;
  const seq = parseInt(props.getProperty(seqKey) || '0') + 1;
  props.setProperty(seqKey, String(seq));
  return `SO${today}${String(seq).padStart(4, '0')}`;
}

function nowVN() {
  return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
}
```

## Clone Spreadsheet (Settings)

```javascript
function setupWorkingSpreadsheet(sourceUrlOrId) {
  const sourceId = extractSpreadsheetId(sourceUrlOrId);
  const source   = SpreadsheetApp.openById(sourceId);
  const copy     = source.copy('[OMS] ' + source.getName() + ' - Working Copy');
  setSpreadsheetId(copy.getId());
  return { id: copy.getId(), url: copy.getUrl() };
}
```

## Quota & Limits

| Resource | Limit | Strategy |
|----------|-------|----------|
| URL Fetch/day | 20,000 | N/A |
| Spreadsheet read/sec | - | Batch getValues() |
| CacheService value | 100KB | Chunk split |
| CacheService TTL max | 6h | Reload on miss |
| Script runtime | 6 min | Paginate, async |
| Cells read/write | 10M/day | Batch ops |

## Khi nào dùng skill này

Dùng khi:
- Viết bất kỳ file `.gs` nào trong project Mini-OMS
- Cần pattern đọc/ghi Google Sheets hiệu quả
- Setup CacheService cho Master_Location
- Xử lý Web App serving + frontend communication
- Generate Order ID, timestamp VN timezone
