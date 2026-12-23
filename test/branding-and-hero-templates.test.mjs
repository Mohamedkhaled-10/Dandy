import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import {
  DEFAULT_LOGO_ALT,
  DEFAULT_LOGO_URL,
  LOGO_BOUNDS,
  SITE_BRANDING_RTDB_PATH,
  evaluateLogoImageLoadResult,
  getDefaultSiteBrandingLogo,
  isMixedContentHttpUrl,
  resolveEffectiveCompactLogoUrl,
  resolveEffectiveLogoAlt,
  sanitizeLogoUrl,
  sanitizeSiteBrandingLogo,
} from '../src/utils/site-branding.ts';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// Helper: load homepage-studio.ts exports dynamically via source inspection when extensionless imports exist
const heroStudioSrc = read('src/scripts/homepage-studio.ts');
const siteHeaderSrc = read('src/components/layout/SiteHeader.astro');
const mobileDrawerSrc = read('src/components/layout/MobileNavDrawer.astro');
const headerFacadeSrc = read('src/components/Header.astro');
const baseLayoutSrc = read('src/layouts/BaseLayout.astro');
const homeViewSrc = read('src/components/views/HomeView.astro');
const homepageUtilSrc = read('src/utils/homepage.ts');
const heroEditorialSrc = read('src/components/home/HeroEditorial.astro');
const studioClientSrc = read('src/scripts/homepage-studio-client.ts');
const dashboardIndexSrc = read('src/pages/dashboard-index.astro');
const dbRulesSrc = read('firebase/database.rules.json');

const EXPECTED_HERO_TEMPLATES = [
  'editorial-split',
  'full-bleed',
  'centered-spotlight',
  'reverse-editorial',
  'asymmetric-magazine',
  'floating-card',
  'stacked-showcase',
  'cinematic-bottom-caption',
  'product-stage',
  'editorial-collage',
  'typography-first',
  'brand-frame',
  'botanical-product-editorial',
  'premium-bento-campaign',
];

test('site-branding: default configuration & RTDB path', () => {
  const def = getDefaultSiteBrandingLogo();
  assert.equal(SITE_BRANDING_RTDB_PATH, 'settings/siteBranding/logo');
  assert.equal(def.desktopUrl, '/assets/images/logo.png');
  assert.equal(def.compactUrl, '');
  assert.equal(def.altAr, DEFAULT_LOGO_ALT);
  assert.equal(def.altEn, DEFAULT_LOGO_ALT);
  assert.equal(def.desktopMaxWidth, LOGO_BOUNDS.desktopMaxWidth.fallback);
  assert.equal(def.mobileMaxWidth, LOGO_BOUNDS.mobileMaxWidth.fallback);
  assert.equal(def.maxHeight, LOGO_BOUNDS.maxHeight.fallback);
});

test('site-branding: URL sanitization allows HTTPS, HTTP, and safe same-origin paths', () => {
  assert.equal(sanitizeLogoUrl('https://res.cloudinary.com/demo/image/upload/logo.png').valid, true);
  assert.equal(sanitizeLogoUrl('http://cdn.example.com/logo.png').valid, true);
  assert.equal(sanitizeLogoUrl('/assets/images/logo.png').valid, true);
  assert.equal(sanitizeLogoUrl('/assets/images/brand/logo-v2.webp').valid, true);
  // Direct link without file extension should also be permitted
  assert.equal(sanitizeLogoUrl('https://lh3.googleusercontent.com/d/abc123XYZ').valid, true);
});

test('site-branding: mixed-content HTTP warning helper and image load dimension evaluator', () => {
  assert.equal(isMixedContentHttpUrl('http://example.com/logo.png'), true);
  assert.equal(isMixedContentHttpUrl('HTTP://cdn.example.com/logo'), true);
  assert.equal(isMixedContentHttpUrl('https://example.com/logo.png'), false);
  assert.equal(isMixedContentHttpUrl('/assets/images/logo.png'), false);
  assert.equal(isMixedContentHttpUrl(''), false);
  assert.equal(isMixedContentHttpUrl('not-a-url'), false);

  assert.deepEqual(evaluateLogoImageLoadResult(320, 96), { loaded: true, width: 320, height: 96 });
  assert.deepEqual(evaluateLogoImageLoadResult(0, 0), { loaded: false, width: 0, height: 0 });
  assert.deepEqual(evaluateLogoImageLoadResult(0, 100), { loaded: false, width: 0, height: 0 });
  assert.deepEqual(evaluateLogoImageLoadResult(NaN, 80), { loaded: false, width: 0, height: 0 });
  assert.deepEqual(evaluateLogoImageLoadResult(-50, 80), { loaded: false, width: 0, height: 0 });
});

test('site-branding: URL sanitization rejects unsafe schemes, protocol-relative, traversal, and HTML chars', () => {
  assert.equal(sanitizeLogoUrl('javascript:alert(1)').valid, false);
  assert.equal(sanitizeLogoUrl('JAVASCRIPT:void(0)').valid, false);
  assert.equal(sanitizeLogoUrl('data:image/svg+xml;base64,PHN2Zz4=').valid, false);
  assert.equal(sanitizeLogoUrl('data:text/html,<script>alert(1)</script>').valid, false);
  assert.equal(sanitizeLogoUrl('blob:https://example.com/uuid').valid, false);
  assert.equal(sanitizeLogoUrl('vbscript:msgbox(1)').valid, false);
  assert.equal(sanitizeLogoUrl('file:///etc/passwd').valid, false);
  assert.equal(sanitizeLogoUrl('//evil.com/logo.png').valid, false);
  assert.equal(sanitizeLogoUrl('/assets/../secret.png').valid, false);
  assert.equal(sanitizeLogoUrl('https://example.com/a"b.png').valid, false);
  assert.equal(sanitizeLogoUrl('https://example.com/<script>.png').valid, false);
  assert.equal(sanitizeLogoUrl('https://example.com/logo with space.png').valid, false);
  assert.equal(sanitizeLogoUrl('').valid, false);
  assert.equal(sanitizeLogoUrl(null).valid, false);
});

test('site-branding: sanitizeSiteBrandingLogo clamps dimensions, strips HTML from alt, and falls back safely', () => {
  const sanitized = sanitizeSiteBrandingLogo({
    desktopUrl: 'javascript:alert(1)',
    compactUrl: 'data:image/png;base64,AAAA',
    altAr: '<b>داندي</b> للعناية',
    altEn: '<script>x</script>Dandy Brand',
    desktopMaxWidth: 999,
    mobileMaxWidth: 5,
    maxHeight: 200,
    updatedAt: 1700000000000,
  });

  assert.equal(sanitized.desktopUrl, DEFAULT_LOGO_URL);
  assert.equal(sanitized.compactUrl, '');
  assert.equal(resolveEffectiveCompactLogoUrl(sanitized), DEFAULT_LOGO_URL);
  assert.equal(sanitized.altAr.includes('<'), false);
  assert.equal(sanitized.altEn.includes('<'), false);
  assert.equal(sanitized.desktopMaxWidth, LOGO_BOUNDS.desktopMaxWidth.max);
  assert.equal(sanitized.mobileMaxWidth, LOGO_BOUNDS.mobileMaxWidth.min);
  assert.equal(sanitized.maxHeight, LOGO_BOUNDS.maxHeight.max);
  assert.equal(sanitized.updatedAt, 1700000000000);

  const custom = sanitizeSiteBrandingLogo({
    desktopUrl: 'https://res.cloudinary.com/demo/image/upload/dandy.png',
    compactUrl: 'https://res.cloudinary.com/demo/image/upload/dandy-m.png',
    altAr: 'شعار داندي',
    altEn: 'Dandy Logo',
  });
  assert.equal(resolveEffectiveCompactLogoUrl(custom), 'https://res.cloudinary.com/demo/image/upload/dandy-m.png');
  assert.equal(resolveEffectiveLogoAlt(custom, 'ar'), 'شعار داندي');
  assert.equal(resolveEffectiveLogoAlt(custom, 'en'), 'Dandy Logo');
});

test('database rules already allow public read and admin write for settings and homepage (unchanged)', () => {
  const rules = JSON.parse(dbRulesSrc);
  assert.equal(rules.rules.settings['.read'], true);
  assert.match(rules.rules.settings['.write'], /admin@dandy\.com/);
  assert.equal(rules.rules.homepage['.read'], true);
  assert.match(rules.rules.homepage['.write'], /admin@dandy\.com/);
});

test('SiteHeader, MobileNavDrawer, Header, and BaseLayout wire global logo with eager loading and loop-free fallback', () => {
  assert.match(baseLayoutSrc, /getSiteBrandingLogo/);
  assert.match(baseLayoutSrc, /window\.__SITE_BRANDING_CONFIG\s*=/);
  assert.match(headerFacadeSrc, /siteBranding={siteBranding}/);

  assert.match(siteHeaderSrc, /data-christmas-snow-surface="header"/);
  assert.match(siteHeaderSrc, /data-site-logo="desktop"/);
  assert.match(siteHeaderSrc, /data-site-logo="compact"/);
  assert.match(siteHeaderSrc, /loading="eager"/);
  assert.match(siteHeaderSrc, /object-fit:\s*contain/);
  assert.match(siteHeaderSrc, /if\(!this\.dataset\.logoFallback\)/);

  assert.match(mobileDrawerSrc, /data-site-logo="drawer"/);
  assert.match(mobileDrawerSrc, /if\(!this\.dataset\.logoFallback\)/);
});

test('homepage-studio.ts declares all 14 Hero template IDs, default editorial-split, carousel & presentation controls', () => {
  assert.match(heroStudioSrc, /DEFAULT_HERO_TEMPLATE:\s*HeroTemplateId\s*=\s*'editorial-split'/);
  for (const id of EXPECTED_HERO_TEMPLATES) {
    assert.match(heroStudioSrc, new RegExp(`'${id}'`), `Missing hero template id in allowlist: ${id}`);
  }
  assert.match(heroStudioSrc, /resolveHeroTemplate/);
  assert.match(heroStudioSrc, /resolveOptionalHeroTemplate/);
  assert.match(heroStudioSrc, /resolveEffectiveSlideTemplate/);
  assert.match(heroStudioSrc, /resolveHeroPresentation/);
  assert.match(heroStudioSrc, /resolveHeroCarousel/);
  assert.match(heroStudioSrc, /siteBranding\?:\s*SiteBrandingLogoConfig/);
  assert.match(homepageUtilSrc, /resolveHeroTemplate\(safeHome\.heroTemplate\)/);
  assert.match(homepageUtilSrc, /resolveHeroPresentation/);
  assert.match(homepageUtilSrc, /resolveHeroCarousel/);
  assert.match(homeViewSrc, /heroTemplate={heroTemplate}/);
  assert.match(homeViewSrc, /heroPresentation={heroPresentation}/);
  assert.match(homeViewSrc, /heroCarousel={heroCarousel}/);
  assert.match(homeViewSrc, /includeHidden:\s*isStudioPreview/);
});

test('HeroEditorial.astro defines all 14 templates, perf hints, and keeps exactly ONE snow hero surface', () => {
  assert.match(heroEditorialSrc, /data-hero-template=\{effectiveFirstTemplate\}/);
  assert.match(heroEditorialSrc, /data-hero-global-template=\{globalTemplate\}/);
  assert.match(heroEditorialSrc, /<picture>/);
  assert.match(heroEditorialSrc, /data-hero-mobile-source/);
  assert.match(heroEditorialSrc, /loading=\{idx === 0 \? 'eager' : 'lazy'\}/);
  assert.match(heroEditorialSrc, /fetchpriority=\{idx === 0 \? 'high' : 'auto'\}/);
  assert.match(heroEditorialSrc, /loading="lazy"/);
  assert.match(heroEditorialSrc, /data-hero-transition=/);
  assert.match(heroEditorialSrc, /data-pause-hover=/);
  assert.match(heroEditorialSrc, /data-pause-focus=/);
  assert.match(heroEditorialSrc, /data-keyboard-nav=/);

  const snowHeroMatches = heroEditorialSrc.match(/data-christmas-snow-surface="hero"/g) || [];
  assert.equal(snowHeroMatches.length, 1, 'Expected exactly ONE data-christmas-snow-surface="hero"');

  // editorial-split is the base layout; the other 13 have explicit attribute selectors
  for (const id of EXPECTED_HERO_TEMPLATES.filter((t) => t !== 'editorial-split')) {
    assert.match(
      heroEditorialSrc,
      new RegExp(`data-hero-template="${id}"`),
      `Missing CSS rules for hero template: ${id}`
    );
  }
});

test('homepage-studio-client.ts enforces same-origin postMessage, motion controls, and per-slide override sync', () => {
  assert.match(studioClientSrc, /event\.origin\s*!==\s*window\.location\.origin/);
  assert.doesNotMatch(studioClientSrc, /postMessage\([\s\S]*?,\s*'\*'\s*\)/);
  assert.match(studioClientSrc, /function updateSiteBrandingDom/);
  assert.match(studioClientSrc, /data-hero-template/);
  assert.match(studioClientSrc, /renderCollageExtras/);
  assert.match(studioClientSrc, /customTemplate/);
  assert.match(studioClientSrc, /includeHidden:\s*true/);
  assert.match(studioClientSrc, /STUDIO_PREVIEW_READY/);
  assert.match(studioClientSrc, /STUDIO_UPDATE_STATE/);
  assert.match(studioClientSrc, /STUDIO_SELECT_SECTION/);
  assert.match(studioClientSrc, /STUDIO_SECTION_CLICKED/);
  assert.match(studioClientSrc, /STUDIO_SET_MODE/);
  assert.match(studioClientSrc, /STUDIO_RELOAD/);
});

test('dashboard-index.astro wires 14 wireframe thumbnails, 6-tab Hero Builder, PREMIUM badges, conditional panels, direct logo tester, viewport controls, and dirty-path partial saves', () => {
  assert.match(dashboardIndexSrc, /id="tabBrandBtn"/);
  assert.match(dashboardIndexSrc, /id="sidebarViewBrand"/);
  assert.match(dashboardIndexSrc, /استعادة اللوجو الأصلي/);
  assert.match(dashboardIndexSrc, /testDirectLogoUrl/);
  assert.match(dashboardIndexSrc, /new Image\(\)/);
  assert.match(dashboardIndexSrc, /evaluateLogoImageLoadResult/);
  assert.match(dashboardIndexSrc, /isMixedContentHttpUrl/);
  assert.match(dashboardIndexSrc, /brandDesktopMixedWarn/);
  assert.match(dashboardIndexSrc, /brandCompactMixedWarn/);
  assert.match(dashboardIndexSrc, /applyViewportPreset/);
  assert.match(dashboardIndexSrc, /applyCustomViewportWidth/);
  assert.match(dashboardIndexSrc, /duplicateHeroSlide/);
  assert.match(dashboardIndexSrc, /toggleHeroSlideHidden/);
  assert.match(dashboardIndexSrc, /hero-builder-tabs/);
  assert.match(dashboardIndexSrc, /القالب العام \(14 قالباً\)/);
  assert.match(dashboardIndexSrc, /hero-tpl-premium-badge/);
  assert.match(dashboardIndexSrc, /effectiveTemplate === 'botanical-product-editorial'/);
  assert.match(dashboardIndexSrc, /effectiveTemplate === 'premium-bento-campaign'/);

  for (const id of EXPECTED_HERO_TEMPLATES) {
    assert.match(dashboardIndexSrc, new RegExp(`\\.w-${id}\\b`), `Missing local CSS wireframe for: ${id}`);
  }

  // Dirty-path partial save isolation
  assert.match(dashboardIndexSrc, /settings\/siteBranding\/logo/);
  assert.match(dashboardIndexSrc, /homepage\/heroTemplate/);
  assert.match(dashboardIndexSrc, /homepage\/heroPresentation/);
  assert.match(dashboardIndexSrc, /homepage\/heroCarousel/);
  assert.match(dashboardIndexSrc, /lastSavedSnapshots/);
  assert.match(dashboardIndexSrc, /buildStateSnapshots/);
  assert.match(dashboardIndexSrc, /changedPaths\.map\(\(path\)\s*=>\s*db\.ref\(path\)\.set\(/);
  assert.doesNotMatch(dashboardIndexSrc, /db\.ref\('settings'\)\.set/);
  assert.doesNotMatch(dashboardIndexSrc, /db\.ref\('homepage'\)\.set/);
  assert.doesNotMatch(dashboardIndexSrc, /postMessage\(payload,\s*'\*'\)/);

  // Confirm siteBranding is NOT added into DEFAULT_SECTION_ORDER
  assert.doesNotMatch(heroStudioSrc, /DEFAULT_SECTION_ORDER[\s\S]*?'siteBranding'/);
  assert.doesNotMatch(heroStudioSrc, /DEFAULT_SECTION_ORDER[\s\S]*?'logo'/);
});
