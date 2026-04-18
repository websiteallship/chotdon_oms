// ============================================================
// Code.gs — Entry Point: doGet() + all exposed GAS functions
// Mini-OMS | Phase 1
// ============================================================

// ============================================================
// Web App Entry
// ============================================================

function doGet(e) {
  return HtmlService.createTemplateFromFile('WebApp')
    .evaluate()
    .setTitle('Mini-OMS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Include partial HTML files
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ============================================================
// RULE: Tất cả functions return {data, error}. KHÔNG throw raw.
// ============================================================

// ============================================================
// Settings
// ============================================================

/**
 * Setup working spreadsheet — clone source, lưu ID, rồi tự động init sheets.
 */
function setupWorkingSheet(urlOrId) {
  try {
    const sourceId = extractSpreadsheetId(urlOrId);
    const source   = SpreadsheetApp.openById(sourceId);
    const copyName = '[OMS-WORK] ' + source.getName();
    const copy     = source.copy(copyName);
    setSpreadsheetId(copy.getId());
    setSheetMode('clone');

    const initResult = initializeSheets();

    return {
      data: {
        id:               copy.getId(),
        url:              copy.getUrl(),
        name:             copy.getName(),
        mode:             'clone',
        sheetsInitialized: initResult.data ? initResult.data.sheets : []
      },
      error: null
    };
  } catch (e) {
    console.error('setupWorkingSheet:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Kết nối trực tiếp vào sheet đã tạo sẵn (không clone), rồi tự động init sheets.
 */
function setupDirectSheet(urlOrId) {
  try {
    const id = extractSpreadsheetId(urlOrId);
    const ss = SpreadsheetApp.openById(id);
    setSpreadsheetId(id);
    setSheetMode('direct');

    const initResult = initializeSheets();

    return {
      data: {
        id:               id,
        url:              ss.getUrl(),
        name:             ss.getName(),
        mode:             'direct',
        sheetsInitialized: initResult.data ? initResult.data.sheets : []
      },
      error: null
    };
  } catch (e) {
    console.error('setupDirectSheet:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Tự động tạo / reset 6 sheets theo schema chuẩn.
 * — Xóa data rows (giữ header nếu đã đúng), hoặc tạo mới nếu chưa có.
 * — Gọi tự động sau setupWorkingSheet / setupDirectSheet.
 * Return: { data: { sheets: [{name, status, rows}] }, error }
 */
function initializeSheets() {
  try {
    const ss = getSpreadsheet();
    const results = [];

    // Định nghĩa schema của 6 sheets
    const SCHEMA = [
      {
        name: SHEET_NAMES.CONFIG_BRAND,
        headers: ['Brand_Code','Brand_Name','Partner_Code','Ma_Kho','BizType','Active','OR_Defaults'],
        seedRows: [
          ['ALL','Allship — Dao cat','ALLSHIP','ALLDN','B2C','YES',JSON.stringify({warehouseCode:'ALLDN',bizType:'B2C',orderType:'Order',requireDoc:'NO',goodsStatus:'NEW',pickupAtWH:'YES',needPacking:'YES',shippingPackage:'STD',priority:'1',payerCode:'1',salesChannel:''})],
          ['ZPT','Zapati — Dep da','ZAPATI','ZPTDN','B2C','YES',JSON.stringify({warehouseCode:'ZPTDN',bizType:'B2C',orderType:'Order',requireDoc:'NO',goodsStatus:'NEW',pickupAtWH:'YES',needPacking:'YES',shippingPackage:'STD',priority:'1',payerCode:'1',salesChannel:''})]
        ]
      },
      {
        name: SHEET_NAMES.CONFIG_MAPPING,
        headers: ['Brand_Code','Profile_Name','Version','Source_Column','Target_Column','Transform','Required','Default'],
        seedRows: [
          // ALL — Allship LadiPage
          ['ALL','LadiPage',1,'Địa chỉ','Địa chỉ giao hàng','address_parse','YES',''],
          ['ALL','LadiPage',1,'Tên','Người mua','none','YES',''],
          ['ALL','LadiPage',1,'SĐT','Điện thoại','phone_normalize','YES',''],
          ['ALL','LadiPage',1,'Sản phẩm','_product_text','product_parse','YES',''],
          ['ALL','LadiPage',1,'Loại','_product_type','sku_resolve','NO',''],
          // ZPT — Zapati LadiPage
          ['ZPT','LadiPage',1,'Tên','Người mua','none','YES',''],
          ['ZPT','LadiPage',1,'SĐT','Điện thoại','phone_normalize','YES',''],
          ['ZPT','LadiPage',1,'Địa chỉ','Địa chỉ giao hàng','address_parse','YES',''],
          ['ZPT','LadiPage',1,'Sản phẩm','_product_text','product_parse','YES',''],
          ['ZPT','LadiPage',1,'Màu sắc','_colorInput','none','NO',''],
          ['ZPT','LadiPage',1,'Size','_sizeInput','none','NO',''],
          // ZPT — Zapati (TikTok/native form)
          ['ZPT','Zapati',1,'Họ và tên','Người mua','none','YES',''],
          ['ZPT','Zapati',1,'Số điện thoại','Điện thoại','phone_normalize','YES',''],
          ['ZPT','Zapati',1,'Địa chỉ nhận hàng','Địa chỉ giao hàng','address_parse','YES',''],
          ['ZPT','Zapati',1,'Sản phẩm đặt mua','_product_text','product_parse','YES',''],
          ['ZPT','Zapati',1,'Màu','_colorInput','none','NO',''],
          ['ZPT','Zapati',1,'Cỡ giày','_sizeInput','none','NO','']
        ]
      },
      {
        name: SHEET_NAMES.MASTER_PRODUCT,
        headers: ['Brand_Code','SKU','Product_Name','Keywords','Color_Keywords','Model_Code','Size','Price'],
        seedRows: [
          // Allship — 4 SKU
          ['ALL','AS5018OR','Dao cắt băng keo 2inch màu Cam','5018,dao cat,2 inch','cam,orange,OR','5018','',35000],
          ['ALL','AS5018BL','Dao cắt băng keo 2inch màu Xanh','5018,dao cat,2 inch','xanh,blue,xanh duong,BL','5018','',35000],
          ['ALL','AS6018OR','Dao cắt băng keo 2.5inch màu Cam','6018,dao cat,2.5 inch','cam,orange,OR','6018','',40000],
          ['ALL','AS6018BL','Dao cắt băng keo 2.5inch màu Xanh','6018,dao cat,2.5 inch','xanh,blue,xanh duong,BL','6018','',40000]
        ]
      },
      {
        name: SHEET_NAMES.MASTER_LOCATION,
        headers: ['WardCode','WardName','DistrictCode','DistrictName','ProvinceCode','ProvinceName'],
        seedRows: []
      },
      {
        name: SHEET_NAMES.DATA_LEADS,
        headers: [
          '_ID','_Brand','_Profile','_ProfileVersion','_BatchId',
          '_Status','_Sale','_FailReason','_FailNote','_PackingNote',
          '_StatusLog','_LastCallAt','_ImportedAt','_Exported','_Extra',
          '_Fingerprint','_Source',
          '_sku','_modelCode','_colorCode','_size',
          '_qty','_qtyPaid','_qtyFree','_cod','_freeship','_skuNote',
          '_street','_ward','_wardCode','_district','_districtCode',
          '_province','_provinceCode','_addressConfidence',
          'Người mua','Điện thoại','Địa chỉ giao hàng','_product_text','_product_type'
        ],
        seedRows: []
      },
      {
        name: SHEET_NAMES.DATA_ORDERS,
        headers: [
          'Mã OR đối tác','Ngày OR','Mã đối tác','SKU (Barcode)','Mã SKU đối tác',
          'ĐVT','Số lượng','Kênh bán hàng','Yêu cầu chứng từ','Loại',
          'Mã kho','BizType','Branchcode','AdressCode',
          'Người mua','Điện thoại','Email',
          'Địa chỉ giao hàng','Tên phường/xã','Tên quận/huyện','Tên tỉnh/TP',
          'Địa chỉ','Quận/huyện','Phường/xã',
          'Mã Tình trạng hàng hóa','Lấy hàng tại kho',
          'Ghi chú','Ghi chú SKU','Ghi chú đóng gói',
          'Giá','Giảm Giá','Thu hộ','Khai giá','Cần Đóng Gói',
          'Mã gói vận chuyển','Số xe','Số container',
          'Độ ưu tiên','Mã tham chiếu','Tài xế','Người trả cước',
          'Mã quốc gia',
          'HĐĐT - Tên người mua hàng','Tên đơn vị','Mã số thuế',
          'CCCD | Hộ chiếu','Loại khách hàng',
          'HĐĐT - Địa chỉ','HĐĐT - Số điện thoại','HĐĐT - Email',
          'Tên ngân hàng','Số tài khoản Ngân hàng'
        ],
        seedRows: []
      },
      // Phase 3 — Multi-source registry
      {
        name: SHEET_NAMES.CONFIG_SOURCE,
        headers: ['Source_ID','Brand_Code','Source_Name','Sheet_ID','Sheet_Tab','Profile_Name','Active','Last_Sync_At','Status','Error_Msg','Row_Count'],
        seedRows: []
      },
      // Config_Shipping
      {
        name: SHEET_NAMES.CONFIG_SHIPPING,
        headers: ['_ID','Code','Name','Active'],
        seedRows: [
          [Utilities.getUuid(), 'ALL-SPX-13K', 'SPX-13K - Shopee Express 13K', 'YES'],
          [Utilities.getUuid(), 'ALL-GHTK2025', 'GHTK2025', 'YES'],
          [Utilities.getUuid(), 'ALL-JT10KG35', 'JT10KG35', 'YES']
        ]
      }
    ];

    SCHEMA.forEach(({ name, headers, seedRows }) => {
      try {
        let sheet = ss.getSheetByName(name);

        if (!sheet) {
          // Tạo mới
          sheet = ss.insertSheet(name);
          sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

          // Style header row
          const headerRange = sheet.getRange(1, 1, 1, headers.length);
          headerRange.setFontWeight('bold');
          headerRange.setBackground('#F3F4F6');
          headerRange.setFontSize(11);
          sheet.setFrozenRows(1);

          if (seedRows.length > 0) {
            sheet.getRange(2, 1, seedRows.length, headers.length).setValues(seedRows);
          }

          results.push({ name, status: 'created', rows: seedRows.length });
        } else {
          // Reset: xóa data rows, giữ header
          const lastRow = sheet.getLastRow();
          if (lastRow > 1) {
            sheet.deleteRows(2, lastRow - 1);
          }

          // Đảm bảo headers đúng
          const lastCol = sheet.getLastColumn();
          if (lastCol === 0) {
            // Sheet trống hoàn toàn — ghi headers mới
            sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            const headerRange = sheet.getRange(1, 1, 1, headers.length);
            headerRange.setFontWeight('bold');
            headerRange.setBackground('#F3F4F6');
            headerRange.setFontSize(11);
            sheet.setFrozenRows(1);
          } else {
            const existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
            const headersMatch = headers.every((h, i) => existingHeaders[i] === h);
            if (!headersMatch) {
              sheet.clearContents();
              sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
              const headerRange = sheet.getRange(1, 1, 1, headers.length);
              headerRange.setFontWeight('bold');
              headerRange.setBackground('#F3F4F6');
              headerRange.setFontSize(11);
              sheet.setFrozenRows(1);
            }
          }

          if (seedRows.length > 0) {
            sheet.getRange(2, 1, seedRows.length, headers.length).setValues(seedRows);
          }

          results.push({ name, status: 'reset', rows: seedRows.length });
        }

        // Auto-resize columns
        try { sheet.autoResizeColumns(1, headers.length); } catch (_) {}

      } catch (sheetErr) {
        console.error('initializeSheets — sheet [' + name + ']:', sheetErr);
        results.push({ name, status: 'error', error: sheetErr.message });
      }
    });

    // Xóa sheet mặc định "Sheet1" nếu còn tồn tại
    const defaultSheet = ss.getSheetByName('Sheet1');
    if (defaultSheet && ss.getNumSheets() > SCHEMA.length) {
      try { ss.deleteSheet(defaultSheet); } catch (_) {}
    }

    // Seed Zapati D005 variants if Master_Product still has only Allship rows
    try {
      const mpSheet = ss.getSheetByName(SHEET_NAMES.MASTER_PRODUCT);
      if (mpSheet) {
        const mpData = mpSheet.getDataRange().getValues();
        const hasZpt = mpData.slice(1).some(r => r[0] === 'ZPT');
        if (!hasZpt) {
          const zapatiRows = _buildZapatiD005Rows();
          if (zapatiRows.length > 0) {
            mpSheet.getRange(mpSheet.getLastRow() + 1, 1, zapatiRows.length, 8).setValues(zapatiRows);
            results.push({ name: SHEET_NAMES.MASTER_PRODUCT + '_ZPT', status: 'seeded', rows: zapatiRows.length });
          }
        }
      }
    } catch (seedErr) {
      console.warn('initializeSheets — Zapati seed:', seedErr.message);
    }

    // Run migrations (non-destructive column additions)
    try { migrateConfigBrand(ss); } catch (mErr) { console.warn('migrateConfigBrand:', mErr.message); }

    return { data: { sheets: results }, error: null };
  } catch (e) {
    console.error('initializeSheets:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Migration: Add OR_Defaults column to Config_Brand if not present.
 * Safe to run multiple times (idempotent). Does NOT reset existing data.
 */
function migrateConfigBrand(ss) {
  const sheet = (ss || getSpreadsheet()).getSheetByName(SHEET_NAMES.CONFIG_BRAND);
  if (!sheet) return;
  const data = sheet.getDataRange().getValues();
  if (data.length < 1) return;
  const headers = data[0];
  
  // Check if OR_Defaults column already exists
  if (headers.includes('OR_Defaults')) return;
  
  // Add header
  const newColIdx = headers.length + 1; // 1-based
  sheet.getRange(1, newColIdx).setValue('OR_Defaults');
  sheet.getRange(1, newColIdx).setFontWeight('bold').setBackground('#F3F4F6').setFontSize(11);
  
  // Build defaults for each existing brand row
  const maKhoIdx  = headers.indexOf('Ma_Kho');
  const bizIdx    = headers.indexOf('BizType');
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row[0]) continue; // skip blank rows
    const maKho   = row[maKhoIdx]  || 'KQ7';
    const bizType = row[bizIdx]    || 'B2C';
    const defaults = JSON.stringify({
      warehouseCode: maKho, bizType, orderType: 'Order',
      requireDoc: 'NO', goodsStatus: 'NEW', pickupAtWH: 'YES', needPacking: 'YES',
      shippingPackage: 'STD', priority: '1', payerCode: '1', salesChannel: ''
    });
    sheet.getRange(i + 1, newColIdx).setValue(defaults);
  }
  console.log('migrateConfigBrand: added OR_Defaults column, updated ' + (data.length - 1) + ' rows');
}

/**
 * Lấy settings hiện tại
 */
function getSettings() {
  try {
    const sheetInfo = getSheetInfo();
    return {
      data: {
        spreadsheetId:   sheetInfo ? sheetInfo.id   : null,
        spreadsheetName: sheetInfo ? sheetInfo.name : null,
        spreadsheetUrl:  sheetInfo ? sheetInfo.url  : null,
        sheetMode:       sheetInfo ? sheetInfo.mode : null,
        userRole:        getUserRole()
      },
      error: null
    };
  } catch (e) {
    console.error('getSettings:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Brands & Profiles
// ============================================================

function getBrands(includeInactive) {
  try {
    const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_BRAND);
    const brands = rows
      .filter(r => includeInactive || r['Active'] === 'YES' || r['Active'] === true)
      .map(r => {
        let orDefaults = {};
        try { orDefaults = JSON.parse(r['OR_Defaults'] || '{}'); } catch(_) {}
        return {
          brandCode:   r['Brand_Code'],
          brandName:   r['Brand_Name'],
          partnerCode: r['Partner_Code'],
          maKho:       r['Ma_Kho'],
          bizType:     r['BizType'],
          active:      r['Active'] === 'YES',
          orDefaults
        };
      });
    return { data: brands, error: null };
  } catch (e) {
    console.error('getBrands:', e);
    return { data: null, error: e.message };
  }
}

/** Thêm brand mới */
function addBrand(params) {
  try {
    const { code, name, partnerCode = '', maKho = '', bizType = 'B2C', orDefaults = {} } = params || {};
    if (!code) throw new Error('Brand_Code bắt buộc');
    if (!/^[A-Z0-9]+$/.test(code)) throw new Error('Brand_Code phải uppercase, không dấu, không space');
    const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_BRAND);
    if (rows.some(r => r['Brand_Code'] === code)) throw new Error('Brand_Code đã tồn tại: ' + code);
    const defaults = Object.assign({ warehouseCode: maKho || 'KQ7', bizType, orderType: 'Order',
      requireDoc: 'NO', goodsStatus: 'NEW', pickupAtWH: 'YES', needPacking: 'YES',
      shippingPackage: 'STD', priority: '1', payerCode: '1', salesChannel: '' }, orDefaults);
    appendRows(SHEET_NAMES.CONFIG_BRAND, [[code, name || code, partnerCode, maKho, bizType, 'YES', JSON.stringify(defaults)]]);
    return { data: { brandCode: code, active: true }, error: null };
  } catch (e) {
    console.error('addBrand:', e);
    return { data: null, error: e.message };
  }
}

/** Cập nhật thông tin brand */
function updateBrand(params) {
  try {
    const { code, name, partnerCode, maKho, bizType, orDefaults } = params || {};
    if (!code) throw new Error('Brand_Code bắt buộc');
    const sheet = getSheet(SHEET_NAMES.CONFIG_BRAND);
    const data  = sheet.getDataRange().getValues();
    const headers = data[0];
    const rowIdx = data.findIndex((r, i) => i > 0 && r[headers.indexOf('Brand_Code')] === code);
    if (rowIdx < 0) throw new Error('Không tìm thấy brand: ' + code);
    const row = rowIdx + 1; // 1-based
    if (name !== undefined)        sheet.getRange(row, headers.indexOf('Brand_Name') + 1).setValue(name);
    if (partnerCode !== undefined) sheet.getRange(row, headers.indexOf('Partner_Code') + 1).setValue(partnerCode);
    if (maKho !== undefined)       sheet.getRange(row, headers.indexOf('Ma_Kho') + 1).setValue(maKho);
    if (bizType !== undefined)     sheet.getRange(row, headers.indexOf('BizType') + 1).setValue(bizType);
    if (orDefaults !== undefined) {
      const colIdx = headers.indexOf('OR_Defaults');
      if (colIdx >= 0) sheet.getRange(row, colIdx + 1).setValue(JSON.stringify(orDefaults));
    }
    return { data: { brandCode: code }, error: null };
  } catch (e) {
    console.error('updateBrand:', e);
    return { data: null, error: e.message };
  }
}

/** Toggle Active YES/NO cho brand. Disable → leads cũ giữ nguyên, chỉ ẩn khỏi Leads view */
function toggleBrand(brandCode) {
  try {
    const sheet = getSheet(SHEET_NAMES.CONFIG_BRAND);
    const data  = sheet.getDataRange().getValues();
    const headers = data[0];
    const codeIdx   = headers.indexOf('Brand_Code');
    const activeIdx = headers.indexOf('Active');
    const rowIdx = data.findIndex((r, i) => i > 0 && r[codeIdx] === brandCode);
    if (rowIdx < 0) throw new Error('Không tìm thấy brand: ' + brandCode);
    const cur = data[rowIdx][activeIdx];
    const next = cur === 'YES' ? 'NO' : 'YES';
    sheet.getRange(rowIdx + 1, activeIdx + 1).setValue(next);
    return { data: { brandCode, active: next === 'YES' }, error: null };
  } catch (e) {
    console.error('toggleBrand:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Shipping Packages (Mã gói vận chuyển)
// ============================================================

function getShippingPackages(includeInactive) {
  try {
    const ss = getSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAMES.CONFIG_SHIPPING);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAMES.CONFIG_SHIPPING);
      sheet.appendRow(['_ID','Code','Name','Active']);
      sheet.getRange(2, 1, 3, 4).setValues([
        [Utilities.getUuid(), 'ALL-SPX-13K', 'SPX-13K - Shopee Express 13K', 'YES'],
        [Utilities.getUuid(), 'ALL-GHTK2025', 'GHTK2025', 'YES'],
        [Utilities.getUuid(), 'ALL-JT10KG35', 'JT10KG35', 'YES']
      ]);
    }
    const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_SHIPPING);
    const pkgs = rows
      .filter(r => includeInactive || r['Active'] === 'YES' || r['Active'] === true)
      .map(r => ({
        id:     r['_ID'],
        code:   r['Code'],
        name:   r['Name'],
        active: r['Active'] === 'YES'
      }));
    return { data: pkgs, error: null };
  } catch (e) {
    console.error('getShippingPackages:', e);
    return { data: null, error: e.message };
  }
}

function saveShippingPackage(params) {
  try {
    const { id, code, name } = params || {};
    if (!code) throw new Error('Code bắt buộc');
    const sheet = getSheet(SHEET_NAMES.CONFIG_SHIPPING);
    const data  = sheet.getDataRange().getValues();
    const headers = data[0];
    
    // Check trùng code
    const codeIdx = headers.indexOf('Code');
    const existingIdx = data.findIndex((r, i) => i > 0 && r[codeIdx] === code && r[headers.indexOf('_ID')] !== id);
    if (existingIdx >= 0) throw new Error('Mã Code đã tồn tại!');

    if (id) {
      // Update
      const rowIdx = data.findIndex((r, i) => i > 0 && r[headers.indexOf('_ID')] === id);
      if (rowIdx < 0) throw new Error('Không tìm thấy package: ' + id);
      const row = rowIdx + 1; // 1-based
      sheet.getRange(row, codeIdx + 1).setValue(code);
      if (name !== undefined) sheet.getRange(row, headers.indexOf('Name') + 1).setValue(name);
      return { data: { id, code }, error: null };
    } else {
      // Insert
      const newId = Utilities.getUuid();
      appendRows(SHEET_NAMES.CONFIG_SHIPPING, [[newId, code, name || code, 'YES']]);
      return { data: { id: newId, code }, error: null };
    }
  } catch (e) {
    console.error('saveShippingPackage:', e);
    return { data: null, error: e.message };
  }
}

function deleteShippingPackage(id) {
  try {
    if (!id) throw new Error('ID bắt buộc');
    const sheet = getSheet(SHEET_NAMES.CONFIG_SHIPPING);
    const data  = sheet.getDataRange().getValues();
    const headers = data[0];
    const rowIdx = data.findIndex((r, i) => i > 0 && r[headers.indexOf('_ID')] === id);
    if (rowIdx < 0) throw new Error('Không tìm thấy package: ' + id);
    sheet.deleteRow(rowIdx + 1);
    return { data: { id }, error: null };
  } catch (e) {
    console.error('deleteShippingPackage:', e);
    return { data: null, error: e.message };
  }
}

function toggleShippingPackage(id) {
  try {
    if (!id) throw new Error('ID bắt buộc');
    const sheet = getSheet(SHEET_NAMES.CONFIG_SHIPPING);
    const data  = sheet.getDataRange().getValues();
    const headers = data[0];
    const rowIdx = data.findIndex((r, i) => i > 0 && r[headers.indexOf('_ID')] === id);
    if (rowIdx < 0) throw new Error('Không tìm thấy package: ' + id);
    
    const activeIdx = headers.indexOf('Active');
    const current = data[rowIdx][activeIdx];
    const next = current === 'YES' ? 'NO' : 'YES';
    
    sheet.getRange(rowIdx + 1, activeIdx + 1).setValue(next);
    return { data: { id, active: next === 'YES' }, error: null };
  } catch (e) {
    console.error('toggleShippingPackage:', e);
    return { data: null, error: e.message };
  }
}

// getProfiles → xem phiên bản chính ở cuối file (Phase 3 section)

// ============================================================
// Import
// ============================================================

function detectSchemaDiffFn(params) {
  try {
    const { brandCode, profileName, csvText } = params;
    const { headers } = parseCsvText(csvText);
    const diff = detectSchemaDiff(brandCode, profileName, headers);
    return { data: diff, error: null };
  } catch (e) {
    console.error('detectSchemaDiff:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Import batch leads từ CSV text.
 * Params: {csvText, brandCode, profileName}
 */
function importLeadsBatch(params) {
  try {
    const { csvText, brandCode, profileName } = params;
    if (!csvText) throw new Error('csvText trống');
    if (!brandCode) throw new Error('brandCode trống');
    if (!profileName) throw new Error('profileName trống');

    const { headers, rows } = parseCsvText(csvText);
    if (rows.length === 0) throw new Error('Không có dữ liệu trong file CSV');
    if (rows.length > 500) throw new Error('Giới hạn 500 rows/lần import');

    // Kiểm tra schema diff — BLOCK nếu removed > 0
    const diff = detectSchemaDiff(brandCode, profileName, headers);
    if (diff.removed.length > 0) {
      throw new Error('BLOCK: Thiếu cột bắt buộc: ' + diff.removed.join(', ') + '. Kiểm tra lại file CSV hoặc cập nhật mapping.');
    }

    const batchId = `${brandCode}_${profileName}_${Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', "yyyyMMdd'T'HHmmss")}`;
    const user    = getCurrentUser();
    const now     = nowVN();

    // Reset product cache trước batch
    _productCache = {};

    // Get mapping version
    const mappingRows = readSheetAsObjects(SHEET_NAMES.CONFIG_MAPPING).rows.filter(
      r => r['Brand_Code'] === brandCode && r['Profile_Name'] === profileName
    );
    const profileVersion = Math.max(...mappingRows.map(r => Number(r['Version']) || 1), 1);

    // Prepare Data_Leads sheet — ensure headers exist
    const leadsSheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const leadsData  = leadsSheet.getDataRange().getValues();
    let leadsHeaders;

    if (leadsData.length === 0 || (leadsData.length === 1 && leadsData[0].every(v => !v))) {
      // Sheet trống — khởi tạo headers
      leadsHeaders = buildLeadsHeaders(headers);
      leadsSheet.getRange(1, 1, 1, leadsHeaders.length).setValues([leadsHeaders]);
    } else {
      leadsHeaders = leadsData[0];
    }

    // Process each row
    const allWarnings = [];
    const newRows = [];

    // Load địa chỉ 1 lần — tránh gọi nhiều lần trong loop
    const locationData = getMasterLocation();
    const hasLocations = locationData && locationData.length > 0;

    rows.forEach((rawRow, idx) => {
      const { mapped, extra, warnings } = applyMapping(headers, rawRow, brandCode, profileName);

      if (warnings.length > 0) {
        allWarnings.push({ row: idx + 1, warnings });
      }

      // Build leads row array
      const id = `LEAD_${Date.now()}_${idx}`;
      const statusLog = JSON.stringify([{ status: STATUS_CODES.NEW, by: user, at: now, note: '' }]);

      const leadObj = {
        '_ID':              id,
        '_Brand':           brandCode,
        '_Profile':         profileName,
        '_ProfileVersion':  profileVersion,
        '_BatchId':         batchId,
        '_Status':          STATUS_CODES.NEW,
        '_Sale':            '',
        '_FailReason':      '',
        '_FailNote':        '',
        '_PackingNote':     mapped['_PackingNote'] || '',
        '_StatusLog':       statusLog,
        '_LastCallAt':      '',
        '_ImportedAt':      now,
        '_Exported':        '',
        '_Extra':           JSON.stringify(extra),
        '_sku':             mapped['_sku']       || '',
        '_modelCode':       mapped['_modelCode'] || '',
        '_colorCode':       mapped['_colorCode'] || '',
        '_size':            mapped['_size']      || '',
        '_qty':             mapped['_qty']       || 1,
        '_qtyPaid':         mapped['_qtyPaid']   || 1,
        '_qtyFree':         mapped['_qtyFree']   || 0,
        '_cod':             mapped['_cod']       || '',
        '_freeship':        mapped['_freeship']  || 'FALSE',
        '_skuNote':         mapped['_skuNote']   || '',
        '_street':          mapped['_street']    || '',
        '_ward':            mapped['_ward']      || '',
        '_wardCode':        mapped['_wardCode']  || '',
        '_district':        mapped['_district']  || '',
        '_districtCode':    mapped['_districtCode'] || '',
        '_province':        mapped['_province']  || '',
        '_provinceCode':    mapped['_provinceCode'] || '',
        '_addressConfidence': mapped['_addressConfidence'] || 'NONE',
        // Source columns
        'Người mua':        mapped['Người mua']          || rawRow['Tên'] || '',
        'Điện thoại':       mapped['Điện thoại']         || '',
        'Địa chỉ giao hàng': mapped['Địa chỉ giao hàng'] || rawRow['Địa chỉ'] || '',
        '_product_text':    mapped['_product_text']      || '',
        '_product_type':    mapped['_product_type']      || rawRow['Loại'] || ''
      };

      // Parse địa chỉ từ "Địa chỉ giao hàng" → _ward, _district, _province
      const rawAddress = leadObj['Địa chỉ giao hàng'] || '';
      if (rawAddress && hasLocations) {
        try {
          const parsed = parseAddress(rawAddress, locationData);
          if (parsed.confidence !== 'NONE') {
            leadObj['_street']           = parsed.street        || leadObj['_street'];
            leadObj['_ward']             = parsed.ward          || '';
            leadObj['_wardCode']         = parsed.wardCode      || '';
            leadObj['_district']         = parsed.district      || '';
            leadObj['_districtCode']     = parsed.districtCode  || '';
            leadObj['_province']         = parsed.province      || '';
            leadObj['_provinceCode']     = parsed.provinceCode  || '';
            leadObj['_addressConfidence']= parsed.confidence;
          }
        } catch (_) {}
      }

      // Ensure all leadsHeader columns exist
      const rowArray = leadsHeaders.map(h => {
        const v = leadObj[h];
        return v !== undefined ? v : '';
      });
      newRows.push(rowArray);
    });

    // Batch write
    if (newRows.length > 0) {
      appendRows(SHEET_NAMES.DATA_LEADS, newRows);
    }

    return {
      data: { count: newRows.length, batchId, warnings: allWarnings },
      error: null
    };
  } catch (e) {
    console.error('importLeadsBatch:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Leads CRUD
// ============================================================

/**
 * Lấy leads có filter + pagination
 * Params: {brandCode, status?, search?, page?, pageSize?}
 */
function getLeadsPage(params) {
  try {
    const {
      brandCode,
      status   = null,
      search   = '',
      page     = 1,
      pageSize = 100,
      sortBy   = '_ImportedAt',
      sortDir  = 'desc'
    } = params || {};

    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 2) return { data: { data: [], headers: [], total: 0, page: 1 }, error: null };

    const headers  = data[0];
    const brandIdx = headers.indexOf('_Brand');
    const statusIdx = headers.indexOf('_Status');
    const activeIdx = headers.indexOf('Active');
    const nameIdx  = headers.indexOf('Người mua');
    const phoneIdx = headers.indexOf('Điện thoại');
    const sortIdx  = headers.indexOf(sortBy);

    const searchLower = search ? search.toLowerCase() : '';

    // Filter: inactive brands → không hiển trong leads, nhưng vẫn hiển trong Orders
    // NOTE: brandCode = null/''/undefined → show all active brands
    let activeBrands = null;
    if (brandCode) {
      // Specific brand selected → show only that brand (even if inactive)
      activeBrands = new Set([brandCode]);
    } else {
      // No brand filter → show all active brands
      try {
        const { rows: bRows } = readSheetAsObjects(SHEET_NAMES.CONFIG_BRAND);
        activeBrands = new Set(bRows.filter(r => r['Active'] === 'YES').map(r => r['Brand_Code']));
      } catch (_) {}
    }

    let rows = data.slice(1).filter(row => {
      const bc = String(row[brandIdx] || '');
      // Brand filter (with disabled brand hiding)
      if (activeBrands && !activeBrands.has(bc)) return false;
      // Status filter
      if (status && String(row[statusIdx] || '') !== status) return false;
      // Search filter (tên + SĐT)
      if (searchLower) {
        const name  = String(row[nameIdx]  || '').toLowerCase();
        const phone = String(row[phoneIdx] || '').toLowerCase();
        if (!name.includes(searchLower) && !phone.includes(searchLower)) return false;
      }
      return true;
    });

    // Sort
    if (sortIdx >= 0) {
      rows.sort((a, b) => {
        const av = a[sortIdx], bv = b[sortIdx];
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    const total = rows.length;
    const start = (page - 1) * pageSize;
    const paged = rows.slice(start, start + pageSize);

    const mapped = paged.map(row => rowToObj(headers, row));
    // Force clean serialization — avoid GAS google.script.run returning null
    const result = { data: { data: mapped, headers: headers.slice(), total, page }, error: null };
    return JSON.parse(JSON.stringify(result));
  } catch (e) {
    console.error('getLeadsPage:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Lấy 1 lead theo ID
 */
function getLeadById(leadId) {
  try {
    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 2) throw new Error('Không có dữ liệu');

    const headers = data[0];
    const idIdx   = headers.indexOf('_ID');

    const row = data.slice(1).find(r => String(r[idIdx] || '') === leadId);
    if (!row) throw new Error('Không tìm thấy lead: ' + leadId);

    return JSON.parse(JSON.stringify({ data: { lead: rowToObj(headers, row), headers: headers.slice() }, error: null }));
  } catch (e) {
    console.error('getLeadById:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Update lead status + related fields
 * Params: {leadId, status, failReason?, failNote?, packingNote?, colorCode?, qty?, phone?}
 */
function updateLeadStatus(params) {
  try {
    const {
      leadId,
      status,
      failReason  = '',
      failNote    = '',
      packingNote = '',
      colorCode   = '',
      qty         = null,
      phone       = ''
    } = params || {};

    if (!leadId) throw new Error('leadId bắt buộc');
    if (!status) throw new Error('status bắt buộc');

    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 2) throw new Error('Không có dữ liệu');

    const headers   = data[0];
    const idIdx     = headers.indexOf('_ID');
    const statusIdx = headers.indexOf('_Status');

    let rowIndex = -1;
    let currentRow;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || '') === leadId) {
        rowIndex = i;
        currentRow = data[i];
        break;
      }
    }
    if (rowIndex < 0) throw new Error('Không tìm thấy lead: ' + leadId);

    const currentStatus = String(currentRow[statusIdx] || '');

    // Validate transition
    const allowed = VALID_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(status)) {
      throw new Error(`Không thể chuyển từ ${currentStatus} → ${status}`);
    }

    // Validate CONFIRMED
    if (status === STATUS_CODES.CONFIRMED) {
      const lead = rowToObj(headers, currentRow);
      // Merge overrides
      if (colorCode) lead['_colorCode'] = colorCode;
      if (qty)       lead['_qty'] = qty;
      if (phone)     lead['Điện thoại'] = phone;

      const validation = validateForConfirm(lead, getMasterProducts(lead['_Brand']));
      if (!validation.valid) {
        throw new Error('Không thể chốt đơn: ' + validation.errors.join('; '));
      }

      // Re-resolve SKU nếu colorCode mới
      if (colorCode && !lead['_sku']) {
        const products = getMasterProducts(lead['_Brand']);
        const resolved = resolveSKU({
          brandCode:      lead['_Brand'],
          modelCode:      lead['_modelCode'],
          colorCode:      colorCode,
          size:           lead['_size'],
          masterProducts: products
        });
        if (resolved) {
          setLeadField(sheet, rowIndex + 1, headers, '_sku', resolved.sku);
        }
      }
    }

    // Validate FAILED
    if (status === STATUS_CODES.FAILED) {
      if (!failReason) throw new Error('failReason bắt buộc khi FAILED');
      if (!FAIL_REASONS.includes(failReason)) throw new Error('failReason không hợp lệ');
      if (failReason === 'OTHER' && !failNote) throw new Error('failNote bắt buộc khi OTHER');
    }

    // Build updates
    const user = getCurrentUser();
    const now  = nowVN();

    // Append to StatusLog
    const statusLogIdx = headers.indexOf('_StatusLog');
    let statusLog = [];
    try {
      statusLog = JSON.parse(String(currentRow[statusLogIdx] || '[]'));
    } catch (_) { statusLog = []; }
    statusLog.push({ status, by: user, at: now, note: failReason || '' });

    const updates = {
      '_Status':      status,
      '_StatusLog':   JSON.stringify(statusLog),
      '_LastCallAt':  now
    };

    if (status === STATUS_CODES.FAILED) {
      updates['_FailReason'] = failReason;
      updates['_FailNote']   = failNote;
    }
    if (packingNote) updates['_PackingNote'] = packingNote;
    if (colorCode)   updates['_colorCode']   = colorCode;
    if (qty !== null) updates['_qty']         = qty;
    if (phone)       updates['Điện thoại']   = phone;

    // Apply all updates (batch by column)
    Object.entries(updates).forEach(([col, val]) => {
      const colIdx = headers.indexOf(col);
      if (colIdx >= 0) {
        sheet.getRange(rowIndex + 1, colIdx + 1).setValue(val);
      }
    });

    return { data: { leadId, newStatus: status }, error: null };
  } catch (e) {
    console.error('updateLeadStatus:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Update lead data overrides (colorCode, qty, etc) without changing status
 * Params: {leadId, colorCode?, qty?, phone?, packingNote?, province?, district?, ward?}
 */
function updateLeadData(params) {
  try {
    const { leadId, colorCode, qty, phone, packingNote, province, district, ward, address, _cod } = params || {};
    if (!leadId) throw new Error('leadId bắt buộc');

    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 2) throw new Error('Không có dữ liệu');

    const headers   = data[0];
    const idIdx     = headers.indexOf('_ID');

    let rowIndex = -1;
    let currentRow;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || '') === leadId) {
        rowIndex = i;
        currentRow = data[i];
        break;
      }
    }
    if (rowIndex < 0) throw new Error('Không tìm thấy lead: ' + leadId);

    const lead = rowToObj(headers, currentRow);
    const updates = {};
    let resolvedSku = null;

    if (colorCode) {
      updates['_colorCode'] = colorCode;
      lead['_colorCode'] = colorCode;
      if (!lead['_sku']) {
        const products = getMasterProducts(lead['_Brand']);
        const resolved = resolveSKU({
          brandCode:      lead['_Brand'],
          modelCode:      lead['_modelCode'],
          colorCode:      colorCode,
          size:           lead['_size'],
          masterProducts: products
        });
        if (resolved && resolved.sku) {
          updates['_sku'] = resolved.sku;
          resolvedSku = resolved.sku;
        }
      }
    }
    if (qty !== undefined && qty !== null) updates['_qty'] = qty;
    if (phone) updates['Điện thoại'] = phone;
    if (packingNote !== undefined) updates['_PackingNote'] = packingNote;
    if (province !== undefined && province !== null) updates['_province'] = province;
    if (district !== undefined && district !== null) updates['_district'] = district;
    if (ward     !== undefined && ward     !== null) updates['_ward']     = ward;
    if (address  !== undefined && address  !== null) updates['Địa chỉ giao hàng'] = address;
    if (_cod     !== undefined && _cod     !== null) updates['_cod']      = _cod;

    Object.entries(updates).forEach(([col, val]) => {
      const colIdx = headers.indexOf(col);
      if (colIdx >= 0) sheet.getRange(rowIndex + 1, colIdx + 1).setValue(val);
    });

    return { data: { leadId, sku: resolvedSku }, error: null };
  } catch (e) {
    console.error('updateLeadData:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Export
// ============================================================

/**
 * Params: {leadIds[], brandCode, shippingPackageCode}
 */
function exportOrders(params) {
  try {
    const { leadIds, brandCode, shippingPackageCode } = params || {};
    if (!leadIds || leadIds.length === 0) throw new Error('Không có leads được chọn');
    if (!shippingPackageCode) throw new Error('Bắt buộc phải chọn Mã gói vận chuyển khi xuất đơn');
    // brandCode optional — ExportEngine will infer per-lead if absent

    const { excelData, exportedIds } = exportOrdersToExcel(leadIds, brandCode || null, shippingPackageCode);
    markAsExported(exportedIds);

    const label = brandCode || 'ALL';
    const filename = `${label}_export_${Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd_HHmmss')}.xlsx`;

    return {
      data: { excelData, filename, count: exportedIds.length },
      error: null
    };
  } catch (e) {
    console.error('exportOrders:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Location Data (for cascading address dropdowns)
// ============================================================

function getLocationList() {
  try {
    const cache = CacheService.getScriptCache();
    const CACHE_KEY = 'LOC_DATA_V2'; // V2: fix WardName/DistrictName header
    cache.remove('LOC_DATA'); // clear old key
    const cached = cache.get(CACHE_KEY);
    if (cached) return { data: JSON.parse(cached), error: null };

    const sheet = getSheet(SHEET_NAMES.MASTER_LOCATION);
    const rows  = sheet.getDataRange().getValues();
    if (rows.length < 2) throw new Error('Master_Location chưa có dữ liệu');

    // headers: WardCode, WardName, DistrictCode, DistrictName, ProvinceCode, ProvinceName
    // (importMasterLocation writes WardName/DistrictName; CSV source has Ward/District)
    const hdr = rows[0].map(h => String(h).trim());
    const wc  = hdr.indexOf('WardCode');
    const wn  = hdr.indexOf('WardName')  >= 0 ? hdr.indexOf('WardName')  : hdr.indexOf('Ward');
    const dc  = hdr.indexOf('DistrictCode');
    const dn  = hdr.indexOf('DistrictName') >= 0 ? hdr.indexOf('DistrictName') : hdr.indexOf('District');
    const pc  = hdr.indexOf('ProvinceCode');
    const pn  = hdr.indexOf('ProvinceName');

    const provinces = {};
    const districts = {};
    const wards = [];

    rows.slice(1).forEach(row => {
      const pCode = String(row[pc] || '').trim();
      const pName = String(row[pn] || '').trim();
      const dCode = String(row[dc] || '').trim();
      const dName = String(row[dn] || '').trim();
      const ward  = { code: String(row[wc]||'').trim(), name: String(row[wn]||'').trim(), districtCode: dCode };

      if (pCode && !provinces[pCode]) provinces[pCode] = pName;
      if (dCode && !districts[dCode]) districts[dCode] = { name: dName, provinceCode: pCode };
      if (ward.code) wards.push(ward);
    });

    const result = {
      provinces: Object.entries(provinces).map(([code,name]) => ({code,name})).sort((a,b)=>a.name.localeCompare(b.name,'vi')),
      districts: Object.entries(districts).map(([code,d]) => ({code, name:d.name, provinceCode:d.provinceCode})),
      wards
    };

    // Cache 6h (21600s), split if > 100KB
    try { cache.put(CACHE_KEY, JSON.stringify(result), 21600); } catch(_) {}

    return { data: result, error: null };
  } catch(e) {
    console.error('getLocationList:', e);
    return { data: null, error: e.message };
  }
}



function getDashboardStats(brandCode) {
  try {
    const stats = getDashboardStatsData(brandCode);
    return JSON.parse(JSON.stringify({ data: stats, error: null }));
  } catch (e) {
    console.error('getDashboardStats:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Master Products (for frontend)
// ============================================================

function getMasterProductsFn(brandCode) {
  try {
    const products = getMasterProducts(brandCode);
    return { data: products, error: null };
  } catch (e) {
    console.error('getMasterProducts:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Rollback batch (admin only)
// ============================================================

function rollbackBatch(batchId) {
  try {
    if (getUserRole() !== 'Admin') throw new Error('Chỉ Admin mới được rollback');

    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 2) return { data: { deleted: 0 }, error: null };

    const headers  = data[0];
    const batchIdx = headers.indexOf('_BatchId');

    // Collect row indices to delete (từ dưới lên để không lệch index)
    const toDelete = [];
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][batchIdx] || '') === batchId) {
        toDelete.unshift(i + 1); // 1-based, reversed
      }
    }

    toDelete.forEach(rowIdx => sheet.deleteRow(rowIdx));

    return { data: { deleted: toDelete.length }, error: null };
  } catch (e) {
    console.error('rollbackBatch:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Helpers
// ============================================================

function setLeadField(sheet, rowNum, headers, colName, value) {
  const colIdx = headers.indexOf(colName);
  if (colIdx >= 0) sheet.getRange(rowNum, colIdx + 1).setValue(value);
}

/**
 * Validate lead trước khi CONFIRMED
 */
function validateForConfirm(lead, masterProducts) {
  const errors = [];

  // 1. SKU
  const needsColor = hasColorVariants(lead['_modelCode'], lead['_Brand'], masterProducts);
  if (!lead['_sku']) {
    if (needsColor && !lead['_colorCode']) {
      errors.push('⚠️ Thiếu màu sắc');
    } else {
      errors.push('Không xác định được SKU');
    }
  }

  // 2. Điện thoại
  const phone = normalizePhone(String(lead['Điện thoại'] || ''));
  if (!phone) errors.push('Số điện thoại không hợp lệ');

  // 3. Province
  if (!lead['_province']) errors.push('Chưa có tỉnh/TP');

  // 4. District
  if (!lead['_district']) errors.push('Chưa có quận/huyện');

  // 5. COD
  if (lead['_cod'] === '' || lead['_cod'] === null || lead['_cod'] === undefined) {
    errors.push('Chưa có giá COD');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * User role từ PropertiesService (đơn giản)
 */
function getUserRole() {
  try {
    const email = getCurrentUser();
    const rolesJson = PropertiesService.getScriptProperties().getProperty('USER_ROLES');
    if (!rolesJson) return 'Sale'; // default
    const roles = JSON.parse(rolesJson);
    return roles[email] || 'Sale';
  } catch (_) {
    return 'Sale';
  }
}

/**
 * Build default Data_Leads header array
 */
function buildLeadsHeaders(csvHeaders) {
  const systemCols = [
    '_ID', '_Brand', '_Profile', '_ProfileVersion', '_BatchId',
    '_Status', '_Sale', '_FailReason', '_FailNote', '_PackingNote',
    '_StatusLog', '_LastCallAt', '_ImportedAt', '_Exported', '_Extra',
    '_sku', '_modelCode', '_colorCode', '_size',
    '_qty', '_qtyPaid', '_qtyFree', '_cod', '_freeship', '_skuNote',
    '_street', '_ward', '_wardCode', '_district', '_districtCode',
    '_province', '_provinceCode', '_addressConfidence',
    'Người mua', 'Điện thoại', 'Địa chỉ giao hàng', '_product_text', '_product_type'
  ];
  // Append any CSV source cols not already in system list
  csvHeaders.forEach(h => {
    if (h && !systemCols.includes(h)) systemCols.push(h);
  });
  return systemCols;
}

// ============================================================
// Zapati D005 seed data builder
// ============================================================

function _buildZapatiD005Rows() {
  const COLORS = [
    { code: 'NV', name: 'Xanh Navy',  kw: 'xanh navy,navy,NV',           price: 269000 },
    { code: 'BK', name: 'Đen Trơn',   kw: 'den tron,den,black,BK',        price: 269000 },
    { code: 'BR', name: 'Nâu',        kw: 'nau,brown,BR',                  price: 289000 },
    { code: 'GY', name: 'Xám',        kw: 'xam,grey,gray,GY',              price: 269000 },
    { code: 'MB', name: 'Đen Nhám',   kw: 'den nham,matte black,nham,MB', price: 299000 },
    { code: 'CR', name: 'Cá Sấu',    kw: 'ca sau,crocodile,croc,CR',      price: 299000 }
  ];
  const SIZES = [35,36,37,38,39,40,41,42,43,44];
  const rows = [];
  COLORS.forEach(c => {
    SIZES.forEach(sz => {
      rows.push([
        'ZPT',
        `D005${c.code}${sz}`,
        `Dép da D005 ${c.name} size ${sz}`,
        'D005,dep da,zapati',
        c.kw,
        'D005',
        String(sz),
        c.price
      ]);
    });
  });
  return rows; // 60 rows
}

/**
 * Exposed: re-seed Zapati D005 vào Master_Product (Admin only)
 */
function seedData() {
  try {
    if (getUserRole() !== 'Admin') throw new Error('Chỉ Admin mới được seed data');
    const sheet = getSheet(SHEET_NAMES.MASTER_PRODUCT);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 1) throw new Error('Master_Product chưa có header. Chạy initializeSheets() trước.');

    const headers  = data[0] || [];
    const brandIdx = headers.indexOf('Brand_Code');

    // Remove existing ZPT rows (từ dưới lên)
    const toDelete = [];
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][brandIdx] || '') === 'ZPT') toDelete.push(i + 1);
    }
    toDelete.forEach(r => sheet.deleteRow(r));

    // Re-seed Zapati D005
    const zapatiRows = _buildZapatiD005Rows();
    sheet.getRange(sheet.getLastRow() + 1, 1, zapatiRows.length, 8).setValues(zapatiRows);

    return { data: { zpt: zapatiRows.length, deleted: toDelete.length }, error: null };
  } catch (e) {
    console.error('seedData:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Product Catalog CRUD (Phase 3)
// ============================================================

function getProducts(brandCode) {
  try {
    const { rows } = readSheetAsObjects(SHEET_NAMES.MASTER_PRODUCT);
    // brandCode luôn filter — 'ALL' là brand code thật của Allship
    const filtered = brandCode
      ? rows.filter(r => r['Brand_Code'] === brandCode)
      : rows;
    return { data: filtered, error: null };
  } catch (e) {
    console.error('getProducts:', e);
    return { data: null, error: e.message };
  }
}

function addProduct(params) {
  try {
    const { brandCode, sku, productName = '', keywords = '', colorKeywords = '', modelCode = '', size = '', price = 0 } = params || {};
    if (!brandCode || !sku) throw new Error('brandCode và sku bắt buộc');
    const { rows } = readSheetAsObjects(SHEET_NAMES.MASTER_PRODUCT);
    if (rows.some(r => r['Brand_Code'] === brandCode && r['SKU'] === sku)) {
      throw new Error('SKU đã tồn tại trong brand này: ' + sku);
    }
    appendRows(SHEET_NAMES.MASTER_PRODUCT, [[brandCode, sku, productName, keywords, colorKeywords, modelCode, String(size), Number(price)]]);
    return { data: { brandCode, sku }, error: null };
  } catch (e) {
    console.error('addProduct:', e);
    return { data: null, error: e.message };
  }
}

function importProducts(params) {
  try {
    const { brandCode, csvText } = params || {};
    if (!brandCode || !csvText) throw new Error('brandCode và csvText bắt buộc');
    const { headers: csvH, rows: csvRows } = parseCsvText(csvText);
    const fieldMap = {
      SKU: ['SKU', 'sku', 'Mã SKU'],
      Product_Name: ['Product_Name', 'Tên sản phẩm', 'productName'],
      Keywords: ['Keywords', 'keywords', 'Từ khóa'],
      Color_Keywords: ['Color_Keywords', 'colorKeywords', 'Màu'],
      Model_Code: ['Model_Code', 'modelCode', 'Model'],
      Size: ['Size', 'size', 'Cỡ'],
      Price: ['Price', 'price', 'Giá']
    };
    function findCol(fieldNames) { return fieldNames.find(f => csvH.includes(f)) || null; }
    const skuCol   = findCol(fieldMap.SKU);
    const nameCol  = findCol(fieldMap.Product_Name);
    const kwCol    = findCol(fieldMap.Keywords);
    const ckwCol   = findCol(fieldMap.Color_Keywords);
    const modelCol = findCol(fieldMap.Model_Code);
    const sizeCol  = findCol(fieldMap.Size);
    const priceCol = findCol(fieldMap.Price);
    if (!skuCol) throw new Error('Không tìm thấy cột SKU trong CSV');

    const newRows = csvRows.map(r => [
      brandCode,
      r[skuCol] || '',
      nameCol  ? r[nameCol]  : '',
      kwCol    ? r[kwCol]    : '',
      ckwCol   ? r[ckwCol]   : '',
      modelCol ? r[modelCol] : '',
      sizeCol  ? String(r[sizeCol]) : '',
      priceCol ? Number(String(r[priceCol]).replace(/[,.]/g, '')) || 0 : 0
    ]).filter(r => r[1]); // bỏ rows không có SKU

    if (newRows.length > 0) appendRows(SHEET_NAMES.MASTER_PRODUCT, newRows);
    return { data: { count: newRows.length }, error: null };
  } catch (e) {
    console.error('importProducts:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Mapping CRUD (Phase 3)
// ============================================================

/**
 * Trả danh sách profile names (distinct) cho 1 brand, kèm max version.
 * Frontend gọi: callGAS('getProfiles', brandCode)
 */
function getProfiles(brandCode) {
  try {
    const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_MAPPING);
    const filtered = brandCode ? rows.filter(r => r['Brand_Code'] === brandCode) : rows;
    // Group by Brand_Code + Profile_Name → max version
    const map = {};
    filtered.forEach(r => {
      const bc = r['Brand_Code'] || '';
      const pn = r['Profile_Name'];
      if (!pn) return;
      const key = bc + '|' + pn;
      const ver = Number(r['Version']) || 1;
      if (!map[key] || ver > map[key].version) map[key] = { brandCode: bc, profileName: pn, version: ver };
    });
    const result = Object.values(map);
    return { data: result, error: null };
  } catch (e) {
    console.error('getProfiles:', e);
    return { data: null, error: e.message };
  }
}

function getMappings(params) {
  try {
    const { brandCode, profileName } = params || {};
    const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_MAPPING);
    let filtered = rows;
    if (brandCode) filtered = filtered.filter(r => r['Brand_Code'] === brandCode);
    if (profileName) filtered = filtered.filter(r => r['Profile_Name'] === profileName);
    return { data: filtered, error: null };
  } catch (e) {
    console.error('getMappings:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Lưu toàn bộ mapping rows cho 1 brand+profile.
 * Xóa rows cũ, bump version, ghi lại.
 */
function saveMappings(params) {
  try {
    const { brandCode, profileName, rows: newMappingRows } = params || {};
    if (!brandCode || !profileName) throw new Error('brandCode và profileName bắt buộc');
    if (!Array.isArray(newMappingRows) || newMappingRows.length === 0) throw new Error('Cần ít nhất 1 mapping row');

    const sheet = getSheet(SHEET_NAMES.CONFIG_MAPPING);
    const data  = sheet.getDataRange().getValues();
    const headers = data[0];
    const bcIdx = headers.indexOf('Brand_Code');
    const pnIdx = headers.indexOf('Profile_Name');
    const verIdx = headers.indexOf('Version');

    // Tìm version hiện tại
    let curVersion = 0;
    const toDelete = [];
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][bcIdx] === brandCode && data[i][pnIdx] === profileName) {
        curVersion = Math.max(curVersion, Number(data[i][verIdx]) || 0);
        toDelete.push(i + 1); // 1-based
      }
    }
    toDelete.forEach(r => sheet.deleteRow(r));
    const newVersion = curVersion + 1;

    // Write new rows
    const sheetRows = newMappingRows.map(r => [
      brandCode,
      profileName,
      newVersion,
      r.sourceColumn || '',
      r.targetColumn || '',
      r.transform || 'none',
      r.required || 'NO',
      r.defaultValue || ''
    ]);
    if (sheetRows.length > 0) appendRows(SHEET_NAMES.CONFIG_MAPPING, sheetRows);
    return { data: { brandCode, profileName, version: newVersion, count: sheetRows.length }, error: null };
  } catch (e) {
    console.error('saveMappings:', e);
    return { data: null, error: e.message };
  }
}

function deleteProfile(params) {
  try {
    const { brandCode, profileName } = params || {};
    if (!brandCode || !profileName) throw new Error('brandCode và profileName bắt buộc');
    
    // Check if used in Config_Source
    const { rows: sourceRows } = readSheetAsObjects(SHEET_NAMES.CONFIG_SOURCE);
    const used = sourceRows.filter(r => r['Brand_Code'] === brandCode && r['Profile_Name'] === profileName);
    if (used.length > 0) throw new Error(`Không thể xoá. Profile đang được dùng bởi ${used.length} nguồn đồng bộ.`);

    const sheet = getSheet(SHEET_NAMES.CONFIG_MAPPING);
    const data = sheet.getDataRange().getValues();
    const bcIdx = data[0].indexOf('Brand_Code');
    const pnIdx = data[0].indexOf('Profile_Name');
    
    const toDelete = [];
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][bcIdx] === brandCode && data[i][pnIdx] === profileName) {
        toDelete.push(i + 1);
      }
    }
    toDelete.forEach(r => sheet.deleteRow(r));
    return { data: { deleted: toDelete.length }, error: null };
  } catch (e) {
    console.error('deleteProfile:', e);
    return { data: null, error: e.message };
  }
}

function renameProfile(params) {
  try {
    const { brandCode, oldName, newName } = params || {};
    if (!brandCode || !oldName || !newName) throw new Error('Thiếu tham số bắt buộc');

    // Rename in Config_Mapping
    const mapSheet = getSheet(SHEET_NAMES.CONFIG_MAPPING);
    const mapData = mapSheet.getDataRange().getValues();
    const mBcIdx = mapData[0].indexOf('Brand_Code');
    const mPnIdx = mapData[0].indexOf('Profile_Name');
    let mapUpdated = 0;
    for (let i = 1; i < mapData.length; i++) {
      if (mapData[i][mBcIdx] === brandCode && mapData[i][mPnIdx] === oldName) {
        mapSheet.getRange(i + 1, mPnIdx + 1).setValue(newName);
        mapUpdated++;
      }
    }

    // Rename in Config_Source
    const srcSheet = getSheet(SHEET_NAMES.CONFIG_SOURCE);
    const srcData = srcSheet.getDataRange().getValues();
    const sBcIdx = srcData[0].indexOf('Brand_Code');
    const sPnIdx = srcData[0].indexOf('Profile_Name');
    let srcUpdated = 0;
    for (let i = 1; i < srcData.length; i++) {
      if (srcData[i][sBcIdx] === brandCode && srcData[i][sPnIdx] === oldName) {
        srcSheet.getRange(i + 1, sPnIdx + 1).setValue(newName);
        srcUpdated++;
      }
    }

    return { data: { mapUpdated, srcUpdated }, error: null };
  } catch (e) {
    console.error('renameProfile:', e);
    return { data: null, error: e.message };
  }
}


// ============================================================
// SourceSync Proxy Functions (Phase 3) — delegate to SourceSync.gs
// ============================================================

function getSheetTabsFn(urlOrId)    { try { return getSheetTabs(urlOrId);     } catch(e) { return {data:null,error:e.message}; } }
function getSheetHeadersFn(params)  { try { return getSheetHeaders(params);   } catch(e) { return {data:null,error:e.message}; } }
function addSourceFn(params)        { try { return addSource(params);          } catch(e) { return {data:null,error:e.message}; } }
function getSourcesFn(brandCode)    { try { return getSources(brandCode);      } catch(e) { return {data:null,error:e.message}; } }
function toggleSourceFn(id)         { try { return toggleSource(id);           } catch(e) { return {data:null,error:e.message}; } }
function deleteSourceFn(id)         { try { return deleteSource(id);           } catch(e) { return {data:null,error:e.message}; } }
function previewSourceFn(params)    { try { return previewSource(params);      } catch(e) { return {data:null,error:e.message}; } }
function syncOneSourceFn(id)        { try { return syncOneSource(id);          } catch(e) { return {data:null,error:e.message}; } }
function installSyncTriggerFn()     { try { return installSyncTrigger();       } catch(e) { return {data:null,error:e.message}; } }
function removeSyncTriggerFn()      { try { return removeSyncTrigger();        } catch(e) { return {data:null,error:e.message}; } }
function getSyncTriggerStatusFn()   { try { return getSyncTriggerStatus();     } catch(e) { return {data:null,error:e.message}; } }
function migrateConfigBrandFn()     { try { migrateConfigBrand(); return {data:'ok',error:null}; } catch(e) { return {data:null,error:e.message}; } }

/**
 * Import Master_Location từ CSV text (Template_Import_OR quan huyen.csv)
 * Params: { csvText: string }
 * Return: { data: { count }, error }
 */
function importMasterLocation(params) {
  try {
    const { csvText } = params || {};
    if (!csvText) throw new Error('csvText trống');

    const { headers, rows } = parseCsvText(csvText);

    // Validate required columns
    const required = ['WardCode','Ward','DistrictCode','District','ProvinceCode','ProvinceName'];
    const missing = required.filter(c => !headers.includes(c));
    if (missing.length > 0) throw new Error('Thiếu cột: ' + missing.join(', '));

    const sheet = getSheet(SHEET_NAMES.MASTER_LOCATION);

    // Clear existing data (keep header)
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();

    // Write header nếu chưa có
    const currentHeader = sheet.getRange(1, 1, 1, 6).getValues()[0];
    if (!currentHeader[0]) {
      sheet.getRange(1, 1, 1, 6).setValues([['WardCode','WardName','DistrictCode','DistrictName','ProvinceCode','ProvinceName']]);
    }

    // Build rows — map CSV columns → sheet columns
    const wardIdx     = headers.indexOf('Ward');
    const wardCIdx    = headers.indexOf('WardCode');
    const distIdx     = headers.indexOf('District');
    const distCIdx    = headers.indexOf('DistrictCode');
    const provIdx     = headers.indexOf('ProvinceName');
    const provCIdx    = headers.indexOf('ProvinceCode');

    const dataRows = rows.map(r => [
      r['WardCode']    || '',
      r['Ward']        || '',
      r['DistrictCode']|| '',
      r['District']    || '',
      r['ProvinceCode']|| '',
      r['ProvinceName']|| ''
    ]);

    if (dataRows.length > 0) {
      sheet.getRange(2, 1, dataRows.length, 6).setValues(dataRows);
    }

    // Invalidate cache
    invalidateLocationCache();

    return JSON.parse(JSON.stringify({ data: { count: dataRows.length }, error: null }));
  } catch (e) {
    console.error('importMasterLocation:', e);
    return { data: null, error: e.message };
  }
}


