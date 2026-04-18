# DATA SCHEMA — Mini-OMS Google Sheets

> Tài liệu chi tiết cấu trúc 6 sheets, column definitions, data types, và constraints.

---

## Overview

| Sheet | Mục đích | Readonly | Rows |
|-------|----------|----------|------|
| `Config_Brand` | Danh sách brands | Admin edit | < 20 |
| `Config_Mapping` | Column mapping per Profile | Admin edit | < 200 |
| `Config_Source` | Registry sheet nguồn per Brand | Admin edit | < 100 |
| `Master_Product` | Product catalog per Brand | Admin edit | < 500 |
| `Master_Location` | 10.7K địa danh VN | Import once | 10,776 |
| `Data_Leads` | Raw leads + management | GAS auto | 0 – 10K+ |
| `Data_Orders` | Export-ready orders | GAS auto | 0 – 10K+ |

---

## Sheet: `Config_Brand`

### Columns

| Column | Type | Required | Constraints | Example |
|--------|------|----------|-------------|---------|
| `Brand_Code` | Text | ✅ | PK, UPPERCASE, no space | `ALL` |
| `Brand_Name` | Text | ✅ | - | `Allship - Dao cắt băng keo` |
| `Partner_Code` | Text | ✅ | - | `ALL` |
| `Mã_kho` | Text | ✅ | - | `KQ7` |
| `BizType` | Text | ✅ | `B2C` hoặc `B2B` | `B2C` |
| `Active` | Text | ✅ | `YES` hoặc `NO` | `YES` |

### Sample Data

| Brand_Code | Brand_Name | Partner_Code | Mã_kho | BizType | Active |
|-----------|------------|-------------|--------|---------|--------|
| ALL | Allship - Dao cắt băng keo | ALL | KQ7 | B2C | YES |
| ZPT | Zapati - Dép da nam | ZPT | KQ7 | B2C | YES |

### Rules
- `Brand_Code` PHẢI unique, UPPERCASE, không dấu, không space
- `Active=NO`: ẩn khỏi UI, không import được, data cũ giữ nguyên

---

## Sheet: `Config_Mapping`

### Columns

| Column | Type | Required | Constraints | Example |
|--------|------|----------|-------------|---------|
| `Brand_Code` | Text | ✅ | FK → Config_Brand | `ALL` |
| `Profile_Name` | Text | ✅ | - | `LadiPage` |
| `Version` | Number | ✅ | Tăng dần | `1` |
| `Source_Column` | Text | ✅ | Tên cột trong CSV gốc | `Tên` |
| `Target_Column` | Text | ✅ | Tên cột target | `Người mua` |
| `Transform` | Text | ✅ | Xem bảng transform | `none` |
| `Required` | Text | ✅ | `YES` hoặc `NO` | `YES` |
| `Default` | Text | ❌ | Giá trị mặc định | - |

**Composite PK:** `Brand_Code + Profile_Name + Version + Source_Column`

### Transform Values

| Code | Mô tả |
|------|-------|
| `none` | Copy thẳng, không transform |
| `phone_normalize` | Chuẩn hóa SĐT VN (bỏ +84, thêm 0) |
| `product_parse` | ProductParser → qty, COD, freeship, combo |
| `sku_resolve` | ProductParser → resolve model code → SKU |
| `address_parse` | AddressParser → tỉnh/huyện/xã |

### Target Column Special Values

| Target | Ý nghĩa |
|--------|---------|
| `_product_text` | Input cho ProductParser (bóc qty, COD) |
| `_product_type` | Input cho ProductParser (bóc model code) |
| `_color` | Input cho color code resolver |
| `_size` | Input cho size resolver |
| `_note` | Ghi chú khách hàng |

### Sample Data (ALL × LadiPage v1)

| Brand_Code | Profile_Name | Version | Source_Column | Target_Column | Transform | Required |
|-----------|-------------|---------|---------------|---------------|-----------|---------|
| ALL | LadiPage | 1 | Tên | Người mua | none | YES |
| ALL | LadiPage | 1 | SĐT | Điện thoại | phone_normalize | YES |
| ALL | LadiPage | 1 | Địa chỉ | Địa chỉ giao hàng | none | YES |
| ALL | LadiPage | 1 | Sản phẩm | _product_text | product_parse | YES |
| ALL | LadiPage | 1 | Loại | _product_type | sku_resolve | YES |
| ALL | LadiPage | 1 | Ghi chú | _note | none | NO |
| ZPT | LadiPage | 1 | Tên | Người mua | none | YES |
| ZPT | LadiPage | 1 | SĐT | Điện thoại | phone_normalize | YES |
| ZPT | LadiPage | 1 | Địa chỉ | Địa chỉ giao hàng | none | YES |
| ZPT | LadiPage | 1 | Sản phẩm | _product_text | product_parse | YES |
| ZPT | LadiPage | 1 | Màu sắc | _color | none | YES |
| ZPT | LadiPage | 1 | Size | _size | none | YES |

---

## Sheet: `Master_Product`

### Columns

| Column | Type | Required | Example |
|--------|------|----------|---------|
| `Brand_Code` | Text | ✅ | `ALL` |
| `SKU` | Text | ✅ | `AS5018OR` |
| `Product_Name` | Text | ✅ | `Dao cắt 2 inches cam` |
| `Keywords` | Text | ❌ | `5018,2 inch,băng keo` |
| `Color_Keywords` | Text | ❌ | `cam,orange,OR` |
| `Model_Code` | Text | ❌ | `5018` |
| `Size` | Text | ❌ | `39` |
| `Price` | Number | ❌ | `35000` |

**PK per brand:** `Brand_Code + SKU`

### Constraints
- `SKU` unique trong scope `Brand_Code`
- `Color_Keywords`: lowercase, không dấu, comma-separated
- `Model_Code`: alphanumeric only

### Sample: Allship (ALL)

| Brand_Code | SKU | Product_Name | Keywords | Color_Keywords | Model_Code | Size | Price |
|-----------|-----|-------------|---------|----------------|------------|------|-------|
| ALL | AS5018OR | Dao cắt 2 inches cam | 5018,2 inch | cam,orange,OR | 5018 | | 35000 |
| ALL | AS5018BL | Dao cắt 2 inches xanh | 5018,2 inch | xanh,blue,xanh duong,BL | 5018 | | 35000 |
| ALL | AS6018OR | Dao cắt 2.5 inches cam | 6018,2.5 inch | cam,orange,OR | 6018 | | 40000 |
| ALL | AS6018BL | Dao cắt 2.5 inches xanh | 6018,2.5 inch | xanh,blue,BL | 6018 | | 40000 |

### Sample: Zapati (ZPT) — đại diện

| Brand_Code | SKU | Product_Name | Color_Keywords | Model_Code | Size | Price |
|-----------|-----|-------------|----------------|------------|------|-------|
| ZPT | D005BK38 | Dép Hero Đen Trơn 38 | den,den tron,BK,black | D005 | 38 | 269000 |
| ZPT | D005NV39 | Dép Hero Xanh Navy 39 | xanh navy,navy,NV | D005 | 39 | 269000 |
| ZPT | T003BR42 | Dép Riva Nâu 42 | nau,brown,BR | T003 | 42 | 299000 |
*...105 SKU tổng cộng*

---

## Sheet: `Master_Location`

Import 1 lần từ `Template_Import_OR quan huyen.csv`. **Không sửa tay.**

### Columns

| Column | Type | Example |
|--------|------|---------|
| `WardCode` | Text | `25942` |
| `WardName` | Text | `Phường Bình An` |
| `DistrictCode` | Text | `725` |
| `DistrictName` | Text | `Thành phố Dĩ An` |
| `ProvinceCode` | Text | `74` |
| `ProvinceName` | Text | `Bình Dương` |

**Total rows: 10,776** (full VN administrative hierarchy)

---

## Sheet: `Data_Leads`

### System Columns (prefix `_`) — GAS auto, không sửa tay

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `_ID` | Text | ✅ | Unique ID, format: `LEAD_<timestamp>` |
| `_Brand` | Text | ✅ | Brand_Code |
| `_Profile` | Text | ✅ | Profile_Name |
| `_ProfileVersion` | Number | ✅ | Version của Config_Mapping lúc import |
| `_BatchId` | Text | ✅ | Format: `ALL_LadiPage_20260416T103045` |
| `_Status` | Text | ✅ | Xem Status Codes |
| `_Sale` | Text | ❌ | Email Sale phụ trách |
| `_FailReason` | Text | ❌ | `NO_ANSWER\|NOT_BUY\|HIGH_PRICE\|WRONG_NUMBER\|OTHER` |
| `_FailNote` | Text | ❌ | Chi tiết khi _FailReason=OTHER |
| `_PackingNote` | Text | ❌ | Ghi chú đóng gói (Sale nhập khi chốt) |
| `_StatusLog` | Text | ✅ | JSON: `[{status, by, at, note}]` |
| `_LastCallAt` | DateTime | ❌ | Timestamp lần gọi cuối |
| `_ImportedAt` | DateTime | ✅ | Timestamp lúc import |
| `_Exported` | DateTime | ❌ | Timestamp lúc export CSV (null = chưa export) |
| `_Extra` | Text | ❌ | JSON: các cột unmapped từ CSV |

### Parsed Product Columns (GAS tự điền)

| Column | Type | Description |
|--------|------|-------------|
| `_sku` | Text | Resolved SKU |
| `_modelCode` | Text | Model code parsed |
| `_colorCode` | Text | Color code (BK/OR/NV...) |
| `_size` | Text | Size |
| `_qty` | Number | Total quantity (paid + free) |
| `_qtyPaid` | Number | Paid quantity |
| `_qtyFree` | Number | Free/gift quantity |
| `_cod` | Number | COD amount (VND) |
| `_freeship` | Text | `TRUE`/`FALSE` |
| `_skuNote` | Text | VD: "Mua 5 + Tặng 1" |

### Parsed Address Columns (GAS tự điền)

| Column | Type | Description |
|--------|------|-------------|
| `_street` | Text | Địa chỉ chi tiết (parsed) |
| `_ward` | Text | Tên phường/xã |
| `_wardCode` | Text | Mã phường/xã |
| `_district` | Text | Tên quận/huyện |
| `_districtCode` | Text | Mã quận/huyện |
| `_province` | Text | Tên tỉnh/TP |
| `_provinceCode` | Text | Mã tỉnh/TP |
| `_addressConfidence` | Text | HIGH/MEDIUM/LOW/NONE |
| `_addressWarnings` | Text | Chuỗi warning nếu có |

### Mapped Columns (từ Config_Mapping)

Tuỳ theo Brand × Profile, các cột source CSV sẽ được map vào đây.  
Ví dụ với ALL × LadiPage:
- `Người mua`
- `Điện thoại`
- `Địa chỉ giao hàng`
- `_product_text` (input cho parser)
- `_product_type` (cột Loại, cũng ghi vào _note)

### Status Codes

| Code | Label | Chuyển sang |
|------|-------|------------|
| `NEW` | Mới | `CALL_1` |
| `CALL_1` | Gọi lần 1 | `CALL_2`, `CONFIRMED`, `FAILED` |
| `CALL_2` | Gọi lần 2 | `CALL_3`, `CONFIRMED`, `FAILED` |
| `CALL_3` | Gọi lần 3 | `CONFIRMED`, `FAILED` |
| `CONFIRMED` | Đã chốt | *(terminal)* |
| `FAILED` | Thất bại | *(terminal)* |

---

## Sheet: `Data_Orders`

**50 cột cố định** theo `Template_Import_OR.csv`. **Không được thay đổi thứ tự cột.**

| # | Column | Source | Mandatory |
|---|--------|--------|-----------|
| 1 | Mã OR đối tác | Auto-gen `SO<date><seq>` | ✅ |
| 2 | Ngày OR | Today | ✅ |
| 3 | Mã đối tác | Config_Brand.Partner_Code | ✅ |
| 4 | SKU (Barcode) | `_sku` | ✅ |
| 5 | Mã SKU đối tác | = SKU | ✅ |
| 6 | Số lượng | `_qty` (paid + free) | ✅ |
| 7 | Loại | `"Order"` | ✅ |
| 8 | Mã kho | Config_Brand.Mã_kho | ✅ |
| 9 | BizType | Config_Brand.BizType | ✅ |
| 10 | Người mua | `Người mua` | ✅ |
| 11 | Điện thoại | `Điện thoại` (normalized) | ✅ |
| 12 | Địa chỉ giao hàng | `Địa chỉ giao hàng` (raw) | ❌ |
| 13 | Địa chỉ | `_street` | ✅ |
| 14 | Tên phường/xã | `_ward` | ✅ |
| 15 | Tên quận/huyện | `_district` | ✅ |
| 16 | Tên tỉnh/TP | `_province` | ✅ |
| 17 | Phường/xã | `_wardCode` | ✅ |
| 18 | Quận/huyện | `_districtCode` | ✅ |
| 19 | Tỉnh/TP | `_provinceCode` | ✅ |
| 20 | Mã Tình trạng hàng hóa | `"NEW"` | ❌ |
| 21-24 | (reserved) | `""` | ❌ |
| 25 | Ghi chú | `_product_type` (raw Loại) | ❌ |
| 26 | (reserved) | `""` | ❌ |
| 27 | Ghi chú đóng gói | `_PackingNote` | ❌ |
| 28-29 | (reserved) | `""` | ❌ |
| 30 | Giá | `_price` | ❌ |
| 31 | Giảm Giá | `0` | ❌ |
| 32 | Thu hộ | `_cod` | ✅ |
| 33 | Khai giá | `0` | ❌ |
| 34-50 | (reserved) | `""` | ❌ |

---

## Sheet: `Config_Source`

Lưu danh sách Google Sheet nguồn đã đăng ký per Brand. Hỗ trợ multi-source sync.

### Columns

| Column | Type | Required | Constraints | Example |
|--------|------|----------|-------------|---------|
| `Source_ID` | Text | ✅ | PK auto-gen | `ALL_SRC_001` |
| `Brand_Code` | Text | ✅ | FK → Config_Brand | `ALL` |
| `Source_Name` | Text | ✅ | Tên hiển thị do user đặt | `LadiPage tháng 4` |
| `Sheet_ID` | Text | ✅ | Google Sheets file ID | `1BxK...abc` |
| `Sheet_Tab` | Text | ✅ | Tên tab trong file | `Sheet1` |
| `Profile_Name` | Text | ✅ | FK → Config_Mapping | `LadiPage` |
| `Active` | Text | ✅ | `YES` / `NO` | `YES` |
| `Last_Fingerprints` | Text | ❌ | JSON set fingerprint đã sync | `["a1b2c3",...]` |
| `Last_Sync` | DateTime | ❌ | Timestamp lần sync cuối | `2026-04-17 10:30:00` |
| `Status` | Text | ✅ | `OK` / `ERROR` / `PENDING` | `OK` |
| `Status_Note` | Text | ❌ | Chi tiết lỗi nếu Status=ERROR | - |

**PK:** `Source_ID`

### Rules
- `Source_Name` do user tự đặt, hiển thị trong UI để phân biệt nguồn
- 1 Tab có thể được đăng ký nhiều lần với Profile_Name khác nhau (1 Tab → nhiều Profile)
- `Last_Fingerprints` lưu JSON array các fingerprint đã sync để dedup (fingerprint = MD5 của `phone + sku_text + brand`)
- GAS cần quyền **Viewer** trên external sheet → user phải share sheet nguồn

### Sample Data

| Source_ID | Brand_Code | Source_Name | Sheet_ID | Sheet_Tab | Profile_Name | Active | Status |
|-----------|-----------|-------------|----------|-----------|--------------|--------|--------|
| ALL_SRC_001 | ALL | LadiPage T4 | 1BxK...abc | LadiPage_Apr | LadiPage | YES | OK |
| ALL_SRC_002 | ALL | TikTok W1 | 2CyL...def | TikTok_Week1 | TikTok | YES | PENDING |
| ZPT_SRC_001 | ZPT | Form Zapati | 3DzM...ghi | Form_Zapati | FormZapati | YES | OK |

---

## Schema Evolution Rules

### Rule E1: KHÔNG xóa cột
Chỉ được ADD cột mới vào cuối. Xóa cột sẽ làm vỡ `headers.indexOf()`.

### Rule E2: Tăng Version khi sửa Config_Mapping
Data cũ (version n) không bị ảnh hưởng. Data mới dùng version n+1.

### Rule E3: _Extra không mất data
Cột CSV không có trong Config_Mapping → serialize vào `_Extra` JSON. Không drop.

### Rule E4: detectSchemaDiff trước import
```
removed.length > 0 → BLOCK import → Admin phải update mapping trước
added.length > 0   → Allow + banner gợi ý
fuzzy matches      → Gợi ý rename, Admin confirm
```

### Rule E5: Fingerprint Dedup (Multi-Source Sync)
```
fingerprint = MD5(phone + sku_text + brand_code)
Mỗi lần sync: so sánh fingerprint mới vs Last_Fingerprints
→ Trùng: SKIP (đã import)
→ Mới:   Import + append fingerprint vào set
```
