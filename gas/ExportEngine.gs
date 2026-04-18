// ============================================================
// ExportEngine.gs — Module 4: Build CSV 50 cột
// Mini-OMS | Phase 1
// ============================================================

// ============================================================
// Order ID generation — SO{YYYYMMDD}{seq:4}
// ============================================================

function generateOrderId() {
  const props = PropertiesService.getScriptProperties();
  const today = todayVN();
  const seqKey = 'SEQ_' + today;
  const seq = parseInt(props.getProperty(seqKey) || '0', 10) + 1;
  props.setProperty(seqKey, String(seq));
  return 'SO' + today + String(seq).padStart(4, '0');
}

// ============================================================
// Build 1 CSV row (Array[50]) từ leadData + brandConfig
// ============================================================

/**
 * leadData: object gồm các fields đã mapped (từ Data_Leads row)
 * brandConfig: { Partner_Code, Ma_Kho, BizType }
 * shippingPackageCode: override mã gói vận chuyển từ UI
 */
function buildCSVRow(leadData, brandConfig, shippingPackageCode) {
  const cfg = brandConfig || {};
  const row = new Array(50).fill('');

  // Col 0: Mã OR đối tác [BẮT BUỘC]
  row[0]  = leadData['_orderId'] || generateOrderId();
  // Col 1: SKU (Barcode) [BẮT BUỘC]
  row[1]  = leadData['_sku'] || '';
  // Col 2: Mã SKU đối tác [BẮT BUỘC]
  row[2]  = leadData['_sku'] || '';
  // Col 3: ĐVT (để trống)
  row[3]  = '';
  // Col 4: Số lượng [BẮT BUỘC]
  row[4]  = leadData['_qty'] || 1;
  // Col 5: Kênh bán hàng
  row[5]  = cfg['SalesChannel'] || OR_DEFAULTS_TEMPLATE.salesChannel;
  // Col 6: Yêu cầu chứng từ — mặc định NO
  row[6]  = 'NO';
  // Col 7: Loại [BẮT BUỘC] — mặc định Order
  row[7]  = 'Order';
  // Col 8: Mã kho [BẮT BUỘC]
  row[8]  = cfg['Ma_Kho'] || OR_DEFAULTS_TEMPLATE.warehouseCode;
  // Col 9: BizType [BẮT BUỘC] — mặc định B2C
  row[9]  = cfg['BizType'] || OR_DEFAULTS_TEMPLATE.bizType;
  // Col 10: Branchcode
  row[10] = '';
  // Col 11: AddressCode
  row[11] = '';
  // Col 12: Người mua [BẮT BUỘC]
  row[12] = leadData['Người mua'] || '';
  // Col 13: Điện thoại [BẮT BUỘC]
  let phone = String(leadData['Điện thoại'] || '').trim();
  if (phone && !phone.startsWith('84') && !phone.startsWith('+84') && !phone.startsWith('0')) {
    phone = '0' + phone;
  }
  row[13] = phone ? phone : '';
  // Col 14: Email
  row[14] = '';
  // Col 15: Địa chỉ giao hàng [BẮT BUỘC]
  row[15] = leadData['Địa chỉ giao hàng'] || leadData['_addressRaw'] || '';
  // Col 16: Tên phường/xã
  row[16] = leadData['_ward'] || '';
  // Col 17: Tên quận/huyện
  row[17] = leadData['_district'] || '';
  // Col 18: Tên tỉnh/TP
  row[18] = leadData['_province'] || '';
  // Col 19: Địa chỉ (street) [BẮT BUỘC]
  row[19] = leadData['_street'] || '';
  // Col 20: Quận/huyện (code) [BẮT BUỘC]
  row[20] = leadData['_districtCode'] || '';
  // Col 21: Phường/xã (code) [BẮT BUỘC]
  row[21] = leadData['_wardCode'] || '';
  // Col 22: Mã Tình trạng hàng hóa [BẮT BUỘC] — mặc định NEW
  row[22] = 'NEW';
  // Col 23: Lấy hàng tại kho [BẮT BUỘC] — mặc định NO
  row[23] = cfg['PickupAtWH'] || OR_DEFAULTS_TEMPLATE.pickupAtWH;
  // Col 24: Ghi chú
  row[24] = leadData['_product_type'] || '';
  // Col 25: Ghi chú SKU
  row[25] = leadData['_skuNote'] || '';
  // Col 26: Ghi chú đóng gói
  row[26] = leadData['_PackingNote'] || '';
  // Col 27: Giá
  row[27] = leadData['_price'] || '';
  // Col 28: Giảm giá
  row[28] = 0;
  // Col 29: Thu hộ
  row[29] = leadData['_cod'] || 0;
  // Col 30: Khai giá
  row[30] = leadData['_cod'] || 0;
  // Col 31: Cần Đóng Gói [BẮT BUỘC] — mặc định YES
  row[31] = cfg['NeedPacking'] || OR_DEFAULTS_TEMPLATE.needPacking;
  // Col 32: Mã gói vận chuyển [BẮT BUỘC]
  row[32] = shippingPackageCode || cfg['ShippingPackage'] || OR_DEFAULTS_TEMPLATE.shippingPackage;
  // Col 33: Số xe
  row[33] = '';
  // Col 34: Số container
  row[34] = '';
  // Col 35: Độ ưu tiên [BẮT BUỘC] — 1=Bình thường
  row[35] = cfg['Priority'] || OR_DEFAULTS_TEMPLATE.priority;
  // Col 36: Mã tham chiếu
  row[36] = '';
  // Col 37: Tài xế
  row[37] = '';
  // Col 38: Người trả cước — 1=Người gửi
  row[38] = cfg['PayerCode'] || OR_DEFAULTS_TEMPLATE.payerCode;
  // Col 39-49: empty

  return row;
}

// ============================================================
// Export nhiều leads → Array 2D cho Excel
// ============================================================

/**
 * leadIds: array of _ID strings
 * brandCode: để lookup brandConfig
 * shippingPackageCode: override mã gói vận chuyển từ UI
 * Return: { excelData, exportedIds }
 */
function exportOrdersToExcel(leadIds, brandCode, shippingPackageCode) {
  // Cache brandConfigs for multi-brand export
  const brandConfigCache = {};
  function getConfig(bc) {
    if (!brandConfigCache[bc]) brandConfigCache[bc] = getBrandConfig(bc);
    return brandConfigCache[bc];
  }
  // If a single brandCode is provided, pre-cache it
  if (brandCode) getConfig(brandCode);

  // Read Data_Leads
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) throw new Error('Không có dữ liệu leads');

  const headers = data[0];
  const idIdx = headers.indexOf('_ID');
  const statusIdx = headers.indexOf('_Status');
  const brandIdx = headers.indexOf('_Brand');

  // Filter confirmed leads theo leadIds
  const targetRows = data.slice(1).filter(row => {
    const id = String(row[idIdx] || '');
    const status = String(row[statusIdx] || '');
    return leadIds.includes(id) && status === STATUS_CODES.CONFIRMED;
  });

  if (targetRows.length === 0) throw new Error('Không có đơn CONFIRMED để export. Chỉ export được đơn đã chốt (CONFIRMED).');

  // Build CSV rows
  const csvRows = [];
  csvRows.push(EXPORT_COLUMNS); // header row

  const exportedIds = [];
  const orderIdsGenerated = {};

  targetRows.forEach(row => {
    const leadData = rowToObj(headers, row);
    const id = leadData['_ID'];

    // 1 lead = 1 order ID (stable within export session)
    if (!orderIdsGenerated[id]) {
      orderIdsGenerated[id] = generateOrderId();
    }
    leadData['_orderId'] = orderIdsGenerated[id];

    // Determine brandConfig: use explicit brandCode or infer from lead's _Brand
    const effectiveBrand = brandCode || String(row[brandIdx] || '');
    const cfg = getConfig(effectiveBrand);

    // Lấy price từ Master_Product nếu chưa có
    if (!leadData['_price'] && leadData['_sku']) {
      const products = getMasterProducts(effectiveBrand);
      const prod = products.find(p => p.sku === leadData['_sku']);
      if (prod) leadData['_price'] = prod.price;
    }

    csvRows.push(buildCSVRow(leadData, cfg, shippingPackageCode));
    exportedIds.push(id);
  });

  return { excelData: csvRows, exportedIds };
}

/**
 * Đánh dấu exported timestamp cho leads
 */
function markAsExported(leadIds) {
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;

  const headers = data[0];
  const idIdx = headers.indexOf('_ID');
  const exportedIdx = headers.indexOf('_Exported');
  if (exportedIdx < 0) return;

  const now = nowVN();
  const updates = [];

  data.slice(1).forEach((row, i) => {
    const id = String(row[idIdx] || '');
    if (leadIds.includes(id)) {
      // rowIndex = i + 2 (1-based, skip header)
      updates.push([i + 2, exportedIdx + 1, now]);
    }
  });

  // Batch updates
  updates.forEach(([rowIdx, colIdx, val]) => {
    sheet.getRange(rowIdx, colIdx).setValue(val);
  });
}

// ============================================================
// Brand config lookup
// ============================================================

function getBrandConfig(brandCode) {
  const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_BRAND);
  return rows.find(r => r['Brand_Code'] === brandCode) || {};
}

// ============================================================
// Dashboard Stats
// ============================================================

function getDashboardStatsData(brandCode) {
  const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return { total: 0, confirmed: 0, failed: 0, confirmRate: 0, recent: [] };

  const headers = data[0];
  const brandIdx    = headers.indexOf('_Brand');
  const statusIdx   = headers.indexOf('_Status');
  const importedIdx = headers.indexOf('_ImportedAt');
  const nameIdx     = headers.indexOf('Người mua');
  const skuIdx      = headers.indexOf('_sku');
  const idIdx       = headers.indexOf('_ID');

  const rows = data.slice(1).filter(row => {
    const bc = String(row[brandIdx] || '');
    return !brandCode ? true : bc === brandCode;
  });

  let total = rows.length;
  let confirmed = 0, failed = 0;
  const sorted = [...rows];

  rows.forEach(row => {
    const status = String(row[statusIdx] || '');
    if (status === STATUS_CODES.CONFIRMED) confirmed++;
    if (status === STATUS_CODES.FAILED) failed++;
  });

  // Recent 10: sort by _ImportedAt desc
  sorted.sort((a, b) => {
    const ta = String(a[importedIdx] || '');
    const tb = String(b[importedIdx] || '');
    return tb.localeCompare(ta);
  });

  const recent = sorted.slice(0, 10).map(row => ({
    id:     String(row[idIdx]    || ''),
    name:   String(row[nameIdx]  || ''),
    sku:    String(row[skuIdx]   || ''),
    status: String(row[statusIdx] || ''),
    at:     String(row[importedIdx] || '')
  }));

  const confirmRate = total > 0 ? Math.round((confirmed / total) * 100) : 0;

  return { total, confirmed, failed, confirmRate, recent };
}
