// ============================================================
// Config.gs — Constants, PropertiesService helpers, shared utils
// Mini-OMS | Phase 1
// ============================================================

const SHEET_NAMES = {
  CONFIG_BRAND:    'Config_Brand',
  CONFIG_MAPPING:  'Config_Mapping',
  CONFIG_SOURCE:   'Config_Source',   // Phase 3 — multi-source registry
  MASTER_PRODUCT:  'Master_Product',
  MASTER_LOCATION: 'Master_Location',
  DATA_LEADS:      'Data_Leads',
  DATA_ORDERS:     'Data_Orders',
  CONFIG_SHIPPING: 'Config_Shipping'
};

const STATUS_CODES = {
  NEW:       'NEW',
  CALL_1:    'CALL_1',
  CALL_2:    'CALL_2',
  CALL_3:    'CALL_3',
  CONFIRMED: 'CONFIRMED',
  FAILED:    'FAILED'
};

// Valid status transitions
const VALID_TRANSITIONS = {
  'NEW':       ['CALL_1'],
  'CALL_1':    ['CALL_2', 'CONFIRMED', 'FAILED'],
  'CALL_2':    ['CALL_3', 'CONFIRMED', 'FAILED'],
  'CALL_3':    ['CONFIRMED', 'FAILED'],
  'CONFIRMED': [],
  'FAILED':    []
};

const FAIL_REASONS = ['NO_ANSWER', 'NOT_BUY', 'HIGH_PRICE', 'WRONG_NUMBER', 'OTHER'];

// CacheService
const CACHE_TTL            = 21600;  // 6 hours
const MAX_CACHE_CHUNK_SIZE = 90000;  // 90KB per chunk (limit 100KB)
const CACHE_KEY_PREFIX     = 'LOCATION_';

// Export
const EXPORT_COLUMNS = [
  'Mã OR đối tác',       // 0
  'SKU (Barcode)',        // 1
  'Mã SKU đối tác',      // 2
  'ĐVT',                 // 3
  'Số lượng',            // 4
  'Kênh bán hàng',       // 5
  'Yêu cầu chứng từ',    // 6
  'Loại',                // 7
  'Mã kho',              // 8
  'BizType',             // 9
  'Branchcode',          // 10
  'AddressCode',          // 11
  'Người mua',           // 12
  'Điện thoại',          // 13
  'Email',               // 14
  'Địa chỉ giao hàng',   // 15
  'Tên phường/xã',       // 16
  'Tên quận/huyện',      // 17
  'Tên tỉnh/TP',         // 18
  'Địa chỉ',             // 19
  'Quận/huyện',          // 20
  'Phường/xã',           // 21
  'Mã Tình trạng hàng hóa', // 22
  'Lấy hàng tại kho',    // 23
  'Ghi chú',             // 24
  'Ghi chú SKU',         // 25
  'Ghi chú đóng gói',    // 26
  'Giá',                 // 27
  'Giảm Giá',            // 28
  'Thu hộ',              // 29
  'Khai giá',            // 30
  'Cần Đóng Gói',        // 31
  'Mã gói vận chuyển',   // 32
  'Số xe',               // 33
  'Số container',        // 34
  'Độ ưu tiên',          // 35
  'Mã tham chiếu',       // 36
  'Tài xế',              // 37
  'Người trả cước',      // 38
  'Mã quốc gia',         // 39
  'HĐĐT - Tên người mua hàng', // 40
  'Tên đơn vị',          // 41
  'Mã số thuế',          // 42
  'CCCD | Hộ chiếu',     // 43
  'Loại khách hàng',     // 44
  'HĐĐT - Địa chỉ',      // 45
  'HĐĐT - Số điện thoại',// 46
  'HĐĐT - Email',        // 47
  'Tên ngân hàng',       // 48
  'Số tài khoản Ngân hàng' // 49
];

// OR Export defaults — fixed values per brand (stored in Config_Brand sheet)
const OR_DEFAULTS_TEMPLATE = {
  warehouseCode:   'KQ7',       // Mã kho
  bizType:         'B2C',       // B2C / B2B
  orderType:       'Order',     // Loại
  requireDoc:      'NO',        // Yêu cầu chứng từ
  goodsStatus:     'NEW',       // Mã Tình trạng hàng hóa
  pickupAtWH:      'NO',        // Lấy hàng tại kho — mặc định NO theo template
  needPacking:     'YES',       // Cần Đóng Gói
  shippingPackage: 'STD',       // Mã gói vận chuyển
  priority:        '1',         // Độ ưu tiên (1=BT, 2=Cao, 3=Gấp)
  payerCode:       '1',         // Người trả cước (1=Gửi, 2=Nhận)
  salesChannel:    '',          // Kênh bán hàng
};

// ============================================================
// PropertiesService Helpers
// ============================================================

function getSpreadsheetId() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Chưa cấu hình Spreadsheet. Vào Cài Đặt để chọn mode.');
  return id;
}

function setSpreadsheetId(id) {
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', id);
}

function extractSpreadsheetId(urlOrId) {
  if (!urlOrId) throw new Error('URL/ID không được để trống');
  const match = urlOrId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : urlOrId.trim();
}

/**
 * Sheet mode: 'clone' | 'direct'
 * - clone: tạo bản sao từ sheet gốc (mặc định cũ)
 * - direct: dùng thẳng sheet ID người dùng chỉ định
 */
function getSheetMode() {
  return PropertiesService.getScriptProperties().getProperty('SHEET_MODE') || 'clone';
}

function setSheetMode(mode) {
  PropertiesService.getScriptProperties().setProperty('SHEET_MODE', mode);
}

/**
 * Lấy thông tin sheet đang kết nối (dùng cho UI Settings)
 * Return: {id, name, url, mode} hoặc null nếu chưa setup
 */
function getSheetInfo() {
  try {
    const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!id) return null;
    const ss = SpreadsheetApp.openById(id);
    return {
      id:   id,
      name: ss.getName(),
      url:  ss.getUrl(),
      mode: getSheetMode()
    };
  } catch (e) {
    return null;
  }
}

// ============================================================
// SpreadsheetApp Helpers
// ============================================================

function getSpreadsheet() {
  return SpreadsheetApp.openById(getSpreadsheetId());
}

function getSheet(name) {
  const ss = getSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

// ============================================================
// Time Helpers
// ============================================================

function nowVN() {
  return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
}

function todayVN() {
  return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd');
}

// ============================================================
// User
// ============================================================

function getCurrentUser() {
  try {
    return Session.getActiveUser().getEmail() || 'anonymous';
  } catch (e) {
    return 'anonymous';
  }
}

// ============================================================
// Array → Object (headers + row)
// ============================================================

function rowToObj(headers, row) {
  const obj = {};
  headers.forEach((h, i) => {
    let val = row[i] !== undefined ? row[i] : '';
    // GAS getValues() returns native Date for datetime cells
    // google.script.run CANNOT serialize Date → causes null response
    if (val instanceof Date) {
      val = Utilities.formatDate(val, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
    }
    obj[h] = val;
  });
  return obj;
}

// ============================================================
// Sheet data helpers
// ============================================================

/**
 * Đọc toàn bộ sheet → [{col: val, ...}, ...]
 * Trả về [] nếu sheet chỉ có header hoặc trống
 */
function readSheetAsObjects(sheetName) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return { headers: data[0] || [], rows: [] };
  const headers = data[0];
  const rows = data.slice(1).map(row => rowToObj(headers, row));
  return { headers, rows };
}

/**
 * Append nhiều rows vào sheet (batch write)
 */
function appendRows(sheetName, rows) {
  if (!rows || rows.length === 0) return;
  const sheet = getSheet(sheetName);
  const lastRow = sheet.getLastRow();
  sheet.getRange(lastRow + 1, 1, rows.length, rows[0].length).setValues(rows);
}

/**
 * Update 1 cell tại row index (1-based) + col index (1-based)
 */
function updateCell(sheetName, rowIndex, colIndex, value) {
  const sheet = getSheet(sheetName);
  sheet.getRange(rowIndex, colIndex).setValue(value);
}
