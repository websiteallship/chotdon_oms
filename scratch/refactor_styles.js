const fs = require('fs');

let html = fs.readFileSync('gas/WebApp.html', 'utf8');

let counter = 1;
const styleMap = {};

const UTILS = {
  'display: none': 'hidden',
  'display:none': 'hidden',
  'display: flex': 'flex',
  'display:flex': 'flex',
  'flex: 1': 'flex-1',
  'flex:1': 'flex-1',
  'color: red': 'text-danger',
  'color:red': 'text-danger',
  'color: var(--s-fail)': 'text-danger',
  'color:var(--s-fail)': 'text-danger',
  'color: var(--danger)': 'text-danger',
  'color:var(--danger)': 'text-danger',
  'color: var(--text-sec)': 'tc-sec',
  'color:var(--text-sec)': 'tc-sec',
  'color: var(--text-dis)': 'tc-dis',
  'color:var(--text-dis)': 'tc-dis',
  'color: var(--text-pri)': 'tc-pri',
  'color:var(--text-pri)': 'tc-pri',
  'color: var(--accent)': 'tc-accent',
  'color:var(--accent)': 'tc-accent',
  
  'width: 16px; height: 16px': 'icon-16',
  'width:16px;height:16px': 'icon-16',
  'width: 14px; height: 14px': 'icon-14',
  'width:14px;height:14px': 'icon-14',
  'width: 13px; height: 13px': 'icon-13',
  'width:13px;height:13px': 'icon-13',
  'width: 20px; height: 20px': 'icon-20',
  'width:20px;height:20px': 'icon-20',
  'width: 11px; height: 11px': 'icon-11',
  'width:11px;height:11px': 'icon-11',
  
  'font-size: 11px': 'fs-11',
  'font-size:11px': 'fs-11',
  'font-size: 12px': 'fs-12',
  'font-size:12px': 'fs-12',
  'font-size: 13px': 'fs-13',
  'font-size:13px': 'fs-13',
  'font-size: 14px': 'fs-14',
  'font-size:14px': 'fs-14',
  
  'font-size: 12px; color: var(--text-sec)': 'fs-12 tc-sec',
  'font-size:12px;color:var(--text-sec)': 'fs-12 tc-sec',
  'font-size: 11px; color: var(--text-sec)': 'fs-11 tc-sec',
  'font-size:11px;color:var(--text-sec)': 'fs-11 tc-sec',
  'font-size: 11px; color: var(--text-dis)': 'fs-11 tc-dis',
  'font-size:11px;color:var(--text-dis)': 'fs-11 tc-dis',
  'font-weight: 500': 'fw-500',
  'font-weight:500': 'fw-500',
  'font-weight: 600': 'fw-600',
  'font-weight:600': 'fw-600',
  'font-weight: 700': 'fw-700',
  'font-weight:700': 'fw-700',
  'white-space: nowrap; flex-shrink: 0': 'whitespace-nowrap shrink-0',
  'white-space:nowrap;flex-shrink:0': 'whitespace-nowrap shrink-0',
};

// 1. Replace style="X" with __STYLE2CLASS__Y__
function processStyleStr(match, p1) {
  let s = p1.trim();
  if (s.endsWith(';')) s = s.slice(0, -1);
  if (!s || s.includes('${')) return match; // SKIP DYNAMIC STYLES !
  
  let className = UTILS[s];
  if (!className) {
    if (!styleMap[s]) {
      className = `g-style-${counter++}`;
      styleMap[s] = className;
    } else {
      className = styleMap[s];
    }
  }
  return `__STYLE2CLASS__${className}__`;
}

html = html.replace(/style="([^"]+)"/g, processStyleStr);
html = html.replace(/style='([^']+)'/g, processStyleStr);

// 2. Resolve __STYLE2CLASS__ into class=
html = html.replace(/<[a-zA-Z0-9\-]+([^>]*)>/g, (match, attrs) => {
  if (!attrs.includes('__STYLE2CLASS__')) return match;
  
  const injectedClasses = [];
  let newAttrs = attrs.replace(/__STYLE2CLASS__([a-zA-Z0-9\-\s_]+)__/g, (m, cls) => {
    injectedClasses.push(...cls.split(' '));
    return '';
  });
  
  if (injectedClasses.length === 0) return match;
  
  if (newAttrs.includes('class=')) {    
    newAttrs = newAttrs.replace(/class=(["'])([^"']*)(["'])/, (m, q1, cls, q2) => {
      const all = [...new Set([...cls.split(/\s+/), ...injectedClasses])].filter(Boolean).join(' ');
      return `class=${q1}${all}${q2}`;
    });
  } else {
    newAttrs += ` class="${[...new Set(injectedClasses)].filter(Boolean).join(' ')}"`;
  }
  return match.replace(attrs, newAttrs);
});

// 3. Extract CSS
let extraCss = `
    /* ===== AUTO EXTRACTED UTILS ===== */
    .tc-sec { color: var(--text-sec); }
    .tc-dis { color: var(--text-dis); }
    .tc-pri { color: var(--text-pri); }
    .tc-accent { color: var(--accent); }
    .text-danger { color: #EF4444; }
    .fs-11 { font-size: 11px; }
    .fs-12 { font-size: 12px; }
    .fs-13 { font-size: 13px; }
    .fs-14 { font-size: 14px; }
    .fw-500 { font-weight: 500; }
    .fw-600 { font-weight: 600; }
    .fw-700 { font-weight: 700; }
    .icon-11 { width: 11px; height: 11px; }
    .icon-13 { width: 13px; height: 13px; }
    .icon-14 { width: 14px; height: 14px; }
    .icon-16 { width: 16px; height: 16px; }
    .icon-20 { width: 20px; height: 20px; }
    .shrink-0 { flex-shrink: 0; }
    .whitespace-nowrap { white-space: nowrap; }
`;

for (const [style, cls] of Object.entries(styleMap)) {
  extraCss += `    .${cls} { ${style}; }\n`;
}

extraCss += '\n  </style>';

html = html.replace('</style>', extraCss);

fs.writeFileSync('gas/WebApp.html', html, 'utf8');

console.log('Refactored ' + (Object.keys(styleMap).length + Object.keys(UTILS).length) + ' types of inline styles.');
