/**
 * Dandy Christmas — Winter Rose 2.0 Snow Engine Controller
 * Integrates locally vendored MIT @fluritheme/falling-snow v1.0.0 with Dandy's
 * server-validated settings/christmasTheme schema, device profiles, approved
 * surface identifiers, and safe lifecycle cleanup.
 */
import {
  createFallingSnow,
  type FallingSnowController,
  type FallingSnowState,
} from './vendor/fluritheme-falling-snow';
import { attachSnowInteractions } from './christmas-snow-interactions';
import type { ChristmasSnowConfigV2, ChristmasThemeConfig } from '../utils/christmas-theme-server';

type DeviceTier = 'desktop' | 'tablet' | 'mobile';
type SurfaceKey =
  | 'header'
  | 'hero'
  | 'productCards'
  | 'sectionHeadings'
  | 'promoBanner'
  | 'footer';

const SURFACE_SELECTORS: Record<SurfaceKey, string[]> = {
  header: ['[data-christmas-snow-surface="header"]', 'header.dandy-header'],
  hero: ['[data-christmas-snow-surface="hero"]', '.dandy-hero-carousel', '.dandy-hero'],
  productCards: ['[data-christmas-snow-surface="product-card"]', 'article.dandy-pcard'],
  sectionHeadings: ['[data-christmas-snow-surface="heading"]', '.dandy-section-header'],
  promoBanner: ['[data-christmas-snow-surface="promo-banner"]', '.ct-promo-banner__inner'],
  footer: ['[data-christmas-snow-surface="footer"]', 'footer.dandy-footer'],
};

const HARD_CAPS: Record<DeviceTier, number> = {
  desktop: 48,
  tablet: 28,
  mobile: 16,
};

const SURFACE_ATTR_TO_KEY: Record<string, SurfaceKey> = {
  header: 'header',
  hero: 'hero',
  'product-card': 'productCards',
  heading: 'sectionHeadings',
  'promo-banner': 'promoBanner',
  footer: 'footer',
};

function getViewportTier(): DeviceTier {
  const w = window.innerWidth || 1280;
  if (w <= 767) return 'mobile';
  if (w <= 1024) return 'tablet';
  return 'desktop';
}

function buildFallbackSnowV2(cfg: Partial<ChristmasThemeConfig>): ChristmasSnowConfigV2 {
  const legacy = cfg.effects?.snowfall;
  return {
    enabled: legacy?.enabled ?? true,
    preset: 'winter-store',
    fall: {
      amount: 1,
      size: 1,
      speed: legacy?.speed ? Math.max(0.4, Math.min(1.6, legacy.speed / 5.5)) : 0.95,
      windStrength: 0.28,
      windDirection: 'auto',
      opacity: legacy?.opacity ?? 0.82,
      style: legacy?.style === 'dots' ? 'soft' : legacy?.style === 'flakes' ? 'crystal' : 'mixed',
      depthVariation: true,
    },
    accumulation: {
      enabled: true,
      depth: 10,
      speed: 1,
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
      desktop: {
        enabled: cfg.devices?.desktop !== false,
        maxFlakes: Math.min(HARD_CAPS.desktop, legacy?.densityDesktop ?? 34),
        accumulation: true,
        depth: 10,
        interactive: true,
      },
      tablet: {
        enabled: cfg.devices?.tablet !== false,
        maxFlakes: Math.min(HARD_CAPS.tablet, legacy?.densityTablet ?? 20),
        accumulation: true,
        depth: 8,
        interactive: true,
      },
      mobile: {
        enabled: cfg.devices?.mobile !== false,
        maxFlakes: Math.min(HARD_CAPS.mobile, legacy?.densityMobile ?? 12),
        accumulation: true,
        depth: 6,
        interactive: true,
      },
    },
    performance: {
      adaptive: true,
      respectReducedMotion: true,
      pauseWhenHidden: true,
      maxFps: 60,
    },
  };
}

function resolveWind(strength: number, direction: 'auto' | 'left' | 'right'): number {
  const s = Math.max(0, Math.min(0.9, Number(strength) || 0));
  if (direction === 'left') return -s;
  if (direction === 'right') return s;
  return s * 0.4; // gentle natural drift with sinusoidal sway
}

function buildSurfaceSelectorString(snow: ChristmasSnowConfigV2, cfg: Partial<ChristmasThemeConfig>): string {
  const parts: string[] = [];
  const placements = cfg.placements;
  if (snow.surfaces.header.enabled && placements?.header !== false) {
    parts.push(...SURFACE_SELECTORS.header);
  }
  if (snow.surfaces.hero.enabled && placements?.hero !== false) {
    parts.push(...SURFACE_SELECTORS.hero);
  }
  if (snow.surfaces.productCards.enabled && placements?.productCards !== false) {
    parts.push(...SURFACE_SELECTORS.productCards);
  }
  if (snow.surfaces.sectionHeadings.enabled && placements?.homepageSections !== false) {
    parts.push(...SURFACE_SELECTORS.sectionHeadings);
  }
  if (snow.surfaces.promoBanner.enabled && placements?.promoBanner !== false) {
    parts.push(...SURFACE_SELECTORS.promoBanner);
  }
  if (snow.surfaces.footer.enabled && placements?.footer !== false) {
    parts.push(...SURFACE_SELECTORS.footer);
  }
  return parts.join(', ');
}

function resolveSurfaceKeyForElement(el: HTMLElement): SurfaceKey | null {
  const attr = el.getAttribute('data-christmas-snow-surface');
  if (attr && SURFACE_ATTR_TO_KEY[attr]) return SURFACE_ATTR_TO_KEY[attr];
  if (el.matches('header.dandy-header')) return 'header';
  if (el.matches('.dandy-hero-carousel, .dandy-hero')) return 'hero';
  if (el.matches('article.dandy-pcard')) return 'productCards';
  if (el.matches('.dandy-section-header')) return 'sectionHeadings';
  if (el.matches('.ct-promo-banner__inner')) return 'promoBanner';
  if (el.matches('footer.dandy-footer')) return 'footer';
  return null;
}

class DandySnowRuntime {
  private engine: FallingSnowController | null = null;
  private interactions: ReturnType<typeof attachSnowInteractions> | null = null;
  private lastConfig: Partial<ChristmasThemeConfig> | null = null;
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;
  private resizeBound = false;

  private getEffectiveConfig(cfg: Partial<ChristmasThemeConfig>) {
    const snow = cfg.snow ?? buildFallbackSnowV2(cfg);
    const tier = getViewportTier();
    const deviceGlobalEnabled = cfg.devices ? cfg.devices[tier] !== false : true;
    const dev = snow.devices[tier];
    const maxFlakes = Math.max(0, Math.min(HARD_CAPS[tier], Math.round(dev.maxFlakes)));
    const active =
      Boolean(cfg.enabled) &&
      Boolean(snow.enabled) &&
      deviceGlobalEnabled &&
      dev.enabled &&
      maxFlakes > 0;

    const surfaceSelector = buildSurfaceSelectorString(snow, cfg);
    const canSettle =
      snow.accumulation.enabled && dev.accumulation && (surfaceSelector.length > 0 || snow.accumulation.ground);

    const depthResolver = (el: HTMLElement): number => {
      const key = resolveSurfaceKeyForElement(el);
      if (!key) return Math.min(dev.depth, snow.accumulation.depth);
      const surf = snow.surfaces[key];
      if (!surf || !surf.enabled) return 0;
      const globalFactor = snow.accumulation.depth > 0 ? Math.min(1.4, snow.accumulation.depth / 10) : 0;
      return Math.min(dev.depth + 4, Math.max(0, Math.round(surf.depth * globalFactor)));
    };

    return {
      active,
      snow,
      dev,
      tier,
      maxFlakes,
      surfaceSelector: surfaceSelector || '[data-christmas-snow-surface="__none__"]',
      canSettle,
      depthResolver,
    };
  }

  apply(cfg: Partial<ChristmasThemeConfig> | null, isPreview = false) {
    if (!cfg || cfg.enabled !== true || ((cfg as any).isVisible === false && !isPreview)) {
      this.destroy();
      return;
    }

    this.lastConfig = cfg;
    const eff = this.getEffectiveConfig(cfg);
    if (!eff.active) {
      this.destroy();
      return;
    }

    const { snow, dev } = eff;
    const opts = {
      amount: snow.fall.amount,
      size: snow.fall.size,
      speed: snow.fall.speed,
      wind: resolveWind(snow.fall.windStrength, snow.fall.windDirection),
      windDrift: snow.fall.windDirection === 'auto',
      style: snow.fall.style,
      color: '#ffffff',
      opacity: snow.fall.opacity,
      depthVariation: snow.fall.depthVariation,
      maxFlakes: eff.maxFlakes,
      settle: eff.canSettle,
      surfaces: eff.surfaceSelector,
      surfaceLimit: eff.tier === 'mobile' ? 12 : eff.tier === 'tablet' ? 20 : 28,
      depth: Math.min(dev.depth, snow.accumulation.depth),
      depthResolver: eff.depthResolver,
      accumulationSpeed: snow.accumulation.speed,
      ground: eff.canSettle && snow.accumulation.ground,
      melt: snow.accumulation.meltSeconds,
      autoClearSeconds: snow.accumulation.autoClearSeconds,
      interactive: snow.interactions.enabled && dev.interactive,
      cursorStir: snow.interactions.cursorStir,
      brushOff: snow.interactions.brushOff,
      touchBrush: snow.interactions.touchBrush,
      interactionRadius: snow.interactions.interactionRadius,
      respectReducedMotion: snow.performance.respectReducedMotion,
      pauseWhenHidden: snow.performance.pauseWhenHidden,
      adaptive: snow.performance.adaptive,
      maxFPS: snow.performance.maxFps,
      zIndex: 91,
    };

    if (!this.engine) {
      this.engine = createFallingSnow(opts);
      this.interactions = attachSnowInteractions({
        enabled: snow.interactions.enabled && dev.interactive,
        clickGust: snow.interactions.clickGust,
        clickBurst: snow.interactions.clickBurst,
        burstIntensity: snow.interactions.burstIntensity,
        onGust: (strength) => this.engine?.gust(strength),
        onBurst: (x, y, strength) => this.engine?.burstAt(x, y, strength),
      });
      if (!this.resizeBound) {
        window.addEventListener('resize', this.handleResize, { passive: true });
        this.resizeBound = true;
      }
    } else {
      this.engine.update(opts);
      this.interactions?.update({
        enabled: snow.interactions.enabled && dev.interactive,
        clickGust: snow.interactions.clickGust,
        clickBurst: snow.interactions.clickBurst,
        burstIntensity: snow.interactions.burstIntensity,
      });
    }

    document.documentElement.setAttribute(
      'data-ct-snow-engine',
      this.engine.getState().reducedMotion ? 'reduced' : 'canvas-v2'
    );
  }

  private handleResize = () => {
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      if (this.lastConfig) this.apply(this.lastConfig, true);
    }, 260);
  };

  clearAccumulation() {
    this.engine?.clear();
  }

  triggerGust(strength = 1) {
    this.engine?.gust(strength);
  }

  getState(): FallingSnowState | null {
    return this.engine ? this.engine.getState() : null;
  }

  destroy() {
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }
    this.interactions?.destroy();
    this.interactions = null;
    this.engine?.destroy();
    this.engine = null;
    document.documentElement.removeAttribute('data-ct-snow-engine');
  }
}

const singleton = new DandySnowRuntime();

declare global {
  interface Window {
    __DANDY_CHRISTMAS_SNOW__?: DandySnowRuntime;
    __CHRISTMAS_THEME_CONFIG?: Partial<ChristmasThemeConfig>;
    __CHRISTMAS_THEME_ACTIVE_PREVIEW?: Partial<ChristmasThemeConfig>;
  }
}

export function initDandyChristmasSnow(): DandySnowRuntime {
  window.__DANDY_CHRISTMAS_SNOW__ = singleton;

  const isPreview =
    new URLSearchParams(window.location.search).get('christmas_preview') === '1';

  const initialCfg = window.__CHRISTMAS_THEME_ACTIVE_PREVIEW || window.__CHRISTMAS_THEME_CONFIG;
  if (initialCfg && initialCfg.enabled) {
    singleton.apply(initialCfg, isPreview);
  }

  window.addEventListener('dandy:christmas-theme-updated', ((ev: CustomEvent) => {
    const detail = ev.detail || {};
    singleton.apply(detail.config ?? null, Boolean(detail.isPreview));
  }) as EventListener);

  window.addEventListener('dandy:christmas-snow-clear', () => {
    singleton.clearAccumulation();
  });

  window.addEventListener('dandy:christmas-snow-gust', ((ev: CustomEvent) => {
    singleton.triggerGust(ev.detail?.strength ?? 1);
  }) as EventListener);

  return singleton;
}
