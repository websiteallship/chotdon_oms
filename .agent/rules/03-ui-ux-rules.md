---
name: 03-ui-ux-rules
description: "UI/UX rules cho WebApp.html của Mini-OMS: light mode, CRM aesthetic, design tokens, component specs, mobile-first responsive, anti-patterns."
type: rule
scope: frontend
---

# UI/UX Rules — Mini-OMS Web App

> **Triết lý:** "Công cụ làm việc, không phải showroom." Sale xử lý 100+ đơn/ngày — UI phải đưa thông tin vào tầm mắt ngay lập tức, tối thiểu click, không gây phân tâm.

## Design Tokens — BẮT BUỘC

```css
/* NEUTRAL */
--bg: #FFFFFF; --surface: #F9FAFB; --border: #E5E7EB;
--text-pri: #111827; --text-sec: #6B7280; --text-dis: #9CA3AF;

/* ACCENT */
--accent: #2563EB; --accent-lt: #EFF6FF; --accent-dim: #1D4ED8;

/* STATUS */
--s-new: #3B82F6;  --s-new-bg: #EFF6FF;   /* Mới */
--s-call1: #F59E0B; --s-call1-bg: #FFFBEB; /* Gọi L1 */
--s-call2: #F97316; --s-call2-bg: #FFF7ED; /* Gọi L2 */
--s-call3: #EF4444; --s-call3-bg: #FEF2F2; /* Gọi L3 */
--s-done: #10B981;  --s-done-bg: #ECFDF5;  /* Đã chốt */
--s-fail: #6B7280;  --s-fail-bg: #F3F4F6;  /* Thất bại */

/* SEMANTIC */
--danger: #EF4444; --warning: #F59E0B; --warning-bg: #FFFBEB; --success: #10B981;

/* LAYOUT */
--radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px; --radius-xl: 12px;
--sidebar-w: 220px; --topbar-h: 52px; --bottom-nav-h: 60px; --content-max-w: 1280px;
--space-xs: 4px; --space-sm: 8px; --space-md: 16px; --space-lg: 24px;
```

### Typography

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
body { font-family: 'Inter', system-ui, sans-serif; font-size: 14px; }
/* 11px=metadata/badge | 13px=table/label | 14px=body | 16px=heading | 20px=title */
```

## Layout Structure

```html
<div id="app">
  <header id="topbar"><!-- Brand switcher + nav tabs + user info, h=52px --></header>
  <div id="body">
    <nav id="sidebar" style="width:220px"><!-- Dashboard|Import|Chốt Đơn|Quản Lý|Cài Đặt --></nav>
    <main id="content">
      <!-- Page header 48px | Filter bar 44px sticky | Scrollable content -->
    </main>
  </div>
  <!-- Slide-over: desktop=480px right panel, mobile=90vh bottom sheet -->
  <aside id="slide-over" class="hidden"></aside>
  <!-- Mobile only: bottom navigation -->
  <nav id="bottom-nav"></nav>
</div>
```

## Component Specs

### Status Badge

```css
.status-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: var(--radius-sm);
  font-size: 11px; font-weight: 500;
}
.status-badge::before { content: '●'; font-size: 8px; }
[data-status="NEW"]       { background: var(--s-new-bg);   color: var(--s-new); }
[data-status="CALL_1"]    { background: var(--s-call1-bg); color: var(--s-call1); }
[data-status="CALL_2"]    { background: var(--s-call2-bg); color: var(--s-call2); }
[data-status="CALL_3"]    { background: var(--s-call3-bg); color: var(--s-call3); }
[data-status="CONFIRMED"] { background: var(--s-done-bg);  color: var(--s-done); }
[data-status="CONFIRMED"]::before { content: '✓'; }
[data-status="FAILED"]    { background: var(--s-fail-bg);  color: var(--s-fail); }
[data-status="FAILED"]::before { content: '×'; }
```

Usage: `<span class="status-badge" data-status="NEW">Mới</span>`

### Buttons

```css
.btn-primary   { background: #2563EB; color: white; border: none; padding: 8px 16px; border-radius: var(--radius-md); font-size: 14px; font-weight: 500; cursor: pointer; }
.btn-primary:hover { background: #1D4ED8; }
.btn-primary:disabled { background: #93C5FD; cursor: not-allowed; }
.btn-secondary { background: white; color: var(--text-pri); border: 1px solid var(--border); padding: 8px 16px; border-radius: var(--radius-md); font-size: 14px; }
.btn-secondary:hover { background: var(--surface); }
.btn-danger    { background: #EF4444; color: white; border: none; padding: 8px 16px; border-radius: var(--radius-md); }
.btn-danger:hover { background: #DC2626; }
```

### Table (Leads / Orders)

```css
/* Row height target 52px (2 lines). Dùng data-label="ColName" trên mỗi <td> cho mobile. */
.oms-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.oms-table thead th {
  background: var(--surface); color: var(--text-sec);
  font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.04em;
  padding: 10px 12px; border-bottom: 1px solid var(--border); text-align: left;
}
.oms-table tbody tr { border-bottom: 1px solid var(--border); cursor: pointer; }
.oms-table tbody tr:hover { background: var(--surface); }
.oms-table td { padding: 10px 12px; vertical-align: top; }
```

### Input / Form

```css
.oms-input {
  border: 1px solid #D1D5DB; border-radius: var(--radius-md);
  height: 36px; padding: 0 12px; font-size: 14px; color: var(--text-pri);
  width: 100%; outline: none; transition: border-color 0.15s;
}
.oms-input:focus { border-color: #2563EB; box-shadow: 0 0 0 3px #BFDBFE; }
.oms-input.error { border-color: #EF4444; box-shadow: 0 0 0 3px #FECACA; }
```

### Slide-over / Bottom Sheet

```css
/* Desktop */
#slide-over {
  width: 480px; height: 100vh; position: fixed; right: 0; top: var(--topbar-h);
  background: white; box-shadow: 0 0 0 1px rgba(0,0,0,.05), 0 20px 40px rgba(0,0,0,.1);
  overflow-y: auto; transform: translateX(100%); transition: transform 0.2s ease;
}
/* Mobile override — xem section Responsive */
```

### KPI Cards

```css
.kpi-card { border: 1px solid var(--border); border-radius: var(--radius-md); padding: 16px 20px; }
.kpi-value { font-size: 20px; font-weight: 600; color: var(--text-pri); }
.kpi-label { font-size: 13px; color: var(--text-sec); margin-top: 4px; }
/* Không shadow, không gradient */
```

### Warning / Error States

```css
.warn-inline { font-size: 11px; color: #D97706; }   /* ⚠️ inline, không dùng toast */
.field-error { font-size: 11px; color: #EF4444; margin-top: 4px; }
```

## Shoelace Components

- `<sl-select>` cho Brand/Profile/Status dropdowns
- `<sl-dialog>` cho confirm actions (label + footer slot với btn-secondary + btn-primary)
- `<sl-badge variant="success|warning|danger">` cho status pills

CDN: `https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/`

## CDN Stack

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/light.css"/>
<script type="module" src="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/shoelace-autoloader.js"></script>
<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://cdn.jsdelivr.net/npm/hyperlist@latest/lib/index.js"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
```

## Anti-patterns — TUYỆT ĐỐI KHÔNG

| ❌ Không làm | ✅ Thay bằng |
|-------------|------------|
| Dark mode toggle | Chỉ light mode |
| Gradient background | `#FFFFFF` hoặc `#F9FAFB` |
| Box-shadow nặng | `0 0 0 1px rgba(0,0,0,.05)` max |
| Animation > 200ms | `transition: 150ms` hoặc `200ms` max |
| Toast notification chồng | Inline feedback trong form/row |
| Modal cho action đơn giản | Dropdown inline hoặc slide-over |
| Empty state có illustration | Plain text: "Chưa có dữ liệu" |
| Màu sắc tùy ý | Chỉ dùng design tokens |
| `font-weight: 700` | Max `font-weight: 600` |
| Nhiều primary buttons 1 screen | 1 primary action per screen |

## Responsive — BẮT BUỘC Mobile-First

> App PHẢI hoạt động hoàn hảo trên mobile (360px+). Sale dùng điện thoại xử lý đơn ngoài giờ. UX phải như native mobile app.

### Breakpoints

```
xs 0–479px   → 1 cột, bottom nav, full-screen panels
sm 480–767px → 1–2 cột
md 768–1023px → sidebar collapse
lg 1024px+   → full desktop layout
```

### Mobile CSS — BẮT BUỘC implement

```css
@media (max-width: 767px) {
  /* 1. Sidebar → Bottom Nav */
  #sidebar { display: none; }
  #bottom-nav {
    display: flex; position: fixed; bottom: 0; left: 0; right: 0;
    height: var(--bottom-nav-h); background: white;
    border-top: 1px solid var(--border); z-index: 100;
    padding-bottom: env(safe-area-inset-bottom, 0px);
    align-items: stretch; justify-content: space-around;
  }
  #content { padding-bottom: calc(var(--bottom-nav-h) + 8px); }

  /* 2. Slide-over → Bottom Sheet */
  #slide-over {
    width: 100% !important; height: 90vh;
    top: auto !important; bottom: 0; right: 0; left: 0;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    transform: translateY(100%); transition: transform 0.25s ease;
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  #slide-over.open { transform: translateY(0); }

  /* 3. Table → Card list */
  .oms-table, .oms-table thead, .oms-table tbody,
  .oms-table th, .oms-table td, .oms-table tr { display: block; }
  .oms-table thead { display: none; }
  .oms-table tbody tr {
    margin-bottom: 8px; border: 1px solid var(--border);
    border-radius: var(--radius-md); padding: 12px;
  }
  .oms-table td::before {
    content: attr(data-label); font-size: 11px; font-weight: 500;
    color: var(--text-sec); display: block; margin-bottom: 2px;
  }

  /* 4. Touch targets min 44px */
  .btn-primary, .btn-secondary, .btn-danger { min-height: 44px; padding: 10px 20px; font-size: 15px; }
  .oms-input { height: 44px; font-size: 16px; } /* 16px ngăn iOS auto-zoom */

  /* 5. KPI cards → horizontal scroll */
  .kpi-grid { display: flex; overflow-x: auto; gap: 10px; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
  .kpi-card { min-width: 140px; flex-shrink: 0; }
}

@media (min-width: 768px) {
  #bottom-nav { display: none; }
  #sidebar { display: flex; }
}
```

### Bottom Nav CSS

```css
.bnav-item {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 3px; flex: 1; color: var(--text-sec);
  font-size: 10px; font-weight: 500; text-decoration: none;
  padding: 6px 4px; transition: color 0.15s;
}
.bnav-item.active { color: var(--accent); }
.bnav-item:active { background: var(--accent-lt); border-radius: var(--radius-md); }
```

### Mobile UX Checklist

| Rule | Spec |
|------|------|
| Touch targets | Min 44×44px mọi button/link/icon |
| Input font | Min 16px (tránh iOS auto-zoom) |
| Swipe close | Bottom sheet: touchend delta Y > 80px → close |
| Sticky header | Filter bar `position: sticky; top: 0; z-index: 10` |
| Skeleton | Dùng skeleton placeholder thay vì spinner khi load |
| Safe area | `env(safe-area-inset-bottom)` cho bottom-nav & slide-over |
| Landscape | Sidebar collapse, content full-width |

### Swipe-to-Close (BẮT BUỘC cho bottom sheet)

```javascript
function initSwipeToClose(panel) {
  let startY = 0;
  panel.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
  panel.addEventListener('touchend', e => {
    if (e.changedTouches[0].clientY - startY > 80) closeSlideOver();
  }, { passive: true });
}
```
