---
name: 05-performance-rules
description: "Performance rules cho Mini-OMS: GAS quota management, CacheService strategy, virtual scroll, async loading, batch operations. Áp dụng khi data lớn (10K+ rows)."
type: rule
scope: performance
---

# Performance Rules — Mini-OMS

## 1. GAS Batch Operations (RULE TỐI THƯỢNG)

**Nguyên tắc:** Mỗi `SpreadsheetApp` API call tốn ~100-200ms. Với 1000 rows, 1000 calls = ~2 phút → vượt quota.

```javascript
// === READ ===

// ✅ 1 call, xử lý trong memory
function getAllLeads() {
  const values = getSheet(SHEET_NAMES.DATA_LEADS)
    .getDataRange().getValues(); // 1 API call
  const [headers, ...rows] = values;
  return { headers, rows };
}

// ❌ N calls = chết
function getAllLeads_WRONG() {
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  for (let i = 2; i <= sheet.getLastRow(); i++) {
    const row = sheet.getRange(i, 1, 1, 20).getValues()[0]; // N calls!
  }
}

// === WRITE ===

// ✅ Collect all mutations → 1 setValues()
function updateMultipleStatuses(updates) {
  // updates = [{ rowIndex, status, sale, timestamp }, ...]
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  const allData = sheet.getDataRange().getValues();
  const headers = allData[0];
  const statusIdx = headers.indexOf('_Status');
  const saleIdx   = headers.indexOf('_Sale');
  
  updates.forEach(u => {
    allData[u.rowIndex][statusIdx] = u.status;
    allData[u.rowIndex][saleIdx]   = u.sale;
  });
  
  // 1 write call
  sheet.getRange(1, 1, allData.length, allData[0].length).setValues(allData);
}

// ❌ Loop setValues
function updateMultiple_WRONG(updates) {
  updates.forEach(u => {
    sheet.getRange(u.rowIndex, statusCol).setValue(u.status); // N calls!
  });
}
```

## 2. CacheService — Master_Location (10.7K rows)

Master_Location phải cache **100% thời gian**. Không bao giờ query sheet trong mỗi request.

```javascript
const LOCATION_META_KEY = 'LOC_META';
const LOCATION_CHUNK_PREFIX = 'LOC_';
const LOCATION_CACHE_TTL = 21600; // 6h
const CHUNK_MAX_BYTES = 90000;    // CacheService limit: 100KB, để safety margin

function getMasterLocation() {
  // 1. Thử từ cache
  const cached = _readChunkedCache(LOCATION_META_KEY, LOCATION_CHUNK_PREFIX);
  if (cached) return cached;
  
  // 2. Cache miss → đọc sheet
  console.log('[getMasterLocation] Cache miss, loading from sheet...');
  const sheet = getSheet(SHEET_NAMES.MASTER_LOCATION);
  const data  = sheet.getDataRange().getValues();
  const headers = data[0];
  
  const locations = data.slice(1).map(row => ({
    wardCode:     String(row[headers.indexOf('WardCode')] || ''),
    ward:         String(row[headers.indexOf('WardName')] || ''),
    districtCode: String(row[headers.indexOf('DistrictCode')] || ''),
    district:     String(row[headers.indexOf('DistrictName')] || ''),
    provinceCode: String(row[headers.indexOf('ProvinceCode')] || ''),
    province:     String(row[headers.indexOf('ProvinceName')] || '')
  }));
  
  // 3. Write to cache
  _writeChunkedCache(locations, LOCATION_META_KEY, LOCATION_CHUNK_PREFIX, LOCATION_CACHE_TTL);
  return locations;
}

function _writeChunkedCache(obj, metaKey, prefix, ttl) {
  const cache = CacheService.getScriptCache();
  const json  = JSON.stringify(obj);
  const chunks = [];
  for (let i = 0; i < json.length; i += CHUNK_MAX_BYTES) {
    chunks.push(json.slice(i, i + CHUNK_MAX_BYTES));
  }
  const entries = {};
  entries[metaKey] = JSON.stringify({ n: chunks.length });
  chunks.forEach((c, i) => entries[prefix + i] = c);
  cache.putAll(entries, ttl);
}

function _readChunkedCache(metaKey, prefix) {
  const cache = CacheService.getScriptCache();
  const metaStr = cache.get(metaKey);
  if (!metaStr) return null;
  const { n } = JSON.parse(metaStr);
  let json = '';
  for (let i = 0; i < n; i++) {
    const chunk = cache.get(prefix + i);
    if (!chunk) return null; // chunk expired → full miss
    json += chunk;
  }
  return JSON.parse(json);
}

// Invalidate khi Master_Location thay đổi
function invalidateLocationCache() {
  const cache = CacheService.getScriptCache();
  const metaStr = cache.get(LOCATION_META_KEY);
  if (!metaStr) return;
  const { n } = JSON.parse(metaStr);
  const keys = [LOCATION_META_KEY];
  for (let i = 0; i < n; i++) keys.push(LOCATION_CHUNK_PREFIX + i);
  cache.removeAll(keys);
}
```

## 3. Pagination — Data_Leads

Không load toàn bộ Data_Leads một lần nếu > 500 rows.

```javascript
// Backend: paginate
function getLeadsPage(params) {
  const { brandCode, status, page = 1, pageSize = 100 } = params;
  const { headers, rows } = getAllLeads();
  
  const bIdx = headers.indexOf('_Brand');
  const sIdx = headers.indexOf('_Status');
  
  let filtered = rows.filter(r =>
    (!brandCode || r[bIdx] === brandCode) &&
    (!status    || r[sIdx] === status)
  );
  
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const pageData = filtered.slice(start, start + pageSize);
  
  return { data: pageData, headers, total, page, pageSize, error: null };
}
```

```javascript
// Frontend: load first page → infinite scroll hoặc pagination buttons
let currentPage = 1;
const PAGE_SIZE  = 100;

async function loadLeads(append = false) {
  const result = await callGAS('getLeadsPage', {
    brandCode: activeBrand,
    status: activeStatus,
    page: currentPage,
    pageSize: PAGE_SIZE
  });
  
  if (append) {
    renderRows(result.data, result.headers, true); // append to table
  } else {
    renderRows(result.data, result.headers, false); // replace
  }
  
  updatePagination(result.total, currentPage, PAGE_SIZE);
}
```

## 4. Virtual Scroll — Hyperlist

Khi total rows > 200, bật virtual scroll.

```javascript
// Trong WebApp.html
let hyperlist = null;

function renderLeadsVirtual(rows, headers) {
  const container = document.getElementById('leads-container');
  
  if (rows.length > 200) {
    // Virtual scroll mode
    hyperlist = Hyperlist.create(container, {
      itemHeight: 52,    // row height px
      total: rows.length,
      generate(i) {
        const tr = document.createElement('tr');
        tr.innerHTML = buildRowHtml(rows[i], headers);
        return tr;
      }
    });
  } else {
    // DOM mode cho < 200 rows
    container.innerHTML = rows.map(r => buildRowHtml(r, headers)).join('');
  }
}
```

## 5. Async Data Loading — Không block UI

```javascript
// ✅ Serve HTML trước, load data sau
// WebApp.html: show skeleton ngay
document.addEventListener('DOMContentLoaded', () => {
  showSkeleton('leads-table');  // hiện loading skeleton
  
  google.script.run
    .withSuccessHandler(result => {
      hideSkeleton('leads-table');
      renderLeads(result.data, result.headers);
    })
    .withFailureHandler(err => {
      hideSkeleton('leads-table');
      showError('Lỗi tải dữ liệu: ' + err.message);
    })
    .getLeadsPage({ brandCode: 'ALL', page: 1, pageSize: 100 });
});
```

## 6. Debounce — Search & Filter

```javascript
let searchTimer = null;

function onSearchInput(event) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const query = event.target.value.trim();
    filterLeadsLocally(query); // client-side filter trên data đã load
  }, 300); // debounce 300ms
}
```

## 7. Master_Product Cache trong ProductParser

```javascript
// Master_Product nhỏ hơn (< 200 rows), cache trong memory per-execution
let _productCache = {};

function getMasterProducts(brandCode) {
  if (_productCache[brandCode]) return _productCache[brandCode]; // memory cache
  
  const sheet = getSheet(SHEET_NAMES.MASTER_PRODUCT);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  _productCache[brandCode] = data.slice(1)
    .filter(r => r[headers.indexOf('Brand_Code')] === brandCode)
    .map(r => _rowToProduct(r, headers));
  
  return _productCache[brandCode];
}
```

## 8. Import CSV Performance

```javascript
// Import batch: parse tất cả rows trước, rồi write 1 lần
function processImportBatch(csvText, brandCode, profileName) {
  const lines = csvText.split('\n').filter(Boolean);
  const csvHeaders = parseCsvLine(lines[0]);
  const mapping = getMapping(brandCode, profileName);
  
  const processedRows = [];
  
  // Process tất cả rows trong memory
  for (let i = 1; i < lines.length; i++) {
    const rawRow = parseCsvLine(lines[i]);
    const processed = applyMapping(csvHeaders, rawRow, mapping);
    processedRows.push(_buildLeadRow(processed, brandCode, profileName));
  }
  
  // 1 write call cho toàn bộ batch
  if (processedRows.length > 0) {
    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow + 1, 1, processedRows.length, processedRows[0].length)
      .setValues(processedRows);
  }
  
  return { count: processedRows.length };
}
```

## 9. Performance Targets

| Thao tác | Target | Fallback nếu vượt |
|----------|--------|-------------------|
| Page load (HTML) | < 1s | Serve static HTML, async data |
| Load 100 leads | < 2s | Paginate, skeleton loading |
| Import 50 rows CSV | < 5s | Progress indicator |
| Address parse 1 row | < 50ms | CacheService cho locations |
| Export 100 orders CSV | < 3s | Background + download link |
| Status update 1 order | < 1s | Optimistic UI update |

## 10. Monitoring

```javascript
// Wrap costly operations với timer
function _timed(label, fn) {
  const start = Date.now();
  const result = fn();
  console.log(`[PERF] ${label}: ${Date.now() - start}ms`);
  return result;
}

// Dùng:
const locations = _timed('getMasterLocation', getMasterLocation);
const parsed    = _timed('parseAddress:' + rawAddress.slice(0,20), () => parseAddress(rawAddress, locations));
```
