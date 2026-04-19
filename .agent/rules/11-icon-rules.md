# Rule 11 — Icon System

## Quy tắc bắt buộc

### 1. CHỈ dùng Lucide Icons
Toàn bộ icon trong project phải dùng Lucide. Không dùng bất kỳ icon font, SVG inline, hoặc emoji ký tự nào khác.

**Cú pháp đúng:**
```html
<i data-lucide="download"></i>
<i data-lucide="search" class="w-4 h-4"></i>
```

**NGHIÊM CẤM:**
```html
<!-- ❌ svg tag -->
<svg data-lucide="download"></svg>

<!-- ❌ emoji icon -->
📦 ✅ ⚠️ ℹ️ 🔗 📋 🏷️ 📊 🔴 🟡 🟢

<!-- ❌ Unicode ký tự dạng icon -->
‹ › ← → ✓ ✗
```

### 2. Khởi tạo sau mỗi dynamic render

Sau mỗi lần inject HTML có icon vào DOM, phải gọi:
```javascript
lucide.createIcons();
```

### 3. Icon trong JS-generated HTML

Khi inject HTML qua `innerHTML` hoặc template literal:
```javascript
// ✅ Đúng
const html = `<button><i data-lucide="download"></i> Export</button>`;
container.innerHTML = html;
lucide.createIcons(); // bắt buộc sau khi inject

// ❌ Sai
const html = `<button>⬇ Export</button>`;
```

### 4. CDN — Không thay đổi

```html
<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
```

Version: `latest` — chỉ pin version nếu có breaking change.

### 5. Icons chuẩn dùng trong project

| Ngữ cảnh | Icon name |
|----------|-----------|
| Export / Download | `download` |
| Import / Upload | `upload`, `upload-cloud` |
| Tìm kiếm | `search` |
| Làm mới | `refresh-cw` |
| Gọi điện | `phone` |
| Đã chốt / OK | `check-circle` |
| Thất bại / Đóng | `x-circle` |
| Đóng panel | `x` |
| Cài đặt | `settings` |
| Dashboard | `layout-dashboard` |
| Leads | `users` |
| Đơn hàng | `package` |
| Kết nối | `link`, `plug` |
| Clone | `copy` |
| Cảnh báo | `alert-triangle` |
| Thông tin | `info` |
| Brand / Tag | `tag` |
| Thống kê | `bar-chart-2` |
| Xem trước | `eye` |
| Chỉnh sửa | `pencil` |
| Xóa | `trash-2` |
| Lọc | `filter` |
| Thêm | `plus` |
| Điện thoại | `smartphone` |
| Địa chỉ | `map-pin` |
| Lịch | `calendar` |

### 6. Không dùng emoji trong label, badge, toast

Thay thế:
- `✅ Thành công` → text: `Thành công` (styled bằng CSS color)
- `⚠️ Cảnh báo` → `<i data-lucide="alert-triangle"></i> Cảnh báo`
- `🔴 BLOCK` → text: `BLOCK` (styled bằng CSS color)

**Ngoại lệ cho phép:** Emoji trong văn bản mô tả/hướng dẫn thuần text (không phải icon nghĩa vụ).

### 7. Kích thước Icon — BẮT BUỘC đồng bộ với Typography Scale

> Kích thước icon phải tương xứng với font-size của context đi kèm (text-cap height ≈ 75% icon size).

| Ngữ cảnh | Font size | Icon size | CSS class |
|---|---|---|---|
| Page Title (H1) | 20px | 20×20px | `style="width:20px;height:20px"` |
| Section Heading (H2/H3) | 16px | 18×18px | `style="width:18px;height:18px"` |
| Body / Button / Input label | 14px | 16×16px | `style="width:16px;height:16px"` |
| Button `.btn-sm` (nhỏ) | 13px | 14×14px | `style="width:14px;height:14px"` |
| Table cell / Tag / Badge | 13px | 13×13px | `style="width:13px;height:13px"` |
| Topbar Logo | 15px | 18×18px | `style="width:18px;height:18px"` |
| Bottom Nav (mobile) | 10px | 20×20px | `style="width:20px;height:20px"` |
| Sidebar Nav item | 13px | 16×16px | `style="width:16px;height:16px"` |
| Meta / Hint (inline) | 11px | 11×11px | `style="width:11px;height:11px"` |

**Quy tắc áp dụng trong CSS global (`WebApp.html`):**
```css
/* Chuẩn kích thước icon theo context */
.btn-primary i, .btn-secondary i, .btn-danger i { width: 14px; height: 14px; flex-shrink: 0; }
.btn-sm i { width: 13px; height: 13px; }
.nav-item i { width: 16px; height: 16px; flex-shrink: 0; }
.bnav-item i { width: 20px; height: 20px; }
.topbar-logo i { width: 18px; height: 18px; }
.warn-inline i { width: 11px; height: 11px; }
```

**NGHIÊM CẤM:** Không hard-code `width:24px` hay `width:32px` cho icon trong nút hoặc text inline — sẽ phá vỡ căn chỉnh với chữ.
