// ============================================================
// AddressParser.gs — Module 3: VN Address Parser
// Mini-OMS | Phase 1
// ============================================================

// ============================================================
// Admin prefix patterns cần strip
// ============================================================

const ADMIN_PREFIXES = [
  /^(tp|thanh pho|tinh|huyen|quan|phuong|xa|thi tran|thi xa|tt|f)\s+/i
];

// ============================================================
// Alias map: normalize tắt → chuẩn (normalize no accent)
// ============================================================

const PROVINCE_ALIASES = {
  'tphcm':     'ho chi minh',
  'tp hcm':    'ho chi minh',
  'tp.hcm':    'ho chi minh',
  'hcm':       'ho chi minh',
  'sai gon':   'ho chi minh',
  'hn':        'ha noi',
  'ha noi':    'ha noi',
  'da nang':   'da nang',
  'can tho':   'can tho'
};

// ============================================================
// Normalize helpers
// ============================================================

function normalizeVN(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAdminPrefix(normalized) {
  let result = normalized;
  ADMIN_PREFIXES.forEach(rx => { result = result.replace(rx, ''); });
  return result.trim();
}

function applyAliases(normalized) {
  return PROVINCE_ALIASES[normalized] || normalized;
}

// ============================================================
// Levenshtein distance
// ============================================================

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = [];
  for (let i = 0; i <= m; i++) {
    dp[i] = new Array(n + 1);
    dp[i][0] = i;
  }
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i-1] === b[j-1]) {
        dp[i][j] = dp[i-1][j-1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
      }
    }
  }
  return dp[m][n];
}

// ============================================================
// Fuzzy match functions
// ============================================================

function normalizeForMatch(raw) {
  return applyAliases(stripAdminPrefix(normalizeVN(raw)));
}

function fuzzyMatchProvince(norm, locations) {
  // Build unique provinces map
  const provinces = {};
  locations.forEach(l => {
    if (!provinces[l.provinceCode]) {
      provinces[l.provinceCode] = {
        provinceCode: l.provinceCode,
        province:     l.province,
        norm:         normalizeForMatch(l.province)
      };
    }
  });

  let best = null, bestDist = Infinity;
  Object.values(provinces).forEach(p => {
    const pNorm = p.norm;
    // Exact or contains
    if (pNorm === norm || pNorm.includes(norm) || norm.includes(pNorm)) {
      const d = levenshtein(pNorm, norm);
      if (d < bestDist) { best = p; bestDist = d; }
      return;
    }
    // Fuzzy ≤ 2
    const d = levenshtein(pNorm, norm);
    if (d <= 2 && d < bestDist) { best = p; bestDist = d; }
  });
  return best;
}

function fuzzyMatchDistrict(norm, districtLocations) {
  const districts = {};
  districtLocations.forEach(l => {
    if (!districts[l.districtCode]) {
      districts[l.districtCode] = {
        districtCode: l.districtCode,
        district:     l.district,
        provinceCode: l.provinceCode,
        norm:         normalizeForMatch(l.district)
      };
    }
  });

  let best = null, bestDist = Infinity;
  Object.values(districts).forEach(d => {
    const dNorm = d.norm;
    if (dNorm === norm || dNorm.includes(norm) || norm.includes(dNorm)) {
      const dist = levenshtein(dNorm, norm);
      if (dist < bestDist) { best = d; bestDist = dist; }
      return;
    }
    const dist = levenshtein(dNorm, norm);
    if (dist <= 2 && dist < bestDist) { best = d; bestDist = dist; }
  });
  return best;
}

function fuzzyMatchWard(norm, wardLocations) {
  // Normalize số phường: "p.4" → "phuong 4", "f4" → "phuong 4"
  const normExpanded = norm
    .replace(/^p\.?\s*(\d+)$/, 'phuong $1')
    .replace(/^f\s*(\d+)$/, 'phuong $1')
    .replace(/^phuong(\d+)$/, 'phuong $1');

  let best = null, bestDist = Infinity;
  wardLocations.forEach(w => {
    const wNorm = normalizeForMatch(w.ward);
    const candidates = [norm, normExpanded];

    candidates.forEach(cand => {
      if (wNorm === cand || wNorm.includes(cand) || cand.includes(wNorm)) {
        const d = levenshtein(wNorm, cand);
        if (d < bestDist) { best = w; bestDist = d; }
        return;
      }
      const d = levenshtein(wNorm, cand);
      if (d <= 2 && d < bestDist) { best = w; bestDist = d; }
    });
  });
  return best;
}

// ============================================================
// Core parse function
// ============================================================

function parseAddress(rawAddress, locations) {
  if (!rawAddress || !String(rawAddress).trim()) {
    return { province: null, district: null, ward: null, street: '', confidence: 'NONE', warnings: ['Địa chỉ trống'] };
  }

  const segments = String(rawAddress).split(',').map(s => s.trim()).filter(Boolean);
  if (segments.length === 0) {
    return { street: rawAddress, confidence: 'NONE', warnings: ['Không parse được địa chỉ'] };
  }

  let province = null, district = null, ward = null;
  let provinceIdx = -1, districtIdx = -1, wardIdx = -1;

  // 1. Match Province (scan từ cuối lên)
  for (let i = segments.length - 1; i >= 0; i--) {
    const norm = normalizeForMatch(segments[i]);
    const match = fuzzyMatchProvince(norm, locations);
    if (match) { province = match; provinceIdx = i; break; }
  }

  // 2. Match District (trước provinceIdx)
  if (province) {
    const distLocs = locations.filter(l => l.provinceCode === province.provinceCode);
    for (let i = provinceIdx - 1; i >= 0; i--) {
      const norm = normalizeForMatch(segments[i]);
      const match = fuzzyMatchDistrict(norm, distLocs);
      if (match) { district = match; districtIdx = i; break; }
    }
  }

  // 3. Match Ward (trước districtIdx)
  if (district) {
    const wardLocs = locations.filter(l => l.districtCode === district.districtCode);
    for (let i = districtIdx - 1; i >= 0; i--) {
      const norm = normalizeForMatch(segments[i]);
      const match = fuzzyMatchWard(norm, wardLocs);
      if (match) { ward = match; wardIdx = i; break; }
    }
  }

  // 4. Street = segments không được dùng
  const usedIdx = new Set([provinceIdx, districtIdx, wardIdx].filter(i => i >= 0));
  const streetParts = segments.filter((_, i) => !usedIdx.has(i));
  const street = streetParts.join(', ');

  // 5. Confidence
  const confidence = province && district && ward ? 'HIGH'
    : province && district ? 'MEDIUM'
    : province ? 'LOW'
    : 'NONE';

  const warnings = [];
  if (!province) warnings.push('Không tìm được tỉnh/TP');
  if (province && !district) warnings.push('Không tìm được quận/huyện');
  if (district && !ward) warnings.push('Không tìm được phường/xã');

  return {
    province:     province ? province.province     : null,
    provinceCode: province ? province.provinceCode : null,
    district:     district ? district.district     : null,
    districtCode: district ? district.districtCode : null,
    ward:         ward     ? ward.ward             : null,
    wardCode:     ward     ? ward.wardCode         : null,
    street:       street   || String(rawAddress),
    confidence,
    warnings
  };
}

// ============================================================
// CacheService — chunk Master_Location (10.7K rows ~2MB)
// ============================================================

function getMasterLocation() {
  // Try cache first
  const cached = getCachedLocations();
  if (cached) return cached;

  // Fallback: đọc từ Sheet
  const sheet = getSheet(SHEET_NAMES.MASTER_LOCATION);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  const headers = data[0];
  const locations = data.slice(1).map(row => ({
    wardCode:     String(row[headers.indexOf('WardCode')]     || ''),
    ward:         String(row[headers.indexOf('WardName')]     || ''),
    districtCode: String(row[headers.indexOf('DistrictCode')] || ''),
    district:     String(row[headers.indexOf('DistrictName')] || ''),
    provinceCode: String(row[headers.indexOf('ProvinceCode')] || ''),
    province:     String(row[headers.indexOf('ProvinceName')] || '')
  }));

  cacheLocations(locations);
  return locations;
}

function getCachedLocations() {
  try {
    const cache = CacheService.getScriptCache();
    const meta = cache.get('LOCATION_META');
    if (!meta) return null;

    const { chunks } = JSON.parse(meta);
    let jsonStr = '';
    for (let i = 0; i < chunks; i++) {
      const part = cache.get(CACHE_KEY_PREFIX + i);
      if (!part) return null; // chunk bị expire
      jsonStr += part;
    }
    return JSON.parse(jsonStr);
  } catch (e) {
    console.warn('Cache miss (parse error):', e.message);
    return null;
  }
}

function cacheLocations(locations) {
  try {
    const cache = CacheService.getScriptCache();
    const jsonStr = JSON.stringify(locations);
    const entries = {};
    const chunkCount = Math.ceil(jsonStr.length / MAX_CACHE_CHUNK_SIZE);

    for (let i = 0; i < chunkCount; i++) {
      entries[CACHE_KEY_PREFIX + i] = jsonStr.slice(i * MAX_CACHE_CHUNK_SIZE, (i + 1) * MAX_CACHE_CHUNK_SIZE);
    }
    entries['LOCATION_META'] = JSON.stringify({ chunks: chunkCount });
    cache.putAll(entries, CACHE_TTL);
  } catch (e) {
    console.warn('Cache write failed:', e.message);
  }
}

function invalidateLocationCache() {
  try {
    const cache = CacheService.getScriptCache();
    const meta = cache.get('LOCATION_META');
    if (meta) {
      const { chunks } = JSON.parse(meta);
      const keys = ['LOCATION_META'];
      for (let i = 0; i < chunks; i++) keys.push(CACHE_KEY_PREFIX + i);
      cache.removeAll(keys);
    }
  } catch (e) {
    console.warn('Cache invalidate failed:', e.message);
  }
}

// ============================================================
// Public GAS API
// ============================================================

function parseAddressGAS(rawAddress) {
  try {
    const locations = getMasterLocation();
    const result = parseAddress(rawAddress, locations);
    return { data: result, error: null };
  } catch(e) {
    return { data: null, error: e.message };
  }
}
