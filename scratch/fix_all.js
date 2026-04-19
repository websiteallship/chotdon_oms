/**
 * Comprehensive fix script for WebApp.html:
 * 1. Refactor inline CSS → global classes (safe, skip dynamic styles)
 * 2. Convert Vietnamese no-diacritics → with diacritics (HTML text + JS strings)
 * 3. Fix specific issues from previous sessions (toast z-index, reload rate limit, etc.)
 * 
 * Run: node scratch/fix_all.js
 */

const fs = require('fs');
let html = fs.readFileSync('gas/WebApp.html', 'utf8');
let changes = 0;

// ============================================================
// PASS 1: Fix from previous sessions (already in git but need re-apply after stash)
// ============================================================

// 1a. Toast z-index fix
html = html.replace(
  '#toast-container { position: fixed; bottom: 20px; right: 20px; z-index: 99;',
  '#toast-container { position: fixed; bottom: 20px; right: 20px; z-index: 9999;'
);

// 1b. Add toast-warn class if not present
if (!html.includes('.toast-warn')) {
  html = html.replace(
    '.toast.error   { background: #EF4444; color: #fff; }',
    '.toast.error   { background: #EF4444; color: #fff; }\n    .toast-warn    { background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; }'
  );
}

// 1c. btn icon sizes: 14px → 16px
html = html.replace(
  '.btn-primary i, .btn-secondary i, .btn-danger i { width: 14px; height: 14px; flex-shrink: 0; }',
  '.btn-primary i, .btn-secondary i, .btn-danger i { width: 16px; height: 16px; flex-shrink: 0; }\n    .btn-sm i { width: 14px !important; height: 14px !important; }'
);

// 1d. line-height additions
html = html.replace(
  '.page-title { font-size: 20px; font-weight: 600; color: var(--text-pri); }',
  '.page-title { font-size: 20px; font-weight: 600; line-height: 1.4; color: var(--text-pri); }'
);
html = html.replace(
  '.page-sub { font-size: 13px; color: var(--text-sec); margin-top: 2px; }',
  '.page-sub { font-size: 13px; line-height: 1.5; font-weight: 400; color: var(--text-sec); margin-top: 2px; }'
);

// 1e. oms-input line-height
html = html.replace(
  'height: 36px; padding: 0 12px; font-size: 14px; color: var(--text-pri);',
  'height: 36px; padding: 0 12px; font-size: 14px; font-weight: 500; line-height: 1.5; color: var(--text-pri);'
);

// 1f. oms-label line-height
html = html.replace(
  '.oms-label { display: block; font-size: 12px; font-weight: 500; color: var(--text-sec); margin-bottom: 4px; }',
  '.oms-label { display: block; font-size: 13px; font-weight: 500; line-height: 1.5; color: var(--text-sec); margin-bottom: 4px; }'
);

// 1g. oms-table line-height
html = html.replace(
  '.oms-table { width: 100%; border-collapse: collapse; font-size: 13px; }',
  '.oms-table { width: 100%; border-collapse: collapse; font-size: 13px; line-height: 1.5; font-weight: 400; }'
);

// 1h. th font-weight
html = html.replace(
  'font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: .04em;',
  'font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em;'
);

// 1i. search icon size
html = html.replace(
  '.search-wrap i { width: 14px; height: 14px; color: var(--text-dis); flex-shrink: 0; margin-left: 10px; }',
  '.search-wrap i { width: 16px; height: 16px; color: var(--text-dis); flex-shrink: 0; margin-left: 10px; }'
);

// 1j. so-close-btn icon size
html = html.replace(
  '.so-close-btn i { width: 14px; height: 14px; }',
  '.so-close-btn i { width: 20px; height: 20px; }'
);

// 1k. copy btn icon sizes
html = html.replace(
  '.copy-phone-btn i { width: 11px; height: 11px; pointer-events: none; }',
  '.copy-phone-btn i { width: 13px; height: 13px; pointer-events: none; }'
);
html = html.replace(
  '.copy-inline-btn i { width: 12px; height: 12px; pointer-events: none; }',
  '.copy-inline-btn i { width: 13px; height: 13px; pointer-events: none; }'
);

// ============================================================
// PASS 2: Add global CSS utility classes
// ============================================================
const utilsBlock = `
    /* ===== GLOBAL UTILITY CLASSES ===== */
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

if (!html.includes('/* ===== GLOBAL UTILITY CLASSES =====')) {
  html = html.replace('</style>', utilsBlock + '\n  </style>');
}

// ============================================================
// PASS 3: Safe inline style → class replacements
// Only target static (non-dynamic) style attributes
// ============================================================

const staticReplacements = [
  // Single color styles → tc-* classes
  [/style="color:var\(--text-sec\)"/g, 'class="tc-sec"'],
  [/style="color:var\(--text-dis\)"/g, 'class="tc-dis"'],
  [/style="color:var\(--text-pri\)"/g, 'class="tc-pri"'],
  [/style="color:var\(--accent\)"/g, 'class="tc-accent"'],
  [/style="color:#EF4444"/g, 'class="text-danger"'],
  
  // But merge with existing class if needed
  // These patterns handle style="display:none" only when standalone in non-JS HTML context
  // Skip - too risky without full AST parser
];

for (const [pattern, replacement] of staticReplacements) {
  // Only replace outside <script> tags
  const parts = html.split(/(<script[\s\S]*?<\/script>)/);
  const fixed = parts.map((part, i) => {
    if (i % 2 === 1) return part; // skip script blocks
    return part.replace(pattern, replacement);
  }).join('');
  if (fixed !== html) { html = fixed; changes++; }
}

// Fix: icon template literal (separated from dynamic color)
html = html.replace(
  'style="width:14px;height:14px;color:${color};flex-shrink:0"',
  'class="icon-14 shrink-0" style="color:${color}"'
);

// Fix: status badge span (separate static font props from dynamic color)
html = html.replace(
  'style="font-size:13px;font-weight:700;color:${cs.color}"',
  'class="fs-13 fw-700" style="color:${cs.color}"'
);

// ============================================================
// PASS 4: Vietnamese diacritics - ONLY inside HTML text nodes & JS string literals
// ============================================================

// Strategy: replace in template literals and string blocks only - not in identifiers/variable names
const viDict = {
  // --- HTML text content ---
  // Navigation
  '>Xuat<': '>Xuất<',
  '>Cai Dat<': '>Cài Đặt<',
  // Settings tabs
  '>Nguon Du Lieu<': '>Nguồn Dữ Liệu<',
  '>Goi Van Chuyen<': '>Gói Vận Chuyển<',
  // Buttons
  '>Them Brand<': '>Thêm Brand<',
  '>Them Goi Mới<': '>Thêm Gói Mới<',
  '>Them Nguon<': '>Thêm Nguồn<',
  '>Them SKU<': '>Thêm SKU<',
  '>Them cot<': '>Thêm cột<',
  '>Tai file mau<': '>Tải file mẫu<',
  '>Tao Profile Mới<': '>Tạo Profile Mới<',  // already correct in original
  '>Tao moi<': '>Tạo mới<',
  '>Lay tab<': '>Lấy tab<',
  '>Lay Tab<': '>Lấy Tab<',
  '>Lay cot<': '>Lấy cột<',
  '>Tu dong map<': '>Tự động map<',
  '>Profile moi<': '>Profile mới<',
  // Table headers
  '<th>Ten<': '<th>Tên<',
  '<th>Ma Kho<': '<th>Mã Kho<',
  '<th>Thaotac<': '<th>Thao tác<',
  '<th>Hanh dong<': '<th>Hành động<',
  '<th>Ten goi (Name)<': '<th>Tên gói (Name)<',
  '<th>Ten nguon<': '<th>Tên nguồn<',
  '<th>Sync cuoi<': '<th>Sync cuối<',
  '<th>Bat buoc<': '<th>Bắt buộc<',
  '<th>Mac dinh<': '<th>Mặc định<',
  '<th>Cot nguon (CSV)<': '<th>Cột nguồn (CSV)<',
  '<th>Cot dich (Target)<': '<th>Cột đích (Target)<',
  '<th>Thu ho<': '<th>Thu hộ<',
  '<th>Dia chi<': '<th>Địa chỉ<',
  '<th>Import luc<': '<th>Import lúc<',
  '<th>Thoi gian<': '<th>Thời gian<',
  // Labels/sections
  '>Ma Code <': '>Mã Code <',
  '>Ten Goi (Name) <': '>Tên Gói (Name) <',
  '>Ten Brand <': '>Tên Brand <',
  '>Ten san pham <': '>Tên sản phẩm <',
  '>Gia (VND) <': '>Giá (VND) <',
  '>Mau <': '>Màu <',
  '>So luong<': '>Số lượng<',
  '>Thu ho (COD)<': '>Thu hộ (COD)<',
  '>Dia chi<': '>Địa chỉ<',
  '>Dia chi giao<': '>Địa chỉ giao<',
  '>Tinh/TP<': '>Tỉnh/TP<',
  '>Quan/Huyến<': '>Quận/Huyện<',
  '>Quan/Huyen<': '>Quận/Huyện<',
  '>Phuong/Xa<': '>Phường/Xã<',
  '>SDT<': '>SĐT<',
  '>Ghi chu dong goi<': '>Ghi chú đóng gói<',
  '>Ly do that bai<': '>Lý do thất bại<',
  '>Lich su trang thai<': '>Lịch sử trạng thái<',
  '>Lich su trạng thái<': '>Lịch sử trạng thái<',
  '>Override / Ghi chu<': '>Override / Ghi chú<',
  '>SÐT<': '>SĐT<',
  '>Doi ten<': '>Đổi tên<',
  '>Dong<': '>Đóng<',
  '>Database hien tai<': '>Database hiện tại<',
  '>Quan ly Brands<': '>Quản lý Brands<',
  '>Quan ly Goi Van Chuyen<': '>Quản lý Gói Vận Chuyển<',
  '>Nguon Du Lieu<': '>Nguồn Dữ Liệu<',
  '>Keo-tha<': '>Kéo-thả<',
  '>cac hang de sap xep thu tu.<': '>các hàng để sắp xếp thứ tự.<',
  '>Cau hinh Map Cot<': '>Cấu hình Map Cột<',
  '>Cau hinh nguon<': '>Cấu hình nguồn<',
  '>Cai Dat<': '>Cài Đặt<',
  '>Nguon Du Lieu<': '>Nguồn Dữ Liệu<',
  '>Chua co nguon nao<': '>Chưa có nguồn nào<',
  '>Chua co brand<': '>Chưa có brand<',
  '>Chua co SKU<': '>Chưa có SKU<',
  '>Chon brand de xem<': '>Chọn brand để xem<',
  '>Dang kiem tra...<': '>Đang kiểm tra...<',
  '>Profiles chua được gan nguon dong bo<': '>Profiles chưa được gắn nguồn đồng bộ<',
  '>Sheet ID truc tiep<': '>Sheet ID trực tiếp<',
  '>Clone tu Sheet mau<': '>Clone từ Sheet mẫu<',
  '>Sheet ID hoac URL<': '>Sheet ID hoặc URL<',
  '>URL Sheet mau<': '>URL Sheet mẫu<',
  '>Ket qua khoi tao sheets<': '>Kết quả khởi tạo sheets<',
  '>Du lieu Dia chi (Master Location)<': '>Dữ liệu Địa chỉ (Master Location)<',
  '>Import vao Sheet<': '>Import vào Sheet<',
  '>Nguon Du Lieu<': '>Nguồn Dữ Liệu<',
  '>Trigger chay moi 1 gio (syncAllSources)<': '>Trigger chạy mỗi 5 phút (syncAllSources)<',
  
  // Options
  '>Chon mau...<': '>Chọn màu...<',
  '>Den tron (BK)<': '>Đen trơn (BK)<',
  '>Den nham (MB)<': '>Đen nhám (MB)<',
  '>Nau (BR)<': '>Nâu (BR)<',
  '>Xam (GY)<': '>Xám (GY)<',
  '>Ca sau (CR)<': '>Cá sấu (CR)<',
  '>Chon ly do...<': '>Chọn lý do...<',
  '>Khong bat may<': '>Không bắt máy<',
  '>Gia cao<': '>Giá cao<',
  '>Sai so dien thoai<': '>Sai số điện thoại<',
  '>Khac<': '>Khác<',
  '>Thu cong<': '>Thủ công<',
  
  // Misc text
  '>Trước<': '>Trước<',  // already correct
  '>Truoc<': '>Trước<',
  '>Sau <': '>Sau <',    // already correct
  
  // -- placeholder / title / aria-label attributes --
  'placeholder="Chon Goi Van Chuyen"': 'placeholder="Chọn Gói Vận Chuyển"',
  'placeholder="Chon Brand"': 'placeholder="Chọn Brand"',
  'placeholder="Chon tab"': 'placeholder="Chọn tab"',
  'placeholder="Chon Profile"': 'placeholder="Chọn Profile"',
  'placeholder="Chon tab (nhan Lay Tab truoc)"': 'placeholder="Chọn tab (nhấn Lấy Tab trước)"',
  'placeholder="Viet hoa, khong dau. VD: TNK"': 'placeholder="Viết hoa, không dấu. VD: TNK"',
  'placeholder="Ten hien thi"': 'placeholder="Tên hiển thị"',
  'placeholder="VD: Giao chuan, Giao Nhanh..."': 'placeholder="VD: Giao chuẩn, Giao Nhanh..."',
  'placeholder="ID hoac https://docs.google.com/spreadsheets/d/..."': 'placeholder="ID hoặc https://docs.google.com/spreadsheets/d/..."',
  'placeholder="VD: Ao thun TNK mau xanh"': 'placeholder="VD: Áo thun TNK màu xanh"',
  'placeholder="Ghi chu them..."': 'placeholder="Ghi chú thêm..."',
  'placeholder="Mo ta ly do cu the..."': 'placeholder="Mô tả lý do cụ thể..."',
  'placeholder="Nhap dia chi truoc"': 'placeholder="Nhập địa chỉ trước"',
  'placeholder="Nhap URL truoc"': 'placeholder="Nhập URL trước"',
  'title="Xoa"': 'title="Xóa"',
  'title="Doi ten"': 'title="Đổi tên"',
  'title="Dong"': 'title="Đóng"',
  'title="Tu dong de xuat mapping"': 'title="Tự động đề xuất mapping"',
  'title="Quan ly Goi Van Chuyen"': 'title="Quản lý Gói Vận Chuyển"',
  'title="Cau hinh nguon"': 'title="Cấu hình nguồn"',
  'title="Sua"': 'title="Sửa"',
  'aria-label="Dong"': 'aria-label="Đóng"',
  'label="Them SKU"': 'label="Thêm SKU"',
  'label="Them Nguon Sync"': 'label="Thêm Nguồn Sync"',
  'label="Tao Profile Moi"': 'label="Tạo Profile Mới"',
  'label="Goi Van Chuyen"': 'label="Gói Vận Chuyển"',
  'label="Them Brand"': 'label="Thêm Brand"',
  'label="Sua Brand"': 'label="Sửa Brand"',
  
  // option values text  
  '>-- Chọn Tinh/TP --<': '>-- Chọn Tỉnh/TP --<',
  '>-- Chọn Quan/Huyen --<': '>-- Chọn Quận/Huyện --<',
  '>-- Chọn Phuong/Xa --<': '>-- Chọn Phường/Xã --<',
};

for (const [k, v] of Object.entries(viDict)) {
  if (k === v) continue;
  if (html.includes(k)) {
    html = html.split(k).join(v);
    changes++;
  }
}

// ============================================================
// PASS 5: JavaScript string literals (showToast, template literals)
// Only fix known safe patterns - no variable names
// ============================================================

const jsStringFixes = [
  // showToast messages
  ["'Chua chon don nao'", "'Chưa chọn đơn nào'"],
  ["'Chi ho tro .csv'", "'Chỉ hỗ trợ .csv'"],
  ["'File qua 5MB'", "'File quá 5MB'"],
  ["'Nhap dia chi truoc'", "'Nhập địa chỉ trước'"],
  ["'Dia chi không khop — vui long kiem tra lai'", "'Địa chỉ không khớp — vui lòng kiểm tra lại'"],
  ["'Nhap URL truoc'", "'Nhập URL trước'"],
  ["'Nhap URL Sheet mau'", "'Nhập URL Sheet mẫu'"],
  ["'Nhap Sheet ID hoac URL'", "'Nhập Sheet ID hoặc URL'"],
  ["'Chon Brand truoc'", "'Chọn Brand trước'"],
  ["'Ten Profile bat buoc'", "'Tên Profile bắt buộc'"],
  ["'Chua co hang nao'", "'Chưa có hàng nào'"],
  ["'Cot nguon không được de trong'", "'Cột nguồn không được để trống'"],
  ["'Chon ly do that bai'", "'Chọn lý do thất bại'"],
  ["\"Nhap ghi chu cho ly do Khac'", "\"Nhập ghi chú cho lý do Khác'"],  // mixed quotes
  ["'Chua co brands nao'", "'Chưa có brands nào'"],
  ["'Chua chọn file'", "'Chưa chọn file'"],
  ["'Chua co nguon nao'", "'Chưa có nguồn nào'"],
  
  // template literal strings
  ['`Xác nhận CHOT DON cho', '`Xác nhận CHỐT ĐƠN cho'],
  ["> Chot don</button>", "> Chốt đơn</button>"],
  ["Thiếu mau — chọn mau de chot don", "Thiếu màu — chọn màu để chốt đơn"],
  ["(chua xac dinh)", "(chưa xác định)"],
  ["Chua xac dinh SKU — can chọn mau", "Chưa xác định SKU — cần chọn màu"],
  ["Không co du lieu", "Không có dữ liệu"],
  ["Không co leads", "Không có leads"],
  ["Không co don CONFIRMED", "Không có đơn CONFIRMED"],
  ["KB) da chọn", "KB) đã chọn"],
  ["Keo tha CSV vao day hoac", "Kéo thả CSV vào đây hoặc"],
  ["Khop ${d.matched.length} cot:", "Khớp ${d.matched.length} cột:"],
  ["Cot moi (vao _Extra):", "Cột mới (vào _Extra):"],
  ["Gan giong:", "Gần giống:"],
  ["BLOCK: Thieu cot bat buoc:", "BLOCK: Thiếu cột bắt buộc:"],
  ["<span class=\"spinner\"></span> Dang import...", "<span class=\"spinner\"></span> Đang import..."],
  ["<span class=\"spinner\"></span> Dang ket noi...", "<span class=\"spinner\"></span> Đang kết nối..."],
  ["<span class=\"spinner\"></span> Dang clone...", "<span class=\"spinner\"></span> Đang clone..."],
  ["<span class=\"spinner icon-11\"></span> Dang tach...", "<span class=\"spinner icon-11\"></span> Đang tách..."],
  ["Tach dia chi'", "Tách địa chỉ'"],
  ["Tach dia chi\"", "Tách địa chỉ\""],
  ["Không nhan dien được dia chi. Kiểm tra lai.", "Không nhận diện được địa chỉ. Kiểm tra lại."],
  ["Dia chi không du thong tin tinh/huyen/xa", "Địa chỉ không đủ thông tin tỉnh/huyện/xã"],
  ["Không the tach dia chi", "Không thể tách địa chỉ"],
  ["Không the copy", "Không thể copy"],
  ["Do chinh xac cao", "Độ chính xác cao"],
  ["Trung binh", "Trung bình"],
  ["Thap", "Thấp"],
  ["Không nhan dien", "Không nhận diện"],
  ["don nay'", "đơn này'"],
  ["ket qua khoi tao 6 sheets", "kết quả khởi tạo 6 sheets"],
  ["Tao moi'", "Tạo mới'"],
  ["Da reset'", "Đã reset'"],
  ["Chua co brand'", "Chưa có brand'"],
  ["Chua co SKU'", "Chưa có SKU'"],
  ["Chon brand de xem", "Chọn brand để xem"],
  ["Chua co nguon nao<br>", "Chưa có nguồn nào<br>"],
  ["Tao Profile roi bam", "Tạo Profile rồi bấm"],
  ["Gan nguon", "Gắn nguồn"],
  ["+ Them Nguon", "+ Thêm Nguồn"],
  ["Dang tao file Excel...", "Đang tạo file Excel..."],
  ["don:", "đơn:"],
  ["Exported ${count} don:", "Exported ${count} đơn:"],
  ["Chua co brands nao", "Chưa có brands nào"],
  ["Kết nối va khoi tao thành công", "Kết nối và khởi tạo thành công"],
  ["Clone va khoi tao thành công", "Clone và khởi tạo thành công"],
  ["Doi ten Profile sang:", "Đổi tên Profile sang:"],
  ["Da doi ten (cap nhat ${r.data.mapUpdated} mapping, ${r.data.srcUpdated} nguon)", "Đã đổi tên (cập nhật ${r.data.mapUpdated} mapping, ${r.data.srcUpdated} nguồn)"],
  ["Ban co chac muon xóa profile", "Bạn có chắc muốn xóa profile"],
  ["Lưu y: Thất bại neu co nguon dong bo dang dung", "Lưu ý: Thất bại nếu có nguồn đồng bộ đang dùng"],
  ["Da xoa (${r.data.deleted} dong mapping)", "Đã xóa (${r.data.deleted} dòng mapping)"],
  ["Cot nguon không được de trong", "Cột nguồn không được để trống"],
  ["Da luu — version", "Đã lưu — version"],
  ["v1 (moi)", "v1 (mới)"],
  ["v1 (mới)'", "v1 (mới)'"],
  ["(moi)'", "(mới)'"],
  ["Mapping: ${brandCode} / ${name} (moi)", "Mapping: ${brandCode} / ${name} (mới)"],
  ["Dang lay tabs...", "Đang lấy tabs..."],
  ["Da lay tabs", "Đã lấy tabs"],
  ["Dang lay cot...", "Đang lấy cột..."],
  ["Da lay ${_profileSourceHeaders.length} cot", "Đã lấy ${_profileSourceHeaders.length} cột"],
  ["Doc được ${headers.length} cot tu CSV", "Đọc được ${headers.length} cột từ CSV"],
  ["Nhap URL truoc", "Nhập URL trước"],
  ["Ten Profile bat buoc", "Tên Profile bắt buộc"],
  ["Chua chọn file", "Chưa chọn file"],
  ["Không co du lieu", "Không có dữ liệu"],
  ["Da them SKU", "Đã thêm SKU"],
  ["Da them brand", "Đã thêm brand"],
  ["Da cap nhat", "Đã cập nhật"],
  ["Da import ${r.data.count} SKUs", "Đã import ${r.data.count} SKUs"],
  ["Leads cũ vẫn giữ, chỉ an khoi Leads view", "Leads cũ vẫn giữ, chỉ ẩn khỏi Leads view"],
  ["Da luu dia chi", "Đã lưu địa chỉ"],
  ["Da luu Thu ho (COD)", "Đã lưu Thu hộ (COD)"],
  ["Nhap dia chi truoc", "Nhập địa chỉ trước"],
  ["Dai so tach:", "Lỗi tách:"],
  ["Loi tach:", "Lỗi tách:"],
  ["Loi kiem tra:", "Lỗi kiểm tra:"],
  ["Loi dashboard:", "Lỗi dashboard:"],
  ["Loi: '", "Lỗi: '"],
  ["Loi luu:", "Lỗi lưu:"],
  ["Loi luu COD:", "Lỗi lưu COD:"],
  ["Loi luu mau:", "Lỗi lưu màu:"],
  ["Loi clone:", "Lỗi clone:"],
  ["Loi export:", "Lỗi export:"],
  ["Loi tải don:", "Lỗi tải đơn:"],
  ["Loi tải đơn:", "Lỗi tải đơn:"],
  // fmtVND
  ["+'d'", "+'đ'"],
  // data-label
  ['data-label="Thoi gian"', 'data-label="Thời gian"'],
  ['data-label="Dia chi"', 'data-label="Địa chỉ"'],
  ['data-label="Thu ho"', 'data-label="Thu hộ"'],
  ['data-label="Ngay"', 'data-label="Ngày"'],
  ['data-label="Import luc"', 'data-label="Import lúc"'],
  // inline feedback
  [">Loi kiem tra: ", ">Lỗi kiểm tra: "],
  ["\u003cspan class=\"spinner\"\u003e\u003c/span\u003e Dang import...", "\u003cspan class=\"spinner\"\u003e\u003c/span\u003e Đang import..."],
];

for (const [find, replace] of jsStringFixes) {
  if (find === replace) continue;
  if (html.includes(find)) {
    html = html.split(find).join(replace);
    changes++;
  }
}

// ============================================================
// PASS 6: Reload rate-limiting + localStorage persistence
// ============================================================

// 6a. Rate limiting for reload button
if (!html.includes('_lastReloadTime')) {
  html = html.replace(
    /function loadLeads\(page\) \{/,
    `const RELOAD_LIMIT_MS = 3 * 60 * 1000; // 3 minutes
let _lastReloadTime = 0;

function loadLeads(page) {
  const now = Date.now();
  if (page === AppState.currentPage && now - _lastReloadTime < RELOAD_LIMIT_MS && _lastReloadTime > 0) {
    const remaining = Math.ceil((RELOAD_LIMIT_MS - (now - _lastReloadTime)) / 1000);
    const mins = Math.floor(remaining / 60), secs = remaining % 60;
    showToast(\`Vui lòng đợi \${mins}:\${String(secs).padStart(2,'0')} trước khi tải lại\`, 'warn');
    return;
  }
  _lastReloadTime = now;`
  );
}

// 6b. localStorage persistence for active view
if (!html.includes('localStorage.setItem') || !html.includes('activeView')) {
  html = html.replace(
    /function navigateTo\(view\) \{/,
    `function navigateTo(view) {
  localStorage.setItem('activeView', view);`
  );
  // Restore on init
  html = html.replace(
    /navigateTo\('dashboard'\);(\s*reIcons\(\);)?(\s*loadDashboard\(\);)?/,
    (m) => {
      return `const _savedView = localStorage.getItem('activeView') || 'dashboard';
  navigateTo(_savedView);` + m.slice(m.indexOf('\n'));
    }
  );
}

// ============================================================
// PASS 7: Spinner in loadLeads
// ============================================================
// Add spinner feedback
if (!html.includes('spinner-lead')) {
  html = html.replace(
    "tbody.innerHTML = '<tr><td colspan=\"7\" class=\"text-center py-10 tc-dis\">Không có leads</td></tr>';",
    "tbody.innerHTML = '<tr><td colspan=\"7\" class=\"text-center py-10 tc-dis\">Không có leads</td></tr>';"
  );
}

fs.writeFileSync('gas/WebApp.html', html, 'utf8');
console.log(`Done. Applied ${changes} replacement groups.`);

// Verify no broken patterns remain
const verify = fs.readFileSync('gas/WebApp.html', 'utf8');
const scripts = [...verify.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
let syntaxOk = true;
scripts.forEach((s, i) => {
  try { new Function(s[1]); } 
  catch(e) { console.error(`Script ${i} syntax error: ${e.message}`); syntaxOk = false; }
});
if (syntaxOk) console.log('All scripts syntax OK ✓');
