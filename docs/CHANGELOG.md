# CHANGELOG — Mini-OMS

> Lịch sử thay đổi theo phiên bản. Format: [SemVer](https://semver.org/).
> Unreleased = đang phát triển.

---

## [Unreleased] — Phase 4 planning

### Planned
- Access control: per-brand sale assignment
- Audit log: action + actor + timestamp
- Duplicate detection (cùng SĐT trong Data_Leads)
- Source_Name hiển thị trên leads table
- View `_Extra` data trong slide-over
- Admin confirm fuzzy rename mapping (UI)
- Virtual scroll khi > 200 rows

---

## [0.4.0] — Phase 3 Complete — Multi-Brand Admin + Multi-Source Sync — 2026-04-17

### Summary
Phase 3 hoàn thành. Admin panel đầy đủ cho quản lý Brand/Profile/Product. Multi-source sync với fingerprint dedup + auto trigger. Tất cả prompt() được nâng lên sl-dialog form.

### Added — Admin Panel
- **Brand CRUD:** Thêm/Sửa Brand qua `sl-dialog` form (không còn `prompt()`). Nút Edit/Toggle per row trong bảng.
- **Profile CRUD đầy đủ:** Tạo mới, xem editor drag-drop, đổi tên (cascade update `Config_Source`), xóa có kiểm tra ràng buộc.
- **Product Tab:** Xem SKU per-brand (filter đúng), Import CSV, Tải file mẫu CSV.
- **Source Sync Dialog:** Form sl-dialog 4 trường: URL → Lấy Tab (auto-fetch) → Brand → Profile (auto-load theo brand) → Source Name.
- **Shortcut "Cấu hình nguồn"** từ Brands tab: click → chuyển tab Sources + pre-fill Brand trong form.

### Added — Backend (Code.gs)
- `getProfiles(brandCode)` — distinct profile list kèm max version từ Config_Mapping.
- `deleteProfile(params)` — xóa mapping rows, kiểm tra ràng buộc với Config_Source.
- `renameProfile(params)` — cascade rename trong Config_Mapping + Config_Source.
- `getProducts(brandCode)` — filter strict theo Brand_Code (không bypass sentinel 'ALL').

### Fixed
- **Edit Brand button:** JSON.stringify bên trong `onclick=""` phá vỡ HTML attr quotes → chuyển sang index lookup qua `window._brandsData`.
- **Profile dropdown trống:** `onsl-change` attribute không hoạt động với Shoelace custom events → chuyển sang `addEventListener('sl-change', ...)`.
- **Product filter hiển thị tất cả:** Brand_Code "ALL" (brand Allship) trùng sentinel bypass → bỏ bypass, luôn filter chính xác.
- **Profile list không load:** Backend thiếu hàm `getProfiles` → thêm mới.
- Auto-select brand đầu tiên khi mở tab Profiles và Products.

### Changed
- Tất cả dialog Admin chuyển từ `window.prompt()` → `sl-dialog` form.
- `initProfilesTab()` và `initProductsTab()` bind events qua `addEventListener` thay vì HTML attributes.


---

## [0.3.0] — Web App MVP Complete — 2026-04-17

### Summary
Phase 2 hoàn thành. Frontend SPA đầy đủ 5 screens, end-to-end flow: Settings → Import CSV → Chốt đơn → Export CSV.

### Added — Frontend (WebApp.html — 1,581 lines)
- **App Shell:** Topbar (brand select) + Sidebar + Main content
- **Responsive Mobile:** Bottom nav, bottom-sheet slide-over, card-list table, touch targets 44px
- **Dashboard screen:** 4 KPI cards (total/confirmed/failed/rate), 10 recent activity table
- **Import screen:** Brand+Profile selector, drag-drop dropzone, schema diff preview, 5-row preview, import progress
- **Leads screen:** Table với status badges (6 states), filter bar (status dropdown + debounced search), checkbox bulk select, pagination
- **Slide-over panel:** Lead detail display, status pipeline buttons, color dropdown, qty/phone override, packing note, FAILED flow (reason dropdown + OTHER textarea), confirm dialog
- **Orders screen:** CONFIRMED leads table, bulk checkbox, export CSV download
- **Settings screen:** 2-mode connection (Direct + Clone), current sheet card (name/link/mode badge), brands list, sheets init result
- **Design System:** Inter font, Shoelace 2.20.1, Tailwind CSS, Lucide icons, design tokens (CSS custom properties), status colors, toast notifications
- **Security:** `escHtml()` mandatory before innerHTML, `callGAS()` wrapper with error handling

### Added — Backend Extensions (Code.gs — 827 lines)
- `setupDirectSheet()` — kết nối trực tiếp (không clone)
- `initializeSheets()` — auto-create/reset 6 sheets theo schema, seed Config_Brand + Config_Mapping
- `getSettings()` — current connection info + user role
- `getLeadById()` — single lead lookup
- `getDashboardStats()` — KPI stats scoped by brand
- `getMasterProductsFn()` — expose master products to frontend
- `rollbackBatch()` — admin-only batch delete by BatchId
- `validateForConfirm()` — pre-CONFIRMED validation (SKU, phone, province, district, COD)
- `getUserRole()` — PropertiesService-based role check
- `buildLeadsHeaders()` — dynamic headers with CSV source cols

---

## [0.2.0] — Backend Foundation Complete — 2026-04-17

### Summary
Phase 1 hoàn thành. Tất cả 4 backend modules + test suite implemented và pass.

### Added — Backend Modules
- `Config.gs` (229 lines) — constants, PropertiesService helpers, EXPORT_COLUMNS (50 cột), CacheService config, sheet data helpers (`readSheetAsObjects`, `appendRows`, `updateCell`)
- `FieldMapping.gs` (296 lines) — `getMapping()`, `applyMapping()` (tích hợp product_parse + address_parse + phone_normalize), `detectSchemaDiff()` (fuzzy Levenshtein ≤ 2), `normalizePhone()`, `parseCsvText()` (quoted field support)
- `ProductParser.gs` (286 lines) — `parseProductGAS()`, `resolveSKU()` (4-level resolution), `hasColorVariants()`, `getSkuWarning()`, regex patterns (qty, COD, freeship, model, size), COLOR_MAP (8 colors)
- `AddressParser.gs` (334 lines) — `parseAddressGAS()`, `parseAddress()` (reverse-scan, fuzzy match), `getMasterLocation()` (CacheService chunked 90KB/chunk, 6h TTL), province aliases (TPHCM, HN, etc)
- `ExportEngine.gs` (265 lines) — `generateOrderId()` (SO+YYYYMMDD+seq4), `buildCSVRow()` (50 cột), `exportOrdersToCSV()`, `markAsExported()`, `getDashboardStatsData()`
- `Code.gs` — `doGet()`, `importLeadsBatch()` (schema check + batch write + status log), `getLeadsPage()` (filter + pagination), `updateLeadStatus()` (state machine + validation)

### Added — Test Suite
- `Tests.gs` (333 lines) — 7 test groups, 39+ assertions
- `RunAllTests()` master runner
- Mock-based tests (no spreadsheet dependency for unit tests)

### Decisions
- **Sheet mode:** Hỗ trợ cả `clone` (tạo bản sao) và `direct` (ghi thẳng)
- **Màu sắc**: Bắt buộc chỉ khi sản phẩm có nhiều biến thể màu. Single-SKU → auto-resolve
- **Schema Evolution**: Map by header name, _Extra JSON, versioned profiles
- **Clone Sheet**: Không bao giờ write vào source gốc
- **Tech Stack**: Shoelace 2.20.1 freeze, Tailwind CSS CDN, Lucide icons, Hyperlist

---

## [0.1.0] — Planning Complete — 2026-04-16

### Summary
Giai đoạn nghiên cứu và lập kế hoạch hoàn thành.

### Analysis Completed
- Phân tích 6 file CSV mẫu input/output
- Xác định 4 GAS modules (FieldMapping, ProductParser, AddressParser, ExportEngine)
- Thiết kế Brand → Profile → Data hierarchy
- Thiết kế Schema Evolution strategy (3 tầng bảo vệ)
- Thiết kế Status Workflow (6 states, fail reasons)
- Xác định 105 SKU Zapati, 4 SKU Allship

### Design Decisions
- **Tech Stack**: GAS + Sheets + HTML + Shoelace + Tailwind + Hyperlist
- **UI/UX**: Light mode only, CRM aesthetic, status-first
- **Performance**: CacheService chunked cho Master_Location (10.7K rows)
- **Security**: Clone workflow, PropertiesService (no hardcode IDs)

### Artifacts
- `implementation_plan.md` — Full technical spec (904 lines)
- `sumary.md` — Original requirements

---

## Planned Releases

| Version | Phase | Goal | Status |
|---------|-------|------|--------|
| 0.1.0 | Planning | Nghiên cứu + lập kế hoạch | ✅ Done |
| 0.2.0 | Phase 1 | Backend GAS modules + tests | ✅ Done |
| 0.3.0 | Phase 2 | Web App MVP, end-to-end flow | ✅ Done |
| 0.4.0 | Phase 3 | Multi-brand admin panel, multi-source sync | ✅ Done |
| 1.0.0 | Phase 4 | Production hardening, access control | ⬜ Planned |
| 1.x.0 | Phase 5 | Analytics, TikTok/FB integration | 🔮 Future |

---

*Cập nhật lần cuối: 2026-04-17 (v0.4.0 — Phase 3 hoàn thành)*
