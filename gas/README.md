# Mini-OMS — Deploy lên Google Apps Script

## Cấu trúc file cần upload

```
gas/
├── Config.gs         ← Bắt buộc load TRƯỚC (constants + helpers)
├── ProductParser.gs  ← Module 2
├── AddressParser.gs  ← Module 3
├── FieldMapping.gs   ← Module 1 (depends on ProductParser, AddressParser)
├── ExportEngine.gs   ← Module 4 (depends on Config)
├── Code.gs           ← Entry point (depends on tất cả modules trên)
├── Tests.gs          ← Test suite (chỉ dùng trong GAS Editor)
└── WebApp.html       ← Frontend SPA
```

## Steps

### 1. Tạo Google Apps Script project

1. Vào [script.google.com](https://script.google.com) → **Dự án mới**
2. Đặt tên: `Mini-OMS`

### 2. Upload files

Copy nội dung từng file `.gs` vào GAS Editor:
- Tạo file mới → paste nội dung
- Giữ nguyên tên file (bỏ phần `.gs` extension trong GAS)

Order khuyến nghị:
1. `Config` (xóa file `Code.gs` mặc định, tạo lại)
2. `ProductParser`
3. `AddressParser`
4. `FieldMapping`
5. `ExportEngine`
6. `Code`
7. `Tests`
8. `WebApp` (file HTML)

### 3. Seed Google Sheet mẫu

Tạo 1 Spreadsheet mới với **6 sheets**:

| Sheet name | Cách seed |
|-----------|-----------|
| `Config_Brand` | Copy từ bảng trong plan |
| `Config_Mapping` | Copy từ bảng trong plan |
| `Master_Product` | Import từ `file mau/danh sach san pham dao cat.csv` (ALL) + `Danh sách sản phẩm dep zapati-20260416.csv` (ZPT) |
| `Master_Location` | Import từ `file mau/Template_Import_OR quan huyen.csv` |
| `Data_Leads` | Để trống (GAS tự tạo header khi import) |
| `Data_Orders` | Để trống |

**Lưu ý:** `Master_Location` phải có header: `WardCode, WardName, DistrictCode, DistrictName, ProvinceCode, ProvinceName`

### 4. Deploy Web App

1. GAS Editor → **Deploy → New deployment**
2. Type: **Web App**
3. Execute as: **Me**
4. Who has access: **Anyone** (hoặc Anyone within [org])
5. Copy URL → mở trình duyệt

### 5. Setup lần đầu

1. Mở Web App URL
2. Vào **Cài Đặt** → paste URL của Spreadsheet mẫu
3. GAS sẽ clone sheet → tạo bản làm việc riêng
4. Từ đây mọi thao tác chỉ ảnh hưởng bản clone

### 6. Chạy Tests

Trong GAS Editor → chọn function `RunAllTests` → Run  
Xem log trong **Execution log** → kiểm tra ✅/❌

---

## Config_Brand sample data

```
Brand_Code | Brand_Name                    | Partner_Code | Ma_Kho | BizType | Active
ALL        | Allship - Dao cắt băng keo    | ALL          | KQ7    | B2C     | YES
ZPT        | Zapati - Dép da nam           | ZPT          | KQ7    | B2C     | YES
```

## Config_Mapping sample — ALL × LadiPage

```
Brand_Code | Profile_Name | Version | Source_Column | Target_Column        | Transform       | Required
ALL        | LadiPage     | 1       | Tên           | Người mua            | none            | YES
ALL        | LadiPage     | 1       | SĐT           | Điện thoại           | phone_normalize  | YES
ALL        | LadiPage     | 1       | Địa chỉ       | Địa chỉ giao hàng    | address_parse   | YES
ALL        | LadiPage     | 1       | Sản phẩm      | _product_text        | product_parse   | YES
ALL        | LadiPage     | 1       | Loại          | _product_type        | sku_resolve     | YES
ZPT        | LadiPage     | 1       | Tên           | Người mua            | none            | YES
ZPT        | LadiPage     | 1       | SĐT           | Điện thoại           | phone_normalize  | YES
ZPT        | LadiPage     | 1       | Địa chỉ       | Địa chỉ giao hàng    | address_parse   | YES
ZPT        | LadiPage     | 1       | Sản phẩm      | _product_text        | product_parse   | YES
ZPT        | LadiPage     | 1       | Màu sắc       | _color               | none            | YES
ZPT        | LadiPage     | 1       | Size          | _size                | none            | YES
```

## Master_Product headers

```
Brand_Code | SKU | Product_Name | Keywords | Color_Keywords | Model_Code | Size | Price
```

## Master_Location headers

```
WardCode | WardName | DistrictCode | DistrictName | ProvinceCode | ProvinceName
```

---

## Lưu ý quan trọng

- **KHÔNG hardcode Spreadsheet ID** — luôn dùng `getSpreadsheetId()`
- **KHÔNG write vào sheet gốc** — chỉ write vào working clone
- Import tối đa **500 rows/lần** (GAS 6-phút limit)
- Cache `Master_Location` TTL = 6h — hết cache thì tự reload từ Sheet
