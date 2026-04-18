// ============================================================
// ProductParser.gs — Module 2: Product/SKU/COD parser
// Mini-OMS | Phase 1
// ============================================================

// ============================================================
// Regex patterns
// ============================================================

const PATTERNS = {
  QTY_PAID:   /mua\s+(\d+)/i,
  QTY_FREE:   /t[aặ]ng\s+(\d+)/i,
  PRICE_K:    /(\d+(?:[.,]\d+)?)\s*k\b/i,
  PRICE_TR:   /(\d+(?:[.,]\d+)?)\s*tr(?:iệu)?\b/i,
  PRICE_FULL: /(\d{3,}(?:[.,]\d{3})*)(?:\s*đ|\s*vnd|\s*₫)?/i,
  FREESHIP:   /free\s*ship/i,
  MODEL_CODE: /(?:mẫu|model|mau|ma)?\s*(\d{4})/i,
  SIZE:       /\bsize\s*(\d+)\b|\b(3[5-9]|4[0-5])\b/i
};

// ============================================================
// Color code mapping — thứ tự QUAN TRỌNG (specific trước general)
// ============================================================

const COLOR_MAP = [
  { keywords: ['den nham', 'matte black', 'nham'],         code: 'MB' },
  { keywords: ['den tron', 'den', 'black'],                code: 'BK' },
  { keywords: ['nau', 'brown', 'chocolate'],               code: 'BR' },
  { keywords: ['xam', 'grey', 'gray'],                     code: 'GY' },
  { keywords: ['xanh navy', 'navy', 'xanh dam', 'navy blue'], code: 'NV' },
  { keywords: ['ca sau', 'crocodile', 'croc'],             code: 'CR' },
  { keywords: ['cam', 'orange'],                           code: 'OR' },
  { keywords: ['xanh duong', 'xanh', 'blue'],             code: 'BL' }
];

// ============================================================
// Normalize text: bỏ dấu, lowercase
// ============================================================

function normalizeNoAccent(str) {
  if (!str) return '';
  return str
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ============================================================
// Extract functions
// ============================================================

function extractQty(text) {
  const paid = text.match(PATTERNS.QTY_PAID);
  const free = text.match(PATTERNS.QTY_FREE);
  const qtyPaid = paid ? parseInt(paid[1], 10) : 1;
  const qtyFree = free ? parseInt(free[1], 10) : 0;
  return { qtyPaid, qtyFree, total: qtyPaid + qtyFree };
}

function extractCOD(text) {
  // Priority: Xk > Xtr > full number
  const mK = text.match(PATTERNS.PRICE_K);
  if (mK) {
    const raw = parseFloat(mK[1].replace(',', '.'));
    return Math.round(raw * 1000);
  }
  const mTr = text.match(PATTERNS.PRICE_TR);
  if (mTr) {
    const raw = parseFloat(mTr[1].replace(',', '.'));
    return Math.round(raw * 1000000);
  }
  const mFull = text.match(PATTERNS.PRICE_FULL);
  if (mFull) {
    const num = parseInt(mFull[1].replace(/[.,]/g, ''), 10);
    if (num >= 10000) return num; // bỏ số bé như mã sản phẩm
  }
  return null;
}

function extractModelCode(productTypeText) {
  if (!productTypeText) return null;
  const m = String(productTypeText).match(PATTERNS.MODEL_CODE);
  return m ? m[1] : null;
}

function extractSize(sizeText, productText) {
  const source = sizeText || productText || '';
  const m = source.match(PATTERNS.SIZE);
  if (!m) return null;
  return String(m[1] || m[2]);
}

function hasFreeship(text) {
  return PATTERNS.FREESHIP.test(text || '');
}

function resolveColorCode(colorText, productText) {
  const combined = normalizeNoAccent(colorText || '') + ' ' + normalizeNoAccent(productText || '');
  for (const entry of COLOR_MAP) {
    if (entry.keywords.some(kw => combined.includes(kw))) {
      return entry.code;
    }
  }
  return null;
}

// ============================================================
// SKU Resolution — 4 levels
// ============================================================

/**
 * Resolve SKU từ masterProducts (đã filter theo brandCode).
 * Return: product object hoặc null
 */
function resolveSKU({ brandCode, modelCode, colorCode, size, masterProducts }) {
  if (!masterProducts || masterProducts.length === 0) return null;
  const branded = masterProducts.filter(p => p.brandCode === brandCode);
  if (branded.length === 0) return null;

  const colorNorm = colorCode ? normalizeNoAccent(colorCode) : null;
  const sizeStr   = size ? String(size) : null;

  // Level 1: Model + Color + Size (exact)
  if (modelCode && colorNorm && sizeStr) {
    const match = branded.find(p =>
      p.modelCode === modelCode &&
      String(p.size) === sizeStr &&
      p.colorKeywords.split(',').some(kw => normalizeNoAccent(kw.trim()) === colorNorm || normalizeNoAccent(kw.trim()).includes(colorNorm))
    );
    if (match) return match;
  }

  // Level 2: Model + Color
  if (modelCode && colorNorm) {
    const match = branded.find(p =>
      p.modelCode === modelCode &&
      p.colorKeywords.split(',').some(kw => normalizeNoAccent(kw.trim()).includes(colorNorm) || colorNorm.includes(normalizeNoAccent(kw.trim())))
    );
    if (match) return match;
  }

  // Level 3: Model, chỉ 1 SKU → auto resolve
  if (modelCode) {
    const byModel = branded.filter(p => p.modelCode === modelCode);
    if (byModel.length === 1) return byModel[0];
    // Level 4: nhiều SKU, không có màu → null
    if (byModel.length > 1) return null;
  }

  // Level 5: không tìm được model
  return null;
}

/**
 * Kiểm tra model có multi-color variants hay không
 */
function hasColorVariants(modelCode, brandCode, masterProducts) {
  if (!modelCode) return false;
  const branded = (masterProducts || []).filter(p => p.brandCode === brandCode && p.modelCode === modelCode);
  const uniqueColors = new Set(branded.map(p => p.colorKeywords));
  return uniqueColors.size > 1;
}

/**
 * Tạo chuỗi warning cho SKU
 */
function getSkuWarning(parseResult, masterProducts) {
  if (!parseResult.sku) {
    if (!parseResult.modelCode) return '⚠️ Không xác định sản phẩm';
    if (hasColorVariants(parseResult.modelCode, parseResult.brandCode, masterProducts)) {
      return '⚠️ Thiếu màu';
    }
  }
  return null;
}

// ============================================================
// Main parser
// ============================================================

/**
 * Public: parseProductGAS(params)
 * params: {productText, productType, colorText, sizeText, brandCode, masterProducts?}
 * Return: {sku, qty, qtyPaid, qtyFree, cod, freeship, colorCode, modelCode, size, skuNote, packingNote, warnings[]}
 */
function parseProductGAS(params) {
  const {
    productText = '',
    productType = '',
    colorText   = '',
    sizeText    = '',
    brandCode,
    masterProducts: mp
  } = params;

  const masterProducts = mp || getMasterProducts(brandCode);
  const warnings = [];

  // 1. Qty
  const { qtyPaid, qtyFree, total: quantity } = extractQty(String(productText));

  // 2. COD
  const cod = extractCOD(String(productText));
  if (cod === null) warnings.push('Không parse được giá COD');

  // 3. Freeship
  const freeship = hasFreeship(String(productText));

  // 4. Model code (từ productType / Loại)
  const modelCode = extractModelCode(productType);

  // 5. Size
  const size = extractSize(sizeText, productText);

  // 6. Color
  const colorCode = resolveColorCode(colorText, productText);

  // 7. SKU resolve
  const skuProduct = resolveSKU({ brandCode, modelCode, colorCode, size, masterProducts });

  // 8. Warnings
  if (!skuProduct) {
    if (!modelCode) {
      warnings.push('⚠️ Không xác định sản phẩm');
    } else if (hasColorVariants(modelCode, brandCode, masterProducts)) {
      warnings.push('⚠️ Thiếu màu');
    } else {
      warnings.push(`Không tìm được SKU (model=${modelCode} color=${colorCode} size=${size})`);
    }
  }

  // 9. SKU Note
  let skuNote = null;
  if (qtyFree > 0) skuNote = `Mua ${qtyPaid} + Tặng ${qtyFree}`;

  return {
    sku:         skuProduct ? skuProduct.sku       : null,
    skuName:     skuProduct ? skuProduct.productName : null,
    price:       skuProduct ? skuProduct.price      : null,
    modelCode,
    colorCode,
    size,
    quantity,
    qtyPaid,
    qtyFree,
    cod,
    freeship,
    skuNote,
    packingNote: productType || null,
    brandCode,
    warnings
  };
}

// ============================================================
// Master Products — đọc từ Sheet (không cache vì nhỏ)
// ============================================================

function getMasterProducts(brandCode) {
  const sheet = getSheet(SHEET_NAMES.MASTER_PRODUCT);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];

  const rows = data.slice(1).filter(row => {
    const bc = row[headers.indexOf('Brand_Code')];
    return !brandCode || bc === brandCode;
  });

  return rows.map(row => ({
    brandCode:     row[headers.indexOf('Brand_Code')]     || '',
    sku:           row[headers.indexOf('SKU')]             || '',
    productName:   row[headers.indexOf('Product_Name')]   || '',
    keywords:      row[headers.indexOf('Keywords')]        || '',
    colorKeywords: row[headers.indexOf('Color_Keywords')] || '',
    modelCode:     row[headers.indexOf('Model_Code')]     || '',
    size:          row[headers.indexOf('Size')]            || '',
    price:         Number(row[headers.indexOf('Price')])  || 0
  }));
}
