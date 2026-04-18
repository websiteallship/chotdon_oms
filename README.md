# Mini-OMS — Chốt đơn

> Hệ thống quản lý đơn hàng (Order Management System) chạy trên Google Apps Script + Google Sheets.  
> Stack: GAS (backend) · HtmlService (frontend) · Clasp (local dev sync)

---

## Mục lục

- [Kiến trúc nhanh](#kiến-trúc-nhanh)
- [Prerequisites](#prerequisites)
- [Clone repo & cài môi trường](#1-clone-repo--cài-môi-trường)
- [Xác thực Clasp](#2-xác-thực-clasp)
- [Cấu hình `.clasp.json`](#3-cấu-hình-claspjson)
- [Push code lên GAS](#4-push-code-lên-gas)
- [Deploy Web App](#5-deploy-web-app)
- [Setup Google Sheet](#6-setup-google-sheet)
- [Cấu hình qua Settings UI](#7-cấu-hình-qua-settings-ui)
- [Workflow hàng ngày](#workflow-hàng-ngày)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Troubleshooting](#troubleshooting)

---

## Kiến trúc nhanh

```
GitHub repo (local dev)
    ↕  clasp push
Google Apps Script project
    ↕  google.script.run
WebApp.html (served via HtmlService)
    ↕  SpreadsheetApp batch ops
Google Sheets (6 sheets — database)
```

**6 sheets:**  
`Config_Brand` · `Config_Mapping` · `Master_Product` · `Master_Location` · `Data_Leads` · `Data_Orders`

---

## Prerequisites

| Tool | Version | Cài |
|------|---------|-----|
| Node.js | ≥ 18 | [nodejs.org](https://nodejs.org) |
| npm | ≥ 9 | đi kèm Node |
| Git | latest | [git-scm.com](https://git-scm.com) |
| `@google/clasp` | latest | `npm install -g @google/clasp` |
| Google Account | — | cần quyền tạo Sheets + Apps Script |

---

## 1. Clone repo & cài môi trường

```bash
git clone https://github.com/websiteallship/chotdon_oms.git
cd chotdon_oms

# Cài dev dependencies (TypeScript types cho GAS intellisense)
npm install
```

---

## 2. Xác thực Clasp

> Bước này cần làm **một lần duy nhất** trên mỗi máy.

```bash
clasp login
```

Trình duyệt mở → đăng nhập Google account → cấp quyền.  
Credentials được lưu tại `~/.clasprc.json` (tự động, không cần sửa).

> **Nếu dùng account tổ chức (Workspace):** chạy `clasp login --no-localhost` để tránh lỗi redirect.

---

## 3. Cấu hình `.clasp.json`

File `gas/.clasp.json` chứa `scriptId` liên kết tới GAS project:

```json
{
  "scriptId": "1n73xvryKwy-MaEZnmVMVVxE6NhWBBXBuU6lAL0InVWzSPRRIYHQcNUJv",
  "rootDir": "./gas"
}
```

### Nếu bạn muốn push vào GAS project **riêng của mình**:

1. Vào [script.google.com](https://script.google.com) → **New project** → đặt tên `Mini-OMS`
2. **Project Settings** (⚙️) → copy **Script ID**
3. Sửa `gas/.clasp.json`:

```json
{
  "scriptId": "SCRIPT_ID_CỦA_BẠN",
  "rootDir": "<đường dẫn tuyệt đối đến thư mục gas>"
}
```

> `rootDir` phải là **đường dẫn tuyệt đối** trên máy bạn, ví dụ:  
> Windows: `"C:/Users/YourName/chotdon_oms/gas"`  
> macOS/Linux: `"/home/yourname/chotdon_oms/gas"`

---

## 4. Push code lên GAS

```bash
cd gas

# Push một lần
clasp push

# Hoặc watch mode (auto-push khi file thay đổi)
clasp push --watch
```

> **Lưu ý:** `clasp push --watch` cần chạy từ thư mục `gas/` (nơi có `.clasp.json`), không phải root repo.

Kiểm tra push thành công:

```bash
clasp open   # mở GAS Editor trong browser
```

Verify các file sau xuất hiện trong GAS Editor:
- `Code.gs` · `Config.gs` · `FieldMapping.gs`
- `ProductParser.gs` · `AddressParser.gs` · `ExportEngine.gs`
- `SourceSync.gs` · `Tests.gs`
- `WebApp.html` · `appsscript.json`

---

## 5. Deploy Web App

> Làm trong GAS Editor (script.google.com), **không phải** qua clasp.

1. Click **Deploy → New deployment**
2. Chọn type: **Web app**
3. Cấu hình:
   - Execute as: **Me**
   - Who has access: **Anyone with Google account**
4. Click **Deploy** → **Copy Web App URL**

> Mỗi lần update code: **Deploy → Manage deployments → Edit → New version → Deploy**.  
> URL không thay đổi — chỉ cần reload trang.

---

## 6. Setup Google Sheet

### 6.1 Tạo Spreadsheet với 6 sheets

Tạo Google Sheet mới và tạo 6 tabs đúng tên (case-sensitive):

```
Config_Brand
Config_Mapping
Master_Product
Master_Location
Data_Leads
Data_Orders
```

Tham khảo schema chi tiết: [`docs/DATA-SCHEMA.md`](./docs/DATA-SCHEMA.md)

### 6.2 Import Master_Location (10,776 rows địa danh VN)

1. Mở sheet `Master_Location`
2. **File → Import** → upload file `Template_Import_OR quan huyen.csv` (có trong thư mục `file mau/`)
3. Separator: Comma · No conversion · Replace current sheet
4. Verify: 10,776 rows data + 1 header = 10,777 tổng

### 6.3 Seed Config_Brand

| Brand_Code | Brand_Name | Partner_Code | Mã_kho | BizType | Active |
|-----------|------------|-------------|--------|---------|--------|
| ALL | Allship - Dao cắt băng keo | ALL | ALLDN | B2C | YES |
| ZPT | Zapati - Dép da nam | ZPT | ZPTDN | B2C | YES |

---

## 7. Cấu hình qua Settings UI

1. Mở **Web App URL**
2. Vào tab **Settings**
3. Paste URL Google Sheet → Click **Setup**
4. App clone sheet và lưu working copy ID vào `PropertiesService`
5. Verify: status hiện `✅ Connected: [tên sheet]`

### Cấu hình USER_ROLES (Admin only)

Trong GAS Editor → **Project Settings → Script Properties**:

```
Key: USER_ROLES
Value: {"admin@gmail.com": "ADMIN", "sale1@gmail.com": "SALE"}
```

---

## Workflow hàng ngày

```bash
# 1. Pull changes mới nhất
git pull

# 2. Push lên GAS (từ thư mục gas/)
cd gas
clasp push

# 3. Hoặc dùng watch mode khi đang dev
clasp push --watch

# 4. Sau khi push xong → deploy version mới trong GAS Editor
#    (nếu muốn user thấy thay đổi ngay)
```

### Commit convention

```bash
git add .
git commit -m "feat: mô tả tính năng"
git push origin main
```

---

## Cấu trúc thư mục

```
chotdon_oms/
├── gas/                        # Google Apps Script source
│   ├── .clasp.json             # Clasp config (scriptId + rootDir)
│   ├── appsscript.json         # GAS manifest (runtime, scopes)
│   ├── Code.gs                 # Entry point: doGet(), exposed functions
│   ├── Config.gs               # Constants: SHEET_NAMES, DEFAULT_VALUES
│   ├── FieldMapping.gs         # Module 1: Dynamic CSV column mapping
│   ├── ProductParser.gs        # Module 2: SKU / qty / COD parser
│   ├── AddressParser.gs        # Module 3: VN address fuzzy matching
│   ├── ExportEngine.gs         # Module 4: Excel/CSV export (50 cols)
│   ├── SourceSync.gs           # Sync logic
│   ├── Tests.gs                # GAS-side unit tests
│   └── WebApp.html             # Frontend SPA (Tailwind + Shoelace + Lucide)
├── docs/                       # Tài liệu kỹ thuật
│   ├── ARCHITECTURE.md         # Kiến trúc & data flow
│   ├── DATA-SCHEMA.md          # Schema 6 sheets
│   ├── DEPLOYMENT.md           # Hướng dẫn deploy chi tiết
│   ├── FEATURES.md             # Danh sách tính năng
│   ├── CHANGELOG.md            # Lịch sử thay đổi
│   └── ROADMAP.md              # Kế hoạch phát triển
├── file mau/                   # File CSV mẫu & seed data
├── .agent/                     # Antigravity AI agent config
├── .gitignore
├── package.json                # npm (chỉ có @types/google-apps-script)
└── README.md
```

---

## Troubleshooting

| Lỗi | Nguyên nhân | Giải pháp |
|-----|------------|-----------|
| `clasp push` báo "not logged in" | Chưa login | `clasp login` |
| `clasp push` báo "Project settings not found" | Chạy sai thư mục | `cd gas` trước khi push |
| `rootDir` lỗi trên máy khác | Path tuyệt đối hardcode | Sửa `rootDir` trong `gas/.clasp.json` theo path trên máy mới |
| Web App trắng / không load | JS error | F12 → Console; hoặc GAS Editor → View → Logs |
| "Chưa cấu hình Spreadsheet" | Chưa setup | Vào Settings → paste URL Sheet → Setup |
| Address parse sai | `Master_Location` thiếu data | Verify 10,776 rows; chạy `invalidateLocationCache()` trong GAS |
| Script timeout | Batch > 500 rows | Chia file CSV nhỏ hơn |
| Tiếng Việt bị lỗi khi export | Encoding | Verify file có BOM `\uFEFF`; mở Excel chọn UTF-8 |

---

## Tài liệu chi tiết

| File | Nội dung |
|------|---------|
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Kiến trúc hệ thống, data flow, tech decisions |
| [`docs/DATA-SCHEMA.md`](./docs/DATA-SCHEMA.md) | Schema đầy đủ 6 sheets |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | Setup từ đầu (30-60 phút) |
| [`docs/FEATURES.md`](./docs/FEATURES.md) | Danh sách tính năng hiện có |
| [`docs/MODULES.md`](./docs/MODULES.md) | Chi tiết từng GAS module |
| [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) | Lịch sử version |
| [`docs/ROADMAP.md`](./docs/ROADMAP.md) | Kế hoạch tính năng tiếp theo |
