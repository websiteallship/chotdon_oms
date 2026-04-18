// ============================================================
// SourceSync.gs — Module 5: Multi-Source Sheet Sync
// Mini-OMS | Phase 3
// ============================================================
// Kiến trúc:
//   Config_Source → registry nguồn (sheet mẫu + tab + profile)
//   syncOneSource  → đọc external sheet, applyMapping, dedup via MD5
//   syncAllSources → batch sync (gọi bởi time trigger)
//   Trigger: installSyncTrigger() → ScriptApp timeBased 1h
// ============================================================

const SYNC_TIMEOUT_MS = 5 * 60 * 1000; // 5 phút
const SOURCE_STATUS   = { OK: 'OK', ERROR: 'ERROR', SYNCING: 'SYNCING', NEVER: 'NEVER' };

/**
 * Build headers cho Data_Leads sheet khi chưa có.
 * Dùng schema chuẩn từ initializeSheets, đảm bảo match 100%.
 */
function buildLeadsHeaders(extHeaders) {
  // Schema headers chuẩn cho Data_Leads
  return [
    '_ID','_Brand','_Profile','_ProfileVersion','_BatchId',
    '_Status','_Sale','_FailReason','_FailNote','_PackingNote',
    '_StatusLog','_LastCallAt','_ImportedAt','_Exported','_Extra',
    '_Fingerprint','_Source',
    '_sku','_modelCode','_colorCode','_size',
    '_qty','_qtyPaid','_qtyFree','_cod','_freeship','_skuNote',
    '_street','_ward','_wardCode','_district','_districtCode',
    '_province','_provinceCode','_addressConfidence',
    'Người mua','Điện thoại','Địa chỉ giao hàng','_product_text','_product_type'
  ];
}

// ============================================================
// Fingerprint — MD5 dedup
// ============================================================

function _fingerprint(phone, skuText, brandCode) {
  const raw   = `${String(phone || '').trim()}|${String(skuText || '').trim()}|${String(brandCode || '').trim()}`.toLowerCase();
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw);
  return bytes.map(b => ('0' + (b & 0xFF).toString(16)).slice(-2)).join('');
}

function _getExistingFingerprints() {
  try {
    const sheet = getSheet(SHEET_NAMES.DATA_LEADS);
    const data  = sheet.getDataRange().getValues();
    if (data.length < 2) return new Set();
    const headers = data[0];
    const fpIdx   = headers.indexOf('_Fingerprint');
    if (fpIdx < 0) return new Set();
    return new Set(data.slice(1).map(r => String(r[fpIdx] || '')).filter(Boolean));
  } catch (e) {
    console.warn('_getExistingFingerprints:', e.message);
    return new Set();
  }
}

// ============================================================
// Source Config CRUD
// ============================================================

/**
 * Lấy danh sách tab của external Google Sheet
 * @param {string} urlOrId
 * @returns {{ data: string[], error }}
 */
function getSheetTabs(urlOrId) {
  try {
    const id    = extractSpreadsheetId(urlOrId);
    const ss    = SpreadsheetApp.openById(id);
    const names = ss.getSheets().map(s => s.getName());
    return { data: names, error: null };
  } catch (e) {
    console.error('getSheetTabs:', e);
    return { data: null, error: 'Không mở được sheet: ' + e.message };
  }
}

/**
 * Lấy headers (row đầu tiên) của 1 tab trong external sheet.
 * Dùng để auto-populate cột nguồn khi tạo Profile mapping.
 * @param {{ urlOrId: string, tabName: string }} params
 */
function getSheetHeaders(params) {
  try {
    const { urlOrId, tabName } = params || {};
    const id  = extractSpreadsheetId(urlOrId);
    const ss  = SpreadsheetApp.openById(id);
    const sh  = tabName ? ss.getSheetByName(tabName) : ss.getSheets()[0];
    if (!sh) throw new Error('Không tìm thấy tab: ' + tabName);
    const headerRow = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const headers   = headerRow.map(h => String(h).trim()).filter(Boolean);
    if (!headers.length) throw new Error('Sheet không có header');
    return { data: headers, error: null };
  } catch (e) {
    console.error('getSheetHeaders:', e);
    return { data: null, error: e.message };
  }
}


/**
 * Thêm nguồn sync mới vào Config_Source
 */
function addSource(params) {
  try {
    const { brandCode, sourceName, sheetUrl, sheetTab, profileName } = params || {};
    if (!brandCode || !sourceName || !sheetUrl || !sheetTab || !profileName) {
      throw new Error('Thiếu thông tin: brandCode, sourceName, sheetUrl, sheetTab, profileName');
    }

    // Validate brand active
    const { data: brands } = getBrands(true);
    const brand = (brands || []).find(b => b.brandCode === brandCode);
    if (!brand) throw new Error('Brand không tồn tại: ' + brandCode);

    // Validate profile exists
    const { data: profiles } = getProfiles(brandCode);
    if (!(profiles || []).some(p => p.profileName === profileName)) {
      throw new Error(`Profile '${profileName}' không tồn tại cho brand '${brandCode}'`);
    }

    // Validate sheet accessible
    const sheetId = extractSpreadsheetId(sheetUrl);
    try { SpreadsheetApp.openById(sheetId); } catch (_) {
      throw new Error('Không truy cập được sheet. Kiểm tra quyền truy cập.');
    }

    const sourceId = 'SRC_' + Date.now();
    appendRows(SHEET_NAMES.CONFIG_SOURCE, [[
      sourceId, brandCode, sourceName, sheetId, sheetTab, profileName,
      'YES', '', SOURCE_STATUS.NEVER, '', 0
    ]]);
    return { data: { sourceId, status: SOURCE_STATUS.NEVER }, error: null };
  } catch (e) {
    console.error('addSource:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Lấy danh sách nguồn. brandCode = 'ALL' → tất cả, hoặc lọc theo brand.
 */
function getSources(brandCode) {
  try {
    const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_SOURCE);
    const filtered = (!brandCode || brandCode === 'ALL')
      ? rows
      : rows.filter(r => r['Brand_Code'] === brandCode);
    const mapped = filtered.map(r => ({
      sourceId:    r['Source_ID'],
      brandCode:   r['Brand_Code'],
      sourceName:  r['Source_Name'],
      sheetId:     r['Sheet_ID'],
      sheetTab:    r['Sheet_Tab'],
      profileName: r['Profile_Name'],
      active:      r['Active'] === 'YES',
      lastSyncAt:  r['Last_Sync_At'] || '',
      status:      r['Status'] || SOURCE_STATUS.NEVER,
      errorMsg:    r['Error_Msg'] || '',
      rowCount:    Number(r['Row_Count']) || 0
    }));
    return { data: mapped, error: null };
  } catch (e) {
    console.error('getSources:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Toggle Active YES/NO cho source
 */
function toggleSource(sourceId) {
  try {
    const sheet   = getSheet(SHEET_NAMES.CONFIG_SOURCE);
    const data    = sheet.getDataRange().getValues();
    const headers = data[0];
    const idIdx     = headers.indexOf('Source_ID');
    const activeIdx = headers.indexOf('Active');
    const rowIdx = data.findIndex((r, i) => i > 0 && r[idIdx] === sourceId);
    if (rowIdx < 0) throw new Error('Không tìm thấy source: ' + sourceId);
    const next = data[rowIdx][activeIdx] === 'YES' ? 'NO' : 'YES';
    sheet.getRange(rowIdx + 1, activeIdx + 1).setValue(next);
    return { data: { sourceId, active: next === 'YES' }, error: null };
  } catch (e) {
    console.error('toggleSource:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Xóa source khỏi Config_Source
 */
function deleteSource(sourceId) {
  try {
    const sheet   = getSheet(SHEET_NAMES.CONFIG_SOURCE);
    const data    = sheet.getDataRange().getValues();
    const headers = data[0];
    const idIdx   = headers.indexOf('Source_ID');
    const rowIdx  = data.findIndex((r, i) => i > 0 && r[idIdx] === sourceId);
    if (rowIdx < 0) throw new Error('Không tìm thấy source: ' + sourceId);
    sheet.deleteRow(rowIdx + 1);
    return { data: { deleted: true, sourceId }, error: null };
  } catch (e) {
    console.error('deleteSource:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Preview 5 rows + schema diff trước khi add source
 */
function previewSource(params) {
  try {
    const { sheetUrl, sheetTab, profileName, brandCode } = params || {};
    const sheetId = extractSpreadsheetId(sheetUrl);
    const ss    = SpreadsheetApp.openById(sheetId);
    const sheet = ss.getSheetByName(sheetTab);
    if (!sheet) throw new Error('Không tìm thấy tab: ' + sheetTab);

    const data    = sheet.getDataRange().getValues();
    if (data.length < 1) throw new Error('Sheet rỗng');
    const headers = data[0].map(h => String(h).trim()).filter(Boolean);
    const preview = data.slice(1, 6).map(row => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? String(row[i]) : ''; });
      return obj;
    });

    const diff = detectSchemaDiff(brandCode, profileName, headers);
    return { data: { headers, preview, diff }, error: null };
  } catch (e) {
    console.error('previewSource:', e);
    return { data: null, error: e.message };
  }
}

// ============================================================
// Core Sync Logic
// ============================================================

/**
 * Đọc + cập nhật 1 trường trong Config_Source
 */
function _updateSourceFields(sheet, rowIdx, headers, fieldsMap) {
  Object.entries(fieldsMap).forEach(([col, val]) => {
    const colIdx = headers.indexOf(col);
    if (colIdx >= 0) sheet.getRange(rowIdx + 1, colIdx + 1).setValue(val);
  });
}

/**
 * Sync 1 nguồn (manual hoặc từ syncAllSources)
 * @param {string} sourceId
 * @returns {{ data: {synced, skipped, errors}, error }}
 */
function syncOneSource(sourceId) {
  const syncStart = Date.now();
  const sheet     = getSheet(SHEET_NAMES.CONFIG_SOURCE);
  const data      = sheet.getDataRange().getValues();
  const headers   = data[0];
  const idIdx     = headers.indexOf('Source_ID');
  const rowIdx    = data.findIndex((r, i) => i > 0 && r[idIdx] === sourceId);

  if (rowIdx < 0) return { data: null, error: 'Không tìm thấy source: ' + sourceId };

  const row        = data[rowIdx];
  const brandCode  = String(row[headers.indexOf('Brand_Code')] || '');
  const profileName = String(row[headers.indexOf('Profile_Name')] || '');
  const extSheetId = String(row[headers.indexOf('Sheet_ID')] || '');
  const extTab     = String(row[headers.indexOf('Sheet_Tab')] || '');
  const curCount   = Number(row[headers.indexOf('Row_Count')]) || 0;

  // Mark SYNCING
  _updateSourceFields(sheet, rowIdx, headers, {
    Status:   SOURCE_STATUS.SYNCING,
    Error_Msg: ''
  });

  try {
    // 1. Open external sheet
    const extSS   = SpreadsheetApp.openById(extSheetId);
    const extSheet = extSS.getSheetByName(extTab);
    if (!extSheet) throw new Error('Không tìm thấy tab: ' + extTab);

    const extData    = extSheet.getDataRange().getValues();
    if (extData.length < 2) {
      _updateSourceFields(sheet, rowIdx, headers, { Status: SOURCE_STATUS.OK, Last_Sync_At: nowVN() });
      return { data: { synced: 0, skipped: 0, errors: 0 }, error: null };
    }
    const extHeaders = extData[0].map(h => String(h).trim());
    const extRows    = extData.slice(1);

    // 2. Schema diff check
    const diff = detectSchemaDiff(brandCode, profileName, extHeaders);
    if (diff.removed.length > 0) {
      const errMsg = 'Schema drift: thiếu cột bắt buộc: ' + diff.removed.join(', ');
      _updateSourceFields(sheet, rowIdx, headers, {
        Status:   SOURCE_STATUS.ERROR,
        Error_Msg: errMsg,
        Last_Sync_At: nowVN()
      });
      return { data: null, error: errMsg };
    }

    // 3. Load existing fingerprints (batch)
    const existingFPs = _getExistingFingerprints();

    // 4. Reset product cache
    _productCache = {};

    // 5. Process rows
    const leadsSheet   = getSheet(SHEET_NAMES.DATA_LEADS);
    const leadsData    = leadsSheet.getDataRange().getValues();
    const leadsHeaders = leadsData.length > 0 ? leadsData[0] : buildLeadsHeaders(extHeaders);
    if (leadsData.length === 0) {
      leadsSheet.getRange(1, 1, 1, leadsHeaders.length).setValues([leadsHeaders]);
    }

    const user  = getCurrentUser();
    const now   = nowVN();
    const batchId = `${brandCode}_${profileName}_SYNC_${Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', "yyyyMMdd'T'HHmmss")}`;
    let synced = 0, skipped = 0, errors = 0;
    const newLeadRows = [];

    for (const extRow of extRows) {
      // Timeout guard
      if (Date.now() - syncStart > SYNC_TIMEOUT_MS) {
        console.warn('syncOneSource: timeout guard — stopping at', synced, 'rows');
        break;
      }

      try {
        const rawRow = {};
        extHeaders.forEach((h, i) => { rawRow[h] = extRow[i] !== undefined ? String(extRow[i]) : ''; });

        const { mapped, extra, warnings } = applyMapping(extHeaders, rawRow, brandCode, profileName);

        const phone   = mapped['Điện thoại'] || '';
        const skuText = rawRow[extHeaders.find(h => h)] || ''; // first col as dedup seed
        const fp      = _fingerprint(phone, mapped['_product_text'] || skuText, brandCode);

        if (existingFPs.has(fp)) { skipped++; continue; }
        existingFPs.add(fp); // prevent intra-batch dedup

        const id = `LEAD_${Date.now()}_${synced}`;
        const statusLog = JSON.stringify([{ status: STATUS_CODES.NEW, by: user, at: now }]);

        const leadObj = {
          '_ID': id, '_Brand': brandCode, '_Profile': profileName,
          '_ProfileVersion': 1, '_BatchId': batchId,
          '_Status': STATUS_CODES.NEW, '_Sale': '', '_FailReason': '', '_FailNote': '',
          '_PackingNote': '', '_StatusLog': statusLog, '_LastCallAt': '',
          '_ImportedAt': now, '_Exported': '', '_Extra': JSON.stringify(extra),
          '_Fingerprint': fp, '_Source': sourceId,
          '_sku': mapped['_sku'] || '', '_modelCode': mapped['_modelCode'] || '',
          '_colorCode': mapped['_colorCode'] || '', '_size': mapped['_size'] || '',
          '_qty': mapped['_qty'] || 1, '_qtyPaid': mapped['_qtyPaid'] || 1,
          '_qtyFree': mapped['_qtyFree'] || 0, '_cod': mapped['_cod'] || '',
          '_freeship': mapped['_freeship'] || 'FALSE', '_skuNote': mapped['_skuNote'] || '',
          '_street': mapped['_street'] || '', '_ward': mapped['_ward'] || '',
          '_wardCode': mapped['_wardCode'] || '', '_district': mapped['_district'] || '',
          '_districtCode': mapped['_districtCode'] || '', '_province': mapped['_province'] || '',
          '_provinceCode': mapped['_provinceCode'] || '',
          '_addressConfidence': mapped['_addressConfidence'] || 'NONE',
          'Người mua': mapped['Người mua'] || '',
          'Điện thoại': mapped['Điện thoại'] || '',
          'Địa chỉ giao hàng': mapped['Địa chỉ giao hàng'] || '',
          '_product_text': mapped['_product_text'] || '',
          '_product_type': mapped['_product_type'] || ''
        };

        newLeadRows.push(leadsHeaders.map(h => leadObj[h] !== undefined ? leadObj[h] : ''));
        synced++;
      } catch (rowErr) {
        console.warn('syncOneSource — row error:', rowErr.message);
        errors++;
      }
    }

    // 6. Batch write
    if (newLeadRows.length > 0) appendRows(SHEET_NAMES.DATA_LEADS, newLeadRows);

    // 7. Update Config_Source
    _updateSourceFields(sheet, rowIdx, headers, {
      Status:       SOURCE_STATUS.OK,
      Last_Sync_At: nowVN(),
      Error_Msg:    '',
      Row_Count:    curCount + synced
    });

    return { data: { synced, skipped, errors }, error: null };
  } catch (e) {
    console.error('syncOneSource:', e);
    _updateSourceFields(sheet, rowIdx, headers, {
      Status:       SOURCE_STATUS.ERROR,
      Error_Msg:    e.message,
      Last_Sync_At: nowVN()
    });
    return { data: null, error: e.message };
  }
}

// ============================================================
// Batch Sync + Time Trigger
// ============================================================

/**
 * Sync tất cả active sources (gọi bởi time trigger mỗi 1h).
 * Global timeout 5 phút.
 */
function syncAllSources() {
  try {
    const { data: sources } = getSources('ALL');
    if (!sources || sources.length === 0) return { data: [], error: null };

    const active  = sources.filter(s => s.active);
    const results = [];
    const START   = Date.now();

    for (const src of active) {
      if (Date.now() - START > SYNC_TIMEOUT_MS) {
        console.warn('syncAllSources: global timeout reached');
        break;
      }
      const r = syncOneSource(src.sourceId);
      results.push({ sourceId: src.sourceId, sourceName: src.sourceName, ...(r.data || {}), error: r.error });
    }
    return { data: results, error: null };
  } catch (e) {
    console.error('syncAllSources:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Cài time-based trigger 1h (1 trigger duy nhất)
 */
function installSyncTrigger() {
  try {
    // Gỡ trigger cũ nếu có
    ScriptApp.getProjectTriggers()
      .filter(t => t.getHandlerFunction() === 'syncAllSources')
      .forEach(t => ScriptApp.deleteTrigger(t));

    ScriptApp.newTrigger('syncAllSources')
      .timeBased()
      .everyHours(1)
      .create();
    return { data: { installed: true, handler: 'syncAllSources', interval: '1h' }, error: null };
  } catch (e) {
    console.error('installSyncTrigger:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Gỡ tất cả sync triggers
 */
function removeSyncTrigger() {
  try {
    const removed = ScriptApp.getProjectTriggers()
      .filter(t => t.getHandlerFunction() === 'syncAllSources');
    removed.forEach(t => ScriptApp.deleteTrigger(t));
    return { data: { removed: removed.length }, error: null };
  } catch (e) {
    console.error('removeSyncTrigger:', e);
    return { data: null, error: e.message };
  }
}

/**
 * Kiểm tra trigger đang active hay chưa
 */
function getSyncTriggerStatus() {
  try {
    const active = ScriptApp.getProjectTriggers()
      .some(t => t.getHandlerFunction() === 'syncAllSources');
    return { data: { active }, error: null };
  } catch (e) {
    return { data: { active: false }, error: null };
  }
}
