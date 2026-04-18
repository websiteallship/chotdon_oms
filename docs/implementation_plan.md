# Mini-OMS: Tool Import OMS trên Google Apps Script

## Bối cảnh

Xây dựng công cụ tự động hóa chuyển đổi data lead thô (từ LadiPage, Zapati, TikTok, Facebook) → file CSV chuẩn `Template_Import_OR.csv` để import vào hệ thống OMS (kho vận). Nền tảng: Google Sheets + Google Apps Script + HTML Web App.

---

## Phân tích Data

### Input Sources (đã phân tích)

#### LadiPage (Dao cắt băng keo)
| Cột | Ví dụ | Vai trò |
|-----|-------|---------|
| `Ngày` | `2026-04-14 6:21:37` | Timestamp |
| `Tên` | `Nguyễn minh Hải` | → Người mua |
| `SĐT` | `84973792368` | → Điện thoại (cần chuẩn hóa bỏ prefix 84) |
| `Địa chỉ` | `33 bình thung, bình an, dĩ an, Bình Dương` | → Address Parser |
| `Sản phẩm` | `Mua 2 cây dao cắt 229k + FREESHIP` | → Product Parser (qty) |
| `Loại` | `Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm` | → Product Parser (SKU) |

#### Zapati (Giày dép)
| Cột | Ví dụ | Vai trò |
|-----|-------|---------|
| `Tên` | `Cong Ly Truong` | → Người mua |
| `SĐT` | `929296907` | → Điện thoại |
| `Size` | `SIZE 39` | → Ghi chú SKU |
| `Sản phẩm` | `Mua 1 đôi giá 269k + Freeship...` | → Product Parser (qty) |
| `Màu sắc` | `Màu Xanh Navy` | → Product Parser (variant) |
| `Địa chỉ` | `340/54/40 Lê đức thọ, Phường 13, Quận Gò Vấp...` | → Address Parser |

### Output: Template_Import_OR.csv (50 cột)

**Cột bắt buộc cần fill:**

| Cột | Nguồn | Logic |
|-----|-------|-------|
| `Mã OR đối tác` | Auto-gen | `SO` + `YYYYMMDD` + sequence |
| `SKU (Barcode)` | Product Parser | Map từ `Loại`/`Màu sắc` → Master_Product |
| `Mã SKU đối tác` | Master_Product | = SKU |
| `Số lượng` | Product Parser | Regex bóc từ cột "Sản phẩm" |
| `Loại` | Hardcode | `Order` |
| `Mã kho` | Config | `KQ7` |
| `BizType` | Hardcode | `B2C` |
| `Người mua` | Field Mapping | Cột `Tên` |
| `Điện thoại` | Field Mapping | Cột `SĐT` (chuẩn hóa) |
| `Địa chỉ giao hàng` | Field Mapping | Cột `Địa chỉ` (nguyên bản) |
| `Tên phường/xã` | Address Parser | Fuzzy match `Master_Location` |
| `Tên quận/huyện` | Address Parser | Fuzzy match `Master_Location` |
| `Tên tỉnh/TP` | Address Parser | Fuzzy match `Master_Location` |
| `Địa chỉ` | Address Parser | Phần còn lại (street) |
| `Quận/huyện` | Address Parser | DistrictCode |
| `Phường/xã` | Address Parser | WardCode |
| `Mã Tình trạng hàng hóa` | Hardcode | `NEW` |
| `Thu hộ` | Product Parser | Giá trị tiền từ cột "Sản phẩm" |

### Master Data (đã phân tích)

#### Master_Product (Dao cắt)
| SKU | Mẫu/Keyword | Màu | 
|-----|-------------|------|
| `AS5018OR` | 5018, size 2 inches | cam/orange |
| `AS5018BL` | 5018, size 2 inches | xanh dương/blue |
| `AS6018OR` | 6018, size 2.5 inches | cam/orange |
| `AS6018BL` | 6018, size 2.5 inches | xanh dương/blue |

#### Master_Location
- **10,776 records**: WardCode, Ward, DistrictCode, District, ProvinceCode, ProvinceName
- Cấu trúc 3 cấp: Tỉnh → Quận/Huyện → Phường/Xã

---

## Proposed Architecture

```
┌──────────────────────────────────────────────────┐
│              Google Spreadsheet                  │
├──────────────────────────────────────────────────┤
│ Config_Brand  (ALL, ZPT, ...)                    │
│   └─ Config_Mapping  (per Brand × Source)        │
│   └─ Master_Product  (per Brand)                 │
│ Master_Location (shared, 10.7K rows)             │
├──────────────────────────────────────────────────┤
│ Data_Leads   (raw import, tagged by Brand)       │
│ Data_Orders  (processed, ready for export)       │
└──────────────────────────────────────────────────┘
        ↕ Google Apps Script Backend
┌──────────────────────────────────────────────────┐
│  Module 1: Dynamic Field Mapping (per Profile)   │
│  Module 2: Product Parser (scoped by Brand)      │
│  Module 3: Address Parser (shared)               │
│  Module 4: Export Engine (CSV Generator)         │
└──────────────────────────────────────────────────┘
        ↕ HTML Service
┌──────────────────────────────────────────────────┐
│  Web App UI — Brand switcher ở top nav           │
│  - Dashboard (filter by Brand)                   │
│  - Import (chọn Brand → chọn Profile)            │
│  - Chốt Đơn (scoped by Brand)                   │
│  - Quản Lý Đơn + Export CSV                      │
│  - Cài Đặt (Brands, Profiles, Products)          │
└──────────────────────────────────────────────────┘
```

---

## Proposed Changes

### 1. Google Sheets Structure

#### [NEW] Sheet: `Config_Brand`
Quản lý các Brand/đối tác cấp cao nhất:

| Brand_Code | Brand_Name | Partner_Code | Mã kho | BizType | Active |
|-----------|------------|-------------|--------|---------|--------|
| ALL | Allship - Dao cắt băng keo | ALL | KQ7 | B2C | YES |
| ZPT | Zapati - Dép da nam | ZPT | KQ7 | B2C | YES |

- Mỗi Brand có OMS defaults riêng (Mã kho, BizType, Branchcode...)
- `Partner_Code` = Mã đối tác trong hệ thống OMS
- Sau này thêm Brand mới chỉ cần thêm row, không sửa code

#### [NEW] Sheet: `Config_Mapping`
Cấu hình mapping cho từng **Profile** (= Brand × Source).
**Thiết kế chống vỡ schema** — mapping theo tên header, không theo vị trí cột:

| Brand_Code | Profile_Name | Version | Source_Column | Target_Column | Transform | Required | Default |
|-----------|-------------|---------|---------------|---------------|-----------|----------|---------|
| ALL | LadiPage | 1 | Tên | Người mua | none | YES | |
| ALL | LadiPage | 1 | SĐT | Điện thoại | phone_normalize | YES | |
| ALL | LadiPage | 1 | Địa chỉ | Địa chỉ giao hàng | none | YES | |
| ALL | LadiPage | 1 | Sản phẩm | _product_text | product_parse | YES | |
| ALL | LadiPage | 1 | Loại | _product_type | sku_resolve | YES | |
| ALL | LadiPage | 1 | Ghi chú | _note | none | NO | |
| ALL | TikTok | 1 | ... | ... | ... | ... | |
| ZPT | LadiPage | 1 | Tên | Người mua | none | YES | |
| ZPT | LadiPage | 1 | SĐT | Điện thoại | phone_normalize | YES | |
| ZPT | LadiPage | 1 | Màu sắc | _color | none | YES | |
| ZPT | LadiPage | 1 | Size | Ghi chú SKU | none | YES | |

**Composite key**: `Brand_Code` + `Profile_Name` + `Version` xác định duy nhất 1 bộ mapping.

> [!IMPORTANT]
> **Schema Evolution Strategy**: Xem chi tiết tại section "9. Chống vỡ dữ liệu khi source thay đổi" bên dưới.

#### [NEW] Sheet: `Master_Product`
Import từ file danh sách sản phẩm theo Brand. **Mỗi SKU thuộc đúng 1 Brand:**

| Brand_Code | SKU | Product_Name | Keywords | Color_Keywords | Model_Code | Size | Price |
|-----------|-----|-------------|----------|----------------|------------|------|-------|
| ALL | AS5018OR | Dao cắt 2 inches cam | 5018,2 inch | cam,orange | 5018 | | 35000 |
| ALL | AS5018BL | Dao cắt 2 inches xanh | 5018,2 inch | xanh,blue,xanh dương | 5018 | | 35000 |
| ALL | AS6018OR | Dao cắt 2.5 inches cam | 6018,2.5 inch | cam,orange | 6018 | | 40000 |
| ZPT | D005BK40 | Dép ZAPATI D005 Đen Trơn 40 | D005,Hero | đen trơn,bk | D005 | 40 | 269000 |
| ZPT | D005NV39 | Dép ZAPATI D005 Xanh Navy 39 | D005,Hero | xanh navy,nv | D005 | 39 | 269000 |
| ZPT | T003BR42 | Dép ZAPATI T003 Nâu 42 | T003,Riva | nâu,br | T003 | 42 | |

Product Parser tìm SKU **chỉ trong scope Brand** → tránh nhầm cross-brand.

#### [NEW] Sheet: `Master_Location`
Import từ `Template_Import_OR quan huyen.csv` (10,776 rows)

#### [NEW] Sheet: `Data_Leads`
Raw data + management columns:

| _ID | _Brand | _Profile | _ProfileVersion | _Status | _Sale | _ImportedAt | _BatchId | _Extra | [mapped columns] |

- `_Brand`: Brand_Code (ALL / ZPT) — dùng filter UI và scope product search
- `_Profile`: Profile_Name (LadiPage / TikTok / Facebook)
- `_ProfileVersion`: Version của Config_Mapping lúc import
- `_BatchId`: ID batch import (nhóm các rows cùng 1 lần upload)
- `_Extra`: JSON chứa tất cả cột unmapped từ source (không mất data)

#### [NEW] Sheet: `Data_Orders`
50 cột theo chuẩn Template_Import_OR.csv

---

### 2. Google Apps Script Files

#### [NEW] `Code.gs` - Main entry + Web App serving

```
function doGet(e) → serve HTML Web App
function onOpen() → custom menu
```

#### [NEW] `Config.gs` - Constants & configuration

```
SPREADSHEET_ID, SHEET_NAMES, DEFAULT_VALUES (Mã kho, BizType, etc.)
```

#### [NEW] `FieldMapping.gs` - Module 1: Dynamic Field Mapping

```
getMapping(profileName) → reads Config_Mapping
applyMapping(rawHeaders, rawRow, profileName) → { mapped, extra, warnings }
detectSchemaDiff(profileName, incomingHeaders) → { added[], removed[], matched[] }
Transforms: phone_normalize, product_parse, sku_resolve
```

**Core principle: Map by header name, NEVER by column index.**

**Logic phone_normalize:**
- `84973792368` → `0973792368` (bỏ prefix 84, thêm 0)
- `985814241` → `0985814241` (thêm 0 nếu 9 digit)
- `0909080908` → giữ nguyên

#### [NEW] `ProductParser.gs` - Module 2: Product Parser

```
parseProduct(productText, productType, colorText)
→ { sku, quantity, price, notes }
```

**Logic bóc tách:**
1. **Quantity**: Regex `Mua\s+(\d+)` từ cột Sản phẩm → quantity
2. **Model Code**: Regex `(\d{4})` từ cột Loại (VD: "Mẫu **5018**") 
3. **Color**: Default cam (OR) nếu không chỉ định màu, hoặc parse "xanh dương" → BL
4. **SKU resolve**: `AS` + ModelCode + ColorCode → `AS5018OR`
5. **Price/COD**: Regex `(\d+)k` → giá trị thu hộ

**Ví dụ parse:**
| Input Sản phẩm | Input Loại | → SKU | → Qty |
|----------------|-----------|-------|-------|
| `Mua 2 cây dao cắt 229k` | `Mẫu 5018` | AS5018OR | 2 |
| `Mua 5 cây dao cắt 509k` | `Mẫu 6018` | AS6018OR | 5 |
| `Mua 1 đôi giá 269k` | (Zapati) | (from color) | 1 |

#### [NEW] `AddressParser.gs` - Module 3: Address Parser

```
parseAddress(rawAddress)
→ { province, district, ward, street, provinceCode, districtCode, wardCode }
```

**Algorithm:**
1. Split bằng dấu phẩy → segments[]
2. **Reverse scan** (từ cuối lên): segment cuối thường là Tỉnh/TP
3. **Normalize**: lowercase, bỏ dấu, bỏ prefix "tỉnh/thành phố/tp/quận/huyện/phường/xã/thị trấn"
4. **Fuzzy match** với Master_Location:
   - Province: exact match hoặc Levenshtein distance ≤ 2
   - District: match trong province đã tìm
   - Ward: match trong district đã tìm
5. **Street**: Các segment còn lại ghép thành địa chỉ chi tiết

**Ví dụ parse:**

| Input | Province | District | Ward | Street |
|-------|----------|----------|------|--------|
| `33 bình thung, bình an, dĩ an, Bình Dương` | Bình Dương | Dĩ An | Bình An | 33 bình thung |
| `174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM` | TP HCM | Phú Nhuận | Phường 4 | 174 Thích Quảng Đức |
| `Đình tri lai thôn tri lai đồng thái ba vì hà nội` | Hà Nội | Ba Vì | Đồng Thái | Đình tri lai thôn tri lai |

#### [NEW] `ExportEngine.gs` - Module 4: CSV Export

```
generateOrderId(date) → SO + YYYYMMDD + seq
buildCSVRow(orderData) → 50-column array
exportToCSV(orderIds[]) → CSV blob download
```

#### [NEW] `WebApp.html` - Standalone Web App (Mini Chốt Đơn)

Deploy as standalone Web App, hỗ trợ 3-5 Sale đồng thời.

```
- Tab 1: Dashboard (tổng quan đơn hàng, thống kê)
- Tab 2: Import Data (chọn Profile, upload CSV)
- Tab 3: Chốt Đơn (review leads, parse preview, gọi điện chốt, note đóng gói)
- Tab 4: Quản Lý Đơn (đã chốt, export CSV)
- Tab 5: Cài Đặt (Spreadsheet link, profiles, product catalog)
```

**Chốt Đơn Flow:**
1. Sale chọn lead → xem parsed data (sản phẩm, địa chỉ, giá)
2. Sale gọi điện → confirm/edit thông tin
3. Sale nhập "Ghi chú đóng gói" (trường riêng trong app)
4. Bấm "Chốt Đơn" → push sang Data_Orders

---

## Resolved Decisions

### 1. Spreadsheet ID → Setting-based Configuration
- User paste link Google Sheet vào Settings panel
- App extract Spreadsheet ID từ URL
- **TUYỆT ĐỐI không sửa data trong sheet gốc** → Tạo 1 Spreadsheet mới (clone) làm working database
- Flow: User paste link → App tạo copy → Lưu copy ID vào PropertiesService

### 2. Product Catalog → Dynamic & Extensible
- Master_Product thiết kế dạng **generic catalog** có thể setting tùy theo loại sản phẩm
- Hỗ trợ nhiều đối tác (Mã đối tác: `ALL` = Allship dao cắt, `ZPT` = Zapati dép)
- SKU pattern: `{ModelCode}{ColorCode}{Size}` (VD: `D005NV39`, `AS5018OR`)
- UI cho phép import/quản lý catalog từ CSV hoặc nhập tay
- Hiện tại testing với 2 dòng: **Dao cắt Allship** (4 SKU) + **Dép Zapati** (105 SKU)

#### Zapati Full Catalog (đã phân tích từ CSV, 105 SKU)

| Model | Tên dòng | Loại | Màu | Color Code | Size Range |
|-------|----------|------|-----|------------|------------|
| D005 | Hero | Dép đế PU | Đen Trơn | BK | 38-44 |
| D005 | Hero | Dép đế PU | Đen Nhám | MB | 38-44 |
| D005 | Hero | Dép đế PU | Xám | GY | 38-44 |
| D005 | Hero | Dép đế PU | Xanh Navy | NV | 38-44 |
| D005 | Hero | Dép đế PU | Cá Sấu | CR | 38-44 |
| D004 | Amber | Dép đế PU | Đen | BK | 38-44 |
| D003 | Petra | Dép đế PU | Đen | BK | 38-44 |
| D002 | Silva | Dép đế PU | Đen | BK | 38-44 |
| D001 | Terra | Dép đế PU | Đen | BK | 38-44 |
| T003 | Riva | Dép đế trấu quai song song | Đen / Nâu | BK / BR | 38-44 |
| T002 | Nova | Dép đế trấu quai chéo | Đen / Nâu | BK / BR | 38-44 |
| T001 | Corsa | Dép đế trấu quai bản H | Đen / Nâu | BK / BR | 38-44 |

**Color code mapping cho Product Parser:**

| Màu sắc (input từ LadiPage/Zapati) | Color Code |
|-------------------------------------|------------|
| Đen, Đen Trơn, Black | BK |
| Đen Nhám, Matte Black | MB |
| Nâu, Brown | BR |
| Xám, Grey, Gray | GY |
| Xanh Navy, Navy | NV |
| Cá Sấu, Crocodile | CR |
| Cam, Orange | OR |
| Xanh, Xanh Dương, Blue | BL |

### 3. Thu hộ (COD) → Parse từ text, chuyển thành Number
- Regex parse: `(\d+)k` → × 1000 = giá trị thực
- VD: `229k` → `229000`, `199k` → `199000`
- Mapping vào 4 trường tiền trong Template_Import_OR:
  - `Giá` = đơn giá sản phẩm (từ Master_Product)
  - `Giảm Giá` = 0 (default, Sale có thể edit)
  - `Thu hộ` = giá trị parse từ text (tổng tiền COD)
  - `Khai giá` = 0 (default)

### 4. Web App → Standalone Mini CRM
- Deploy as standalone Google Web App
- Hỗ trợ 3-5 Sale concurrent access
- Phân quyền đơn giản: Admin (setting, import, export) + Sale (chốt đơn)
- Session tracking via `Session.getActiveUser().getEmail()`

### 5. Ghi chú Mapping
- Cột "Loại" (col 7 LadiPage, free-text) → map vào **`Ghi chú`** (cột 25 Template)
- **`Ghi chú đóng gói`** (cột 27 Template) → trường riêng trong Web App, Sale nhập khi chốt đơn

---

## Tech Stack

### Frontend (trong GAS HtmlService)

| Library | Version | CDN | Vai trò |
|---------|---------|-----|---------|
| **Shoelace** (Web Components) | 2.20.1 | jsDelivr | UI components (dialog, select, input, button, badge, tab, drawer) |
| **Lucide Icons** | latest | unpkg | Icon system (`data-lucide` attributes) |
| **Tailwind CSS** | CDN Play | cdn.tailwindcss.com | Layout & utility classes |
| **Hyperlist** | latest | jsDelivr | Virtual scrolling cho table lớn (10K+ rows) |

> [!NOTE]
> **Shoelace vs Web Awesome**: Shoelace đã sunset, Web Awesome là successor. Tuy nhiên Shoelace 2.20.1 vẫn stable trên CDN và đầy đủ components cần dùng. Migrate sang Web Awesome sau khi MVP hoàn thành.

> [!WARNING]
> **Tailwind CDN**: Chỉ dùng CDN cho development/prototype. Nếu cần production optimize → build CSS offline rồi inline vào HtmlService.

### CDN Links

```html
<!-- Shoelace Web Components -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/light.css" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/dark.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/shoelace-autoloader.js"></script>

<!-- Lucide Icons -->
<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>

<!-- Tailwind CSS (CDN Play) -->
<script src="https://cdn.tailwindcss.com"></script>

<!-- Virtual Scroll -->
<script src="https://cdn.jsdelivr.net/npm/hyperlist@latest/lib/index.js"></script>
```

### Performance Strategy (cho data 10K+ rows)

1. **Async Data Loading**: Serve HTML trước → `google.script.run` fetch data sau
2. **CacheService**: Cache Master_Location (10.7K rows) vào CacheService (max 6h, 100KB chunks)
3. **Batch Sheet Operations**: `Range.getValues()` / `setValues()` — 1 lần read/write cho toàn bộ range
4. **Virtual Scrolling**: Chỉ render rows visible trên viewport (~50 rows), dùng Hyperlist
5. **Pagination server-side**: Data_Leads load theo page 100 rows/lần
6. **Web Worker** (optional): Address parsing nặng có thể offload sang worker thread
7. **Debounced Search/Filter**: Tìm kiếm client-side với debounce 300ms

---

## Resolved Decisions (tiếp)

### 6. Màu sắc → Bắt buộc chỉ khi sản phẩm có biến thể màu
- Kiểm tra `Master_Product`: nếu `Model_Code` có **nhiều hơn 1 SKU** → màu là bắt buộc
- Nếu `Model_Code` chỉ có **đúng 1 SKU** (không có biến thể màu) → **tự động resolve SKU đó**, bỏ qua validation màu
- Nếu data source thiếu màu VÀ sản phẩm **có biến thể màu** → để trống, đánh dấu `⚠️ Thiếu màu`
- Khi Sale chốt đơn, hệ thống **validate bắt buộc** trường màu/SKU trước khi cho cập nhật trạng thái "Đã chốt" (nếu là sản phẩm nhiều SKU)
- UI: Hiển thị dropdown chọn màu (filter theo Model đã parse được), highlight đỏ nếu chưa chọn

### 7. Combo/Tặng kèm → Tính tổng thực giao
- `"Mua 5 cây + TẶNG 1 CÂY"` → **qty = 6** (tổng thực tế giao cho kho xuất)
- Ghi chú tự động: `"Mua 5 + Tặng 1"` vào cột `Ghi chú SKU`

**Product Parser logic cho combo text:**

| Pattern (Regex) | Ví dụ | qty_paid | qty_free | total_qty |
|----------------|-------|----------|----------|-----------|
| `Mua\s+(\d+).*TẶNG\s+(\d+)` | Mua 5 cây + TẶNG 1 CÂY | 5 | 1 | 6 |
| `Mua\s+(\d+)` (no tặng) | Mua 2 cây dao cắt 229k | 2 | 0 | 2 |
| `Mua\s+(\d+)\s+đôi` | Mua 1 đôi giá 269k | 1 | 0 | 1 |

**Config_Mapping mở rộng cho LadiPage promo text:**

Cột `Sản phẩm` ở LadiPage chứa cả qty + giá + promo trong 1 chuỗi. Parser cần:
1. Bóc `qty_paid` + `qty_free` từ text
2. Bóc `price_text` (229k) làm Thu hộ
3. Detect `FREESHIP` flag → set shipping = 0
4. Cột `Loại` (Mẫu 5018/6018) → resolve Model Code

**UX Chốt Đơn — xử lý combo:**
- Parsed result hiển thị rõ: `5 + 🎁1 = 6 cây | AS5018OR`
- Sale có thể override qty nếu khách thay đổi khi gọi điện
- Badge nhỏ `🎁 +1 free` bên cạnh qty field

### 8. Trạng thái Chốt Đơn (Order Status Workflow)

```mermaid
stateDiagram-v2
    [*] --> Mới: Import data
    Mới --> Gọi_L1: Sale gọi lần 1
    Gọi_L1 --> Đã_Chốt: Khách đồng ý
    Gọi_L1 --> Gọi_L2: Không nghe / hẹn lại
    Gọi_L2 --> Đã_Chốt: Khách đồng ý
    Gọi_L2 --> Gọi_L3: Không nghe / hẹn lại
    Gọi_L3 --> Đã_Chốt: Khách đồng ý
    Gọi_L3 --> Thất_Bại: Không chốt được
    Gọi_L1 --> Thất_Bại: Từ chối ngay
    Gọi_L2 --> Thất_Bại: Từ chối
    Đã_Chốt --> [*]: Export CSV
    Thất_Bại --> [*]: Archive
```

**Status codes:**

| Code | Label | Màu badge | Mô tả |
|------|-------|-----------|-------|
| `NEW` | Mới | 🔵 Blue | Vừa import, chưa xử lý |
| `CALL_1` | Gọi lần 1 | 🟡 Yellow | Sale đã gọi lần 1 |
| `CALL_2` | Gọi lần 2 | 🟠 Orange | Gọi lại lần 2 |
| `CALL_3` | Gọi lần 3 | 🔴 Red | Gọi lần cuối |
| `CONFIRMED` | Đã chốt | 🟢 Green | Khách đồng ý, data validated |
| `FAILED` | Thất bại | ⚫ Gray | Không chốt được |

**Lý do thất bại (chọn 1):**

| Code | Label |
|------|-------|
| `NO_ANSWER` | Không nghe máy |
| `NOT_BUY` | Không mua hàng |
| `HIGH_PRICE` | Giá cao |
| `WRONG_NUMBER` | Nhầm số |
| `OTHER` | Khác (nhập lý do) |

**UI flow khi chuyển trạng thái:**
1. Sale bấm nút trạng thái tiếp theo → Dialog xác nhận
2. Nếu chuyển sang `CONFIRMED`: validate bắt buộc (SKU, màu, địa chỉ, SĐT) → báo lỗi nếu thiếu
3. Nếu chuyển sang `FAILED`: bắt buộc chọn lý do thất bại (dropdown) + optional ghi chú
4. Mỗi lần chuyển trạng thái → log timestamp + Sale email vào lịch sử

**Data_Leads bổ sung cột quản lý:**

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| `_Status` | Text | Status code (NEW/CALL_1/CALL_2/CALL_3/CONFIRMED/FAILED) |
| `_Sale` | Text | Email Sale phụ trách |
| `_FailReason` | Text | Mã lý do thất bại |
| `_FailNote` | Text | Ghi chú thất bại (khi chọn OTHER) |
| `_PackingNote` | Text | Ghi chú đóng gói (Sale nhập khi chốt) |
| `_StatusLog` | Text | JSON array: `[{status, by, at, note}]` |
| `_LastCallAt` | DateTime | Timestamp lần gọi gần nhất |

### 9. Chống vỡ dữ liệu khi source thay đổi (Schema Evolution)

**Vấn đề**: LadiPage/Zapati có thể thêm/xóa/đổi tên cột bất cứ lúc nào (VD: thêm cột "Quà tặng", đổi "Loại" thành "Mẫu sản phẩm").

**Nguyên tắc thiết kế:**

> [!CAUTION]
> **KHÔNG BAO GIỜ** map cột theo vị trí (A, B, C...). **LUÔN** map theo tên header. Đây là nguyên tắc cốt lõi chống vỡ data.

**3 tầng bảo vệ:**

#### Tầng 1: Import-time Schema Detection

Khi user upload CSV mới, trước khi import, hệ thống chạy `detectSchemaDiff()`:

```
Incoming headers:  [Ngày, Tên, SĐT, Địa chỉ, Sản phẩm, Loại, Quà tặng, Ghi chú]
Mapping expects:   [Tên, SĐT, Địa chỉ, Sản phẩm, Loại]

→ Result:
  matched:  [Tên, SĐT, Địa chỉ, Sản phẩm, Loại]     ✅ 5/5 required OK
  added:    [Ngày, Quà tặng, Ghi chú]                   ⚠️ Cột mới (unmapped)
  removed:  []                                            ✅ Không mất cột nào
```

**UI hiển thị kết quả diff trước khi import:**

| Trạng thái | Hành động |
|-----------|-----------|
| ✅ Tất cả required columns matched | Cho import bình thường |
| ⚠️ Có cột mới (unmapped) | Cho import, lưu cột mới vào `_Extra`, hiện banner gợi ý Admin update mapping |
| 🔴 Thiếu required column | **Block import**, yêu cầu Admin update Config_Mapping trước |
| 🟡 Cột required bị đổi tên (fuzzy match >80%) | Gợi ý: "Có phải 'Mẫu sản phẩm' = 'Loại' không?" → Admin confirm |

#### Tầng 2: Unmapped Column Preservation (`_Extra`)

Mọi cột trong CSV mà **không nằm trong Config_Mapping** → tự động gom vào JSON `_Extra`:

```json
{
  "Ngày": "2026-04-14 6:21:37",
  "Quà tặng": "Tặng 1 móc khóa",
  "Ghi chú": "Kiểm tra ok mới nhận",
  "Link URL": "https://...",
  "utm_source": "adsfb"
}
```

→ **Không bao giờ mất data**, dù chưa map.  
→ Admin có thể xem `_Extra` trong UI và quyết định thêm mapping rule sau.

#### Tầng 3: Versioned Profile

Khi Admin cập nhật Config_Mapping (thêm mapping cho cột "Quà tặng"):

1. Tăng `Version` từ 1 → 2
2. Data cũ (imported dưới Version 1) giữ nguyên, field "Quà tặng" nằm trong `_Extra`
3. Data mới (imported dưới Version 2) sẽ map "Quà tặng" vào Target Column đúng
4. Có thể chạy **re-process** data cũ với mapping mới (optional, admin trigger)

**Ví dụ khi LadiPage thêm cột "Quà tặng":**

```
Bước 1: Sale upload CSV → System detect cột mới "Quà tặng"
Bước 2: Banner: "⚠️ Phát hiện 1 cột mới: Quà tặng — Dữ liệu đã lưu vào Extra"
Bước 3: Admin vào Settings → Thêm mapping rule:
         Source: "Quà tặng" → Target: "Ghi chú SKU" → Transform: "append"
Bước 4: Version tăng lên 2 → các file import sau tự động map
```

**Admin UI trong tab Cài Đặt:**

```
┌────────────────────────────────────────────────────┐
│ Profile: LadiPage_DaoCat                    v2 ▾  │
├────────────────────────────────────────────────────┤
│ ✅ Tên        → Người mua          [none]    REQ  │
│ ✅ SĐT        → Điện thoại         [phone]   REQ  │
│ ✅ Địa chỉ    → Địa chỉ giao hàng  [none]    REQ  │
│ ✅ Sản phẩm   → _product_text      [parse]   REQ  │
│ ✅ Loại       → _product_type      [sku]     REQ  │
│ 🆕 Quà tặng   → Ghi chú SKU       [append]  OPT  │
│                                                    │
│ [+ Thêm mapping]  [Import từ CSV header]           │
│                                                    │
│ ⚠️ 3 cột chưa map: Ngày, Link URL, utm_source     │
│    [Xem Extra data] [Map tất cả]                   │
└────────────────────────────────────────────────────┘
```

### 10. Multi-Brand Architecture (Brand → Profile → Data)

**Vấn đề**: Cùng 1 sản phẩm (dao cắt Allship) có thể nhận data từ nhiều nguồn khác nhau (LadiPage, TikTok, Facebook). Mỗi nguồn có structure CSV khác nhau. Cần quản lý tách bạch.

**Hierarchy:**

```mermaid
graph TD
    A["🏢 Brand: ALL (Allship)"] --> B["📋 Profile: LadiPage v1"]
    A --> C["📋 Profile: TikTok v1"]
    A --> D["📋 Profile: Facebook v1"]
    E["🏢 Brand: ZPT (Zapati)"] --> F["📋 Profile: LadiPage v1"]
    E --> G["📋 Profile: Shopee v1"]
    
    B --> H["📦 Master_Product (ALL scope)"]
    C --> H
    D --> H
    F --> I["📦 Master_Product (ZPT scope)"]
    G --> I
```

**Quan hệ dữ liệu:**

| Tầng | Key | Chức năng | Ví dụ |
|------|-----|-----------|-------|
| **Brand** | `Brand_Code` | Đối tác/dòng sản phẩm, sở hữu catalog riêng | ALL, ZPT |
| **Profile** | `Brand_Code` + `Profile_Name` | Nguồn data, column mapping riêng | ALL×LadiPage, ALL×TikTok |
| **Data** | `_Brand` + `_Profile` + `_BatchId` | Từng batch import | ALL×LadiPage×batch_001 |

**Import Flow khi cùng Brand, khác Source:**

```
Scenario: Allship đang chạy LadiPage, nay thêm TikTok Ads

Bước 1: Admin vào Cài Đặt → Brand "ALL" → [+ Thêm Profile]
Bước 2: Đặt tên "TikTok", upload 1 file CSV mẫu từ TikTok
Bước 3: Hệ thống đọc headers → hiển thị UI mapping:
         ┌─────────────────────────────────────────┐
         │ TikTok Header        → Target Column    │
         ├─────────────────────────────────────────┤
         │ contact_name         → Người mua    ✅  │
         │ phone                → Điện thoại   ✅  │
         │ address              → Địa chỉ GH   ✅  │
         │ product_name         → _product_text ✅  │
         │ variant              → _product_type ✅  │
         │ gift_item            → ? (chưa map) ⚠️  │
         └─────────────────────────────────────────┘
Bước 4: Admin confirm mapping → Lưu Config_Mapping (Brand=ALL, Profile=TikTok, v1)
Bước 5: Sale import CSV TikTok → chọn Brand "ALL" → Profile "TikTok"
         → Product Parser dùng CÙNG catalog ALL (AS5018OR, AS6018OR...)
```

**UI: Brand Switcher ở top nav**

```
┌─────────────────────────────────────────────────────────┐
│ 🏭 [ALL ▾] Allship    │ Dashboard │ Import │ Chốt Đơn  │
├─────────────────────────────────────────────────────────┤
│  ┌──────────┐                                           │
│  │ ✅ ALL   │  ← active brand                          │
│  │    ZPT   │                                           │
│  │ ── ── ── │                                           │
│  │ + Thêm   │                                           │
│  └──────────┘                                           │
└─────────────────────────────────────────────────────────┘
```

- Mọi view (Dashboard, Leads, Orders) filter theo Brand đang active
- Sale chỉ thấy data thuộc Brand được assign
- Export CSV cũng scoped theo Brand (mỗi Brand export riêng)

**Khi thêm Brand mới (không cần sửa code):**

1. Admin thêm row vào Config_Brand: `NKE | Nike Fake | NKE | KQ7 | B2C`
2. Import Master_Product CSV cho brand NKE
3. Tạo Profile mapping cho nguồn data (LadiPage/TikTok/...)
4. Done — Sale bắt đầu import và chốt đơn cho brand mới

---

## UI/UX Design System

### Triết lý thiết kế

> **"Công cụ làm việc, không phải showroom."**
> Design phục vụ tốc độ và độ chính xác. Sale cần xử lý hàng trăm đơn/ngày — UI phải đưa thông tin quan trọng vào tầm mắt ngay lập tức, giảm thiểu click, không gây phân tâm.

| Nguyên tắc | Áp dụng |
|-----------|---------|
| **Information density** | Hiển thị nhiều thông tin nhất trong không gian nhỏ nhất có thể đọc được |
| **Status-first** | Trạng thái đơn hàng phải nhìn thấy ngay, không cần hover |
| **Action clarity** | Mỗi màn hình chỉ có 1 primary action rõ ràng |
| **Zero decoration** | Không shadow nặng, gradient, animation phức tạp — chỉ functional |

---

### Design Tokens

#### Color Palette

```css
/* Neutral (base) */
--color-bg:         #FFFFFF;   /* page background */
--color-surface:    #F9FAFB;   /* card, table row alt */
--color-border:     #E5E7EB;   /* divider, input border */
--color-text-pri:   #111827;   /* headings, primary text */
--color-text-sec:   #6B7280;   /* labels, metadata */
--color-text-dis:   #9CA3AF;   /* placeholder, disabled */

/* Brand accent (minimal use) */
--color-accent:     #2563EB;   /* primary button, active link */
--color-accent-lt:  #EFF6FF;   /* accent background tint */

/* Status colors — rõ ràng, không nhập nhằng */
--status-new:       #3B82F6;   /* Blue — Mới */
--status-new-bg:    #EFF6FF;
--status-call1:     #F59E0B;   /* Amber — Gọi lần 1 */
--status-call1-bg:  #FFFBEB;
--status-call2:     #F97316;   /* Orange — Gọi lần 2 */
--status-call2-bg:  #FFF7ED;
--status-call3:     #EF4444;   /* Red — Gọi lần 3 */
--status-call3-bg:  #FEF2F2;
--status-done:      #10B981;   /* Emerald — Đã chốt */
--status-done-bg:   #ECFDF5;
--status-fail:      #6B7280;   /* Gray — Thất bại */
--status-fail-bg:   #F3F4F6;
```

#### Status Badge Component

```
┌──────────────┬──────────────────────┬─────────────────┐
│ Status       │ Badge                │ Text color      │
├──────────────┼──────────────────────┼─────────────────┤
│ Mới          │ ● bg:#EFF6FF         │ #2563EB         │
│ Gọi lần 1    │ ● bg:#FFFBEB         │ #D97706         │
│ Gọi lần 2    │ ● bg:#FFF7ED         │ #C2410C         │
│ Gọi lần 3    │ ● bg:#FEF2F2         │ #B91C1C         │
│ Đã chốt      │ ✓ bg:#ECFDF5         │ #059669         │
│ Thất bại     │ × bg:#F3F4F6         │ #4B5563         │
└──────────────┴──────────────────────┴─────────────────┘
```

#### Typography

```css
font-family: 'Inter', system-ui, sans-serif;   /* via Google Fonts CDN */

--text-xs:    11px / 1.4;   /* metadata, badge label */
--text-sm:    13px / 1.5;   /* table cell, form label */
--text-base:  14px / 1.6;   /* body, default */
--text-lg:    16px / 1.5;   /* section heading */
--text-xl:    20px / 1.3;   /* page title */

font-weight-normal:  400;
font-weight-medium:  500;   /* label, nav item */
font-weight-semi:    600;   /* heading, button */
```

#### Spacing & Layout

```css
--radius-sm:  4px;    /* badge, tag */
--radius-md:  6px;    /* input, button, card */
--radius-lg:  8px;    /* modal, panel */

--space-1: 4px;  --space-2: 8px;   --space-3: 12px;
--space-4: 16px; --space-6: 24px;  --space-8: 32px;

/* Layout */
--sidebar-width: 220px;
--topbar-height: 52px;
--content-max-w: 1280px;
```

---

### Layout Structure

```
┌────────────────────────────────────────────────────────────┐
│  TOPBAR: [🏭 Brand] [ALL ▾]   Nav tabs   [👤 Sale name]   │  52px
├───────────┬────────────────────────────────────────────────┤
│           │  PAGE HEADER: Title + primary action button    │  48px
│ LEFT NAV  ├────────────────────────────────────────────────┤
│  220px    │  FILTER BAR: search | status filter | date     │  44px
│           ├────────────────────────────────────────────────┤
│ Dashboard │  CONTENT AREA (scrollable)                     │
│ Import    │  - Virtual scroll table (leads/orders)         │
│ Chốt Đơn  │  - Or form (chốt đơn detail)                  │
│ Quản Lý   │                                                │
│ Cài Đặt   │                                                │
└───────────┴────────────────────────────────────────────────┘
```

---

### Screen Specs

#### 1. Dashboard
- **4 KPI cards** (hàng ngang): Tổng leads | Đã chốt | Thất bại | Tỉ lệ chốt %
- **Leads table** (phần còn lại): cột nhỏ gọn, mỗi row ~36px
- KPI card: viền `border: 1px solid --color-border`, không shadow, số metric `text-xl font-semi`, label `text-sm text-sec`

#### 2. Import Data
```
┌──── Import Data ────────────────────────────────────────┐
│  Brand: [ALL ▾]    Profile: [LadiPage ▾]               │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Kéo thả file CSV vào đây hoặc [Chọn file]     │   │
│  │  Hỗ trợ: .csv, .xlsx | Max: 5MB                │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  [Preview 5 dòng đầu để xác nhận]                      │
│                                                         │
│  Schema check: ✅ 5/5 required | ⚠️ 2 cột mới          │
│                                                         │
│                               [Hủy]  [Import →]        │
└─────────────────────────────────────────────────────────┘
```

#### 3. Leads Table (Chốt Đơn view)
Mỗi row hiển thị đủ thông tin để Sale quyết định gọi ngay:

```
┌──┬─────────────────┬──────────────┬──────────────────┬──────────┬──────────────┬─────────────┐
│☐ │ Khách hàng      │ Sản phẩm     │ Địa chỉ          │ Thu hộ   │ Trạng thái   │ Hành động   │
├──┼─────────────────┼──────────────┼──────────────────┼──────────┼──────────────┼─────────────┤
│☐ │ Nguyễn minh Hải │ 2× AS5018OR  │ Dĩ An, Bình Dương│ 229,000₫ │ ● Mới        │ [Xem] [Gọi]│
│  │ 0973 792 368    │ ⚠️ Thiếu màu │                  │          │              │             │
├──┼─────────────────┼──────────────┼──────────────────┼──────────┼──────────────┼─────────────┤
│☐ │ Trần Thảo       │ 1× AS5018OR  │ P.4, Phú Nhuận   │ 129,000₫ │ ● Gọi lần 1  │ [Xem] [Gọi]│
│  │ 0899 897 776    │              │ TPHCM            │          │              │             │
└──┴─────────────────┴──────────────┴──────────────────┴──────────┴──────────────┴─────────────┘
```

- Row height: 52px (2 dòng text)
- `⚠️ Thiếu màu` — inline warning text màu `#D97706`, font-size `text-xs`
- Click row → mở **Slide-over panel** (không navigate away)

#### 4. Chốt Đơn — Slide-over Panel (right side, 480px wide)

```
┌─────────────────────────────────────────────────┐
│  Nguyễn minh Hải          ● Mới    [×]          │
│  0973 792 368                                   │
├─────────────────────────────────────────────────┤
│  SẢN PHẨM                                       │
│  Model: 5018   Màu: [Cam ▾] *              REQ  │
│  Qty:   [2    ]   (5 trả tiền + 🎁1)           │
│  SKU:   AS5018OR (auto-resolved)                │
│  Thu hộ: 229,000₫                              │
├─────────────────────────────────────────────────┤
│  ĐỊA CHỈ                                        │
│  Địa chỉ: 33 bình thung, bình an, dĩ an         │
│  Tỉnh/TP: Bình Dương  ✅                        │
│  Quận/H:  Dĩ An       ✅                        │
│  Phường:  Bình An     ✅                        │
├─────────────────────────────────────────────────┤
│  GHI CHÚ KHÁCH: "Kiểm tra ok mới nhận hàng"    │
│  GHI CHÚ ĐÓNG GÓI: [________________]          │
├─────────────────────────────────────────────────┤
│  CHUYỂN TRẠNG THÁI                              │
│  [Gọi L1] [Gọi L2] [Gọi L3]                   │
│  ──────────────────────────────────             │
│  [Thất bại ▾]        [✓ Chốt đơn]              │
└─────────────────────────────────────────────────┘
```

- Primary button "Chốt đơn": `bg:#2563EB`, disabled nếu còn validation error
- Status buttons: outline style, màu theo status token
- "Thất bại" button: khi click → dropdown chọn lý do ngay tại chỗ (không modal)

#### 5. Quản Lý Đơn (Orders view)
- Filter bar: `[Trạng thái ▾]` `[Brand ▾]` `[Ngày từ]→[đến]` `[Tìm kiếm...]`
- Bulk actions (checkbox): `[Export CSV] (n đơn đã chọn)`
- Export button: primary, disabled nếu không có đơn nào chọn

#### 6. Cài Đặt
Tab structure trong trang:
- **Kết nối** — paste Google Sheet URL
- **Brands** — quản lý brand list
- **Profiles** — quản lý mapping per brand (schema editor như UI đã mô tả)
- **Sản phẩm** — import/quản lý catalog per brand

---

### Component Rules

| Component | Spec |
|-----------|------|
| **Button primary** | `bg:#2563EB` `text:white` `px-4 py-2` `radius-md` `font-medium` |
| **Button secondary** | `border:1px solid --border` `bg:white` `text:--text-pri` |
| **Button danger** | `bg:#EF4444` `text:white` — chỉ dùng cho destructive actions |
| **Input** | `border:1px solid #D1D5DB` `radius-md` `h-9` focus `border:#2563EB` `ring-2 ring-blue-100` |
| **Table** | `border-collapse` header `bg:#F9FAFB` `text-xs font-medium text-sec uppercase` row hover `bg:#F9FAFB` |
| **Badge** | `px-2 py-0.5` `radius-sm` `text-xs font-medium` theo status color token |
| **Slide-over** | width `480px` bg white, shadow `0 0 0 1px rgba(0,0,0,.05), 0 20px 40px rgba(0,0,0,.1)` |
| **Divider** | `1px solid #E5E7EB` — không dùng thêm margin trang trí |

### Anti-patterns (tuyệt đối không dùng)
- ❌ Dark mode toggle — chỉ light mode
- ❌ Gradient background, colorful header
- ❌ Card shadow nặng (`box-shadow` phức tạp)
- ❌ Animation >200ms cho interactive elements
- ❌ Toast notification chồng chất — dùng inline feedback
- ❌ Modal cho action đơn giản — dùng dropdown/inline
- ❌ Empty state với illustration phức tạp

---

## Verification Plan

### Automated Tests
- GAS Unit test cho `parseProduct()` với 10+ test cases từ data thực (cả Dao cắt + Zapati)
- GAS Unit test cho `parseAddress()` với 10+ test cases (bao gồm edge cases: thiếu phường, viết tắt P./Q./TP)
- GAS Unit test cho `normalizePhone()` với các format: 84xxx, 0xxx, xxx (9 digit)
- GAS Unit test cho COD parsing: `229k` → 229000, `199k` → 199000
- End-to-end: Import 10 rows LadiPage + 2 rows Zapati → verify output CSV

### Manual Verification
- Import full file `2026 - DATA DAO CẮT BĂNG KEO - LadiPage.csv` (10 rows)  
- Import file `2026 - DATA ZAPATI - D005.csv` (2 rows)
- So sánh output CSV với `Template_Import_OR.csv` sample
- Verify address parsing accuracy trên 10 mẫu
- Test Web App concurrent access với 2 browser sessions
