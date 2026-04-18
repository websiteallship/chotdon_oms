# ARCHITECTURE — Mini-OMS

> Kiến trúc hệ thống, data flow, tech stack, và các quyết định kỹ thuật quan trọng.

---

## Tổng quan kiến trúc

```
┌─────────────────────────────────────────────────────┐
│                  GOOGLE SHEETS                       │
│  ┌─────────────┐  ┌──────────────┐                  │
│  │Config_Brand │  │Config_Mapping│                  │
│  └─────────────┘  └──────────────┘                  │
│  ┌──────────────┐  ┌─────────────────┐              │
│  │Master_Product│  │Master_Location  │              │
│  │(per Brand)   │  │(10.7K rows, VN) │              │
│  └──────────────┘  └─────────────────┘              │
│  ┌──────────────┐  ┌──────────────┐                  │
│  │ Data_Leads   │  │ Data_Orders  │                  │
│  └──────────────┘  └──────────────┘                  │
└──────────────────────────────────────────────────────┘
        ↕ Batch getValues() / setValues()
┌──────────────────────────────────────────────────────┐
│              GOOGLE APPS SCRIPT (GAS)                │
│  Config.gs   → Constants, helpers                    │
│  FieldMapping.gs → Module 1: Dynamic mapping         │
│  ProductParser.gs→ Module 2: SKU/qty/COD parse       │
│  AddressParser.gs→ Module 3: VN address fuzzy        │
│  ExportEngine.gs → Module 4: CSV 50-col build        │
│  Code.gs         → doGet(), exposed functions        │
│                                                       │
│  [CacheService] ← Master_Location 10.7K rows        │
│  [PropertiesService] ← Spreadsheet ID, config       │
└──────────────────────────────────────────────────────┘
        ↕ google.script.run (async RPC)
┌──────────────────────────────────────────────────────┐
│              WEB APP (HtmlService)                   │
│  HTML + Vanilla JS + Tailwind CDN                    │
│  Shoelace 2.20.1 (Web Components)                   │
│  Lucide Icons + Hyperlist (Virtual Scroll)           │
│                                                       │
│  Views: Dashboard | Import | Leads | Orders | Settings│
└──────────────────────────────────────────────────────┘
```

---

## Tech Stack

### Backend (GAS)

| Tech | Version | Vai trò |
|------|---------|---------|
| Google Apps Script | Runtime V8 | Server logic |
| SpreadsheetApp | - | Database (Sheets) |
| CacheService | - | Cache Master_Location |
| PropertiesService | - | Store config (IDs) |
| HtmlService | - | Serve Web App |
| Session | - | Current user email |

### Frontend

| Tech | Version | CDN | Vai trò |
|------|---------|-----|---------|
| HTML5 | - | - | Structure |
| Vanilla JS | ES2020 | - | Logic |
| Tailwind CSS | CDN | cdn.tailwindcss.com | Layout + utilities |
| Shoelace | 2.20.1 | jsDelivr | UI components |
| Lucide | latest | unpkg | Icon system |
| Hyperlist | latest | jsDelivr | Virtual scroll |
| Inter Font | - | Google Fonts | Typography |

---

## Data Flow

### Import Flow

```
User upload CSV
  ↓
Frontend: validateCsvFile() → size + extension check
  ↓
Frontend: callGAS('detectSchemaDiff', { csvText, brandCode, profileName })
  ↓
GAS: FieldMapping.detectSchemaDiff() → { matched, added, removed, fuzzy }
  ↓
Frontend: render diff banner
  ↓ (User confirm)
Frontend: callGAS('importLeadsBatch', { csvText, brandCode, profileName })
  ↓
GAS: Parse CSV text → rows[]
     FieldMapping.applyMapping() cho mỗi row
       → ProductParser.parseProductGAS() cho _product_text
       → AddressParser.parseAddressGAS() cho address  
       → PhoneNormalize cho SĐT
     Collect results → batch appendLeads()  [1 write call]
  ↓
GAS: return { count, batchId }
  ↓
Frontend: reload Leads table
```

### Chốt Đơn Flow

```
Sale click row → openSlideOver(leadId)
  ↓
Frontend: render parsed data từ AppState (đã load)
  ↓
Sale chọn màu (nếu sản phẩm có biến thể màu)
  ↓
Sale click "Gọi L1" / "Chốt đơn" / "Thất bại"
  ↓
Frontend: validateConfirmForm() / validateFailForm()
  ↓ (pass)
callGAS('updateLeadStatus', { leadId, status, ... })
  ↓
GAS: canTransition(currentStatus, newStatus) → validate
     validateForConfirm(lead, masterProducts) → check required fields
     Append to _StatusLog JSON
     getSheet(DATA_LEADS).setValues()  [1 write call]
  ↓
GAS: return { data: updatedRow, error }
  ↓
Frontend: update row in AppState → re-render badge
```

### Export Flow

```
Sale checkbox multiselect → click "Export CSV"
  ↓
Frontend: callGAS('exportOrders', { leadIds, brandCode })
  ↓
GAS: ExportEngine.exportOrdersToCSV(leadIds)
     → Đọc Data_Leads batch
     → buildCSVRow() cho mỗi order → 50-col array
     → Join thành CSV string
     → markAsExported(leadIds)
  ↓
GAS: return { data: csvContent }
  ↓
Frontend: triggerDownload(csvContent, filename)
```

---

## Database Design

### 6 Sheets

| Sheet | Rows expected | Ai ghi |
|-------|--------------|--------|
| `Config_Brand` | < 20 | Admin |
| `Config_Mapping` | < 200 | Admin |
| `Master_Product` | < 200 | Admin (import CSV) |
| `Master_Location` | 10,776 (fixed) | Admin (import once) |
| `Data_Leads` | 0 – 10,000+ | GAS (auto) |
| `Data_Orders` | 0 – 10,000+ | GAS (auto) |

Chi tiết columns xem [DATA-SCHEMA.md](./DATA-SCHEMA.md).

---

## Brand → Profile → Data Hierarchy

```
Brand (Config_Brand)
  ├── Profile A (Config_Mapping: Brand × SourceName × Version)
  │     └── Data rows (Data_Leads: _Brand + _Profile + _BatchId)
  ├── Profile B
  │     └── Data rows
  └── Product Catalog (Master_Product scoped by Brand_Code)
```

**Ví dụ:**
```
ALL (Allship)
  ├── LadiPage v1 → rows từ ladipage_2026_04.csv
  ├── LadiPage v2 → rows từ ladipage_2026_05.csv (sau khi update mapping)
  ├── TikTok v1  → rows từ tiktok_2026_04.csv
  └── Master_Product: AS5018OR, AS5018BL, AS6018OR, AS6018BL

ZPT (Zapati)
  ├── LadiPage v1 → rows từ zapati_ladipage.csv
  └── Master_Product: D005BK38..D005CR44, T003BK38..T003BR44 (105 SKU)
```

---

## Performance Architecture

### CacheService chunked (Master_Location)

```
Master_Location (10,776 rows) ~2MB khi JSON
  ↓ serialize
~22 chunks × 90KB
  ↓ CacheService.putAll(entries, 21600)  ← 6h TTL
  ↓
getMasterLocation() → CacheService.get() → parse
                    → fallback Sheet nếu cache miss
```

Cache miss overhead: ~1-2s để đọc sheet + ghi cache.  
Cache hit overhead: ~50-200ms.

### Batch Operations

```
❌ Sai:          Sheet.getRange(i, j).getValue()  ← N API calls
✅ Đúng: data = Sheet.getDataRange().getValues() ← 1 API call
         Process data trong memory JavaScript
         Sheet.getRange(...).setValues(result)    ← 1 API call
```

### Virtual Scroll

```
Total leads: 1000 rows
Visible rows: ~20 (viewport)
DOM nodes rendered: ~25 (± buffer)
Hyperlist re-renders on scroll: ~5ms
```

---

## Security Model

| Layer | Control |
|-------|---------|
| Spreadsheet access | Google account permissions |
| Script access | GAS deployment scope |
| App-level roles | PropertiesService: USER_ROLES JSON |
| Data isolation | Brand scoping trong mọi query |
| Source protection | Không bao giờ write vào file gốc |

### Clone Workflow

```
User paste URL (source)
  ↓
GAS: verify can read (try getName())
  ↓
GAS: source.copy('[OMS-WORK] ' + name)  ← tạo clone
  ↓
GAS: PropertiesService.setProperty('SPREADSHEET_ID', clone.getId())
  ↓
Tất cả operations từ đây → chỉ trên clone
Source KHÔNG BAO GIỜ bị touch lại
```

---

## GAS Quota Limits

| Resource | Limit | Strategy của Mini-OMS |
|----------|-------|----------------------|
| Script runtime | 6 phút | Batch import ≤ 500 rows/lần |
| Spreadsheet read/write | Rate limited | 1 batch call per operation |
| CacheService value | 100KB | Chunk 90KB |
| CacheService TTL | 6h max | Rebuild on miss |
| Cells read/day | 10M | Không loop cell |

---

## Quyết định kỹ thuật quan trọng

| Quyết định | Lý do |
|-----------|-------|
| Không dùng React/Vue | GAS HtmlService không hỗ trợ bundler; CDN simpler |
| Shoelace 2.20.1 freeze version | Stable API, Web Awesome migrate sau MVP |
| Map by header name | Chống vỡ khi source thêm/xóa/đổi tên cột |
| Clone sheet | Bảo vệ data gốc; user có thể re-clone nếu cần |
| Màu conditional mandatory | Sản phẩm 1 SKU không cần màu; đa SKU bắt buộc |
| CacheService chunked | Master_Location > 100KB, cần split |
| Versioned profiles | Data cũ không bị ảnh hưởng khi update mapping |
| _Extra JSON | Zero data loss khi schema thay đổi |
