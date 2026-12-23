import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import {
  DEFAULT_LOGO_URL,
  evaluateLogoImageLoadResult,
  isMixedContentHttpUrl,
  sanitizeLogoUrl,
  sanitizeSiteBrandingLogo,
} from '../src/utils/site-branding.ts';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const heroEditorialSrc = read('src/components/home/HeroEditorial.astro');
const studioClientSrc = read('src/scripts/homepage-studio-client.ts');
const dashboardIndexSrc = read('src/pages/dashboard-index.astro');

/**
 * Isolated in-memory RTDB fixture mirroring buildStateSnapshots + changedPaths
 * partial save logic from dashboard-index.astro (ZERO writes to production Firebase).
 */
function createMockRtdb(initialData) {
  const store = structuredClone(initialData);
  const writes = [];
  const getPath = (p) => p.split('/').reduce((acc, k) => (acc == null ? undefined : acc[k]), store);
  const setPath = (p, v) => {
    const parts = p.split('/');
    let cur = store;
    for (let i = 0; i < parts.length - 1; i += 1) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = structuredClone(v);
  };
  return {
    writes,
    snapshotAll: () => structuredClone(store),
    ref: (p) => ({
      set: async (val) => {
        writes.push({ path: p, value: structuredClone(val) });
        setPath(p, val);
      },
      get: async () => getPath(p),
    }),
  };
}

function buildSnapshotsFixture(state) {
  const safeLogo = sanitizeSiteBrandingLogo(state.siteBranding);
  return {
    'homepage/dynamicHero': JSON.stringify(state.hero || []),
    'homepage/heroTemplate': JSON.stringify(state.heroTemplate || 'editorial-split'),
    'homepage/heroPresentation': JSON.stringify(state.heroPresentation || {}),
    'homepage/heroCarousel': JSON.stringify(state.heroCarousel || {}),
    'settings/siteBranding/logo': JSON.stringify({
      desktopUrl: safeLogo.desktopUrl,
      compactUrl: safeLogo.compactUrl,
      altAr: safeLogo.altAr,
      altEn: safeLogo.altEn,
      desktopMaxWidth: safeLogo.desktopMaxWidth,
      mobileMaxWidth: safeLogo.mobileMaxWidth,
      maxHeight: safeLogo.maxHeight,
    }),
  };
}

async function runPartialSaveFixture(db, lastSnapshots, nextState, rawDesktop, rawCompact) {
  const nextSnapshots = buildSnapshotsFixture(nextState);
  const changedPaths = Object.keys(nextSnapshots).filter((p) => lastSnapshots[p] !== nextSnapshots[p]);
  const desktopInvalid = !sanitizeLogoUrl(rawDesktop).valid;
  const compactInvalid = Boolean(rawCompact.trim()) && !sanitizeLogoUrl(rawCompact).valid;
  if (desktopInvalid || compactInvalid) {
    return { blocked: true, reason: desktopInvalid ? 'INVALID_DESKTOP' : 'INVALID_COMPACT', changedPaths: [] };
  }
  const byPath = {
    'homepage/dynamicHero': nextState.hero || [],
    'homepage/heroTemplate': nextState.heroTemplate || 'editorial-split',
    'homepage/heroPresentation': nextState.heroPresentation || {},
    'homepage/heroCarousel': nextState.heroCarousel || {},
    'settings/siteBranding/logo': sanitizeSiteBrandingLogo({
      ...nextState.siteBranding,
      desktopUrl: sanitizeLogoUrl(rawDesktop).url,
      compactUrl: rawCompact.trim() ? sanitizeLogoUrl(rawCompact).url : '',
    }),
  };
  await Promise.all(changedPaths.map((p) => db.ref(p).set(byPath[p])));
  return { blocked: false, changedPaths, nextSnapshots };
}

test('QA Section C/D: HeroEditorial fixes cover-override, centered-spotlight bg, mobile vpos=top controls, badge grid area, single collage mobile, tablet grid-cols, and wrapping', () => {
  // 1. object-fit: contain actually overrides cover-default templates
  for (const tpl of [
    'full-bleed',
    'asymmetric-magazine',
    'floating-card',
    'cinematic-bottom-caption',
    'editorial-collage',
    'typography-first',
  ]) {
    assert.match(
      heroEditorialSrc,
      new RegExp(`data-hero-template="${tpl}"\\]:not\\(\\[data-hero-object-fit="contain"\\]\\)`),
      `${tpl} must respect explicit object-fit: contain`
    );
  }
  // 2. centered-spotlight background does not clobber data-hero-bg presets
  assert.match(
    heroEditorialSrc,
    /data-hero-template="centered-spotlight"\]\[data-hero-bg="editorial"\]\[data-hero-gradient="none"\]/
  );
  // 3. full-bleed mobile controls avoid overlapping vpos=top copy
  assert.match(
    heroEditorialSrc,
    /data-hero-template="full-bleed"\]\[data-hero-vpos="top"\] \.dandy-hero-controls \{ inset-block-start: auto; inset-block-end: 96px; \}/
  );
  // 4. stacked-showcase desktop grid includes badge area
  assert.match(heroEditorialSrc, /grid-template-areas:\s*"badge subtitle"/);
  assert.match(heroEditorialSrc, /data-hero-template="stacked-showcase".*\.dandy-hero-badge \{ grid-area: badge;/);
  // 5. editorial-collage with 1 secondary image collapses to single column on mobile
  assert.match(heroEditorialSrc, /data-collage-count="1"\] \.dandy-hero-collage-extras:not\(\[hidden\]\)/);
  // 6. tablet responsive stack order sets single-column template so 900-1023px stays valid
  assert.match(
    heroEditorialSrc,
    /data-hero-t-order="copy-first"\] \.dandy-hero-grid \{ grid-template-columns: minmax\(0, 1fr\); grid-template-areas: "copy" "visual" "facts"; \}/
  );
  assert.match(
    heroEditorialSrc,
    /data-hero-t-order="image-first"\] \.dandy-hero-grid \{ grid-template-columns: minmax\(0, 1fr\); grid-template-areas: "visual" "copy" "facts"; \}/
  );
  // 7. tablet & desktop align center/end sync actions justify-content + md heading size
  assert.match(heroEditorialSrc, /data-hero-t-align="center"\] \.dandy-hero-actions \{ justify-content: center; \}/);
  assert.match(heroEditorialSrc, /data-hero-d-align="end"\] \.dandy-hero-actions \{ justify-content: flex-end; \}/);
  assert.match(heroEditorialSrc, /data-hero-t-hsize="md"/);
  assert.match(heroEditorialSrc, /data-hero-d-hsize="md"/);
  // 8. Long text wrapping & carousel region ARIA
  assert.match(heroEditorialSrc, /overflow-wrap:\s*break-word/);
  assert.match(heroEditorialSrc, /aria-roledescription="carousel"/);
  assert.match(heroEditorialSrc, /data-hero-global-object-fit=\{resolvedPres\.objectFit\}/);
});

test('QA Section D/G: studio client restores global objectFit, tracks collage count, clears stale responsive CSS vars, and pauses on hidden tab', () => {
  assert.match(studioClientSrc, /data-hero-global-object-fit/);
  assert.match(studioClientSrc, /data-collage-count/);
  assert.match(studioClientSrc, /removeProperty\('--dandy-hero-content-max-w-m'\)/);
  assert.match(studioClientSrc, /removeProperty\('--dandy-hero-content-max-w-t'\)/);
  assert.match(studioClientSrc, /removeProperty\('--dandy-hero-content-max-w-d'\)/);
  assert.match(studioClientSrc, /visibilitychange/);
  assert.match(studioClientSrc, /document\.hidden/);
});

test('QA Section F/H/I: dashboard-index guards logo test race conditions, shifts enOverlay.heroSlides accurately, blocks raw invalid logo save, and resets saving status on error', () => {
  assert.match(dashboardIndexSrc, /const logoTestSeq:/);
  assert.match(dashboardIndexSrc, /if \(reqSeq !== logoTestSeq\[field\]\) return;/);
  assert.match(dashboardIndexSrc, /const prevLen = studioState\.hero\.length;/);
  assert.match(dashboardIndexSrc, /Object\.keys\(studioState\.enOverlay\.heroSlides\)\.length > 0/);
  assert.match(dashboardIndexSrc, /hasRawDesktopInvalid \|\| hasRawCompactInvalid/);
  assert.match(dashboardIndexSrc, /catch \(err\)[\s\S]{0,180}updateToolbarStatus\(\);/);
});

test('QA Section H: direct logo URLs with query params work, HTTP warns mixed content, invalid URLs fail closed', () => {
  assert.equal(sanitizeLogoUrl('https://cdn.example.com/logo?w=300&fmt=webp').valid, true);
  assert.equal(isMixedContentHttpUrl('http://cdn.example.com/logo.png'), true);
  assert.equal(isMixedContentHttpUrl('https://cdn.example.com/logo.png'), false);
  assert.equal(sanitizeLogoUrl('javascript:alert(1)').valid, false);
  assert.equal(evaluateLogoImageLoadResult(400, 120).loaded, true);
  assert.equal(evaluateLogoImageLoadResult(0, 0).loaded, false);
});

test('QA Section I (Mock/Fixture RTDB): dirty-path partial save isolates hero vs logo, preserves untouched siblings, and blocks invalid raw logo', async () => {
  const db = createMockRtdb({
    homepage: {
      dynamicHero: [{ title: 'Original Slide', desktopImage: '/assets/images/hero/hero-1.jpg' }],
      heroTemplate: 'editorial-split',
      heroPresentation: { textAlign: 'start' },
      heroCarousel: { transition: 'fade', autoplay: true },
      untouchedNode: { keep: 'yes' },
    },
    settings: {
      siteBranding: {
        logo: {
          desktopUrl: DEFAULT_LOGO_URL,
          compactUrl: '',
          altAr: 'Dandy Cosmetics',
          altEn: 'Dandy Cosmetics',
          desktopMaxWidth: 140,
          mobileMaxWidth: 118,
          maxHeight: 38,
        },
      },
      otherSetting: { preserved: true },
    },
  });

  const baseState = {
    hero: [{ title: 'Original Slide', desktopImage: '/assets/images/hero/hero-1.jpg' }],
    heroTemplate: 'editorial-split',
    heroPresentation: { textAlign: 'start' },
    heroCarousel: { transition: 'fade', autoplay: true },
    siteBranding: sanitizeSiteBrandingLogo({ desktopUrl: DEFAULT_LOGO_URL }),
  };
  let lastSnap = buildSnapshotsFixture(baseState);

  // 1) Change ONLY heroTemplate — logo and other nodes MUST NOT be written
  const heroOnlyState = { ...baseState, heroTemplate: 'product-stage' };
  const res1 = await runPartialSaveFixture(db, lastSnap, heroOnlyState, DEFAULT_LOGO_URL, '');
  assert.equal(res1.blocked, false);
  assert.deepEqual(res1.changedPaths, ['homepage/heroTemplate']);
  assert.deepEqual(db.writes.map((w) => w.path), ['homepage/heroTemplate']);
  assert.equal(await db.ref('homepage/untouchedNode').get().then((v) => v.keep), 'yes');
  assert.equal(await db.ref('settings/otherSetting').get().then((v) => v.preserved), true);
  assert.equal(await db.ref('settings/siteBranding/logo').get().then((v) => v.desktopUrl), DEFAULT_LOGO_URL);
  lastSnap = res1.nextSnapshots;

  // 2) Attempt invalid raw logo even though sanitized fallback equals DEFAULT_LOGO_URL — MUST block save
  db.writes.length = 0;
  const res2 = await runPartialSaveFixture(db, lastSnap, heroOnlyState, 'javascript:alert(1)', '');
  assert.equal(res2.blocked, true);
  assert.equal(res2.reason, 'INVALID_DESKTOP');
  assert.equal(db.writes.length, 0);

  // 3) Update ONLY logo — heroTemplate & hero siblings MUST NOT be written
  const logoOnlyState = {
    ...heroOnlyState,
    siteBranding: sanitizeSiteBrandingLogo({ desktopUrl: 'https://cdn.example.com/dandy.png?v=2' }),
  };
  const res3 = await runPartialSaveFixture(db, lastSnap, logoOnlyState, 'https://cdn.example.com/dandy.png?v=2', '');
  assert.equal(res3.blocked, false);
  assert.deepEqual(res3.changedPaths, ['settings/siteBranding/logo']);
  assert.deepEqual(db.writes.map((w) => w.path), ['settings/siteBranding/logo']);
  assert.equal(await db.ref('homepage/heroTemplate').get(), 'product-stage');
});

test('Premium Hero Expansion: #13 & #14 markup/CSS isolation, no mock frames, conditional dashboard panels, and floating-card clearance fix', () => {
  // Single hero snow surface preserved
  const snowHeroMatches = heroEditorialSrc.match(/data-christmas-snow-surface="hero"/g) || [];
  assert.equal(snowHeroMatches.length, 1);

  // Botanical Atelier hooks
  assert.match(heroEditorialSrc, /data-hero-botanical-layer/);
  assert.match(heroEditorialSrc, /data-hero-info-rail/);
  assert.match(heroEditorialSrc, /data-bot-shape=/);
  assert.match(heroEditorialSrc, /data-bot-color=/);
  assert.match(heroEditorialSrc, /data-hero-template="botanical-product-editorial"/);
  assert.match(heroEditorialSrc, /--dandy-font-active-display/);

  // Rose Mosaic hooks & NO device mock frames
  assert.match(heroEditorialSrc, /data-hero-bento-shapes/);
  assert.match(heroEditorialSrc, /data-hero-highlights/);
  assert.match(heroEditorialSrc, /data-bento-layout=/);
  assert.match(heroEditorialSrc, /data-bento-img-shape=/);
  assert.match(heroEditorialSrc, /data-hero-template="premium-bento-campaign"/);
  assert.doesNotMatch(heroEditorialSrc, /iphone|macbook|laptop-frame|phone-mockup/i);

  // floating-card responsive clearance fix
  assert.match(heroEditorialSrc, /data-hero-template="floating-card"\] \.dandy-hero-copy[\s\S]{0,240}clamp\(56px, 5vw, 68px\)/);
  assert.match(heroEditorialSrc, /margin:\s*20px 24px 62px;/);
  assert.match(heroEditorialSrc, /data-hero-template="floating-card"\] \.dandy-hero-controls[\s\S]{0,160}margin-top:\s*10px/);

  // Studio client sync
  assert.match(studioClientSrc, /function renderHeroInfoRail/);
  assert.match(studioClientSrc, /function renderHeroHighlights/);
  assert.match(studioClientSrc, /data-collage-2-alt/);
  assert.match(studioClientSrc, /data-collage-3-scale/);

  // Conditional Dashboard panels
  assert.match(dashboardIndexSrc, /data-conditional-panel="botanical-product-editorial"/);
  assert.match(dashboardIndexSrc, /data-conditional-panel="premium-bento-campaign"/);
  assert.match(dashboardIndexSrc, /updateHeroBotanicalField/);
  assert.match(dashboardIndexSrc, /updateHeroBentoField/);
  assert.match(dashboardIndexSrc, /updateHeroInfoItem/);
  assert.match(dashboardIndexSrc, /updateHeroHighlightItem/);
});

test('Pink Identity & Universal Hero CTA: shared controls across all 14 templates, collapse rules, live sync, Dashboard panels, and single snow surface', () => {
  // Single hero snow surface preserved
  const snowHeroMatches = heroEditorialSrc.match(/data-christmas-snow-surface="hero"/g) || [];
  assert.equal(snowHeroMatches.length, 1);

  // Active carousel dot uses Dandy Rose accent
  assert.match(heroEditorialSrc, /\.dandy-hero-dot\.is-active\s*\{[\s\S]{0,80}var\(--dandy-accent-primary\)/);

  // HeroEditorial universal CTA attributes & hidden collapse rules
  assert.match(heroEditorialSrc, /data-hero-actions/);
  assert.match(heroEditorialSrc, /data-cta-variant=/);
  assert.match(heroEditorialSrc, /data-cta-color=/);
  assert.match(heroEditorialSrc, /data-show-primary-cta=/);
  assert.match(heroEditorialSrc, /data-show-secondary-cta=/);
  assert.match(heroEditorialSrc, /\.dandy-hero-actions\[hidden\][\s\S]{0,120}display:\s*none\s*!important;/);
  assert.match(heroEditorialSrc, /\[data-cta-variant="filled"\]/);
  assert.match(heroEditorialSrc, /\[data-cta-variant="outline"\]/);
  assert.match(heroEditorialSrc, /\[data-cta-variant="text"\]/);
  assert.match(heroEditorialSrc, /\[data-cta-color="deep-rose"\]/);
  assert.match(heroEditorialSrc, /\[data-cta-color="signature-pink"\]/);
  assert.match(heroEditorialSrc, /\[data-cta-color="dark-berry"\]/);
  assert.match(heroEditorialSrc, /\[data-cta-color="warm-ivory"\]/);

  // Studio client live preview sync for all 6 CTA attributes
  assert.match(studioClientSrc, /data-show-primary-cta/);
  assert.match(studioClientSrc, /data-primary-cta-variant/);
  assert.match(studioClientSrc, /data-primary-cta-color/);
  assert.match(studioClientSrc, /data-show-secondary-cta/);
  assert.match(studioClientSrc, /data-secondary-cta-variant/);
  assert.match(studioClientSrc, /data-secondary-cta-color/);
  assert.match(studioClientSrc, /\[data-hero-actions\]/);

  // Dashboard Primary & Secondary Button panels + inline URL validation + save guard
  assert.match(dashboardIndexSrc, /heroPrimaryCtaToggle/);
  assert.match(dashboardIndexSrc, /heroSecondaryCtaToggle/);
  assert.match(dashboardIndexSrc, /heroPrimaryLinkErr/);
  assert.match(dashboardIndexSrc, /heroSecondaryLinkErr/);
  assert.match(dashboardIndexSrc, /toggleHeroCtaVisibility/);
  assert.match(dashboardIndexSrc, /updateHeroCtaStyle/);
  assert.match(dashboardIndexSrc, /invalidCtaSlideIdx/);
  assert.match(dashboardIndexSrc, /isValidHeroCtaHref/);
});


