---
name: 03-ui-ux-rules
description: "UI/UX rules cho Mini-OMS: light-only CRM, mobile-first responsive, design tokens, component specs, interaction patterns, accessibility."
type: rule
scope: frontend
---

# UI/UX Rules — Mini-OMS

> **Triết lý:** "Tool làm việc, không phải showroom." Sale xử lý 100+ đơn/ngày trên cả desktop lẫn mobile — UI phải scan nhanh, ít click, thân thiện ngón tay.

## 1. Design Tokens — BẮT BUỘC

```css
:root {
  /* NEUTRAL */
  --bg: #FFFFFF; --surface: #F9FAFB; --border: #E5E7EB;
  --text-pri: #111827; --text-sec: #6B7280; --text-dis: #9CA3AF;

  /* ACCENT */
  --accent: #2563EB; --accent-lt: #EFF6FF; --accent-dim: #1D4ED8;

  /* STATUS — mỗi status 1 cặp fg/bg, KHÔNG tự thêm màu */
  --s-new: #3B82F6;  --s-new-bg: #EFF6FF;
  --s-call1: #F59E0B; --s-call1-bg: #FFFBEB;
  --s-call2: #F97316; --s-call2-bg: #FFF7ED;
  --s-call3: #EF4444; --s-call3-bg: #FEF2F2;
  --s-done: #10B981;  --s-done-bg: #ECFDF5;
  --s-fail: #6B7280;  --s-fail-bg: #F3F4F6;

  /* SEMANTIC */
  --danger: #EF4444; --warning: #F59E0B; --warning-bg: #FFFBEB; --success: #10B981;

  /* SPACING & RADIUS */
  --space-xs: 4px; --space-sm: 8px; --space-md: 16px; --space-lg: 24px;
  --radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px; --radius-xl: 12px;

  /* LAYOUT */
  --sidebar-w: 220px; --topbar-h: 52px; --bottom-nav-h: 60px;
  --content-max-w: 1280px;
}
```

### Typography (Font & Component Text)

**Font Family:** `Inter`, `Roboto`, hoặc system-ui.
**Weight Guidelines:** 
- Tuyệt đối KHÔNG dùng font-weight >= `700`. Chỉ dùng `400` (Regular), `500` (Medium) và tối đa `600` (Semi-bold).
- `600`: Heading, Title, Table Header (Th).
- `500`: Button, Label, Input, KPI Tên.
- `400`: Body text, Table Cell (Td), Placeholder.

**Component Type Scale & Line-height:**
- `Page Title (H1)`: 20px / Line-height 1.4 / Weight 600.
- `Section Heading (H2/H3)`: 16px / Line-height 1.5 / Weight 600.
- `Body text / Input / Select`: 14px / Line-height 1.5 / Weight 400 (Input 500).
- `Button text`: 14px / Weight 500 (Trừ nút siêu nhỏ dùng 13px).
- `Table Header (Th)`: 11px / Weight 600 / Text-transform `uppercase` / Letter-spacing `0.04em`.
- `Table Cell (Td) / Label / KPI Tên`: 13px / Line-height 1.5 / Weight 400 (Label thì 500).
- `Badge / Meta / Hint`: 11px / Weight 500.

## 2. Layout — Adaptive Shell

```
Desktop (≥768px):          Mobile (<768px):
┌──────────────────────┐   ┌──────────────────┐
│      TOPBAR 52px     │   │   TOPBAR 52px    │
├────┬─────────────────┤   ├──────────────────┤
│ S  │                 │   │                  │
│ I  │    CONTENT      │   │    CONTENT       │
│ D  │   (scrollable)  │   │  (scrollable)    │
│ E  │                 │   │                  │
│ B  │                 │   ├──────────────────┤
│ A  │                 │   │  BOTTOM NAV 60px │
│ R  │                 │   └──────────────────┘
└────┴─────────────────┘
```

**Quy tắc layout:**
- Desktop: Sidebar 220px cố định trái + content flex-1 scroll
- Mobile: Sidebar ẩn → Bottom nav 5 icon (Dashboard, Import, Chốt Đơn, Xuất Đơn, Cài Đặt)
- Slide-over desktop: centered modal 500px, scale animation
- Slide-over mobile: bottom sheet 90vh, swipe-to-close

## 3. Breakpoints — Mobile-First

```
xs: 0–479px    → 1 cột, full-width panels, large touch targets
sm: 480–767px  → 1–2 cột, compact cards
md: 768–1023px → sidebar visible, slide-over as modal
lg: 1024px+    → full desktop layout
```

## 4. Component Specs

### Status Badge
```css
.status-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: var(--radius-sm);
  font-size: 11px; font-weight: 500;
}
.status-badge::before { content: '●'; font-size: 8px; }
[data-status="CONFIRMED"]::before { content: '✓'; }
[data-status="FAILED"]::before    { content: '×'; }
```

### Buttons
```
.btn-primary   → bg #2563EB, hover #1D4ED8, disabled #93C5FD
.btn-secondary → bg white, border var(--border), hover var(--surface)
.btn-danger    → bg #EF4444, hover #DC2626
.btn-sm        → padding 5px 10px, font 13px
Tất cả: border-radius var(--radius-md), font-weight 500, inline-flex + gap 6px
```

### Table (Desktop)
```css
.oms-table { width: 100%; border-collapse: collapse; font-size: 13px; }
/* thead: bg surface, font 11px uppercase, letter-spacing .04em */
/* tbody tr: border-bottom, cursor pointer, hover background surface */
/* td: padding 10px 12px, vertical-align top */
```

### Table → Card (Mobile)
```css
@media (max-width: 767px) {
  .oms-table, thead, tbody, th, td, tr { display: block; }
  .oms-table thead { display: none; }
  tbody tr { margin-bottom: 8px; border: 1px solid var(--border);
             border-radius: var(--radius-md); padding: 12px; }
  td::before { content: attr(data-label); font-size: 11px;
               font-weight: 500; color: var(--text-sec); display: block; }
}
```

> **BẮT BUỘC:** Mỗi `<td>` PHẢI có `data-label="Tên cột"` để mobile render đúng.

### Input / Form
```css
.oms-input { height: 36px; padding: 0 12px; font-size: 14px;
             border: 1px solid #D1D5DB; border-radius: var(--radius-md); }
.oms-input:focus { border-color: #2563EB; box-shadow: 0 0 0 3px #BFDBFE; }
.oms-input.error { border-color: #EF4444; box-shadow: 0 0 0 3px #FECACA; }
```

### KPI Cards
```css
.kpi-card { border: 1px solid var(--border); border-radius: var(--radius-md);
            padding: 16px 20px; }
/* Desktop: grid 4 cột. Mobile: horizontal scroll, min-width 140px */
```

### Slide-over (Desktop = centered modal)
```css
#slide-over {
  width: 500px; max-width: 90vw; position: fixed;
  top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.95);
  opacity: 0; transition: all 200ms ease;
  border-radius: var(--radius-xl);
  box-shadow: 0 20px 25px -5px rgba(0,0,0,.1);
}
#slide-over.open { transform: translate(-50%, -50%) scale(1); opacity: 1; }
```

### Slide-over (Mobile = bottom sheet)
```css
@media (max-width: 767px) {
  #slide-over {
    width: 100% !important; height: 90vh;
    top: auto !important; bottom: 0; left: 0; right: 0;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    transform: translateY(100%) !important;
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  #slide-over.open { transform: translateY(0) !important; }
}
```

## 5. Mobile UX — BẮT BUỘC

### Touch Targets
```css
@media (max-width: 767px) {
  .btn-primary, .btn-secondary, .btn-danger { min-height: 44px; font-size: 15px; }
  .oms-input { height: 44px; font-size: 16px; } /* 16px chống iOS auto-zoom */
}
```

### Bottom Navigation
```css
#bottom-nav {
  display: none; position: fixed; bottom: 0; left: 0; right: 0;
  height: var(--bottom-nav-h); background: var(--bg);
  border-top: 1px solid var(--border); z-index: 100;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.bnav-item {
  flex: 1; display: flex; flex-direction: column;
  align-items: center; gap: 3px; font-size: 10px; font-weight: 500;
  color: var(--text-sec); padding: 6px 4px;
}
.bnav-item.active { color: var(--accent); }
```

### Swipe-to-Close (bottom sheet)
```javascript
function initSwipeToClose(panel) {
  let startY = 0;
  panel.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
  panel.addEventListener('touchend', e => {
    if (e.changedTouches[0].clientY - startY > 80) closeSlideOver();
  }, { passive: true });
}
```

### Mobile Checklist

| Rule | Spec |
|------|------|
| Touch targets | Min 44×44px mọi interactive element |
| Input font | ≥16px (chống iOS auto-zoom) |
| Sticky filter | `position: sticky; top: 0; z-index: 10` |
| Safe area | `env(safe-area-inset-bottom)` cho bottom-nav & slide-over |
| Content padding | `padding-bottom: calc(var(--bottom-nav-h) + 8px)` |
| Skeleton loading | Dùng `.skeleton` pulse animation, KHÔNG spinner toàn trang |
| Swipe close | Bottom sheet: delta Y > 80px → close |
| Landscape | Sidebar collapse, content full-width |

## 6. Shoelace 2.20.1 — FREEZE

```
CDN: https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/
Theme: light ONLY. KHÔNG import dark theme.
Components: sl-select, sl-option, sl-dialog, sl-badge, sl-input, sl-button, sl-spinner, sl-alert, sl-tooltip
Override: sl-select::part(combobox) { height: 36px; font-size: 13px; border-radius: var(--radius-md); }
```

## 7. Interaction Patterns

### Feedback
- **Inline feedback** trong form/row — KHÔNG toast chồng chất
- **Toast** chỉ cho confirmation ngắn (max 3s, bottom-right, 1 toast/lần)
- **Skeleton** loading cho data tables
- **Spinner** chỉ trong button khi submit

### Transitions
```
Max duration: 200ms. Default: 150ms.
Easing: ease hoặc ease-out. KHÔNG dùng bounce/spring.
```

### Empty States
```
Plain text: "Chưa có dữ liệu" — color: var(--text-dis), text-align: center
KHÔNG illustration, KHÔNG animation cho empty states.
```

## 8. Accessibility

| Rule | Implementation |
|------|---------------|
| Color contrast | Text trên bg: tối thiểu 4.5:1 (AA) |
| Focus visible | `:focus-visible` outline 2px solid var(--accent) |
| Keyboard nav | Tab order logic, Enter/Space trigger buttons |
| ARIA labels | Icon-only buttons PHẢI có `aria-label` hoặc `title` |
| Skip to content | Link ẩn "Skip to content" đầu trang |
| Screen reader | Status badge: `aria-label="Trạng thái: Mới"` |

## 9. Anti-patterns — TUYỆT ĐỐI KHÔNG

| ❌ Cấm | ✅ Thay bằng |
|--------|-------------|
| Dark mode | Chỉ light mode |
| Gradient background | `#FFFFFF` hoặc `#F9FAFB` |
| Box-shadow nặng | `0 0 0 1px rgba(0,0,0,.05)` max |
| Animation > 200ms | `transition: 150ms` hoặc `200ms` |
| Toast chồng | Inline feedback |
| Modal cho action đơn | Dropdown/slide-over |
| Empty state illustration | Plain text |
| Màu ngoài token | CHỈ dùng design tokens |
| `font-weight: 700` | Max 600 |
| Nhiều primary btn/screen | 1 primary action per view |
| Inline style cho color | Dùng CSS var() |
| Fixed px cho mobile | Dùng %, vw, flex, grid |
| Horizontal scroll table mobile | Card layout với data-label |

## 10. CDN Stack (copy vào `<head>`)

```html
<!-- Inter Font -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">

<!-- Shoelace 2.20.1 FREEZE -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/light.css"/>
<script type="module" src="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/shoelace-autoloader.js"></script>

<!-- Tailwind CSS CDN -->
<script src="https://cdn.tailwindcss.com"></script>

<!-- Lucide Icons -->
<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>

<!-- Hyperlist Virtual Scroll -->
<script src="https://cdn.jsdelivr.net/npm/hyperlist@latest/lib/index.js"></script>
```
