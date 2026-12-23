import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CHRISTMAS_THEME,
  CHRISTMAS_PARTICLE_CAPS,
  CHRISTMAS_THEME_TIMEZONE,
  sanitizeChristmasThemeConfig,
  sanitizeSafeUrl,
  validateChristmasDates,
  evaluateChristmasThemeState,
  buildPublicChristmasPayload,
  resolveChristmasBadgeForProduct,
} from '../src/utils/christmas-theme-server.ts';

test('defaults fail closed with disabled & unpublished state', () => {
  const res = evaluateChristmasThemeState(INITIAL_CHRISTMAS_THEME);
  assert.equal(res.isActive, false);
  assert.equal(res.isVisible, false);
  assert.equal(res.config.timezone, CHRISTMAS_THEME_TIMEZONE);

  const pub = buildPublicChristmasPayload(null);
  assert.equal(pub.enabled, false);
  assert.equal(pub.isVisible, false);
  assert.equal(pub.status, 'disabled');
});

test('missing or invalid config fails closed', () => {
  assert.equal(evaluateChristmasThemeState(undefined).isVisible, false);
  assert.equal(evaluateChristmasThemeState('bad').isVisible, false);
  assert.equal(evaluateChristmasThemeState(null).isVisible, false);
});

test('published active theme activates within Africa/Cairo schedule', () => {
  const now = Date.parse('2026-12-20T12:00:00+02:00');
  const activeCfg = {
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    startAt: '2026-12-15T00:00:00+02:00',
    endAt: '2026-12-31T23:59:59+02:00',
  };
  const evaluated = evaluateChristmasThemeState(activeCfg, now);
  assert.equal(evaluated.status, 'active');
  assert.equal(evaluated.isActive, true);
  assert.equal(evaluated.isVisible, true);
});

test('scheduled (upcoming) theme stays hidden until startAt', () => {
  const now = Date.parse('2026-12-10T12:00:00+02:00');
  const upcomingCfg = {
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    startAt: '2026-12-20T00:00:00+02:00',
    endAt: '2026-12-31T23:59:59+02:00',
  };
  const evaluated = evaluateChristmasThemeState(upcomingCfg, now);
  assert.equal(evaluated.status, 'scheduled');
  assert.equal(evaluated.isActive, false);
  assert.equal(evaluated.isVisible, false);
});

test('expired theme automatically hides', () => {
  const now = Date.parse('2027-01-02T00:00:00+02:00');
  const expiredCfg = {
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    startAt: '2026-12-01T00:00:00+02:00',
    endAt: '2026-12-31T23:59:59+02:00',
  };
  const evaluated = evaluateChristmasThemeState(expiredCfg, now);
  assert.equal(evaluated.status, 'expired');
  assert.equal(evaluated.isActive, false);
  assert.equal(evaluated.isVisible, false);
});

test('unpublished theme overrides enabled=true and stays hidden', () => {
  const unpub = {
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: true,
  };
  const evaluated = evaluateChristmasThemeState(unpub);
  assert.equal(evaluated.status, 'unpublished');
  assert.equal(evaluated.isVisible, false);
});

test('invalid dates fail closed and are rejected by validator', () => {
  assert.equal(validateChristmasDates('not-a-date', null).valid, false);
  assert.equal(validateChristmasDates('2026-12-30T00:00:00+02:00', '2026-12-20T00:00:00+02:00').valid, false);
  const badCfg = {
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    startAt: '2026-12-30T00:00:00+02:00',
    endAt: '2026-12-20T00:00:00+02:00',
  };
  const evaluated = evaluateChristmasThemeState(badCfg);
  assert.equal(evaluated.status, 'invalid');
  assert.equal(evaluated.isVisible, false);
});

test('particle density, speed, and opacity are strictly hard-capped', () => {
  const sanitized = sanitizeChristmasThemeConfig({
    effects: {
      snowfall: {
        enabled: true,
        densityDesktop: 9999,
        densityTablet: 500,
        densityMobile: 300,
        speed: 99,
        opacity: 5,
      },
    },
  });
  assert.equal(sanitized.effects.snowfall.densityDesktop, CHRISTMAS_PARTICLE_CAPS.desktop);
  assert.equal(sanitized.effects.snowfall.densityTablet, CHRISTMAS_PARTICLE_CAPS.tablet);
  assert.equal(sanitized.effects.snowfall.densityMobile, CHRISTMAS_PARTICLE_CAPS.mobile);
  assert.equal(sanitized.effects.snowfall.speed, 10);
  assert.equal(sanitized.effects.snowfall.opacity, 1);
});

test('URL sanitizer rejects dangerous protocols and preserves safe paths', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)', '/safe'), '/safe');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>', ''), '');
  assert.equal(sanitizeSafeUrl('//evil.com/x', ''), '');
  assert.equal(sanitizeSafeUrl('/all-products', ''), '/all-products');
  assert.equal(sanitizeSafeUrl('https://example.com/banner.jpg', ''), 'https://example.com/banner.jpg');
});

test('public payload redacts internal admin metadata and respects all-devices-off', () => {
  const raw = {
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    updatedBy: 'admin@dandy.com',
    publishedBy: 'admin@dandy.com',
    updatedAt: '2026-12-20T00:00:00Z',
  };
  const pub = buildPublicChristmasPayload(raw);
  assert.equal('updatedBy' in pub, false);
  assert.equal('publishedBy' in pub, false);
  assert.equal(pub.enabled, true);

  const noDevices = { ...raw, devices: { desktop: false, tablet: false, mobile: false } };
  const hiddenPub = buildPublicChristmasPayload(noDevices);
  assert.equal(hiddenPub.isVisible, false);
  assert.equal(hiddenPub.enabled, false);
});

test('product badges respect independent card/detail placement flags and AR/EN locale', () => {
  const pub = buildPublicChristmasPayload({
    ...INITIAL_CHRISTMAS_THEME,
    enabled: true,
    unpublished: false,
    placements: {
      ...INITIAL_CHRISTMAS_THEME.placements,
      productCards: true,
      productDetail: false,
    },
    productBadges: [
      { productId: 'prod-1', labelAr: 'إصدار شتوي', labelEn: 'Winter Pick', tone: 'pine' },
    ],
  });
  assert.deepEqual(resolveChristmasBadgeForProduct(pub, 'prod-1', 'ar', 'card'), {
    label: 'إصدار شتوي',
    tone: 'pine',
  });
  assert.deepEqual(resolveChristmasBadgeForProduct(pub, 'prod-1', 'en', 'card'), {
    label: 'Winter Pick',
    tone: 'pine',
  });
  assert.equal(resolveChristmasBadgeForProduct(pub, 'prod-1', 'ar', 'detail'), null);
  assert.equal(resolveChristmasBadgeForProduct(pub, 'missing', 'ar', 'card'), null);
});
