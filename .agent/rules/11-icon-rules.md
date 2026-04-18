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
