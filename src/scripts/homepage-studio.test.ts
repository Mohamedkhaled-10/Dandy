import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HERO_SLIDE,
  DEFAULT_HERO_TEMPLATE,
  DEFAULT_HERO_BOTANICAL,
  DEFAULT_HERO_BENTO,
  DEFAULT_PROMO_BANNER,
  DEFAULT_SECTION_ORDER,
  HERO_CTA_COLORS,
  HERO_CTA_VARIANTS,
  HERO_MOBILE_TEMPLATE_IDS,
  HERO_MOBILE_TEMPLATES,
  HERO_TEMPLATE_IDS,
  HERO_TEMPLATES,
  isValidHeroCtaHref,
  mapStudioIconToLucide,
  mergeStudioPreviewState,
  resolveBentoConfig,
  resolveBlogSectionMeta,
  resolveBotanicalConfig,
  resolveCategoriesForShowcase,
  resolveCategoriesSectionMeta,
  resolveDynamicProductSection,
  resolveEffectiveMobileTemplate,
  resolveEffectiveSlideTemplate,
  resolveHeroCarousel,
  resolveHeroCtaColor,
  resolveHeroCtaVariant,
  resolveHeroMeta,
  resolveHeroMobileTemplate,
  resolveHeroPresentation,
  resolveHeroSlides,
  resolveHeroTemplate,
  resolveMobilePresentation,
  resolveOptionalHeroMobileTemplate,
  resolveOptionalHeroTemplate,
  resolveOrderedHomepageEntries,
  resolvePromoBanner,
  resolveReviewsSectionMeta,
  resolveSectionVisibility,
  resolveTrustItems,
  resolveTrustSectionMeta,
  resolveVideoMedia,
  sanitizeHeroHighlights,
  sanitizeHeroInfoItems,
  selectProductsForStudioSection,
  type HomepageStudioState,
} from './homepage-studio';
import type { Product } from '../utils/products';

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'سيروم النضارة',
    resolvedSlug: 'glow-serum',
    price: 300,
    originalPrice: 400,
    onSale: true,
    category: 'Skin care',
    bestSeller: true,
    reviewCount: 15,
    avgRating: 4.9,
    inStock: true,
  },
  {
    id: 'p2',
    name: 'شامبو خالي من السلفات',
    resolvedSlug: 'sulfate-free-shampoo',
    price: 260,
    category: 'Hair care',
    bestSeller: true,
    reviewCount: 8,
    avgRating: 4.7,
    inStock: true,
  },
  {
    id: 'p3',
    name: 'زبدة الجسم الطبيعية',
    resolvedSlug: 'body-butter',
    price: 220,
    category: 'Body care',
    inStock: true,
  },
  {
    id: 'p4',
    name: 'منتج مخفي',
    resolvedSlug: 'hidden-product',
    price: 150,
    category: 'Skin care',
    isHidden: true,
    inStock: true,
  },
];

test('resolveHeroSlides falls back to grounded Arabic defaults when RTDB text is empty', () => {
  const slides = resolveHeroSlides([
    {
      desktopImage: 'https://res.cloudinary.com/demo/image/upload/desktop.jpg',
      mobileImage: 'https://res.cloudinary.com/demo/image/upload/mobile.jpg',
      title: '',
      subtitle: '',
      buttonText: '',
      link: '',
      duration: 4,
    },
  ]);

  assert.equal(slides.length, 1);
  assert.equal(slides[0].desktopImage, 'https://res.cloudinary.com/demo/image/upload/desktop.jpg');
  assert.equal(slides[0].mobileImage, 'https://res.cloudinary.com/demo/image/upload/mobile.jpg');
  assert.equal(slides[0].title, DEFAULT_HERO_SLIDE.title);
  assert.equal(slides[0].buttonText, DEFAULT_HERO_SLIDE.buttonText);
  assert.equal(slides[0].hasCustomCopy, false);
  assert.equal(slides[0].durationSeconds, 4);
});

test('resolveHeroSlides applies Admin Studio custom copy and rejects Unsplash URLs', () => {
  const slides = resolveHeroSlides([
    {
      desktopImage: 'https://images.unsplash.com/photo-123',
      title: 'مجموعة الشتاء الجديدة',
      subtitle: 'ترطيب عميق بمكونات نباتية',
      buttonText: 'اكتشفي المجموعة',
      link: 'offers',
    },
  ]);

  assert.equal(slides[0].desktopImage, DEFAULT_HERO_SLIDE.desktopImage);
  assert.equal(slides[0].title, 'مجموعة الشتاء الجديدة');
  assert.equal(slides[0].subtitle, 'ترطيب عميق بمكونات نباتية');
  assert.equal(slides[0].buttonText, 'اكتشفي المجموعة');
  assert.equal(slides[0].link, '/offers');
  assert.equal(slides[0].hasCustomCopy, true);
});

test('mapStudioIconToLucide maps FontAwesome classes cleanly without FA runtime dependency', () => {
  assert.equal(mapStudioIconToLucide('fas fa-seedling'), 'leaf');
  assert.equal(mapStudioIconToLucide('fas fa-truck-moving'), 'truck');
  assert.equal(mapStudioIconToLucide('fas fa-award'), 'shield-check');
  assert.equal(mapStudioIconToLucide('fa-hand-holding-heart'), 'heart');
  assert.equal(mapStudioIconToLucide(''), 'sparkles');
});

test('resolveOrderedHomepageEntries honors Studio sectionOrder, visibility, customSections, and Pink Friday position', () => {
  const state: HomepageStudioState = {
    hero: [],
    sections: [
      { id: 'sec-special-offers', type: 'offers', visible: true, title: 'عروض خاصة' },
      { id: 'sec-new-arrivals', type: 'manual', visible: false, title: 'أحدث المنتجات' },
    ],
    trust: {},
    reviews: [],
    categories: {},
    customSections: [
      { id: 'sec-custom-faq-1', type: 'faq', title: 'الأسئلة الشائعة', items: [{ q: 'سؤال', a: 'جواب' }] },
      { id: 'sec-custom-unlisted', type: 'story', title: 'قصة مضافة', content: 'نص' },
    ],
    sectionOrder: ['hero', 'offers', 'sec-custom-faq-1', 'categories', 'newArrivals', 'blog', 'reviews'],
    sectionsVisibility: {
      blog: false,
      'sec-custom-faq-1': true,
    },
  };

  const ordered = resolveOrderedHomepageEntries(state, true);
  assert.deepEqual(
    ordered.map((e) => e.id),
    ['hero', 'offers', 'pink-friday', 'sec-custom-faq-1', 'categories', 'newArrivals', 'blog', 'reviews', 'trust', 'promo', 'sec-custom-unlisted']
  );

  const newArrivalsEntry = ordered.find((e) => e.id === 'newArrivals');
  const blogEntry = ordered.find((e) => e.id === 'blog');
  const offersEntry = ordered.find((e) => e.id === 'offers');
  assert.equal(newArrivalsEntry?.visible, false);
  assert.equal(blogEntry?.visible, false);
  assert.equal(offersEntry?.visible, true);
});

test('resolveSectionVisibility prefers sectionsVisibility over dynamicSections[].visible', () => {
  const state: HomepageStudioState = {
    hero: [],
    sections: [{ id: 'sec-special-offers', type: 'offers', visible: true }],
    trust: {},
    reviews: [],
    categories: {},
    sectionsVisibility: { offers: false },
  };
  assert.equal(resolveSectionVisibility('offers', state), false);
});

test('resolveDynamicProductSection resolves offers vs newArrivals independently even when manual', () => {
  const state: HomepageStudioState = {
    hero: [],
    sections: [
      { id: 'sec-special-offers', type: 'offers', title: 'Special Offers', subtitle: 'Hot', visible: true, manualProducts: { p1: true } },
      { id: 'sec-new-arrivals', type: 'manual', title: 'Skin Care', subtitle: 'Fresh', visible: true, manualProducts: { p2: true, p3: true } },
    ],
    trust: {},
    reviews: [],
    categories: {},
  };

  const offers = resolveDynamicProductSection(state, 'offers');
  const newArrivals = resolveDynamicProductSection(state, 'newArrivals');

  assert.equal(offers.title, 'Special Offers');
  assert.equal(offers.type, 'offers');
  assert.equal(newArrivals.title, 'Skin Care');
  assert.equal(newArrivals.type, 'manual');
  assert.deepEqual(Object.keys(newArrivals.manualProducts), ['p2', 'p3']);
});

test('selectProductsForStudioSection supports offers, bestsellers, and manual filtering while excluding hidden items', () => {
  const offers = selectProductsForStudioSection(MOCK_PRODUCTS, { source: 'offers', limit: 4 });
  assert.deepEqual(offers.map((p) => p.id), ['p1']);

  const manual = selectProductsForStudioSection(MOCK_PRODUCTS, {
    source: 'manual',
    manualProducts: { p2: true, p3: true, p4: true },
    limit: 4,
  });
  assert.deepEqual(manual.map((p) => p.id), ['p2', 'p3']);

  const bestsellers = selectProductsForStudioSection(MOCK_PRODUCTS, { source: 'bestsellers', limit: 2 });
  assert.equal(bestsellers[0].id, 'p1');
  assert.equal(bestsellers.length, 2);
});

test('resolveCategoriesForShowcase maps canonical routes and preserves custom images/taglines', () => {
  const cats = resolveCategoriesForShowcase({
    '-Ox1': {
      name: 'Body Care',
      tagline: 'ترطيب عميق',
      count: '8',
      layoutVariant: 'wide',
      desktopImage: 'https://res.cloudinary.com/demo/body-d.jpg',
      mobileImage: 'https://res.cloudinary.com/demo/body-m.jpg',
    },
    '-OxCustom': {
      name: 'Sun Care',
      tagline: 'حماية يومية',
      count: '2',
      layoutVariant: 'small',
      image: 'https://res.cloudinary.com/demo/sun.jpg',
    },
  });

  assert.equal(cats.length, 2);
  assert.equal(cats[0].href, '/category/body-care');
  assert.equal(cats[0].name, 'العناية بالجسم');
  assert.equal(cats[0].tagline, 'ترطيب عميق');
  assert.equal(cats[0].layoutVariant, 'wide');
  assert.equal(cats[1].href, '/all-products?category=Sun%20Care');
});

test('resolvePromoBanner uses Botanical Editorial fallback when promoBanner is empty', () => {
  const defaultPromo = resolvePromoBanner(undefined);
  assert.equal(defaultPromo.image, DEFAULT_PROMO_BANNER.image);
  assert.equal(defaultPromo.isCustomized, false);

  const customPromo = resolvePromoBanner({
    eyebrow: 'إصدار محدود',
    title: 'باقة الإشراقة',
    desc: 'عناية يومية متكاملة',
    ctaText: 'اكتشفي الآن',
    ctaLink: '/offers',
    image: 'https://res.cloudinary.com/demo/promo.jpg',
  });
  assert.equal(customPromo.title, 'باقة الإشراقة');
  assert.equal(customPromo.ctaLink, '/offers');
  assert.equal(customPromo.isCustomized, true);
});

test('resolveVideoMedia parses YouTube, Vimeo, direct MP4, and rejects javascript URIs', () => {
  const yt = resolveVideoMedia('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  if (yt.kind === 'youtube') {
    assert.ok(yt.embedUrl.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));
  }

  const mp4 = resolveVideoMedia('https://l.top4top.io/m_3907ef80b1.mp4', 'https://i.postimg.cc/test.jpg');
  assert.equal(mp4.kind, 'video');
  if (mp4.kind === 'video') {
    assert.equal(mp4.src, 'https://l.top4top.io/m_3907ef80b1.mp4');
  }

  const unsafe = resolveVideoMedia('javascript:alert(1)');
  assert.equal(unsafe.kind, 'invalid');
});

test('resolveTrustItems handles both standard trust config and custom trust items', () => {
  const std = resolveTrustItems({
    item1: { icon: 'fas fa-seedling', title: '100% Organic', desc: 'Safe ingredients' },
    item2: { icon: 'fas fa-truck', title: 'Fast Delivery', desc: 'All Egypt' },
  });
  assert.equal(std.length, 2);
  assert.equal(std[0].iconName, 'leaf');
  assert.equal(std[1].iconName, 'truck');

  const custom = resolveTrustItems(undefined, [
    { icon: 'fa-gift', title: 'هدايا مجانية', desc: 'مع كل طلب' },
  ]);
  assert.equal(custom.length, 1);
  assert.equal(custom[0].iconName, 'gift');
});

test('mergeStudioPreviewState merges incoming postMessage payloads non-destructively', () => {
  const base: HomepageStudioState = {
    hero: [{ title: 'قديم' }],
    sections: [{ id: 'sec-special-offers', type: 'offers', title: 'عروض' }],
    trust: { item1: { title: 'ميزة 1' } },
    reviews: [],
    categories: {},
    sectionOrder: [...DEFAULT_SECTION_ORDER],
  };

  const merged = mergeStudioPreviewState(base, {
    hero: [{ title: 'معدل من الاستوديو' }],
    sectionsVisibility: { reviews: false },
  });

  assert.equal(merged.hero[0].title, 'معدل من الاستوديو');
  assert.equal(merged.sections[0].title, 'عروض');
  assert.equal(merged.sectionsVisibility?.reviews, false);
});

test('resolveHeroMeta, resolveTrustSectionMeta, resolveCategoriesSectionMeta, resolveBlogSectionMeta, resolveReviewsSectionMeta resolve custom & localized metadata cleanly', () => {
  const heroMetaAr = resolveHeroMeta({ kicker: 'كود خصم', secondaryCtaLabel: 'عن المتجر', secondaryCtaHref: 'about-us' }, 'ar');
  assert.equal(heroMetaAr.kicker, 'كود خصم');
  assert.equal(heroMetaAr.secondaryCtaLabel, 'عن المتجر');
  assert.equal(heroMetaAr.secondaryCtaHref, '/about-us');

  const heroMetaEn = resolveHeroMeta({ secondaryCtaHref: '/about-us' }, 'en');
  assert.equal(heroMetaEn.secondaryCtaHref, '/en/about-us');
  assert.ok(heroMetaEn.kicker.includes('Dandy Cosmetics'));

  const trustMeta = resolveTrustSectionMeta({ kicker: 'مزايا', title: 'لماذا داندي؟' });
  assert.equal(trustMeta.subtitle, 'مزايا');
  assert.equal(trustMeta.title, 'لماذا داندي؟');

  const catsMeta = resolveCategoriesSectionMeta({ kicker: 'استكشفي', title: 'أقسامنا', ctaLabel: 'عرض الكل', ctaHref: '/offers' }, 'en');
  assert.equal(catsMeta.ctaHref, '/en/special-offers');
  assert.equal(catsMeta.title, 'أقسامنا');

  const blogMeta = resolveBlogSectionMeta({ kicker: 'مجلة', title: 'العناية', viewAllLabel: 'المزيد', limit: 6 }, 'ar');
  assert.equal(blogMeta.limit, 6);
  assert.equal(resolveBlogSectionMeta({ limit: 99 }, 'ar').limit, 3);

  const reviewsMeta = resolveReviewsSectionMeta({ kicker: 'تجارب', title: 'آراء حقيقية' }, 'ar');
  assert.equal(reviewsMeta.kicker, 'تجارب');
  assert.equal(reviewsMeta.title, 'آراء حقيقية');
});

test('resolveTrustItems supports optional item4 without duplicating defaults', () => {
  const items = resolveTrustItems({
    item1: { icon: 'fa-leaf', title: 'نباتي 100%', desc: 'وصف 1' },
    item2: { icon: 'fa-truck', title: 'شحن سريع', desc: 'وصف 2' },
    item3: { icon: 'fa-shield-alt', title: 'أمان', desc: 'وصف 3' },
    item4: { icon: 'fa-gift', title: 'هدايا', desc: 'عينة مجانية' },
  });
  assert.equal(items.length, 4);
  assert.equal(items[3].iconName, 'gift');
  assert.equal(items[3].title, 'هدايا');
});

test('selectProductsForStudioSection supports newArrivals timestamp sorting and resolveDynamicProductSection supports viewAll overrides', () => {
  const datedProducts: Product[] = [
    { ...MOCK_PRODUCTS[0], createdAt: '2026-01-01T00:00:00Z' } as Product,
    { ...MOCK_PRODUCTS[1], createdAt: '2026-03-01T00:00:00Z' } as Product,
    { ...MOCK_PRODUCTS[2], createdAt: '2026-02-01T00:00:00Z' } as Product,
  ];
  const newest = selectProductsForStudioSection(datedProducts, { source: 'newArrivals', limit: 2 });
  assert.deepEqual(newest.map((p) => p.id), ['p2', 'p3']);

  const sec = resolveDynamicProductSection(
    {
      sections: [
        {
          id: 'sec-new-arrivals',
          type: 'newArrivals',
          visible: true,
          title: 'أحدث الوصول',
          subtitle: 'وصل حديثاً',
          limit: 6,
          viewAllLabel: 'شوفي الكل',
          viewAllHref: '/all-products?sort=newest',
        },
      ],
    },
    'newArrivals',
    'en'
  );
  assert.equal(sec.limit, 6);
  assert.equal(sec.viewAllLabel, 'شوفي الكل');
  assert.equal(sec.viewAllHref, '/en/all-products?sort=newest');
});

test('resolveCategoriesForShowcase honors visible: false, custom order, and description', () => {
  const cats = resolveCategoriesForShowcase({
    catB: { name: 'Hair Care', order: 1, visible: true, description: 'شعر صحي ولامع' },
    catHidden: { name: 'Skin Care', order: 0, visible: false, description: 'مخفي' },
    catA: { name: 'Body Care', order: 0, visible: true, description: 'ترطيب عميق للجسم' },
  });
  assert.equal(cats.length, 2);
  assert.equal(cats[0].slug, 'body-care');
  assert.equal(cats[0].description, 'ترطيب عميق للجسم');
  assert.equal(cats[1].slug, 'hair-care');
});

test('mergeStudioPreviewState preserves heroMeta, section headers, and enOverlay', () => {
  const base: HomepageStudioState = {
    hero: [],
    sections: [],
    trust: {},
    reviews: [],
    categories: {},
  };
  const merged = mergeStudioPreviewState(base, {
    heroMeta: { kicker: 'New Kicker' },
    trustSection: { title: 'Trust Title' },
    categoriesSection: { title: 'Cats Title' },
    blogSection: { limit: 5 },
    reviewsSection: { title: 'Reviews Title' },
    enOverlay: { heroMeta: { kicker: 'EN Kicker' } },
  });
  assert.equal(merged.heroMeta?.kicker, 'New Kicker');
  assert.equal(merged.trustSection?.title, 'Trust Title');
  assert.equal(merged.categoriesSection?.title, 'Cats Title');
  assert.equal(merged.blogSection?.limit, 5);
  assert.equal(merged.reviewsSection?.title, 'Reviews Title');
  assert.equal(merged.enOverlay?.heroMeta?.kicker, 'EN Kicker');
});

test('HERO_TEMPLATE_IDS has 14 unique templates, editorial-split default, and rejects invalid IDs', () => {
  assert.equal(DEFAULT_HERO_TEMPLATE, 'editorial-split');
  assert.equal(HERO_TEMPLATE_IDS.length, 14);
  assert.equal(new Set(HERO_TEMPLATE_IDS).size, 14);
  assert.equal(HERO_TEMPLATES.filter((t) => t.premium).length, 2);
  for (const id of HERO_TEMPLATE_IDS) {
    assert.equal(resolveHeroTemplate(id), id);
    assert.equal(resolveOptionalHeroTemplate(id), id);
  }
  assert.equal(resolveHeroTemplate('unknown-template'), 'editorial-split');
  assert.equal(resolveHeroTemplate('<script>alert(1)</script>'), 'editorial-split');
  assert.equal(resolveHeroTemplate(null), 'editorial-split');
  assert.equal(resolveOptionalHeroTemplate('invalid-id'), undefined);
  assert.equal(resolveOptionalHeroTemplate(''), undefined);
});

test('resolveEffectiveSlideTemplate honors valid per-slide override and rejects invalid ones', () => {
  assert.equal(resolveEffectiveSlideTemplate({ customTemplate: 'brand-frame' }, 'full-bleed'), 'brand-frame');
  assert.equal(resolveEffectiveSlideTemplate({}, 'full-bleed'), 'full-bleed');
  assert.equal(resolveEffectiveSlideTemplate(null, 'full-bleed'), 'full-bleed');
  assert.equal(resolveEffectiveSlideTemplate({ customTemplate: 'bad-override' as any }, 'full-bleed'), 'full-bleed');
  assert.equal(resolveEffectiveSlideTemplate({ customTemplate: 'editorial-collage' }, 'bad-global'), 'editorial-collage');
  assert.equal(resolveEffectiveSlideTemplate({ customTemplate: 'bad-override' as any }, 'bad-global'), 'editorial-split');
});

test('resolveHeroPresentation enforces allowlists and sanitizes responsive breakpoint overrides', () => {
  const pres = resolveHeroPresentation({
    textAlign: 'center',
    contentWidth: 'wide',
    bgPreset: 'soft-blush',
    bgGradient: 'soft-rose',
    textColor: 'ink',
    radiusPreset: 'lg',
    shadowPreset: 'framed',
    headingSize: 'xl',
    headingWeight: '800',
    objectFit: 'contain',
    imageZoom: 'subtle',
    overlayIntensity: 'strong',
    responsive: {
      mobile: {
        textAlign: 'start',
        headingSize: 'sm',
        stackOrder: 'image-first',
        paddingPreset: 'compact',
        copyPosition: 'not-valid' as any,
      },
      desktop: {
        textAlign: 'end',
        paddingPreset: 'spacious',
        headingSize: 'bad-size' as any,
      },
    },
  });

  assert.equal(pres.textAlign, 'center');
  assert.equal(pres.contentWidth, 'wide');
  assert.equal(pres.bgPreset, 'soft-blush');
  assert.equal(pres.bgGradient, 'soft-rose');
  assert.equal(pres.textColor, 'ink');
  assert.equal(pres.radiusPreset, 'lg');
  assert.equal(pres.shadowPreset, 'framed');
  assert.equal(pres.headingSize, 'xl');
  assert.equal(pres.headingWeight, '800');
  assert.equal(pres.objectFit, 'contain');
  assert.equal(pres.imageZoom, 'subtle');
  assert.equal(pres.overlayIntensity, 'strong');
  assert.equal(pres.responsive?.mobile?.textAlign, 'start');
  assert.equal(pres.responsive?.mobile?.headingSize, 'sm');
  assert.equal(pres.responsive?.mobile?.stackOrder, 'image-first');
  assert.equal(pres.responsive?.mobile?.paddingPreset, 'compact');
  assert.equal(pres.responsive?.mobile?.copyPosition, undefined);
  assert.equal(pres.responsive?.desktop?.textAlign, 'end');
  assert.equal(pres.responsive?.desktop?.paddingPreset, 'spacious');
  assert.equal(pres.responsive?.desktop?.headingSize, undefined);

  const injected = resolveHeroPresentation({
    textAlign: 'center; background:url(javascript:alert(1))' as any,
    bgPreset: 'linear-gradient(red,blue)' as any,
    headingSize: '999px' as any,
  });
  assert.equal(injected.textAlign, 'start');
  assert.equal(injected.bgPreset, 'editorial');
  assert.equal(injected.headingSize, 'md');
});

test('resolveHeroCarousel normalizes transition, boolean flags, and duration bounds', () => {
  const def = resolveHeroCarousel(undefined);
  assert.equal(def.transition, 'fade');
  assert.equal(def.autoplay, true);
  assert.equal(def.showArrows, true);
  assert.equal(def.showDots, true);
  assert.equal(def.pauseOnHover, true);
  assert.equal(def.pauseOnFocus, true);
  assert.equal(def.keyboardNav, true);

  const custom = resolveHeroCarousel({
    transition: 'slide',
    autoplay: false,
    showArrows: false,
    showDots: true,
    pauseOnHover: false,
    pauseOnFocus: true,
    keyboardNav: false,
    defaultDuration: 99,
  });
  assert.equal(custom.transition, 'slide');
  assert.equal(custom.autoplay, false);
  assert.equal(custom.showArrows, false);
  assert.equal(custom.showDots, true);
  assert.equal(custom.pauseOnHover, false);
  assert.equal(custom.keyboardNav, false);
  assert.ok(custom.defaultDuration <= 15);

  const invalid = resolveHeroCarousel({ transition: 'cube' as any, defaultDuration: 0 });
  assert.equal(invalid.transition, 'fade');
  assert.ok(invalid.defaultDuration >= 2);
});

test('resolveHeroSlides filters hidden slides by default, preserves them in preview, and sanitizes v2 fields', () => {
  const raw = [
    {
      title: 'شريحة ظاهرة',
      desktopImage: 'https://res.cloudinary.com/demo/image/upload/s1.jpg',
      eyebrow: 'إصدار خاص',
      badge: 'جديد',
      secondaryCtaLabel: 'اعرفي المزيد',
      secondaryCtaHref: 'about-us',
      customTemplate: 'product-stage',
      collageImage2: 'https://res.cloudinary.com/demo/image/upload/c2.jpg',
      collageImage3: 'javascript:alert(1)',
      focalPointX: 150,
      focalPointY: -20,
      objectFit: 'contain',
      zoom: 'medium',
      hidden: false,
    },
    {
      title: 'شريحة مخفية',
      desktopImage: 'https://res.cloudinary.com/demo/image/upload/s2.jpg',
      hidden: true,
    },
  ];

  const publicSlides = resolveHeroSlides(raw, 'ar');
  assert.equal(publicSlides.length, 1);
  assert.equal(publicSlides[0].title, 'شريحة ظاهرة');
  assert.equal(publicSlides[0].eyebrow, 'إصدار خاص');
  assert.equal(publicSlides[0].badge, 'جديد');
  assert.equal(publicSlides[0].secondaryCtaLabel, 'اعرفي المزيد');
  assert.equal(publicSlides[0].secondaryCtaHref, '/about-us');
  assert.equal(publicSlides[0].customTemplate, 'product-stage');
  assert.equal(publicSlides[0].collageImage2, 'https://res.cloudinary.com/demo/image/upload/c2.jpg');
  assert.equal(publicSlides[0].collageImage3, undefined);
  assert.equal(publicSlides[0].focalPointX, 100);
  assert.equal(publicSlides[0].focalPointY, 0);
  assert.equal(publicSlides[0].objectFit, 'contain');
  assert.equal(publicSlides[0].zoom, 'medium');

  const previewSlides = resolveHeroSlides(raw, 'ar', { includeHidden: true });
  assert.equal(previewSlides.length, 2);
  assert.equal(previewSlides[1].hidden, true);
});

test('resolveBotanicalConfig and resolveBentoConfig enforce allowlists, bounds, and defaults', () => {
  const defBot = resolveBotanicalConfig(undefined);
  assert.deepEqual(defBot, DEFAULT_HERO_BOTANICAL);

  const customBot = resolveBotanicalConfig({
    backdropShape: 'organic',
    backdropColor: 'botanical-sage',
    density: 'rich',
    showDecorations: false,
    showDewAccents: false,
    showShadow: true,
    shadowIntensity: 'deep',
    productScale: 250,
    showInfoRail: false,
  });
  assert.equal(customBot.backdropShape, 'organic');
  assert.equal(customBot.backdropColor, 'botanical-sage');
  assert.equal(customBot.density, 'rich');
  assert.equal(customBot.showDecorations, false);
  assert.equal(customBot.showDewAccents, false);
  assert.equal(customBot.shadowIntensity, 'deep');
  assert.equal(customBot.productScale, 125);
  assert.equal(customBot.showInfoRail, false);

  const badBot = resolveBotanicalConfig({
    backdropShape: 'triangle' as any,
    backdropColor: '#ff00ff' as any,
    productScale: 10,
  });
  assert.equal(badBot.backdropShape, 'circle');
  assert.equal(badBot.backdropColor, 'soft-blush');
  assert.equal(badBot.productScale, 75);

  const defBento = resolveBentoConfig(undefined);
  assert.deepEqual(defBento, DEFAULT_HERO_BENTO);

  const customBento = resolveBentoConfig({
    layout: 'product-led',
    imageShape: 'capsule',
    showShapes: true,
    shapeStyle: 'organic',
    shapeColor: 'dark-berry',
    spacing: 'spacious',
    overlap: 'subtle',
    mobileOrder: 'compact-grid',
    copyWidth: 'narrow',
    showHighlights: false,
  });
  assert.equal(customBento.layout, 'product-led');
  assert.equal(customBento.imageShape, 'capsule');
  assert.equal(customBento.shapeStyle, 'organic');
  assert.equal(customBento.shapeColor, 'dark-berry');
  assert.equal(customBento.spacing, 'spacious');
  assert.equal(customBento.overlap, 'subtle');
  assert.equal(customBento.mobileOrder, 'compact-grid');
  assert.equal(customBento.copyWidth, 'narrow');
  assert.equal(customBento.showHighlights, false);

  const badBento = resolveBentoConfig({ layout: 'hack' as any, shapeColor: 'neon' as any });
  assert.equal(badBento.layout, 'portrait-led');
  assert.equal(badBento.shapeColor, 'dusty-rose');
});

test('sanitizeHeroInfoItems & sanitizeHeroHighlights cap at 3, strip HTML brackets, and drop empty entries', () => {
  const info = sanitizeHeroInfoItems([
    { label: '<b>الحجم</b>', value: '30 مل' },
    { label: '', value: 'ignored' },
    { label: 'النوع', value: 'سيروم' },
    { label: 'مناسب لـ', value: 'جميع البشرات' },
    { label: 'رابع', value: 'مقطوع' },
  ]);
  assert.equal(info.length, 3);
  assert.equal(info[0].label.includes('الحجم'), true);
  assert.equal(info[0].label.includes('<'), false);
  assert.equal(info[0].label.includes('>'), false);

  const hl = sanitizeHeroHighlights([
    { value: '100%', label: 'نباتي', description: '<script>x</script>طبيعي' },
    { value: ' ', label: 'skip' },
    { value: '24س', label: 'ترطيب' },
    { value: '0%', label: 'بارابين' },
    { value: 'extra', label: 'capped' },
  ]);
  assert.equal(hl.length, 3);
  assert.equal(hl[0].description?.includes('<'), false);
});

test('resolveHeroSlides persists per-slide #13/#14 metadata and preserves legacy compatibility', () => {
  const legacy = resolveHeroSlides([{ title: 'Legacy Slide', desktopImage: '/assets/images/hero/hero-1.jpg' }]);
  assert.equal(legacy[0].infoItems, undefined);
  assert.equal(legacy[0].highlights, undefined);
  assert.equal(legacy[0].collageImage2Alt, undefined);

  const modern = resolveHeroSlides([
    {
      title: 'Rose Mosaic Campaign',
      desktopImage: '/assets/images/hero/hero-1.jpg',
      customTemplate: 'premium-bento-campaign',
      collageImage2: '/assets/images/hero/hero-2.jpg',
      collageImage2Alt: 'صورة ثانوية 2',
      collageImage2Fit: 'contain',
      collageImage2FocalX: 120,
      collageImage2FocalY: -5,
      collageImage2Scale: 140,
      collageImage3: '/assets/images/hero/hero-3.jpg',
      collageImage3Scale: 50,
      infoItems: [{ label: 'الحجم', value: '50 مل' }],
      highlights: [{ value: '100%', label: 'تركيبة لطيفة', description: 'خالية من العطور القاسية' }],
    },
  ]);
  assert.equal(modern[0].customTemplate, 'premium-bento-campaign');
  assert.equal(modern[0].collageImage2Alt, 'صورة ثانوية 2');
  assert.equal(modern[0].collageImage2Fit, 'contain');
  assert.equal(modern[0].collageImage2FocalX, 100);
  assert.equal(modern[0].collageImage2FocalY, 0);
  assert.equal(modern[0].collageImage2Scale, 125);
  assert.equal(modern[0].collageImage3Scale, 80);
  assert.equal(modern[0].infoItems?.length, 1);
  assert.equal(modern[0].highlights?.length, 1);
});

test('resolveHeroPresentation sets tailored defaults for #13 and #14 while leaving editorial-split untouched', () => {
  const split = resolveHeroPresentation(undefined, 'editorial-split');
  assert.equal(split.objectFit, 'contain');
  assert.equal(split.headingSize, 'md');

  const bot = resolveHeroPresentation(undefined, 'botanical-product-editorial');
  assert.equal(bot.bgPreset, 'editorial');
  assert.equal(bot.headingSize, 'xl');
  assert.equal(bot.objectFit, 'contain');
  assert.ok(bot.botanical);

  const bento = resolveHeroPresentation(undefined, 'premium-bento-campaign');
  assert.equal(bento.bgPreset, 'pure-white');
  assert.equal(bento.headingWeight, '800');
  assert.equal(bento.objectFit, 'cover');
  assert.ok(bento.bento);
});

test('Universal Hero CTA: allowlists variants/colors and rejects unsafe URL schemes', () => {
  assert.deepEqual(HERO_CTA_VARIANTS, ['filled', 'outline', 'text']);
  assert.deepEqual(HERO_CTA_COLORS, ['deep-rose', 'signature-pink', 'dark-berry', 'warm-ivory']);

  for (const v of HERO_CTA_VARIANTS) {
    assert.equal(resolveHeroCtaVariant(v, 'filled'), v);
  }
  assert.equal(resolveHeroCtaVariant('glass-glow', 'outline'), 'outline');
  assert.equal(resolveHeroCtaVariant(undefined, 'filled'), 'filled');

  for (const c of HERO_CTA_COLORS) {
    assert.equal(resolveHeroCtaColor(c, 'deep-rose'), c);
  }
  assert.equal(resolveHeroCtaColor('#00ff00', 'dark-berry'), 'dark-berry');
  assert.equal(resolveHeroCtaColor('random', 'deep-rose'), 'deep-rose');

  assert.equal(isValidHeroCtaHref(''), true);
  assert.equal(isValidHeroCtaHref(undefined), true);
  assert.equal(isValidHeroCtaHref('/all-products'), true);
  assert.equal(isValidHeroCtaHref('/en/offers?sale=1#top'), true);
  assert.equal(isValidHeroCtaHref('#section'), true);
  assert.equal(isValidHeroCtaHref('https://dandy-ebon.vercel.app/offers'), true);
  assert.equal(isValidHeroCtaHref('javascript:alert(1)'), false);
  assert.equal(isValidHeroCtaHref('JaVaScRiPt:void(0)'), false);
  assert.equal(isValidHeroCtaHref('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isValidHeroCtaHref('vbscript:msgbox(1)'), false);
  assert.equal(isValidHeroCtaHref('//evil.example/phish'), false);
  assert.equal(isValidHeroCtaHref('ftp://example.com/file'), false);
});

test('Universal Hero CTA: preserves legacy undefined visibility, supports all 4 states, and keeps hidden button text/links intact', () => {
  const legacySlides = resolveHeroSlides([
    {
      title: 'Legacy Slide',
      desktopImage: '/assets/images/hero/hero-1.jpg',
      buttonText: 'تسوقي الآن',
      link: '/all-products',
      secondaryCtaLabel: 'عن داندي',
      secondaryCtaHref: '/about-us',
    },
  ]);
  assert.equal(legacySlides[0].showPrimaryCta, undefined);
  assert.equal(legacySlides[0].showSecondaryCta, undefined);
  assert.equal(legacySlides[0].primaryCtaVisible, true);
  assert.equal(legacySlides[0].secondaryCtaVisible, true);
  assert.equal(legacySlides[0].primaryCtaVariant, 'filled');
  assert.equal(legacySlides[0].primaryCtaColor, 'deep-rose');
  assert.equal(legacySlides[0].secondaryCtaVariant, 'outline');
  assert.equal(legacySlides[0].secondaryCtaColor, 'deep-rose');

  const states = resolveHeroSlides([
    // 1. Both visible with custom variants/colors
    {
      title: 'Both',
      showPrimaryCta: true,
      showSecondaryCta: true,
      primaryCtaVariant: 'filled',
      primaryCtaColor: 'dark-berry',
      secondaryCtaVariant: 'text',
      secondaryCtaColor: 'signature-pink',
      buttonText: 'Primary',
      link: '/offers',
      secondaryCtaLabel: 'Secondary',
      secondaryCtaHref: '/about-us',
    },
    // 2. Primary only (secondary explicitly hidden, text/link preserved)
    {
      title: 'Primary Only',
      showPrimaryCta: true,
      showSecondaryCta: false,
      buttonText: 'Keep Me',
      link: '/all-products',
      secondaryCtaLabel: 'Preserved Secondary',
      secondaryCtaHref: '/contact-us',
    },
    // 3. Secondary only (primary explicitly hidden, text/link preserved)
    {
      title: 'Secondary Only',
      showPrimaryCta: false,
      showSecondaryCta: true,
      buttonText: 'Preserved Primary',
      link: 'javascript:alert(1)',
      secondaryCtaLabel: 'Learn',
      secondaryCtaHref: '/about-us',
    },
    // 4. Both hidden (both texts preserved)
    {
      title: 'None',
      showPrimaryCta: false,
      showSecondaryCta: false,
      buttonText: 'Saved P',
      link: '/offers',
      secondaryCtaLabel: 'Saved S',
      secondaryCtaHref: '/faq',
    },
  ]);

  assert.equal(states[0].primaryCtaVisible, true);
  assert.equal(states[0].secondaryCtaVisible, true);
  assert.equal(states[0].primaryCtaColor, 'dark-berry');
  assert.equal(states[0].secondaryCtaVariant, 'text');
  assert.equal(states[0].secondaryCtaColor, 'signature-pink');

  assert.equal(states[1].primaryCtaVisible, true);
  assert.equal(states[1].secondaryCtaVisible, false);
  assert.equal(states[1].secondaryCtaLabel, 'Preserved Secondary');
  assert.equal(states[1].secondaryCtaHref, '/contact-us');

  assert.equal(states[2].primaryCtaVisible, false);
  assert.equal(states[2].secondaryCtaVisible, true);
  assert.equal(states[2].buttonText, 'Preserved Primary');
  // Invalid javascript: URL neutralized cleanly to safe default
  assert.equal(states[2].link, DEFAULT_HERO_SLIDE.link);

  assert.equal(states[3].primaryCtaVisible, false);
  assert.equal(states[3].secondaryCtaVisible, false);
  assert.equal(states[3].buttonText, 'Saved P');
  assert.equal(states[3].secondaryCtaLabel, 'Saved S');
});

test('Mobile Cinematic Hero allowlist, defaults, per-slide inheritance, and desktop isolation', () => {
  assert.deepEqual(
    [...HERO_MOBILE_TEMPLATE_IDS],
    [
      'auto',
      'mobile-cinematic-cover',
      'mobile-product-spotlight',
      'mobile-editorial-image-first',
      'mobile-minimal-campaign',
    ]
  );
  assert.equal(HERO_MOBILE_TEMPLATES.length, 5);
  assert.equal(resolveHeroMobileTemplate('mobile-cinematic-cover'), 'mobile-cinematic-cover');
  assert.equal(resolveHeroMobileTemplate('__xss__'), 'auto');
  assert.equal(resolveOptionalHeroMobileTemplate('auto'), undefined);
  assert.equal(resolveOptionalHeroMobileTemplate('invalid'), undefined);
  assert.equal(resolveOptionalHeroMobileTemplate('mobile-minimal-campaign'), 'mobile-minimal-campaign');

  // Defaults respect Art Direction per template
  const coverPres = resolveMobilePresentation(undefined, 'mobile-cinematic-cover');
  assert.equal(coverPres.density, 'minimal');
  assert.equal(coverPres.objectFit, 'cover');
  assert.equal(coverPres.showCarouselArrows, false);
  assert.equal(coverPres.showCarouselDots, true);
  assert.equal(coverPres.showDescription, false);
  assert.equal(coverPres.showBadge, false);

  const spotlightPres = resolveMobilePresentation(undefined, 'mobile-product-spotlight');
  assert.equal(spotlightPres.objectFit, 'contain');
  assert.equal(spotlightPres.density, 'minimal');
  assert.equal(spotlightPres.showDecorations, true);
  assert.equal(spotlightPres.showCarouselArrows, false);

  const editorialPres = resolveMobilePresentation(undefined, 'mobile-editorial-image-first');
  assert.equal(editorialPres.showDescription, true);
  assert.equal(editorialPres.showDecorations, false);

  const minimalPres = resolveMobilePresentation(undefined, 'mobile-minimal-campaign');
  assert.equal(minimalPres.showBadge, false);
  assert.equal(minimalPres.showDescription, false);
  assert.equal(minimalPres.showDecorations, false);

  // Per-slide override leaves desktop customTemplate untouched
  const slides = resolveHeroSlides([
    {
      title: 'Desktop Headline',
      customTemplate: 'botanical-product-editorial',
      customMobileTemplate: 'mobile-product-spotlight',
      mobileTitle: 'Mobile Short',
      mobileEyebrow: 'Limited',
      mobileSubtitle: 'Pure Glow',
    },
    {
      title: 'Inherits Global Mobile',
      customTemplate: 'premium-bento-campaign',
    },
  ]);

  assert.equal(resolveEffectiveSlideTemplate(slides[0], 'editorial-split'), 'botanical-product-editorial');
  assert.equal(resolveEffectiveMobileTemplate(slides[0], 'mobile-cinematic-cover'), 'mobile-product-spotlight');
  assert.equal(resolveEffectiveMobileTemplate(slides[1], 'mobile-cinematic-cover'), 'mobile-cinematic-cover');
  assert.equal(slides[0].mobileTitle, 'Mobile Short');
  assert.equal(slides[0].mobileEyebrow, 'Limited');
  assert.equal(slides[0].mobileSubtitle, 'Pure Glow');
  assert.equal(slides[0].title, 'Desktop Headline');

  // mergeStudioPreviewState preserves and sanitizes mobileHeroTemplate & mobilePresentation
  const baseState: HomepageStudioState = {
    hero: [],
    sections: [],
    trust: {},
    reviews: [],
    categories: {},
    heroTemplate: 'botanical-product-editorial',
  };
  const merged = mergeStudioPreviewState(baseState, {
    mobileHeroTemplate: 'mobile-minimal-campaign',
    mobilePresentation: {
      density: 'balanced',
      imageHeight: 'cinematic',
      showSecondaryCta: true,
      ctaLayout: 'stack',
    },
  });
  assert.equal(merged.heroTemplate, 'botanical-product-editorial');
  assert.equal(merged.mobileHeroTemplate, 'mobile-minimal-campaign');
  assert.equal(merged.mobilePresentation?.density, 'balanced');
  assert.equal(merged.mobilePresentation?.imageHeight, 'cinematic');
  assert.equal(merged.mobilePresentation?.showSecondaryCta, true);
  assert.equal(merged.mobilePresentation?.ctaLayout, 'stack');

  const sanitizedInvalid = mergeStudioPreviewState(merged, {
    mobileHeroTemplate: 'not-a-real-template' as any,
  });
  assert.equal(sanitizedInvalid.mobileHeroTemplate, 'auto');
});





