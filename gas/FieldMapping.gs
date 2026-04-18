// ============================================================
// FieldMapping.gs — Module 1: Dynamic column mapping
// Mini-OMS | Phase 1
// ============================================================

/**
 * Lấy mapping rules cho brand + profile từ Config_Mapping sheet.
 * Return: [{sourceColumn, targetColumn, transform, required, defaultValue}]
 */
function getMapping(brandCode, profileName) {
  const { rows } = readSheetAsObjects(SHEET_NAMES.CONFIG_MAPPING);
  return rows
    .filter(r => r['Brand_Code'] === brandCode && r['Profile_Name'] === profileName)
    .map(r => ({
      sourceColumn: r['Source_Column'] || '',
      targetColumn: r['Target_Column'] || '',
      transform:    r['Transform']     || 'none',
      required:     (r['Required'] || '').toUpperCase() === 'YES',
      defaultValue: r['Default'] || ''   // Sheet column is 'Default' not 'Default_Value'
    }));
}

/**
 * Áp dụng mapping lên 1 raw CSV row (object {header: value}).
 * Return: {mapped:{}, extra:{}, warnings:[]}
 */
function applyMapping(headers, rawRow, brandCode, profileName) {
  const mappingRules = getMapping(brandCode, profileName);
  const warnings = [];
  const mapped = {};
  const usedSourceCols = new Set();

  // Resolve master products 1 lần (dùng cho product_parse)
  let masterProducts = null;

  // ── Pass 1: Map simple fields first (none, phone_normalize, sku_resolve)
  // This ensures _colorInput, _sizeInput, _product_type, _cod, _qty, _email, _date, _note
  // are available before product_parse runs.
  const deferredRules = []; // complex transforms to run in pass 2

  for (const rule of mappingRules) {
    const rawValue = rawRow[rule.sourceColumn];
    const isEmpty  = rawValue === undefined || rawValue === null || rawValue === '';

    if (isEmpty && rule.required) {
      warnings.push(`Cột bắt buộc "${rule.sourceColumn}" bị trống`);
    }

    usedSourceCols.add(rule.sourceColumn);

    let value = isEmpty ? rule.defaultValue : rawValue;

    // Defer complex transforms to pass 2
    if (rule.transform === 'product_parse' || rule.transform === 'address_parse') {
      deferredRules.push({ rule, value, rawValue });
      continue;
    }

    // Apply simple transforms
    switch (rule.transform) {
      case 'phone_normalize':
        value = normalizePhone(String(value || ''));
        if (!value) warnings.push(`SĐT không hợp lệ: "${rawValue}"`);
        break;

      case 'sku_resolve':
        // Lưu raw vào _product_type
        mapped['_product_type'] = String(value || '');
        value = String(value || '');
        break;

      case 'none':
      default:
        break;
    }

    mapped[rule.targetColumn] = value;
  }

  // ── Pass 2: Complex transforms (product_parse, address_parse)
  // Now mapped['_colorInput'], mapped['_sizeInput'], mapped['_product_type'] are available.

  for (const { rule, value, rawValue } of deferredRules) {
    switch (rule.transform) {
      case 'product_parse': {
        if (!masterProducts) masterProducts = getMasterProductsCached(brandCode);
        // Ưu tiên: mapped values (từ mapping) → rawRow fallback (tên cột gốc)
        const colorText = mapped['_colorInput'] || rawRow['Màu sắc'] || rawRow['Màu'] || rawRow['colorText'] || '';
        const sizeText  = mapped['_sizeInput']  || rawRow['Size'] || rawRow['Cỡ giày'] || rawRow['sizeText'] || '';
        const productTypeText = mapped['_product_type'] || rawRow['Loại'] || '';
        const codText   = mapped['_cod'] || '';
        const qtyText   = mapped['_qty'] || '';
        const parsed = parseProductGAS({
          productText: String(value || ''),
          productType: productTypeText,
          colorText,
          sizeText,
          brandCode,
          masterProducts
        });
        Object.assign(mapped, {
          '_sku':       parsed.sku      || '',
          '_modelCode': parsed.modelCode || '',
          '_colorCode': parsed.colorCode || '',
          '_size':      parsed.size      || '',
          '_qty':       qtyText || parsed.quantity  || 1,
          '_qtyPaid':   parsed.qtyPaid   || 1,
          '_qtyFree':   parsed.qtyFree   || 0,
          '_cod':       codText || parsed.cod       || '',
          '_freeship':  parsed.freeship  ? 'TRUE' : 'FALSE',
          '_skuNote':   parsed.skuNote   || '',
          '_PackingNote': parsed.packingNote || '',
          '_product_text': value || ''
        });
        if (parsed.warnings && parsed.warnings.length > 0) {
          warnings.push(...parsed.warnings);
        }
        break;
      }

      case 'address_parse': {
        const addrResult = parseAddressGAS(String(value || ''));
        Object.assign(mapped, {
          '_street':          addrResult.street          || '',
          '_ward':            addrResult.ward             || '',
          '_wardCode':        addrResult.wardCode         || '',
          '_district':        addrResult.district         || '',
          '_districtCode':    addrResult.districtCode     || '',
          '_province':        addrResult.province         || '',
          '_provinceCode':    addrResult.provinceCode     || '',
          '_addressConfidence': addrResult.confidence     || 'NONE'
        });
        if (addrResult.warnings && addrResult.warnings.length > 0) {
          warnings.push(...addrResult.warnings);
        }
        // Giữ value gốc cho targetColumn
        mapped[rule.targetColumn] = value;
        break;
      }
    }
  }



  // Extra: các cột trong file CSV không có mapping → lưu vào _Extra JSON
  const extra = {};
  headers.forEach(h => {
    if (!usedSourceCols.has(h) && h) {
      extra[h] = rawRow[h];
    }
  });

  return { mapped, extra, warnings };
}

/**
 * Phát hiện schema diff: các cột CSV so với mapping rules
 * Return: {matched[], added[], removed[], fuzzy[]}
 */
function detectSchemaDiff(brandCode, profileName, incomingHeaders) {
  const rules = getMapping(brandCode, profileName);
  const requiredSources = rules.filter(r => r.required).map(r => r.sourceColumn);
  const allMappedSources = rules.map(r => r.sourceColumn);

  const matched = [];
  const added   = [];
  const removed = [];
  const fuzzy   = [];

  // Cột incoming có trong mapping?
  incomingHeaders.forEach(h => {
    if (allMappedSources.includes(h)) {
      matched.push(h);
    } else {
      added.push(h); // cột mới → sẽ vào _Extra
    }
  });

  // Cột required trong mapping nhưng KHÔNG có trong incoming?
  requiredSources.forEach(src => {
    if (!incomingHeaders.includes(src)) {
      // Thử fuzzy match
      const fuzzyCandidate = incomingHeaders.find(h => {
        const a = normalizeNoAccentField(src);
        const b = normalizeNoAccentField(h);
        return levenshteinField(a, b) <= 2;
      });
      if (fuzzyCandidate) {
        fuzzy.push({ required: src, suggested: fuzzyCandidate });
      } else {
        removed.push(src);
      }
    }
  });

  return { matched, added, removed, fuzzy };
}

// ============================================================
// Phone normalize
// ============================================================

/**
 * Chuẩn hóa số điện thoại VN → 10 chữ số, bắt đầu 0.
 * Return: chuỗi 10 chữ số hoặc '' nếu không hợp lệ.
 */
function normalizePhone(raw) {
  if (!raw) return '';
  // Bỏ khoảng trắng, dấu chấm, gạch ngang
  let s = String(raw).replace(/[\s.\-()]/g, '');

  // Bỏ prefix +84 hoặc 84
  if (s.startsWith('+84')) s = '0' + s.slice(3);
  else if (s.startsWith('84') && s.length === 11) s = '0' + s.slice(2);

  // 9 chữ số bắt đầu bằng 9,8,7,6,5,3 → thêm 0
  if (/^[3-9]\d{8}$/.test(s)) s = '0' + s;

  // Validate: 10 chữ số bắt đầu 0
  if (/^0\d{9}$/.test(s)) return s;
  return '';
}

// ============================================================
// Levenshtein (dùng nội bộ trong detectSchemaDiff)
// ============================================================

function normalizeNoAccentField(str) {
  if (!str) return '';
  return str.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\w]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function levenshteinField(a, b) {
  const m = a.length, n = b.length;
  const dp = [];
  for (let i = 0; i <= m; i++) {
    dp[i] = [i];
    for (let j = 1; j <= n; j++) {
      dp[i][j] = i === 0 ? j
        : a[i-1] === b[j-1] ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
  }
  return dp[m][n];
}

// ============================================================
// Parse CSV text → [{header:val,...}, ...]
// ============================================================

/**
 * Minimal CSV parser hỗ trợ quoted fields có dấu phẩy.
 */
function parseCsvText(csvText) {
  if (!csvText || !csvText.trim()) return { headers: [], rows: [] };

  const lines = csvText.split(/\r?\n/);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseCsvLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const vals = parseCsvLine(line);
    // Bỏ rows toàn rỗng
    if (vals.every(v => !v)) continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] || ''; });
    rows.push(obj);
  }

  return { headers, rows };
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i+1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

// ============================================================
// Master products cache (tránh re-read trong cùng 1 batch)
// ============================================================

let _productCache = {};
function getMasterProductsCached(brandCode) {
  if (!_productCache[brandCode]) {
    _productCache[brandCode] = getMasterProducts(brandCode);
  }
  return _productCache[brandCode];
}
