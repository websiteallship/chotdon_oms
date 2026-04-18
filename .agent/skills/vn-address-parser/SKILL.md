---
name: vn-address-parser
description: "Address Parser cho địa chỉ Việt Nam: fuzzy matching 10.7K records (Tỉnh/Huyện/Xã), normalize không dấu, bóc tách 3 cấp hành chính + street. Dùng trong module AddressParser.gs của Mini-OMS."
risk: low
source: custom
license: MIT
metadata:
  author: tool_import_oms
  version: "1.0"
  project: Mini-OMS
---

# VN Address Parser — Địa chỉ Việt Nam

Module parse địa chỉ tiếng Việt từ free-text → 3 cấp hành chính (Tỉnh/Huyện/Xã) + street.

## Input/Output

```javascript
parseAddress('33 bình thung, bình an, dĩ an, Bình Dương')
// →
{
  province:     'Bình Dương',
  provinceCode: '74',
  district:     'Thành phố Dĩ An',
  districtCode: '725',
  ward:         'Phường Bình An',
  wardCode:     '25942',
  street:       '33 bình thung',
  confidence:   'HIGH',   // HIGH | MEDIUM | LOW
  warnings:     []
}
```

## Thuật toán

### Bước 1: Normalize text

```javascript
function normalizeVN(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')  // bỏ dấu
    .replace(/đ/g, 'd')
    .replace(/[^\w\s]/g, ' ')          // bỏ ký tự đặc biệt
    .replace(/\s+/g, ' ')
    .trim();
}

// Test
normalizeVN('Phường Bình An') // → 'phuong binh an'
normalizeVN('Tp. Hồ Chí Minh') // → 'tp ho chi minh'
```

### Bước 2: Bỏ prefix hành chính

```javascript
const ADMIN_PREFIXES = [
  /^(tp|thanh pho|tinh|huyen|quan|phuong|xa|thi tran|thi xa|tt)\s+/i
];

function stripAdminPrefix(normalized) {
  let result = normalized;
  ADMIN_PREFIXES.forEach(rx => result = result.replace(rx, ''));
  return result.trim();
}

// stripAdminPrefix('phuong binh an') → 'binh an'
// stripAdminPrefix('quan go vap') → 'go vap'
// stripAdminPrefix('tp ho chi minh') → 'ho chi minh'
```

### Bước 3: Split & Reverse Scan

```javascript
function parseAddress(rawAddress, locations) {
  // locations: array từ getMasterLocation() (cached)
  
  if (!rawAddress || !rawAddress.trim()) {
    return { error: 'Địa chỉ trống', confidence: 'NONE' };
  }
  
  // Split bằng dấu phẩy
  const segments = rawAddress.split(',').map(s => s.trim()).filter(Boolean);
  
  if (segments.length === 0) {
    return { street: rawAddress, confidence: 'NONE', warnings: ['Không parse được'] };
  }
  
  // Reverse scan: segment cuối = Tỉnh, segment kế cuối = Huyện, v.v.
  // Chiến lược: thử match từ cuối lên
  
  let province = null, district = null, ward = null;
  let provinceIdx = -1, districtIdx = -1, wardIdx = -1;
  
  // --- Match Province (segment cuối) ---
  for (let i = segments.length - 1; i >= 0; i--) {
    const norm = stripAdminPrefix(normalizeVN(segments[i]));
    const match = fuzzyMatchProvince(norm, locations);
    if (match) {
      province = match;
      provinceIdx = i;
      break;
    }
  }
  
  // --- Match District (từ segment trước province trở về) ---
  if (province) {
    const districtLocations = locations.filter(l => l.provinceCode === province.provinceCode);
    for (let i = (provinceIdx - 1); i >= 0; i--) {
      const norm = stripAdminPrefix(normalizeVN(segments[i]));
      const match = fuzzyMatchDistrict(norm, districtLocations);
      if (match) {
        district = match;
        districtIdx = i;
        break;
      }
    }
  }
  
  // --- Match Ward (từ segment trước district trở về) ---
  if (district) {
    const wardLocations = locations.filter(l => l.districtCode === district.districtCode);
    for (let i = (districtIdx - 1); i >= 0; i--) {
      const norm = stripAdminPrefix(normalizeVN(segments[i]));
      const match = fuzzyMatchWard(norm, wardLocations);
      if (match) {
        ward = match;
        wardIdx = i;
        break;
      }
    }
  }
  
  // --- Street: segments còn lại (trước ward/district/province) ---
  const usedIndices = new Set([provinceIdx, districtIdx, wardIdx].filter(i => i >= 0));
  const streetSegments = segments.filter((_, i) => !usedIndices.has(i));
  const street = streetSegments.join(', ');
  
  // --- Confidence ---
  const confidence = province && district && ward ? 'HIGH'
    : province && district ? 'MEDIUM'
    : province ? 'LOW'
    : 'NONE';
  
  const warnings = [];
  if (!province) warnings.push('Không tìm được tỉnh/TP');
  if (province && !district) warnings.push('Không tìm được quận/huyện');
  if (district && !ward) warnings.push('Không tìm được phường/xã');
  
  return {
    province:     province?.province || null,
    provinceCode: province?.provinceCode || null,
    district:     district?.district || null,
    districtCode: district?.districtCode || null,
    ward:         ward?.ward || null,
    wardCode:     ward?.wardCode || null,
    street:       street || rawAddress,
    confidence,
    warnings
  };
}
```

### Bước 4: Fuzzy Match Functions

```javascript
// Levenshtein distance
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({length: m+1}, (_, i) => Array.from({length: n+1}, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
  }
  return dp[m][n];
}

function fuzzyMatchProvince(norm, locations) {
  // Unique provinces
  const provinces = {};
  locations.forEach(l => {
    if (!provinces[l.provinceCode]) {
      provinces[l.provinceCode] = {
        provinceCode: l.provinceCode,
        province: l.province,
        norm: stripAdminPrefix(normalizeVN(l.province))
      };
    }
  });
  
  let best = null, bestDist = Infinity;
  
  Object.values(provinces).forEach(p => {
    // Exact match
    if (p.norm === norm || p.norm.includes(norm) || norm.includes(p.norm)) {
      if (levenshtein(p.norm, norm) < bestDist) {
        best = p;
        bestDist = levenshtein(p.norm, norm);
      }
      return;
    }
    // Fuzzy: Levenshtein ≤ 2
    const dist = levenshtein(p.norm, norm);
    if (dist <= 2 && dist < bestDist) {
      best = p;
      bestDist = dist;
    }
  });
  
  return best;
}

function fuzzyMatchDistrict(norm, districtLocations) {
  const districts = {};
  districtLocations.forEach(l => {
    if (!districts[l.districtCode]) {
      districts[l.districtCode] = {
        districtCode: l.districtCode,
        district: l.district,
        provinceCode: l.provinceCode,
        norm: stripAdminPrefix(normalizeVN(l.district))
      };
    }
  });
  
  let best = null, bestDist = Infinity;
  Object.values(districts).forEach(d => {
    const dist = levenshtein(d.norm, norm);
    // Exact or substring match
    if (d.norm === norm || d.norm.includes(norm) || norm.includes(d.norm)) {
      if (dist < bestDist) { best = d; bestDist = dist; }
      return;
    }
    if (dist <= 2 && dist < bestDist) { best = d; bestDist = dist; }
  });
  return best;
}

function fuzzyMatchWard(norm, wardLocations) {
  // Số phường: "P.4" → "phuong 4" → "4" → match "phuong 4"
  // Normalize số phường
  const normExpanded = norm
    .replace(/^p\.?\s*(\d+)$/, 'phuong $1')
    .replace(/^p\s+(\d+)$/, 'phuong $1');
  
  let best = null, bestDist = Infinity;
  wardLocations.forEach(w => {
    const wNorm = stripAdminPrefix(normalizeVN(w.ward));
    const candidates = [norm, normExpanded];
    
    candidates.forEach(cand => {
      if (wNorm === cand || wNorm.includes(cand) || cand.includes(wNorm)) {
        const dist = levenshtein(wNorm, cand);
        if (dist < bestDist) { best = w; bestDist = dist; }
        return;
      }
      const dist = levenshtein(wNorm, cand);
      if (dist <= 2 && dist < bestDist) { best = w; bestDist = dist; }
    });
  });
  return best;
}
```

## Test Cases

```javascript
const TEST_CASES = [
  {
    input: '33 bình thung, bình an, dĩ an, Bình Dương',
    expected: { province: 'Bình Dương', district: 'Thành phố Dĩ An', ward: 'Phường Bình An', street: '33 bình thung' }
  },
  {
    input: '174 Thích Quảng Đức, P.4, Q.Phú Nhuận, TPHCM',
    expected: { province: 'Thành phố Hồ Chí Minh', district: 'Quận Phú Nhuận', ward: 'Phường 4', street: '174 Thích Quảng Đức' }
  },
  {
    input: '340/54/40 Lê đức thọ, Phường 13, Quận Gò Vấp, HCM',
    expected: { province: 'Thành phố Hồ Chí Minh', district: 'Quận Gò Vấp', ward: 'Phường 13' }
  },
  {
    input: 'Đình tri lai thôn tri lai đồng thái ba vì hà nội',
    expected: { province: 'Hà Nội', district: 'Huyện Ba Vì', ward: 'Xã Đồng Thái' }
  },
  {
    input: 'Số 5, Tân Phú, Củ Chi, TP.HCM',
    expected: { province: 'Thành phố Hồ Chí Minh', district: 'Huyện Củ Chi' }
  }
];
```

## Integration vào GAS

```javascript
// AddressParser.gs
function parseAddressGAS(rawAddress) {
  const locations = getMasterLocation(); // từ CacheService
  return parseAddress(rawAddress, locations);
}

// Dùng trong FieldMapping.gs
function applyAddressTransform(rawAddress) {
  const result = parseAddressGAS(rawAddress);
  return {
    'Địa chỉ giao hàng': rawAddress,      // nguyên bản
    'Địa chỉ':           result.street,
    'Tên tỉnh/TP':       result.province,
    'Tên quận/huyện':    result.district,
    'Tên phường/xã':     result.ward,
    'Tỉnh/TP':           result.provinceCode,
    'Quận/huyện':        result.districtCode,
    'Phường/xã':         result.wardCode,
    '_addressConfidence': result.confidence,
    '_addressWarnings':  result.warnings.join('; ')
  };
}
```

## Các alias thường gặp cần normalize

| Input | Normalize thành |
|-------|----------------|
| TPHCM, TP.HCM, HCM, Sài Gòn | ho chi minh |
| HN, Hà Nội | ha noi |
| Q.1, Quận 1, Q1 | quan 1 |  
| P.4, Phường 4, F4 | phuong 4 |
| TP., Tp. | (bỏ prefix) |
| TT. (Thị trấn) | thi tran |

## Khi dùng skill này

Trigger khi:
- Viết hoặc debug `AddressParser.gs`
- Cần parse địa chỉ Việt Nam từ bất kỳ text source nào
- Cần implement fuzzy matching cho địa danh VN
- Test parseAddress() với các edge cases
