/**
 * ============================================================================
 * DANDY COSMETICS — UNIFIED DYNAMIC PRODUCT LOCALIZATION HELPERS
 *
 * Pure, zero-dependency helper shared by:
 *   - src/utils/products.ts (getAllProducts / getProductById parsing)
 *   - src/i18n/content/adapters.ts (resolveLocalizedProduct)
 *   - src/scripts/product-card.ts & catalog.ts
 *   - src/scripts/product-pdp.ts (resolveLocalizedParsedDescription / highlights)
 *   - src/i18n/translation-check.ts (completeness audit)
 *   - src/pages/sitemap.xml.ts
 *
 * Priority order for English:
 *   1. Dynamic `product.localizedContent.en` stored with the product in Firebase RTDB
 *   2. Static `EN_PRODUCT_CONTENT[product.id]` registry (legacy products preserved)
 *   3. Safe English fallback (NEVER emits `[untranslated:...]` or Arabic leakage)
 * ============================================================================
 */

import type {
  ProductDescriptionLocalizedSection,
  ProductLocalizedContent,
} from '../i18n/types';

export interface ProductLocalizedContentMap {
  en?: ProductLocalizedContent;
}

export type EnglishContentSource = 'dynamic' | 'static' | 'none';

export type ProductTranslationStatus = 'complete' | 'incomplete' | 'missing';

export interface EffectiveEnglishProductContent {
  content: ProductLocalizedContent | null;
  source: EnglishContentSource;
  hasValidName: boolean;
  hasValidDescription: boolean;
  name: string | null;
  shortDescription: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ingredientsNote: string | null;
  highlights: string[];
  usageInstructions: string[];
  structuredSections: ProductDescriptionLocalizedSection[];
  variantLabels: Record<string, string>;
}

export interface ProductEnglishAuditResult {
  productId: string;
  status: ProductTranslationStatus;
  source: EnglishContentSource;
  hasName: boolean;
  hasDescription: boolean;
  missingFields: string[];
  missingVariantIds: string[];
}

export const SAFE_EN_PRODUCT_NAME_FALLBACK = 'Dandy Cosmetics Product';
export const SAFE_EN_VARIANT_LABEL_FALLBACK = 'Scent Option';
export const SAFE_EN_DESCRIPTION_UNAVAILABLE =
  'English product details are currently being updated. Please check back shortly or contact our team for full information.';

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const DIAGNOSTIC_MARKER_RE = /\[untranslated:/i;

const VALID_SECTION_IDS = new Set<ProductDescriptionLocalizedSection['id']>([
  'overview',
  'features',
  'usage',
  'results',
  'ingredients',
  'routine',
]);

export function containsArabicScript(text?: string | null): boolean {
  if (!text || typeof text !== 'string') return false;
  return ARABIC_SCRIPT_RE.test(text);
}

export function isDiagnosticMarker(text?: string | null): boolean {
  if (!text || typeof text !== 'string') return false;
  return DIAGNOSTIC_MARKER_RE.test(text);
}

/**
 * Valid customer-facing English string: non-empty, no diagnostic marker, no Arabic script.
 */
export function isValidEnglishText(text?: string | null): boolean {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (isDiagnosticMarker(trimmed)) return false;
  if (containsArabicScript(trimmed)) return false;
  return true;
}

function cleanString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function cleanStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((item) => cleanString(item))
      .filter((item) => item.length > 0 && !isDiagnosticMarker(item));
  }
  if (val && typeof val === 'object') {
    return Object.values(val as Record<string, unknown>)
      .map((item) => cleanString(item))
      .filter((item) => item.length > 0 && !isDiagnosticMarker(item));
  }
  return [];
}

function cleanStructuredSections(raw: unknown): ProductDescriptionLocalizedSection[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw as Record<string, unknown>)
      : [];

  const result: ProductDescriptionLocalizedSection[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawId = cleanString(obj.id).toLowerCase() as ProductDescriptionLocalizedSection['id'];
    const id: ProductDescriptionLocalizedSection['id'] = VALID_SECTION_IDS.has(rawId)
      ? rawId
      : 'overview';
    const title = cleanString(obj.title);
    const paragraphs = cleanStringArray(obj.paragraphs);
    const bullets = cleanStringArray(obj.bullets);
    if (!title && paragraphs.length === 0 && bullets.length === 0) continue;
    result.push({
      id,
      title: title || defaultSectionTitleEn(id),
      paragraphs,
      bullets,
    });
  }
  return result;
}

export function defaultSectionTitleEn(id: ProductDescriptionLocalizedSection['id']): string {
  switch (id) {
    case 'features':
      return 'Key Benefits';
    case 'usage':
      return 'How to Use';
    case 'ingredients':
      return 'Ingredients';
    case 'results':
      return 'Expected Results';
    case 'routine':
      return 'Routine Guide';
    case 'overview':
    default:
      return 'Product Overview';
  }
}

function cleanVariantLabels(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const map: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = key.trim();
    const cleanVal = cleanString(val);
    if (cleanKey && cleanVal && !isDiagnosticMarker(cleanVal)) {
      map[cleanKey] = cleanVal;
    }
  }
  return map;
}

/**
 * Validates and normalizes `raw.en` into a clean `ProductLocalizedContent` record.
 * Never mutates the source Firebase object.
 */
export function sanitizeLocalizedContentEn(
  rawEn: unknown,
  productId: string
): ProductLocalizedContent | null {
  if (!rawEn || typeof rawEn !== 'object' || Array.isArray(rawEn)) {
    return null;
  }
  const obj = rawEn as Record<string, unknown>;
  const name = cleanString(obj.name);
  const shortDescription = cleanString(obj.shortDescription);
  const description = cleanString(obj.description);
  const ingredientsNote = cleanString(obj.ingredientsNote);
  const seoTitle = cleanString(obj.seoTitle);
  const seoDescription = cleanString(obj.seoDescription);
  const slugOverride = cleanString(obj.slugOverride);
  const highlights = cleanStringArray(obj.highlights);
  const usageInstructions = cleanStringArray(obj.usageInstructions);
  const structuredSections = cleanStructuredSections(obj.structuredSections);
  const variantLabels = cleanVariantLabels(obj.variantLabels);

  const hasAnyContent = Boolean(
    name ||
      shortDescription ||
      description ||
      ingredientsNote ||
      seoTitle ||
      seoDescription ||
      slugOverride ||
      highlights.length > 0 ||
      usageInstructions.length > 0 ||
      structuredSections.length > 0 ||
      Object.keys(variantLabels).length > 0
  );

  if (!hasAnyContent) {
    return null;
  }

  return {
    productId,
    name: isDiagnosticMarker(name) ? '' : name,
    ...(shortDescription && !isDiagnosticMarker(shortDescription) ? { shortDescription } : {}),
    ...(description && !isDiagnosticMarker(description) ? { description } : {}),
    ...(highlights.length > 0 ? { highlights } : {}),
    ...(usageInstructions.length > 0 ? { usageInstructions } : {}),
    ...(ingredientsNote && !isDiagnosticMarker(ingredientsNote) ? { ingredientsNote } : {}),
    ...(structuredSections.length > 0 ? { structuredSections } : {}),
    ...(Object.keys(variantLabels).length > 0 ? { variantLabels } : {}),
    ...(seoTitle && !isDiagnosticMarker(seoTitle) ? { seoTitle } : {}),
    ...(seoDescription && !isDiagnosticMarker(seoDescription) ? { seoDescription } : {}),
    ...(slugOverride ? { slugOverride } : {}),
  };
}

/**
 * Safely parses `rawProd.localizedContent` from Firebase RTDB into `{ en?: ProductLocalizedContent }`.
 */
export function extractDynamicLocalizedContent(
  rawLocalizedContent: unknown,
  productId: string
): ProductLocalizedContentMap | undefined {
  if (!rawLocalizedContent || typeof rawLocalizedContent !== 'object' || Array.isArray(rawLocalizedContent)) {
    return undefined;
  }
  const obj = rawLocalizedContent as Record<string, unknown>;
  const en = sanitizeLocalizedContentEn(obj.en, productId);
  if (!en) return undefined;
  return { en };
}

function pickValidEnString(
  dynamicVal?: string | null,
  staticVal?: string | null
): string | null {
  if (isValidEnglishText(dynamicVal)) return dynamicVal!.trim();
  if (isValidEnglishText(staticVal)) return staticVal!.trim();
  return null;
}

/**
 * Resolves effective English product content strictly following priority:
 *   1. Dynamic `product.localizedContent.en`
 *   2. Static `staticEn` (`EN_PRODUCT_CONTENT[product.id]`)
 *   3. None (callers apply safe English fallback with zero Arabic leakage)
 */
export function resolveEffectiveEnglishContent(
  product: {
    id?: string;
    localizedContent?: ProductLocalizedContentMap;
  } | null | undefined,
  staticEn?: ProductLocalizedContent | null
): EffectiveEnglishProductContent {
  const productId = product?.id || '';
  const dynEn = product?.localizedContent?.en
    ? sanitizeLocalizedContentEn(product.localizedContent.en, productId)
    : null;
  const statEn = staticEn || null;

  if (!dynEn && !statEn) {
    return {
      content: null,
      source: 'none',
      hasValidName: false,
      hasValidDescription: false,
      name: null,
      shortDescription: null,
      description: null,
      seoTitle: null,
      seoDescription: null,
      ingredientsNote: null,
      highlights: [],
      usageInstructions: [],
      structuredSections: [],
      variantLabels: {},
    };
  }

  const name = pickValidEnString(dynEn?.name, statEn?.name);
  const shortDescription = pickValidEnString(dynEn?.shortDescription, statEn?.shortDescription);
  const description = pickValidEnString(dynEn?.description, statEn?.description);
  const seoTitle = pickValidEnString(dynEn?.seoTitle, statEn?.seoTitle);
  const seoDescription = pickValidEnString(dynEn?.seoDescription, statEn?.seoDescription);
  const ingredientsNote = pickValidEnString(dynEn?.ingredientsNote, statEn?.ingredientsNote);

  const dynHighlights = (dynEn?.highlights || []).filter((h) => isValidEnglishText(h));
  const statHighlights = (statEn?.highlights || []).filter((h) => isValidEnglishText(h));
  const highlights = dynHighlights.length > 0 ? dynHighlights : statHighlights;

  const dynUsage = (dynEn?.usageInstructions || []).filter((u) => isValidEnglishText(u));
  const statUsage = (statEn?.usageInstructions || []).filter((u) => isValidEnglishText(u));
  const usageInstructions = dynUsage.length > 0 ? dynUsage : statUsage;

  const dynSections = (dynEn?.structuredSections || []).filter(
    (s) =>
      (!s.title || isValidEnglishText(s.title)) &&
      s.paragraphs.every((p) => isValidEnglishText(p)) &&
      s.bullets.every((b) => isValidEnglishText(b))
  );
  const statSections = statEn?.structuredSections || [];
  const structuredSections = dynSections.length > 0 ? dynSections : statSections;

  // Dynamic variant labels override static labels per variant ID
  const variantLabels: Record<string, string> = {};
  if (statEn?.variantLabels) {
    for (const [k, v] of Object.entries(statEn.variantLabels)) {
      if (isValidEnglishText(v)) variantLabels[k] = v.trim();
    }
  }
  if (dynEn?.variantLabels) {
    for (const [k, v] of Object.entries(dynEn.variantLabels)) {
      if (isValidEnglishText(v)) variantLabels[k] = v.trim();
    }
  }

  const hasDynamicContribution = Boolean(
    dynEn &&
      (isValidEnglishText(dynEn.name) ||
        isValidEnglishText(dynEn.description) ||
        isValidEnglishText(dynEn.shortDescription) ||
        dynSections.length > 0 ||
        dynHighlights.length > 0 ||
        dynUsage.length > 0 ||
        Object.values(dynEn.variantLabels || {}).some((v) => isValidEnglishText(v)))
  );

  const source: EnglishContentSource = hasDynamicContribution
    ? 'dynamic'
    : statEn
      ? 'static'
      : 'none';

  const content: ProductLocalizedContent = {
    productId,
    name: name || '',
    ...(shortDescription ? { shortDescription } : {}),
    ...(description ? { description } : {}),
    ...(highlights.length > 0 ? { highlights } : {}),
    ...(usageInstructions.length > 0 ? { usageInstructions } : {}),
    ...(ingredientsNote ? { ingredientsNote } : {}),
    ...(structuredSections.length > 0 ? { structuredSections } : {}),
    variantLabels,
    ...(seoTitle ? { seoTitle } : {}),
    ...(seoDescription ? { seoDescription } : {}),
  };

  return {
    content,
    source,
    hasValidName: Boolean(name),
    hasValidDescription: Boolean(description || structuredSections.length > 0),
    name,
    shortDescription,
    description,
    seoTitle,
    seoDescription,
    ingredientsNote,
    highlights,
    usageInstructions,
    structuredSections,
    variantLabels,
  };
}

/**
 * Returns a safe English product name:
 *   1. Dynamic `localizedContent.en.name`
 *   2. Static `EN_PRODUCT_CONTENT[id].name`
 *   3. Pure English `product.name` ONLY if it contains zero Arabic script & no marker
 *   4. Generic safe English fallback (never `[untranslated:...]` or Arabic)
 */
export function resolveEnglishProductNameSafe(
  product: {
    id?: string;
    name?: string;
    localizedContent?: ProductLocalizedContentMap;
  },
  staticEn?: ProductLocalizedContent | null
): {
  name: string;
  hasTranslation: boolean;
  fallbackUsed: boolean;
  source: EnglishContentSource;
} {
  const effective = resolveEffectiveEnglishContent(product, staticEn);
  if (effective.hasValidName && effective.name) {
    return {
      name: effective.name,
      hasTranslation: true,
      fallbackUsed: false,
      source: effective.source,
    };
  }

  if (isValidEnglishText(product.name)) {
    return {
      name: product.name!.trim(),
      hasTranslation: false,
      fallbackUsed: true,
      source: 'none',
    };
  }

  return {
    name: SAFE_EN_PRODUCT_NAME_FALLBACK,
    hasTranslation: false,
    fallbackUsed: true,
    source: 'none',
  };
}

/**
 * Returns a safe English variant label without `[untranslated:...]` or Arabic leakage.
 */
export function resolveEnglishVariantLabelSafe(
  variantId: string,
  sourceName: string,
  dynamicVariantLabels?: Record<string, string> | null,
  staticVariantLabels?: Record<string, string> | null
): {
  label: string;
  hasTranslation: boolean;
  fallbackUsed: boolean;
} {
  const dynVal = variantId && dynamicVariantLabels ? dynamicVariantLabels[variantId] : undefined;
  if (isValidEnglishText(dynVal)) {
    return { label: dynVal!.trim(), hasTranslation: true, fallbackUsed: false };
  }

  const statVal = variantId && staticVariantLabels ? staticVariantLabels[variantId] : undefined;
  if (isValidEnglishText(statVal)) {
    return { label: statVal!.trim(), hasTranslation: true, fallbackUsed: false };
  }

  if (isValidEnglishText(sourceName)) {
    return { label: sourceName.trim(), hasTranslation: false, fallbackUsed: true };
  }

  return { label: SAFE_EN_VARIANT_LABEL_FALLBACK, hasTranslation: false, fallbackUsed: true };
}

/**
 * Audits a single product's English translation completeness across dynamic + static sources.
 */
export function auditProductEnglishTranslation(
  product: {
    id: string;
    hasVariants?: boolean;
    variants?: Array<{ id?: string; name?: string }> | Record<string, { id?: string; name?: string }>;
    localizedContent?: ProductLocalizedContentMap;
  },
  staticEn?: ProductLocalizedContent | null
): ProductEnglishAuditResult {
  const effective = resolveEffectiveEnglishContent(product, staticEn);
  const missingFields: string[] = [];
  const missingVariantIds: string[] = [];

  if (!effective.hasValidName) {
    missingFields.push('name');
  }
  if (!effective.hasValidDescription) {
    missingFields.push('description');
  }

  const hasVariantsFlag = product.hasVariants === true || (product.hasVariants as unknown) === 'true';
  if (hasVariantsFlag && product.variants) {
    const list = Array.isArray(product.variants)
      ? product.variants
      : Object.entries(product.variants).map(([k, v]) => ({
          id: v?.id || k,
          name: v?.name || k,
        }));
    for (const v of list) {
      const vid = v?.id ? String(v.id).trim() : '';
      if (!vid) continue;
      const label = effective.variantLabels[vid];
      if (!isValidEnglishText(label) && !isValidEnglishText(v?.name)) {
        missingVariantIds.push(vid);
        missingFields.push(`variant:${vid}`);
      }
    }
  }

  let status: ProductTranslationStatus;
  if (!effective.hasValidName && !effective.hasValidDescription) {
    status = 'missing';
  } else if (missingFields.length > 0) {
    status = 'incomplete';
  } else {
    status = 'complete';
  }

  return {
    productId: product.id,
    status,
    source: effective.source,
    hasName: effective.hasValidName,
    hasDescription: effective.hasValidDescription,
    missingFields,
    missingVariantIds,
  };
}
