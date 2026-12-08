/**
 * ============================================================================
 * DANDY COSMETICS — DETERMINISTIC CART RECOMMENDATIONS ENGINE
 * Pure, rule-based + curated cross-sell & routine-complement scoring for Step 1
 * of /cart & /en/cart. Zero external calls, zero hidden/sold-out/duplicate leaks.
 * ============================================================================
 */

import { CATEGORY_TAXONOMY, PRODUCT_CATEGORY_OVERRIDES } from '../utils/categories';
import type { Product } from '../utils/products';
import { isProductSoldOut } from './product-card';
import type { CartItemInput } from './purchase-flow';

export interface RecommendationCatalogProduct extends Product {
  isPinkFriday?: boolean;
  resolvedCategorySlug?: string;
}

export interface CartRecommendationOptions {
  limit?: number; // Default 4, capped at 6
}

export interface ScoredRecommendation {
  product: RecommendationCatalogProduct;
  score: number;
  categorySlug: string;
  familyKey: string | null;
}

const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 6;

/**
 * Constituents of catalog collection/duo SKUs keyed by stable Firebase RTDB ID.
 * Used both to prevent recommending single items already bundled inside a cart collection
 * and to avoid recommending a bundle whose parts are already in the bag.
 */
export const CATALOG_COLLECTION_CONSTITUENTS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  '-Ox6kxYMSw7H675QwVz0': ['-Ow3qRPqc7hbleYuJOkI', '-Ox6gklPQABGE7xPcq9a'], // Anti-Dandruff Duo
  '-Ox6lYUp_xif6WXAHMGO': ['-Ox6gMQgCgsSR-DrXTWk', '-Ow3pm4awZPtvEZgewr7'], // Anti-Hair Loss Duo
  '-Ox6sNW3Ki0Am9E6R9n_': ['-O_4D5IO_nPZf1fKcVlJ', '-Ox6hMmd9Ku_sU4d8le-'], // Hair Repair Collection
  '-Ox6w5wfqsuhTgYlMDBs': ['-OvPpP6udx6LlLOL9O34', '-OvPo-cuVeLHWSU8KQ22'], // Skin Care Collection
});

/**
 * Product families representing variants/sizes of the same core formula.
 * Prevents recommending duplicate sizes of an item already in the bag or within results.
 */
export const PRODUCT_FAMILY_MAP: Readonly<Record<string, string>> = Object.freeze({
  '-OvPq4qdTQ-LqYbxr6Yv': 'body-splash',
  '-OvPrFcWZtH_7tuSs7HJ': 'body-splash',
  '-OvPqzneo_vqpucc-ef8': 'body-splash',
  '-OWF5L62TkM4Y0odMy-l': 'hair-wax',
  '-ObKDCc_il_Dz2_Mih-a': 'hair-wax',
  '-OxC877LX3vzD-3Pi_th': 'musk-oil',
  '-Ox74e3NwfE2TabGBnUT': 'musk-oil',
});

/**
 * Curated routine & functional complements keyed by stable Firebase RTDB product ID.
 * Ordered from strongest routine synergy to supporting add-ons.
 */
export const CURATED_COMPLEMENTS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  // Skin Care
  '-OvPpP6udx6LlLOL9O34': [
    '-OvPo-cuVeLHWSU8KQ22',
    '-OvPpguWTAtcaWirD9Um',
    '-OWF9Deint3XcB6iNdCE',
    '-OW9WB1GTP1GaDoqcd2R',
    '-OWFAaqOFptMA4YEPL7p',
  ],
  '-OvPo-cuVeLHWSU8KQ22': [
    '-OvPpP6udx6LlLOL9O34',
    '-OW9WB1GTP1GaDoqcd2R',
    '-OvPpguWTAtcaWirD9Um',
    '-OWF9Deint3XcB6iNdCE',
    '-OWF2juQihSL1HV8PwTT',
  ],
  '-Ox6w5wfqsuhTgYlMDBs': [
    '-OW9WB1GTP1GaDoqcd2R',
    '-OvPpguWTAtcaWirD9Um',
    '-OWF9Deint3XcB6iNdCE',
    '-OWFAaqOFptMA4YEPL7p',
  ],
  '-OvPpguWTAtcaWirD9Um': [
    '-OWF9Deint3XcB6iNdCE',
    '-OW9WB1GTP1GaDoqcd2R',
    '-OWFAaqOFptMA4YEPL7p',
    '-OvPo-cuVeLHWSU8KQ22',
    '-OWF6uqnhnu3TCvoqLSD',
  ],
  '-OWF9Deint3XcB6iNdCE': [
    '-OvPpguWTAtcaWirD9Um',
    '-OW9WB1GTP1GaDoqcd2R',
    '-OvPpP6udx6LlLOL9O34',
    '-OWF6uqnhnu3TCvoqLSD',
  ],
  '-OW9WB1GTP1GaDoqcd2R': [
    '-OWF9Deint3XcB6iNdCE',
    '-OvPpguWTAtcaWirD9Um',
    '-OvPo-cuVeLHWSU8KQ22',
    '-OvPpP6udx6LlLOL9O34',
  ],

  // Hair Care
  '-O_4D5IO_nPZf1fKcVlJ': [
    '-Ox6hMmd9Ku_sU4d8le-',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF6uqnhnu3TCvoqLSD',
    '-OWF5L62TkM4Y0odMy-l',
  ],
  '-Ox6hMmd9Ku_sU4d8le-': [
    '-O_4D5IO_nPZf1fKcVlJ',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF6uqnhnu3TCvoqLSD',
    '-OvPqarOBOnNgQ_-kpTl',
  ],
  '-Ox6sNW3Ki0Am9E6R9n_': [
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF6uqnhnu3TCvoqLSD',
    '-OvPqarOBOnNgQ_-kpTl',
    '-Ow3pm4awZPtvEZgewr7',
  ],
  '-Ow3pLIN18dRNJ4SdJsq': [
    '-O_4D5IO_nPZf1fKcVlJ',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-Ow3pm4awZPtvEZgewr7',
    '-OWF6uqnhnu3TCvoqLSD',
  ],
  '-Ow3pm4awZPtvEZgewr7': [
    '-Ox6gMQgCgsSR-DrXTWk',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-OWF2juQihSL1HV8PwTT',
  ],
  '-Ox6gMQgCgsSR-DrXTWk': [
    '-Ow3pm4awZPtvEZgewr7',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-OWF6uqnhnu3TCvoqLSD',
  ],
  '-Ox6lYUp_xif6WXAHMGO': [
    '-Ow3pLIN18dRNJ4SdJsq',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-OWF6uqnhnu3TCvoqLSD',
    '-OWF2juQihSL1HV8PwTT',
  ],
  '-Ow3qRPqc7hbleYuJOkI': [
    '-Ox6gklPQABGE7xPcq9a',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-OWF6uqnhnu3TCvoqLSD',
    '-Ow3pLIN18dRNJ4SdJsq',
  ],
  '-Ox6gklPQABGE7xPcq9a': [
    '-Ow3qRPqc7hbleYuJOkI',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF6uqnhnu3TCvoqLSD',
  ],
  '-Ox6kxYMSw7H675QwVz0': [
    '-Ox6hMmd9Ku_sU4d8le-',
    '-OWF6uqnhnu3TCvoqLSD',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF4DCXsfQGlA7OOy11',
  ],
  '-OWF5L62TkM4Y0odMy-l': [
    '-O_4D5IO_nPZf1fKcVlJ',
    '-OWF6uqnhnu3TCvoqLSD',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF4DCXsfQGlA7OOy11',
  ],
  '-ObKDCc_il_Dz2_Mih-a': [
    '-O_4D5IO_nPZf1fKcVlJ',
    '-OWF6uqnhnu3TCvoqLSD',
    '-Ow3pLIN18dRNJ4SdJsq',
    '-OWF4DCXsfQGlA7OOy11',
  ],

  // Body Care
  '-OvPqarOBOnNgQ_-kpTl': [
    '-P5hKLdYUiIFHPxjSNUm',
    '-OvPrFcWZtH_7tuSs7HJ',
    '-OWFAaqOFptMA4YEPL7p',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OW9YLJvzoW2u9P4ISmA',
  ],
  '-P5hKLdYUiIFHPxjSNUm': [
    '-OvPqarOBOnNgQ_-kpTl',
    '-OvPrFcWZtH_7tuSs7HJ',
    '-OWF4DCXsfQGlA7OOy11',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OWFAaqOFptMA4YEPL7p',
  ],
  '-OW9U9Af024A9LrbOU4f': [
    '-P5hKLdYUiIFHPxjSNUm',
    '-OvPqarOBOnNgQ_-kpTl',
    '-OWF4DCXsfQGlA7OOy11',
    '-OW9YLJvzoW2u9P4ISmA',
  ],
  '-OW9YLJvzoW2u9P4ISmA': [
    '-OWFAaqOFptMA4YEPL7p',
    '-OvPqarOBOnNgQ_-kpTl',
    '-OWF2juQihSL1HV8PwTT',
    '-P5hKLdYUiIFHPxjSNUm',
  ],
  '-OWFAaqOFptMA4YEPL7p': [
    '-OWF2juQihSL1HV8PwTT',
    '-OW9YLJvzoW2u9P4ISmA',
    '-OvPpguWTAtcaWirD9Um',
    '-OvPqarOBOnNgQ_-kpTl',
  ],
  '-OWF2juQihSL1HV8PwTT': [
    '-OWFAaqOFptMA4YEPL7p',
    '-OW9YLJvzoW2u9P4ISmA',
    '-OW9WB1GTP1GaDoqcd2R',
    '-OvPpguWTAtcaWirD9Um',
  ],
  '-OWF4DCXsfQGlA7OOy11': [
    '-P5hKLdYUiIFHPxjSNUm',
    '-OvPrFcWZtH_7tuSs7HJ',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OvPqarOBOnNgQ_-kpTl',
  ],

  // Fragrance
  '-OWF6uqnhnu3TCvoqLSD': [
    '-OvPqarOBOnNgQ_-kpTl',
    '-Ox6hMmd9Ku_sU4d8le-',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OxC877LX3vzD-3Pi_th',
  ],
  '-OvPq4qdTQ-LqYbxr6Yv': [
    '-OvPqarOBOnNgQ_-kpTl',
    '-P5hKLdYUiIFHPxjSNUm',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OWF4DCXsfQGlA7OOy11',
  ],
  '-OvPrFcWZtH_7tuSs7HJ': [
    '-OvPqarOBOnNgQ_-kpTl',
    '-P5hKLdYUiIFHPxjSNUm',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OWF4DCXsfQGlA7OOy11',
  ],
  '-OvPqzneo_vqpucc-ef8': [
    '-OvPqarOBOnNgQ_-kpTl',
    '-OWF8NVhw0HgIaJRVOYL',
    '-OvPpguWTAtcaWirD9Um',
    '-OWFAaqOFptMA4YEPL7p',
  ],
  '-OWF8NVhw0HgIaJRVOYL': [
    '-OvPrFcWZtH_7tuSs7HJ',
    '-OvPqarOBOnNgQ_-kpTl',
    '-OxC877LX3vzD-3Pi_th',
    '-OWFAaqOFptMA4YEPL7p',
  ],
  '-OxC877LX3vzD-3Pi_th': [
    '-OWF8NVhw0HgIaJRVOYL',
    '-OvPrFcWZtH_7tuSs7HJ',
    '-OWF6uqnhnu3TCvoqLSD',
    '-OvPqarOBOnNgQ_-kpTl',
  ],
  '-Ox74e3NwfE2TabGBnUT': [
    '-OWF8NVhw0HgIaJRVOYL',
    '-OvPqarOBOnNgQ_-kpTl',
    '-OWF6uqnhnu3TCvoqLSD',
    '-OvPqzneo_vqpucc-ef8',
  ],
});

/**
 * Secondary cross-category synergy for stores with multi-step beauty routines.
 */
const COMPLEMENTARY_CATEGORIES: Readonly<Record<string, readonly string[]>> = Object.freeze({
  'skin-care': ['body-care'],
  'hair-care': ['fragrance'],
  'body-care': ['fragrance', 'skin-care'],
  fragrance: ['body-care'],
});

export function normalizeBaseProductId(rawId: unknown): string {
  if (typeof rawId !== 'string' && typeof rawId !== 'number') return '';
  const cleaned = String(rawId).trim();
  if (!cleaned) return '';
  return cleaned.split('::')[0].trim();
}

export function resolveSafeCategorySlug(
  product: Pick<RecommendationCatalogProduct, 'id' | 'category' | 'resolvedCategorySlug'>
): string {
  if (product.resolvedCategorySlug) return product.resolvedCategorySlug;
  const baseId = normalizeBaseProductId(product.id);
  if (baseId && PRODUCT_CATEGORY_OVERRIDES[baseId]) {
    return PRODUCT_CATEGORY_OVERRIDES[baseId];
  }
  const rawCat = (product.category || '').toLowerCase().trim();
  if (!rawCat) return '';

  for (const cat of Object.values(CATEGORY_TAXONOMY)) {
    if (cat.slug === rawCat) return cat.slug;
    for (const src of cat.sourceFirebaseCategories) {
      if (src.toLowerCase().trim() === rawCat) {
        return cat.slug;
      }
    }
  }

  if (rawCat.includes('hair') || rawCat.includes('شعر')) return 'hair-care';
  if (rawCat.includes('body') || rawCat.includes('جسم')) return 'body-care';
  if (rawCat.includes('perfume') || rawCat.includes('عطر') || rawCat.includes('fragrance')) return 'fragrance';
  if (rawCat.includes('skin') || rawCat.includes('بشرة')) return 'skin-care';

  return rawCat;
}

export interface CartExclusionContext {
  excludedProductIds: Set<string>;
  seedProductIds: Set<string>;
  cartFamilies: Set<string>;
  cartCategoryCounts: Map<string, number>;
}

/**
 * Builds complete exclusion and seed context from active shopping bag items,
 * including Pink Friday custom collections (`selectedItems` / `items`) and
 * standalone catalog duo/collection SKUs.
 */
export function buildCartExclusionContext(
  cartItems: readonly CartItemInput[],
  catalogById: ReadonlyMap<string, RecommendationCatalogProduct>
): CartExclusionContext {
  const excludedProductIds = new Set<string>();
  const seedProductIds = new Set<string>();
  const cartFamilies = new Set<string>();
  const cartCategoryCounts = new Map<string, number>();

  for (const item of cartItems || []) {
    if (!item || typeof item !== 'object') continue;

    const baseId = normalizeBaseProductId(item.productId || item.id);
    const colId = normalizeBaseProductId(item.collectionId);

    if (baseId) {
      excludedProductIds.add(baseId);
      seedProductIds.add(baseId);
    }
    if (colId) {
      excludedProductIds.add(colId);
    }

    // Pink Friday or dynamic bundle sub-items
    const subItems = Array.isArray(item.selectedItems)
      ? item.selectedItems
      : Array.isArray(item.items)
        ? item.items
        : [];
    for (const sub of subItems) {
      if (!sub || typeof sub !== 'object') continue;
      const subId = normalizeBaseProductId(sub.productId || sub.id || sub.collectionItemId);
      if (subId) {
        excludedProductIds.add(subId);
        seedProductIds.add(subId);
      }
    }

    // Standalone catalog collection constituents
    if (baseId && CATALOG_COLLECTION_CONSTITUENTS[baseId]) {
      for (const constituentId of CATALOG_COLLECTION_CONSTITUENTS[baseId]) {
        excludedProductIds.add(constituentId);
        seedProductIds.add(constituentId);
      }
    }
  }

  // Also exclude any catalog collection whose full set of constituents is already in the cart
  for (const [bundleId, constituents] of Object.entries(CATALOG_COLLECTION_CONSTITUENTS)) {
    if (constituents.some((cid) => excludedProductIds.has(cid))) {
      excludedProductIds.add(bundleId);
    }
  }

  // Record product families & categories represented in the cart
  for (const seedId of seedProductIds) {
    const family = PRODUCT_FAMILY_MAP[seedId];
    if (family) cartFamilies.add(family);

    const prod = catalogById.get(seedId);
    if (prod) {
      const catSlug = resolveSafeCategorySlug(prod);
      if (catSlug) {
        cartCategoryCounts.set(catSlug, (cartCategoryCounts.get(catSlug) || 0) + 1);
      }
    }
  }

  return {
    excludedProductIds,
    seedProductIds,
    cartFamilies,
    cartCategoryCounts,
  };
}

export function isEligibleRecommendationCandidate(
  product: RecommendationCatalogProduct | null | undefined,
  excludedIds: ReadonlySet<string>
): product is RecommendationCatalogProduct {
  if (!product || typeof product !== 'object') return false;
  const id = normalizeBaseProductId(product.id);
  if (!id || excludedIds.has(id)) return false;
  if (!product.name || typeof product.name !== 'string' || !product.name.trim()) return false;
  if (product.isHidden === true) return false;
  if (isProductSoldOut(product)) return false;

  const numericPrice = Number(product.price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) return false;

  return true;
}

/**
 * Computes deterministic recommendation score for an eligible candidate.
 * Returns `relevanceScore` strictly > 0 only when a meaningful routine/category link exists.
 */
function scoreCandidate(
  candidate: RecommendationCatalogProduct,
  context: CartExclusionContext
): ScoredRecommendation & { relevanceScore: number } {
  const id = normalizeBaseProductId(candidate.id);
  const categorySlug = resolveSafeCategorySlug(candidate);
  const familyKey = PRODUCT_FAMILY_MAP[id] || null;

  let relevanceScore = 0;

  // 1. Direct curated functional complement from any seed item in the bag
  for (const seedId of context.seedProductIds) {
    const complements = CURATED_COMPLEMENTS[seedId];
    if (!complements) continue;
    const rankIndex = complements.indexOf(id);
    if (rankIndex !== -1) {
      // Strong priority decreasing gently down the ordered list (e.g. +100, +88, +76, +64, +52)
      relevanceScore += Math.max(40, 100 - rankIndex * 12);
    }
  }

  // 2. Category & routine synergy
  const hasSameCategoryInCart = categorySlug ? (context.cartCategoryCounts.get(categorySlug) || 0) > 0 : false;
  if (hasSameCategoryInCart) {
    relevanceScore += 32;
  } else if (categorySlug) {
    for (const [cartCat] of context.cartCategoryCounts.entries()) {
      const compCats = COMPLEMENTARY_CATEGORIES[cartCat] || [];
      const compIdx = compCats.indexOf(categorySlug);
      if (compIdx !== -1) {
        relevanceScore += compIdx === 0 ? 18 : 10;
      }
    }
  }

  // Penalize recommending another variant/size of a product family already in cart
  if (familyKey && context.cartFamilies.has(familyKey)) {
    relevanceScore = Math.max(0, relevanceScore - 45);
  }

  // 3. Quality & popularity signals (only boost candidates that already have meaningful relevance)
  let qualityScore = 0;
  if (relevanceScore > 0) {
    if (candidate.bestSeller) qualityScore += 10;
    const reviewCount = Number(candidate.reviewCount) || 0;
    const avgRating = Number(candidate.avgRating) || Number(candidate.rating) || 0;
    if (reviewCount > 0 && avgRating > 0) {
      qualityScore += Math.min(8, avgRating * 1.2 + Math.min(reviewCount, 5) * 0.4);
    }

    // 4. Secondary offer signal (on-sale / Pink Friday without overriding fit)
    if (candidate.isPinkFriday || candidate.onSale) {
      qualityScore += 4;
    }
  }

  return {
    product: candidate,
    score: relevanceScore + qualityScore,
    relevanceScore,
    categorySlug,
    familyKey,
  };
}

/**
 * Selects up to `limit` (default 4, max 6) deterministic cart recommendations.
 * Returns an empty array when cart is empty or no meaningful eligible matches exist.
 */
export function selectCartRecommendations(
  cartItems: readonly CartItemInput[],
  catalogProducts: readonly RecommendationCatalogProduct[],
  options: CartRecommendationOptions = {}
): RecommendationCatalogProduct[] {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return [];
  if (!Array.isArray(catalogProducts) || catalogProducts.length === 0) return [];

  const requestedLimit = Number.isFinite(Number(options.limit))
    ? Math.floor(Number(options.limit))
    : DEFAULT_LIMIT;
  const limit = Math.max(1, Math.min(MAX_LIMIT, requestedLimit));

  // Deduplicate catalog defensively by normalized base ID
  const catalogById = new Map<string, RecommendationCatalogProduct>();
  for (const prod of catalogProducts) {
    if (!prod || typeof prod !== 'object') continue;
    const id = normalizeBaseProductId(prod.id);
    if (!id || catalogById.has(id)) continue;
    catalogById.set(id, prod);
  }

  const context = buildCartExclusionContext(cartItems, catalogById);
  if (context.seedProductIds.size === 0) return [];

  const scored: Array<ScoredRecommendation & { relevanceScore: number }> = [];
  for (const candidate of catalogById.values()) {
    if (!isEligibleRecommendationCandidate(candidate, context.excludedProductIds)) continue;
    const entry = scoreCandidate(candidate, context);
    if (entry.relevanceScore <= 0) continue; // Never pad with unrelated products
    scored.push(entry);
  }

  if (scored.length === 0) return [];

  // Deterministic ranking: score desc -> bestSeller -> avgRating desc -> reviewCount desc -> stable ID asc
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aBest = a.product.bestSeller ? 1 : 0;
    const bBest = b.product.bestSeller ? 1 : 0;
    if (bBest !== aBest) return bBest - aBest;
    const aRate = Number(a.product.avgRating) || Number(a.product.rating) || 0;
    const bRate = Number(b.product.avgRating) || Number(b.product.rating) || 0;
    if (bRate !== aRate) return bRate - aRate;
    const aRev = Number(a.product.reviewCount) || 0;
    const bRev = Number(b.product.reviewCount) || 0;
    if (bRev !== aRev) return bRev - aRev;
    return normalizeBaseProductId(a.product.id).localeCompare(normalizeBaseProductId(b.product.id));
  });

  // Diversity pass: prevent duplicate product families (e.g. 25ml + 100ml + 250ml Body Splash)
  // and balance categories when multiple items or many strong matches exist
  const selected: RecommendationCatalogProduct[] = [];
  const selectedIds = new Set<string>();
  const usedFamilies = new Set<string>();
  const categoryUsage = new Map<string, number>();

  const maxPerCategory = context.cartCategoryCounts.size > 1 ? 2 : 3;

  for (const entry of scored) {
    if (selected.length >= limit) break;
    const id = normalizeBaseProductId(entry.product.id);
    if (selectedIds.has(id)) continue;

    if (entry.familyKey && usedFamilies.has(entry.familyKey)) {
      continue;
    }

    const catUsed = categoryUsage.get(entry.categorySlug) || 0;
    if (catUsed >= maxPerCategory) {
      continue;
    }

    selected.push(entry.product);
    selectedIds.add(id);
    if (entry.familyKey) usedFamilies.add(entry.familyKey);
    categoryUsage.set(entry.categorySlug, catUsed + 1);
  }

  // Second pass: if diversity caps left empty slots and high-relevance curated/category candidates remain
  if (selected.length < limit) {
    for (const entry of scored) {
      if (selected.length >= limit) break;
      const id = normalizeBaseProductId(entry.product.id);
      if (selectedIds.has(id)) continue;
      if (entry.familyKey && usedFamilies.has(entry.familyKey)) continue;

      selected.push(entry.product);
      selectedIds.add(id);
      if (entry.familyKey) usedFamilies.add(entry.familyKey);
    }
  }

  return selected;
}
