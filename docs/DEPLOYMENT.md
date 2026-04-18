# DEPLOYMENT — Mini-OMS Setup Guide

> Hướng dẫn setup từ đầu. Ước tính: 30-60 phút cho lần đầu.

---

## Prerequisites

- Google Account có quyền tạo Google Sheets + Apps Script
- File `Template_Import_OR quan huyen.csv` (10,776 rows địa danh VN)
- File danh sách sản phẩm theo brand (CSV)
- Chrome/Edge browser

---

## Bước 1 — Tạo Google Apps Script Project

1. Truy cập [script.google.com](https://script.google.com)
2. Click **"New project"**
3. Đổi tên project: `Mini-OMS`
4. Xóa nội dung mặc định trong `Code.gs`

### Copy code files

Tạo các file sau trong GAS Editor (click `+` → Script):

```
Code.gs
Config.gs
FieldMapping.gs
ProductParser.gs
AddressParser.gs
ExportEngine.gs
```

Copy code tương ứng từ source vào mỗi file.

Tạo thêm HTML file:
- Click `+` → HTML
- Đặt tên: `WebApp`
- Copy nội dung `WebApp.html` vào

---

## Bước 2 — Deploy Web App

1. Click **Deploy → New deployment**
2. Chọn type: **Web app**
3. Cấu hình:
   - Description: `Mini-OMS v1.0`
   - Execute as: **Me**
   - Who has access: **Anyone with Google account** (cho 3-5 sale)
4. Click **Deploy**
5. **Copy Web App URL** — đây là link sẽ chia sẻ cho Sale

> [!IMPORTANT]
> Mỗi lần update code, phải **Deploy → Manage deployments → Edit → New version** mới có hiệu lực. Không phải redeploy mới.

---

## Bước 3 — Setup Google Sheet

### 3.1 Tạo Working Spreadsheet

Có 2 cách:

**Cách A — Dùng Template (khuyến nghị):**
1. Tạo Google Sheet mới: `Mini-OMS Template`
2. Tạo 6 sheets với đúng tên:
   - `Config_Brand`
   - `Config_Mapping`
   - `Master_Product`
   - `Master_Location`
   - `Data_Leads`
   - `Data_Orders`
3. Thêm header row cho mỗi sheet (xem [DATA-SCHEMA.md](./DATA-SCHEMA.md))

**Cách B — Paste URL vào Settings (auto-clone):**
1. Dùng bất kỳ Sheet nào đã có đúng 6 sheets
2. App sẽ clone sheet đó → working copy

### 3.2 Import Master_Location

1. Mở Google Sheet → sheet `Master_Location`
2. Xóa toàn bộ data (giữ lại header row)
3. **File → Import** → Upload `Template_Import_OR quan huyen.csv`
4. Chọn: Separator = Comma, No conversion
5. Import vào sheet hiện tại (replace)
6. Verify: `Master_Location` có 10,776 rows + 1 header = 10,777 total

### 3.3 Seed Config_Brand

Vào sheet `Config_Brand`, thêm dữ liệu:

| Brand_Code | Brand_Name | Partner_Code | Mã_kho | BizType | Active |
|-----------|------------|-------------|--------|---------|--------|
| ALL | Allship - Dao cắt băng keo | ALL | KQ7 | B2C | YES |
| ZPT | Zapati - Dép da nam | ZPT | KQ7 | B2C | YES |

### 3.4 Seed Master_Product

Vào sheet `Master_Product`, import file sản phẩm theo Brand.

Hoặc nhập thủ công theo format [DATA-SCHEMA.md](./DATA-SCHEMA.md#sheet-master_product).

### 3.5 Seed Config_Mapping

Nhập mapping rules theo format [DATA-SCHEMA.md](./DATA-SCHEMA.md#sheet-config_mapping).

---

## Bước 4 — Cấu hình qua Settings UI

1. Mở **Web App URL**
2. Vào **Settings**
3. Paste URL Google Sheet vào ô "Google Sheet URL"
4. Click **Setup** → App clone sheet + lưu working copy ID
5. Verify thấy status "✅ Connected: [sheet name]"

---

## Bước 5 — Test Import đầu tiên

1. Vào tab **Import**
2. Chọn Brand: `ALL`, Profile: `LadiPage`
3. Upload file `2026 - DATA DAO CẮT BĂNG KEO - LadiPage.csv`
4. Kiểm tra Schema Diff (expected: ✅ 5/5 matched)
5. Click **Import**
6. Verify: Leads table hiện dữ liệu

---

## Bước 6 — Cấp quyền cho Sale

### Cấp quyền Google Sheets
1. Mở Working Spreadsheet
2. Share → Editor với email các Sale (hoặc "Anyone with link" view only)

### Cấp quyền Web App
Share Web App URL với Sale. URL format:
```
https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec
```

### Cấu hình roles (Admin only)
Trong GAS Editor → Script Properties:
```
USER_ROLES = {"admin@gmail.com": "ADMIN", "sale1@gmail.com": "SALE", "sale2@gmail.com": "SALE"}
```

---

## Update Code

Khi cần cập nhật code:

1. Sửa code trong GAS Editor
2. **Deploy → Manage deployments**
3. Click edit (✏️) trên deployment hiện tại
4. Chọn **"New version"**
5. Click **Deploy**
6. URL không thay đổi — Sale reload là dùng được version mới

---

## Troubleshooting

### "Chưa cấu hình Spreadsheet"
→ Vào Settings → setup lại với URL sheet

### Import screen trắng / không load
→ F12 → Console → kiểm tra lỗi JS  
→ Xem GAS logs: trong Script Editor → View → Logs

### Address parse không đúng
→ Kiểm tra `Master_Location` có đủ 10,776 rows không  
→ Thử xóa cache: gọi `invalidateLocationCache()` trong GAS Editor → Run

### CacheService miss liên tục
→ Có thể chunk > 100KB. Kiểm tra `CHUNK_MAX_BYTES = 90000` trong Config.gs

### Lỗi "Script timeout"
→ Import batch quá lớn (> 500 rows cho 1 lần)  
→ Giải pháp: chia file CSV thành nhiều file nhỏ hơn

### Export CSV bị lỗi ký tự (tiếng Việt)
→ Verify: CSV có BOM `\uFEFF` ở đầu  
→ Mở bằng Excel: File → Import → Encoding UTF-8

---

## Backup Strategy

GAS + Sheets tự động backup qua Google Drive version history.

**Khuyến nghị thêm:**
- Export `Config_Mapping` ra CSV sau mỗi lần update profile
- Export `Master_Product` ra CSV theo tháng
- `Data_Leads` backup tự động qua Sheet history (30 ngày)

---

## Environment Info

| Item | Value |
|------|-------|
| GAS Runtime | V8 |
| Timezone | Asia/Ho_Chi_Minh (UTC+7) |
| Min browser | Chrome 90+, Edge 90+ |
| Mobile support | Không (desktop only) |
| Concurrent users | 3-5 Sale + 1 Admin |
