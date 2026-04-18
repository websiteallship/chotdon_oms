---
name: oms-product-parser
description: "Product Parser cho Mini-OMS: regex bóc tách SKU, số lượng, COD, combo (paid+free), color → SKU resolve. Hỗ trợ 2 brand: Dao cắt Allship (AS5018OR...) + Dép Zapati (D005NV39...). Scoped theo Brand_Code, lookup Master_Product."
risk: low
source: custom
license: MIT
metadata:
  author: tool_import_oms
  version: "1.0"
  project: Mini-OMS
---

# OMS Product Parser — Bóc tách sản phẩm & SKU

Module parse dữ liệu sản phẩm từ free-text (LadiPage/Zapati) → SKU, qty, COD, ghi chú.

## Input/Output

```javascript
// Brand: ALL (Dao cắt Allship)
parseProduct({
  productText: 'Mua 5 cây dao cắt 509k + TẶNG 1 CÂY + FREESHIP',
  productType:  'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm',
  colorText:    null,
  brandCode:    'ALL'
})
// →
{
  sku:          'AS5018OR',
  quantity:     6,          // 5 paid + 1 free
  qtyPaid:      5,
  qtyFree:      1,
  price:        35000,      // từ Master_Product
  cod:          509000,     // parse từ "509k"
  freeship:     true,
  skuNote:      'Mua 5 + Tặng 1',
  packingNote:  'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm',
  warnings:     []
}

// Brand: ZPT (Zapati)
parseProduct({
  productText: 'Mua 1 đôi giá 269k + Freeship Toàn Quốc',
  colorText:   'Màu Xanh Navy',
  sizeText:    'SIZE 39',
  brandCode:   'ZPT'
})
// →
{
  sku:      'D005NV39',
  quantity: 1,
  qtyPaid:  1,
  qtyFree:  0,
  cod:      269000,
  freeship: true,
  warnings: []
}
```

## Regex Patterns

```javascript
const PATTERNS = {
  // Số lượng có trả tiền
  QTY_PAID:    /mua\s+(\d+)/i,
  // Số lượng tặng kèm
  QTY_FREE:    /t[aặ]ng\s+(\d+)/i,
  // Giá trị COD: "229k", "1.5tr", "269,000"
  PRICE_K:     /(\d+(?:[.,]\d+)?)\s*k\b/i,
  PRICE_TR:    /(\d+(?:[.,]\d+)?)\s*tr(?:iệu)?\b/i,
  PRICE_FULL:  /(\d{3,}(?:[.,]\d{3})*)(?:\s*đ|\s*vnd|\s*₫)?/i,
  // Freeship flag
  FREESHIP:    /free\s*ship/i,
  // Model code từ cột Loại: "Mẫu 5018", "Mẫu 6018"
  MODEL_CODE:  /(?:mẫu|model|ma)?\s*(\d{4})/i,
  // Size trong text: "SIZE 39", "39"
  SIZE:        /\bsize\s*(\d+)\b|\b(3[5-9]|4[0-5])\b/i,
};

function extractQty(productText) {
  const paid = productText.match(PATTERNS.QTY_PAID);
  const free = productText.match(PATTERNS.QTY_FREE);
  const qtyPaid = paid ? parseInt(paid[1]) : 1;
  const qtyFree = free ? parseInt(free[1]) : 0;
  return { qtyPaid, qtyFree, total: qtyPaid + qtyFree };
}

function extractCOD(productText) {
  // Priority: "Xk" → x * 1000, "Xtr" → x * 1,000,000
  const mK = productText.match(PATTERNS.PRICE_K);
  if (mK) {
    const raw = parseFloat(mK[1].replace(',', '.'));
    return Math.round(raw * 1000);
  }
  const mTr = productText.match(PATTERNS.PRICE_TR);
  if (mTr) {
    const raw = parseFloat(mTr[1].replace(',', '.'));
    return Math.round(raw * 1000000);
  }
  // Full number như "269,000"
  const mFull = productText.match(PATTERNS.PRICE_FULL);
  if (mFull) {
    return parseInt(mFull[1].replace(/[.,]/g, ''));
  }
  return null;
}

function extractModelCode(productTypeText) {
  if (!productTypeText) return null;
  const m = productTypeText.match(PATTERNS.MODEL_CODE);
  return m ? m[1] : null;
}

function extractSize(sizeText, productText) {
  const source = sizeText || productText || '';
  const m = source.match(PATTERNS.SIZE);
  if (!m) return null;
  return m[1] || m[2]; // "SIZE 39" → "39", hoặc bare number
}

function hasFreeship(text) {
  return PATTERNS.FREESHIP.test(text);
}
```

## Color Code Mapping

```javascript
const COLOR_MAP = [
  { keywords: ['den tron', 'den', 'black'],    code: 'BK' },
  { keywords: ['den nham', 'matte black'],     code: 'MB' },
  { keywords: ['nau', 'brown'],               code: 'BR' },
  { keywords: ['xam', 'grey', 'gray'],        code: 'GY' },
  { keywords: ['xanh navy', 'navy'],          code: 'NV' },
  { keywords: ['ca sau', 'crocodile', 'croc'],code: 'CR' },
  { keywords: ['cam', 'orange'],             code: 'OR' },
  { keywords: ['xanh duong', 'xanh', 'blue'],code: 'BL' },
];

function normalizeNoAccent(str) {
  return (str || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
}

function resolveColorCode(colorText, productText) {
  const text = normalizeNoAccent(colorText || '') + ' ' + normalizeNoAccent(productText || '');
  for (const entry of COLOR_MAP) {
    if (entry.keywords.some(kw => text.includes(kw))) {
      return entry.code;
    }
  }
  return null; // null = chưa xác định, UI sẽ warning
}
```

## SKU Resolution từ Master_Product

```javascript
// Master_Product row structure:
// { brandCode, sku, productName, keywords, colorKeywords, modelCode, size, price }

function resolveSKU({ brandCode, modelCode, colorCode, size, masterProducts }) {
  const branded = masterProducts.filter(p => p.brandCode === brandCode);
  
  // Tìm chính xác theo model + color + size
  let match = branded.find(p =>
    p.modelCode === modelCode &&
    (colorCode ? p.colorKeywords.split(',').some(kw => normalizeNoAccent(kw) === normalizeNoAccent(colorCode)) : true) &&
    (size ? String(p.size) === String(size) : true)
  );
  
  // Fallback: model + color (không cần size)
  if (!match && colorCode) {
    match = branded.find(p =>
      p.modelCode === modelCode &&
      p.colorKeywords.split(',').some(kw => normalizeNoAccent(kw).includes(normalizeNoAccent(colorCode)))
    );
  }
  
  // Fallback: model saja (chọn SKU đầu tiên theo model)
  if (!match && modelCode) {
    match = branded.find(p => p.modelCode === modelCode);
  }
  
  return match || null;
}
```

## Main Parser Function

```javascript
function parseProduct({ productText, productType, colorText, sizeText, brandCode, masterProducts }) {
  const warnings = [];
  
  // 1. Extract quantity
  const { qtyPaid, qtyFree, total: quantity } = extractQty(productText || '');
  
  // 2. Extract COD
  const cod = extractCOD(productText || '');
  if (!cod) warnings.push('Không parse được giá COD');
  
  // 3. Freeship
  const freeship = hasFreeship(productText || '');
  
  // 4. Model code (từ cột Loại / productType)
  const modelCode = extractModelCode(productType);
  
  // 5. Size
  const size = extractSize(sizeText, productText);
  
  // 6. Color code
  const colorCode = resolveColorCode(colorText, productText);
  if (!colorCode) warnings.push('⚠️ Thiếu màu — Sale cần chọn màu khi chốt đơn');
  
  // 7. SKU resolve
  const skuProduct = masterProducts
    ? resolveSKU({ brandCode, modelCode, colorCode, size, masterProducts })
    : null;
  
  if (!skuProduct && masterProducts) {
    warnings.push(`Không tìm được SKU (brand=${brandCode} model=${modelCode} color=${colorCode} size=${size})`);
  }
  
  // 8. SKU Note (combo)
  let skuNote = null;
  if (qtyFree > 0) {
    skuNote = `Mua ${qtyPaid} + Tặng ${qtyFree}`;
  }
  
  return {
    sku:         skuProduct?.sku    || null,
    skuName:     skuProduct?.productName || null,
    price:       skuProduct?.price  || null,
    modelCode,
    colorCode,
    size,
    quantity,
    qtyPaid,
    qtyFree,
    cod,
    freeship,
    skuNote,
    packingNote: productType || null,  // cột Loại → Ghi chú
    warnings
  };
}
```

## Test Cases

```javascript
const TEST_CASES = [
  // --- Dao cắt Allship ---
  {
    desc: 'Mua 2, model 5018, no color specified → default OR, qty=2',
    input: { productText: 'Mua 2 cây dao cắt 229k + FREESHIP', productType: 'Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm', brandCode: 'ALL' },
    expected: { sku: 'AS5018OR', quantity: 2, cod: 229000, freeship: true, warnings: ['⚠️ Thiếu màu'] }
  },
  {
    desc: 'Combo 5+1 tặng, model 5018',
    input: { productText: 'Mua 5 cây dao cắt 509k + TẶNG 1 CÂY + FREESHIP', productType: 'Mẫu 5018', brandCode: 'ALL' },
    expected: { quantity: 6, qtyPaid: 5, qtyFree: 1, cod: 509000, skuNote: 'Mua 5 + Tặng 1' }
  },
  {
    desc: 'Model 6018 orange',
    input: { productText: 'Mua 1 dao 199k', productType: 'Mẫu 6018', colorText: 'Cam', brandCode: 'ALL' },
    expected: { sku: 'AS6018OR', quantity: 1, cod: 199000 }
  },
  // --- Zapati ---
  {
    desc: 'Zapati 1 đôi xanh navy size 39',
    input: { productText: 'Mua 1 đôi giá 269k + Freeship Toàn Quốc', colorText: 'Màu Xanh Navy', sizeText: 'SIZE 39', brandCode: 'ZPT' },
    expected: { sku: 'D005NV39', quantity: 1, cod: 269000, freeship: true }
  },
  {
    desc: 'Zapati đen trơn size 42',
    input: { productText: 'Mua 1 đôi 269k', colorText: 'Đen Trơn', sizeText: 'SIZE 42', brandCode: 'ZPT' },
    expected: { colorCode: 'BK', size: '42', quantity: 1 }
  },
  // --- Edge cases ---
  {
    desc: 'Giá 1.5tr',
    input: { productText: 'Mua 2 đôi 1.5tr freeship', brandCode: 'ZPT' },
    expected: { cod: 1500000, quantity: 2 }
  },
  {
    desc: 'Không có số lượng → default 1',
    input: { productText: 'Đặt hàng trực tiếp', brandCode: 'ALL' },
    expected: { qtyPaid: 1, quantity: 1 }
  }
];

// Run tests in GAS
function runProductParserTests() {
  const results = TEST_CASES.map(tc => {
    const result = parseProduct(tc.input);
    const passed = Object.entries(tc.expected).every(([k, v]) =>
      JSON.stringify(result[k]) === JSON.stringify(v)
    );
    return { desc: tc.desc, passed, result, expected: tc.expected };
  });
  
  const failed = results.filter(r => !r.passed);
  console.log(`Tests: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length > 0) {
    failed.forEach(f => console.log('FAIL:', f.desc, '\nGot:', JSON.stringify(f.result), '\nExpected:', JSON.stringify(f.expected)));
  }
  return results;
}
```

## Integration vào GAS

```javascript
// ProductParser.gs — public API
function parseProductGAS(params) {
  const masterProducts = getMasterProducts(params.brandCode);
  return parseProduct({ ...params, masterProducts });
}

function getMasterProducts(brandCode) {
  const sheet = getSheet(SHEET_NAMES.MASTER_PRODUCT);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  return data.slice(1)
    .filter(row => row[headers.indexOf('Brand_Code')] === brandCode)
    .map(row => ({
      brandCode:     row[headers.indexOf('Brand_Code')],
      sku:           row[headers.indexOf('SKU')],
      productName:   row[headers.indexOf('Product_Name')],
      keywords:      row[headers.indexOf('Keywords')] || '',
      colorKeywords: row[headers.indexOf('Color_Keywords')] || '',
      modelCode:     row[headers.indexOf('Model_Code')] || '',
      size:          row[headers.indexOf('Size')] || '',
      price:         Number(row[headers.indexOf('Price')]) || 0
    }));
}
```

## Khi dùng skill này

Trigger khi:
- Viết hoặc debug `ProductParser.gs`
- Cần bóc tách sản phẩm từ text LadiPage/Zapati
- Implement SKU resolution theo Brand_Code
- Add thêm color mapping cho brand mới
- Debug tại sao SKU resolve sai / qty sai / COD sai
- Thêm model/brand mới vào Master_Product
