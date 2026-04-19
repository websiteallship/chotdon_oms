const fs = require('fs');

let html = fs.readFileSync('gas/WebApp.html', 'utf8');

const dict = {
  '\\bKhong\\b': 'Không',
  '\\bkhong\\b': 'không',
  '\\bChon\\b': 'Chọn',
  '\\bchon\\b': 'chọn',
  '\\bDuoc\\b': 'Được',
  '\\bduoc\\b': 'được',
  '\\bHien thi\\b': 'Hiển thị',
  '\\bTrang\\b': 'Trang',
  '\\strang\\b': ' trang',
  '\\bKet noi\\b': 'Kết nối',
  '\\bTuy Chinh\\b': 'Tùy Chỉnh',
  '\\btuy chinh\\b': 'tùy chỉnh',
  '\\bXuat File\\b': 'Xuất File',
  '\\bChot\\b': 'Chốt',
  '\\bChi Tiet\\b': 'Chi Tiết',
  '\\bchi tiet\\b': 'chi tiết',
  '\\bDong y\\b': 'Đồng ý',
  '\\bHuy bo\\b': 'Hủy bỏ',
  '\\bLuu Lai\\b': 'Lưu Lại',
  '\\bbat dau\\b': 'bắt đầu',
  '\\bHoan thanh\\b': 'Hoàn thành',
  '\\bThanh cong\\b': 'Thành công',
  '\\bThat bai\\b': 'Thất bại',
  '\\bDang ky\\b': 'Đăng ký',
  '\\bBan co muon\\b': 'Bạn có muốn',
  '\\bCap Nhat\\b': 'Cập Nhật',
  '\\bTim kiem\\b': 'Tìm kiếm',
  '\\bBao cao\\b': 'Báo cáo',
  '\\bxoa\\b': 'xóa',
  '\\bXoa\\b': 'Xóa',
  '\\bGiao chuan\\b': 'Giao chuẩn',
  'Giao han': 'Giao hạn',
  'Giao nhan': 'Giao nhận',
  'Da goi': 'Đã gọi',
  'Don Hang': 'Đơn Hàng',
  'Ho Ten': 'Họ Tên',
  'San pham': 'Sản phẩm',
  'Khach hang': 'Khách hàng',
  'Dong Bo': 'Đồng Bộ'
};

let c = 0;

// Pass 1: Replace inside text nodes >...<
html = html.replace(/>([^<]+)</g, (match, inner) => {
  let changed = inner;
  for (const [k, v] of Object.entries(dict)) {
    const regex = new RegExp(k, 'g');
    if (regex.test(changed)) changed = changed.replace(regex, v);
  }
  if (changed !== inner) c++;
  return '>' + changed + '<';
});

// Pass 2: Replace inside string literals that contain spaces (likely UI labels/messages)
html = html.replace(/(['"])([^'"]+)['"]/g, (match, q1, inner, q2) => {
  // If it's a string literal with spaces and no HTML tags, maybe it's a message
  if (inner.includes(' ') && !inner.includes('<')) {
    let changed = inner;
    for (const [k, v] of Object.entries(dict)) {
      const regex = new RegExp(k, 'g');
      if (regex.test(changed)) changed = changed.replace(regex, v);
    }
    if (changed !== inner) c++;
    return q1 + changed + q2;
  }
  return match;
});

// Hard-coded manual fixes that regex might miss or do wrong
const manualFixes = [
  ['Quản lý Đơn Hàng', 'Quản lý Đơn Hàng'],
  ['Tùy Chỉnh Cot', 'Tùy Chỉnh Cột'],
  ['thanh cong', 'thành công'],
  ['loi', 'lỗi']
];
manualFixes.forEach(([find, replace]) => {
  if (html.includes(find) && find !== replace) {
    html = html.split(find).join(replace);
    c++;
  }
});

fs.writeFileSync('gas/WebApp.html', html, 'utf8');
console.log('Replaced ' + c + ' phrases.');
