// test/shipping-zones.test.mjs
// Isolated automated test suite for DANDY Custom Shipping Zones & Regional Delivery Pricing.
// Uses ZERO production Firebase writes (all network calls are mocked with globalThis.fetch).

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_FREE_SHIPPING_THRESHOLD,
  DEFAULT_GHARBIA_CITY,
  DEFAULT_GHARBIA_GOVERNORATE,
  DEFAULT_MANSOURA_CITY,
  DEFAULT_MANSOURA_FEE,
  DEFAULT_MANSOURA_GOVERNORATE,
  GHARBIA_INITIAL_SHIPPING_ZONES,
  INITIAL_SHIPPING_ZONES,
  LEGACY_GOVERNORATE_SHIPPING_RATES,
  MANSOURA_PDF_AREA_NAMES,
  buildShippingSnapshot,
  buildShippingZoneId,
  canonicalizeGovernorateKey,
  filterShippingZones,
  findShippingZoneMatch,
  getCartShippingNotice,
  getLegacyShippingFeeForGovernorate,
  getShippingAreasForCity,
  getShippingCitiesForGovernorate,
  normalizeArabicZoneText,
  parseShippingZonesFromRaw,
  resolveShippingRate,
  validateShippingZoneInput,
} from '../src/utils/shipping-zones.ts';

import {
  getShippingZonesConfig,
  invalidateShippingZonesCache,
} from '../src/utils/shipping-zones-server.ts';

import {
  buildCreateOrderPayload,
  calculateShippingQuote,
  validateCheckoutForm,
} from '../src/scripts/purchase-flow.ts';

test('1. PDF seed contains exactly 131 Mansoura areas (50 EGP) + 4 Gharbia areas = 135 enabled zones, no exact duplicates', () => {
  assert.equal(MANSOURA_PDF_AREA_NAMES.length, 131);
  assert.equal(GHARBIA_INITIAL_SHIPPING_ZONES.length, 4);
  assert.equal(INITIAL_SHIPPING_ZONES.length, 135);

  const exactSet = new Set();
  const idSet = new Set();
  const mansouraZones = INITIAL_SHIPPING_ZONES.filter(
    (z) => z.governorate === DEFAULT_MANSOURA_GOVERNORATE
  );
  assert.equal(mansouraZones.length, 131);

  for (const z of mansouraZones) {
    assert.equal(z.governorate, DEFAULT_MANSOURA_GOVERNORATE);
    assert.equal(z.city, DEFAULT_MANSOURA_CITY);
    assert.equal(z.shippingFee, DEFAULT_MANSOURA_FEE);
    assert.equal(z.currency, 'EGP');
    assert.equal(z.enabled, true);
    assert.ok(!exactSet.has(z.area), `Duplicate area found: ${z.area}`);
    assert.ok(!idSet.has(z.id), `Duplicate ID found: ${z.id}`);
    exactSet.add(z.area);
    idSet.add(z.id);
  }

  for (const z of GHARBIA_INITIAL_SHIPPING_ZONES) {
    assert.equal(z.governorate, DEFAULT_GHARBIA_GOVERNORATE);
    assert.equal(z.city, DEFAULT_GHARBIA_CITY);
    assert.equal(z.currency, 'EGP');
    assert.equal(z.enabled, true);
    assert.ok(!idSet.has(z.id), `Duplicate ID found: ${z.id}`);
    idSet.add(z.id);
  }

  // Verify exact PDF spellings preserved verbatim (including ambiguous pairs kept distinct)
  const expectedVerbatim = [
    '6 اكتوبر',
    'احمد ماهر',
    'اداب',
    'استاد المنصورة (الاستاد)',
    'الامام محمد عبدة',
    'السلخانه',
    'المحافظه',
    'المستشفي الدولي',
    'المستشفي العام',
    'المستشفي العسكري',
    'المشايه السفلية',
    'الهابي لاند',
    'سور المحطه (الهابي لاند)',
    'ترب المسيحين',
    'الحوار',
    'نادي الحوار',
    'جديلة',
    'مساكن جديلة',
    'معسكر جديلة',
    'سندوب',
    'سكة سندوب',
    'مجمع مدارس سندوب',
    'عبدة معروف',
    'مجمع الروضه',
    'مدارس رويال',
    'مدينة النهضه',
    'مصنع الكاكولا',
    'منشية المصطفي',
    'ميدان المحطه',
    'نادي الجزيره',
    'نقابة الاطباء',
  ];
  for (const name of expectedVerbatim) {
    assert.ok(exactSet.has(name), `Missing exact PDF entry: ${name}`);
  }
});

test('2. Arabic normalization matches common variants without altering stored display names', () => {
  assert.equal(canonicalizeGovernorateKey('الدقهلية'), 'Dakahlia');
  assert.equal(canonicalizeGovernorateKey('dakahlia'), 'Dakahlia');
  assert.equal(canonicalizeGovernorateKey('القاهرة'), 'Cairo');
  assert.equal(normalizeArabicZoneText('أحمد ماهر'), normalizeArabicZoneText('احمد ماهر'));
  assert.equal(normalizeArabicZoneText('السلخانة'), normalizeArabicZoneText('السلخانه'));
  assert.equal(normalizeArabicZoneText('المستشفى العام'), normalizeArabicZoneText('المستشفي العام'));

  const m1 = findShippingZoneMatch(INITIAL_SHIPPING_ZONES, {
    governorate: 'الدقهلية',
    city: 'Mansoura',
    area: 'أحمد ماهر',
  });
  assert.equal(m1.matchStatus, 'matched_enabled');
  assert.equal(m1.zone.area, 'احمد ماهر'); // Display spelling unchanged

  const m2 = findShippingZoneMatch(INITIAL_SHIPPING_ZONES, {
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'السلخانة',
  });
  assert.equal(m2.matchStatus, 'matched_enabled');
  assert.equal(m2.zone.area, 'السلخانه');

  const m3 = findShippingZoneMatch(INITIAL_SHIPPING_ZONES, {
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'المستشفى العام',
  });
  assert.equal(m3.matchStatus, 'matched_enabled');
  assert.equal(m3.zone.area, 'المستشفي العام');

  // Filtering and listing helpers
  assert.deepEqual(
    getShippingCitiesForGovernorate(INITIAL_SHIPPING_ZONES, 'Dakahlia'),
    ['المنصورة']
  );
  assert.equal(
    getShippingAreasForCity(INITIAL_SHIPPING_ZONES, 'Dakahlia', 'المنصورة').length,
    131
  );
  const searchHits = filterShippingZones(INITIAL_SHIPPING_ZONES, { query: 'أحمد' });
  assert.ok(searchHits.some((z) => z.area === 'احمد ماهر'));
});

test('3. Shipping rate resolution covers listed, unlisted, other gov, edited, disabled, unknown ID, free threshold, and load failure', () => {
  // Listed Mansoura area => 50 EGP
  const listed = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'حي الجامعة',
    subtotal: 500,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(listed.status, 'matched_zone');
  assert.equal(listed.isCustomZone, true);
  assert.equal(listed.rateType, 'custom_zone');
  assert.equal(listed.shippingFee, 50);
  assert.equal(listed.totalAmount, 550);

  // Unlisted Mansoura area => legacy Dakahlia rate (85 EGP)
  const unlisted = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'منطقة جديدة غير مدرجة',
    subtotal: 500,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(unlisted.status, 'governorate_default');
  assert.equal(unlisted.isCustomZone, false);
  assert.equal(unlisted.shippingFee, 85);
  assert.equal(unlisted.totalAmount, 585);

  // Other city in Dakahlia (e.g. ميت غمر) => legacy Dakahlia rate (85 EGP)
  const otherCity = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'ميت غمر',
    area: 'حي الجامعة', // Even if area name coincides with a Mansoura zone
    subtotal: 500,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(otherCity.status, 'governorate_default');
  assert.equal(otherCity.isCustomZone, false);
  assert.equal(otherCity.shippingFee, 85);

  // Other governorates preserve legacy rates
  for (const [gov, expected] of [
    ['Gharbia', 70],
    ['Cairo', 85],
    ['Fayoum', 100],
    ['Aswan', 120],
  ]) {
    assert.equal(LEGACY_GOVERNORATE_SHIPPING_RATES[gov], expected);
    const r = resolveShippingRate({
      governorate: gov,
      subtotal: 400,
      zones: INITIAL_SHIPPING_ZONES,
    });
    assert.equal(r.shippingFee, expected);
    assert.equal(r.isCustomZone, false);
  }

  // Disabled zone => fallback to legacy rate & explicit disabled_zone status
  const modifiedZones = INITIAL_SHIPPING_ZONES.map((z) =>
    z.area === 'حي الجامعة'
      ? { ...z, enabled: false }
      : z.area === 'توريل'
        ? z
        : z
  );
  const disabledRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'حي الجامعة',
    areaId: 'dz_dakahlia_mansoura_064',
    subtotal: 500,
    zones: modifiedZones,
  });
  assert.equal(disabledRes.status, 'disabled_zone');
  assert.equal(disabledRes.isCustomZone, false);
  assert.equal(disabledRes.shippingFee, 85);

  // Unknown explicit areaId => explicit unknown_zone_id status & safe legacy fallback
  const unknownIdRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'وهمية',
    areaId: 'dz_does_not_exist',
    subtotal: 500,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(unknownIdRes.status, 'unknown_zone_id');
  assert.equal(unknownIdRes.shippingFee, 85);

  // Newly added zone & edited price
  const customZones = [
    ...INITIAL_SHIPPING_ZONES.map((z) =>
      z.area === 'الجلاء' ? { ...z, shippingFee: 65 } : z
    ),
    {
      id: 'dz_cairo_new_001',
      governorate: 'Cairo',
      city: 'القاهرة الجديدة',
      area: 'التجمع الخامس',
      shippingFee: 75,
      currency: 'EGP',
      enabled: true,
    },
  ];
  const editedRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    subtotal: 300,
    zones: customZones,
  });
  assert.equal(editedRes.shippingFee, 65);
  assert.equal(editedRes.totalAmount, 365);

  const newGovRes = resolveShippingRate({
    governorate: 'Cairo',
    city: 'القاهرة الجديدة',
    area: 'التجمع الخامس',
    subtotal: 300,
    zones: customZones,
  });
  assert.equal(newGovRes.shippingFee, 75);
  assert.equal(newGovRes.isCustomZone, true);

  // Free shipping threshold strictly > 2000 EGP
  assert.equal(DEFAULT_FREE_SHIPPING_THRESHOLD, 2000);
  const at2000 = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    subtotal: 2000,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(at2000.isFreeShipping, false);
  assert.equal(at2000.shippingFee, 50);

  const at2001 = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    subtotal: 2001,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(at2001.isFreeShipping, true);
  assert.equal(at2001.shippingFee, 0);
  assert.equal(at2001.rateType, 'free_threshold');
  assert.equal(at2001.baseRate, 50);

  // Fetch failure MUST safely fall back to legacy governorate rate, never 0 EGP
  const failedRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    subtotal: 500,
    zones: [],
    zonesLoadFailed: true,
  });
  assert.equal(failedRes.status, 'zones_unavailable_fallback');
  assert.equal(failedRes.shippingFee, 85);
  assert.notEqual(failedRes.shippingFee, 0);
});

test('4. Cart shipping notice renders accurate AR/EN copy and never misleads other governorates or unlisted areas', () => {
  // General notice before selecting governorate/area
  const generalAr = getCartShippingNotice({ locale: 'ar', zones: INITIAL_SHIPPING_ZONES });
  assert.equal(generalAr.show, true);
  assert.equal(generalAr.variant, 'general');
  assert.match(generalAr.message, /50/);
  assert.match(generalAr.message, /المنصورة/);

  const generalEn = getCartShippingNotice({ locale: 'en', zones: INITIAL_SHIPPING_ZONES });
  assert.equal(generalEn.show, true);
  assert.equal(generalEn.variant, 'general');
  assert.match(generalEn.message, /EGP 50/);
  assert.match(generalEn.message, /Mansoura/);

  // Custom zone selected (edited rate 65 reflects dynamically)
  const editedZones = INITIAL_SHIPPING_ZONES.map((z) =>
    z.area === 'حي الجامعة' ? { ...z, shippingFee: 65 } : z
  );
  const customRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'حي الجامعة',
    subtotal: 400,
    zones: editedZones,
  });
  const customAr = getCartShippingNotice({
    locale: 'ar',
    resolution: customRes,
    zones: editedZones,
  });
  assert.equal(customAr.variant, 'custom_zone');
  assert.equal(customAr.message, 'سعر التوصيل إلى حي الجامعة هو 65 جنيهًا.');

  const customEn = getCartShippingNotice({
    locale: 'en',
    resolution: customRes,
    zones: editedZones,
  });
  assert.equal(customEn.message, 'Delivery to حي الجامعة costs EGP 65.');

  // Non-Mansoura governorate => hidden (does not imply 50 EGP applies)
  const cairoRes = resolveShippingRate({
    governorate: 'Cairo',
    subtotal: 400,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(
    getCartShippingNotice({ locale: 'ar', resolution: cairoRes, zones: INITIAL_SHIPPING_ZONES }).show,
    false
  );

  // Unlisted area inside Dakahlia / Mansoura => hidden
  const unlistedRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'منطقة غير مدرجة',
    subtotal: 400,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(
    getCartShippingNotice({ locale: 'ar', resolution: unlistedRes, zones: INITIAL_SHIPPING_ZONES }).show,
    false
  );

  // Free shipping unlocked
  const freeRes = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    subtotal: 2500,
    zones: INITIAL_SHIPPING_ZONES,
  });
  const freeAr = getCartShippingNotice({ locale: 'ar', resolution: freeRes, zones: INITIAL_SHIPPING_ZONES });
  assert.equal(freeAr.variant, 'free');
  assert.equal(freeAr.show, true);
});

test('5. Admin validation blocks negative, invalid, empty, and duplicate zones while allowing edits on same ID', () => {
  // Negative fee rejected
  const neg = validateShippingZoneInput(
    { governorate: 'Dakahlia', city: 'المنصورة', area: 'منطقة جديدة', shippingFee: -10 },
    INITIAL_SHIPPING_ZONES
  );
  assert.equal(neg.valid, false);

  // NaN / empty fee rejected
  const nanFee = validateShippingZoneInput(
    { governorate: 'Dakahlia', city: 'المنصورة', area: 'منطقة جديدة', shippingFee: 'abc' },
    INITIAL_SHIPPING_ZONES
  );
  assert.equal(nanFee.valid, false);

  // Empty fields rejected
  const empty = validateShippingZoneInput(
    { governorate: '', city: '', area: '', shippingFee: 50 },
    INITIAL_SHIPPING_ZONES
  );
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.length >= 3);

  // Duplicate Arabic normalized name rejected
  const dup = validateShippingZoneInput(
    { governorate: 'Dakahlia', city: 'المنصورة', area: 'أحمد ماهر', shippingFee: 55 },
    INITIAL_SHIPPING_ZONES
  );
  assert.equal(dup.valid, false);
  assert.match(dup.errors[0], /مسجلة بالفعل/);

  // Editing same zone with excludeId succeeds and preserves stable ID format
  const target = INITIAL_SHIPPING_ZONES.find((z) => z.area === 'احمد ماهر');
  const editOk = validateShippingZoneInput(
    { governorate: 'Dakahlia', city: 'المنصورة', area: 'احمد ماهر', shippingFee: 60, enabled: true },
    INITIAL_SHIPPING_ZONES,
    { excludeId: target.id }
  );
  assert.equal(editOk.valid, true);
  assert.equal(editOk.sanitized.shippingFee, 60);

  // New zone ID generator is unique and RTDB-safe
  const newId = buildShippingZoneId('Dakahlia', 'المنصورة', INITIAL_SHIPPING_ZONES.map((z) => z.id));
  assert.match(newId, /^[A-Za-z0-9_-]+$/);
  assert.ok(!INITIAL_SHIPPING_ZONES.some((z) => z.id === newId));
});

test('6. Immutable shipping snapshot on orders is unaffected by subsequent zone edits/deletes', () => {
  const mutableZones = INITIAL_SHIPPING_ZONES.map((z) => ({ ...z }));
  const res = resolveShippingRate({
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    subtotal: 600,
    zones: mutableZones,
  });
  const snapshot = buildShippingSnapshot(res);
  assert.deepEqual(snapshot, {
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    fee: 50,
    baseFee: 50,
    currency: 'EGP',
    rateType: 'custom_zone',
    zoneId: res.zoneId,
    isFreeShipping: false,
  });

  // Mutate source zone array (simulate admin price edit + delete)
  const idx = mutableZones.findIndex((z) => z.area === 'الجلاء');
  mutableZones[idx].shippingFee = 95;
  mutableZones.splice(idx, 1);

  assert.equal(snapshot.fee, 50);
  assert.equal(snapshot.baseFee, 50);
  assert.equal(snapshot.area, 'الجلاء');
});

test('7. purchase-flow quote & order payload keep backward compatibility and never pass client shippingFee', () => {
  // Legacy call without area/zones
  const legacyQuote = calculateShippingQuote(400, 'Cairo');
  assert.equal(legacyQuote.shippingFee, 85);
  assert.equal(legacyQuote.totalAmount, 485);

  // Custom zone call with area
  const zoneQuote = calculateShippingQuote(400, 'Dakahlia', {
    city: 'المنصورة',
    area: 'الجلاء',
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(zoneQuote.shippingFee, 50);
  assert.equal(zoneQuote.isCustomZone, true);
  assert.equal(zoneQuote.totalAmount, 450);

  // Payload WITHOUT area omits area/areaId for legacy compatibility
  const legacyForm = {
    name: 'سارة محمد',
    phone: '01012345678',
    email: '',
    governorate: 'Cairo',
    city: 'المعادي',
    address: 'شارع 9 عمارة 12',
    paymentMethod: 'COD',
    notes: '',
    useSavedAddress: false,
    hasSavedAddress: false,
  };
  assert.equal(validateCheckoutForm(legacyForm).valid, true);
  const legacyPayload = buildCreateOrderPayload({
    form: legacyForm,
    cart: [{ id: 'p1', name: 'Serum', price: 400, quantity: 1 }],
    turnstileToken: 'tok',
  });
  assert.equal('area' in legacyPayload.customer, false);
  assert.equal('areaId' in legacyPayload.customer, false);
  assert.equal('shippingFee' in legacyPayload, false); // Server ALWAYS calculates

  // Payload WITH area includes area & areaId, still omits client shippingFee
  const mansouraForm = {
    ...legacyForm,
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'الجلاء',
    areaId: 'dz_dakahlia_mansoura_017',
  };
  const mansouraPayload = buildCreateOrderPayload({
    form: mansouraForm,
    cart: [{ id: 'p1', name: 'Serum', price: 400, quantity: 1 }],
    turnstileToken: 'tok',
  });
  assert.equal(mansouraPayload.customer.area, 'الجلاء');
  assert.equal(mansouraPayload.customer.areaId, 'dz_dakahlia_mansoura_017');
  assert.equal('shippingFee' in mansouraPayload, false);
});

test('8. Server loader & public/admin APIs handle seed, fetch failure, and unauthenticated admin safely (mocked fetch)', async () => {
  const originalFetch = globalThis.fetch;
  try {
    // (a) RTDB returns null => 135 uninitialized seed zones (131 Mansoura + 4 Gharbia)
    invalidateShippingZonesCache();
    globalThis.fetch = async () =>
      new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } });
    const seedLoaded = await getShippingZonesConfig({ bypassCache: true });
    assert.equal(seedLoaded.ok, true);
    assert.equal(seedLoaded.loadFailed, false);
    assert.equal(seedLoaded.initialized, false);
    assert.equal(seedLoaded.source, 'seed');
    assert.equal(seedLoaded.zones.length, 135);

    // Public API returns 200 with 135 enabled zones only
    const publicApi = await import('../src/pages/api/shipping-zones/public.js');
    const pubOkRes = await publicApi.GET();
    assert.equal(pubOkRes.status, 200);
    const pubOkJson = await pubOkRes.json();
    assert.equal(pubOkJson.ok, true);
    assert.equal(pubOkJson.zones.length, 135);
    assert.equal(pubOkJson.zones.every((z) => z.enabled === true), true);

    // (b) RTDB hard error => loadFailed: true, empty list, NEVER 0 EGP
    invalidateShippingZonesCache();
    globalThis.fetch = async () => new Response('Internal Server Error', { status: 500 });
    const failLoaded = await getShippingZonesConfig({ bypassCache: true });
    assert.equal(failLoaded.ok, false);
    assert.equal(failLoaded.loadFailed, true);
    assert.equal(failLoaded.zones.length, 0);

    const pubFailRes = await publicApi.GET();
    assert.equal(pubFailRes.status, 503);
    const pubFailJson = await pubFailRes.json();
    assert.equal(pubFailJson.loadFailed, true);

    // (c) Parse initialized RTDB envelope respects disabled zone
    const parsedEnv = parseShippingZonesFromRaw({
      version: 1,
      initialized: true,
      zones: {
        z1: {
          id: 'z1',
          governorate: 'Dakahlia',
          city: 'المنصورة',
          area: 'الجلاء',
          shippingFee: 55,
          currency: 'EGP',
          enabled: false,
        },
      },
    });
    assert.equal(parsedEnv.initialized, true);
    assert.equal(parsedEnv.zones.length, 1);
    assert.equal(parsedEnv.zones[0].enabled, false);

    // (d) Mocked adminDb path for server-side resolution (tampered client fee ignored)
    const mockAdminDb = {
      ref: () => ({
        once: async () => ({
          val: () => ({
            version: 1,
            initialized: true,
            zones: {
              dz_dakahlia_mansoura_017: {
                id: 'dz_dakahlia_mansoura_017',
                governorate: 'Dakahlia',
                city: 'المنصورة',
                area: 'الجلاء',
                shippingFee: 50,
                currency: 'EGP',
                enabled: true,
              },
            },
          }),
        }),
      }),
    };
    const dbCfg = await getShippingZonesConfig({ bypassCache: true, adminDb: mockAdminDb });
    assert.equal(dbCfg.source, 'rtdb');
    const verified = resolveShippingRate({
      governorate: 'Dakahlia',
      city: 'المنصورة',
      area: 'الجلاء',
      areaId: 'dz_dakahlia_mansoura_017',
      subtotal: 500,
      zones: dbCfg.zones,
      legacyRateFn: getLegacyShippingFeeForGovernorate,
    });
    assert.equal(verified.shippingFee, 50); // Ignores any client-sent 0/1/999

    // (e) Admin API rejects unauthenticated GET & POST with 401
    const adminApi = await import('../src/pages/api/shipping-zones/admin.js');
    const unauthGet = await adminApi.GET({
      request: new Request('http://localhost:3000/api/shipping-zones/admin', { method: 'GET' }),
    });
    assert.equal(unauthGet.status, 401);

    const unauthPost = await adminApi.POST({
      request: new Request('http://localhost:3000/api/shipping-zones/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DELETE_ZONE', zoneId: 'dz_dakahlia_mansoura_001' }),
      }),
    });
    assert.equal(unauthPost.status, 401);
  } finally {
    globalThis.fetch = originalFetch;
    invalidateShippingZonesCache();
  }
});

test('9. Gharbia (Samanoud) additional zones match exact image names/prices, normalize Arabic variants, and preserve legacy 70 EGP for unlisted Gharbia areas', () => {
  const expected = [
    ['ميت عساس', 15],
    ['كفر حسان', 20],
    ['كفر الثعبانيه', 30],
    ['سمنود', 50],
  ];

  assert.deepEqual(
    getShippingCitiesForGovernorate(INITIAL_SHIPPING_ZONES, 'Gharbia'),
    ['سمنود']
  );

  for (const [area, fee] of expected) {
    const res = resolveShippingRate({
      governorate: 'الغربية',
      city: 'سمنود',
      area,
      subtotal: 400,
      zones: INITIAL_SHIPPING_ZONES,
    });
    assert.equal(res.status, 'matched_zone');
    assert.equal(res.isCustomZone, true);
    assert.equal(res.shippingFee, fee);
    assert.equal(res.totalAmount, 400 + fee);

    const notice = getCartShippingNotice({
      locale: 'ar',
      resolution: res,
      zones: INITIAL_SHIPPING_ZONES,
    });
    assert.equal(notice.show, true);
    assert.equal(notice.variant, 'custom_zone');
    assert.equal(notice.message, `سعر التوصيل إلى ${area} هو ${fee} جنيهًا.`);
  }

  // Normalization check: كفر الثعبانية matches stored verbatim كفر الثعبانيه
  const normMatch = resolveShippingRate({
    governorate: 'Gharbia',
    city: 'Samanoud',
    area: 'كفر الثعبانية',
    subtotal: 300,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(normMatch.status, 'matched_zone');
  assert.equal(normMatch.area, 'كفر الثعبانيه');
  assert.equal(normMatch.shippingFee, 30);

  // Unlisted Gharbia area still falls back to legacy Gharbia rate (70 EGP)
  const unlistedGharbia = resolveShippingRate({
    governorate: 'Gharbia',
    city: 'طنطا',
    area: 'حي آخر',
    subtotal: 400,
    zones: INITIAL_SHIPPING_ZONES,
  });
  assert.equal(unlistedGharbia.status, 'governorate_default');
  assert.equal(unlistedGharbia.shippingFee, 70);
  assert.equal(unlistedGharbia.isCustomZone, false);
});
