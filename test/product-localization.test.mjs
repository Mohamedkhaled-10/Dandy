import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SAFE_EN_PRODUCT_NAME_FALLBACK,
  SAFE_EN_VARIANT_LABEL_FALLBACK,
  SAFE_EN_DESCRIPTION_UNAVAILABLE,
  containsArabicScript,
  isDiagnosticMarker,
  isValidEnglishText,
  sanitizeLocalizedContentEn,
  extractDynamicLocalizedContent,
  resolveEffectiveEnglishContent,
  resolveEnglishProductNameSafe,
  resolveEnglishVariantLabelSafe,
  auditProductEnglishTranslation,
} from '../src/utils/product-localization.ts';
import { resolveLocalizedProduct } from '../src/i18n/content/adapters.ts';
import {
  EN_PRODUCT_CONTENT,
  resolveClientLocalizedProductName,
  resolveClientLocalizedVariantName,
} from '../src/i18n/content/en/products.ts';
import { runLocalizationCompletenessAudit } from '../src/i18n/translation-check.ts';
import {
  resolveLocalizedParsedDescription,
  extractProductHighlights,
} from '../src/scripts/product-pdp.ts';
import { resolveProductCardViewModel } from '../src/scripts/product-card.ts';
import { buildCatalogItemMeta } from '../src/scripts/catalog.ts';
import { generateProductJsonLd } from '../src/utils/products.ts';

// Exact read-only fixture representing live RTDB product -P9lq9no_wpUBzOMFL9o
const AFFECTED_PRODUCT_RAW = Object.freeze({
  id: '-P9lq9no_wpUBzOMFL9o',
  name: 'غسول للبشرة الجافة | Hydrating Gentel Cleanser',
  description:
    '**غسول الوجه المرطب من داندى – Hydrating Gentle Cleanser ✨**\n\nغسول لطيف مصمم خصيصًا للبشرة الجافة والحساسة يساعد على تنظيف البشرة بعمق دون التسبب في جفافها.\n\n**مميزات الغسول:**\n- ينظف بلطف ويحافظ على رطوبة البشرة.\n- غني بالبانثينول والسيراميد.\n\n**طريقة الاستخدام:**\n- ضعي كمية مناسبة على بشرة مبللة ودلكي بلطف ثم اشطفي بالماء.',
  slug: 'hydrating-gentel-cleanser',
  resolvedSlug: 'hydrating-gentel-cleanser',
  price: 220,
  category: 'Skin care',
  image: 'https://example.com/cleanser.jpg',
  hasVariants: false,
  isHidden: false,
  isSoldOut: false,
});

// Synthetic brand-new product NOT present in static EN_PRODUCT_CONTENT
const NEW_SYNTHETIC_PRODUCT = Object.freeze({
  id: 'TEST_PRODUCT_NEW_001',
  name: 'ماسك الطين الوردي لتنقية المسام',
  description:
    'ماسك طبيعي غني بالطين الوردي والنياسيناميد لتنقية المسام وتهدئة البشرة.\n\nمميزات المنتج:\n- ينقي المسام بلطف.\n- يمنح البشرة إشراقة متوازنة.',
  slug: 'pink-clay-pore-mask',
  resolvedSlug: 'pink-clay-pore-mask',
  price: 185,
  originalPrice: 240,
  discount: 23,
  stockQuantity: 12,
  category: 'Skin care',
  image: 'https://example.com/pink-clay.jpg',
  hasVariants: true,
  variants: [
    { id: 'rose-petal', name: 'بتلات الورد', isAvailable: true, price: null },
    { id: 'aloe-calm', name: 'صبار مهدئ', isAvailable: true, price: 195 },
  ],
  isHidden: false,
  isSoldOut: false,
  localizedContent: {
    en: {
      productId: 'TEST_PRODUCT_NEW_001',
      name: 'Pink Clay Pore-Refining Mask',
      shortDescription: 'Gentle kaolin and niacinamide clay mask for calm, radiant skin.',
      description:
        'A creamy botanical mask formulated with pink kaolin clay and soothing niacinamide to gently clarify pores without stripping moisture.',
      seoTitle: 'Pink Clay Pore-Refining Mask | Dandy Cosmetics',
      seoDescription:
        'Clarify and soothe skin with Dandy Pink Clay Pore-Refining Mask, enriched with niacinamide.',
      highlights: [
        'Gently draws out excess oil and impurities',
        'Helps visibly refine pore appearance',
        'Leaves skin soft, calm, and luminous',
      ],
      usageInstructions: [
        'Apply an even layer to clean, dry skin.',
        'Leave on for 10 minutes, then rinse thoroughly with lukewarm water.',
      ],
      ingredientsNote: 'Pink Kaolin Clay, Niacinamide, Rose Flower Water, Panthenol.',
      structuredSections: [
        {
          id: 'overview',
          title: 'Product Overview',
          paragraphs: ['Creamy mineral clay mask tailored for sensitive and combination skin.'],
          bullets: [],
        },
        {
          id: 'features',
          title: 'Key Benefits',
          paragraphs: [],
          bullets: ['Unclogs pores gently', 'Maintains natural moisture balance'],
        },
        {
          id: 'usage',
          title: 'How to Use',
          paragraphs: [],
          bullets: ['Use 1–2 times weekly on clean skin.'],
        },
        {
          id: 'ingredients',
          title: 'Ingredients',
          paragraphs: ['Pink Kaolin Clay, Niacinamide, Panthenol, Chamomile Extract.'],
          bullets: [],
        },
        {
          id: 'results',
          title: 'Expected Results',
          paragraphs: ['Visibly clearer and smoother skin texture with consistent use.'],
          bullets: [],
        },
      ],
      variantLabels: {
        'rose-petal': 'Rose Petal',
        'aloe-calm': 'Calming Aloe',
      },
    },
  },
});

test('L.1a Affected product -P9lq9no_wpUBzOMFL9o without localizedContent.en never emits untranslated marker or leaks Arabic description', () => {
  const enView = resolveLocalizedProduct(AFFECTED_PRODUCT_RAW, 'en');
  assert.equal(enView.localization.hasTranslation, false);
  assert.equal(enView.localization.fallbackUsed, true);
  assert.equal(enView.localization.source, 'none');

  // Name must NOT contain diagnostic marker or Arabic script
  assert.equal(isDiagnosticMarker(enView.localization.content.name), false);
  assert.equal(containsArabicScript(enView.localization.content.name), false);
  assert.equal(enView.localization.content.name, SAFE_EN_PRODUCT_NAME_FALLBACK);

  // Description must NOT leak Arabic script
  const enDesc = resolveLocalizedParsedDescription(AFFECTED_PRODUCT_RAW, 'en');
  assert.equal(enDesc.hasCustomDescription, false);
  assert.equal(enDesc.sections.length, 0);
  assert.equal(enDesc.leadIntro, SAFE_EN_DESCRIPTION_UNAVAILABLE);
  assert.equal(containsArabicScript(enDesc.leadIntro), false);
  assert.equal(isDiagnosticMarker(enDesc.leadIntro), false);

  // Highlights must NOT leak Arabic bullets
  const enHighlights = extractProductHighlights(AFFECTED_PRODUCT_RAW, enDesc, 'en');
  for (const h of enHighlights) {
    assert.equal(containsArabicScript(h.label), false);
    assert.equal(containsArabicScript(h.value), false);
    assert.equal(isDiagnosticMarker(h.value), false);
  }

  // ProductCard & Catalog & JSON-LD must NOT leak Arabic or diagnostic markers
  const cardEn = resolveProductCardViewModel(AFFECTED_PRODUCT_RAW, null, 'en');
  assert.equal(isDiagnosticMarker(cardEn.name), false);
  assert.equal(containsArabicScript(cardEn.name), false);

  const metaEn = buildCatalogItemMeta(AFFECTED_PRODUCT_RAW, 0, null, 'en');
  assert.equal(isDiagnosticMarker(metaEn.name), false);
  assert.equal(containsArabicScript(metaEn.name), false);

  const jsonLdEn = generateProductJsonLd(
    AFFECTED_PRODUCT_RAW,
    'https://dandycosmetics.shop/en/product/hydrating-gentel-cleanser',
    'en'
  );
  assert.equal(containsArabicScript(jsonLdEn.name), false);
  assert.equal(isDiagnosticMarker(jsonLdEn.name), false);
  assert.equal(containsArabicScript(jsonLdEn.description), false);

  // Arabic PDP stays completely intact
  const arView = resolveLocalizedProduct(AFFECTED_PRODUCT_RAW, 'ar');
  assert.equal(arView.localization.content.name, AFFECTED_PRODUCT_RAW.name);
  const arDesc = resolveLocalizedParsedDescription(AFFECTED_PRODUCT_RAW, 'ar');
  assert.equal(arDesc.hasCustomDescription, true);
  assert.ok(containsArabicScript(arDesc.sections.map((s) => s.title).join(' ')));
});

test('L.1b Affected product -P9lq9no_wpUBzOMFL9o WITH dynamic localizedContent.en resolves cleanly without touching EN_PRODUCT_CONTENT', () => {
  assert.equal(EN_PRODUCT_CONTENT['-P9lq9no_wpUBzOMFL9o'], undefined);

  const enriched = {
    ...AFFECTED_PRODUCT_RAW,
    localizedContent: {
      en: {
        productId: '-P9lq9no_wpUBzOMFL9o',
        name: 'Hydrating Gentle Cleanser',
        description:
          'A gentle daily cleanser crafted for dry and sensitive skin, enriched with Panthenol and Ceramides to cleanse thoroughly without stripping natural moisture.',
        structuredSections: [
          {
            id: 'overview',
            title: 'Product Overview',
            paragraphs: ['Soap-free hydrating cleanser for dry and sensitive skin.'],
            bullets: [],
          },
          {
            id: 'features',
            title: 'Key Benefits',
            paragraphs: [],
            bullets: ['Gently cleanses while preserving hydration', 'Enriched with Panthenol and Ceramides'],
          },
        ],
      },
    },
  };

  const enView = resolveLocalizedProduct(enriched, 'en');
  assert.equal(enView.localization.hasTranslation, true);
  assert.equal(enView.localization.fallbackUsed, false);
  assert.equal(enView.localization.source, 'dynamic');
  assert.equal(enView.localization.isComplete, true);
  assert.equal(enView.localization.content.name, 'Hydrating Gentle Cleanser');
  assert.equal(containsArabicScript(enView.localization.content.description), false);

  const enDesc = resolveLocalizedParsedDescription(enriched, 'en');
  assert.equal(enDesc.hasCustomDescription, true);
  assert.equal(enDesc.sections.length, 2);
  assert.equal(enDesc.sections[0].title, 'Product Overview');
  assert.equal(enDesc.sections[1].bullets[0], 'Gently cleanses while preserving hydration');

  // Arabic still unchanged
  const arView = resolveLocalizedProduct(enriched, 'ar');
  assert.equal(arView.localization.content.name, AFFECTED_PRODUCT_RAW.name);
});

test('L.2 Synthetic new product TEST_PRODUCT_NEW_001 works end-to-end via dynamic localizedContent.en only', () => {
  assert.equal(EN_PRODUCT_CONTENT['TEST_PRODUCT_NEW_001'], undefined);

  const extracted = extractDynamicLocalizedContent(
    NEW_SYNTHETIC_PRODUCT.localizedContent,
    NEW_SYNTHETIC_PRODUCT.id
  );
  assert.ok(extracted?.en);
  assert.equal(extracted.en.name, 'Pink Clay Pore-Refining Mask');
  assert.equal(extracted.en.structuredSections?.length, 5);

  const enView = resolveLocalizedProduct(NEW_SYNTHETIC_PRODUCT, 'en');
  assert.equal(enView.localization.hasTranslation, true);
  assert.equal(enView.localization.source, 'dynamic');
  assert.equal(enView.localization.isComplete, true);
  assert.equal(enView.localization.content.name, 'Pink Clay Pore-Refining Mask');
  assert.equal(enView.localization.variants.length, 2);
  assert.equal(enView.localization.variants[0].localizedName, 'Rose Petal');
  assert.equal(enView.localization.variants[1].localizedName, 'Calming Aloe');
  assert.equal(enView.localization.variants[0].hasVariantTranslation, true);
  assert.equal(enView.localization.variants[1].hasVariantTranslation, true);

  // Arabic view retains Arabic name and variant labels
  const arView = resolveLocalizedProduct(NEW_SYNTHETIC_PRODUCT, 'ar');
  assert.equal(arView.localization.content.name, 'ماسك الطين الوردي لتنقية المسام');
  assert.equal(arView.localization.variants[0].localizedName, 'بتلات الورد');

  // Description, card, catalog, JSON-LD, audit
  const enDesc = resolveLocalizedParsedDescription(NEW_SYNTHETIC_PRODUCT, 'en');
  assert.equal(enDesc.hasCustomDescription, true);
  assert.equal(enDesc.sections.length, 5);

  const enCard = resolveProductCardViewModel(NEW_SYNTHETIC_PRODUCT, null, 'en');
  assert.equal(enCard.name, 'Pink Clay Pore-Refining Mask');

  const arCard = resolveProductCardViewModel(NEW_SYNTHETIC_PRODUCT, null, 'ar');
  assert.equal(arCard.name, 'ماسك الطين الوردي لتنقية المسام');

  const enMeta = buildCatalogItemMeta(NEW_SYNTHETIC_PRODUCT, 0, null, 'en');
  assert.equal(enMeta.name, 'Pink Clay Pore-Refining Mask');

  const enJsonLd = generateProductJsonLd(
    NEW_SYNTHETIC_PRODUCT,
    'https://dandycosmetics.shop/en/product/pink-clay-pore-mask',
    'en'
  );
  assert.equal(enJsonLd.name, 'Pink Clay Pore-Refining Mask');
  assert.equal(containsArabicScript(enJsonLd.description), false);

  const audit = auditProductEnglishTranslation(NEW_SYNTHETIC_PRODUCT, undefined);
  assert.equal(audit.status, 'complete');
  assert.equal(audit.source, 'dynamic');
  assert.deepEqual(audit.missingFields, []);
  assert.deepEqual(audit.missingVariantIds, []);
});

test('L.3 Legacy static EN_PRODUCT_CONTENT continues working and dynamic localizedContent.en overrides static', () => {
  const legacyId = '-OW9U9Af024A9LrbOU4f';
  const staticEntry = EN_PRODUCT_CONTENT[legacyId];
  assert.ok(staticEntry);

  const legacyProd = {
    id: legacyId,
    name: 'كريم بديل الليزر',
    description: 'وصف عربي أصلي للكريم.',
    resolvedSlug: 'laser-replacement-cream',
    price: 150,
    category: 'Hair care',
    hasVariants: false,
    isHidden: false,
  };

  // Without dynamic -> static wins
  const staticView = resolveLocalizedProduct(legacyProd, 'en');
  assert.equal(staticView.localization.hasTranslation, true);
  assert.equal(staticView.localization.source, 'static');
  assert.equal(staticView.localization.content.name, staticEntry.name);

  // With dynamic -> dynamic overrides static
  const overriddenProd = {
    ...legacyProd,
    localizedContent: {
      en: {
        productId: legacyId,
        name: 'Laser Alternative Cream – Updated Edition',
        description: 'Updated botanical post-hair-removal cream formula.',
      },
    },
  };
  const dynView = resolveLocalizedProduct(overriddenProd, 'en');
  assert.equal(dynView.localization.hasTranslation, true);
  assert.equal(dynView.localization.source, 'dynamic');
  assert.equal(dynView.localization.content.name, 'Laser Alternative Cream – Updated Edition');
  // Untouched static fields remain available as fallback per-field
  assert.ok((dynView.localization.content.highlights || []).length > 0);
});

test('L.4 Partial edits and temporary removal behave safely without leaking Arabic or markers', () => {
  // Editing Arabic name leaves dynamic English intact
  const arEdited = { ...NEW_SYNTHETIC_PRODUCT, name: 'ماسك الطين الوردي المطور' };
  const enAfterArEdit = resolveLocalizedProduct(arEdited, 'en');
  assert.equal(enAfterArEdit.localization.content.name, 'Pink Clay Pore-Refining Mask');
  assert.equal(resolveLocalizedProduct(arEdited, 'ar').localization.content.name, 'ماسك الطين الوردي المطور');

  // Editing English description leaves Arabic description intact
  const enEdited = {
    ...NEW_SYNTHETIC_PRODUCT,
    localizedContent: {
      en: {
        ...NEW_SYNTHETIC_PRODUCT.localizedContent.en,
        description: 'Updated English-only product description.',
      },
    },
  };
  assert.equal(resolveLocalizedProduct(enEdited, 'ar').localization.content.description, NEW_SYNTHETIC_PRODUCT.description);
  assert.equal(resolveLocalizedProduct(enEdited, 'en').localization.content.description, 'Updated English-only product description.');

  // Removing English translation falls back safely without Arabic leakage or diagnostic markers
  const enRemoved = { ...NEW_SYNTHETIC_PRODUCT, localizedContent: undefined };
  const enRemovedView = resolveLocalizedProduct(enRemoved, 'en');
  assert.equal(enRemovedView.localization.hasTranslation, false);
  assert.equal(enRemovedView.localization.content.name, SAFE_EN_PRODUCT_NAME_FALLBACK);
  assert.equal(isDiagnosticMarker(enRemovedView.localization.content.name), false);
  assert.equal(containsArabicScript(enRemovedView.localization.content.name), false);
  assert.equal(enRemovedView.localization.variants[0].localizedName, SAFE_EN_VARIANT_LABEL_FALLBACK);
  assert.equal(containsArabicScript(enRemovedView.localization.variants[0].localizedName), false);
  assert.equal(isDiagnosticMarker(enRemovedView.localization.variants[0].localizedName), false);
});

test('L.5 Structured descriptions and sanitization filter Arabic text and diagnostic markers', () => {
  const sanitized = sanitizeLocalizedContentEn(
    {
      name: '[untranslated:en:product:x:name]',
      description: 'Valid English description paragraph.',
      highlights: ['Clean pores', '[untranslated:en:h]'],
    },
    'x'
  );
  assert.equal(sanitized?.name, '');
  assert.equal(sanitized?.description, 'Valid English description paragraph.');
  assert.deepEqual(sanitized?.highlights, ['Clean pores']);

  // Pure plain English description auto-creates Overview section
  const plainEn = resolveLocalizedParsedDescription(
    {
      id: 'PLAIN_EN',
      description: 'وصف عربي لا يجب أن يظهر',
      localizedContent: {
        en: {
          productId: 'PLAIN_EN',
          name: 'Plain Test',
          description: 'First English paragraph.\n\nSecond English paragraph.',
        },
      },
    },
    'en'
  );
  assert.equal(plainEn.hasCustomDescription, true);
  assert.equal(plainEn.sections.length, 1);
  assert.equal(plainEn.sections[0].paragraphs.length, 2);
  assert.equal(containsArabicScript(plainEn.sections[0].paragraphs.join(' ')), false);

  // Arabic-only inside dynamic English field must be rejected
  const arabicSneak = resolveEffectiveEnglishContent({
    id: 'SNEAK_AR',
    localizedContent: {
      en: {
        productId: 'SNEAK_AR',
        name: 'اسم عربي بالخطأ',
        description: 'وصف عربي بالخطأ',
      },
    },
  });
  assert.equal(arabicSneak.hasValidName, false);
  assert.equal(arabicSneak.hasValidDescription, false);
  assert.equal(isValidEnglishText('اسم عربي بالخطأ'), false);
  assert.equal(isValidEnglishText('[untranslated:en:foo]'), false);
  assert.equal(isValidEnglishText('Hydrating Gentle Cleanser'), true);
});

test('L.6 Completeness audit recognizes dynamic translations and flags missing/incomplete active products', () => {
  const legacyProd = {
    id: '-OW9U9Af024A9LrbOU4f',
    name: 'كريم بديل الليزر',
    description: 'وصف عربي',
    category: 'Hair care',
    price: 150,
    isHidden: false,
  };

  // Passing case: one dynamic + one static
  const passReport = runLocalizationCompletenessAudit({
    products: [NEW_SYNTHETIC_PRODUCT, legacyProd],
  });
  assert.equal(passReport.products.totalActiveProducts, 2);
  assert.equal(passReport.products.translatedCount, 2);
  assert.deepEqual(passReport.products.missingProductIds, []);
  assert.deepEqual(passReport.products.incompleteProducts, []);

  // Failing case: includes -P9lq9no_wpUBzOMFL9o without translation and product with missing variant label
  const missingVarProd = {
    id: 'MISSING_VAR_01',
    name: 'ميست معطر',
    description: 'وصف',
    hasVariants: true,
    variants: [{ id: 'mystery-scent', name: 'رائحة غامضة' }],
    isHidden: false,
    localizedContent: {
      en: {
        productId: 'MISSING_VAR_01',
        name: 'Body Mist',
        description: 'Fresh everyday body mist.',
      },
    },
  };

  const failReport = runLocalizationCompletenessAudit({
    products: [NEW_SYNTHETIC_PRODUCT, AFFECTED_PRODUCT_RAW, missingVarProd],
  });
  assert.equal(failReport.readyForPublication, false);
  assert.deepEqual(failReport.products.missingProductIds, ['-P9lq9no_wpUBzOMFL9o']);
  assert.equal(failReport.products.incompleteProducts.length, 1);
  assert.equal(failReport.products.incompleteProducts[0].productId, 'MISSING_VAR_01');
  assert.ok(failReport.products.incompleteProducts[0].missingFields.includes('variant:mystery-scent'));
});

test('L.7 Client helpers resolveClientLocalizedProductName / VariantName prioritize dynamic and prevent Arabic leaks', () => {
  // Dynamic overrides static
  assert.equal(
    resolveClientLocalizedProductName('-OW9U9Af024A9LrbOU4f', 'اسم عربي', 'en', 'Custom Dynamic Name'),
    'Custom Dynamic Name'
  );
  // Static overrides Arabic fallback
  assert.equal(
    resolveClientLocalizedProductName('-OW9U9Af024A9LrbOU4f', 'اسم عربي', 'en'),
    EN_PRODUCT_CONTENT['-OW9U9Af024A9LrbOU4f'].name
  );
  // Missing product with Arabic fallback returns safe English fallback
  assert.equal(
    resolveClientLocalizedProductName('UNKNOWN_ID', 'غسول للبشرة', 'en'),
    'Dandy Cosmetics Product'
  );
  // Arabic mode always preserves Arabic name
  assert.equal(
    resolveClientLocalizedProductName('UNKNOWN_ID', 'غسول للبشرة', 'ar', 'Ignored In Arabic'),
    'غسول للبشرة'
  );

  // Variant helpers
  assert.equal(
    resolveClientLocalizedVariantName('TEST_PRODUCT_NEW_001', 'rose-petal', 'بتلات الورد', 'en', {
      'rose-petal': 'Rose Petal',
    }),
    'Rose Petal'
  );
  assert.equal(
    resolveClientLocalizedVariantName('TEST_PRODUCT_NEW_001', 'unknown-scent', 'رائحة عربية', 'en'),
    'Scent Option'
  );
});

test('L.8 Localization never mutates commercial fields or IDs', () => {
  const before = JSON.parse(JSON.stringify(NEW_SYNTHETIC_PRODUCT));
  const enView = resolveLocalizedProduct(NEW_SYNTHETIC_PRODUCT, 'en');
  assert.equal(enView.product.id, before.id);
  assert.equal(enView.product.price, before.price);
  assert.equal(enView.product.originalPrice, before.originalPrice);
  assert.equal(enView.product.discount, before.discount);
  assert.equal(enView.product.stockQuantity, before.stockQuantity);
  assert.deepEqual(
    enView.product.variants.map((v) => v.id),
    before.variants.map((v) => v.id)
  );
  assert.deepEqual(NEW_SYNTHETIC_PRODUCT, before);
});
