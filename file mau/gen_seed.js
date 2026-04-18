const fs = require('fs');
const path = require('path');

// ─── helpers ──────────────────────────────────────────────────────────────────
function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rndInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pad2(n) { return String(n).padStart(2,'0'); }

function fakeDate(startDay=1, endDay=17) {
  const d = rndInt(startDay, endDay);
  const h = rndInt(6, 22);
  const m = rndInt(0, 59);
  const s = rndInt(0, 59);
  return `2026-04-${pad2(d)} ${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function fakeIP() {
  const pools = [
    () => `171.${rndInt(224,255)}.${rndInt(0,255)}.${rndInt(1,254)}`,
    () => `42.${rndInt(112,120)}.${rndInt(0,255)}.${rndInt(1,254)}`,
    () => `113.185.${rndInt(60,100)}.${rndInt(1,254)}`,
    () => `27.${rndInt(65,80)}.${rndInt(0,255)}.${rndInt(1,254)}`,
    () => `123.${rndInt(18,25)}.${rndInt(180,200)}.${rndInt(1,254)}`,
    () => `58.${rndInt(180,200)}.${rndInt(0,255)}.${rndInt(1,254)}`,
  ];
  return rnd(pools)();
}

function fakeLadiID() {
  const ts = 1776000000000 + rndInt(0, 999999999);
  const r  = rndInt(10000000000, 99999999999);
  return `ladi.${ts}.${r}`;
}

function fakeFbID() {
  const ts = 1776000000000 + rndInt(0, 999999999);
  const r  = rndInt(100000000000000000, 999999999999999999);
  return `fb.${rnd(['1','2'])}.${ts}.${r}`;
}

function fakeUA() {
  return rnd([
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21G93 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B91 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 13; SM-A546B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/146.0.7680.174 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/555.0.0.49.59;IABMV/1;]',
    'Mozilla/5.0 (Linux; Android 14; SM-S921B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/147.0.7727.86 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/556.1.0.63.64;IABMV/1;]',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/23D8133 Safari/604.1 [FBAN/FBIOS;FBAV/555.0.0.36.63;FBBV/923840166;FBDV/iPhone16,2]',
  ]);
}

const VIET_FIRST = ['Nguyễn','Trần','Lê','Phạm','Hoàng','Huỳnh','Phan','Vũ','Đặng','Bùi','Đỗ','Hồ','Ngô','Dương','Lý'];
const VIET_MID   = ['Thị','Văn','Minh','Thanh','Thùy','Anh','Quang','Hữu','Bảo','Kim','Thu','Hải','Đức','Phú','Ngọc'];
const VIET_LAST  = ['Hoa','Lan','Hưng','Dũng','Tuấn','Hà','Linh','Trang','Mai','Phong','Khoa','Bình','Thảo','Uyên','Kiệt','Chiến','Ly','Tú','Nhi','Long'];

function fakeName() {
  return `${rnd(VIET_FIRST)} ${rnd(VIET_MID)} ${rnd(VIET_LAST)}`;
}

function fakePhone() {
  const prefixes = ['84903','84912','84919','84932','84963','84973','84982','84985','84987','84799','84899','84911'];
  return rnd(prefixes) + rndInt(100000, 999999);
}

// ─── DAO CẮT BĂNG KEO ─────────────────────────────────────────────────────────
const DAO_PRODUCTS = [
  { text: 'Mua 1 cây dao cắt 109k + 20K Ship', mau: 'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm' },
  { text: 'Mua 2 cây dao cắt 199k + FREESHIP',  mau: 'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm' },
  { text: 'Mua 2 cây dao cắt 229k + FREESHIP',  mau: 'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm' },
  { text: 'Mua 3 cây dao cắt 289k FREESHIP',    mau: 'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm' },
  { text: 'Mua 5 cây dao cắt 509k + TẶNG 1 CÂY + FREESHIP', mau: 'Mẫu 6018 - Dùng cho băng keo rộng 6 cm' },
  { text: 'Mua 1 cây dao cắt 109k + 20K Ship', mau: 'Mẫu 6018 - Dùng cho băng keo rộng 6 cm' },
];

const DAO_ADDRESSES = [
  '33 bình thung, bình an, dĩ an, Bình Dương',
  'Phố đông đức, phường quảng đông, thanh hoá',
  '34/3 đường TX 25 phường Thới An quận 12',
  'Số 5 phan thị cong tân thông hội củ chi',
  '174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM',
  '153 lê lợi phường 2 (an xuyên) cà mau',
  'Khu Ngọc Thạp phường phong châu tỉnh Phú Thọ',
  '84/7 đường Vĩnh Phú 27, KP Tây, P. Vĩnh Phú, TP. Thuận An, BD',
  'Đình tri lai thôn tri lai đồng thái ba vì hà nội',
  '57 nguyễn quang diêu, hoà xuân, cẩm lệ, đà nẵng',
  '12 Nguyễn Trãi, P.Bến Thành, Q.1, TPHCM',
  '45 Lê Văn Lương, P.Tân Phong, Q.7, TPHCM',
  '78 Trần Hưng Đạo, P.Nguyễn Cư Trinh, Q.1, TPHCM',
  '23 Hoàng Văn Thụ, P.8, Q.Phú Nhuận, TPHCM',
  '56 Đinh Tiên Hoàng, P.1, Q.Bình Thạnh, TPHCM',
  '9A/1 Phan Văn Trị, P.7, Q.Bình Thạnh, TPHCM',
  '120 Lý Thường Kiệt, P.7, Q.Tân Bình, TPHCM',
  '34 Bùi Thị Xuân, P.Phạm Ngũ Lão, Q.1, TPHCM',
  '67 Cao Thắng, P.3, Q.3, TPHCM',
  'Số 10 đường 3/2 phường Hưng Lợi, Ninh Kiều, Cần Thơ',
  '89 Ngô Gia Tự, phường Đức Giang, Long Biên, Hà Nội',
  '12 Hoàng Quốc Việt, Cầu Giấy, Hà Nội',
  '5 Đặng Văn Ngữ, Đống Đa, Hà Nội',
  '33 Tô Vĩnh Diện, Thanh Xuân, Hà Nội',
  '78 Nguyễn Khang, Cầu Giấy, Hà Nội',
  '101 Lê Duẩn, P.Hải Châu 1, Hải Châu, Đà Nẵng',
  '56 Nguyễn Văn Linh, P.Nam Dương, Hải Châu, Đà Nẵng',
  '4 Quang Trung, P.Thạch Thang, Hải Châu, Đà Nẵng',
  '200 Điện Biên Phủ, P.Chính Gián, Thanh Khê, Đà Nẵng',
  '13 Lê Duẩn, Thanh Bình, Hải Lăng, Đà Nẵng',
];

const DAO_FORMS = ['FORM11','FORM16'];
const DAO_NOTES = ['','','','Ko','Kiểm tra ok mới nhận hàng','','Giao giờ hành chính','',''];
const DAO_UTM_CONTENT = ['1313035463812953','1223045573812121','1401235463812989'];

const BASE_URL_DAO = 'https://shoppackaging.allship.vn/dao-cat-bang-keo-allship-mau-moi-2026-gl';

function makeDAORow() {
  const prod = rnd(DAO_PRODUCTS);
  const note = rnd(DAO_NOTES);
  const utmContent = rnd(DAO_UTM_CONTENT);
  const ip = fakeIP();
  const url = `${BASE_URL_DAO}?utm_source=adsfb&utm_medium=targetVN&utm_campaign=daocatle&utm_content=${utmContent}&utm_id=120247491359610699&utm_term=120247491359600699`;
  const ua = fakeUA();
  const fb1 = fakeFbID();
  const fb2 = fakeFbID();
  const ladi = fakeLadiID();

  return [
    fakeDate(),
    fakeName(),
    fakePhone(),
    rnd(DAO_ADDRESSES),
    prod.text,
    prod.mau,
    note,
    url,
    'adsfb',
    'targetVN',
    'daocatle',
    '120247491359600699',
    utmContent,
    ip,
    rnd(DAO_FORMS),
    '',
    ua,
    `${fb1},${fb2},${ladi}`,
    '',
    '',
  ];
}

// ─── ZAPATI D005 ──────────────────────────────────────────────────────────────
const ZAP_PRODUCTS = [
  'Mua 1 đôi giá 269k + Freeship + TẶNG 1 lọ Xi đánh giày ZAPATI trị giá 59K',
  'Mua 2 đôi giá 499k + Freeship + TẶNG 1 lọ Xi đánh giày ZAPATI trị giá 59K',
  'Mua 1 đôi giá 269k + Freeship',
];
const ZAP_COLORS = ['Màu Xanh Navy','Màu Đen Trơn','Màu Nâu Đất','Màu Xám Khói','Màu Trắng Sữa'];
const ZAP_SIZES  = ['SIZE 38','SIZE 39','SIZE 40','SIZE 41','SIZE 42','SIZE 43','SIZE 44'];
const ZAP_FORMS  = ['FORM6','FORM7','FORM8'];
const ZAP_NOTES  = ['','','','Giao giờ hành chính','Gọi trước khi giao','','Kiểm tra hàng trước khi nhận'];
const ZAP_ADDRESSES = [
  '340/54/40 Lê Đức Thọ, Phường 13, Quận Gò Vấp, Hồ Chí Minh',
  '12 Nguyễn Trãi, P.Bến Thành, Q.1, TPHCM',
  '45 Lê Văn Lương, P.Tân Phong, Q.7, TPHCM',
  '78 Trần Hưng Đạo, P.Nguyễn Cư Trinh, Q.1, TPHCM',
  '9A Phan Văn Trị, P.7, Q.Bình Thạnh, TPHCM',
  '120 Lý Thường Kiệt, P.7, Q.Tân Bình, TPHCM',
  '56 Hoàng Diệu 2, P.Linh Chiểu, Q.Thủ Đức, TPHCM',
  '23 Kha Vạn Cân, P.Linh Đông, TP.Thủ Đức, TPHCM',
  '67 Cao Thắng, P.3, Q.3, TPHCM',
  '5 Đinh Bộ Lĩnh, P.26, Q.Bình Thạnh, TPHCM',
  '89 Ngô Gia Tự, phường Đức Giang, Long Biên, Hà Nội',
  '12 Hoàng Quốc Việt, Cầu Giấy, Hà Nội',
  '5 Đặng Văn Ngữ, Đống Đa, Hà Nội',
  '33 Tô Vĩnh Diện, Thanh Xuân, Hà Nội',
  '78 Nguyễn Khang, Cầu Giấy, Hà Nội',
  '101 Lê Duẩn, P.Hải Châu 1, Hải Châu, Đà Nẵng',
  '56 Nguyễn Văn Linh, P.Nam Dương, Hải Châu, Đà Nẵng',
  '4 Quang Trung, P.Thạch Thang, Hải Châu, Đà Nẵng',
  '200 Điện Biên Phủ, P.Chính Gián, Thanh Khê, Đà Nẵng',
  'Số 10 đường 3/2 phường Hưng Lợi, Ninh Kiều, Cần Thơ',
  '23 Ngô Quyền, phường Mỹ Bình, TP.Long Xuyên, An Giang',
  '78 Hai Bà Trưng, P.Bến Nghé, Q.1, TPHCM',
  '15 Nguyễn Hữu Cầu, P.Tân Định, Q.1, TPHCM',
  '90 Đinh Tiên Hoàng, P.Đa Kao, Q.1, TPHCM',
  'KV3 ấp Mỹ Phước, xã Mỹ Hội Đông, Chợ Mới, An Giang',
  '6/5 Đinh Bộ Lĩnh, KP5, P.Hiệp Bình Chánh, TP.Thủ Đức, TPHCM',
  '50 Nguyễn Thị Minh Khai, P.3, Q.3, TPHCM',
  '7A Nguyễn Đình Chiểu, P.Đa Kao, Q.1, TPHCM',
  '88 Pasteur, P.Võ Thị Sáu, Q.3, TPHCM',
  '123 Nam Kỳ Khởi Nghĩa, P.7, Q.3, TPHCM',
];
const ZAP_UTM_SOURCES = ['adsfb','facebook','fb_ads'];

const BASE_URL_ZAP = 'https://www.zapati.com.vn/dep-da-nam-d005-ladi';

function makeZAPRow() {
  const utmSrc = rnd(ZAP_UTM_SOURCES);
  const ip = fakeIP();
  const ua = fakeUA();
  const fb  = fakeFbID();
  const ladi = fakeLadiID();

  return [
    fakeDate(),
    fakeName(),
    fakePhone(),
    rnd(ZAP_SIZES),
    rnd(ZAP_NOTES),
    rnd(ZAP_PRODUCTS),
    rnd(ZAP_COLORS),
    rnd(ZAP_ADDRESSES),
    BASE_URL_ZAP,
    utmSrc,
    'targetVN',
    'zapati_d005',
    '120247491359600699',
    '1313035463812953',
    ip,
    rnd(ZAP_FORMS),
    '',
    ua,
    `${fb},${ladi}`,
    '',
    '',
  ];
}

// ─── CSV writer ───────────────────────────────────────────────────────────────
function escapeCSV(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function buildCSV(headers, rows) {
  const lines = [headers.map(escapeCSV).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCSV).join(','));
  }
  return lines.join('\r\n');
}

// ─── Generate & write ─────────────────────────────────────────────────────────
const DAO_HEADERS = ['Ngày','Tên','SĐT','Địa chỉ','Sản phẩm','Loại','','Link URL','utm_source','utm_medium','utm_campaign','utm_term','utm_content','IP','FORM','','Thiết bị','fb','',''];
const ZAP_HEADERS = ['Thời gian','Tên','SĐT','Size','Ghi chú','Sản phẩm','Màu sắc','Địa chỉ','URL link','utm_source','utm_medium','utm_campaign','utm_term','utm_content','IP','FORM','','Thiết bị','fb','',''];

const daoRows = Array.from({length:50}, makeDAORow);
const zapRows = Array.from({length:50}, makeZAPRow);

const outDir = path.dirname(__filename);

const daoFile = path.join(outDir, '2026 - SEED DATA DAO CẮT BĂNG KEO - LadiPage.csv');
const zapFile = path.join(outDir, '2026 - SEED DATA ZAPATI - D005.csv');

fs.writeFileSync(daoFile, '\uFEFF' + buildCSV(DAO_HEADERS, daoRows), 'utf8');
fs.writeFileSync(zapFile, '\uFEFF' + buildCSV(ZAP_HEADERS, zapRows), 'utf8');

console.log(`✅ Đã tạo: ${daoFile}`);
console.log(`✅ Đã tạo: ${zapFile}`);
