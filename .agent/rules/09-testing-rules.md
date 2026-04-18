---
name: 09-testing-rules
description: "Testing rules cho Mini-OMS: test case templates cho ProductParser, AddressParser, PhoneNormalize, StatusWorkflow. Verification checklist trước khi deploy."
type: rule
scope: testing
---

# Testing Rules — Mini-OMS

## 1. Test Locations trong GAS

```javascript
// Mỗi module có 1 hàm test riêng, chạy từ GAS Editor → Run
// Naming: Test_[ModuleName]

function Test_ProductParser()  { /* ... */ }
function Test_AddressParser()  { /* ... */ }
function Test_PhoneNormalize() { /* ... */ }
function Test_FieldMapping()   { /* ... */ }
function Test_ExportEngine()   { /* ... */ }
function Test_All() {
  Test_ProductParser();
  Test_AddressParser();
  Test_PhoneNormalize();
  Test_FieldMapping();
  console.log('=== ALL TESTS DONE ===');
}
```

## 2. Test Helper

```javascript
function _assert(desc, actual, expected) {
  const actualStr   = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr === expectedStr) {
    console.log(`  ✅ PASS: ${desc}`);
    return true;
  } else {
    console.warn(`  ❌ FAIL: ${desc}`);
    console.warn(`     Got:      ${actualStr}`);
    console.warn(`     Expected: ${expectedStr}`);
    return false;
  }
}

function _runSuite(suiteName, cases, testFn) {
  console.log(`\n=== ${suiteName} ===`);
  let pass = 0;
  cases.forEach((tc, i) => {
    const result = testFn(tc.input);
    const ok = _assert(`Case ${i+1}: ${tc.desc}`, 
      _pick(result, Object.keys(tc.expected)), 
      tc.expected);
    if (ok) pass++;
  });
  console.log(`${suiteName}: ${pass}/${cases.length} passed\n`);
}

function _pick(obj, keys) {
  return Object.fromEntries(keys.map(k => [k, obj[k]]));
}
```

## 3. ProductParser Test Cases

```javascript
function Test_ProductParser() {
  _runSuite('ProductParser', [
    // --- Dao cắt Allship ---
    {
      desc: 'Mua 2, model 5018, no color → warn thiếu màu, qty=2, cod=229000',
      input: { productText: 'Mua 2 cây dao cắt 229k + FREESHIP', productType: 'Mẫu 5018 - Dùng cho băng keo rộng 4-5 cm', brandCode: 'ALL' },
      expected: { quantity: 2, qtyPaid: 2, qtyFree: 0, cod: 229000, freeship: true }
    },
    {
      desc: 'Combo 5+1 tặng',
      input: { productText: 'Mua 5 cây dao cắt 509k + TẶNG 1 CÂY + FREESHIP', productType: 'Mẫu 5018', brandCode: 'ALL' },
      expected: { quantity: 6, qtyPaid: 5, qtyFree: 1, cod: 509000, skuNote: 'Mua 5 + Tặng 1' }
    },
    {
      desc: 'Model 6018, màu cam',
      input: { productText: 'Mua 1 cây 199k', productType: 'Mẫu 6018', colorText: 'Cam', brandCode: 'ALL' },
      expected: { colorCode: 'OR', cod: 199000, quantity: 1 }
    },
    {
      desc: 'Model 5018, màu xanh dương',
      input: { productText: 'Mua 3 cây 689k', productType: 'Mẫu 5018', colorText: 'Xanh dương', brandCode: 'ALL' },
      expected: { colorCode: 'BL', quantity: 3, cod: 689000 }
    },
    // --- Zapati ---
    {
      desc: 'Zapati 1 đôi xanh navy size 39, COD=269k',
      input: { productText: 'Mua 1 đôi giá 269k + Freeship Toàn Quốc', colorText: 'Màu Xanh Navy', sizeText: 'SIZE 39', brandCode: 'ZPT' },
      expected: { quantity: 1, cod: 269000, freeship: true, colorCode: 'NV', size: '39' }
    },
    {
      desc: 'Zapati đen trơn size 42',
      input: { productText: 'Mua 1 đôi 269k', colorText: 'Đen Trơn', sizeText: 'SIZE 42', brandCode: 'ZPT' },
      expected: { colorCode: 'BK', size: '42', quantity: 1, cod: 269000 }
    },
    {
      desc: 'Zapati nâu size 40',
      input: { productText: 'Mua 1 đôi 299k', colorText: 'Nâu', sizeText: 'SIZE 40', brandCode: 'ZPT' },
      expected: { colorCode: 'BR', size: '40' }
    },
    // --- Edge cases ---
    {
      desc: 'Giá dạng 1.5tr',
      input: { productText: 'Mua 2 đôi 1.5tr freeship', brandCode: 'ZPT' },
      expected: { cod: 1500000, quantity: 2 }
    },
    {
      desc: 'Không có mua → default qty=1',
      input: { productText: 'Sản phẩm chốt trực tiếp', brandCode: 'ALL' },
      expected: { qtyPaid: 1, quantity: 1 }
    },
    {
      desc: 'COD có số 0: 1k → 1000',
      input: { productText: 'Mua 10 cây 229k', productType: 'Mẫu 5018', brandCode: 'ALL' },
      expected: { quantity: 10, cod: 229000 }
    }
  ], (input) => parseProductGAS(input));
}
```

## 4. AddressParser Test Cases

```javascript
function Test_AddressParser() {
  _runSuite('AddressParser', [
    {
      desc: 'Dĩ An, Bình Dương (đầy đủ 3 cấp)',
      input: '33 bình thung, bình an, dĩ an, Bình Dương',
      expected: { province: 'Bình Dương', confidence: 'HIGH' }
      // Kiểm tra district.includes('Dĩ An'), ward.includes('Bình An')
    },
    {
      desc: 'TPHCM alias',
      input: '174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM',
      expected: { confidence: 'HIGH' }
    },
    {
      desc: 'Phường viết tắt P.4',
      input: '100 Lê Lợi, P.4, Q.Gò Vấp, HCM',
      expected: { confidence: 'HIGH' }
    },
    {
      desc: 'Gò Vấp',
      input: '340/54/40 Lê đức thọ, Phường 13, Quận Gò Vấp, HCM',
      expected: { confidence: 'HIGH' }
    },
    {
      desc: 'Hà Nội, huyện Ba Vì',
      input: 'Đình tri lai thôn tri lai đồng thái ba vì hà nội',
      expected: { confidence: 'HIGH' }
    },
    {
      desc: 'Chỉ có tỉnh → LOW confidence',
      input: 'Số 5, Bình Dương',
      expected: { confidence: 'LOW' }
    },
    {
      desc: 'Địa chỉ không parse được → NONE',
      input: 'abc xyz',
      expected: { confidence: 'NONE' }
    },
    {
      desc: 'Street giữ nguyên khi không map được',
      input: '123 đường ABC, Hà Nội',
      expected: { street: '123 đường ABC' }
    }
  ], (input) => parseAddressGAS(input));
}
```

## 5. Phone Normalize Test Cases

```javascript
function Test_PhoneNormalize() {
  _runSuite('PhoneNormalize', [
    { desc: '84 prefix',   input: '84973792368', expected: { normalized: '0973792368', warning: null } },
    { desc: '+84 prefix',  input: '+84985814241',expected: { normalized: '0985814241', warning: null } },
    { desc: '9 digits',    input: '929296907',   expected: { normalized: '0929296907', warning: null } },
    { desc: '10 digits OK',input: '0909080908',  expected: { normalized: '0909080908', warning: null } },
    { desc: 'Dấu cách',    input: '097 379 2368',expected: { normalized: '0973792368', warning: null } },
    { desc: 'Số lạ 7 digits', input: '1234567', expected: { warning: 'SĐT không đúng định dạng: 1234567' } },
    { desc: 'Empty', input: '', expected: { normalized: '' } },
  ], (input) => normalizePhone(input));
}
```

## 6. COD Parse Test Cases

```javascript
function Test_CODParse() {
  _runSuite('CODParse', [
    { desc: '229k', input: 'Mua 2 cây 229k', expected: { cod: 229000 } },
    { desc: '509k', input: 'Mua 5 cây 509k + TẶNG 1', expected: { cod: 509000 } },
    { desc: '1.5tr', input: 'Mua 2 đôi 1.5tr', expected: { cod: 1500000 } },
    { desc: '1tr', input: 'Giá 1tr', expected: { cod: 1000000 } },
    { desc: '269,000', input: 'Giá 269,000 đ', expected: { cod: 269000 } },
    { desc: 'Không có giá', input: 'Chỉ lấy 1 cái', expected: { cod: null } },
    { desc: '199k + freeship', input: 'Mua 1 cây 199k + FREESHIP', expected: { cod: 199000 } },
  ], (input) => parseCOD(input));
}
```

## 7. Status Transition Tests

```javascript
function Test_StatusTransition() {
  _runSuite('StatusTransition', [
    { desc: 'NEW→CALL_1 OK',     input: { from: 'NEW',    to: 'CALL_1' },    expected: { allowed: true } },
    { desc: 'NEW→CONFIRMED FAIL',input: { from: 'NEW',    to: 'CONFIRMED' }, expected: { allowed: false } },
    { desc: 'CALL_1→CONFIRMED OK',input:{ from: 'CALL_1', to: 'CONFIRMED'}, expected: { allowed: true } },
    { desc: 'CONFIRMED→CALL_1 FAIL',input:{from:'CONFIRMED',to:'CALL_1'},  expected: { allowed: false } },
    { desc: 'CALL_3→FAILED OK',  input: { from: 'CALL_3', to: 'FAILED' },   expected: { allowed: true } },
    { desc: 'FAILED→NEW FAIL',   input: { from: 'FAILED', to: 'NEW' },      expected: { allowed: false } },
  ], (input) => ({ allowed: canTransition(input.from, input.to) }));
}
```

## 8. End-to-End Import Test

```javascript
function Test_E2E_Import() {
  // Đọc file CSV mẫu từ Drive (cần có file drive)
  // Hoặc hardcode một vài rows
  
  const sampleCsvText = `Ngày,Tên,SĐT,Địa chỉ,Sản phẩm,Loại,Ghi chú
2026-04-14 6:21:37,Nguyễn minh Hải,84973792368,"33 bình thung, bình an, dĩ an, Bình Dương","Mua 2 cây dao cắt 229k + FREESHIP","Mẫu 5018 - Dùng cho băng keo rộng 4 - 5 cm",ok
2026-04-14 7:15:00,Trần Thị Mai,0899897776,"174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM","Mua 5 cây dao cắt 509k + TẶNG 1 CÂY + FREESHIP","Mẫu 6018",freeship`;
  
  const result = processImportBatch(sampleCsvText, 'ALL', 'LadiPage');
  
  console.log('E2E Import result:', result);
  console.assert(result.count === 2, 'Should import 2 rows');
  console.assert(!result.error, 'Should not have error');
  
  // Verify rows in sheet
  const { rows, headers } = getAllLeads();
  const imported = rows.filter(r => r[headers.indexOf('_Brand')] === 'ALL');
  console.log('Leads in sheet after import:', imported.length);
}
```

## 9. Verification Checklist trước Deploy

### Backend (GAS)

- [ ] `Test_All()` chạy không có FAIL
- [ ] Import 10 rows LadiPage → verify `Data_Leads` sheet
- [ ] Import 2 rows Zapati → verify `Data_Leads` sheet
- [ ] Address parse cho 5 địa chỉ thực → confidence HIGH
- [ ] Status workflow: NEW→CALL_1→CONFIRMED → verify `_StatusLog`
- [ ] Export CSV: 1 order CONFIRMED → 50-col CSV đúng format
- [ ] CacheService: run `getMasterLocation()` lần 2 → từ cache (log "Cache miss" chỉ 1 lần)

### Frontend (WebApp.html)

- [ ] App load trong < 3s (kể cả data)
- [ ] Brand switcher thay đổi → table reload đúng brand
- [ ] Leads table hiển thị đúng status badge màu
- [ ] `⚠️ Thiếu màu` hiện khi colorCode null
- [ ] Slide-over mở đúng khi click row
- [ ] Nút "Chốt đơn" disabled khi thiếu màu
- [ ] FAILED flow: dropdown lý do hiện, "Khác" → textarea ghi chú
- [ ] Import: upload CSV → schema diff banner hiện → import → leads table cập nhật
- [ ] Export: checkbox → "Export CSV" → download file đúng

### Google Sheets Verification

- [ ] `Config_Brand`: 2 brands ALL, ZPT active
- [ ] `Config_Mapping`: LadiPage mapping cho ALL và ZPT
- [ ] `Master_Product`: ALL có 4 SKU, ZPT có đủ SKU
- [ ] `Master_Location`: 10,776 rows đúng
- [ ] Clone flow: source gốc không bị sửa

## 10. Manual Test Protocol

```
1. Mở Web App URL
2. Vào Settings → paste Google Sheet URL → Setup
3. Vào Import → Brand: ALL, Profile: LadiPage
4. Upload file "2026 - DATA DAO CẮT BĂNG KEO - LadiPage.csv"
5. Kiểm tra Schema Diff (expected: ✅ 5/5 matched, ⚠️ 1-2 cột mới)
6. Confirm Import
7. Vào Chốt Đơn → kiểm tra leads hiện
8. Click row → slide-over mở
9. Kiểm tra: tên, SĐT normalized, địa chỉ parsed
10. Thiếu màu → "⚠️ Thiếu màu" hiện, "Chốt đơn" disabled
11. Chọn màu → "Chốt đơn" enable
12. Bấm "Gọi L1" → status badge đổi sang Gọi lần 1
13. Bấm "Chốt đơn" → validate → confirm → status "Đã chốt"
14. Vào Quản Lý Đơn → checkbox → Export CSV
15. Mở CSV → verify 50 cols đúng
```
