import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  INITIAL_CHRISTMAS_THEME,
  CHRISTMAS_SNOW_PRESETS,
  CHRISTMAS_PARTICLE_CAPS,
  CHRISTMAS_SURFACE_DEPTH_LIMITS,
  sanitizeChristmasThemeConfig,
  buildPublicChristmasPayload,
} from '../src/utils/christmas-theme-server.ts';

test('1. Legacy config without snow v2 maps cleanly with safe defaults', () => {
  const legacy = {
    enabled: true,
    unpublished: false,
    effects: {
      snowfall: {
        enabled: true,
        densityDesktop: 40,
        densityTablet: 22,
        densityMobile: 14,
        speed: 6,
        opacity: 0.78,
        style: 'dots',
      },
    },
  };
  const clean = sanitizeChristmasThemeConfig(legacy);
  assert.ok(clean.snow);
  assert.equal(clean.snow.enabled, true);
  assert.equal(clean.snow.fall.style, 'soft');
  assert.equal(clean.snow.fall.opacity, 0.78);
  assert.equal(clean.snow.devices.desktop.maxFlakes, 40);
  assert.equal(clean.snow.devices.tablet.maxFlakes, 22);
  assert.equal(clean.snow.devices.mobile.maxFlakes, 14);
});

test('2. Strict server-side sanitization clamps all snow v2 ranges and rejects invalid values', () => {
  const dirty = {
    enabled: true,
    snow: {
      enabled: true,
      preset: 'BLIZZARD_HACK',
      fall: {
        amount: 99,
        size: 0.01,
        speed: 50,
        windStrength: 5,
        windDirection: 'diagonal',
        opacity: 0,
        style: 'neon',
        depthVariation: 'yes',
      },
      accumulation: {
        enabled: true,
        depth: 500,
        speed: 10,
        meltSeconds: 9999,
        ground: false,
        persist: true,
        autoClearSeconds: 9999,
      },
      interactions: {
        enabled: true,
        cursorStir: true,
        brushOff: false,
        touchBrush: true,
        clickGust: true,
        clickBurst: false,
        burstIntensity: 99,
        interactionRadius: 999,
      },
      surfaces: {
        header: { enabled: true, depth: 99 },
        hero: { enabled: true, depth: 99 },
        productCards: { enabled: true, depth: 99 },
        sectionHeadings: { enabled: true, depth: 99 },
        promoBanner: { enabled: true, depth: 99 },
        footer: { enabled: true, depth: 99 },
      },
      devices: {
        desktop: { enabled: true, maxFlakes: 500, accumulation: true, depth: 99, interactive: true },
        tablet: { enabled: true, maxFlakes: 500, accumulation: true, depth: 99, interactive: true },
        mobile: { enabled: true, maxFlakes: 500, accumulation: true, depth: 99, interactive: true },
      },
      performance: {
        adaptive: true,
        respectReducedMotion: true,
        pauseWhenHidden: true,
        maxFps: 240,
      },
    },
  };
  const clean = sanitizeChristmasThemeConfig(dirty);
  const sn = clean.snow;
  assert.ok(sn);
  assert.equal(sn.preset, 'winter-store');
  assert.equal(sn.fall.amount, 1.8);
  assert.equal(sn.fall.size, 0.6);
  assert.equal(sn.fall.speed, 1.8);
  assert.equal(sn.fall.windStrength, 0.9);
  assert.equal(sn.fall.windDirection, 'auto');
  assert.equal(sn.fall.opacity, 0.15);
  assert.equal(sn.fall.style, 'mixed');
  assert.equal(sn.accumulation.depth, 18);
  assert.equal(sn.accumulation.speed, 2);
  assert.equal(sn.accumulation.meltSeconds, 300);
  assert.equal(sn.accumulation.autoClearSeconds, 600);
  assert.equal(sn.accumulation.ground, false);
  assert.equal(sn.accumulation.persist, true);
  assert.equal(sn.interactions.brushOff, false);
  assert.equal(sn.interactions.clickBurst, false);
  assert.equal(sn.interactions.burstIntensity, 2);
  assert.equal(sn.interactions.interactionRadius, 180);
  assert.equal(sn.surfaces.header.depth, CHRISTMAS_SURFACE_DEPTH_LIMITS.header.max);
  assert.equal(sn.surfaces.hero.depth, CHRISTMAS_SURFACE_DEPTH_LIMITS.hero.max);
  assert.equal(sn.surfaces.productCards.depth, CHRISTMAS_SURFACE_DEPTH_LIMITS.productCards.max);
  assert.equal(sn.surfaces.sectionHeadings.depth, CHRISTMAS_SURFACE_DEPTH_LIMITS.sectionHeadings.max);
  assert.equal(sn.surfaces.promoBanner.depth, CHRISTMAS_SURFACE_DEPTH_LIMITS.promoBanner.max);
  assert.equal(sn.surfaces.footer.depth, CHRISTMAS_SURFACE_DEPTH_LIMITS.footer.max);
  assert.equal(sn.devices.desktop.maxFlakes, CHRISTMAS_PARTICLE_CAPS.desktop);
  assert.equal(sn.devices.tablet.maxFlakes, CHRISTMAS_PARTICLE_CAPS.tablet);
  assert.equal(sn.devices.mobile.maxFlakes, CHRISTMAS_PARTICLE_CAPS.mobile);
  assert.equal(sn.devices.desktop.depth, 18);
  assert.equal(sn.performance.maxFps, 60);
});

test('3. All snow presets stay within hard device particle budgets', () => {
  for (const [name, p] of Object.entries(CHRISTMAS_SNOW_PRESETS)) {
    assert.ok(p.desktopFlakes <= CHRISTMAS_PARTICLE_CAPS.desktop, `${name} desktop over cap`);
    assert.ok(p.tabletFlakes <= CHRISTMAS_PARTICLE_CAPS.tablet, `${name} tablet over cap`);
    assert.ok(p.mobileFlakes <= CHRISTMAS_PARTICLE_CAPS.mobile, `${name} mobile over cap`);
  }
});

test('4. Public payload exposes snow v2 ONLY when active and strips admin metadata', () => {
  const active = buildPublicChristmasPayload({
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    updatedBy: 'admin@dandy.com',
    publishedBy: 'admin@dandy.com',
  });
  assert.equal(active.enabled, true);
  assert.ok(active.snow);
  assert.equal('updatedBy' in active, false);
  assert.equal('publishedBy' in active, false);

  const disabled = buildPublicChristmasPayload({
    ...INITIAL_CHRISTMAS_THEME,
    enabled: false,
    unpublished: true,
  });
  assert.equal(disabled.enabled, false);
  assert.equal('snow' in disabled, false);
});

test('5. Vendored @fluritheme/falling-snow v1.0.0 retains MIT license with zero badge/network/eval', () => {
  const src = fs.readFileSync('src/scripts/vendor/fluritheme-falling-snow.ts', 'utf8');
  assert.ok(src.includes('@fluritheme/falling-snow v1.0.0 | MIT License'));
  assert.ok(src.includes('Copyright (c) 2026 František Gejdoš'));
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|innerHTML|eval\(/.test(src));
  assert.ok(!/fluri-badge|promotional\s+badge/i.test(src.replace('no promotional badge', '')));
});

test('6. Approved storefront components expose explicit data-christmas-snow-surface markers', () => {
  const checks = [
    ['src/components/layout/SiteHeader.astro', 'data-christmas-snow-surface="header"'],
    ['src/components/home/HeroEditorial.astro', 'data-christmas-snow-surface="hero"'],
    ['src/components/product/ProductCard.astro', 'data-christmas-snow-surface="product-card"'],
    ['src/components/layout/SiteFooter.astro', 'data-christmas-snow-surface="footer"'],
    ['src/components/home/FeaturedProducts.astro', 'data-christmas-snow-surface="heading"'],
    ['src/components/home/CategoryDiscovery.astro', 'data-christmas-snow-surface="heading"'],
    ['src/components/home/BlogHomeSection.astro', 'data-christmas-snow-surface="heading"'],
    ['src/components/home/ReviewsHomeSection.astro', 'data-christmas-snow-surface="heading"'],
    ['src/components/seasonal/ChristmasThemeLayer.astro', 'data-christmas-snow-surface'],
  ];
  for (const [file, marker] of checks) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(content.includes(marker), `${file} missing ${marker}`);
  }
});

test('7. Click interaction module blocks shopping, navigation, and form controls', () => {
  const src = fs.readFileSync('src/scripts/christmas-snow-interactions.ts', 'utf8');
  for (const selector of ['a,', 'button,', 'input,', 'select,', 'textarea,', '.dandy-pcard-cta', '.dandy-pcard-body']) {
    assert.ok(src.includes(selector), `INTERACTIVE_BLOCKLIST missing ${selector}`);
  }
  assert.ok(src.includes('{ passive: true }'));
});

test('8. Dashboard HTML contains every snow v2 element ID bound in script', () => {
  const src = fs.readFileSync('src/pages/dashboard-christmas.astro', 'utf8');
  const ids = [
    'fxSnowEnabled', 'snAccEnabled', 'snIntEnabled', 'btnSnowReset', 'btnSnowClearNow', 'btnSnowGustNow',
    'snAmount', 'snSize', 'snSpeed', 'snOpacity', 'snWind', 'snWindDir', 'snStyle', 'snDepthVar',
    'snAccDepth', 'snAccSpeed', 'snMeltSec', 'snAutoClear', 'snGround', 'snPersist',
    'sfHeader', 'sfHeaderDepth', 'sfHero', 'sfHeroDepth', 'sfProductCards', 'sfProductCardsDepth',
    'sfHeadings', 'sfHeadingsDepth', 'sfPromoBanner', 'sfPromoBannerDepth', 'sfFooter', 'sfFooterDepth',
    'intCursor', 'intBrush', 'intTouch', 'intGust', 'intBurst', 'intBurstInt', 'intRadius',
    'pfAdaptive', 'pfReduced', 'pfPauseHidden', 'pfMaxFps',
    'sdDesktopOn', 'sdDesktopAcc', 'sdDesktopInt', 'sdDesktopFlakes', 'sdDesktopDepth',
    'sdTabletOn', 'sdTabletAcc', 'sdTabletInt', 'sdTabletFlakes', 'sdTabletDepth',
    'sdMobileOn', 'sdMobileAcc', 'sdMobileInt', 'sdMobileFlakes', 'sdMobileDepth',
  ];
  for (const id of ids) {
    assert.ok(src.includes(`id="${id}"`), `dashboard-christmas.astro missing id="${id}"`);
  }
});
