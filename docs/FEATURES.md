# FEATURES — Mini-OMS

> Danh sách tính năng đầy đủ. Legend: ✅ Done | 🚧 In Progress | ⬜ Planned | 🔮 Future

---

## F1 — Cấu hình hệ thống

### F1.1 Spreadsheet Setup
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F1.1.1 | Paste Google Sheet URL vào Settings | ✅ | Phase 2 |
| F1.1.2 | Auto-extract Spreadsheet ID từ URL | ✅ | Phase 1 |
| F1.1.3 | Clone sheet gốc → working copy | ✅ | Phase 2 |
| F1.1.4 | Direct mode — ghi thẳng vào sheet có sẵn | ✅ | Phase 2 |
| F1.1.5 | Lưu working copy ID vào PropertiesService | ✅ | Phase 1 |
| F1.1.6 | Hiển thị trạng thái kết nối sheet (name, link, mode badge) | ✅ | Phase 2 |
| F1.1.7 | Auto `initializeSheets()` — tạo/reset 6 sheets theo schema | ✅ | Phase 2 |

### F1.2 Brand Management
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F1.2.1 | Xem danh sách brands active | ✅ | Phase 2 |
| F1.2.2 | Thêm brand mới (sl-dialog form) | ✅ | Phase 3 |
| F1.2.3 | Sửa thông tin brand (sl-dialog form) | ✅ | Phase 3 |
| F1.2.4 | Vô hiệu hóa brand (không xóa) | ✅ | Phase 3 |
| F1.2.5 | Brand switcher trên topbar | ✅ | Phase 2 |

### F1.3 Profile Mapping Management
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F1.3.1 | Xem mapping hiện tại của Profile | ✅ | Phase 3 |
| F1.3.2 | Tạo Profile mới từ sl-dialog | ✅ | Phase 3 |
| F1.3.3 | Visual mapping editor (drag-drop) | ✅ | Phase 3 |
| F1.3.4 | Version history của Profile (bump version khi save) | ✅ | Phase 3 |
| F1.3.5 | Đổi tên Profile (cascade update Config_Source) | ✅ | Phase 3 |
| F1.3.6 | Xóa Profile (có kiểm tra ràng buộc) | ✅ | Phase 3 |

### F1.4 Product Catalog
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F1.4.1 | Xem danh sách SKU theo Brand | ✅ | Phase 3 |
| F1.4.2 | Import Master_Product từ CSV | ✅ | Phase 3 |
| F1.4.3 | Tải file mẫu CSV | ✅ | Phase 3 |

---

## F2 — Import Data

### F2.1 File Upload
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F2.1.1 | Chọn file CSV bằng dialog | ✅ | Phase 2 |
| F2.1.2 | Drag & drop file vào upload zone | ✅ | Phase 2 |
| F2.1.3 | Validate file (.csv, max 5MB) | ✅ | Phase 2 |
| F2.1.4 | Preview 5 rows đầu trước import | ✅ | Phase 2 |
| F2.1.5 | Profile selector load dynamic theo Brand (getProfiles) | ✅ | Phase 2 |

### F2.2 Schema Detection
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F2.2.1 | Detect cột matched với Config_Mapping | ✅ | Phase 1 |
| F2.2.2 | Detect cột mới (sẽ vào `_Extra`) | ✅ | Phase 1 |
| F2.2.3 | Detect cột required bị thiếu (block import) | ✅ | Phase 1 |
| F2.2.4 | Gợi ý fuzzy match khi tên cột thay đổi (Levenshtein ≤ 2) | ✅ | Phase 1 |
| F2.2.5 | Admin confirm rename mapping | ⬜ | Phase 3 |

### F2.3 Processing
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F2.3.1 | Parse product text (qty, COD, freeship, combo) | ✅ | Phase 1 |
| F2.3.2 | Resolve SKU từ model + color + size (4-level) | ✅ | Phase 1 |
| F2.3.3 | Auto-resolve SKU khi sản phẩm chỉ có 1 biến thể | ✅ | Phase 1 |
| F2.3.4 | Parse địa chỉ VN (tỉnh/huyện/xã) fuzzy match | ✅ | Phase 1 |
| F2.3.5 | Normalize số điện thoại VN (84/+84/9-digit) | ✅ | Phase 1 |
| F2.3.6 | Lưu cột unmapped vào `_Extra` JSON | ✅ | Phase 1 |
| F2.3.7 | Gán BatchId, Brand, Profile, timestamp | ✅ | Phase 1 |
| F2.3.8 | Progress indicator trong lúc import | ✅ | Phase 2 |

---

## F3 — Chốt Đơn

### F3.1 Leads Table
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F3.1.1 | Hiển thị danh sách leads theo Brand | ✅ | Phase 2 |
| F3.1.2 | Status badge màu rõ ràng (6 states) | ✅ | Phase 2 |
| F3.1.3 | Warning `⚠️ Thiếu màu` inline trên row | ✅ | Phase 2 |
| F3.1.4 | Filter theo Status (Shoelace dropdown) | ✅ | Phase 2 |
| F3.1.5 | Search theo tên / SĐT (debounced) | ✅ | Phase 2 |
| F3.1.6 | Sort theo ngày import, status | ⬜ | Phase 3 |
| F3.1.7 | Virtual scroll (Hyperlist, kích hoạt > 200 rows) | ⬜ | Phase 4 |
| F3.1.8 | Pagination 100 rows/page | ✅ | Phase 2 |
| F3.1.9 | Highlight duplicate SĐT | ⬜ | Phase 4 |

### F3.2 Slide-over Detail Panel
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F3.2.1 | Mở slide-over khi click row | ✅ | Phase 2 |
| F3.2.2 | Hiển thị: tên, SĐT, địa chỉ parsed | ✅ | Phase 2 |
| F3.2.3 | Hiển thị: SKU, qty (paid+free), COD | ✅ | Phase 2 |
| F3.2.4 | Address confidence indicator (HIGH/MEDIUM/LOW) hiển thị trong slide-over | ✅ | Phase 2 |
| F3.2.5 | Dropdown chọn màu (nếu có nhiều biến thể) | ✅ | Phase 2 |
| F3.2.6 | Override qty thủ công | ✅ | Phase 2 |
| F3.2.7 | Override SĐT thủ công | ✅ | Phase 2 |
| F3.2.8 | Nhập Ghi chú đóng gói | ✅ | Phase 2 |
| F3.2.9 | Xem `_Extra` data | ⬜ | Phase 3 |

### F3.3 Status Workflow
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F3.3.1 | Nút chuyển trạng thái: Gọi L1/L2/L3 | ✅ | Phase 2 |
| F3.3.2 | Validate bắt buộc trước khi CONFIRMED | ✅ | Phase 1 |
| F3.3.3 | Block CONFIRMED nếu thiếu màu (sản phẩm nhiều biến thể) | ✅ | Phase 1 |
| F3.3.4 | Block CONFIRMED nếu thiếu SĐT hợp lệ | ✅ | Phase 1 |
| F3.3.5 | Block CONFIRMED nếu thiếu địa chỉ tỉnh/TP | ✅ | Phase 1 |
| F3.3.6 | FAILED flow: chọn lý do từ dropdown | ✅ | Phase 2 |
| F3.3.7 | FAILED OTHER: nhập lý do tự do | ✅ | Phase 2 |
| F3.3.8 | Status log timestamp + sale email | ✅ | Phase 1 |
| F3.3.9 | Confirm dialog trước khi chuyển status (CONFIRMED dùng confirmAction()) | ✅ | Phase 2 |

---

## F4 — Quản Lý Đơn & Export

| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F4.1 | Xem danh sách đơn CONFIRMED | ✅ | Phase 2 |
| F4.2 | Filter theo Brand (topbar) | ✅ | Phase 2 |
| F4.3 | Checkbox bulk select | ✅ | Phase 2 |
| F4.4 | Export CSV 50 cột (Template_Import_OR) | ✅ | Phase 1 |
| F4.5 | Download file tên `[Brand]_export_[date].csv` | ✅ | Phase 2 |
| F4.6 | Đánh dấu đã export (timestamp) | ✅ | Phase 1 |
| F4.7 | Xem lịch sử status log của đơn | ⬜ | Phase 3 |

---

## F5 — Dashboard

| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F5.1 | KPI cards: Tổng leads / Đã chốt / Thất bại / Tỉ lệ % | ✅ | Phase 2 |
| F5.2 | Scoped theo Brand đang active | ✅ | Phase 2 |
| F5.3 | Recent activity (10 đơn gần nhất) | ✅ | Phase 2 |
| F5.4 | Chart tỉ lệ theo ngày/tuần | 🔮 | Phase 5 |
| F5.5 | Leaderboard sale (ai chốt nhiều nhất) | 🔮 | Phase 5 |

---

## F6 — Bảo mật & Phân quyền

| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F6.1 | Phân role: Admin / Sale (PropertiesService) | ✅ | Phase 1 |
| F6.2 | Admin-only: rollbackBatch | ✅ | Phase 2 |
| F6.3 | Sale chỉ thấy Brand được assign | ⬜ | Phase 4 |
| F6.4 | Audit log: action + actor + time | ⬜ | Phase 4 |

---

## F7 — Data Quality

| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F7.1 | Duplicate detection (cùng SĐT trong batch/all) | ⬜ | Phase 4 |
| F7.2 | Address re-parse cho rows LOW confidence | ⬜ | Phase 4 |
| F7.3 | Batch rollback (xóa toàn bộ theo BatchId) | ✅ | Phase 2 |
| F7.4 | Validate Export: check required fields trước export | ✅ | Phase 1 |

---

## F8 — Multi-Source Sheet Sync

### F8.1 Source Management
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F8.1.1 | Thêm nguồn mới: nhập URL + Lấy Tab + chọn tab + Source_Name | ✅ | Phase 3 |
| F8.1.2 | Chọn Profile_Name cho mỗi nguồn (dropdown auto-load) | ✅ | Phase 3 |
| F8.1.3 | 1 Tab map nhiều Profile (đăng ký nhiều lần) | ⬜ | Phase 3 |
| F8.1.4 | Preview 5 dòng đầu + detectSchemaDiff trước confirm | ⬜ | Phase 3 |
| F8.1.5 | Xem danh sách nguồn per Brand | ✅ | Phase 3 |
| F8.1.6 | Toggle Active / Inactive nguồn | ✅ | Phase 3 |
| F8.1.7 | Xóa nguồn | ✅ | Phase 3 |
| F8.1.8 | Shortcut "Cấu hình nguồn" từ Brands tab | ✅ | Phase 3 |

### F8.2 Sync Engine
| # | Tính năng | Status | Phase |
|---|-----------|--------|-------|
| F8.2.1 | Sync thủ công (nút bấm per source) | ✅ | Phase 3 |
| F8.2.2 | Auto sync (time-based trigger, mỗi 1h, 1 trigger global) | ✅ | Phase 3 |
| F8.2.3 | Fingerprint dedup (MD5 phone+sku_text+brand) | ✅ | Phase 3 |
| F8.2.4 | Schema drift detection: block nếu required missing | ✅ | Phase 3 |
| F8.2.5 | Timeout guard (5 phút safety margin) | ✅ | Phase 3 |
| F8.2.6 | Status badge per source: OK / ERROR / SYNCING | ✅ | Phase 3 |
| F8.2.7 | Source_Name hiển thị trên leads table | ⬜ | Phase 4 |

---

## Fail Reasons (chốt đơn thất bại)

| Code | Label | Bắt buộc nhập thêm |
|------|-------|-------------------|
| `NO_ANSWER` | Không nghe máy | Không |
| `NOT_BUY` | Không mua hàng | Không |
| `HIGH_PRICE` | Giá cao | Không |
| `WRONG_NUMBER` | Nhầm số | Không |
| `OTHER` | Khác | Có (textarea) |

---

## Tổng kết tiến độ

| Category | Done | Total | % |
|----------|------|-------|---|
| F1 — Cấu hình | 16 | 19 | 84% |
| F2 — Import | 12 | 13 | 92% |
| F3 — Chốt Đơn | 20 | 24 | 83% |
| F4 — Export | 6 | 7 | 86% |
| F5 — Dashboard | 3 | 5 | 60% |
| F6 — Bảo mật | 2 | 4 | 50% |
| F7 — Data Quality | 2 | 4 | 50% |
| F8 — Multi-Source | 12 | 15 | 80% |
| **TOTAL** | **73** | **91** | **80%** |

*Cập nhật lần cuối: 2026-04-17 (Phase 3 hoàn thành, total 80%)*
