---
name: 08-frontend-js-rules
description: "JavaScript rules cho WebApp.html: google.script.run patterns, state management, DOM manipulation, event handling, loading states, error display. Dành riêng cho GAS HtmlService frontend."
type: rule
scope: frontend-js
---

# Frontend JavaScript Rules — WebApp.html

## 1. google.script.run — Pattern chuẩn

```javascript
// === Wrapper helper — dùng thống nhất toàn bộ app ===
function callGAS(fnName, params, { onSuccess, onError, onFinally } = {}) {
  let runner = google.script.run
    .withSuccessHandler(result => {
      if (result && result.error) {
        onError && onError(result.error);
      } else {
        onSuccess && onSuccess(result);
      }
      onFinally && onFinally();
    })
    .withFailureHandler(err => {
      onError && onError(err.message || 'Lỗi không xác định');
      onFinally && onFinally();
    });
  
  runner[fnName](params);
}

// === Cách dùng ===
callGAS('getLeadsPage', { brandCode: activeBrand, page: 1, pageSize: 100 }, {
  onSuccess: result => renderLeads(result.data, result.headers),
  onError:   err    => showError(err),
  onFinally: ()     => hideLoading()
});

// ❌ KHÔNG dùng callback trực tiếp không có error handling
google.script.run.getLeadsPage({ brandCode: 'ALL' }); // BAD - no error handler
```

## 2. App State — Single Source of Truth

```javascript
// Centralized state object
const AppState = {
  activeBrand:   'ALL',
  activeView:    'dashboard',   // dashboard | import | leads | orders | settings
  activeStatus:  null,          // filter status
  selectedLead:  null,          // lead hiện đang mở slide-over
  leads:         [],
  leadsHeaders:  [],
  totalLeads:    0,
  currentPage:   1,
  
  // Setters emit change event
  set(key, value) {
    this[key] = value;
    document.dispatchEvent(new CustomEvent('stateChange', { detail: { key, value } }));
  }
};

// Listeners
document.addEventListener('stateChange', e => {
  const { key, value } = e.detail;
  if (key === 'activeBrand')  onBrandChange(value);
  if (key === 'activeView')   onViewChange(value);
  if (key === 'selectedLead') onLeadSelect(value);
});
```

## 3. DOM Manipulation — Rules

```javascript
// ✅ DÙNG textContent cho text content (an toàn XSS)
cell.textContent = lead['Người mua'];

// ✅ DÙNG escHtml nếu PHẢI dùng innerHTML
function escHtml(s) {
  return (s || '').toString()
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
cell.innerHTML = `<strong>${escHtml(lead['Người mua'])}</strong>`;

// ❌ KHÔNG inject raw data vào innerHTML
cell.innerHTML = lead['Người mua']; // XSS risk

// ✅ DÙNG querySelector với ID hoặc class (không magic selectors)
const table = document.getElementById('leads-table');
const badges = document.querySelectorAll('.status-badge');

// ✅ CACHE DOM references
const DOM = {
  leadsTable:   document.getElementById('leads-table'),
  slideOver:    document.getElementById('slide-over'),
  brandSelect:  document.getElementById('brand-select'),
  searchInput:  document.getElementById('search-input'),
};
```

## 4. Loading States

```javascript
// Skeleton loader cho table
function showSkeleton(containerId, rows = 5) {
  const container = document.getElementById(containerId);
  container.innerHTML = Array(rows).fill(`
    <tr class="skeleton-row">
      <td><div class="skeleton-cell" style="width:20px;height:16px"></div></td>
      <td><div class="skeleton-cell" style="width:140px;height:16px"></div></td>
      <td><div class="skeleton-cell" style="width:100px;height:16px"></div></td>
      <td><div class="skeleton-cell" style="width:120px;height:16px"></div></td>
      <td><div class="skeleton-cell" style="width:70px;height:16px"></div></td>
      <td><div class="skeleton-cell" style="width:80px;height:16px"></div></td>
    </tr>
  `).join('');
}

// Spinner cho button
function setButtonLoading(btn, loading) {
  if (loading) {
    btn.dataset.originalText = btn.textContent;
    btn.textContent = '...';
    btn.disabled = true;
  } else {
    btn.textContent = btn.dataset.originalText || btn.textContent;
    btn.disabled = false;
  }
}
```

## 5. Error Display — Inline, không Toast

```javascript
// Inline error trong form
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  field.classList.add('error');
  
  let errEl = document.getElementById(fieldId + '-error');
  if (!errEl) {
    errEl = document.createElement('div');
    errEl.id = fieldId + '-error';
    errEl.className = 'field-error';
    field.parentNode.insertBefore(errEl, field.nextSibling);
  }
  errEl.textContent = message;
}

function clearFieldError(fieldId) {
  const field = document.getElementById(fieldId);
  field.classList.remove('error');
  const errEl = document.getElementById(fieldId + '-error');
  if (errEl) errEl.textContent = '';
}

// Banner lỗi cấp page
function showPageError(message) {
  const banner = document.getElementById('page-error-banner');
  banner.textContent = message;
  banner.classList.remove('hidden');
  setTimeout(() => banner.classList.add('hidden'), 5000);
}

// ❌ KHÔNG dùng alert()
// alert('Lỗi!'); // BAD — block UI
```

## 6. Navigation & Views

```javascript
// SPA navigation — không reload page
const VIEWS = {
  dashboard: document.getElementById('view-dashboard'),
  import:    document.getElementById('view-import'),
  leads:     document.getElementById('view-leads'),
  orders:    document.getElementById('view-orders'),
  settings:  document.getElementById('view-settings'),
};

function navigateTo(viewName) {
  // Ẩn tất cả
  Object.values(VIEWS).forEach(el => el.classList.add('hidden'));
  
  // Hiện view target
  VIEWS[viewName]?.classList.remove('hidden');
  
  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === viewName);
  });
  
  AppState.set('activeView', viewName);
  
  // Lazy load data khi vào view
  if (viewName === 'leads' && AppState.leads.length === 0) {
    loadLeads();
  }
}
```

## 7. Slide-over Panel

```javascript
function openSlideOver(lead) {
  AppState.set('selectedLead', lead);
  populateSlideOver(lead);
  
  const panel = document.getElementById('slide-over');
  panel.style.transform = 'translateX(0)';
  panel.classList.remove('hidden');
}

function closeSlideOver() {
  const panel = document.getElementById('slide-over');
  panel.style.transform = 'translateX(100%)';
  setTimeout(() => panel.classList.add('hidden'), 200); // after transition
  AppState.set('selectedLead', null);
}

// Đóng khi click outside
document.getElementById('slide-over-overlay')
  ?.addEventListener('click', closeSlideOver);
```

## 8. Form Validation Pattern

```javascript
// Validate trên frontend trước khi gọi GAS
function validateConfirmForm() {
  const errors = {};
  const lead = AppState.selectedLead;
  
  if (!document.getElementById('color-select').value) {
    errors['color-select'] = '⚠️ Bắt buộc chọn màu sắc';
  }
  
  const phone = document.getElementById('phone-input').value.trim();
  if (!/^0\d{9}$/.test(phone)) {
    errors['phone-input'] = 'Số điện thoại không đúng định dạng';
  }
  
  // Show errors
  Object.entries(errors).forEach(([id, msg]) => showFieldError(id, msg));
  
  return Object.keys(errors).length === 0;
}

// Submit flow
document.getElementById('btn-confirm').addEventListener('click', () => {
  if (!validateConfirmForm()) return; // stop if invalid
  
  const btn = document.getElementById('btn-confirm');
  setButtonLoading(btn, true);
  
  callGAS('confirmOrder', buildConfirmPayload(), {
    onSuccess: result => {
      closeSlideOver();
      reloadLeadsTable();
    },
    onError: err => showPageError(err),
    onFinally: () => setButtonLoading(btn, false)
  });
});
```

## 9. Table Rendering

```javascript
// Build single row HTML — tách function để dễ test
function buildLeadRowHtml(row, headers) {
  const name    = escHtml(row[headers.indexOf('Người mua')] || '');
  const phone   = escHtml(row[headers.indexOf('Điện thoại')] || '');
  const sku     = row[headers.indexOf('_sku')] || '';
  const qty     = row[headers.indexOf('_qty')] || '';
  const cod     = row[headers.indexOf('_cod')];
  const status  = row[headers.indexOf('_Status')] || 'NEW';
  const leadId  = row[headers.indexOf('_ID')] || '';
  const colorOk = row[headers.indexOf('_colorCode')];
  
  const codFmt = cod ? Number(cod).toLocaleString('vi-VN') + '₫' : '–';
  
  return `
    <tr data-lead-id="${escHtml(leadId)}" onclick="selectLead('${escHtml(leadId)}')">
      <td><input type="checkbox" class="lead-check" data-id="${escHtml(leadId)}"></td>
      <td>
        <div class="font-medium">${name}</div>
        <div class="text-sec text-xs">${phone}</div>
      </td>
      <td>
        <div>${escHtml(qty)}× ${escHtml(sku)}</div>
        ${!colorOk ? '<div class="warn-inline">⚠️ Thiếu màu</div>' : ''}
      </td>
      <td class="text-sec text-xs">${'...'}</td>
      <td class="font-medium">${codFmt}</td>
      <td><span class="status-badge" data-status="${escHtml(status)}">${STATUS_LABELS[status] || status}</span></td>
      <td>
        <button class="btn-secondary text-xs" onclick="event.stopPropagation(); openSlideOver('${escHtml(leadId)}')">Xem</button>
      </td>
    </tr>
  `;
}

const STATUS_LABELS = {
  'NEW':'Mới', 'CALL_1':'Gọi lần 1', 'CALL_2':'Gọi lần 2',
  'CALL_3':'Gọi lần 3', 'CONFIRMED':'Đã chốt', 'FAILED':'Thất bại'
};
```

## 10. Event Delegation — Performance

```javascript
// ✅ DÙNG event delegation cho table rows (không attach 1 listener/row)
document.getElementById('leads-tbody').addEventListener('click', e => {
  const tr = e.target.closest('tr[data-lead-id]');
  if (!tr) return;
  
  const leadId = tr.dataset.leadId;
  
  // Nếu click checkbox → toggle
  if (e.target.matches('.lead-check')) {
    toggleLeadSelection(leadId, e.target.checked);
    return;
  }
  
  // Nếu click nút → xem chi tiết
  if (e.target.matches('.btn-view')) {
    openSlideOver(leadId);
    return;
  }
  
  // Click row → xem chi tiết
  openSlideOver(leadId);
});

// ❌ KHÔNG attach listener cho mỗi row
rows.forEach(row => {
  row.addEventListener('click', handler); // BAD với 1000 rows
});
```

## 11. CSV Upload Handler

```javascript
document.getElementById('csv-file-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  
  // Validate phía client
  const validationError = validateCsvFile(file);
  if (validationError) {
    showFieldError('csv-file-input', validationError);
    return;
  }
  
  // Read as text
  const text = await file.text();
  
  // Preview 5 rows
  renderCsvPreview(text, 5);
  
  // Trigger schema diff (async)
  const brandCode = document.getElementById('import-brand').value;
  const profileName = document.getElementById('import-profile').value;
  
  callGAS('detectSchemaDiff', { brandCode, profileName, csvText: text }, {
    onSuccess: result => renderSchemaDiffResult(result),
    onError:   err    => showFieldError('csv-file-input', 'Schema check lỗi: ' + err)
  });
});
```
