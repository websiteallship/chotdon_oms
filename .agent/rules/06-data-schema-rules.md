---
name: 06-data-schema-rules
description: "Schema rules cho Mini-OMS: cấu trúc 6 sheet, column definitions, data types, schema evolution (version profiles), _Extra JSON pattern, validation rules."
type: rule
scope: data
---

# Data Schema Rules — Mini-OMS Google Sheets

## 6 Sheets — Bất biến

| Sheet | Mô tả | Ai ghi |
|-------|-------|--------|
| `Config_Brand` | Danh sách brands | Admin (manual/UI) |
| `Config_Mapping` | Column mapping per Profile | Admin (UI) |
| `Master_Product` | Product catalog per Brand | Admin (import CSV/manual) |
| `Master_Location` | 10.7K VN địa lý | Admin (import once) |
| `Data_Leads` | Raw leads + management | GAS (auto on import) |
| `Data_Orders` | 50-col export-ready | GAS (auto on confirm) |

**Không được thêm/đổi tên sheet. Nếu cần sheet mới → thêm vào `SHEET_NAMES` constant trong `Config.gs` và cập nhật rule này.**

---

## Sheet: `Config_Brand`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `Brand_Code` | Text | YES | PK, ví dụ: ALL, ZPT |
| `Brand_Name` | Text | YES | Tên hiển thị |
| `Partner_Code` | Text | YES | Mã đối tác OMS |
| `Ma_Kho` | Text | YES | Mã kho mặc định (VD: KQ7) |
| `BizType` | Text | YES | B2C hoặc B2B |
| `Active` | Text | YES | YES / NO |

**Rules:**
- `Brand_Code` PHẢI uppercase, không dấu, không space
- Khi `Active=NO` → ẩn khỏi UI, không import được, data cũ vẫn giữ

---

## Sheet: `Config_Mapping`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `Brand_Code` | Text | YES | FK → Config_Brand |
| `Profile_Name` | Text | YES | VD: LadiPage, TikTok |
| `Version` | Number | YES | Tăng khi thay đổi mapping |
| `Source_Column` | Text | YES | Tên cột trong CSV gốc |
| `Target_Column` | Text | YES | Tên cột target (xem list bên dưới) |
| `Transform` | Text | NO | none / phone_normalize / product_parse / sku_resolve |
| `Required` | Text | YES | YES / NO |
| `Default` | Text | NO | Giá trị mặc định nếu cột trống |

**Composite PK:** `Brand_Code + Profile_Name + Version + Source_Column`

**Transform values:**
- `none` — copy thẳng
- `phone_normalize` — 84xxx → 0xxx, 9 digits → thêm 0
- `product_parse` — gửi vào ProductParser → bóc qty/COD/freeship
- `sku_resolve` — gửi cột Loại vào ProductParser → model code
- `address_parse` — gửi vào AddressParser → split 3 cấp

**Target_Column values (cột system):**
- `Người mua`, `Điện thoại`, `Địa chỉ giao hàng`
- `_product_text` (→ ProductParser input)
- `_product_type` (→ model code resolver)
- `_color` (→ color code resolver)
- `_size` (→ size resolver)
- `_note` (→ ghi chú khách)

---

## Sheet: `Master_Product`

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `Brand_Code` | Text | YES | FK → Config_Brand |
| `SKU` | Text | YES | PK trong brand, VD: AS5018OR |
| `Product_Name` | Text | YES | Tên đầy đủ |
| `Keywords` | Text | NO | Comma-separated, dùng để match |
| `Color_Keywords` | Text | NO | VD: cam,orange,OR |
| `Model_Code` | Text | NO | VD: 5018, D005 |
| `Size` | Text | NO | VD: 39, 40 |
| `Price` | Number | NO | Đơn giá |

**Rules:**
- `SKU` PHẢI unique trong scope `Brand_Code`
- `Color_Keywords`: lowercase, không dấu, comma-separated, không space sau comma
- `Model_Code`: chỉ alphanumeric

---

## Sheet: `Master_Location`

Import 1 lần từ `Template_Import_OR quan huyen.csv`. Không sửa tay.

| Column | Type |
|--------|------|
| `WardCode` | Text |
| `WardName` | Text |
| `DistrictCode` | Text |
| `DistrictName` | Text |
| `ProvinceCode` | Text |
| `ProvinceName` | Text |

---

## Sheet: `Data_Leads`

### System columns (prefix `_`) — GAS tự ghi, Sale KHÔNG sửa thủ công

| Column | Type | Description |
|--------|------|-------------|
| `_ID` | Text | UUID hoặc timestamp-sequence |
| `_Brand` | Text | Brand_Code |
| `_Profile` | Text | Profile_Name |
| `_ProfileVersion` | Number | Version lúc import |
| `_BatchId` | Text | ID của batch import |
| `_Status` | Text | NEW/CALL_1/CALL_2/CALL_3/CONFIRMED/FAILED |
| `_Sale` | Text | Email Sale phụ trách |
| `_FailReason` | Text | NO_ANSWER/NOT_BUY/HIGH_PRICE/WRONG_NUMBER/OTHER |
| `_FailNote` | Text | Ghi chú khi chọn OTHER |
| `_PackingNote` | Text | Ghi chú đóng gói (Sale nhập khi chốt) |
| `_StatusLog` | Text | JSON: `[{status, by, at, note}]` |
| `_LastCallAt` | DateTime | Timestamp lần gọi gần nhất |
| `_ImportedAt` | DateTime | Timestamp import |
| `_Extra` | Text | JSON: các cột không map được |

### Mapped columns — từ Config_Mapping

Các cột còn lại phụ thuộc vào Profile. Ví dụ với LadiPage ALL:
- `Người mua`, `Điện thoại`, `Địa chỉ giao hàng`
- `_product_text`, `_product_type` (internal parse columns)
- Parsed: `_sku`, `_qty`, `_qtyPaid`, `_qtyFree`, `_cod`, `_colorCode`, `_skuNote`

**Rule:** Cột mapped KHÔNG được delete dù sau này profile đổi tên cột nguồn.

---

## Sheet: `Data_Orders` — 50 cột cố định

Thứ tự cột theo `Template_Import_OR.csv`. Không được thay đổi vị trí cột.

| # | Column | Source | Mandatory |
|---|--------|--------|-----------|
| 1 | Mã OR đối tác | ExportEngine (auto-gen SO...) | YES |
| 2 | Ngày OR | ExportEngine (today) | YES |
| 3 | Mã đối tác | Config_Brand.Partner_Code | YES |
| 4 | SKU (Barcode) | ProductParser._sku | YES |
| 5 | Mã SKU đối tác | = SKU | YES |
| 6 | Số lượng | ProductParser._qty | YES |
| 7 | Loại | Hardcode = "Order" | YES |
| 8 | Mã kho | Config_Brand.Ma_Kho | YES |
| 9 | BizType | Config_Brand.BizType | YES |
| 10 | Người mua | FieldMapping | YES |
| 11 | Điện thoại | FieldMapping (normalized) | YES |
| 12 | Địa chỉ giao hàng | FieldMapping (raw) | NO |
| 13 | Địa chỉ | AddressParser.street | YES |
| 14 | Tên phường/xã | AddressParser.ward | YES |
| 15 | Tên quận/huyện | AddressParser.district | YES |
| 16 | Tên tỉnh/TP | AddressParser.province | YES |
| 17 | Phường/xã | AddressParser.wardCode | YES |
| 18 | Quận/huyện | AddressParser.districtCode | YES |
| 19 | Tỉnh/TP | AddressParser.provinceCode | YES |
| 20 | Mã Tình trạng hàng hóa | Hardcode = "NEW" | NO |
| 25 | Ghi chú | FieldMapping._note | NO |
| 27 | Ghi chú đóng gói | Data_Leads._PackingNote | NO |
| 30 | Giá | Master_Product.Price | NO |
| 31 | Giảm Giá | Hardcode = 0 | NO |
| 32 | Thu hộ | ProductParser._cod | YES |
| 33 | Khai giá | Hardcode = 0 | NO |

---

## Schema Evolution — Rules

### Rule E1: KHÔNG bao giờ xóa cột khỏi sheet
Chỉ được thêm cột mới. Xóa cột = vỡ code đang dùng `headers.indexOf()`.

### Rule E2: Tăng Version khi thay đổi Config_Mapping
```
Version 1 → bộ mapping cũ
Version 2 → thêm/sửa mapping
```
Data cũ (import dưới Version 1) giữ nguyên trong `_Extra`. Không re-process tự động.

### Rule E3: _Extra JSON — không mất data
```json
{
  "Ngày": "2026-04-14 6:21:37",
  "Quà tặng": "Tặng 1 móc khóa",
  "utm_source": "fb_ads"
}
```
Mọi cột CSV không trong mapping → serialize vào `_Extra`. Không drop.

### Rule E4: Schema Diff phải chạy trước import
Hàm `detectSchemaDiff(profileName, incomingHeaders)` PHẢI chạy và trả kết quả cho user xác nhận trước khi import.

```javascript
// Return structure
{
  matched: ['Tên', 'SĐT', 'Địa chỉ'],   // ✅ required columns OK
  added:   ['Quà tặng', 'utm_source'],   // ⚠️ cột mới, sẽ vào _Extra
  removed: [],                            // 🔴 required columns bị mất
  fuzzy:   [{ incoming: 'Mẫu sp', existing: 'Loại', score: 0.85 }] // 🟡 gợi ý
}
```

**Import chỉ được tiến hành khi `removed.length === 0`.**

---

## Data Types — Không được sai

| Field | Type | Example |
|-------|------|---------|
| `_ID` | String (UUID v4 hoặc `LEAD_` + timestamp) | `LEAD_1713245678123` |
| `_ImportedAt` | String ISO `YYYY-MM-DD HH:mm:ss` | `2026-04-16 10:30:00` |
| `_cod` | Number (không phải string) | `229000` |
| `_qty` | Number | `6` |
| `Điện thoại` | String (với số 0 đầu) | `0973792368` |
| `_StatusLog` | String (JSON array) | `[{"status":"NEW","by":"sale@..","at":".."}]` |
