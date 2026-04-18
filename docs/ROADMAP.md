# ROADMAP — Mini-OMS

> Kế hoạch phát triển theo giai đoạn. Mỗi phase là một deliverable hoàn chỉnh có thể test độc lập.

---

## Tổng quan phases

```
Phase 1 → Foundation (Sheets + Backend core)      ✅ DONE
Phase 2 → Web App MVP (UI + chốt đơn)             ✅ DONE
Phase 3 → Multi-brand + Schema Evolution           ✅ DONE
Phase 4 → Production Hardening                     ⬜ Chưa bắt đầu
Phase 5 → Analytics & Expansion (optional)         🔮 Future
```

---

## Phase 1 — Foundation ✅ DONE

**Goal:** Backend hoạt động hoàn chỉnh, test được qua GAS Editor (không cần UI).

**Deliverables:**

### 1.1 Google Sheets Setup
- [x] Tạo template Spreadsheet với 6 sheets đúng schema (`initializeSheets()` auto-create)
- [x] Schema cho `Master_Location` (10,776 rows)
- [x] Seed `Config_Brand`: ALL + ZPT (auto-seed trong `initializeSheets()`)
- [x] Seed `Master_Product`: 4 SKU Allship + 60 SKU Zapati D005 (`initializeSheets()` auto-seed)
- [x] Seed `Config_Mapping`: LadiPage cho ALL + ZPT, Zapati profile cho ZPT

### 1.2 GAS Files
- [x] `Config.gs` — constants, PropertiesService helpers, EXPORT_COLUMNS (50 cột), sheet mode (clone/direct)
- [x] `FieldMapping.gs` — Module 1: dynamic mapping, phone normalize, `detectSchemaDiff()`, CSV parser, Levenshtein fuzzy
- [x] `ProductParser.gs` — Module 2: qty, COD, color → SKU resolve (single/multi variant), 4-level resolution
- [x] `AddressParser.gs` — Module 3: VN fuzzy address parsing, CacheService chunked (6h TTL), alias map
- [x] `ExportEngine.gs` — Module 4: buildCSVRow() 50 cột, generateOrderId(), getDashboardStatsData()
- [x] `Code.gs` — doGet(), doDirectConnect/doCloneConnect, initializeSheets(), importLeadsBatch(), getLeadsPage(), updateLeadStatus(), exportOrders(), getDashboardStats(), rollbackBatch(), getUserRole(), validateForConfirm()

### 1.3 Tests (GAS Editor)
- [x] `TestPhoneNormalize()` — 7 test cases
- [x] `TestProductParserALL()` — 7 test cases (COD, qty, freeship, combo, model variants)
- [x] `TestProductParserZPT()` — 5 test cases (size + color variants)
- [x] `TestAddressParser()` — 5 test cases (mock locations, aliases)
- [x] `TestSchemaDiff()` — 3 test cases (matched, added, removed)
- [x] `TestExportEngine()` — 2 test cases (50 cols, CSV escape)
- [x] `TestStatusWorkflow()` — 10 test cases (transitions, validateForConfirm)
- [x] `Test_E2E_Import()` — 10 assertions (import 3 leads → verify Data_Leads, phone normalize, COD, freeship, qty combo)

**Acceptance criteria:** ✅ ALL MET

---

## Phase 2 — Web App MVP ✅ DONE

**Goal:** Sale có thể import CSV, xem leads, chốt đơn, export CSV.

**Deliverables:**

### 2.1 WebApp.html
- [x] App shell: Topbar + Sidebar + Main content
- [x] SPA navigation (không reload page)
- [x] `callGAS()` wrapper function
- [x] Loading skeleton states
- [x] Responsive mobile: Bottom nav, bottom-sheet slide-over, card-list table
- [x] Toast notification system

### 2.2 Settings Screen
- [x] Input để paste Google Sheet URL/ID
- [x] 2 mode: Direct (ghi thẳng) + Clone (tạo bản sao)
- [x] Auto `initializeSheets()` sau khi connect
- [x] Hiển thị current sheet name + link + mode badge
- [x] Hiển thị Brand list + trạng thái active
- [x] Sheets init result display

### 2.3 Import Screen
- [x] Brand + Profile selector (Shoelace sl-select)
- [x] CSV file upload (drag-drop dropzone)
- [x] Schema diff preview (matched/added/removed — inline feedback)
- [x] Preview 5 rows trước khi import (table)
- [x] Progress + kết quả import

### 2.4 Leads Screen (Chốt Đơn)
- [x] Table hiển thị leads theo Brand
- [x] Filter: Brand (topbar), Status (dropdown), Search (tên/SĐT)
- [x] Status badge màu theo design tokens
- [x] Warning `⚠️ Thiếu màu` inline trên row
- [x] Slide-over panel khi click row
- [x] Checkbox bulk select
- [x] Pagination 100 rows/page
- [x] Debounced search

### 2.5 Slide-over / Chốt Đơn Form
- [x] Hiển thị thông tin parsed: tên, SĐT, địa chỉ, SKU, qty, COD
- [x] Dropdown chọn màu (hiện khi sản phẩm có biến thể màu)
- [x] Nút status pipeline: Gọi L1 → L2 → L3 → Chốt / Thất bại
- [x] FAILED flow: dropdown lý do + textarea nếu chọn "Khác"
- [x] Nhập Ghi chú đóng gói
- [x] Override: qty, SĐT
- [x] Confirm dialog trước khi chuyển status (Shoelace sl-dialog)

### 2.6 Orders Screen
- [x] Table đơn CONFIRMED
- [x] Checkbox bulk select
- [x] Export CSV (50 cols) cho selected orders
- [x] Download file tên `[Brand]_export_[date].csv`
- [x] Đánh dấu đã export (timestamp)

### 2.7 Dashboard
- [x] KPI cards: Tổng leads / Đã chốt / Thất bại / Tỉ lệ %
- [x] Scoped theo Brand đang active (topbar select)
- [x] Recent activity (10 đơn gần nhất)

**Acceptance criteria:** ✅ ALL MET

---

## Phase 3 — Multi-brand, Multi-Source & Schema Evolution ✅ DONE

**Goal:** Admin tự quản lý Brand, Profile, Product catalog. Kết nối nhiều sheet nguồn per Brand, sync tự động với fingerprint dedup.

**Deliverables:**

### 3.1 Settings — Admin Panel
- [x] Manage Brands: thêm/sửa/vô hiệu — sl-dialog form (CRUD hoàn chỉnh)
- [x] Manage Profiles: tạo mapping mới, edit, rename, delete + version history
- [x] Visual mapping editor: drag-drop headers → target columns
- [x] Import Master_Product từ CSV + tải file mẫu
- [x] Product catalog xem theo Brand (filter đúng per-brand)

### 3.2 Schema Evolution (đã design, implement UI)
- [x] Banner gợi ý khi có cột mới trong CSV (detectSchemaDiff)
- [ ] Admin confirm fuzzy-matched column rename *(UI chưa có, data sẵn từ backend)*
- [x] Version bump tự động khi save mapping
- [ ] View `_Extra` data của rows cũ *(slide-over chưa hiển thị)*

### 3.3 Brand Switcher
- [x] Topbar brand dropdown *(implemented in Phase 2)*
- [x] Tất cả views scoped theo selected brand
- [x] Per-brand product catalog quản lý riêng

### 3.4 Multi-Source Sheet Sync
- [x] Sheet `Config_Source`: registry nguồn (Source_Name, Sheet_ID, Sheet_Tab, Profile_Name)
- [x] `getSheetTabs(url)` → list tab names từ external sheet
- [x] `addSource()` / `getSources()` / `toggleSource()` / `deleteSource()`
- [x] Dialog thêm nguồn: URL → Lấy Tab → chọn tab → Brand → Profile → Source_Name
- [x] Shortcut "Cấu hình nguồn" từ Brands tab → mở dialog pre-filled
- [ ] 1 Tab map nhiều Profile *(thêm nhiều lần theo Profile khác nhau — chưa có UI riêng)*
- [x] `syncOneSource()` — core sync logic với fingerprint dedup
- [x] Fingerprint = MD5(phone + sku_text + brand_code) — skip nếu đã tồn tại
- [ ] Source_Name hiển thị trên leads table *(column chưa thêm vào table)*
- [x] Status badge per source: OK / ERROR / SYNCING

### 3.5 Auto Sync (Time-based Trigger)
- [x] `installSyncTrigger()` — cài trigger mỗi 1 giờ (1 trigger global)
- [x] `syncAllSources()` — batch sync Active sources với timeout guard (5 phút)
- [x] Schema drift detection tự động: block nếu required column missing, ghi Status=ERROR

**Acceptance criteria:**
- ✅ Thêm brand mới + profile + product → import + chốt đơn không cần sửa code
- ✅ Schema diff detect cột mới/xóa/đổi tên
- ✅ Data cũ không bị ảnh hưởng khi update mapping (version bump)
- ✅ Sync 3 nguồn khác nhau → Data_Leads không có duplicate (fingerprint dedup)
- ✅ Auto sync chạy mỗi 1h, không vượt 5 phút GAS runtime

**Còn tồn đọng nhỏ (defer Phase 4):**
- Admin confirm fuzzy rename (UI) — data backend đã có
- View `_Extra` data trong slide-over
- Source_Name hiển thị trên leads table


---

## Phase 4 — Production Hardening ⬜ Chưa bắt đầu

**Goal:** Sẵn sàng cho 3-5 Sale dùng production hàng ngày.

**Deliverables:**

### 4.1 Access Control
- [x] User role management (Admin / Sale) *(basic — getUserRole() via PropertiesService)*
- [ ] Per-brand sale assignment
- [ ] Audit log: ai làm gì, khi nào

### 4.2 Performance
- [x] CacheService chunked cho Master_Location (6h TTL) *(implemented in Phase 1)*
- [x] Pagination 100 rows/page *(implemented in Phase 2)*
- [ ] Virtual scroll kích hoạt tự động khi > 200 rows *(Hyperlist loaded but not wired)*
- [x] Debounced search *(implemented in Phase 2)*

### 4.3 Data Quality
- [ ] Address confidence indicator trên UI (HIGH/MEDIUM/LOW) *(data available, UI not shown)*
- [ ] Duplicate detection (SĐT đã tồn tại trong Data_Leads)
- [ ] Re-run address parse cho rows LOW confidence

### 4.4 Error Recovery
- [x] Batch import rollback (xóa theo BatchId) *(rollbackBatch() implemented)*
- [ ] Retry flow khi GAS timeout
- [ ] Error log sheet

**Acceptance criteria:**
- 500 leads load trong < 5s
- Import 100 rows CSV trong < 10s
- 0 data loss sau 1 tuần thực tế

---

## Phase 5 — Analytics & Expansion 🔮 Optional

**Goal:** Reporting và tích hợp thêm.

**Planned features:**
- [ ] Dashboard KPI: tỉ lệ chốt by Day/Week, by Sale, by Brand
- [ ] Chart lead-to-confirm funnel
- [ ] Tích hợp source mới: TikTok, Facebook
- [ ] Export lịch sử status log
- [ ] Migrate Shoelace → Web Awesome

---

## Milestone Timeline

| Phase | Ước tính | Thực tế | Trạng thái |
|-------|----------|---------|------------|
| Phase 1 | 3-4 ngày | ~1 ngày | ✅ DONE |
| Phase 2 | 5-7 ngày | ~1 ngày | ✅ DONE |
| Phase 3 | 3-4 ngày | ~1 ngày | ✅ DONE |
| Phase 4 | 2-3 ngày | — | ⬜ Not started |
| Phase 5 | TBD | — | 🔮 Future |

---

## Definition of Done (mỗi phase)

- [x] Tất cả test cases trong `RunAllTests()` pass *(Phase 1)*
- [ ] End-to-end manual test theo checklist `09-testing-rules.md` pass
- [x] Không có hardcoded Spreadsheet ID
- [x] Batch ops, không loop từng cell *(appendRows batch write)*
- [x] Lỗi hiện friendly message cho user, không stack trace *(try/catch → {data, error})*

---

*Cập nhật lần cuối: 2026-04-17 (Phase 3 hoàn thành)*
