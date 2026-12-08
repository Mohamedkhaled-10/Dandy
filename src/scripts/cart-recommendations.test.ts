import test from 'node:test';
import assert from 'node:assert/strict';
import {
  selectCartRecommendations,
  buildCartExclusionContext,
  type RecommendationCatalogProduct,
} from './cart-recommendations';
import { addDirectProductToCartArray, resolveProductCardViewModel } from './product-card';

const REAL_SAMPLE_CATALOG: RecommendationCatalogProduct[] = [
  {
    id: '-OvPpP6udx6LlLOL9O34',
    name: 'غسول للبشرة الدهنية والمختلطة 150 مل',
    resolvedSlug: 'facial-cleanser-150ml',
    category: 'Skin care',
    price: 175,
    bestSeller: false,
  },
  {
    id: '-OvPo-cuVeLHWSU8KQ22',
    name: 'سيروم 3x1 للبشرة 30 مل',
    resolvedSlug: 'facial-serum-3x1-30ml',
    category: 'Skin care',
    price: 275,
    bestSeller: false,
  },
  {
    id: '-OvPpguWTAtcaWirD9Um',
    name: 'مرطب شفاه Lip Balm',
    resolvedSlug: 'lip-balm',
    category: 'Body care',
    price: 120,
    bestSeller: true,
    hasVariants: true,
    variants: [{ id: 'v1', name: 'توت' }, { id: 'v2', name: 'كراميل' }],
  },
  {
    id: '-OWF9Deint3XcB6iNdCE',
    name: 'تنت للخدود والشفاه',
    resolvedSlug: 'tint',
    category: 'Body care',
    price: 85,
    bestSeller: true,
  },
  {
    id: '-OW9WB1GTP1GaDoqcd2R',
    name: 'ماسكارا علاجية للرموش',
    resolvedSlug: 'treatment-mascara',
    category: 'Body care',
    price: 180,
    bestSeller: true,
  },
  {
    id: '-Ox6w5wfqsuhTgYlMDBs',
    name: 'مجموعة العناية بالبشرة (غسول + سيروم)',
    resolvedSlug: 'skin-care-collection',
    category: 'Skin care',
    price: 400,
    onSale: true,
  },
  {
    id: '-O_4D5IO_nPZf1fKcVlJ',
    name: 'شامبو خالي من السلفات 500 مل',
    resolvedSlug: 'free-sulfate-shampoo-500ml',
    category: 'Hair care',
    price: 300,
    bestSeller: true,
  },
  {
    id: '-Ox6hMmd9Ku_sU4d8le-',
    name: 'حمام كريم للترميم العميق 250 مل',
    resolvedSlug: 'hair-mask-repair-250ml',
    category: 'Hair care',
    price: 250,
  },
  {
    id: '-Ox6sNW3Ki0Am9E6R9n_',
    name: 'مجموعة ترميم الشعر',
    resolvedSlug: 'hair-repair-collection',
    category: 'Hair care',
    price: 500,
    onSale: true,
    avgRating: 4.5,
    reviewCount: 2,
  },
  {
    id: '-Ow3pLIN18dRNJ4SdJsq',
    name: 'ميكس زيوت الإنبات',
    resolvedSlug: 'hair-booster-oils-mix',
    category: 'Hair care',
    price: 200,
    bestSeller: true,
  },
  {
    id: '-OWF6uqnhnu3TCvoqLSD',
    name: 'معطر الجسم والشعر',
    resolvedSlug: 'body-and-hair-mist',
    category: 'Perfume',
    price: 130,
    hasVariants: true,
    variants: [{ id: 'm1', name: 'فانيليا' }],
  },
  {
    id: '-OvPqarOBOnNgQ_-kpTl',
    name: 'زبدة الجسم 150 جم',
    resolvedSlug: 'body-butter-150gm',
    category: 'Perfume',
    price: 250,
    bestSeller: true,
    hasVariants: true,
    variants: [{ id: 'b1', name: 'باودر' }],
  },
  {
    id: '-OvPq4qdTQ-LqYbxr6Yv',
    name: 'بادي سبلاش 250 مل',
    resolvedSlug: 'body-splash-250ml',
    category: 'Perfume',
    price: 350,
    hasVariants: true,
    variants: [{ id: 's1', name: 'فلورال' }],
  },
  {
    id: '-OvPrFcWZtH_7tuSs7HJ',
    name: 'بادي سبلاش 100 مل',
    resolvedSlug: 'body-splash-100ml',
    category: 'Perfume',
    price: 180,
    hasVariants: true,
    variants: [{ id: 's1', name: 'فلورال' }],
  },
  {
    id: '-OvPqzneo_vqpucc-ef8',
    name: 'بادي سبلاش 25 مل',
    resolvedSlug: 'body-splash-25ml',
    category: 'Perfume',
    price: 55,
    bestSeller: true,
    hasVariants: true,
    variants: [{ id: 's1', name: 'فلورال' }],
  },
  {
    id: '-OWFAaqOFptMA4YEPL7p',
    name: 'كريم اليدين 60 جم',
    resolvedSlug: 'hand-cream-60gm',
    category: 'Body care',
    price: 90,
  },
  {
    id: '-OWF2juQihSL1HV8PwTT',
    name: 'سيروم الأظافر',
    resolvedSlug: 'nail-serum',
    category: 'Body care',
    price: 165,
  },
];

test('Cart Recommendations: returns empty list when cart is empty', () => {
  assert.deepEqual(selectCartRecommendations([], REAL_SAMPLE_CATALOG), []);
});

test('Cart Recommendations: excludes items already in cart (including ::variant suffixes) and caps to limit', () => {
  const cart = [{ id: '-OvPpP6udx6LlLOL9O34', name: 'Cleanser', price: 175, quantity: 1 }];
  const recs = selectCartRecommendations(cart, REAL_SAMPLE_CATALOG, { limit: 4 });

  assert.equal(recs.length, 4);
  const recIds = recs.map((r) => r.id);
  assert.equal(new Set(recIds).size, 4, 'Must not return duplicate products');
  assert.equal(recIds.includes('-OvPpP6udx6LlLOL9O34'), false, 'Must exclude product in cart');
  // Must exclude redundant bundle (-Ox6w5wfqsuhTgYlMDBs) that contains Cleanser
  assert.equal(recIds.includes('-Ox6w5wfqsuhTgYlMDBs'), false, 'Must exclude bundle containing cart item');
  // Top complement for Cleanser is Serum 3x1
  assert.equal(recIds[0], '-OvPo-cuVeLHWSU8KQ22');
});

test('Cart Recommendations: excludes collection sub-items for Pink Friday & standalone catalog collections', () => {
  // 1. Pink Friday dynamic bundle with selectedItems
  const pfCart = [
    {
      id: 'pf_col_hair',
      collectionId: 'pf_col_hair',
      type: 'collection',
      isCollection: true,
      name: 'Pink Friday Hair Bundle',
      price: 450,
      quantity: 1,
      selectedItems: [
        { productId: '-O_4D5IO_nPZf1fKcVlJ', name: 'Shampoo' },
        { productId: '-Ox6hMmd9Ku_sU4d8le-', name: 'Mask' },
      ],
    },
  ];
  const pfRecs = selectCartRecommendations(pfCart, REAL_SAMPLE_CATALOG);
  const pfIds = pfRecs.map((r) => r.id);
  assert.equal(pfIds.includes('-O_4D5IO_nPZf1fKcVlJ'), false);
  assert.equal(pfIds.includes('-Ox6hMmd9Ku_sU4d8le-'), false);
  assert.equal(pfIds.includes('-Ox6sNW3Ki0Am9E6R9n_'), false, 'Redundant catalog duo excluded');
  assert.ok(pfIds.includes('-Ow3pLIN18dRNJ4SdJsq'), 'Complementary Hair Booster recommended');

  // 2. Standalone catalog collection SKU
  const duoCart = [{ id: '-Ox6sNW3Ki0Am9E6R9n_', name: 'Hair Repair Collection', price: 500, quantity: 1 }];
  const duoContext = buildCartExclusionContext(
    duoCart,
    new Map(REAL_SAMPLE_CATALOG.map((p) => [p.id, p]))
  );
  assert.equal(duoContext.excludedProductIds.has('-O_4D5IO_nPZf1fKcVlJ'), true);
  assert.equal(duoContext.excludedProductIds.has('-Ox6hMmd9Ku_sU4d8le-'), true);
});

test('Cart Recommendations: excludes hidden, soldOut, inStock:false, stockQuantity<=0, and invalid prices', () => {
  const dirtyCatalog: RecommendationCatalogProduct[] = [
    ...REAL_SAMPLE_CATALOG.map((p) => ({ ...p })),
    {
      id: 'hidden-serum',
      name: 'Hidden Product',
      resolvedSlug: 'hidden',
      category: 'Skin care',
      price: 200,
      isHidden: true,
    },
    {
      id: 'soldout-flag',
      name: 'Sold Out Flag',
      resolvedSlug: 'soldout-1',
      category: 'Skin care',
      price: 200,
      isSoldOut: true,
    },
    {
      id: 'out-of-stock',
      name: 'Out of Stock Flag',
      resolvedSlug: 'soldout-2',
      category: 'Skin care',
      price: 200,
      inStock: false,
    },
    {
      id: 'zero-stock',
      name: 'Zero Qty',
      resolvedSlug: 'soldout-3',
      category: 'Skin care',
      price: 200,
      stockQuantity: 0,
    },
    {
      id: 'zero-price',
      name: 'Free Broken Item',
      resolvedSlug: 'zero-price',
      category: 'Skin care',
      price: 0,
    },
  ];
  // Force Serum in catalog to be sold out
  const serum = dirtyCatalog.find((p) => p.id === '-OvPo-cuVeLHWSU8KQ22');
  if (serum) serum.isSoldOut = true;

  const cart = [{ id: '-OvPpP6udx6LlLOL9O34', name: 'Cleanser', price: 175, quantity: 1 }];
  const recs = selectCartRecommendations(cart, dirtyCatalog);
  const recIds = recs.map((r) => r.id);

  assert.equal(recIds.includes('-OvPo-cuVeLHWSU8KQ22'), false);
  assert.equal(recIds.includes('hidden-serum'), false);
  assert.equal(recIds.includes('soldout-flag'), false);
  assert.equal(recIds.includes('out-of-stock'), false);
  assert.equal(recIds.includes('zero-stock'), false);
  assert.equal(recIds.includes('zero-price'), false);
});

test('Cart Recommendations: avoids recommending multiple sizes of Body Splash together or when one is in bag', () => {
  const recsWithNoSplash = selectCartRecommendations(
    [{ id: '-OWF6uqnhnu3TCvoqLSD', name: 'Mist', price: 130, quantity: 1 }],
    REAL_SAMPLE_CATALOG
  );
  const splashCount = recsWithNoSplash.filter((p) =>
    ['-OvPq4qdTQ-LqYbxr6Yv', '-OvPrFcWZtH_7tuSs7HJ', '-OvPqzneo_vqpucc-ef8'].includes(p.id)
  ).length;
  assert.ok(splashCount <= 1, 'At most 1 Body Splash size should appear in recommendations');

  const recsWithSplashInCart = selectCartRecommendations(
    [{ id: '-OvPq4qdTQ-LqYbxr6Yv::s1', productId: '-OvPq4qdTQ-LqYbxr6Yv', name: 'Splash 250ml', price: 350, quantity: 1 }],
    REAL_SAMPLE_CATALOG
  );
  const otherSplashInRecs = recsWithSplashInCart.filter((p) =>
    ['-OvPrFcWZtH_7tuSs7HJ', '-OvPqzneo_vqpucc-ef8'].includes(p.id)
  );
  assert.equal(otherSplashInRecs.length, 0, 'Should not recommend smaller sizes of Body Splash when 250ml is already in cart');
});

test('Cart Recommendations: does not pad with unrelated products if no meaningful matches exist', () => {
  const unrelatedPool: RecommendationCatalogProduct[] = [
    { id: 'cart-skin-1', name: 'Skin Item', resolvedSlug: 'skin-1', category: 'Skin care', price: 150 },
    { id: 'unrelated-1', name: 'Hardware Tool', resolvedSlug: 'tool-1', category: 'hardware', price: 500 },
    { id: 'unrelated-2', name: 'Gift Wrapping', resolvedSlug: 'wrap-1', category: 'misc-gift', price: 25 },
  ];

  const recs = selectCartRecommendations(
    [{ id: 'cart-skin-1', name: 'Skin Item', price: 150, quantity: 1 }],
    unrelatedPool
  );
  assert.deepEqual(recs, []);
});

test('Cart Recommendations: live add updates cart and removes newly added product from recommendations', () => {
  const initialCart = [{ id: '-OvPpP6udx6LlLOL9O34', name: 'Cleanser', price: 175, quantity: 1 }];
  const firstRecs = selectCartRecommendations(initialCart, REAL_SAMPLE_CATALOG);
  // Find first direct-add item in firstRecs (no variant selection required)
  const directRec = firstRecs.find((p) => !p.hasVariants);
  assert.ok(directRec, 'Expected at least one direct-add recommendation');

  const vm = resolveProductCardViewModel(directRec, null, 'ar');
  assert.ok(vm.cartPayload, 'Direct-add item must produce valid cartPayload');
  const updatedCart = addDirectProductToCartArray(initialCart, vm.cartPayload);
  assert.equal(updatedCart.length, 2);

  const nextRecs = selectCartRecommendations(updatedCart, REAL_SAMPLE_CATALOG);
  assert.equal(
    nextRecs.some((r) => r.id === directRec.id),
    false,
    'Added product must be excluded immediately from subsequent recommendations'
  );

  // Also verify variant-requiring recommendation links to PDP rather than direct cart payload
  const variantProd = firstRecs.find((p) => p.hasVariants);
  if (variantProd) {
    const varVm = resolveProductCardViewModel(variantProd, null, 'ar');
    assert.equal(varVm.requiresVariantSelection, true);
    assert.equal(varVm.cartPayload, null);
  }
});
