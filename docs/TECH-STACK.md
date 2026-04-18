# TECH STACK — Mini-OMS

> Chi tiết kỹ thuật toàn bộ công nghệ sử dụng trong dự án: version, lý do chọn, CDN links, giới hạn, và migration path.

---

## Tổng quan Stack

```
┌─────────────────────────────────────────────────────────┐
│  BACKEND                  FRONTEND                      │
│                                                          │
│  Google Apps Script  ←→  HTML5 + Vanilla JS             │
│  (Runtime V8)            (Tailwind CDN)                  │
│                          (Shoelace 2.20.1)               │
│  Google Sheets           (Lucide Icons)                  │
│  (6 sheets DB)           (Hyperlist)                     │
│                          (Inter Font)                    │
│  CacheService                                            │
│  PropertiesService                                       │
└─────────────────────────────────────────────────────────┘
```

---

## Backend

### Google Apps Script (GAS)

| Thuộc tính | Giá trị |
|-----------|---------|
| **Runtime** | V8 (ECMAScript 2019+) |
| **Timezone** | Asia/Ho_Chi_Minh (UTC+7) |
| **Deploy type** | Web App (standalone) |
| **Execute as** | Me (owner) |
| **Access** | Anyone with Google account |
| **Max runtime** | 6 phút/execution |

**Tại sao GAS:**
- Zero infrastructure cost (miễn phí với Google Workspace)
- Native integration với Google Sheets, không cần driver
- HtmlService serve frontend trực tiếp, không cần hosting
- `google.script.run` — RPC đơn giản từ frontend sang backend

**Giới hạn cần biết:**

| Resource | Limit | Cách xử lý |
|----------|-------|-----------|
| Execution time | 6 phút | Paginate, batch ≤ 500 rows |
| Spreadsheet cell read/day | 10M | Batch `getValues()` |
| CacheService per value | 100KB | Chunk split 90KB |
| CacheService TTL max | 6 giờ | Rebuild on cache miss |
| URL Fetch/ngày | 20,000 | Không dùng trong loop |
| Concurrent users | ~30 | Đủ cho 3-5 sale |

**Services sử dụng:**

| Service | Dùng cho |
|---------|---------|
| `SpreadsheetApp` | Đọc/ghi 6 sheets (database) |
| `CacheService` | Cache Master_Location 10.7K rows |
| `PropertiesService` | Lưu config (Spreadsheet ID, user roles) |
| `HtmlService` | Serve WebApp.html ra browser |
| `Session` | Lấy email user hiện tại |
| `Utilities` | Format date, encode/decode |
| `Logger / console` | Debug logs |

---

### Google Sheets

| Thuộc tính | Giá trị |
|-----------|---------|
| **Vai trò** | Database chính (thay thế SQL DB) |
| **Sheets count** | 6 sheets cố định |
| **Max rows** | 10M cells/sheet |
| **Data format** | 2D array (rows × cols) |

**6 Sheets:**

| Sheet | Mục đích | Rows |
|-------|----------|------|
| `Config_Brand` | Brand config | < 20 |
| `Config_Mapping` | Column mapping | < 200 |
| `Master_Product` | Product catalog | < 500 |
| `Master_Location` | VN địa danh | 10,776 (fixed) |
| `Data_Leads` | Raw leads | 0 – 10K+ |
| `Data_Orders` | Export-ready | 0 – 10K+ |

**Pattern: Luôn batch, không loop:**
```javascript
// ✅ 1 call
const data = sheet.getDataRange().getValues();

// ❌ N calls — quota killer
for (let i = 0; i < n; i++) sheet.getRange(i, j).getValue();
```

---

## Frontend

### HTML5 + Vanilla JavaScript

| Thuộc tính | Giá trị |
|-----------|---------|
| **HTML version** | HTML5 semantic |
| **JS target** | ES2020 (Chrome 90+) |
| **Module system** | Không (scripts trong HTML) |
| **Framework** | Không (Vanilla) |
| **Min browser** | Chrome 90, Edge 90 |
| **Mobile** | Không hỗ trợ (desktop only) |

**Tại sao Vanilla JS:**
- GAS HtmlService không hỗ trợ bundler (webpack/vite)
- Không cần build step → deploy = paste code vào Google project
- Shoelace + Event Delegation đủ mạnh cho use case này

---

### Shoelace — UI Components

| Thuộc tính | Giá trị |
|-----------|---------|
| **Version** | **2.20.1** (freeze — không upgrade) |
| **CDN** | jsDelivr |
| **Type** | Web Components (Custom Elements) |
| **Theme** | Light (chỉ light, không dark) |

**CDN Links:**
```html
<link rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/light.css"/>
<script type="module"
  src="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/shoelace-autoloader.js">
</script>
```

**Components dùng trong project:**

| Component | Dùng cho |
|-----------|---------|
| `<sl-select>` | Brand picker, Profile picker, Status filter |
| `<sl-option>` | Options trong sl-select |
| `<sl-dialog>` | Confirm action dialogs |
| `<sl-badge>` | Status badge (đã custom CSS riêng) |
| `<sl-input>` | Form inputs trong Settings |
| `<sl-button>` | Buttons (bổ sung với custom CSS) |
| `<sl-tab-group>` | Tab navigation nếu dùng |
| `<sl-spinner>` | Loading states |
| `<sl-alert>` | Notifications / warnings |
| `<sl-tooltip>` | Hover hints |

**Tại sao Shoelace 2.20.1 (freeze version):**
- Stable API, không breaking changes
- Đủ components cho MVP
- **Shoelace đã sunset** → successor là Web Awesome, nhưng Web Awesome vẫn đang beta
- **Migration path:** Sau khi MVP stable → migrate sang [Web Awesome](https://www.webawesome.com/)

> [!WARNING]
> **KHÔNG upgrade Shoelace lên bất kỳ version nào > 2.20.1** cho đến khi có kế hoạch migrate sang Web Awesome. Breaking changes cao.

---

### Tailwind CSS — Styling

| Thuộc tính | Giá trị |
|-----------|---------|
| **Version** | CDN Play (latest) |
| **CDN** | cdn.tailwindcss.com |
| **Mode** | CDN (không build) |
| **Customization** | Inline `tailwind.config` trong HTML |

**CDN Link:**
```html
<script src="https://cdn.tailwindcss.com"></script>
```

**Cấu hình trong HTML:**
```html
<script>
tailwind.config = {
  theme: {
    extend: {
      colors: {
        accent:    '#2563EB',
        'accent-lt': '#EFF6FF',
      }
    }
  }
}
</script>
```

**Tại sao Tailwind CDN:**
- Zero build step — phù hợp với GAS HtmlService
- Utility-first → nhanh prototype
- **Giới hạn CDN:** Không purge unused CSS → bundle lớn hơn
- **Khi nào switch:** Nếu cần optimize production → build offline → inline vào HtmlService

**Kết hợp với Design Tokens:**
- Tailwind utility: layout, spacing, flex/grid
- CSS variables (`--bg`, `--border`, `--status-new`...): colors, status badges
- Shoelace CSS: form components

---

### Lucide Icons

| Thuộc tính | Giá trị |
|-----------|---------|
| **Version** | latest |
| **CDN** | unpkg |
| **Format** | UMD bundle |

**CDN Link:**
```html
<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
```

**Cách dùng:**
```html
<!-- Đặt attribute data-lucide, sau đó call createIcons() -->
<i data-lucide="download" class="w-4 h-4"></i>
<i data-lucide="search"></i>
<i data-lucide="chevron-down"></i>

<script>
// Sau khi DOM render xong
lucide.createIcons();

// Sau khi dynamic render (thêm icon mới vào DOM)
lucide.createIcons();
</script>
```

**Icons thường dùng:**

| Icon | Dùng cho |
|------|---------|
| `download` | Export CSV |
| `upload` | Import CSV |
| `search` | Search input |
| `filter` | Filter panel |
| `phone` | Gọi điện |
| `check-circle` | Đã chốt |
| `x-circle` | Thất bại |
| `clock` | Đang xử lý |
| `chevron-right` | Slide-over arrow |
| `settings` | Settings nav |
| `refresh-cw` | Reload data |
| `alert-triangle` | Warning |
| `package` | Orders |
| `users` | Leads |

---

### Hyperlist — Virtual Scroll

| Thuộc tính | Giá trị |
|-----------|---------|
| **Version** | latest |
| **CDN** | jsDelivr |
| **Dùng khi** | > 200 rows trong table |
| **Row height** | 52px (fixed) |

**CDN Link:**
```html
<script src="https://cdn.jsdelivr.net/npm/hyperlist@latest/lib/index.js"></script>
```

**Cách dùng:**
```javascript
// Khởi tạo virtual scroll
const hyperlist = Hyperlist.create(
  document.getElementById('leads-container'),
  {
    itemHeight: 52,       // px, fixed height
    total: rows.length,
    generate(index) {
      const tr = document.createElement('tr');
      tr.innerHTML = buildRowHtml(rows[index], headers);
      return tr;
    }
  }
);

// Cần update khi data thay đổi
hyperlist.refresh(container, { ...config, total: newRows.length });
```

**Tại sao cần virtual scroll:**
- 1000 rows × 6 cells × DOM operations = lag nghiêm trọng
- Hyperlist chỉ render ~25 rows trong viewport
- Re-render khi scroll: ~5ms

---

### Google Fonts — Inter

| Thuộc tính | Giá trị |
|-----------|---------|
| **Font** | Inter |
| **Weights** | 400 (regular), 500 (medium), 600 (semibold) |
| **Subset** | Vietnamese + Latin |

**CDN Link:**
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
```

**CSS:**
```css
body {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}
```

**Tại sao Inter:**
- Thiết kế cho UI (không phải body text)
- Legible ở size nhỏ (11px badge, 13px table)
- Vietnamese charset đầy đủ
- Tải nhanh với `display=swap`

---

## Full CDN Bundle (copy vào WebApp.html)

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mini-OMS</title>

  <!-- Inter Font -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">

  <!-- Shoelace 2.20.1 — Light theme only -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/light.css"/>
  <script type="module" src="https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/shoelace-autoloader.js"></script>

  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>

  <!-- Lucide Icons -->
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>

  <!-- Hyperlist (Virtual Scroll) -->
  <script src="https://cdn.jsdelivr.net/npm/hyperlist@latest/lib/index.js"></script>

  <style>
    body { font-family: 'Inter', system-ui, sans-serif; }
    /* Design tokens */
    :root {
      --bg:         #FFFFFF;
      --surface:    #F9FAFB;
      --border:     #E5E7EB;
      --text-pri:   #111827;
      --text-sec:   #6B7280;
      --text-dis:   #9CA3AF;
      --accent:     #2563EB;
      --accent-lt:  #EFF6FF;
      --accent-dim: #1D4ED8;
      --s-new:      #3B82F6;  --s-new-bg:   #EFF6FF;
      --s-call1:    #F59E0B;  --s-call1-bg: #FFFBEB;
      --s-call2:    #F97316;  --s-call2-bg: #FFF7ED;
      --s-call3:    #EF4444;  --s-call3-bg: #FEF2F2;
      --s-done:     #10B981;  --s-done-bg:  #ECFDF5;
      --s-fail:     #6B7280;  --s-fail-bg:  #F3F4F6;
      --radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px;
      --topbar-h: 52px; --sidebar-w: 220px;
    }
  </style>
</head>
<body>
  <!-- App content here -->
  <script>
    document.addEventListener('DOMContentLoaded', () => {
      lucide.createIcons();
    });
  </script>
</body>
</html>
```

---

## Compatibility & Browser Support

| Browser | Min Version | Notes |
|---------|-------------|-------|
| Chrome | 90+ | Primary target |
| Edge | 90+ | Secondary target |
| Firefox | 90+ | Untested, should work |
| Safari | Không hỗ trợ | GAS Web App quirks |
| Mobile | Không hỗ trợ | Desktop only |

---

## Migration Path

| Hiện tại | Tương lai | Điều kiện |
|---------|----------|-----------|
| Shoelace 2.20.1 | Web Awesome 2.x | Khi Web Awesome stable (post-beta) |
| Tailwind CDN | Tailwind build | Khi cần production optimization |
| Lucide latest | Pin version | Khi có breaking change |
| Hyperlist | Native CSS Virtual Scroll | Khi Chrome hỗ trợ `content-visibility: auto` đủ rộng |
| GAS HtmlService | Standalone Next.js/Vite | Khi cần > 6 phút runtime hoặc realtime features |

---

## Cost

| Service | Cost |
|---------|------|
| Google Apps Script | Miễn phí (Google Workspace) |
| Google Sheets | Miễn phí |
| CDN (jsDelivr, unpkg) | Miễn phí |
| Google Fonts | Miễn phí |
| **Tổng** | **$0/tháng** |
