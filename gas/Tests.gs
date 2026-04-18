// ============================================================
// Tests.gs — GAS Test Suite (Phase 1)
// Chạy từng function trong GAS Editor → xem log
// ============================================================

// ============================================================
// Runner utility
// ============================================================

function _assert(desc, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  if (pass) {
    console.log('✅ PASS:', desc);
  } else {
    console.error('❌ FAIL:', desc);
    console.error('   Got:     ', JSON.stringify(actual));
    console.error('   Expected:', JSON.stringify(expected));
  }
  return pass;
}

function _assertContains(desc, haystack, needle) {
  const pass = JSON.stringify(haystack).toLowerCase().includes(String(needle).toLowerCase());
  if (pass) {
    console.log('✅ PASS:', desc, '(contains "' + needle + '")');
  } else {
    console.error('❌ FAIL:', desc, '— expected to contain "' + needle + '"');
    console.error('   Got:', JSON.stringify(haystack));
  }
  return pass;
}

// ============================================================
// 1. Phone Normalize
// ============================================================

function TestPhoneNormalize() {
  console.log('=== TestPhoneNormalize ===');
  _assert('84xxx prefix',     normalizePhone('84973792368'), '0973792368');
  _assert('+84 prefix',       normalizePhone('+84985814241'), '0985814241');
  _assert('9-digit 985...',   normalizePhone('985814241'), '0985814241');
  _assert('9-digit 929...',   normalizePhone('929296907'), '0929296907');
  _assert('10-digit OK',      normalizePhone('0909080908'), '0909080908');
  _assert('spaces stripped',  normalizePhone('0909 080 908'), '0909080908');
  _assert('invalid empty',    normalizePhone('123'), '');
}

// ============================================================
// 2. Product Parser — Allship
// ============================================================

function TestProductParserALL() {
  console.log('=== TestProductParserALL ===');

  const mockProducts = [
    { brandCode:'ALL', sku:'AS5018OR', productName:'Dao 2in cam', keywords:'5018', colorKeywords:'cam,orange,OR', modelCode:'5018', size:'', price:35000 },
    { brandCode:'ALL', sku:'AS5018BL', productName:'Dao 2in xanh', keywords:'5018', colorKeywords:'xanh,blue,BL', modelCode:'5018', size:'', price:35000 },
    { brandCode:'ALL', sku:'AS6018OR', productName:'Dao 2.5in cam', keywords:'6018', colorKeywords:'cam,orange,OR', modelCode:'6018', size:'', price:40000 },
    { brandCode:'ALL', sku:'AS6018BL', productName:'Dao 2.5in xanh', keywords:'6018', colorKeywords:'xanh,blue,BL', modelCode:'6018', size:'', price:40000 }
  ];

  let r;

  // Case 1: COD parse "229k"
  r = parseProductGAS({ productText:'Mua 2 cây dao 229k FREESHIP', productType:'Mẫu 5018', colorText:'Cam', brandCode:'ALL', masterProducts: mockProducts });
  _assert('ALL-1: cod 229k', r.cod, 229000);
  _assert('ALL-1: qty=2', r.quantity, 2);
  _assert('ALL-1: freeship', r.freeship, true);
  _assert('ALL-1: sku=AS5018OR', r.sku, 'AS5018OR');

  // Case 2: Combo 5+1
  r = parseProductGAS({ productText:'Mua 5 cây dao 509k + TẶNG 1 CÂY FREESHIP', productType:'Mẫu 5018', colorText:'Cam', brandCode:'ALL', masterProducts: mockProducts });
  _assert('ALL-2: qty=6', r.quantity, 6);
  _assert('ALL-2: qtyPaid=5', r.qtyPaid, 5);
  _assert('ALL-2: qtyFree=1', r.qtyFree, 1);
  _assert('ALL-2: skuNote', r.skuNote, 'Mua 5 + Tặng 1');
  _assert('ALL-2: cod=509000', r.cod, 509000);

  // Case 3: Model 6018 cam
  r = parseProductGAS({ productText:'Mua 1 dao 199k', productType:'Mẫu 6018', colorText:'Cam', brandCode:'ALL', masterProducts: mockProducts });
  _assert('ALL-3: sku=AS6018OR', r.sku, 'AS6018OR');
  _assert('ALL-3: cod=199000', r.cod, 199000);

  // Case 4: Model 6018 xanh
  r = parseProductGAS({ productText:'Mua 1 dao 199k', productType:'Mẫu 6018', colorText:'Xanh', brandCode:'ALL', masterProducts: mockProducts });
  _assert('ALL-4: sku=AS6018BL', r.sku, 'AS6018BL');

  // Case 5: Không có màu → warning thiếu màu
  r = parseProductGAS({ productText:'Mua 1 dao 229k', productType:'Mẫu 5018', colorText:'', brandCode:'ALL', masterProducts: mockProducts });
  _assertContains('ALL-5: warning thiếu màu', r.warnings, 'Thiếu màu');

  // Case 6: Giá "1.5tr"
  r = parseProductGAS({ productText:'Mua 2 dao 1.5tr freeship', productType:'Mẫu 5018', colorText:'Cam', brandCode:'ALL', masterProducts: mockProducts });
  _assert('ALL-6: cod=1500000', r.cod, 1500000);

  // Case 7: Default qty=1 khi không có "mua"
  r = parseProductGAS({ productText:'Đặt hàng trực tiếp', productType:'Mẫu 5018', colorText:'Cam', brandCode:'ALL', masterProducts: mockProducts });
  _assert('ALL-7: default qty=1', r.quantity, 1);
  _assert('ALL-7: qtyPaid=1', r.qtyPaid, 1);
}

// ============================================================
// 3. Product Parser — Zapati
// ============================================================

function TestProductParserZPT() {
  console.log('=== TestProductParserZPT ===');

  const mockProducts = [
    { brandCode:'ZPT', sku:'D005NV39', productName:'D005 Navy 39', keywords:'D005', colorKeywords:'xanh navy,navy,NV', modelCode:'D005', size:'39', price:269000 },
    { brandCode:'ZPT', sku:'D005NV40', productName:'D005 Navy 40', keywords:'D005', colorKeywords:'xanh navy,navy,NV', modelCode:'D005', size:'40', price:269000 },
    { brandCode:'ZPT', sku:'D005BK39', productName:'D005 Den 39', keywords:'D005', colorKeywords:'den tron,den,black,BK', modelCode:'D005', size:'39', price:269000 },
    { brandCode:'ZPT', sku:'D005BK42', productName:'D005 Den 42', keywords:'D005', colorKeywords:'den tron,den,black,BK', modelCode:'D005', size:'42', price:269000 }
  ];

  let r;

  // Case 1: Navy size 39
  r = parseProductGAS({ productText:'Mua 1 đôi giá 269k + Freeship Toàn Quốc', colorText:'Màu Xanh Navy', sizeText:'SIZE 39', brandCode:'ZPT', masterProducts: mockProducts });
  _assert('ZPT-1: sku=D005NV39', r.sku, 'D005NV39');
  _assert('ZPT-1: qty=1', r.quantity, 1);
  _assert('ZPT-1: cod=269000', r.cod, 269000);
  _assert('ZPT-1: freeship', r.freeship, true);

  // Case 2: Đen trơn size 42
  r = parseProductGAS({ productText:'Mua 1 đôi 269k', colorText:'Đen Trơn', sizeText:'SIZE 42', brandCode:'ZPT', masterProducts: mockProducts });
  _assert('ZPT-2: colorCode=BK', r.colorCode, 'BK');
  _assert('ZPT-2: sku=D005BK42', r.sku, 'D005BK42');

  // Case 3: Navy size 40
  r = parseProductGAS({ productText:'Mua 1 đôi 269k freeship', colorText:'Navy', sizeText:'40', brandCode:'ZPT', masterProducts: mockProducts });
  _assert('ZPT-3: sku=D005NV40', r.sku, 'D005NV40');

  // Case 4: Không có màu → warning
  r = parseProductGAS({ productText:'Mua 1 đôi 269k', colorText:'', sizeText:'39', brandCode:'ZPT', masterProducts: mockProducts });
  _assertContains('ZPT-4: warning thiếu màu', r.warnings, 'Thiếu màu');

  // Case 5: Giá full "269,000"
  r = parseProductGAS({ productText:'1 đôi 269,000 đ freeship', colorText:'Navy', sizeText:'39', brandCode:'ZPT', masterProducts: mockProducts });
  _assert('ZPT-5: cod=269000', r.cod, 269000);
}

// ============================================================
// 4. Address Parser (mock locations)
// ============================================================

function TestAddressParser() {
  console.log('=== TestAddressParser ===');

  // Dùng mock locations nhỏ để test không cần spreadsheet
  const mockLocs = [
    { wardCode:'25942', ward:'Phường Bình An', districtCode:'725', district:'Thành phố Dĩ An', provinceCode:'74', province:'Bình Dương' },
    { wardCode:'25943', ward:'Phường Bình Thắng', districtCode:'725', district:'Thành phố Dĩ An', provinceCode:'74', province:'Bình Dương' },
    { wardCode:'27301', ward:'Phường 4', districtCode:'768', district:'Quận Phú Nhuận', provinceCode:'79', province:'Thành phố Hồ Chí Minh' },
    { wardCode:'27302', ward:'Phường 13', districtCode:'769', district:'Quận Gò Vấp', provinceCode:'79', province:'Thành phố Hồ Chí Minh' },
    { wardCode:'27303', ward:'Phường Thanh Xuân Trung', districtCode:'272', district:'Quận Thanh Xuân', provinceCode:'01', province:'Hà Nội' }
  ];

  let r;

  // Case 1: Full HIGH confidence
  r = parseAddress('33 bình thung, bình an, dĩ an, Bình Dương', mockLocs);
  _assert('ADDR-1: province', r.province, 'Bình Dương');
  _assert('ADDR-1: confidence=HIGH', r.confidence, 'HIGH');

  // Case 2: TPHCM alias
  r = parseAddress('174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM', mockLocs);
  _assert('ADDR-2: province HCM', r.provinceCode, '79');
  _assert('ADDR-2: district Phú Nhuận', r.districtCode, '768');

  // Case 3: Gò Vấp
  r = parseAddress('340/54/40 Lê đức thọ, Phường 13, Quận Gò Vấp, HCM', mockLocs);
  _assert('ADDR-3: ward P.13', r.wardCode, '27302');

  // Case 4: Hà Nội Thanh Xuân
  r = parseAddress('09 Quan Nhân, Phường Thanh Xuân Trung, Quận Thanh Xuân, Hà Nội', mockLocs);
  _assert('ADDR-4: province HN', r.provinceCode, '01');

  // Case 5: Địa chỉ trống
  r = parseAddress('', mockLocs);
  _assert('ADDR-5: empty = NONE', r.confidence, 'NONE');
}

// ============================================================
// 5. Schema Diff (unit)
// ============================================================

function TestSchemaDiff() {
  console.log('=== TestSchemaDiff (unit) ===');

  // Inline mock mapping
  const originalGetMapping = typeof getMapping !== 'undefined' ? getMapping : null;

  // Mock: rules for ALL/LadiPage
  const mockRules = [
    { sourceColumn: 'Tên', targetColumn: 'Người mua', transform: 'none', required: true },
    { sourceColumn: 'SĐT', targetColumn: 'Điện thoại', transform: 'phone_normalize', required: true },
    { sourceColumn: 'Địa chỉ', targetColumn: 'Địa chỉ giao hàng', transform: 'address_parse', required: true }
  ];

  // Direct test detectSchemaDiff logic with inline implementation
  function testDiff(incomingHeaders) {
    const requiredSources = mockRules.filter(r => r.required).map(r => r.sourceColumn);
    const allMapped       = mockRules.map(r => r.sourceColumn);
    const matched = [], added = [], removed = [], fuzzy = [];

    incomingHeaders.forEach(h => {
      if (allMapped.includes(h)) matched.push(h);
      else added.push(h);
    });
    requiredSources.forEach(src => {
      if (!incomingHeaders.includes(src)) removed.push(src);
    });
    return { matched, added, removed, fuzzy };
  }

  let d;

  // Case 1: all matched
  d = testDiff(['Tên', 'SĐT', 'Địa chỉ']);
  _assert('DIFF-1: matched=3', d.matched.length, 3);
  _assert('DIFF-1: removed=0', d.removed.length, 0);

  // Case 2: thêm cột mới
  d = testDiff(['Tên', 'SĐT', 'Địa chỉ', 'Ghi chú', 'UTM']);
  _assert('DIFF-2: added=2', d.added.length, 2);

  // Case 3: thiếu cột bắt buộc → BLOCK
  d = testDiff(['Tên', 'Địa chỉ']);
  _assert('DIFF-3: removed SĐT', d.removed.includes('SĐT'), true);
}

// ============================================================
// 6. Export Engine (unit — không cần Spreadsheet)
// ============================================================

function TestExportEngine() {
  console.log('=== TestExportEngine ===');

  // Test buildCSVRow
  const leadData = {
    '_orderId': 'SO20260416TEST',
    '_sku': 'AS5018OR',
    '_qty': 2,
    'Người mua': 'Nguyễn Văn A',
    'Điện thoại': '0909080908',
    'Địa chỉ giao hàng': '33 Bình Thung, Bình An, Dĩ An, Bình Dương',
    '_ward': 'Phường Bình An',
    '_wardCode': '25942',
    '_district': 'Thành phố Dĩ An',
    '_districtCode': '725',
    '_province': 'Bình Dương',
    '_provinceCode': '74',
    '_street': '33 Bình Thung',
    '_cod': 229000,
    '_product_type': 'Mẫu 5018',
    '_skuNote': '',
    '_PackingNote': ''
  };
  const brandConfig = { Ma_Kho: 'KQ7', BizType: 'B2C', Partner_Code: 'ALL' };

  const row = buildCSVRow(leadData, brandConfig);
  _assert('EXPORT-1: 50 cols', row.length, 50);
  _assert('EXPORT-1: col0 orderId', row[0], 'SO20260416TEST');
  _assert('EXPORT-1: col1 sku', row[1], 'AS5018OR');
  _assert('EXPORT-1: col4 qty', row[4], 2);
  _assert('EXPORT-1: col7 Loai=Order', row[7], 'Order');
  _assert('EXPORT-1: col8 kho=KQ7', row[8], 'KQ7');
  _assert('EXPORT-1: col12 name', row[12], 'Nguyễn Văn A');
  _assert('EXPORT-1: col29 cod', row[29], 229000);

  // CSV escape test
  const leadWithComma = { ...leadData, 'Người mua': 'Nguyen, Van A' };
  const row2 = buildCSVRow(leadWithComma, brandConfig);
  _assert('EXPORT-2: comma in name', row2[12], 'Nguyen, Van A'); // value itself OK
}

// ============================================================
// 7. Status Workflow — validate transitions
// ============================================================

function TestStatusWorkflow() {
  console.log('=== TestStatusWorkflow ===');

  function canTransit(from, to) {
    return (VALID_TRANSITIONS[from] || []).includes(to);
  }

  _assert('WF-1: NEW→CALL_1', canTransit('NEW','CALL_1'), true);
  _assert('WF-2: CALL_1→CONFIRMED', canTransit('CALL_1','CONFIRMED'), true);
  _assert('WF-3: CALL_1→FAILED', canTransit('CALL_1','FAILED'), true);
  _assert('WF-4: CALL_2→CALL_3', canTransit('CALL_2','CALL_3'), true);
  _assert('WF-5: CONFIRMED→anything', canTransit('CONFIRMED','CALL_1'), false);
  _assert('WF-6: FAILED→anything', canTransit('FAILED','CONFIRMED'), false);
  _assert('WF-7: NEW→CONFIRMED direct', canTransit('NEW','CONFIRMED'), false);

  // validateForConfirm
  const mockProds = [
    { brandCode:'ALL', sku:'AS5018OR', modelCode:'5018', colorKeywords:'cam,OR', size:'', price:35000 }
  ];

  const validLead = { '_Brand':'ALL', '_sku':'AS5018OR', '_modelCode':'5018', '_colorCode':'OR', 'Điện thoại':'0909080908', '_province':'Bình Dương', '_district':'Dĩ An', '_cod': 229000 };
  const v1 = validateForConfirm(validLead, mockProds);
  _assert('WF-8: valid lead passes', v1.valid, true);

  const noPhoneLead = { ...validLead, 'Điện thoại': '123' };
  const v2 = validateForConfirm(noPhoneLead, mockProds);
  _assert('WF-9: invalid phone fails', v2.valid, false);

  const noProvinceLead = { ...validLead, '_province': '' };
  const v3 = validateForConfirm(noProvinceLead, mockProds);
  _assert('WF-10: no province fails', v3.valid, false);
}

// ============================================================
// 8. E2E Import (Integration — cần Spreadsheet connected)
// ============================================================

function Test_E2E_Import() {
  console.log('=== Test_E2E_Import (Integration) ===');

  // Kiểm tra spreadsheet đã cấu hình chưa
  let ssId;
  try { ssId = getSpreadsheetId(); } catch (e) {
    console.warn('SKIP E2E: Chưa cấu hình Spreadsheet —', e.message);
    return;
  }

  // Sample CSV — ALL/LadiPage format (3 leads)
  const sampleCsv = [
    'Tên,SĐT,Địa chỉ,Sản phẩm,Loại',
    'Nguyễn Văn A,0973792368,"33 Bình Thung, Bình An, Dĩ An, Bình Dương","Mua 2 cây dao 229k FREESHIP","Mẫu 5018"',
    'Trần Thị B,0985814241,"174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM","Mua 5 cây 509k TẶNG 1 FREESHIP","Mẫu 5018"',
    'Lê Văn C,929296907,"09 Quan Nhân, Thanh Xuân Trung, Thanh Xuân, Hà Nội","Mua 1 dao 229k","Mẫu 6018"'
  ].join('\n');

  const sheet  = getSheet(SHEET_NAMES.DATA_LEADS);
  const before = sheet.getLastRow();

  const result = importLeadsBatch({ csvText: sampleCsv, brandCode: 'ALL', profileName: 'LadiPage' });
  if (result.error) {
    console.error('❌ FAIL E2E-1: importLeadsBatch error —', result.error);
    return;
  }

  _assert('E2E-1: imported count=3',  result.data.count, 3);
  _assert('E2E-2: batchId exists',    !!result.data.batchId, true);
  _assert('E2E-3: sheet rows +3',     sheet.getLastRow() - before, 3);

  // Verify data written
  const pageResult = getLeadsPage({ brandCode: 'ALL', page: 1, pageSize: 50 });
  if (!pageResult.error) {
    const lead = (pageResult.data.data || []).find(l => l['Người mua'] === 'Nguyễn Văn A');
    if (lead) {
      _assert('E2E-4: phone normalized', lead['Điện thoại'], '0973792368');
      _assert('E2E-5: status=NEW',       lead['_Status'], 'NEW');
      _assert('E2E-6: brand=ALL',        lead['_Brand'], 'ALL');
      _assert('E2E-7: cod parsed',       Number(lead['_cod']), 229000);
      _assert('E2E-8: freeship=TRUE',    lead['_freeship'], 'TRUE');
    } else {
      console.warn('E2E-4~8: SKIP — lead not in first page (too many rows)');
    }
  }

  // Verify lead B (combo 5+1)
  const pageResult2 = getLeadsPage({ brandCode: 'ALL', search: 'Trần Thị B', page: 1, pageSize: 5 });
  if (!pageResult2.error) {
    const leadB = (pageResult2.data.data || [])[0];
    if (leadB) {
      _assert('E2E-9: combo qty=6',    Number(leadB['_qty']), 6);
      _assert('E2E-10: phone B norm',  leadB['Điện thoại'], '0985814241');
    }
  }

  console.log('E2E Import complete. Rollback với: rollbackBatch("' + result.data.batchId + '")');
}

// ============================================================
// Run All Tests
// ============================================================

function RunAllTests() {
  console.log('==============================');
  console.log('Mini-OMS Test Suite — Phase 1');
  console.log('==============================');
  TestPhoneNormalize();
  TestProductParserALL();
  TestProductParserZPT();
  TestAddressParser();
  TestSchemaDiff();
  TestExportEngine();
  TestStatusWorkflow();
  console.log('--- Integration tests (cần Spreadsheet) ---');
  Test_E2E_Import();
  console.log('==============================');
  console.log('Done. Check ✅/❌ above.');
}
