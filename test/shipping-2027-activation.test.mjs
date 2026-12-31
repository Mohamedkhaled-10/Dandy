// test/shipping-2027-activation.test.mjs
// Isolated automated test suite for DANDY Cosmetics 2027 Egypt Post Shipping Update
// and Scheduled Activation on 2027-01-01 00:00:00 Africa/Cairo.
// Uses simulated timestamps only — zero production clock or database mutations.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_FREE_SHIPPING_THRESHOLD,
  DEFAULT_UNKNOWN_GOV_FEE_2027,
  DEFAULT_UNKNOWN_GOV_FEE_LEGACY,
  EGYPT_POST_2027_ADDITIONAL_KG_FEE,
  EGYPT_POST_2027_BASE_WEIGHT_KG,
  EGYPT_POST_2027_VOLUME_RATES,
  GOVERNORATE_SHIPPING_RATES_2027,
  INITIAL_SHIPPING_ZONES,
  LEGACY_GOVERNORATE_SHIPPING_RATES,
  SHIPPING_PRICING_TIMEZONE,
  SHIPPING_PRICING_VERSION_2027,
  SHIPPING_PRICING_VERSION_LEGACY,
  buildShippingSnapshot,
  formatShippingAmount,
  getActiveGovernorateShippingRates,
  getActiveShippingFeeForGovernorate,
  getActiveShippingPricingSchedule,
  getCairoDateTimeParts,
  getLegacyShippingFeeForGovernorate,
  isShippingPricing2027Active,
  resolveShippingRate,
} from '../src/utils/shipping-zones.ts';

import {
  buildCreateOrderPayload,
  calculateShippingQuote,
  getShippingFeeForGovernorate,
} from '../src/scripts/purchase-flow.ts';

import {
  calculateOrderFinancials,
  formatEGP,
  getShippingFeeForGov,
} from '../src/utils/email-service.ts';

// Exact UTC instants corresponding to Africa/Cairo winter time (EET = UTC+2 on Dec 31 2026 / Jan 1 2027)
const JUST_BEFORE_CAIRO = '2026-12-31T21:59:59.000Z'; // 2026-12-31 23:59:59 Africa/Cairo
const EXACT_MIDNIGHT_CAIRO = '2026-12-31T22:00:00.000Z'; // 2027-01-01 00:00:00 Africa/Cairo
const ONE_SEC_AFTER_CAIRO = '2026-12-31T22:00:01.000Z'; // 2027-01-01 00:00:01 Africa/Cairo
const JAN_2_2027_CAIRO = '2027-01-02T10:00:00.000Z'; // 2027-01-02 12:00:00 Africa/Cairo
const JAN_15_2027_CAIRO = '2027-01-15T12:00:00.000Z';
const SUMMER_2027_CAIRO = '2027-06-15T12:00:00.000Z';
const JAN_2028_CAIRO = '2028-01-01T00:00:00.000Z';

// Exact 27 governorates comparison table extracted verbatim from uploaded Egypt Post PDF/image:
// "قائمة أسعار وصلها بالاوزان شاملة ضريبة القيمة المضافة و التأمين من 1/1/2027"
const EXPECTED_ALL_27_RATES = [
  ['Cairo', 'القاهرة', 85, 91.7],
  ['Giza', 'الجيزة', 85, 91.7],
  ['Alexandria', 'الإسكندرية', 85, 91.7],
  ['Beheira', 'البحيرة', 85, 91.7],
  ['Qalyubia', 'القليوبية', 85, 91.7],
  ['Gharbia', 'الغربية', 70, 80],
  ['Monufia', 'المنوفية', 85, 91.7],
  ['Damietta', 'دمياط', 85, 91.7],
  ['Dakahlia', 'الدقهلية', 85, 91.7],
  ['Kafr El Sheikh', 'كفر الشيخ', 85, 91.7],
  ['Matrouh', 'مطروح', 120, 154.4],
  ['Suez', 'السويس', 85, 103.1],
  ['Ismailia', 'الإسماعيلية', 85, 103.1],
  ['Port Said', 'بورسعيد', 85, 103.1],
  ['Sharqia', 'الشرقية', 85, 91.7],
  ['Fayoum', 'الفيوم', 100, 125.9],
  ['Beni Suef', 'بني سويف', 100, 125.9],
  ['Minya', 'المنيا', 100, 125.9],
  ['Assiut', 'أسيوط', 120, 148.7],
  ['Sohag', 'سوهاج', 120, 148.7],
  ['Qena', 'قنا', 120, 148.7],
  ['Aswan', 'أسوان', 120, 148.7],
  ['Luxor', 'الأقصر', 120, 148.7],
  ['New Valley', 'الوادي الجديد', 120, 154.4],
  ['Red Sea', 'البحر الأحمر', 120, 154.4],
  ['North Sinai', 'شمال سيناء', 120, 154.4],
  ['South Sinai', 'جنوب سيناء', 120, 154.4],
];

test('1. Cairo timezone activation boundary switches cleanly at 2027-01-01 00:00:00 Africa/Cairo', () => {
  assert.equal(SHIPPING_PRICING_TIMEZONE, 'Africa/Cairo');

  const beforeParts = getCairoDateTimeParts(JUST_BEFORE_CAIRO);
  assert.deepEqual(beforeParts, { year: 2026, month: 12, day: 31, hour: 23, minute: 59, second: 59 });
  assert.equal(isShippingPricing2027Active(JUST_BEFORE_CAIRO), false);

  const midnightParts = getCairoDateTimeParts(EXACT_MIDNIGHT_CAIRO);
  assert.deepEqual(midnightParts, { year: 2027, month: 1, day: 1, hour: 0, minute: 0, second: 0 });
  assert.equal(isShippingPricing2027Active(EXACT_MIDNIGHT_CAIRO), true);

  assert.equal(isShippingPricing2027Active(ONE_SEC_AFTER_CAIRO), true);
  assert.equal(isShippingPricing2027Active(JAN_2_2027_CAIRO), true);
  assert.equal(isShippingPricing2027Active(JAN_15_2027_CAIRO), true);
  assert.equal(isShippingPricing2027Active(SUMMER_2027_CAIRO), true);
  assert.equal(isShippingPricing2027Active(JAN_2028_CAIRO), true);

  // Schedule metadata
  const legacySchedule = getActiveShippingPricingSchedule(JUST_BEFORE_CAIRO);
  assert.equal(legacySchedule.version, SHIPPING_PRICING_VERSION_LEGACY);
  assert.equal(legacySchedule.is2027Active, false);
  assert.equal(legacySchedule.unknownGovernorateFee, DEFAULT_UNKNOWN_GOV_FEE_LEGACY);

  const newSchedule = getActiveShippingPricingSchedule(EXACT_MIDNIGHT_CAIRO);
  assert.equal(newSchedule.version, SHIPPING_PRICING_VERSION_2027);
  assert.equal(newSchedule.is2027Active, true);
  assert.equal(newSchedule.unknownGovernorateFee, DEFAULT_UNKNOWN_GOV_FEE_2027);

  // Timezone-independent representation: same instant in Pacific / Tokyo / Cairo offset gives identical result
  assert.equal(isShippingPricing2027Active('2026-12-31T13:59:59-08:00'), false);
  assert.equal(isShippingPricing2027Active('2026-12-31T14:00:00-08:00'), true);
  assert.equal(isShippingPricing2027Active('2027-01-01T06:59:59+09:00'), false);
  assert.equal(isShippingPricing2027Active('2027-01-01T07:00:00+09:00'), true);
  assert.equal(isShippingPricing2027Active('2026-12-31T23:59:59+02:00'), false);
  assert.equal(isShippingPricing2027Active('2027-01-01T00:00:00+02:00'), true);

  // 2027-01-01 00:00:00 UTC is already 02:00 AM Cairo -> MUST be active
  assert.equal(isShippingPricing2027Active('2027-01-01T00:00:00.000Z'), true);
});

test('2. All 27 governorates match legacy prices before activation and exact Egypt Post 2027 prices after activation (EN & AR)', () => {
  assert.equal(Object.keys(LEGACY_GOVERNORATE_SHIPPING_RATES).length, 27);
  assert.equal(Object.keys(GOVERNORATE_SHIPPING_RATES_2027).length, 27);
  assert.equal(EXPECTED_ALL_27_RATES.length, 27);

  const activeBefore = getActiveGovernorateShippingRates(JUST_BEFORE_CAIRO);
  const activeAfter = getActiveGovernorateShippingRates(EXACT_MIDNIGHT_CAIRO);

  for (const [enName, arName, oldRate, newRate] of EXPECTED_ALL_27_RATES) {
    assert.equal(LEGACY_GOVERNORATE_SHIPPING_RATES[enName], oldRate, `Legacy mismatch for ${enName}`);
    assert.equal(GOVERNORATE_SHIPPING_RATES_2027[enName], newRate, `2027 mismatch for ${enName}`);
    assert.equal(activeBefore[enName], oldRate, `Active-before mismatch for ${enName}`);
    assert.equal(activeAfter[enName], newRate, `Active-after mismatch for ${enName}`);

    // Both EN and AR governorate strings resolve identically
    assert.equal(getActiveShippingFeeForGovernorate(enName, JUST_BEFORE_CAIRO), oldRate);
    assert.equal(getActiveShippingFeeForGovernorate(arName, JUST_BEFORE_CAIRO), oldRate);
    assert.equal(getActiveShippingFeeForGovernorate(enName, EXACT_MIDNIGHT_CAIRO), newRate);
    assert.equal(getActiveShippingFeeForGovernorate(arName, EXACT_MIDNIGHT_CAIRO), newRate);

    // Explicit legacy helper remains unaffected even after 2027
    assert.equal(getLegacyShippingFeeForGovernorate(enName), oldRate);

    // purchase-flow helper stays perfectly aligned
    assert.equal(getShippingFeeForGovernorate(enName, JUST_BEFORE_CAIRO), oldRate);
    assert.equal(getShippingFeeForGovernorate(enName, EXACT_MIDNIGHT_CAIRO), newRate);
  }

  // Reference metadata from Egypt Post documents preserved verbatim
  assert.equal(EGYPT_POST_2027_BASE_WEIGHT_KG, 2);
  assert.equal(EGYPT_POST_2027_ADDITIONAL_KG_FEE, 7.98);
  assert.deepEqual(EGYPT_POST_2027_VOLUME_RATES.zones.intraGovernorate, {
    small: 137.5,
    medium: 171.5,
    large: 268.4,
    extraWeight: 405.2,
  });
  assert.deepEqual(EGYPT_POST_2027_VOLUME_RATES.zones.cairoAndGiza, {
    small: 160.1,
    medium: 194.3,
    large: 296.9,
    extraWeight: 445.1,
  });
  assert.deepEqual(EGYPT_POST_2027_VOLUME_RATES.zones.lowerEgypt, {
    small: 160.1,
    medium: 194.3,
    large: 296.9,
    extraWeight: 445.1,
  });
  assert.deepEqual(EGYPT_POST_2027_VOLUME_RATES.zones.upperEgypt, {
    small: 217.1,
    medium: 257,
    large: 371,
    extraWeight: 553.4,
  });
  assert.equal(EGYPT_POST_2027_VOLUME_RATES.zones.remoteAreas.small, 342.5);
  assert.equal(EGYPT_POST_2027_VOLUME_RATES.zones.remoteAreas.medium, 382.4);
  assert.equal(EGYPT_POST_2027_VOLUME_RATES.zones.remoteAreas.large, 419.2);
  assert.equal(EGYPT_POST_2027_VOLUME_RATES.zones.remoteAreas.extraWeight, 787.1);
});

test('3. Cart/Checkout calculation, exact decimals (no rounding), free shipping threshold, and custom zones stay consistent', () => {
  // Cart/checkout before vs after activation for Cairo
  const cairoBefore = calculateShippingQuote(400, 'Cairo', {
    zones: INITIAL_SHIPPING_ZONES,
    now: JUST_BEFORE_CAIRO,
  });
  assert.equal(cairoBefore.shippingFee, 85);
  assert.equal(cairoBefore.totalAmount, 485);

  const cairoAfter = calculateShippingQuote(400, 'Cairo', {
    zones: INITIAL_SHIPPING_ZONES,
    now: EXACT_MIDNIGHT_CAIRO,
  });
  assert.equal(cairoAfter.shippingFee, 91.7);
  assert.equal(cairoAfter.totalAmount, 491.7);
  assert.equal(formatShippingAmount(cairoAfter.shippingFee), '91.70');
  assert.equal(formatShippingAmount(cairoAfter.totalAmount), '491.70');
  assert.equal(formatShippingAmount(80), '80');
  assert.equal(formatShippingAmount(85), '85');

  // Floating-point edge check: 100.2 + 125.9 = 226.10 (never 226.10000000000002)
  const fayoumRes = resolveShippingRate({
    subtotal: 100.2,
    governorate: 'Fayoum',
    zones: INITIAL_SHIPPING_ZONES,
    now: JAN_2_2027_CAIRO,
  });
  assert.equal(fayoumRes.shippingFee, 125.9);
  assert.equal(fayoumRes.totalAmount, 226.1);
  assert.equal(formatShippingAmount(fayoumRes.totalAmount), '226.10');

  // Custom local zones (Mansoura 50 EGP & Samanoud Gharbia) remain untouched after 2027
  const mansouraAfter = resolveShippingRate({
    subtotal: 400,
    governorate: 'Dakahlia',
    city: 'المنصورة',
    area: 'حي الجامعة',
    zones: INITIAL_SHIPPING_ZONES,
    now: JAN_2_2027_CAIRO,
  });
  assert.equal(mansouraAfter.isCustomZone, true);
  assert.equal(mansouraAfter.shippingFee, 50);
  assert.equal(mansouraAfter.totalAmount, 450);

  // Unlisted Dakahlia area uses new 2027 Dakahlia rate (91.70)
  const dakahliaUnlistedAfter = resolveShippingRate({
    subtotal: 400,
    governorate: 'Dakahlia',
    city: 'ميت غمر',
    area: 'وسط المدينة',
    zones: INITIAL_SHIPPING_ZONES,
    now: JAN_2_2027_CAIRO,
  });
  assert.equal(dakahliaUnlistedAfter.isCustomZone, false);
  assert.equal(dakahliaUnlistedAfter.shippingFee, 91.7);
  assert.equal(dakahliaUnlistedAfter.totalAmount, 491.7);

  // Free shipping threshold strictly > 2000 EGP remains unchanged in 2027
  assert.equal(DEFAULT_FREE_SHIPPING_THRESHOLD, 2000);
  const at2000After = resolveShippingRate({
    subtotal: 2000,
    governorate: 'Matrouh',
    zones: INITIAL_SHIPPING_ZONES,
    now: JAN_2_2027_CAIRO,
  });
  assert.equal(at2000After.isFreeShipping, false);
  assert.equal(at2000After.shippingFee, 154.4);
  assert.equal(at2000After.totalAmount, 2154.4);

  const at2001After = resolveShippingRate({
    subtotal: 2001,
    governorate: 'Matrouh',
    zones: INITIAL_SHIPPING_ZONES,
    now: JAN_2_2027_CAIRO,
  });
  assert.equal(at2001After.isFreeShipping, true);
  assert.equal(at2001After.shippingFee, 0);
  assert.equal(at2001After.totalAmount, 2001);

  // Payload sent to server still NEVER includes client shippingFee
  const payload = buildCreateOrderPayload({
    form: {
      name: 'منى أحمد علي',
      phone: '01012345678',
      email: '',
      governorate: 'Suez',
      city: 'السويس',
      address: 'شارع الجيش 10',
    },
    cart: [{ id: 'p1', name: 'Serum', price: 300, quantity: 1 }],
    turnstileToken: 'tok',
  });
  assert.equal('shippingFee' in payload, false);
});

test('4. Historical order snapshots and email financials are never retroactively recalculated', () => {
  // Order created before 2027 keeps its saved 85 EGP snapshot even when read/inspected in 2027
  const oldOrderRes = resolveShippingRate({
    subtotal: 400,
    governorate: 'Cairo',
    zones: INITIAL_SHIPPING_ZONES,
    now: JUST_BEFORE_CAIRO,
  });
  const oldSnapshot = buildShippingSnapshot(oldOrderRes);
  assert.equal(oldSnapshot.fee, 85);

  const historicalEmailFin = calculateOrderFinancials({
    governorate: 'Cairo',
    timestamp: JUST_BEFORE_CAIRO,
    subtotal: 400,
    shippingFee: 85,
    totalAmount: 485,
    products: [{ name: 'Serum', price: 400, quantity: 1 }],
  });
  assert.equal(historicalEmailFin.shippingFee, 85);
  assert.equal(historicalEmailFin.totalAmount, 485);

  // Legacy order missing shippingFee uses its own order.timestamp (pre-2027 -> 85)
  const missingFeeLegacyOrder = calculateOrderFinancials({
    governorate: 'Suez',
    timestamp: JUST_BEFORE_CAIRO,
    subtotal: 400,
    products: [{ name: 'Serum', price: 400, quantity: 1 }],
  });
  assert.equal(missingFeeLegacyOrder.shippingFee, 85);
  assert.equal(missingFeeLegacyOrder.totalAmount, 485);

  // New order created after activation missing shippingFee uses 2027 rate (Suez -> 103.10)
  const missingFeeNewOrder = calculateOrderFinancials({
    governorate: 'Suez',
    timestamp: EXACT_MIDNIGHT_CAIRO,
    subtotal: 400,
    products: [{ name: 'Serum', price: 400, quantity: 1 }],
  });
  assert.equal(missingFeeNewOrder.shippingFee, 103.1);
  assert.equal(missingFeeNewOrder.totalAmount, 503.1);

  // Email formatter preserves exact piasters
  assert.equal(formatEGP(91.7), '91.70 ج.م');
  assert.equal(formatEGP(103.1), '103.10 ج.م');
  assert.equal(formatEGP(80), '80 ج.م');
  assert.equal(getShippingFeeForGov('Cairo', JUST_BEFORE_CAIRO), 85);
  assert.equal(getShippingFeeForGov('Cairo', EXACT_MIDNIGHT_CAIRO), 91.7);
});
