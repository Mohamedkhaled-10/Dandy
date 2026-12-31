/**
 * ============================================================================
 * DANDY COSMETICS — CUSTOM SHIPPING ZONES & REGIONAL DELIVERY PRICING
 * Single source of truth for:
 *   - Certified initial Mansoura delivery zones (131 areas @ 50 EGP from PDF)
 *   - Arabic text normalization strictly for matching/search (never alters display)
 *   - Unified server + client shipping fee calculation & snapshot builder
 *   - Admin zone validation, duplicate detection & ID generation
 *   - Localized (AR/EN) Cart shipping notice copy
 * ============================================================================
 */

export const SHIPPING_CURRENCY = 'EGP' as const;
export const DEFAULT_FREE_SHIPPING_THRESHOLD = 2000; // Strictly > 2000 EGP
export const DEFAULT_MANSOURA_GOVERNORATE = 'Dakahlia';
export const DEFAULT_MANSOURA_CITY = 'المنصورة';
export const DEFAULT_MANSOURA_FEE = 50;

export type ShippingRateType =
  | 'custom_zone'
  | 'governorate_default'
  | 'free_threshold';

export type ShippingResolutionStatus =
  | 'matched_zone'
  | 'governorate_default'
  | 'free_threshold'
  | 'missing_governorate'
  | 'disabled_zone'
  | 'unknown_zone_id'
  | 'zones_unavailable_fallback';

export interface ShippingZoneRecord {
  id: string;
  governorate: string;
  city: string;
  area: string;
  shippingFee: number;
  currency: 'EGP';
  enabled: boolean;
  source?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ShippingZonesEnvelope {
  version: number;
  initialized: boolean;
  zones: Record<string, ShippingZoneRecord>;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ShippingSnapshot {
  governorate: string;
  city: string;
  area: string;
  fee: number;
  baseFee: number;
  currency: 'EGP';
  rateType: ShippingRateType;
  zoneId: string | null;
  isFreeShipping: boolean;
}

export interface ShippingRateResolution {
  status: ShippingResolutionStatus;
  governorate: string;
  city: string;
  area: string;
  hasGovernorate: boolean;
  isFreeShipping: boolean;
  isCustomZone: boolean;
  rateType: ShippingRateType;
  zoneId: string | null;
  zone: ShippingZoneRecord | null;
  baseRate: number | null;
  shippingFee: number | null;
  totalAmount: number;
  currency: 'EGP';
}

export interface ZoneValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: {
    governorate: string;
    city: string;
    area: string;
    shippingFee: number;
    currency: 'EGP';
    enabled: boolean;
  };
}

export interface CartShippingNotice {
  variant: 'general' | 'custom_zone' | 'unlisted' | 'free';
  title: string;
  message: string;
  show: boolean;
}

/**
 * Legacy governorate tier rates preserved unchanged until 2027-01-01 00:00:00 Africa/Cairo
 * (and for explicit legacy callers/historical orders created before activation).
 */
export const SHIPPING_PRICING_TIMEZONE = 'Africa/Cairo' as const;
export const SHIPPING_PRICING_VERSION_LEGACY = 'legacy_2026' as const;
export const SHIPPING_PRICING_VERSION_2027 = 'egypt_post_waselha_2027_weight_2kg' as const;

export type ShippingPricingVersion =
  | typeof SHIPPING_PRICING_VERSION_LEGACY
  | typeof SHIPPING_PRICING_VERSION_2027;

export const SHIPPING_2027_EFFECTIVE_CAIRO = {
  year: 2027,
  month: 1,
  day: 1,
  hour: 0,
  minute: 0,
  second: 0,
} as const;

export const SHIPPING_2027_EFFECTIVE_ISO_CAIRO = '2027-01-01T00:00:00+02:00' as const;
export const DEFAULT_UNKNOWN_GOV_FEE_LEGACY = 120;
export const DEFAULT_UNKNOWN_GOV_FEE_2027 = 154.4;

/**
 * Official Egypt Post ("وصلها بالأوزان") weight-based surcharge note effective 1/1/2027:
 * +7.98 EGP per additional 1 kg (incl. VAT). Kept as documented metadata only —
 * never auto-charged because the store catalog does not track product weights.
 */
export const EGYPT_POST_2027_ADDITIONAL_KG_FEE = 7.98;
export const EGYPT_POST_2027_BASE_WEIGHT_KG = 2;

/**
 * Official Egypt Post ("وصلها بالأحجام") volume-based reference table effective 1/1/2027
 * (incl. VAT & insurance). Stored for auditability/future use only — never auto-applied
 * because orders do not currently capture carton/bag dimensions.
 */
export const EGYPT_POST_2027_VOLUME_RATES = {
  effectiveDateCairo: '2027-01-01',
  currency: SHIPPING_CURRENCY,
  includesVatAndInsurance: true,
  dimensions: {
    small: { cartonCm: '34*33*20', bagCm: '60*40' },
    medium: { cartonCm: '37*37*38', bagCm: '80*60' },
    large: { cartonCm: '56*51*46', bagCm: '110*70' },
    extraWeight: { weightRangeKg: '30-50' },
  },
  zones: {
    intraGovernorate: { small: 137.5, medium: 171.5, large: 268.4, extraWeight: 405.2 },
    cairoAndGiza: { small: 160.1, medium: 194.3, large: 296.9, extraWeight: 445.1 },
    lowerEgypt: { small: 160.1, medium: 194.3, large: 296.9, extraWeight: 445.1 },
    upperEgypt: { small: 217.1, medium: 257, large: 371, extraWeight: 553.4 },
    remoteAreas: {
      small: 342.5,
      medium: 382.4,
      large: 419.2,
      extraWeight: 787.1,
      governorates: ['Matrouh', 'Red Sea', 'New Valley', 'North Sinai', 'South Sinai'],
    },
  },
} as const;

export const LEGACY_GOVERNORATE_SHIPPING_RATES: Record<string, number> = {
  Gharbia: 70,
  Dakahlia: 85,
  Sharqia: 85,
  'Kafr El Sheikh': 85,
  Qalyubia: 85,
  'Port Said': 85,
  Damietta: 85,
  Suez: 85,
  Ismailia: 85,
  Cairo: 85,
  Giza: 85,
  Beheira: 85,
  Monufia: 85,
  Alexandria: 85,
  Fayoum: 100,
  'Beni Suef': 100,
  Minya: 100,
  Luxor: 120,
  Aswan: 120,
  Assiut: 120,
  Sohag: 120,
  'North Sinai': 120,
  'South Sinai': 120,
  Qena: 120,
  'New Valley': 120,
  'Red Sea': 120,
  Matrouh: 120,
};

/**
 * Official Egypt Post ("وصلها بالأوزان" — first 2 kg, incl. VAT & insurance)
 * pricing schedule across all 27 Egyptian governorates, effective 2027-01-01 00:00:00 Africa/Cairo.
 * Source: الإدارة العامة لمنطقة بريد المحلة الكبرى — قائمة أسعار وصلها بالأوزان من 1/1/2027.
 */
export const GOVERNORATE_SHIPPING_RATES_2027: Readonly<Record<string, number>> = {
  Gharbia: 80,
  Dakahlia: 91.7,
  Sharqia: 91.7,
  'Kafr El Sheikh': 91.7,
  Qalyubia: 91.7,
  Damietta: 91.7,
  Cairo: 91.7,
  Giza: 91.7,
  Beheira: 91.7,
  Monufia: 91.7,
  Alexandria: 91.7,
  'Port Said': 103.1,
  Suez: 103.1,
  Ismailia: 103.1,
  Fayoum: 125.9,
  'Beni Suef': 125.9,
  Minya: 125.9,
  Luxor: 148.7,
  Aswan: 148.7,
  Assiut: 148.7,
  Sohag: 148.7,
  Qena: 148.7,
  'North Sinai': 154.4,
  'South Sinai': 154.4,
  'New Valley': 154.4,
  'Red Sea': 154.4,
  Matrouh: 154.4,
};

const CAIRO_DATE_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: SHIPPING_PRICING_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function toValidDate(value?: Date | number | string | null): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export interface CairoDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/**
 * Extracts exact wall-clock date/time components in Africa/Cairo using Intl.DateTimeFormat.
 * Never depends on browser/server local timezone or hardcoded UTC offsets.
 */
export function getCairoDateTimeParts(now?: Date | number | string | null): CairoDateTimeParts {
  const date = toValidDate(now);
  const parts = CAIRO_DATE_PARTS_FORMATTER.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number.parseInt(part.value, 10);
    }
  }
  return {
    year: map.year || 0,
    month: map.month || 1,
    day: map.day || 1,
    hour: map.hour === 24 ? 0 : (map.hour || 0),
    minute: map.minute || 0,
    second: map.second || 0,
  };
}

/**
 * Returns true strictly at or after 2027-01-01 00:00:00 Africa/Cairo.
 * Remains true indefinitely afterward until a future pricing update is deployed.
 */
export function isShippingPricing2027Active(now?: Date | number | string | null): boolean {
  const current = getCairoDateTimeParts(now);
  const eff = SHIPPING_2027_EFFECTIVE_CAIRO;

  if (current.year !== eff.year) return current.year > eff.year;
  if (current.month !== eff.month) return current.month > eff.month;
  if (current.day !== eff.day) return current.day > eff.day;
  if (current.hour !== eff.hour) return current.hour > eff.hour;
  if (current.minute !== eff.minute) return current.minute > eff.minute;
  return current.second >= eff.second;
}

export interface ActiveShippingPricingSchedule {
  version: ShippingPricingVersion;
  is2027Active: boolean;
  effectiveTimezone: typeof SHIPPING_PRICING_TIMEZONE;
  effectiveDateCairo: typeof SHIPPING_2027_EFFECTIVE_ISO_CAIRO;
  rates: Readonly<Record<string, number>>;
  unknownGovernorateFee: number;
}

export function getActiveShippingPricingSchedule(
  now?: Date | number | string | null
): ActiveShippingPricingSchedule {
  const is2027Active = isShippingPricing2027Active(now);
  return {
    version: is2027Active ? SHIPPING_PRICING_VERSION_2027 : SHIPPING_PRICING_VERSION_LEGACY,
    is2027Active,
    effectiveTimezone: SHIPPING_PRICING_TIMEZONE,
    effectiveDateCairo: SHIPPING_2027_EFFECTIVE_ISO_CAIRO,
    rates: is2027Active ? GOVERNORATE_SHIPPING_RATES_2027 : LEGACY_GOVERNORATE_SHIPPING_RATES,
    unknownGovernorateFee: is2027Active
      ? DEFAULT_UNKNOWN_GOV_FEE_2027
      : DEFAULT_UNKNOWN_GOV_FEE_LEGACY,
  };
}

export function getActiveGovernorateShippingRates(
  now?: Date | number | string | null
): Readonly<Record<string, number>> {
  return getActiveShippingPricingSchedule(now).rates;
}

export function getActiveShippingFeeForGovernorate(
  governorate?: string | null,
  now?: Date | number | string | null
): number {
  const schedule = getActiveShippingPricingSchedule(now);
  const canonical = canonicalizeGovernorateKey(governorate);
  if (!canonical) return schedule.unknownGovernorateFee;
  return schedule.rates[canonical] !== undefined
    ? schedule.rates[canonical]
    : schedule.unknownGovernorateFee;
}

export function getLegacyShippingFeeForGovernorate(governorate?: string | null): number {
  const canonical = canonicalizeGovernorateKey(governorate);
  if (!canonical) return DEFAULT_UNKNOWN_GOV_FEE_LEGACY;
  return LEGACY_GOVERNORATE_SHIPPING_RATES[canonical] !== undefined
    ? LEGACY_GOVERNORATE_SHIPPING_RATES[canonical]
    : DEFAULT_UNKNOWN_GOV_FEE_LEGACY;
}

/**
 * Formats EGP shipping/total amounts without rounding away piasters:
 * - Whole numbers render cleanly without decimals (e.g., 80 -> "80", 85 -> "85")
 * - Fractional amounts render with exact 2 decimal places (e.g., 91.7 -> "91.70")
 */
export function formatShippingAmount(amount?: number | string | null): string {
  const num = typeof amount === 'number' ? amount : Number.parseFloat(String(amount ?? '0'));
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/**
 * Exact 131 area entries extracted verbatim from:
 * داندي_التوصيل_داخل_المنصورة.pdf (5 pages: 25 + 28 + 28 + 28 + 22 = 131)
 * Do NOT rename, merge, or remove any entry without brand owner approval.
 */
export const MANSOURA_PDF_AREA_NAMES: ReadonlyArray<string> = [
  // Page 1 (1–25)
  '6 اكتوبر',
  'احمد ماهر',
  'اداب',
  'ارض الطوبجي',
  'ارض العنب',
  'استاد المنصورة (الاستاد)',
  'الاتوبيس الجديد',
  'الاتوبيس القديم',
  'الامام محمد عبدة',
  'الامن المركزي',
  'البر والوفاء',
  'البشطمير',
  'البطايق المستعجلة',
  'الترعة',
  'الثانوية',
  'الثلاجة',
  'الجلاء',
  'الجمهورية',
  'الجوازات',
  'الحسنية',
  'الحوار',
  'الدراسات',
  'الرقابة الادارية',
  'السكة الجديدة',
  'السكة القديمة',
  // Page 2 (26–53)
  'السلخانه',
  'السوق التحتاني',
  'السيد سليم',
  'الشيخ حسانين',
  'الشيخة عائشة',
  'الصدر',
  'الطميهي',
  'العباسي',
  'العبور',
  'العواضي',
  'العيسوي',
  'المجزر',
  'المحافظه',
  'المختلط',
  'المدير',
  'المديرية القديمة',
  'المركز القديم',
  'المرور',
  'المستشفي الدولي',
  'المستشفي العام',
  'المستشفي العسكري',
  'المشايه السفلية',
  'المطافي',
  'الملك الكامل',
  'النخلة',
  'الهابي لاند',
  'الهدي والنور',
  'ترب المسيحين',
  // Page 3 (54–81)
  'ترب طلخا',
  'تعليم السواقة',
  'تقسيم السمنودي',
  'تقسيم المعلمين',
  'تقسيم بهاء',
  'تقسيم خطاب',
  'جديلة',
  'جيهان',
  'حسين بك',
  'حي الاشجار',
  'حي الجامعة',
  'حي الزعفران',
  'حي شرق',
  'حي غرب',
  'سامية الجمل',
  'سعد الشربيني',
  'سكة سندوب',
  'سندوب',
  'سور المحطه (الهابي لاند)',
  'سوق الجملة',
  'سوق الخواجات',
  'سوق الدشات',
  'سوق السمك',
  'سوق الكفر',
  'سيدي عبد القادر',
  'ش طابا',
  'شارع 10',
  'شارع 18',
  // Page 4 (82–109)
  'شارع الجيش',
  'شارع الخلا',
  'شارع الساعة',
  'شارع العراقي',
  'شارع سعد زغلول',
  'صلاح سالم',
  'طريق بلقاس',
  'طريق شربين',
  'طلخا الرئيسي',
  'عبد السلام عارف',
  'عبدة معروف',
  'عدن',
  'عزبة الشال',
  'عوض الله الجديد',
  'عوض الله القديم',
  'فيلا غيث',
  'قسم ثاني',
  'قناة السويس',
  'كفر البدماص',
  'مجمع الرحمن',
  'مجمع الروضه',
  'مجمع المحاكم',
  'مجمع مدارس سندوب',
  'محمد فتحي',
  'مدارس الدلتا',
  'مدارس الوادي',
  'مدارس رويال',
  'مدارس كولدج',
  // Page 5 (110–131)
  'مدينة الزهراء',
  'مدينة السلام',
  'مدينة النهضه',
  'مدينة مبارك',
  'مدينة ناصر',
  'مساكن الشناوي',
  'مساكن المينا',
  'مساكن جديلة',
  'مسجد قباء',
  'مشعل',
  'مصر للطيران',
  'مصنع الكاكولا',
  'معسكر جديلة',
  'معهد السلاب',
  'معهد النيل',
  'منشية المصطفي',
  'ميت حضر',
  'ميدان المحطه',
  'نادي الجزيره',
  'نادي الحوار',
  'نادي النيل',
  'نقابة الاطباء',
];

export const DEFAULT_GHARBIA_GOVERNORATE = 'Gharbia';
export const DEFAULT_GHARBIA_CITY = 'سمنود';

/**
 * Exact 4 additional Gharbia (Samanoud) area entries extracted verbatim from:
 * image_f41455a8.png ("مناطق إضافية")
 */
export const GHARBIA_EXTRA_ZONES_DATA: ReadonlyArray<{ area: string; shippingFee: number }> = [
  { area: 'ميت عساس', shippingFee: 15 },
  { area: 'كفر حسان', shippingFee: 20 },
  { area: 'كفر الثعبانيه', shippingFee: 30 },
  { area: 'سمنود', shippingFee: 50 },
];

export const GHARBIA_INITIAL_SHIPPING_ZONES: ReadonlyArray<ShippingZoneRecord> =
  GHARBIA_EXTRA_ZONES_DATA.map((entry, index) => ({
    id: `dz_gharbia_samanoud_${String(index + 1).padStart(3, '0')}`,
    governorate: DEFAULT_GHARBIA_GOVERNORATE,
    city: DEFAULT_GHARBIA_CITY,
    area: entry.area,
    shippingFee: entry.shippingFee,
    currency: SHIPPING_CURRENCY,
    enabled: true,
    source: 'extra_gharbia_2026',
  }));

export const INITIAL_SHIPPING_ZONES: ReadonlyArray<ShippingZoneRecord> = [
  ...MANSOURA_PDF_AREA_NAMES.map((area, index) => ({
    id: `dz_dakahlia_mansoura_${String(index + 1).padStart(3, '0')}`,
    governorate: DEFAULT_MANSOURA_GOVERNORATE,
    city: DEFAULT_MANSOURA_CITY,
    area,
    shippingFee: DEFAULT_MANSOURA_FEE,
    currency: SHIPPING_CURRENCY,
    enabled: true,
    source: 'pdf_mansoura_2026',
  })),
  ...GHARBIA_INITIAL_SHIPPING_ZONES,
];

export function getInitialShippingZonesMap(): Record<string, ShippingZoneRecord> {
  const map: Record<string, ShippingZoneRecord> = {};
  for (const zone of INITIAL_SHIPPING_ZONES) {
    map[zone.id] = { ...zone };
  }
  return map;
}

/**
 * Normalizes Arabic & Latin text strictly for search and matching.
 * Never replaces the original stored/displayed area name.
 */
export function normalizeArabicZoneText(value?: string | null): string {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    // Remove Arabic diacritics & tatweel
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize alif variants
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize alif maqsura to yaa
    .replace(/ى/g, 'ي')
    // Normalize taa marbuta to haa for forgiving matching
    .replace(/ة/g, 'ه')
    // Normalize hamza carriers
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

const GOVERNORATE_ALIASES: Record<string, string> = {
  cairo: 'Cairo',
  القاهره: 'Cairo',
  giza: 'Giza',
  الجيزه: 'Giza',
  alexandria: 'Alexandria',
  الاسكندريه: 'Alexandria',
  gharbia: 'Gharbia',
  الغربيه: 'Gharbia',
  dakahlia: 'Dakahlia',
  الدقهليه: 'Dakahlia',
  sharqia: 'Sharqia',
  الشرقيه: 'Sharqia',
  'kafr el sheikh': 'Kafr El Sheikh',
  'كفر الشيخ': 'Kafr El Sheikh',
  qalyubia: 'Qalyubia',
  القليوبيه: 'Qalyubia',
  'port said': 'Port Said',
  بورسعيد: 'Port Said',
  damietta: 'Damietta',
  دمياط: 'Damietta',
  suez: 'Suez',
  السويس: 'Suez',
  ismailia: 'Ismailia',
  الاسماعيليه: 'Ismailia',
  beheira: 'Beheira',
  البحيره: 'Beheira',
  monufia: 'Monufia',
  المنوفيه: 'Monufia',
  fayoum: 'Fayoum',
  الفيوم: 'Fayoum',
  'beni suef': 'Beni Suef',
  'بني سويف': 'Beni Suef',
  minya: 'Minya',
  المنيا: 'Minya',
  luxor: 'Luxor',
  الاقصر: 'Luxor',
  aswan: 'Aswan',
  اسوان: 'Aswan',
  assiut: 'Assiut',
  asyut: 'Assiut',
  اسيوط: 'Assiut',
  sohag: 'Sohag',
  سوهاج: 'Sohag',
  qena: 'Qena',
  قنا: 'Qena',
  'north sinai': 'North Sinai',
  'شمال سيناء': 'North Sinai',
  'south sinai': 'South Sinai',
  'جنوب سيناء': 'South Sinai',
  'new valley': 'New Valley',
  'الوادي الجديد': 'New Valley',
  'red sea': 'Red Sea',
  'البحر الاحمر': 'Red Sea',
  matrouh: 'Matrouh',
  مطروح: 'Matrouh',
};

const CITY_EQUIVALENTS: Record<string, string> = {
  mansoura: 'المنصوره',
  'el mansoura': 'المنصوره',
  'al mansoura': 'المنصوره',
  المنصوره: 'المنصوره',
  'مدينه المنصوره': 'المنصوره',
  'mansoura city': 'المنصوره',
  samanoud: 'سمنود',
  samannoud: 'سمنود',
  'مدينه سمنود': 'سمنود',
  'مركز سمنود': 'سمنود',
  سمنود: 'سمنود',
};

export function canonicalizeGovernorateKey(governorate?: string | null): string {
  const raw = typeof governorate === 'string' ? governorate.trim() : '';
  if (!raw) return '';
  const norm = normalizeArabicZoneText(raw);
  return GOVERNORATE_ALIASES[norm] || raw;
}

export function normalizeCityForMatch(city?: string | null): string {
  const norm = normalizeArabicZoneText(city);
  if (!norm) return '';
  return CITY_EQUIVALENTS[norm] || norm;
}

export function isValidShippingZone(value: unknown): value is ShippingZoneRecord {
  if (!value || typeof value !== 'object') return false;
  const z = value as Partial<ShippingZoneRecord>;
  return Boolean(
    typeof z.id === 'string' &&
      z.id.trim().length > 0 &&
      typeof z.governorate === 'string' &&
      z.governorate.trim().length > 0 &&
      typeof z.city === 'string' &&
      z.city.trim().length > 0 &&
      typeof z.area === 'string' &&
      z.area.trim().length > 0 &&
      typeof z.shippingFee === 'number' &&
      Number.isFinite(z.shippingFee) &&
      z.shippingFee >= 0 &&
      typeof z.enabled === 'boolean'
  );
}

/**
 * Safely normalizes a raw RTDB payload into a clean array of ShippingZoneRecord.
 * Handles both `{ initialized, zones: { id: record } }` and flat maps/arrays.
 */
export function parseShippingZonesFromRaw(raw: unknown): {
  initialized: boolean;
  zones: ShippingZoneRecord[];
  updatedAt?: string;
  updatedBy?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return {
      initialized: false,
      zones: INITIAL_SHIPPING_ZONES.map((z) => ({ ...z })),
    };
  }

  const obj = raw as Record<string, unknown>;
  const hasEnvelope = 'zones' in obj || 'initialized' in obj;
  const sourceZones = hasEnvelope ? obj.zones : raw;
  const initialized = hasEnvelope ? Boolean(obj.initialized) : true;

  if (hasEnvelope && initialized && !sourceZones) {
    // Admin intentionally deleted all zones after initialization
    return {
      initialized: true,
      zones: [],
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
      updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy : undefined,
    };
  }

  if (!sourceZones || typeof sourceZones !== 'object') {
    return {
      initialized: false,
      zones: INITIAL_SHIPPING_ZONES.map((z) => ({ ...z })),
    };
  }

  const entries: Array<[string, unknown]> = Array.isArray(sourceZones)
    ? sourceZones.map((item, idx) => [
        item && typeof item === 'object' && typeof (item as any).id === 'string'
          ? (item as any).id
          : `dz_item_${idx}`,
        item,
      ])
    : Object.entries(sourceZones as Record<string, unknown>);

  const zones: ShippingZoneRecord[] = [];
  for (const [key, val] of entries) {
    if (!val || typeof val !== 'object') continue;
    const rec = val as Record<string, unknown>;
    const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : String(key).trim();
    const governorate = canonicalizeGovernorateKey(typeof rec.governorate === 'string' ? rec.governorate : '');
    const city = typeof rec.city === 'string' ? rec.city.trim() : '';
    const area = typeof rec.area === 'string' ? rec.area.trim() : '';
    const feeRaw = rec.shippingFee ?? rec.fee;
    const shippingFee = typeof feeRaw === 'number' ? feeRaw : Number.parseFloat(String(feeRaw));
    const enabled = rec.enabled !== false && rec.enabled !== 'false' && rec.enabled !== 0;

    if (!id || !governorate || !city || !area) continue;
    if (!Number.isFinite(shippingFee) || shippingFee < 0) continue;

    zones.push({
      id,
      governorate,
      city,
      area,
      shippingFee: Math.round(shippingFee * 100) / 100,
      currency: SHIPPING_CURRENCY,
      enabled,
      ...(typeof rec.source === 'string' ? { source: rec.source } : {}),
      ...(typeof rec.updatedAt === 'string' ? { updatedAt: rec.updatedAt } : {}),
      ...(typeof rec.updatedBy === 'string' ? { updatedBy: rec.updatedBy } : {}),
    });
  }

  return {
    initialized,
    zones,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy : undefined,
  };
}

export function getShippingZonesForGovernorate(
  zones: ReadonlyArray<ShippingZoneRecord>,
  governorate?: string | null,
  options: { includeDisabled?: boolean } = {}
): ShippingZoneRecord[] {
  const canonicalGov = canonicalizeGovernorateKey(governorate);
  if (!canonicalGov || !Array.isArray(zones)) return [];
  return zones.filter((z) => {
    if (!options.includeDisabled && !z.enabled) return false;
    return canonicalizeGovernorateKey(z.governorate) === canonicalGov;
  });
}

export function getShippingCitiesForGovernorate(
  zones: ReadonlyArray<ShippingZoneRecord>,
  governorate?: string | null,
  options: { includeDisabled?: boolean } = {}
): string[] {
  const govZones = getShippingZonesForGovernorate(zones, governorate, options);
  const seen = new Set<string>();
  const cities: string[] = [];
  for (const z of govZones) {
    const key = normalizeCityForMatch(z.city);
    if (!seen.has(key)) {
      seen.add(key);
      cities.push(z.city);
    }
  }
  return cities;
}

export function getShippingAreasForCity(
  zones: ReadonlyArray<ShippingZoneRecord>,
  governorate?: string | null,
  city?: string | null,
  options: { includeDisabled?: boolean } = {}
): ShippingZoneRecord[] {
  const cityKey = normalizeCityForMatch(city);
  if (!cityKey) return [];
  return getShippingZonesForGovernorate(zones, governorate, options).filter(
    (z) => normalizeCityForMatch(z.city) === cityKey
  );
}

export function filterShippingZones(
  zones: ReadonlyArray<ShippingZoneRecord>,
  filters: {
    query?: string;
    governorate?: string;
    city?: string;
    status?: 'all' | 'enabled' | 'disabled';
  }
): ShippingZoneRecord[] {
  const normQuery = normalizeArabicZoneText(filters.query || '');
  const govKey = filters.governorate ? canonicalizeGovernorateKey(filters.governorate) : '';
  const cityKey = filters.city ? normalizeCityForMatch(filters.city) : '';
  const status = filters.status || 'all';

  return (zones || []).filter((z) => {
    if (status === 'enabled' && !z.enabled) return false;
    if (status === 'disabled' && z.enabled) return false;
    if (govKey && canonicalizeGovernorateKey(z.governorate) !== govKey) return false;
    if (cityKey && normalizeCityForMatch(z.city) !== cityKey) return false;
    if (normQuery) {
      const hay = `${normalizeArabicZoneText(z.area)} ${normalizeArabicZoneText(z.city)} ${normalizeArabicZoneText(z.governorate)} ${z.id.toLowerCase()}`;
      if (!hay.includes(normQuery)) return false;
    }
    return true;
  });
}

export function findShippingZoneMatch(
  zones: ReadonlyArray<ShippingZoneRecord>,
  lookup: {
    governorate?: string | null;
    city?: string | null;
    area?: string | null;
    areaId?: string | null;
  }
): {
  zone: ShippingZoneRecord | null;
  matchStatus: 'matched_enabled' | 'matched_disabled' | 'unknown_id' | 'no_match';
} {
  if (!Array.isArray(zones)) {
    return { zone: null, matchStatus: 'no_match' };
  }

  const areaId = typeof lookup.areaId === 'string' ? lookup.areaId.trim() : '';
  if (areaId) {
    const byId = zones.find((z) => z.id === areaId);
    if (!byId) {
      return { zone: null, matchStatus: 'unknown_id' };
    }
    // Verify governorate matches if caller supplied one (prevents cross-gov spoofing via areaId)
    const suppliedGov = canonicalizeGovernorateKey(lookup.governorate);
    if (suppliedGov && canonicalizeGovernorateKey(byId.governorate) !== suppliedGov) {
      return { zone: null, matchStatus: 'unknown_id' };
    }
    const suppliedCity = normalizeCityForMatch(lookup.city);
    if (suppliedCity && normalizeCityForMatch(byId.city) !== suppliedCity) {
      return { zone: null, matchStatus: 'unknown_id' };
    }
    return {
      zone: byId,
      matchStatus: byId.enabled ? 'matched_enabled' : 'matched_disabled',
    };
  }

  const govKey = canonicalizeGovernorateKey(lookup.governorate);
  const cityKey = normalizeCityForMatch(lookup.city);
  const areaKey = normalizeArabicZoneText(lookup.area);

  if (!govKey || !cityKey || !areaKey) {
    return { zone: null, matchStatus: 'no_match' };
  }

  const exactMatch = zones.find(
    (z) =>
      canonicalizeGovernorateKey(z.governorate) === govKey &&
      normalizeCityForMatch(z.city) === cityKey &&
      normalizeArabicZoneText(z.area) === areaKey
  );

  if (!exactMatch) {
    return { zone: null, matchStatus: 'no_match' };
  }

  return {
    zone: exactMatch,
    matchStatus: exactMatch.enabled ? 'matched_enabled' : 'matched_disabled',
  };
}

/**
 * Unified shipping fee resolver shared by Cart, Checkout, and POST /api/create-order.
 * Never trusts any client-supplied shippingFee.
 * Preserves existing legacy rates and strict subtotal > 2000 EGP free-shipping threshold.
 */
export function resolveShippingRate(params: {
  subtotal: number;
  governorate?: string | null;
  city?: string | null;
  area?: string | null;
  areaId?: string | null;
  zones?: ReadonlyArray<ShippingZoneRecord> | null;
  zonesLoadFailed?: boolean;
  legacyFeeFn?: (gov: string) => number;
  freeShippingThreshold?: number;
  now?: Date | number | string | null;
}): ShippingRateResolution {
  const safeSubtotal = Number.isFinite(params.subtotal) && params.subtotal > 0 ? params.subtotal : 0;
  const threshold = params.freeShippingThreshold ?? DEFAULT_FREE_SHIPPING_THRESHOLD;
  const legacyFn =
    params.legacyFeeFn ?? ((gov: string) => getActiveShippingFeeForGovernorate(gov, params.now));
  const roundMoney = (val: number) => Math.round(val * 100) / 100;

  const cleanGov = canonicalizeGovernorateKey(params.governorate);
  const cleanCity = typeof params.city === 'string' ? params.city.trim() : '';
  const cleanArea = typeof params.area === 'string' ? params.area.trim() : '';
  const qualifiesFree = safeSubtotal > threshold;

  if (!cleanGov) {
    return {
      status: 'missing_governorate',
      governorate: '',
      city: cleanCity,
      area: cleanArea,
      hasGovernorate: false,
      isFreeShipping: qualifiesFree,
      isCustomZone: false,
      rateType: qualifiesFree ? 'free_threshold' : 'governorate_default',
      zoneId: null,
      zone: null,
      baseRate: null,
      shippingFee: qualifiesFree ? 0 : null,
      totalAmount: safeSubtotal,
      currency: SHIPPING_CURRENCY,
    };
  }

  const legacyBaseRate = legacyFn(cleanGov);

  if (params.zonesLoadFailed) {
    const fee = qualifiesFree ? 0 : legacyBaseRate;
    return {
      status: 'zones_unavailable_fallback',
      governorate: cleanGov,
      city: cleanCity,
      area: cleanArea,
      hasGovernorate: true,
      isFreeShipping: fee === 0,
      isCustomZone: false,
      rateType: fee === 0 && qualifiesFree ? 'free_threshold' : 'governorate_default',
      zoneId: null,
      zone: null,
      baseRate: legacyBaseRate,
      shippingFee: fee,
      totalAmount: roundMoney(safeSubtotal + fee),
      currency: SHIPPING_CURRENCY,
    };
  }

  const zoneList = Array.isArray(params.zones) ? params.zones : [];
  const { zone, matchStatus } = findShippingZoneMatch(zoneList, {
    governorate: cleanGov,
    city: cleanCity,
    area: cleanArea,
    areaId: params.areaId,
  });

  if (matchStatus === 'matched_enabled' && zone) {
    const baseRate = zone.shippingFee;
    const finalFee = qualifiesFree ? 0 : baseRate;
    return {
      status: qualifiesFree ? 'free_threshold' : 'matched_zone',
      governorate: zone.governorate,
      city: zone.city,
      area: zone.area,
      hasGovernorate: true,
      isFreeShipping: finalFee === 0,
      isCustomZone: true,
      rateType: qualifiesFree ? 'free_threshold' : 'custom_zone',
      zoneId: zone.id,
      zone,
      baseRate,
      shippingFee: finalFee,
      totalAmount: roundMoney(safeSubtotal + finalFee),
      currency: SHIPPING_CURRENCY,
    };
  }

  if (matchStatus === 'matched_disabled' && zone) {
    const finalFee = qualifiesFree ? 0 : legacyBaseRate;
    return {
      status: 'disabled_zone',
      governorate: cleanGov,
      city: cleanCity,
      area: zone.area,
      hasGovernorate: true,
      isFreeShipping: finalFee === 0,
      isCustomZone: false,
      rateType: qualifiesFree ? 'free_threshold' : 'governorate_default',
      zoneId: zone.id,
      zone,
      baseRate: legacyBaseRate,
      shippingFee: finalFee,
      totalAmount: roundMoney(safeSubtotal + finalFee),
      currency: SHIPPING_CURRENCY,
    };
  }

  if (matchStatus === 'unknown_id') {
    const finalFee = qualifiesFree ? 0 : legacyBaseRate;
    return {
      status: 'unknown_zone_id',
      governorate: cleanGov,
      city: cleanCity,
      area: cleanArea,
      hasGovernorate: true,
      isFreeShipping: finalFee === 0,
      isCustomZone: false,
      rateType: qualifiesFree ? 'free_threshold' : 'governorate_default',
      zoneId: null,
      zone: null,
      baseRate: legacyBaseRate,
      shippingFee: finalFee,
      totalAmount: roundMoney(safeSubtotal + finalFee),
      currency: SHIPPING_CURRENCY,
    };
  }

  // Standard unlisted area / city / governorate => preserve legacy rate unchanged
  const finalFee = qualifiesFree ? 0 : legacyBaseRate;
  return {
    status: qualifiesFree ? 'free_threshold' : 'governorate_default',
    governorate: cleanGov,
    city: cleanCity,
    area: cleanArea,
    hasGovernorate: true,
    isFreeShipping: finalFee === 0,
    isCustomZone: false,
    rateType: qualifiesFree ? 'free_threshold' : 'governorate_default',
    zoneId: null,
    zone: null,
    baseRate: legacyBaseRate,
    shippingFee: finalFee,
    totalAmount: roundMoney(safeSubtotal + finalFee),
    currency: SHIPPING_CURRENCY,
  };
}

/**
 * Builds the immutable shipping snapshot stored on newly created orders.
 * Never mutates or recalculates legacy orders.
 */
export function buildShippingSnapshot(resolution: ShippingRateResolution): ShippingSnapshot {
  const fee = resolution.shippingFee ?? 0;
  const baseFee = resolution.baseRate ?? fee;
  return {
    governorate: resolution.governorate,
    city: resolution.city,
    area: resolution.area || '',
    fee: parseFloat(fee.toFixed(2)),
    baseFee: parseFloat(baseFee.toFixed(2)),
    currency: SHIPPING_CURRENCY,
    rateType: resolution.rateType,
    zoneId: resolution.zoneId,
    isFreeShipping: resolution.isFreeShipping,
  };
}

/**
 * Generates a stable, Firebase-RTDB-safe zone ID independent of display name edits.
 */
export function buildShippingZoneId(
  governorate: string,
  city: string,
  existingIds: ReadonlyArray<string> | Set<string> = []
): string {
  const govSlug = canonicalizeGovernorateKey(governorate)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'gov';
  const citySlug = normalizeCityForMatch(city) === 'المنصوره'
    ? 'mansoura'
    : 'city';
  const used = existingIds instanceof Set ? existingIds : new Set(existingIds);
  const ts = Date.now().toString(36);
  let candidate = `dz_${govSlug}_${citySlug}_${ts}`;
  let counter = 1;
  while (used.has(candidate)) {
    candidate = `dz_${govSlug}_${citySlug}_${ts}_${counter}`;
    counter++;
  }
  return candidate;
}

/**
 * Validates admin-submitted zone payload (create or edit).
 * Blocks negative/invalid prices, empty required fields, and duplicate areas in same scope.
 */
export function validateShippingZoneInput(
  input: Record<string, unknown>,
  existingZones: ReadonlyArray<ShippingZoneRecord>,
  options: { excludeId?: string } = {}
): ZoneValidationResult {
  const errors: string[] = [];
  const governorate = canonicalizeGovernorateKey(
    typeof input.governorate === 'string' ? input.governorate : ''
  );
  const city = typeof input.city === 'string' ? input.city.trim() : '';
  const area = typeof input.area === 'string' ? input.area.trim() : '';
  const feeRaw = input.shippingFee ?? input.fee;
  const parsedFee = typeof feeRaw === 'number' ? feeRaw : Number.parseFloat(String(feeRaw ?? ''));
  const enabled = input.enabled !== false && input.enabled !== 'false' && input.enabled !== 0;

  if (!governorate || governorate.length < 2) {
    errors.push('يرجى اختيار المحافظة بشكل صحيح.');
  }
  if (!city || city.length < 2) {
    errors.push('يرجى إدخال اسم المدينة أو المركز (حرفان على الأقل).');
  }
  if (!area || area.length < 2) {
    errors.push('يرجى إدخال اسم المنطقة (حرفان على الأقل).');
  }
  if (feeRaw === '' || feeRaw === null || feeRaw === undefined || !Number.isFinite(parsedFee)) {
    errors.push('يرجى إدخال سعر شحن رقمي صحيح.');
  } else if (parsedFee < 0) {
    errors.push('لا يمكن أن يكون سعر الشحن سالبًا.');
  } else if (parsedFee > 10000) {
    errors.push('سعر الشحن المدخل غير منطقي (أكثر من 10,000 ج.م).');
  }

  if (governorate && city && area) {
    const cityKey = normalizeCityForMatch(city);
    const areaKey = normalizeArabicZoneText(area);
    const duplicate = (existingZones || []).find(
      (z) =>
        z.id !== options.excludeId &&
        canonicalizeGovernorateKey(z.governorate) === governorate &&
        normalizeCityForMatch(z.city) === cityKey &&
        normalizeArabicZoneText(z.area) === areaKey
    );
    if (duplicate) {
      errors.push(`المنطقة "${duplicate.area}" مسجلة بالفعل داخل ${duplicate.city} (${duplicate.id}).`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      governorate,
      city,
      area,
      shippingFee: Math.round(parsedFee * 100) / 100,
      currency: SHIPPING_CURRENCY,
      enabled,
    },
  };
}

/**
 * Returns the localized Cart shipping notice banner state.
 * General notice is shown until the customer picks a Mansoura custom zone.
 * Never claims the Mansoura 50 EGP rate applies to unlisted areas or other governorates.
 */
export function getCartShippingNotice(params: {
  locale: 'ar' | 'en';
  resolution?: ShippingRateResolution | null;
  zones?: ReadonlyArray<ShippingZoneRecord>;
  mansouraRateFallback?: number;
}): CartShippingNotice {
  const isEn = params.locale === 'en';
  const res = params.resolution || null;

  // Determine the advertised active Mansoura rate dynamically from zones data when available
  const mansouraZones = Array.isArray(params.zones)
    ? getShippingAreasForCity(params.zones, DEFAULT_MANSOURA_GOVERNORATE, DEFAULT_MANSOURA_CITY)
    : [];
  const activeMansouraFees = Array.from(new Set(mansouraZones.map((z) => z.shippingFee))).sort(
    (a, b) => a - b
  );
  const singleMansouraFee =
    activeMansouraFees.length === 1
      ? activeMansouraFees[0]
      : activeMansouraFees.length > 0
        ? activeMansouraFees[0]
        : (params.mansouraRateFallback ?? DEFAULT_MANSOURA_FEE);

  // If no Mansoura zones are currently active at all and no custom zone matched, hide special Mansoura promo
  if (mansouraZones.length === 0 && !(res && res.isCustomZone)) {
    return { variant: 'unlisted', title: '', message: '', show: false };
  }

  if (res && res.isFreeShipping && res.hasGovernorate) {
    return {
      variant: 'free',
      title: isEn ? 'Free Shipping Unlocked' : 'تم تفعيل الشحن المجاني',
      message: isEn
        ? 'Your order qualifies for free delivery across Egypt.'
        : 'طلبكِ مؤهل للشحن المجاني لجميع المحافظات والمناطق.',
      show: true,
    };
  }

  if (res && res.isCustomZone && res.area && res.shippingFee !== null) {
    return {
      variant: 'custom_zone',
      title: isEn ? `Special Delivery: ${res.area}` : `توصيل خاص: ${res.area}`,
      message: isEn
        ? `Delivery to ${res.area} costs EGP ${res.shippingFee}.`
        : `سعر التوصيل إلى ${res.area} هو ${res.shippingFee} جنيهًا.`,
      show: true,
    };
  }

  // If customer selected a non-Mansoura governorate or an explicitly unlisted area,
  // do NOT imply the 50 EGP rate applies to their address.
  if (res && res.hasGovernorate && !res.isCustomZone) {
    if (canonicalizeGovernorateKey(res.governorate) !== DEFAULT_MANSOURA_GOVERNORATE) {
      return {
        variant: 'unlisted',
        title: '',
        message: '',
        show: false,
      };
    }
    if (res.area || (res.city && normalizeCityForMatch(res.city) !== normalizeCityForMatch(DEFAULT_MANSOURA_CITY))) {
      return {
        variant: 'unlisted',
        title: '',
        message: '',
        show: false,
      };
    }
  }

  return {
    variant: 'general',
    title: isEn ? 'Special Delivery in Mansoura' : 'توصيل خاص داخل المنصورة',
    message: isEn
      ? `Delivery is available for EGP ${singleMansouraFee} in the listed areas within Mansoura. Select your area at checkout to confirm the shipping fee for your address.`
      : `التوصيل متاح بسعر ${singleMansouraFee} جنيهًا للمناطق المحددة داخل مدينة المنصورة. اختر منطقتك عند إتمام الطلب لمعرفة رسوم التوصيل الخاصة بعنوانك.`,
    show: true,
  };
}
