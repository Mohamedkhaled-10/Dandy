/**
 * Dandy Cosmetics — Christmas Theme (Winter Rose) Server & Shared Utility
 * Isolated RTDB namespace: settings/christmasTheme
 * Strictly fail-closed: missing, invalid, expired, disabled, or failed fetch => disabled.
 */

export const CHRISTMAS_THEME_TIMEZONE = 'Africa/Cairo';
export const CHRISTMAS_THEME_RTDB_BASE =
  'https://dandy-562fc-default-rtdb.europe-west1.firebasedatabase.app';

export const CHRISTMAS_PARTICLE_CAPS = {
  desktop: 48,
  tablet: 28,
  mobile: 16,
  min: 0,
} as const;

export const CHRISTMAS_SPEED_RANGE = { min: 1, max: 10 } as const;
export const CHRISTMAS_OPACITY_RANGE = { min: 0.1, max: 1 } as const;

export const APPROVED_CHRISTMAS_PALETTE = {
  berry: '#7A2948',
  pine: '#294B3D',
  gold: '#C6A46A',
  ivory: '#FCF8F7',
  deepRose: '#A83F63',
  softBlush: '#F7E8ED',
} as const;

export type ChristmasThemeStatus =
  | 'disabled'
  | 'scheduled'
  | 'active'
  | 'expired'
  | 'unpublished'
  | 'invalid';

export type ChristmasAccentPreset = 'winter-rose' | 'pine-gold' | 'champagne-berry';

export type ChristmasSnowStyle = 'flakes' | 'dots' | 'mixed';

export type ChristmasSnowPreset =
  | 'gentle-dusting'
  | 'winter-store'
  | 'christmas-wonderland';

export type ChristmasSnowRenderStyle = 'mixed' | 'soft' | 'crystal';

export type ChristmasWindDirection = 'auto' | 'left' | 'right';

export interface ChristmasSnowSurfaceSetting {
  enabled: boolean;
  depth: number;
}

export interface ChristmasSnowDeviceProfile {
  enabled: boolean;
  maxFlakes: number;
  accumulation: boolean;
  depth: number;
  interactive: boolean;
}

export interface ChristmasSnowConfigV2 {
  enabled: boolean;
  preset: ChristmasSnowPreset;
  fall: {
    amount: number;
    size: number;
    speed: number;
    windStrength: number;
    windDirection: ChristmasWindDirection;
    opacity: number;
    style: ChristmasSnowRenderStyle;
    depthVariation: boolean;
  };
  accumulation: {
    enabled: boolean;
    depth: number;
    speed: number;
    meltSeconds: number;
    ground: boolean;
    persist: boolean;
    autoClearSeconds: number;
  };
  interactions: {
    enabled: boolean;
    cursorStir: boolean;
    brushOff: boolean;
    touchBrush: boolean;
    clickGust: boolean;
    clickBurst: boolean;
    burstIntensity: number;
    interactionRadius: number;
  };
  surfaces: {
    header: ChristmasSnowSurfaceSetting;
    hero: ChristmasSnowSurfaceSetting;
    productCards: ChristmasSnowSurfaceSetting;
    sectionHeadings: ChristmasSnowSurfaceSetting;
    promoBanner: ChristmasSnowSurfaceSetting;
    footer: ChristmasSnowSurfaceSetting;
  };
  devices: {
    desktop: ChristmasSnowDeviceProfile;
    tablet: ChristmasSnowDeviceProfile;
    mobile: ChristmasSnowDeviceProfile;
  };
  performance: {
    adaptive: boolean;
    respectReducedMotion: boolean;
    pauseWhenHidden: boolean;
    maxFps: number;
  };
}

export const CHRISTMAS_SURFACE_DEPTH_LIMITS = {
  header: { min: 0, max: 10, default: 6 },
  hero: { min: 0, max: 16, default: 10 },
  productCards: { min: 0, max: 10, default: 5 },
  sectionHeadings: { min: 0, max: 8, default: 4 },
  promoBanner: { min: 0, max: 14, default: 8 },
  footer: { min: 0, max: 20, default: 12 },
} as const;

export const CHRISTMAS_SNOW_PRESETS: Record<
  ChristmasSnowPreset,
  {
    amount: number;
    size: number;
    speed: number;
    windStrength: number;
    opacity: number;
    depth: number;
    desktopFlakes: number;
    tabletFlakes: number;
    mobileFlakes: number;
    burstIntensity: number;
  }
> = {
  'gentle-dusting': {
    amount: 0.65,
    size: 0.85,
    speed: 0.72,
    windStrength: 0.15,
    opacity: 0.65,
    depth: 6,
    desktopFlakes: 20,
    tabletFlakes: 12,
    mobileFlakes: 8,
    burstIntensity: 0.6,
  },
  'winter-store': {
    amount: 1.0,
    size: 1.0,
    speed: 0.95,
    windStrength: 0.28,
    opacity: 0.82,
    depth: 10,
    desktopFlakes: 34,
    tabletFlakes: 20,
    mobileFlakes: 12,
    burstIntensity: 0.95,
  },
  'christmas-wonderland': {
    amount: 1.35,
    size: 1.15,
    speed: 1.1,
    windStrength: 0.4,
    opacity: 0.92,
    depth: 13,
    desktopFlakes: 48,
    tabletFlakes: 28,
    mobileFlakes: 16,
    burstIntensity: 1.25,
  },
};

export interface ChristmasBadgeAssignment {
  productId: string;
  labelAr: string;
  labelEn: string;
  tone: 'berry' | 'pine' | 'gold';
}

export interface ChristmasThemeConfig {
  id: string;
  name: string;
  enabled: boolean;
  unpublished: boolean;
  timezone: string;
  startAt: string | null;
  endAt: string | null;
  appearance: {
    preset: ChristmasAccentPreset;
    primaryAccent: string;
    secondaryAccent: string;
    goldAccent: string;
    surfaceTint: string;
    intensity: 'subtle' | 'balanced' | 'festive';
  };
  effects: {
    snowfall: {
      enabled: boolean;
      densityDesktop: number;
      densityTablet: number;
      densityMobile: number;
      speed: number;
      opacity: number;
      style: ChristmasSnowStyle;
    };
    headerDecoration: boolean;
    goldSparkles: boolean;
    homepageDecorations: boolean;
    productBadges: boolean;
    promoBanner: boolean;
    greetingBar: boolean;
  };
  placements: {
    announcementBar: boolean;
    header: boolean;
    hero: boolean;
    homepageSections: boolean;
    productCards: boolean;
    productDetail: boolean;
    promoBanner: boolean;
    footer: boolean;
  };
  devices: {
    desktop: boolean;
    tablet: boolean;
    mobile: boolean;
  };
  content: {
    ar: {
      greetingTitle: string;
      greetingMessage: string;
      announcementText: string;
      bannerTitle: string;
      bannerSubtitle: string;
      bannerCtaLabel: string;
      defaultBadgeLabel: string;
    };
    en: {
      greetingTitle: string;
      greetingMessage: string;
      announcementText: string;
      bannerTitle: string;
      bannerSubtitle: string;
      bannerCtaLabel: string;
      defaultBadgeLabel: string;
    };
    bannerImageUrl: string;
    bannerCtaUrl: string;
  };
  productBadges: ChristmasBadgeAssignment[];
  snow?: ChristmasSnowConfigV2;
  updatedAt?: string | null;
  publishedAt?: string | null;
  unpublishedAt?: string | null;
  updatedBy?: string | null;
  publishedBy?: string | null;
  unpublishedBy?: string | null;
}

export const INITIAL_CHRISTMAS_THEME: ChristmasThemeConfig = {
  id: 'christmas-winter-rose',
  name: 'Dandy Christmas — Winter Rose',
  enabled: false,
  unpublished: true,
  timezone: CHRISTMAS_THEME_TIMEZONE,
  startAt: null,
  endAt: null,
  appearance: {
    preset: 'winter-rose',
    primaryAccent: APPROVED_CHRISTMAS_PALETTE.berry,
    secondaryAccent: APPROVED_CHRISTMAS_PALETTE.pine,
    goldAccent: APPROVED_CHRISTMAS_PALETTE.gold,
    surfaceTint: APPROVED_CHRISTMAS_PALETTE.ivory,
    intensity: 'balanced',
  },
  effects: {
    snowfall: {
      enabled: true,
      densityDesktop: 28,
      densityTablet: 18,
      densityMobile: 10,
      speed: 5,
      opacity: 0.72,
      style: 'mixed',
    },
    headerDecoration: true,
    goldSparkles: true,
    homepageDecorations: true,
    productBadges: true,
    promoBanner: true,
    greetingBar: true,
  },
  placements: {
    announcementBar: true,
    header: true,
    hero: true,
    homepageSections: true,
    productCards: true,
    productDetail: true,
    promoBanner: true,
    footer: true,
  },
  devices: {
    desktop: true,
    tablet: true,
    mobile: true,
  },
  content: {
    ar: {
      greetingTitle: 'موسم شتاء داندي',
      greetingMessage: 'أجواء دافئة وهدايا مختارة بعناية من Dandy Cosmetics',
      announcementText: 'إصدارات شتاء داندي — هدايا أنيقة تناسب الموسم',
      bannerTitle: 'سحر الشتاء مع لمسة الورد الدافئ',
      bannerSubtitle: 'اكتشفي اختيارات داندي الموسمية للهدايا والعناية اليومية.',
      bannerCtaLabel: 'تسوقي المختارات',
      defaultBadgeLabel: 'إصدار الكريسماس',
    },
    en: {
      greetingTitle: 'Dandy Winter Season',
      greetingMessage: 'Warm seasonal accents and curated gift picks from Dandy Cosmetics',
      announcementText: 'Dandy Winter Rose — Thoughtful seasonal picks & gift ideas',
      bannerTitle: 'Winter Magic in Warm Rose',
      bannerSubtitle: 'Explore Dandy Cosmetics seasonal gift picks and daily care essentials.',
      bannerCtaLabel: 'Explore Picks',
      defaultBadgeLabel: 'Christmas Edition',
    },
    bannerImageUrl: '',
    bannerCtaUrl: '/all-products',
  },
  productBadges: [],
  snow: {
    enabled: true,
    preset: 'winter-store',
    fall: {
      amount: 1.0,
      size: 1.0,
      speed: 0.95,
      windStrength: 0.28,
      windDirection: 'auto',
      opacity: 0.82,
      style: 'mixed',
      depthVariation: true,
    },
    accumulation: {
      enabled: true,
      depth: 10,
      speed: 1.0,
      meltSeconds: 90,
      ground: true,
      persist: false,
      autoClearSeconds: 0,
    },
    interactions: {
      enabled: true,
      cursorStir: true,
      brushOff: true,
      touchBrush: true,
      clickGust: true,
      clickBurst: true,
      burstIntensity: 0.95,
      interactionRadius: 120,
    },
    surfaces: {
      header: { enabled: true, depth: 6 },
      hero: { enabled: true, depth: 10 },
      productCards: { enabled: true, depth: 5 },
      sectionHeadings: { enabled: true, depth: 4 },
      promoBanner: { enabled: true, depth: 8 },
      footer: { enabled: true, depth: 12 },
    },
    devices: {
      desktop: { enabled: true, maxFlakes: 34, accumulation: true, depth: 10, interactive: true },
      tablet: { enabled: true, maxFlakes: 20, accumulation: true, depth: 8, interactive: true },
      mobile: { enabled: true, maxFlakes: 12, accumulation: true, depth: 6, interactive: true },
    },
    performance: {
      adaptive: true,
      respectReducedMotion: true,
      pauseWhenHidden: true,
      maxFps: 60,
    },
  },
  updatedAt: null,
  publishedAt: null,
  unpublishedAt: null,
};

const APPROVED_COLOR_SET = new Set<string>(Object.values(APPROVED_CHRISTMAS_PALETTE));

const PRESET_COLORS: Record<
  ChristmasAccentPreset,
  { primaryAccent: string; secondaryAccent: string; goldAccent: string; surfaceTint: string }
> = {
  'winter-rose': {
    primaryAccent: APPROVED_CHRISTMAS_PALETTE.berry,
    secondaryAccent: APPROVED_CHRISTMAS_PALETTE.pine,
    goldAccent: APPROVED_CHRISTMAS_PALETTE.gold,
    surfaceTint: APPROVED_CHRISTMAS_PALETTE.ivory,
  },
  'pine-gold': {
    primaryAccent: APPROVED_CHRISTMAS_PALETTE.pine,
    secondaryAccent: APPROVED_CHRISTMAS_PALETTE.berry,
    goldAccent: APPROVED_CHRISTMAS_PALETTE.gold,
    surfaceTint: APPROVED_CHRISTMAS_PALETTE.ivory,
  },
  'champagne-berry': {
    primaryAccent: APPROVED_CHRISTMAS_PALETTE.deepRose,
    secondaryAccent: APPROVED_CHRISTMAS_PALETTE.berry,
    goldAccent: APPROVED_CHRISTMAS_PALETTE.gold,
    surfaceTint: APPROVED_CHRISTMAS_PALETTE.softBlush,
  },
};

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  return Math.round(clampNumber(value, fallback, min, max));
}

function toBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1) return true;
  if (value === 'false' || value === 0) return false;
  return fallback;
}

function cleanText(value: unknown, fallback: string, maxLen = 220): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

/**
 * Allows only relative internal paths (starting with single `/`) or https:// / http:// URLs.
 * Rejects javascript:, data:, vbscript:, protocol-relative //evil.com, etc.
 */
export function sanitizeSafeUrl(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 500);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const upper = value.trim().toUpperCase();
  if (APPROVED_COLOR_SET.has(upper)) {
    return upper;
  }
  return fallback;
}

export function parseDateMs(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function normalizeChristmasBadges(raw: unknown): ChristmasBadgeAssignment[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw as Record<string, unknown>)
      : [];

  const seen = new Set<string>();
  const result: ChristmasBadgeAssignment[] = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const productId = cleanText(obj.productId, '', 80);
    if (!productId || seen.has(productId)) continue;
    seen.add(productId);
    const toneRaw = String(obj.tone || 'berry');
    const tone: 'berry' | 'pine' | 'gold' =
      toneRaw === 'pine' || toneRaw === 'gold' ? toneRaw : 'berry';
    result.push({
      productId,
      labelAr: cleanText(obj.labelAr, 'إصدار الكريسماس', 40) || 'إصدار الكريسماس',
      labelEn: cleanText(obj.labelEn, 'Christmas Edition', 40) || 'Christmas Edition',
      tone,
    });
    if (result.length >= 120) break;
  }
  return result;
}

function sanitizeSnowConfigV2(
  raw: unknown,
  legacySnow: Record<string, unknown>,
  base: ChristmasSnowConfigV2
): ChristmasSnowConfigV2 {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const presetRaw = String(input.preset || base.preset);
  const preset: ChristmasSnowPreset =
    presetRaw === 'gentle-dusting' || presetRaw === 'christmas-wonderland'
      ? presetRaw
      : 'winter-store';

  const rawFall = (input.fall && typeof input.fall === 'object' ? input.fall : {}) as Record<string, unknown>;
  const rawAcc = (input.accumulation && typeof input.accumulation === 'object' ? input.accumulation : {}) as Record<string, unknown>;
  const rawInt = (input.interactions && typeof input.interactions === 'object' ? input.interactions : {}) as Record<string, unknown>;
  const rawSurfaces = (input.surfaces && typeof input.surfaces === 'object' ? input.surfaces : {}) as Record<string, unknown>;
  const rawDevices = (input.devices && typeof input.devices === 'object' ? input.devices : {}) as Record<string, unknown>;
  const rawPerf = (input.performance && typeof input.performance === 'object' ? input.performance : {}) as Record<string, unknown>;

  const windDirRaw = String(rawFall.windDirection || base.fall.windDirection);
  const windDirection: ChristmasWindDirection =
    windDirRaw === 'left' || windDirRaw === 'right' ? windDirRaw : 'auto';

  const legacyStyle = legacySnow.style === 'dots' ? 'soft' : legacySnow.style === 'flakes' ? 'crystal' : undefined;
  const styleRaw = String(rawFall.style || legacyStyle || base.fall.style);
  const style: ChristmasSnowRenderStyle =
    styleRaw === 'soft' || styleRaw === 'crystal' ? styleRaw : 'mixed';

  const sanitizeSurface = (
    key: keyof typeof CHRISTMAS_SURFACE_DEPTH_LIMITS
  ): ChristmasSnowSurfaceSetting => {
    const src = (rawSurfaces[key] && typeof rawSurfaces[key] === 'object'
      ? rawSurfaces[key]
      : {}) as Record<string, unknown>;
    const limits = CHRISTMAS_SURFACE_DEPTH_LIMITS[key];
    return {
      enabled: toBool(src.enabled, base.surfaces[key].enabled),
      depth: clampInt(src.depth, base.surfaces[key].depth, limits.min, limits.max),
    };
  };

  const sanitizeDevice = (
    tier: 'desktop' | 'tablet' | 'mobile',
    cap: number,
    legacyCountKey: 'densityDesktop' | 'densityTablet' | 'densityMobile'
  ): ChristmasSnowDeviceProfile => {
    const src = (rawDevices[tier] && typeof rawDevices[tier] === 'object'
      ? rawDevices[tier]
      : {}) as Record<string, unknown>;
    const legacyCount = legacySnow[legacyCountKey];
    const fallbackFlakes = base.devices[tier].maxFlakes;
    return {
      enabled: toBool(src.enabled, base.devices[tier].enabled),
      maxFlakes: clampInt(
        src.maxFlakes ?? legacyCount,
        fallbackFlakes,
        0,
        cap
      ),
      accumulation: toBool(src.accumulation, base.devices[tier].accumulation),
      depth: clampInt(src.depth, base.devices[tier].depth, 2, 18),
      interactive: toBool(src.interactive, base.devices[tier].interactive),
    };
  };

  return {
    enabled: toBool(input.enabled ?? legacySnow.enabled, base.enabled),
    preset,
    fall: {
      amount: Number(clampNumber(rawFall.amount, base.fall.amount, 0.2, 1.8).toFixed(2)),
      size: Number(clampNumber(rawFall.size, base.fall.size, 0.6, 1.5).toFixed(2)),
      speed: Number(clampNumber(rawFall.speed, base.fall.speed, 0.35, 1.8).toFixed(2)),
      windStrength: Number(clampNumber(rawFall.windStrength, base.fall.windStrength, 0, 0.9).toFixed(2)),
      windDirection,
      opacity: Number(clampNumber(rawFall.opacity ?? legacySnow.opacity, base.fall.opacity, 0.15, 1).toFixed(2)),
      style,
      depthVariation: toBool(rawFall.depthVariation, base.fall.depthVariation),
    },
    accumulation: {
      enabled: toBool(rawAcc.enabled, base.accumulation.enabled),
      depth: clampInt(rawAcc.depth, base.accumulation.depth, 0, 18),
      speed: Number(clampNumber(rawAcc.speed, base.accumulation.speed, 0.3, 2.0).toFixed(2)),
      meltSeconds: clampInt(rawAcc.meltSeconds, base.accumulation.meltSeconds, 0, 300),
      ground: toBool(rawAcc.ground, base.accumulation.ground),
      persist: toBool(rawAcc.persist, base.accumulation.persist),
      autoClearSeconds: clampInt(rawAcc.autoClearSeconds, base.accumulation.autoClearSeconds, 0, 600),
    },
    interactions: {
      enabled: toBool(rawInt.enabled, base.interactions.enabled),
      cursorStir: toBool(rawInt.cursorStir, base.interactions.cursorStir),
      brushOff: toBool(rawInt.brushOff, base.interactions.brushOff),
      touchBrush: toBool(rawInt.touchBrush, base.interactions.touchBrush),
      clickGust: toBool(rawInt.clickGust, base.interactions.clickGust),
      clickBurst: toBool(rawInt.clickBurst, base.interactions.clickBurst),
      burstIntensity: Number(clampNumber(rawInt.burstIntensity, base.interactions.burstIntensity, 0.2, 2.0).toFixed(2)),
      interactionRadius: clampInt(rawInt.interactionRadius, base.interactions.interactionRadius, 60, 180),
    },
    surfaces: {
      header: sanitizeSurface('header'),
      hero: sanitizeSurface('hero'),
      productCards: sanitizeSurface('productCards'),
      sectionHeadings: sanitizeSurface('sectionHeadings'),
      promoBanner: sanitizeSurface('promoBanner'),
      footer: sanitizeSurface('footer'),
    },
    devices: {
      desktop: sanitizeDevice('desktop', CHRISTMAS_PARTICLE_CAPS.desktop, 'densityDesktop'),
      tablet: sanitizeDevice('tablet', CHRISTMAS_PARTICLE_CAPS.tablet, 'densityTablet'),
      mobile: sanitizeDevice('mobile', CHRISTMAS_PARTICLE_CAPS.mobile, 'densityMobile'),
    },
    performance: {
      adaptive: toBool(rawPerf.adaptive, base.performance.adaptive),
      respectReducedMotion: toBool(rawPerf.respectReducedMotion, base.performance.respectReducedMotion),
      pauseWhenHidden: toBool(rawPerf.pauseWhenHidden, base.performance.pauseWhenHidden),
      maxFps: clampInt(rawPerf.maxFps, base.performance.maxFps, 24, 60),
    },
  };
}

export function sanitizeChristmasThemeConfig(
  raw: unknown,
  options: { preserveMetadata?: boolean } = {}
): ChristmasThemeConfig {
  const base = INITIAL_CHRISTMAS_THEME;
  if (!raw || typeof raw !== 'object') {
    return structuredClone(base);
  }

  const input = raw as Record<string, unknown>;
  const rawAppearance = (input.appearance && typeof input.appearance === 'object'
    ? input.appearance
    : {}) as Record<string, unknown>;

  const presetRaw = String(rawAppearance.preset || base.appearance.preset);
  const preset: ChristmasAccentPreset =
    presetRaw === 'pine-gold' || presetRaw === 'champagne-berry' ? presetRaw : 'winter-rose';
  const presetDefaults = PRESET_COLORS[preset];

  const intensityRaw = String(rawAppearance.intensity || base.appearance.intensity);
  const intensity: 'subtle' | 'balanced' | 'festive' =
    intensityRaw === 'subtle' || intensityRaw === 'festive' ? intensityRaw : 'balanced';

  const rawEffects = (input.effects && typeof input.effects === 'object'
    ? input.effects
    : {}) as Record<string, unknown>;
  const rawSnow = (rawEffects.snowfall && typeof rawEffects.snowfall === 'object'
    ? rawEffects.snowfall
    : {}) as Record<string, unknown>;
  const snowStyleRaw = String(rawSnow.style || base.effects.snowfall.style);
  const snowStyle: ChristmasSnowStyle =
    snowStyleRaw === 'flakes' || snowStyleRaw === 'dots' ? snowStyleRaw : 'mixed';

  const rawPlacements = (input.placements && typeof input.placements === 'object'
    ? input.placements
    : {}) as Record<string, unknown>;

  const rawDevices = (input.devices && typeof input.devices === 'object'
    ? input.devices
    : {}) as Record<string, unknown>;

  const rawContent = (input.content && typeof input.content === 'object'
    ? input.content
    : {}) as Record<string, unknown>;
  const rawAr = (rawContent.ar && typeof rawContent.ar === 'object'
    ? rawContent.ar
    : {}) as Record<string, unknown>;
  const rawEn = (rawContent.en && typeof rawContent.en === 'object'
    ? rawContent.en
    : {}) as Record<string, unknown>;

  const startAt = typeof input.startAt === 'string' && input.startAt.trim() ? input.startAt.trim() : null;
  const endAt = typeof input.endAt === 'string' && input.endAt.trim() ? input.endAt.trim() : null;

  const config: ChristmasThemeConfig = {
    id: cleanText(input.id, base.id, 60) || base.id,
    name: cleanText(input.name, base.name, 80) || base.name,
    enabled: input.enabled === true,
    unpublished: input.unpublished === true,
    timezone: CHRISTMAS_THEME_TIMEZONE,
    startAt,
    endAt,
    appearance: {
      preset,
      primaryAccent: sanitizeHexColor(rawAppearance.primaryAccent, presetDefaults.primaryAccent),
      secondaryAccent: sanitizeHexColor(rawAppearance.secondaryAccent, presetDefaults.secondaryAccent),
      goldAccent: sanitizeHexColor(rawAppearance.goldAccent, presetDefaults.goldAccent),
      surfaceTint: sanitizeHexColor(rawAppearance.surfaceTint, presetDefaults.surfaceTint),
      intensity,
    },
    effects: {
      snowfall: {
        enabled: toBool(rawSnow.enabled, base.effects.snowfall.enabled),
        densityDesktop: clampInt(
          rawSnow.densityDesktop,
          base.effects.snowfall.densityDesktop,
          CHRISTMAS_PARTICLE_CAPS.min,
          CHRISTMAS_PARTICLE_CAPS.desktop
        ),
        densityTablet: clampInt(
          rawSnow.densityTablet,
          base.effects.snowfall.densityTablet,
          CHRISTMAS_PARTICLE_CAPS.min,
          CHRISTMAS_PARTICLE_CAPS.tablet
        ),
        densityMobile: clampInt(
          rawSnow.densityMobile,
          base.effects.snowfall.densityMobile,
          CHRISTMAS_PARTICLE_CAPS.min,
          CHRISTMAS_PARTICLE_CAPS.mobile
        ),
        speed: clampInt(
          rawSnow.speed,
          base.effects.snowfall.speed,
          CHRISTMAS_SPEED_RANGE.min,
          CHRISTMAS_SPEED_RANGE.max
        ),
        opacity: Number(
          clampNumber(
            rawSnow.opacity,
            base.effects.snowfall.opacity,
            CHRISTMAS_OPACITY_RANGE.min,
            CHRISTMAS_OPACITY_RANGE.max
          ).toFixed(2)
        ),
        style: snowStyle,
      },
      headerDecoration: toBool(rawEffects.headerDecoration, base.effects.headerDecoration),
      goldSparkles: toBool(rawEffects.goldSparkles, base.effects.goldSparkles),
      homepageDecorations: toBool(rawEffects.homepageDecorations, base.effects.homepageDecorations),
      productBadges: toBool(rawEffects.productBadges, base.effects.productBadges),
      promoBanner: toBool(rawEffects.promoBanner, base.effects.promoBanner),
      greetingBar: toBool(rawEffects.greetingBar, base.effects.greetingBar),
    },
    placements: {
      announcementBar: toBool(rawPlacements.announcementBar, base.placements.announcementBar),
      header: toBool(rawPlacements.header, base.placements.header),
      hero: toBool(rawPlacements.hero, base.placements.hero),
      homepageSections: toBool(rawPlacements.homepageSections, base.placements.homepageSections),
      productCards: toBool(rawPlacements.productCards, base.placements.productCards),
      productDetail: toBool(rawPlacements.productDetail, base.placements.productDetail),
      promoBanner: toBool(rawPlacements.promoBanner, base.placements.promoBanner),
      footer: toBool(rawPlacements.footer, base.placements.footer),
    },
    devices: {
      desktop: toBool(rawDevices.desktop, base.devices.desktop),
      tablet: toBool(rawDevices.tablet, base.devices.tablet),
      mobile: toBool(rawDevices.mobile, base.devices.mobile),
    },
    content: {
      ar: {
        greetingTitle: cleanText(rawAr.greetingTitle, base.content.ar.greetingTitle, 80),
        greetingMessage: cleanText(rawAr.greetingMessage, base.content.ar.greetingMessage, 180),
        announcementText: cleanText(rawAr.announcementText, base.content.ar.announcementText, 120),
        bannerTitle: cleanText(rawAr.bannerTitle, base.content.ar.bannerTitle, 100),
        bannerSubtitle: cleanText(rawAr.bannerSubtitle, base.content.ar.bannerSubtitle, 200),
        bannerCtaLabel: cleanText(rawAr.bannerCtaLabel, base.content.ar.bannerCtaLabel, 40),
        defaultBadgeLabel: cleanText(rawAr.defaultBadgeLabel, base.content.ar.defaultBadgeLabel, 36),
      },
      en: {
        greetingTitle: cleanText(rawEn.greetingTitle, base.content.en.greetingTitle, 80),
        greetingMessage: cleanText(rawEn.greetingMessage, base.content.en.greetingMessage, 180),
        announcementText: cleanText(rawEn.announcementText, base.content.en.announcementText, 120),
        bannerTitle: cleanText(rawEn.bannerTitle, base.content.en.bannerTitle, 100),
        bannerSubtitle: cleanText(rawEn.bannerSubtitle, base.content.en.bannerSubtitle, 200),
        bannerCtaLabel: cleanText(rawEn.bannerCtaLabel, base.content.en.bannerCtaLabel, 40),
        defaultBadgeLabel: cleanText(rawEn.defaultBadgeLabel, base.content.en.defaultBadgeLabel, 36),
      },
      bannerImageUrl: sanitizeSafeUrl(rawContent.bannerImageUrl, ''),
      bannerCtaUrl: sanitizeSafeUrl(rawContent.bannerCtaUrl, '/all-products') || '/all-products',
    },
    productBadges: normalizeChristmasBadges(input.productBadges),
    snow: sanitizeSnowConfigV2(input.snow, rawSnow, base.snow!),
  };

  if (options.preserveMetadata) {
    config.updatedAt = typeof input.updatedAt === 'string' ? input.updatedAt : null;
    config.publishedAt = typeof input.publishedAt === 'string' ? input.publishedAt : null;
    config.unpublishedAt = typeof input.unpublishedAt === 'string' ? input.unpublishedAt : null;
    config.updatedBy = typeof input.updatedBy === 'string' ? input.updatedBy : null;
    config.publishedBy = typeof input.publishedBy === 'string' ? input.publishedBy : null;
    config.unpublishedBy = typeof input.unpublishedBy === 'string' ? input.unpublishedBy : null;
  }

  return config;
}

export function validateChristmasDates(
  startAt: string | null,
  endAt: string | null
): { valid: boolean; reason?: string } {
  const hasStart = startAt !== null && startAt !== '';
  const hasEnd = endAt !== null && endAt !== '';

  if (!hasStart && !hasEnd) {
    return { valid: true };
  }

  const startMs = hasStart ? parseDateMs(startAt) : null;
  const endMs = hasEnd ? parseDateMs(endAt) : null;

  if (hasStart && startMs === null) {
    return { valid: false, reason: 'INVALID_START_DATE' };
  }
  if (hasEnd && endMs === null) {
    return { valid: false, reason: 'INVALID_END_DATE' };
  }
  if (startMs !== null && endMs !== null && startMs >= endMs) {
    return { valid: false, reason: 'START_AFTER_OR_EQUAL_END' };
  }
  return { valid: true };
}

/**
 * Evaluates server-authoritative status in Africa/Cairo semantics (instant epoch comparison
 * with ISO timezone offsets; malformed dates fail closed as 'invalid').
 */
export function evaluateChristmasThemeState(
  rawConfig: unknown,
  nowMs: number = Date.now()
): {
  status: ChristmasThemeStatus;
  isActive: boolean;
  isVisible: boolean;
  config: ChristmasThemeConfig;
} {
  if (!rawConfig || typeof rawConfig !== 'object') {
    return {
      status: 'disabled',
      isActive: false,
      isVisible: false,
      config: structuredClone(INITIAL_CHRISTMAS_THEME),
    };
  }

  const config = sanitizeChristmasThemeConfig(rawConfig, { preserveMetadata: true });

  if (config.unpublished === true) {
    return { status: 'unpublished', isActive: false, isVisible: false, config };
  }

  if (config.enabled !== true) {
    return { status: 'disabled', isActive: false, isVisible: false, config };
  }

  const dateValidation = validateChristmasDates(config.startAt, config.endAt);
  if (!dateValidation.valid) {
    return { status: 'invalid', isActive: false, isVisible: false, config };
  }

  const startMs = parseDateMs(config.startAt);
  const endMs = parseDateMs(config.endAt);

  if (startMs !== null && nowMs < startMs) {
    return { status: 'scheduled', isActive: false, isVisible: false, config };
  }
  if (endMs !== null && nowMs >= endMs) {
    return { status: 'expired', isActive: false, isVisible: false, config };
  }

  const anyDeviceEnabled =
    config.devices.desktop || config.devices.tablet || config.devices.mobile;

  return {
    status: 'active',
    isActive: true,
    isVisible: anyDeviceEnabled,
    config,
  };
}

/**
 * Strict public payload projection — never exposes drafts, admin emails, or internal metadata.
 */
export function buildPublicChristmasPayload(
  rawPublished: unknown,
  nowMs: number = Date.now()
) {
  const evaluated = evaluateChristmasThemeState(rawPublished, nowMs);
  if (!evaluated.isVisible) {
    return {
      enabled: false,
      isVisible: false,
      status: evaluated.status,
      timezone: CHRISTMAS_THEME_TIMEZONE,
      startAt: evaluated.config.startAt,
      endAt: evaluated.config.endAt,
    };
  }

  const c = evaluated.config;
  return {
    enabled: true,
    isVisible: true,
    status: 'active' as const,
    timezone: CHRISTMAS_THEME_TIMEZONE,
    startAt: c.startAt,
    endAt: c.endAt,
    appearance: c.appearance,
    effects: c.effects,
    placements: c.placements,
    devices: c.devices,
    content: c.content,
    productBadges: c.productBadges,
    snow: c.snow,
  };
}

export function resolveChristmasBadgeForProduct(
  publicPayload: ReturnType<typeof buildPublicChristmasPayload> | null | undefined,
  productId: string,
  locale: 'ar' | 'en',
  location: 'card' | 'detail'
): { label: string; tone: 'berry' | 'pine' | 'gold' } | null {
  if (!publicPayload || !publicPayload.enabled || !publicPayload.isVisible) return null;
  if (!('effects' in publicPayload) || !publicPayload.effects?.productBadges) return null;
  if (location === 'card' && !publicPayload.placements?.productCards) return null;
  if (location === 'detail' && !publicPayload.placements?.productDetail) return null;

  const badge = publicPayload.productBadges?.find(
    (item) => item && item.productId === String(productId)
  );
  if (!badge) return null;

  return {
    label: locale === 'en' ? badge.labelEn : badge.labelAr,
    tone: badge.tone,
  };
}

/* --------------------------------------------------------------------------
 * Lightweight in-memory server cache (invalidated on admin mutations)
 * -------------------------------------------------------------------------- */
let cachedPublished: unknown = undefined;
let cachedAt = 0;
const CACHE_TTL_MS = 15_000;

export function invalidateChristmasThemeCache(): void {
  cachedPublished = undefined;
  cachedAt = 0;
}

export async function getPublishedChristmasTheme(
  bypassCache = false,
  nowMs: number = Date.now()
) {
  if (!bypassCache && cachedPublished !== undefined && nowMs - cachedAt < CACHE_TTL_MS) {
    return buildPublicChristmasPayload(cachedPublished, nowMs);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${CHRISTMAS_THEME_RTDB_BASE}/settings/christmasTheme/published.json`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return buildPublicChristmasPayload(null, nowMs);
    }

    const data = await res.json();
    cachedPublished = data ?? null;
    cachedAt = nowMs;
    return buildPublicChristmasPayload(cachedPublished, nowMs);
  } catch {
    // Strictly fail closed on network/timeout/JSON errors
    return buildPublicChristmasPayload(null, nowMs);
  }
}
