---
name: 01-project-overview
description: "Tổng quan dự án Mini-OMS: mục tiêu, kiến trúc, stack, nguyên tắc cốt lõi. Đọc file này trước khi thực hiện bất kỳ task nào."
type: rule
scope: always
---

# Mini-OMS — Project Overview Rules

> **Đọc file này TRƯỚC KHI làm bất kỳ task nào trong dự án.**

## Mục tiêu dự án

Xây dựng Web App tự động hóa chuyển đổi data lead thô từ LadiPage, Zapati, TikTok, Facebook → file CSV chuẩn 50 cột `Template_Import_OR.csv` để import vào hệ thống OMS kho vận.

**Người dùng:** 3-5 Sale sử dụng đồng thời để chốt đơn hàng.

## Tech Stack — BẤT BIẾN

| Layer | Tech | Ghi chú |
|-------|------|---------|
| **Backend** | Google Apps Script (GAS) | Deploy as Web App |
| **Database** | Google Sheets | 6 sheets cố định |
| **Frontend** | HTML + Vanilla JS | Trong GAS HtmlService |
| **UI Components** | Shoelace 2.20.1 | CDN jsDelivr |
| **Styling** | Tailwind CSS CDN | Chỉ CDN, không build step |
| **Icons** | Lucide Icons | CDN unpkg |
| **Virtual Scroll** | Hyperlist | CDN jsDelivr |

> **Không thay thế:** Không dùng React/Vue/Angular. Không dùng database ngoài Google Sheets. Không dùng server ngoài GAS.

## Kiến trúc — Brand → Profile → Data

```
Config_Brand          (ALL, ZPT, ...)
  └─ Config_Mapping   (Brand × Source × Version)
  └─ Master_Product   (scoped by Brand_Code)
Master_Location       (10.7K records VN địa chỉ, shared)
Data_Leads            (raw import + management columns)
Data_Orders           (50 cols, ready for export)
```

### File GAS

```
Code.gs          → doGet(), onOpen()
Config.gs        → constants, PropertiesService helpers
FieldMapping.gs  → Module 1: dynamic mapping
ProductParser.gs → Module 2: SKU/qty/COD parser
AddressParser.gs → Module 3: VN fuzzy address parser
ExportEngine.gs  → Module 4: CSV 50-col generator
WebApp.html      → Frontend SPA
```

## Nguyên tắc cốt lõi (KHÔNG ĐƯỢC VI PHẠM)

### 1. Không sửa file gốc
- **TUYỆT ĐỐI** không ghi dữ liệu vào Spreadsheet gốc mà user paste link vào
- Luôn tạo clone → làm việc trên clone → lưu clone ID vào PropertiesService

### 2. Map theo tên header, không theo vị trí cột
- `FieldMapping.gs` PHẢI map bằng `headers.indexOf('ColumnName')`
- **KHÔNG BAO GIỜ** dùng `row[0]`, `row[1]`... theo index cứng

### 3. Không mất data — _Extra JSON
- Mọi cột CSV không có trong Config_Mapping → serialize vào `_Extra` JSON
- Không được drop bất kỳ cột nào của CSV gốc

### 4. Batch operations bắt buộc
- Mọi thao tác Sheets đều dùng `getValues()` / `setValues()` một lần
- **KHÔNG** loop gọi `getValue()` / `setValue()` từng cell

### 5. Brand scoping
- Product Parser PHẢI filter `Master_Product` theo `Brand_Code` trước khi search
- Không được search cross-brand (tránh match nhầm DAO ↔ ZPT)

### 6. Màu sắc — bắt buộc chỉ khi sản phẩm có biến thể màu
- Kiểm tra `Master_Product`: nếu `Model_Code` có **nhiều hơn 1 SKU** → màu là bắt buộc
- Nếu `Model_Code` chỉ có **đúng 1 SKU** (không có biến thể màu) → **tự động resolve SKU đó**, bỏ qua validation màu
- Nếu `colorCode === null` VÀ sản phẩm **có biến thể màu** → BLOCK "Chốt đơn", hiện `⚠️ Thiếu màu`
- Nếu `colorCode === null` VÀ sản phẩm **không có biến thể màu** → tự resolve SKU duy nhất, không warning

## Cấu trúc thư mục dự án

```
tool_import_oms/
├── rules/         ← Các file rule này
├── skills/        ← Custom skills dự án
├── skills-old/    ← Library skills gốc
├── file mau/      ← CSV mẫu input/output
└── sumary.md      ← Tóm tắt yêu cầu gốc
```

## Brand Codes hiện tại

| Code | Tên | Notes |
|------|-----|-------|
| `ALL` | Allship — Dao cắt băng keo | 4 SKU: AS5018OR/BL, AS6018OR/BL |
| `ZPT` | Zapati — Dép da nam | 105 SKU theo model×color×size |

## Status Codes

| Code | Label | Màu |
|------|-------|-----|
| `NEW` | Mới | Blue `#3B82F6` |
| `CALL_1` | Gọi lần 1 | Amber `#F59E0B` |
| `CALL_2` | Gọi lần 2 | Orange `#F97316` |
| `CALL_3` | Gọi lần 3 | Red `#EF4444` |
| `CONFIRMED` | Đã chốt | Emerald `#10B981` |
| `FAILED` | Thất bại | Gray `#6B7280` |

## Skills phải dùng trong dự án này

- `gas-oms-dev` — khi viết bất kỳ file `.gs` nào
- `vn-address-parser` — khi viết/debug AddressParser.gs
- `oms-product-parser` — khi viết/debug ProductParser.gs
- `google-sheets-automation` — pattern đọc/ghi Sheets
- `ui-ux-designer` + `ui-skills` — khi build WebApp.html
