/**
 * DANDY COSMETICS — HOMEPAGE CLIENT INTERACTIVITY & ADMIN STUDIO LIVE BRIDGE
 * Handles Hero carousel controls, FAQ accordion toggling, and full Admin Studio
 * postMessage synchronization (`STUDIO_PREVIEW_READY`, `STUDIO_SECTION_CLICKED`,
 * `STUDIO_UPDATE_STATE`, `STUDIO_SELECT_SECTION`, `STUDIO_SET_MODE`, `STUDIO_RELOAD`).
 */

import { EN_HOMEPAGE_STUDIO_OVERLAY } from '../i18n/content/en/homepage-studio';
import { resolveLocalizedHomepageStudioState } from '../i18n/content/adapters';
import type { Product } from '../utils/products';
import type { CampaignPricingResult } from '../utils/pink-friday-server';
import { getIconSvg } from './icons';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatEgpPrice,
  resolveProductCardViewModel,
} from './product-card';
import {
  DEFAULT_LOGO_URL,
  resolveEffectiveCompactLogoUrl,
  resolveEffectiveLogoAlt,
  sanitizeSiteBrandingLogo,
} from '../utils/site-branding';
import {
  DEFAULT_HERO_SLIDE,
  DEFAULT_HERO_SLIDE_EN,
  DEFAULT_PROMO_BANNER,
  buildHeroStyleVars,
  getHeroZoomScaleCss,
  localizeInternalStoreHref,
  mergeStudioPreviewState,
  resolveBentoConfig,
  resolveBotanicalConfig,
  resolveBlogSectionMeta,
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
  sanitizeHeroHighlights,
  sanitizeHeroInfoItems,
  resolveTrustItems,
  resolveTrustSectionMeta,
  resolveVideoMedia,
  sanitizeMediaUrl,
  sanitizeNavHref,
  selectProductsForStudioSection,
  type CustomSection,
  type HomepageStudioState,
} from './homepage-studio';

function getRuntimeLocale(): 'ar' | 'en' {
  if (typeof document !== 'undefined') {
    const lang = (document.documentElement.getAttribute('lang') || '').trim().toLowerCase();
    if (lang.startsWith('en')) return 'en';
  }
  if (typeof window !== 'undefined') {
    const p = (window.location.pathname || '/').toLowerCase();
    if (p === '/en' || p.startsWith('/en/')) return 'en';
  }
  return 'ar';
}

interface StudioPreviewArticleItem {
  title: string;
  category: string;
  excerpt: string;
  dateLabel: string;
  href: string;
  image: string;
}

interface StudioBootstrapPayload {
  state: HomepageStudioState;
  rawState?: HomepageStudioState;
  products: Product[];
  articles?: StudioPreviewArticleItem[];
  pinkFridayPricingMap?: Record<string, CampaignPricingResult | null>;
  showPinkFriday?: boolean;
}

const SECTION_LABELS_AR: Record<string, string> = {
  hero: 'بانر الهيرو الرئيسي',
  trust: 'شريط المزايا والثقة',
  offers: 'العروض الخاصة',
  categories: 'التصنيفات والمجموعات',
  promo: 'البانر الترويجي التحريري',
  newArrivals: 'أحدث المنتجات',
  blog: 'مدونة العناية والجمال',
  reviews: 'آراء وتجارب العميلات',
  'pink-friday': 'حملة Pink Friday',
};

const SECTION_LABELS_EN: Record<string, string> = {
  hero: 'Hero Banner',
  trust: 'Trust Highlights',
  offers: 'Special Offers',
  categories: 'Shop by Category',
  promo: 'Editorial Promo Banner',
  newArrivals: 'New Arrivals',
  blog: 'Beauty & Care Journal',
  reviews: 'Customer Reviews',
  'pink-friday': 'Pink Friday Campaign',
};

let heroTimer: number | null = null;
let heroPausedByHover = false;
let heroPausedByFocus = false;
let currentHeroIndex = 0;
let currentMode: 'edit' | 'preview' = 'edit';
let activeSelectedSectionId = 'hero';
let studioBootstrap: StudioBootstrapPayload | null = null;
let rawCurrentState: HomepageStudioState | null = null;
let currentState: HomepageStudioState | null = null;
let initialized = false;

function escapeHtml(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function clearHeroTimer(): void {
  if (heroTimer !== null) {
    window.clearTimeout(heroTimer);
    heroTimer = null;
  }
}

interface CollageExtraMeta {
  alt2?: string;
  alt3?: string;
  fit2?: string;
  fit3?: string;
  fx2?: string;
  fy2?: string;
  fx3?: string;
  fy3?: string;
  scale2?: string;
  scale3?: string;
}

function clampCollageNumber(raw: string | undefined, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function renderCollageExtras(
  heroSection: Element,
  img2: string,
  img3: string,
  altText: string,
  activeTemplate: string,
  meta?: CollageExtraMeta
): void {
  const extras = heroSection.querySelector<HTMLElement>('[data-hero-collage-extras]');
  if (!extras) return;
  const supportsCollage =
    activeTemplate === 'editorial-collage' || activeTemplate === 'premium-bento-campaign';

  const items = [
    img2
      ? {
          src: img2,
          fallback: '/assets/images/hero/hero-2.jpg',
          alt: (meta?.alt2 || '').trim() || altText,
          fit: meta?.fit2 === 'contain' ? 'contain' : 'cover',
          fx: clampCollageNumber(meta?.fx2, 0, 100, 50),
          fy: clampCollageNumber(meta?.fy2, 0, 100, 50),
          scale: clampCollageNumber(meta?.scale2, 75, 135, 100),
        }
      : null,
    img3
      ? {
          src: img3,
          fallback: '/assets/images/hero/hero-3.jpg',
          alt: (meta?.alt3 || '').trim() || altText,
          fit: meta?.fit3 === 'contain' ? 'contain' : 'cover',
          fx: clampCollageNumber(meta?.fx3, 0, 100, 50),
          fy: clampCollageNumber(meta?.fy3, 0, 100, 50),
          scale: clampCollageNumber(meta?.scale3, 75, 135, 100),
        }
      : null,
  ].filter(
    (
      x
    ): x is {
      src: string;
      fallback: string;
      alt: string;
      fit: string;
      fx: number;
      fy: number;
      scale: number;
    } => Boolean(x)
  );

  if (items.length === 0 || !supportsCollage) {
    extras.setAttribute('hidden', '');
    extras.innerHTML = '';
    heroSection.removeAttribute('data-has-collage');
    heroSection.removeAttribute('data-collage-count');
    return;
  }

  heroSection.setAttribute('data-has-collage', 'true');
  heroSection.setAttribute('data-collage-count', String(items.length));
  extras.removeAttribute('hidden');
  extras.innerHTML = items
    .map(
      (item, idx) => `
        <figure class="dandy-hero-collage-item" data-collage-slot="${idx + 2}" style="--ci-fit:${item.fit};--ci-pos:${item.fx}% ${item.fy}%;--ci-scale:${(item.scale / 100).toFixed(2)};">
          <img
            src="${escapeHtml(item.src)}"
            alt="${escapeHtml(item.alt)}"
            width="640"
            height="480"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            onerror="this.onerror=null;this.src='${item.fallback}';"
          />
        </figure>
      `
    )
    .join('');
}

function renderHeroInfoRail(
  heroSection: Element,
  rawJson: string,
  activeTemplate: string
): void {
  const railEl = heroSection.querySelector<HTMLElement>('[data-hero-info-rail]');
  if (!railEl) return;
  const enabled = heroSection.getAttribute('data-bot-rail') === 'on';
  if (activeTemplate !== 'botanical-product-editorial' || !enabled || !rawJson) {
    railEl.setAttribute('hidden', '');
    railEl.innerHTML = '';
    heroSection.removeAttribute('data-has-info-rail');
    return;
  }
  let parsed: unknown = [];
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    parsed = [];
  }
  const items = sanitizeHeroInfoItems(parsed);
  if (items.length === 0) {
    railEl.setAttribute('hidden', '');
    railEl.innerHTML = '';
    heroSection.removeAttribute('data-has-info-rail');
    return;
  }
  heroSection.setAttribute('data-has-info-rail', 'true');
  railEl.removeAttribute('hidden');
  railEl.innerHTML = items
    .map(
      (item) => `
        <div class="dandy-hero-info-item">
          <dt class="dandy-hero-info-label">${escapeHtml(item.label)}</dt>
          <dd class="dandy-hero-info-value">${escapeHtml(item.value)}</dd>
        </div>
      `
    )
    .join('');
}

function renderHeroHighlights(
  heroSection: Element,
  rawJson: string,
  activeTemplate: string
): void {
  const hlEl = heroSection.querySelector<HTMLElement>('[data-hero-highlights]');
  if (!hlEl) return;
  const enabled = heroSection.getAttribute('data-bento-highlights') === 'on';
  if (activeTemplate !== 'premium-bento-campaign' || !enabled || !rawJson) {
    hlEl.setAttribute('hidden', '');
    hlEl.innerHTML = '';
    heroSection.removeAttribute('data-has-highlights');
    return;
  }
  let parsed: unknown = [];
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    parsed = [];
  }
  const items = sanitizeHeroHighlights(parsed);
  if (items.length === 0) {
    hlEl.setAttribute('hidden', '');
    hlEl.innerHTML = '';
    heroSection.removeAttribute('data-has-highlights');
    return;
  }
  heroSection.setAttribute('data-has-highlights', 'true');
  hlEl.removeAttribute('hidden');
  hlEl.innerHTML = items
    .map(
      (item) => `
        <div class="dandy-hero-highlight-item">
          <span class="dandy-hero-highlight-value">${escapeHtml(item.value)}</span>
          <span class="dandy-hero-highlight-label">${escapeHtml(item.label)}</span>
          ${item.description ? `<span class="dandy-hero-highlight-desc">${escapeHtml(item.description)}</span>` : ''}
        </div>
      `
    )
    .join('');
}

function applyHeroSlideActive(carousel: HTMLElement, nextIndex: number): void {
  const slides = Array.from(carousel.querySelectorAll<HTMLElement>('[data-hero-slide]'));
  const dots = Array.from(carousel.querySelectorAll<HTMLElement>('[data-hero-dot]'));
  if (slides.length === 0) return;

  const safeIndex = ((nextIndex % slides.length) + slides.length) % slides.length;
  currentHeroIndex = safeIndex;
  carousel.setAttribute('data-active-index', String(safeIndex));

  slides.forEach((slideEl, idx) => {
    const isActive = idx === safeIndex;
    slideEl.classList.toggle('is-active', isActive);
    slideEl.setAttribute('aria-hidden', isActive ? 'false' : 'true');
  });

  dots.forEach((dotEl, idx) => {
    const isActive = idx === safeIndex;
    dotEl.classList.toggle('is-active', isActive);
    dotEl.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  // Sync hero copy, CTAs, badge, eyebrow, collage extras, and per-slide template override
  const activeSlideEl = slides[safeIndex];
  const heroSection = carousel.closest<HTMLElement>('[data-studio-section="hero"]');
  if (heroSection && activeSlideEl) {
    const nextTitle = activeSlideEl.getAttribute('data-title');
    const nextSub = activeSlideEl.getAttribute('data-subtitle');
    const nextEyebrow = activeSlideEl.getAttribute('data-eyebrow') || '';
    const nextBadge = activeSlideEl.getAttribute('data-badge') || '';
    const nextBtn = activeSlideEl.getAttribute('data-button-text');
    const nextLink = activeSlideEl.getAttribute('data-link');
    const nextSecLabel = activeSlideEl.getAttribute('data-secondary-label') || '';
    const nextSecHref = activeSlideEl.getAttribute('data-secondary-href') || '';
    const slideCustomTpl = resolveOptionalHeroTemplate(
      activeSlideEl.getAttribute('data-custom-template')
    );
    const globalTpl = resolveHeroTemplate(heroSection.getAttribute('data-hero-global-template'));
    const nextTemplate = slideCustomTpl || globalTpl;
    const prevTemplate = heroSection.getAttribute('data-hero-template') || '';

    if (prevTemplate !== nextTemplate) {
      heroSection.setAttribute('data-hero-template', nextTemplate);
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    }

    const slideCustomMobTpl = resolveOptionalHeroMobileTemplate(
      activeSlideEl.getAttribute('data-custom-mobile-template')
    );
    const globalMobTpl = resolveHeroMobileTemplate(
      heroSection.getAttribute('data-hero-mobile-global-template')
    );
    const nextMobTpl = slideCustomMobTpl || globalMobTpl;
    const prevMobTpl = heroSection.getAttribute('data-hero-mobile-template') || '';
    if (prevMobTpl !== nextMobTpl) {
      heroSection.setAttribute('data-hero-mobile-template', nextMobTpl);
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    }

    const slideObjectFit = activeSlideEl.getAttribute('data-object-fit') || '';
    const globalObjectFit = heroSection.getAttribute('data-hero-global-object-fit') || '';
    if (slideObjectFit === 'cover' || slideObjectFit === 'contain') {
      heroSection.setAttribute('data-hero-object-fit', slideObjectFit);
    } else if (globalObjectFit === 'cover' || globalObjectFit === 'contain') {
      heroSection.setAttribute('data-hero-object-fit', globalObjectFit);
    }

    const badgeEl = heroSection.querySelector<HTMLElement>('[data-hero-badge]');
    const kickerEl = heroSection.querySelector<HTMLElement>('[data-hero-kicker]');
    const titleEl = heroSection.querySelector<HTMLElement>('[data-hero-title]');
    const subEl = heroSection.querySelector<HTMLElement>('[data-hero-subtitle]');
    const actionsEl = heroSection.querySelector<HTMLElement>('[data-hero-actions], .dandy-hero-actions');
    const ctaEl = heroSection.querySelector<HTMLAnchorElement>('[data-hero-cta]');
    const ctaLabelEl = heroSection.querySelector<HTMLElement>('[data-hero-cta-label]');
    const secCtaEl = heroSection.querySelector<HTMLAnchorElement>('[data-hero-secondary-cta]');
    const secCtaLabelEl = heroSection.querySelector<HTMLElement>('[data-hero-secondary-label]');

    const showPrimaryAttr = activeSlideEl.getAttribute('data-show-primary-cta');
    const primaryVariant = resolveHeroCtaVariant(
      activeSlideEl.getAttribute('data-primary-cta-variant'),
      'filled'
    );
    const primaryColor = resolveHeroCtaColor(
      activeSlideEl.getAttribute('data-primary-cta-color'),
      'deep-rose'
    );
    const showSecondaryAttr = activeSlideEl.getAttribute('data-show-secondary-cta');
    const secondaryVariant = resolveHeroCtaVariant(
      activeSlideEl.getAttribute('data-secondary-cta-variant'),
      'outline'
    );
    const secondaryColor = resolveHeroCtaColor(
      activeSlideEl.getAttribute('data-secondary-cta-color'),
      'deep-rose'
    );

    if (badgeEl) {
      if (nextBadge) {
        badgeEl.textContent = nextBadge;
        badgeEl.removeAttribute('hidden');
      } else {
        badgeEl.textContent = '';
        badgeEl.setAttribute('hidden', '');
      }
    }
    const nextMobTitle = activeSlideEl.getAttribute('data-mobile-title') || '';
    const nextMobSub = activeSlideEl.getAttribute('data-mobile-subtitle') || '';
    const nextMobEyebrow = activeSlideEl.getAttribute('data-mobile-eyebrow') || '';

    if (kickerEl) {
      const defKicker = kickerEl.getAttribute('data-default-kicker') || '';
      const kDesk = kickerEl.querySelector<HTMLElement>('[data-hero-kicker-desktop]');
      const kMob = kickerEl.querySelector<HTMLElement>('[data-hero-kicker-mobile]');
      if (kDesk) kDesk.textContent = nextEyebrow || defKicker;
      else kickerEl.textContent = nextEyebrow || defKicker;
      if (kMob) kMob.textContent = nextMobEyebrow;
      if (nextMobEyebrow) heroSection.setAttribute('data-has-mob-eyebrow', 'true');
      else heroSection.removeAttribute('data-has-mob-eyebrow');
    }
    if (titleEl && nextTitle) {
      const tDesk = titleEl.querySelector<HTMLElement>('[data-hero-title-desktop]');
      const tMob = titleEl.querySelector<HTMLElement>('[data-hero-title-mobile]');
      if (tDesk) tDesk.textContent = nextTitle;
      else titleEl.textContent = nextTitle;
      if (tMob) tMob.textContent = nextMobTitle;
      if (nextMobTitle) heroSection.setAttribute('data-has-mob-title', 'true');
      else heroSection.removeAttribute('data-has-mob-title');
    }
    if (subEl && nextSub) {
      const sDesk = subEl.querySelector<HTMLElement>('[data-hero-subtitle-desktop]');
      const sMob = subEl.querySelector<HTMLElement>('[data-hero-subtitle-mobile]');
      if (sDesk) sDesk.textContent = nextSub;
      else subEl.textContent = nextSub;
      if (sMob) sMob.textContent = nextMobSub;
      if (nextMobSub) heroSection.setAttribute('data-has-mob-subtitle', 'true');
      else heroSection.removeAttribute('data-has-mob-subtitle');
    }

    const resolvedPrimaryText = (nextBtn || ctaLabelEl?.textContent || '').trim();
    const isPrimaryVisible = showPrimaryAttr !== 'false' && Boolean(resolvedPrimaryText);
    if (ctaLabelEl && nextBtn) ctaLabelEl.textContent = nextBtn;
    if (ctaEl) {
      if (nextLink) ctaEl.setAttribute('href', nextLink);
      ctaEl.setAttribute('data-cta-variant', primaryVariant);
      ctaEl.setAttribute('data-cta-color', primaryColor);
      if (isPrimaryVisible) ctaEl.removeAttribute('hidden');
      else ctaEl.setAttribute('hidden', '');
    }

    const defSecLabel = secCtaEl?.getAttribute('data-default-label') || '';
    const defSecHref = secCtaEl?.getAttribute('data-default-href') || '/about-us';
    const resolvedSecLabel = (nextSecLabel || defSecLabel).trim();
    const isSecondaryVisible = showSecondaryAttr !== 'false' && Boolean(resolvedSecLabel);
    if (secCtaEl && secCtaLabelEl) {
      secCtaLabelEl.textContent = resolvedSecLabel;
      secCtaEl.setAttribute('href', nextSecHref || defSecHref);
      secCtaEl.setAttribute('data-cta-variant', secondaryVariant);
      secCtaEl.setAttribute('data-cta-color', secondaryColor);
      if (isSecondaryVisible) secCtaEl.removeAttribute('hidden');
      else secCtaEl.setAttribute('hidden', '');
    }

    if (actionsEl) {
      if (isPrimaryVisible || isSecondaryVisible) actionsEl.removeAttribute('hidden');
      else actionsEl.setAttribute('hidden', '');
    }

    renderCollageExtras(
      heroSection,
      activeSlideEl.getAttribute('data-collage-2') || '',
      activeSlideEl.getAttribute('data-collage-3') || '',
      nextTitle || '',
      nextTemplate,
      {
        alt2: activeSlideEl.getAttribute('data-collage-2-alt') || '',
        alt3: activeSlideEl.getAttribute('data-collage-3-alt') || '',
        fit2: activeSlideEl.getAttribute('data-collage-2-fit') || '',
        fit3: activeSlideEl.getAttribute('data-collage-3-fit') || '',
        fx2: activeSlideEl.getAttribute('data-collage-2-fx') || '',
        fy2: activeSlideEl.getAttribute('data-collage-2-fy') || '',
        fx3: activeSlideEl.getAttribute('data-collage-3-fx') || '',
        fy3: activeSlideEl.getAttribute('data-collage-3-fy') || '',
        scale2: activeSlideEl.getAttribute('data-collage-2-scale') || '',
        scale3: activeSlideEl.getAttribute('data-collage-3-scale') || '',
      }
    );
    renderHeroInfoRail(
      heroSection,
      activeSlideEl.getAttribute('data-info-items') || '',
      nextTemplate
    );
    renderHeroHighlights(
      heroSection,
      activeSlideEl.getAttribute('data-highlights') || '',
      nextTemplate
    );
  }
}

function scheduleHeroRotation(): void {
  clearHeroTimer();
  const carousel = document.querySelector<HTMLElement>('[data-hero-carousel]');
  if (!carousel) return;
  const slides = carousel.querySelectorAll<HTMLElement>('[data-hero-slide]');
  if (slides.length <= 1) return;

  if (carousel.getAttribute('data-autoplay') === 'false') return;
  if (typeof document !== 'undefined' && document.hidden) return;
  if (heroPausedByHover && carousel.getAttribute('data-pause-hover') !== 'false') return;
  if (heroPausedByFocus && carousel.getAttribute('data-pause-focus') !== 'false') return;

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const activeSlide = slides[currentHeroIndex] || slides[0];
  const fallbackDur = Number(carousel.getAttribute('data-default-duration')) || 5;
  const durationSec = Math.max(
    2,
    Math.min(60, Number(activeSlide?.getAttribute('data-duration')) || fallbackDur)
  );

  heroTimer = window.setTimeout(() => {
    applyHeroSlideActive(carousel, currentHeroIndex + 1);
    scheduleHeroRotation();
  }, durationSec * 1000);
}

function initHeroControls(): void {
  document.addEventListener('click', (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const carousel = target.closest<HTMLElement>('[data-hero-carousel]');
    if (!carousel) return;

    if (target.closest('[data-hero-prev]')) {
      event.preventDefault();
      applyHeroSlideActive(carousel, currentHeroIndex - 1);
      scheduleHeroRotation();
    } else if (target.closest('[data-hero-next]')) {
      event.preventDefault();
      applyHeroSlideActive(carousel, currentHeroIndex + 1);
      scheduleHeroRotation();
    } else {
      const dot = target.closest<HTMLElement>('[data-hero-dot]');
      if (dot) {
        event.preventDefault();
        const idx = Number(dot.getAttribute('data-hero-dot'));
        if (Number.isFinite(idx)) {
          applyHeroSlideActive(carousel, idx);
          scheduleHeroRotation();
        }
      }
    }
  });

  // Pause on hover / focus (respecting carousel config flags)
  document.addEventListener('mouseenter', (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target?.matches && target.matches('[data-hero-carousel]')) {
      heroPausedByHover = true;
      clearHeroTimer();
    }
  }, true);

  document.addEventListener('mouseleave', (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target?.matches && target.matches('[data-hero-carousel]')) {
      heroPausedByHover = false;
      scheduleHeroRotation();
    }
  }, true);

  document.addEventListener('focusin', (event: FocusEvent) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-hero-carousel]')) {
      heroPausedByFocus = true;
      clearHeroTimer();
    }
  });

  document.addEventListener('focusout', (event: FocusEvent) => {
    const next = event.relatedTarget as HTMLElement | null;
    if (!next?.closest('[data-hero-carousel]')) {
      heroPausedByFocus = false;
      scheduleHeroRotation();
    }
  });

  // Keyboard arrow navigation (RTL-aware)
  document.addEventListener('keydown', (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    const carousel = target?.closest<HTMLElement>('[data-hero-carousel]');
    if (!carousel) return;
    if (carousel.getAttribute('data-keyboard-nav') === 'false') return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const slides = carousel.querySelectorAll<HTMLElement>('[data-hero-slide]');
    if (slides.length <= 1) return;

    event.preventDefault();
    const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
    const step =
      event.key === 'ArrowRight'
        ? isRtl ? -1 : 1
        : isRtl ? 1 : -1;
    applyHeroSlideActive(carousel, currentHeroIndex + step);
    scheduleHeroRotation();
  });

  let touchStartX = 0;
  let touchStartY = 0;
  let touchTracking = false;

  document.addEventListener(
    'touchstart',
    (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        touchTracking = false;
        return;
      }
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-hero-slides]')) {
        touchTracking = false;
        return;
      }
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
      touchTracking = true;
    },
    { passive: true }
  );

  document.addEventListener(
    'touchend',
    (event: TouchEvent) => {
      if (!touchTracking || event.changedTouches.length === 0) return;
      touchTracking = false;
      const target = event.target as HTMLElement | null;
      const carousel = target?.closest<HTMLElement>('[data-hero-carousel]');
      if (!carousel) return;
      const slideCount = Number(carousel.getAttribute('data-slide-count') || '1');
      if (slideCount <= 1) return;

      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.35) return;

      const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
      const step = isRtl ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
      applyHeroSlideActive(carousel, currentHeroIndex + step);
      scheduleHeroRotation();
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHeroTimer();
    else scheduleHeroRotation();
  });

  scheduleHeroRotation();
}

function initFaqDelegation(): void {
  document.addEventListener('click', (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest<HTMLButtonElement>('[data-faq-trigger]');
    if (!trigger) return;

    const item = trigger.closest('.dandy-faq-item');
    const panel = item?.querySelector<HTMLElement>('[data-faq-panel]');
    if (!panel) return;

    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    if (expanded) {
      panel.setAttribute('hidden', '');
    } else {
      panel.removeAttribute('hidden');
    }
  });
}

function renderProductCardHtml(
  product: Product,
  pinkFridayPricing?: CampaignPricingResult | null
): string {
  const locale = getRuntimeLocale();
  const isEn = locale === 'en';
  const vm = resolveProductCardViewModel(product, pinkFridayPricing, locale);
  const tagHtml = vm.badge
    ? `<span class="dandy-pcard-tag is-${vm.badge.tone}">${escapeHtml(vm.badge.text)}</span>`
    : '';
  const ratingHtml =
    vm.shouldShowRating && vm.ratingValue
      ? `<span class="dandy-pcard-rating" aria-label="${escapeHtml(
          isEn
            ? `Rated ${vm.ratingValue} out of 5 based on ${vm.reviewCount} reviews`
            : `تقييم ${vm.ratingValue} من 5 بناءً على ${vm.reviewCount} تقييم`
        )}">
           <span aria-hidden="true" class="dandy-pcard-sep">·</span>
           ${getIconSvg('star', { size: 12, strokeWidth: 2, className: 'dandy-pcard-star' })}
           <span class="dandy-tabular">${escapeHtml(vm.ratingValue)}</span>
           <span class="dandy-pcard-reviews dandy-tabular">(${vm.reviewCount})</span>
         </span>`
      : '';

  const oldPriceHtml =
    vm.oldPrice !== null
      ? `<del class="dandy-pcard-old-price dandy-tabular">${escapeHtml(formatEgpPrice(vm.oldPrice, locale))}</del>`
      : '';

  let actionHtml = '';
  if (vm.isSoldOut) {
    actionHtml = `<button type="button" class="dandy-pcard-btn is-soldout" disabled aria-disabled="true"><span>${escapeHtml(vm.ctaLabel)}</span></button>`;
  } else if (vm.requiresVariantSelection) {
    actionHtml = `<a href="${escapeHtml(vm.href)}" class="dandy-pcard-btn is-variant">${getIconSvg('sliders', { size: 15, strokeWidth: 1.8 })}<span>${escapeHtml(vm.ctaLabel)}</span></a>`;
  } else {
    actionHtml = `<button type="button" class="dandy-pcard-btn is-add" data-dandy-add-to-cart data-cart-payload="${escapeHtml(JSON.stringify(vm.cartPayload))}">${getIconSvg('shopping-bag', { size: 15, strokeWidth: 1.8 })}<span data-btn-label>${escapeHtml(vm.ctaLabel)}</span></button>`;
  }

  const catHref = localizeInternalStoreHref(`/category/${vm.categorySlug}`, locale);

  return `
    <article
      class="dandy-pcard${vm.isSoldOut ? ' is-sold-out' : ''}${vm.isPinkFriday ? ' is-pink-friday' : ''}"
      data-product-id="${escapeHtml(vm.id)}"
      data-category="${escapeHtml(vm.categorySlug)}"
      data-price="${vm.currentPrice}"
      data-sold-out="${vm.isSoldOut ? 'true' : 'false'}"
    >
      <div class="dandy-pcard-stage${vm.isFallbackImage ? ' is-fallback' : ''}">
        ${tagHtml}
        <img
          src="${escapeHtml(vm.imageUrl)}"
          alt="${escapeHtml(vm.name)}"
          width="480"
          height="480"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
          class="dandy-pcard-img"
          onerror="this.onerror=null;this.src='${FALLBACK_PRODUCT_IMAGE}';this.closest('.dandy-pcard-stage')?.classList.add('is-fallback');"
        />
      </div>
      <div class="dandy-pcard-body">
        <div class="dandy-pcard-meta">
          <a href="${escapeHtml(catHref)}" class="dandy-pcard-category">${escapeHtml(vm.categoryLabelAr)}</a>
          ${ratingHtml}
        </div>
        <h3 class="dandy-pcard-title"><a href="${escapeHtml(vm.href)}" class="dandy-pcard-link">${escapeHtml(vm.name)}</a></h3>
        <div class="dandy-pcard-price-row">
          <span class="dandy-pcard-price dandy-tabular">${escapeHtml(formatEgpPrice(vm.currentPrice, locale))}</span>
          ${oldPriceHtml}
        </div>
        <div class="dandy-pcard-actions">${actionHtml}</div>
      </div>
    </article>
  `;
}

function setOptionalAttr(el: Element, name: string, val?: string): void {
  if (val) el.setAttribute(name, val);
  else el.removeAttribute(name);
}

function updateHeroDom(state: HomepageStudioState): void {
  const heroSec = document.querySelector<HTMLElement>('[data-studio-section="hero"]');
  if (!heroSec) return;

  const locale = getRuntimeLocale();
  const isEn = locale === 'en';
  const slides = resolveHeroSlides(state.hero, locale, { includeHidden: true });
  const heroMeta = resolveHeroMeta(state.heroMeta, locale);
  const targetIndex =
    typeof state.previewSlideIndex === 'number' && slides.length > 0
      ? Math.max(0, Math.min(slides.length - 1, state.previewSlideIndex))
      : 0;
  const activeSlide = slides[targetIndex] || slides[0];
  const fallbackSlideImg = (isEn ? DEFAULT_HERO_SLIDE_EN : DEFAULT_HERO_SLIDE).desktopImage;
  const carousel = heroSec.querySelector<HTMLElement>('[data-hero-carousel]');
  const slidesContainer = heroSec.querySelector<HTMLElement>('[data-hero-slides]');
  const dotsContainer = heroSec.querySelector<HTMLElement>('[data-hero-dots]');
  const controlsContainer = heroSec.querySelector<HTMLElement>('[data-hero-controls]');
  const prevBtn = heroSec.querySelector<HTMLElement>('[data-hero-prev]');
  const nextBtn = heroSec.querySelector<HTMLElement>('[data-hero-next]');

  const prevTemplate = heroSec.getAttribute('data-hero-template') || '';
  const globalTemplate = resolveHeroTemplate(state.heroTemplate);
  const effectiveTemplate = resolveEffectiveSlideTemplate(activeSlide, globalTemplate);
  const resolvedPres = resolveHeroPresentation(state.heroPresentation, effectiveTemplate);
  const resolvedCarousel = resolveHeroCarousel(state.heroCarousel);

  heroSec.setAttribute('data-hero-global-template', globalTemplate);
  heroSec.setAttribute('data-hero-template', effectiveTemplate);
  heroSec.setAttribute('data-hero-text-align', resolvedPres.textAlign);
  heroSec.setAttribute('data-hero-copy-pos', resolvedPres.copyPosition);
  heroSec.setAttribute('data-hero-vpos', resolvedPres.verticalPos);
  heroSec.setAttribute('data-hero-gap', resolvedPres.gapPreset);
  heroSec.setAttribute('data-hero-padding', resolvedPres.paddingPreset);
  heroSec.setAttribute('data-hero-dir', resolvedPres.direction);
  heroSec.setAttribute('data-hero-ratio', resolvedPres.visualRatio);
  heroSec.setAttribute('data-hero-object-fit', activeSlide.objectFit || resolvedPres.objectFit);
  heroSec.setAttribute('data-hero-global-object-fit', resolvedPres.objectFit);
  heroSec.setAttribute('data-hero-heading-size', resolvedPres.headingSize);
  heroSec.setAttribute('data-hero-subtitle-size', resolvedPres.subtitleSize);
  heroSec.setAttribute('data-hero-heading-weight', resolvedPres.headingWeight);
  heroSec.setAttribute('data-hero-bg', resolvedPres.bgPreset);
  heroSec.setAttribute('data-hero-gradient', resolvedPres.bgGradient);
  heroSec.setAttribute('data-hero-text-color', resolvedPres.textColor);
  heroSec.setAttribute('data-hero-radius', resolvedPres.radiusPreset);
  heroSec.setAttribute('data-hero-shadow', resolvedPres.shadowPreset);
  heroSec.setAttribute('data-hero-overlay-pos', resolvedPres.overlayPos);
  heroSec.setAttribute('data-hero-transition', resolvedCarousel.transition);

  const botCfg = resolveBotanicalConfig(resolvedPres.botanical);
  heroSec.setAttribute('data-bot-shape', botCfg.backdropShape);
  heroSec.setAttribute('data-bot-color', botCfg.backdropColor);
  heroSec.setAttribute('data-bot-density', botCfg.density);
  heroSec.setAttribute('data-bot-deco', botCfg.showDecorations ? 'on' : 'off');
  heroSec.setAttribute('data-bot-dew', botCfg.showDewAccents ? 'on' : 'off');
  heroSec.setAttribute('data-bot-shadow', botCfg.showShadow ? botCfg.shadowIntensity : 'off');
  heroSec.setAttribute('data-bot-rail', botCfg.showInfoRail ? 'on' : 'off');

  const benCfg = resolveBentoConfig(resolvedPres.bento);
  heroSec.setAttribute('data-bento-layout', benCfg.layout);
  heroSec.setAttribute('data-bento-img-shape', benCfg.imageShape);
  heroSec.setAttribute('data-bento-shapes', benCfg.showShapes ? benCfg.shapeStyle : 'off');
  heroSec.setAttribute('data-bento-shape-color', benCfg.shapeColor);
  heroSec.setAttribute('data-bento-spacing', benCfg.spacing);
  heroSec.setAttribute('data-bento-overlap', benCfg.overlap);
  heroSec.setAttribute('data-bento-mobile-order', benCfg.mobileOrder);
  heroSec.setAttribute('data-bento-highlights', benCfg.showHighlights ? 'on' : 'off');

  const globalMobTemplate = resolveHeroMobileTemplate(state.mobileHeroTemplate);
  const effectiveMobTemplate = resolveEffectiveMobileTemplate(activeSlide, globalMobTemplate);
  const mobPres = resolveMobilePresentation(state.mobilePresentation, effectiveMobTemplate);
  heroSec.setAttribute('data-hero-mobile-global-template', globalMobTemplate);
  heroSec.setAttribute('data-hero-mobile-template', effectiveMobTemplate);
  heroSec.setAttribute('data-mob-density', mobPres.density);
  heroSec.setAttribute('data-mob-fit', mobPres.objectFit);
  heroSec.setAttribute('data-mob-zoom', mobPres.imageZoom);
  heroSec.setAttribute('data-mob-height', mobPres.imageHeight);
  heroSec.setAttribute('data-mob-img-pos', mobPres.imagePosition);
  heroSec.setAttribute('data-mob-show-desc', mobPres.showDescription ? 'on' : 'off');
  heroSec.setAttribute('data-mob-show-badge', mobPres.showBadge ? 'on' : 'off');
  heroSec.setAttribute('data-mob-show-deco', mobPres.showDecorations ? 'on' : 'off');
  heroSec.setAttribute(
    'data-mob-primary-cta',
    mobPres.showPrimaryCta === false ? 'false' : mobPres.showPrimaryCta === true ? 'true' : 'auto'
  );
  heroSec.setAttribute(
    'data-mob-secondary-cta',
    mobPres.showSecondaryCta === false ? 'false' : mobPres.showSecondaryCta === true ? 'true' : 'auto'
  );
  heroSec.setAttribute('data-mob-cta-layout', mobPres.ctaLayout);
  heroSec.setAttribute('data-mob-cta-align', mobPres.ctaAlign);
  heroSec.setAttribute('data-mob-arrows', mobPres.showCarouselArrows ? 'on' : 'off');
  heroSec.setAttribute('data-mob-dots', mobPres.showCarouselDots ? 'on' : 'off');

  const rM = resolvedPres.responsive?.mobile;
  const rT = resolvedPres.responsive?.tablet;
  const rD = resolvedPres.responsive?.desktop;
  setOptionalAttr(heroSec, 'data-hero-m-align', rM?.textAlign);
  setOptionalAttr(heroSec, 'data-hero-m-pos', rM?.copyPosition);
  setOptionalAttr(heroSec, 'data-hero-m-hsize', rM?.headingSize);
  setOptionalAttr(heroSec, 'data-hero-m-order', rM?.stackOrder);
  setOptionalAttr(heroSec, 'data-hero-m-pad', rM?.paddingPreset);
  setOptionalAttr(heroSec, 'data-hero-t-align', rT?.textAlign);
  setOptionalAttr(heroSec, 'data-hero-t-pos', rT?.copyPosition);
  setOptionalAttr(heroSec, 'data-hero-t-hsize', rT?.headingSize);
  setOptionalAttr(heroSec, 'data-hero-t-order', rT?.stackOrder);
  setOptionalAttr(heroSec, 'data-hero-t-pad', rT?.paddingPreset);
  setOptionalAttr(heroSec, 'data-hero-d-align', rD?.textAlign);
  setOptionalAttr(heroSec, 'data-hero-d-pos', rD?.copyPosition);
  setOptionalAttr(heroSec, 'data-hero-d-hsize', rD?.headingSize);
  setOptionalAttr(heroSec, 'data-hero-d-pad', rD?.paddingPreset);

  heroSec.style.removeProperty('--dandy-hero-content-max-w-m');
  heroSec.style.removeProperty('--dandy-hero-content-max-w-t');
  heroSec.style.removeProperty('--dandy-hero-content-max-w-d');
  const varsStr = buildHeroStyleVars(resolvedPres, activeSlide);
  varsStr.split(';').forEach((pair) => {
    const idx = pair.indexOf(':');
    if (idx > 0) {
      heroSec.style.setProperty(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
    }
  });

  if (prevTemplate !== effectiveTemplate) {
    window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
  }

  const kickerEl = heroSec.querySelector<HTMLElement>('[data-hero-kicker]');
  const secCtaEl = heroSec.querySelector<HTMLAnchorElement>('[data-hero-secondary-cta]');
  const secCtaLabelEl = heroSec.querySelector<HTMLElement>('[data-hero-secondary-label]');
  if (kickerEl) {
    kickerEl.setAttribute('data-default-kicker', heroMeta.kicker);
    const kDesk = kickerEl.querySelector<HTMLElement>('[data-hero-kicker-desktop]');
    if (kDesk) kDesk.textContent = activeSlide.eyebrow || heroMeta.kicker;
    else kickerEl.textContent = activeSlide.eyebrow || heroMeta.kicker;
  }
  if (secCtaEl && secCtaLabelEl) {
    secCtaEl.setAttribute('data-default-label', heroMeta.secondaryCtaLabel);
    secCtaEl.setAttribute('data-default-href', heroMeta.secondaryCtaHref);
    secCtaLabelEl.textContent = activeSlide.secondaryCtaLabel || heroMeta.secondaryCtaLabel;
    secCtaEl.setAttribute('href', activeSlide.secondaryCtaHref || heroMeta.secondaryCtaHref);
  }

  if (slidesContainer) {
    slidesContainer.innerHTML = slides
      .map((slide, idx) => {
        const hasMobileSource = Boolean(slide.mobileImage && slide.mobileImage !== slide.desktopImage);
        const slideFocal =
          typeof slide.focalPointX === 'number' && typeof slide.focalPointY === 'number'
            ? `${slide.focalPointX}% ${slide.focalPointY}%`
            : '';
        const slideMobFocal =
          typeof slide.mobileFocalPointX === 'number' && typeof slide.mobileFocalPointY === 'number'
            ? `${slide.mobileFocalPointX}% ${slide.mobileFocalPointY}%`
            : '';
        const slideZoom = slide.zoom ? getHeroZoomScaleCss(slide.zoom) : '';
        const frameStyle = [
          slideFocal ? `--slide-focal:${slideFocal}` : '',
          slideMobFocal ? `--slide-focal-m:${slideMobFocal}` : '',
          slideZoom ? `--slide-zoom:${slideZoom}` : '',
        ]
          .filter(Boolean)
          .join(';');
        return `
          <figure
            class="dandy-hero-frame${idx === targetIndex ? ' is-active' : ''}${slide.hidden ? ' is-slide-hidden' : ''}"
            data-hero-slide="${idx}"
            data-duration="${slide.durationSeconds}"
            data-title="${escapeHtml(slide.title)}"
            data-subtitle="${escapeHtml(slide.subtitle)}"
            data-eyebrow="${escapeHtml(slide.eyebrow || '')}"
            data-badge="${escapeHtml(slide.badge || '')}"
            data-button-text="${escapeHtml(slide.buttonText)}"
            data-link="${escapeHtml(slide.link)}"
            data-show-primary-cta="${slide.showPrimaryCta === false ? 'false' : slide.showPrimaryCta === true ? 'true' : ''}"
            data-primary-cta-variant="${escapeHtml(resolveHeroCtaVariant(slide.primaryCtaVariant, 'filled'))}"
            data-primary-cta-color="${escapeHtml(resolveHeroCtaColor(slide.primaryCtaColor, 'deep-rose'))}"
            data-secondary-label="${escapeHtml(slide.secondaryCtaLabel || '')}"
            data-secondary-href="${escapeHtml(slide.secondaryCtaHref || '')}"
            data-show-secondary-cta="${slide.showSecondaryCta === false ? 'false' : slide.showSecondaryCta === true ? 'true' : ''}"
            data-secondary-cta-variant="${escapeHtml(resolveHeroCtaVariant(slide.secondaryCtaVariant, 'outline'))}"
            data-secondary-cta-color="${escapeHtml(resolveHeroCtaColor(slide.secondaryCtaColor, 'deep-rose'))}"
            data-custom-template="${escapeHtml(slide.customTemplate || '')}"
            data-custom-mobile-template="${escapeHtml(slide.customMobileTemplate || '')}"
            data-mobile-title="${escapeHtml(slide.mobileTitle || '')}"
            data-mobile-subtitle="${escapeHtml(slide.mobileSubtitle || '')}"
            data-mobile-eyebrow="${escapeHtml(slide.mobileEyebrow || '')}"
            data-object-fit="${escapeHtml(slide.objectFit || '')}"
            data-collage-2="${escapeHtml(slide.collageImage2 || '')}"
            data-collage-3="${escapeHtml(slide.collageImage3 || '')}"
            data-collage-2-alt="${escapeHtml(slide.collageImage2Alt || '')}"
            data-collage-3-alt="${escapeHtml(slide.collageImage3Alt || '')}"
            data-collage-2-fit="${escapeHtml(slide.collageImage2Fit || '')}"
            data-collage-3-fit="${escapeHtml(slide.collageImage3Fit || '')}"
            data-collage-2-fx="${slide.collageImage2FocalX ?? ''}"
            data-collage-2-fy="${slide.collageImage2FocalY ?? ''}"
            data-collage-3-fx="${slide.collageImage3FocalX ?? ''}"
            data-collage-3-fy="${slide.collageImage3FocalY ?? ''}"
            data-collage-2-scale="${slide.collageImage2Scale ?? ''}"
            data-collage-3-scale="${slide.collageImage3Scale ?? ''}"
            data-info-items="${escapeHtml(slide.infoItems?.length ? JSON.stringify(slide.infoItems) : '')}"
            data-highlights="${escapeHtml(slide.highlights?.length ? JSON.stringify(slide.highlights) : '')}"
            ${frameStyle ? `style="${escapeHtml(frameStyle)}"` : ''}
            aria-hidden="${idx === targetIndex ? 'false' : 'true'}"
          >
            <picture>
              ${hasMobileSource ? `<source media="(max-width: 767px)" srcset="${escapeHtml(slide.mobileImage)}" data-hero-mobile-source />` : ''}
              <img
                src="${escapeHtml(slide.desktopImage)}"
                data-desktop-src="${escapeHtml(slide.desktopImage)}"
                data-mobile-src="${escapeHtml(slide.mobileImage || '')}"
                alt="${escapeHtml(slide.alt || slide.title)}"
                width="1376"
                height="768"
                loading="${idx === 0 ? 'eager' : 'lazy'}"
                decoding="async"
                fetchpriority="${idx === 0 ? 'high' : 'auto'}"
                referrerpolicy="no-referrer"
                class="dandy-hero-img"
                onerror="this.onerror=null;this.src='${fallbackSlideImg}';"
              />
            </picture>
            ${slide.hidden ? `<span class="dandy-hero-hidden-pill">${isEn ? 'Hidden' : 'مخفية'}</span>` : ''}
          </figure>
        `;
      })
      .join('');
  }

  if (dotsContainer) {
    dotsContainer.innerHTML = slides
      .map(
        (_, idx) =>
          `<button type="button" role="tab" class="dandy-hero-dot${idx === targetIndex ? ' is-active' : ''}" data-hero-dot="${idx}" aria-selected="${idx === targetIndex ? 'true' : 'false'}" aria-label="${escapeHtml(isEn ? `Slide ${idx + 1}` : `الشريحة رقم ${idx + 1}`)}"></button>`
      )
      .join('');
    if (resolvedCarousel.showDots && slides.length > 1) dotsContainer.removeAttribute('hidden');
    else dotsContainer.setAttribute('hidden', '');
  }

  if (prevBtn) {
    if (resolvedCarousel.showArrows && slides.length > 1) prevBtn.removeAttribute('hidden');
    else prevBtn.setAttribute('hidden', '');
  }
  if (nextBtn) {
    if (resolvedCarousel.showArrows && slides.length > 1) nextBtn.removeAttribute('hidden');
    else nextBtn.setAttribute('hidden', '');
  }

  if (controlsContainer) {
    const showBar = slides.length > 1 && (resolvedCarousel.showArrows || resolvedCarousel.showDots);
    if (showBar) controlsContainer.removeAttribute('hidden');
    else controlsContainer.setAttribute('hidden', '');
  }

  if (carousel) {
    carousel.setAttribute('data-slide-count', String(slides.length));
    carousel.setAttribute('data-transition', resolvedCarousel.transition);
    carousel.setAttribute('data-autoplay', resolvedCarousel.autoplay ? 'true' : 'false');
    carousel.setAttribute('data-show-arrows', resolvedCarousel.showArrows ? 'true' : 'false');
    carousel.setAttribute('data-show-dots', resolvedCarousel.showDots ? 'true' : 'false');
    carousel.setAttribute('data-pause-hover', resolvedCarousel.pauseOnHover ? 'true' : 'false');
    carousel.setAttribute('data-pause-focus', resolvedCarousel.pauseOnFocus ? 'true' : 'false');
    carousel.setAttribute('data-keyboard-nav', resolvedCarousel.keyboardNav ? 'true' : 'false');
    carousel.setAttribute('data-default-duration', String(resolvedCarousel.defaultDuration));
    applyHeroSlideActive(carousel, targetIndex);
  }

  scheduleHeroRotation();
}

function updateTrustDom(state: HomepageStudioState): void {
  const sec = document.querySelector<HTMLElement>('[data-studio-section="trust"]');
  if (!sec) return;
  const grid = sec.querySelector<HTMLElement>('[data-trust-grid]');
  if (!grid) return;

  const trustMeta = resolveTrustSectionMeta(state.trustSection);
  const headerEl = sec.querySelector<HTMLElement>('[data-trust-header]');
  const subEl = sec.querySelector<HTMLElement>('[data-trust-subtitle]');
  const titleEl = sec.querySelector<HTMLElement>('[data-trust-title]');
  const hasHeader = Boolean(trustMeta.title || trustMeta.subtitle);
  sec.classList.toggle('has-header', hasHeader);
  if (headerEl) {
    if (hasHeader) headerEl.removeAttribute('hidden');
    else headerEl.setAttribute('hidden', '');
  }
  if (subEl) {
    subEl.textContent = trustMeta.subtitle;
    if (trustMeta.subtitle) subEl.removeAttribute('hidden');
    else subEl.setAttribute('hidden', '');
  }
  if (titleEl) {
    titleEl.textContent = trustMeta.title;
    if (trustMeta.title) titleEl.removeAttribute('hidden');
    else titleEl.setAttribute('hidden', '');
  }

  const locale = getRuntimeLocale();
  const items = resolveTrustItems(state.trust, undefined, locale);
  const cols = items.length === 2 ? 2 : items.length >= 4 ? 4 : 3;
  grid.className = `dandy-trust-grid dandy-trust-cols-${cols}`;
  grid.innerHTML = items
    .map(
      (item) => `
        <article class="dandy-trust-item">
          <div class="dandy-trust-icon-box" aria-hidden="true">
            ${getIconSvg(item.iconName, { size: 20, strokeWidth: 1.75 })}
          </div>
          <div class="dandy-trust-copy">
            <h3 class="dandy-trust-title" dir="auto">${escapeHtml(item.title)}</h3>
            ${item.desc ? `<p class="dandy-trust-desc" dir="auto">${escapeHtml(item.desc)}</p>` : ''}
          </div>
        </article>
      `
    )
    .join('');
}

function updateCategoriesDom(state: HomepageStudioState): void {
  const sec = document.querySelector<HTMLElement>('[data-studio-section="categories"]');
  if (!sec) return;
  const grid = sec.querySelector<HTMLElement>('[data-categories-grid]');
  if (!grid) return;

  const locale = getRuntimeLocale();
  const isEn = locale === 'en';
  const catMeta = resolveCategoriesSectionMeta(state.categoriesSection, locale);
  const kickerEl = sec.querySelector<HTMLElement>('[data-cats-kicker]');
  const titleEl = sec.querySelector<HTMLElement>('[data-cats-title]');
  const moreLinkEl = sec.querySelector<HTMLAnchorElement>('[data-cats-more-link]');
  const moreLabelEl = sec.querySelector<HTMLElement>('[data-cats-more-label]');
  if (kickerEl) kickerEl.textContent = catMeta.kicker;
  if (titleEl) titleEl.textContent = catMeta.title;
  if (moreLinkEl) moreLinkEl.setAttribute('href', catMeta.ctaHref);
  if (moreLabelEl) moreLabelEl.textContent = catMeta.ctaLabel;

  const categories = resolveCategoriesForShowcase(state.categories, locale);
  const fallbackCatImg = '/assets/images/index-products/product-2.jpg';

  grid.innerHTML = categories
    .map((cat) => {
      const metaParts = [cat.tagline, cat.count].filter(Boolean);
      return `
        <a href="${escapeHtml(cat.href)}" class="dandy-cat-card dandy-cat-variant-${cat.layoutVariant}">
          <div class="dandy-cat-media">
            <picture>
              ${cat.mobileImage ? `<source media="(max-width: 767px)" srcset="${escapeHtml(cat.mobileImage)}" />` : ''}
              <img
                src="${escapeHtml(cat.desktopImage || fallbackCatImg)}"
                alt="${escapeHtml(cat.name)} — Dandy Cosmetics"
                width="600"
                height="450"
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                class="dandy-cat-img"
                onerror="this.onerror=null;this.src='${fallbackCatImg}';"
              />
            </picture>
          </div>
          <div class="dandy-cat-body">
            <div class="dandy-cat-title-row">
              <h3 class="dandy-cat-title" dir="auto">${escapeHtml(cat.name)}</h3>
              ${!isEn && cat.englishName && cat.englishName !== cat.name ? `<span class="dandy-cat-en" dir="ltr">${escapeHtml(cat.englishName)}</span>` : ''}
            </div>
            ${metaParts.length > 0 ? `<p class="dandy-cat-meta-line" dir="auto">${metaParts.map((p) => `<span dir="auto">${escapeHtml(p)}</span>`).join(' · ')}</p>` : ''}
            <p class="dandy-cat-desc">${escapeHtml(cat.description)}</p>
            <span class="dandy-cat-link">
              <span>${isEn ? 'Explore Category' : 'تصفحي القسم'}</span>
              ${getIconSvg(isEn ? 'chevron-right' : 'chevron-left', { size: 14, strokeWidth: 2 })}
            </span>
          </div>
        </a>
      `;
    })
    .join('');
}

function updateDynamicProductSectionDom(
  state: HomepageStudioState,
  secKey: 'offers' | 'newArrivals',
  bootstrap: StudioBootstrapPayload | null
): void {
  const sec = document.querySelector<HTMLElement>(`[data-studio-section="${secKey}"]`);
  if (!sec) return;

  const locale = getRuntimeLocale();
  const cfg = resolveDynamicProductSection(state, secKey, locale);
  const titleEl = sec.querySelector<HTMLElement>('[data-sec-title]');
  const subEl = sec.querySelector<HTMLElement>('[data-sec-subtitle]');
  const moreLinkEl = sec.querySelector<HTMLAnchorElement>('[data-sec-more-link]');
  const moreLabelEl = sec.querySelector<HTMLElement>('[data-sec-more-label]');
  const gridEl = sec.querySelector<HTMLElement>('[data-products-grid]');
  const emptyEl = sec.querySelector<HTMLElement>('[data-products-empty]');

  if (titleEl) titleEl.textContent = cfg.title;
  if (subEl) subEl.textContent = cfg.subtitle;
  if (moreLinkEl) moreLinkEl.setAttribute('href', cfg.viewAllHref);
  if (moreLabelEl) moreLabelEl.textContent = cfg.viewAllLabel;

  if (bootstrap && Array.isArray(bootstrap.products) && gridEl) {
    const prods = selectProductsForStudioSection(bootstrap.products, {
      source: cfg.type,
      manualProducts: cfg.manualProducts,
      limit: cfg.limit,
    });
    const pfMap = bootstrap.pinkFridayPricingMap || {};
    gridEl.innerHTML = prods.map((p) => renderProductCardHtml(p, pfMap[p.id] || null)).join('');
    if (prods.length > 0) {
      gridEl.removeAttribute('hidden');
      emptyEl?.setAttribute('hidden', '');
    } else {
      gridEl.setAttribute('hidden', '');
      emptyEl?.removeAttribute('hidden');
    }
  }
}

function updatePromoBannerDom(state: HomepageStudioState): void {
  const sec = document.querySelector<HTMLElement>('[data-studio-section="promo"]');
  if (!sec) return;

  const locale = getRuntimeLocale();
  const promo = resolvePromoBanner(state.promoBanner, locale);
  const eyebrowEl = sec.querySelector<HTMLElement>('[data-promo-eyebrow]');
  const titleEl = sec.querySelector<HTMLElement>('[data-promo-title]');
  const descEl = sec.querySelector<HTMLElement>('[data-promo-desc]');
  const ctaEl = sec.querySelector<HTMLAnchorElement>('[data-promo-cta]');
  const ctaTextEl = sec.querySelector<HTMLElement>('[data-promo-cta-text]');
  const imgEl = sec.querySelector<HTMLImageElement>('[data-promo-image]');
  const extraQuote = sec.querySelector<HTMLElement>('[data-promo-default-extra]');
  const extraPillars = sec.querySelector<HTMLElement>('[data-promo-default-pillars]');

  if (eyebrowEl) eyebrowEl.textContent = promo.eyebrow;
  if (titleEl) titleEl.textContent = promo.title;
  if (descEl) descEl.textContent = promo.desc;
  if (ctaTextEl) ctaTextEl.textContent = promo.ctaText;
  if (ctaEl) ctaEl.setAttribute('href', promo.ctaLink);
  if (imgEl) {
    imgEl.setAttribute('src', promo.image);
    imgEl.setAttribute('alt', promo.title);
  }
  if (extraQuote) extraQuote.hidden = promo.isCustomized;
  if (extraPillars) extraPillars.hidden = promo.isCustomized;
}

function updateBlogDom(state: HomepageStudioState, bootstrap: StudioBootstrapPayload | null): void {
  const sec = document.querySelector<HTMLElement>('[data-studio-section="blog"]');
  if (!sec) return;

  const locale = getRuntimeLocale();
  const isEn = locale === 'en';
  const meta = resolveBlogSectionMeta(state.blogSection, locale);
  const kickerEl = sec.querySelector<HTMLElement>('[data-blog-kicker]');
  const titleEl = sec.querySelector<HTMLElement>('[data-blog-title]');
  const moreLabelEl = sec.querySelector<HTMLElement>('[data-blog-more-label]');
  if (kickerEl) kickerEl.textContent = meta.kicker;
  if (titleEl) titleEl.textContent = meta.title;
  if (moreLabelEl) moreLabelEl.textContent = meta.viewAllLabel;

  const gridEl = sec.querySelector<HTMLElement>('[data-blog-grid]');
  if (gridEl && bootstrap && Array.isArray(bootstrap.articles)) {
    const fallbackBlogImg = '/assets/images/index-products/product-2.jpg';
    const items = bootstrap.articles.slice(0, meta.limit);
    gridEl.setAttribute('data-blog-limit', String(meta.limit));
    gridEl.innerHTML = items
      .map(
        (item) => `
          <article class="dandy-blog-home-card">
            <a href="${escapeHtml(item.href)}" class="dandy-blog-home-media">
              <img
                src="${escapeHtml(item.image || fallbackBlogImg)}"
                alt="${escapeHtml(item.title)}"
                width="640"
                height="360"
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                class="dandy-blog-home-img"
                onerror="this.onerror=null;this.src='${fallbackBlogImg}';"
              />
            </a>
            <div class="dandy-blog-home-body">
              <p class="dandy-blog-home-meta">
                <span>${escapeHtml(item.category)}</span>
                ${item.dateLabel ? `<span aria-hidden="true">·</span><span>${escapeHtml(item.dateLabel)}</span>` : ''}
              </p>
              <h3 class="dandy-blog-home-title"><a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a></h3>
              ${item.excerpt ? `<p class="dandy-blog-home-excerpt">${escapeHtml(item.excerpt)}</p>` : ''}
              <a href="${escapeHtml(item.href)}" class="dandy-blog-home-link">
                <span>${isEn ? 'Read Article' : 'اقرئي المقال'}</span>
                ${getIconSvg(isEn ? 'chevron-right' : 'chevron-left', { size: 14, strokeWidth: 2 })}
              </a>
            </div>
          </article>
        `
      )
      .join('');
  }
}

function updateReviewsDom(state: HomepageStudioState): void {
  const sec = document.querySelector<HTMLElement>('[data-studio-section="reviews"]');
  if (!sec) return;

  const locale = getRuntimeLocale();
  const isEn = locale === 'en';
  const reviewsMeta = resolveReviewsSectionMeta(state.reviewsSection, locale);
  const kickerEl = sec.querySelector<HTMLElement>('[data-reviews-kicker]');
  const titleEl = sec.querySelector<HTMLElement>('[data-reviews-title]');
  if (kickerEl) kickerEl.textContent = reviewsMeta.kicker;
  if (titleEl) titleEl.textContent = reviewsMeta.title;

  const grid = sec.querySelector<HTMLElement>('[data-reviews-grid]');
  const empty = sec.querySelector<HTMLElement>('[data-reviews-empty]');
  if (!grid) return;

  const fallbackImg = '/assets/images/logo.png';
  const list = (state.reviews || [])
    .filter((r) => r && (r.image || r.text))
    .map((r) => ({
      author: r.author && r.author.trim() !== '-' ? r.author.trim() : '',
      text: (r.text || '').trim(),
      image: sanitizeMediaUrl(r.image, fallbackImg),
    }));

  grid.innerHTML = list
    .map(
      (review, idx) => `
        <figure class="dandy-review-card">
          <div class="dandy-review-media">
            <img
              src="${escapeHtml(review.image)}"
              alt="${escapeHtml(
                isEn
                  ? review.author
                    ? `Review by ${review.author}`
                    : `DANDY Customer Review #${idx + 1}`
                  : review.author
                    ? `تجربة ${review.author}`
                    : `تجربة عميلة داندي #${idx + 1}`
              )}"
              width="480"
              height="600"
              loading="lazy"
              decoding="async"
              referrerpolicy="no-referrer"
              class="dandy-review-img"
              onerror="this.onerror=null;this.src='${fallbackImg}';"
            />
          </div>
          ${
            review.author || review.text
              ? `<figcaption class="dandy-review-caption">
                   ${review.text ? `<p class="dandy-review-text" dir="auto">${escapeHtml(review.text)}</p>` : ''}
                   ${review.author ? `<span class="dandy-review-author" dir="auto">${escapeHtml(review.author)}</span>` : ''}
                 </figcaption>`
              : ''
          }
        </figure>
      `
    )
    .join('');

  if (list.length > 0) {
    grid.removeAttribute('hidden');
    empty?.setAttribute('hidden', '');
  } else {
    grid.setAttribute('hidden', '');
    empty?.removeAttribute('hidden');
  }
}

function buildCustomSectionHtml(sec: CustomSection, bootstrap: StudioBootstrapPayload | null): string {
  const locale = getRuntimeLocale();
  const isEn = locale === 'en';
  const arrowIcon = isEn ? 'arrow-right' : 'arrow-left';
  const fallbackImg = DEFAULT_PROMO_BANNER.image;
  if (sec.type === 'trust') {
    const items = resolveTrustItems(undefined, sec.items, locale);
    const cols = items.length === 2 ? 2 : items.length >= 4 ? 4 : 3;
    const hasHeader = Boolean(sec.title?.trim() || sec.subtitle?.trim());
    return `
      <section class="dandy-trust-section${hasHeader ? ' has-header' : ''}" data-studio-section="${escapeHtml(sec.id)}" data-custom-type="trust">
        <div class="dandy-container">
          ${
            hasHeader
              ? `<header class="dandy-section-header dandy-trust-header">
                   <div class="dandy-section-titles">
                     ${sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.subtitle)}</p>` : ''}
                     ${sec.title ? `<h2 class="dandy-section-heading" dir="auto">${escapeHtml(sec.title)}</h2>` : ''}
                   </div>
                 </header>`
              : ''
          }
          <div class="dandy-trust-grid dandy-trust-cols-${cols}">
            ${items
              .map(
                (item) => `
                  <article class="dandy-trust-item">
                    <div class="dandy-trust-icon-box" aria-hidden="true">${getIconSvg(item.iconName, { size: 20, strokeWidth: 1.75 })}</div>
                    <div class="dandy-trust-copy">
                      <h3 class="dandy-trust-title" dir="auto">${escapeHtml(item.title)}</h3>
                      ${item.desc ? `<p class="dandy-trust-desc" dir="auto">${escapeHtml(item.desc)}</p>` : ''}
                    </div>
                  </article>
                `
              )
              .join('')}
          </div>
        </div>
      </section>
    `;
  }

  let innerHtml = '';
  if (sec.type === 'products') {
    const products = bootstrap?.products
      ? selectProductsForStudioSection(bootstrap.products, {
          source: sec.productSource || 'all',
          manualProducts: sec.manualProducts,
          limit: sec.limit || 4,
        })
      : [];
    const pfMap = bootstrap?.pinkFridayPricingMap || {};
    const targetLink = localizeInternalStoreHref(sanitizeNavHref(sec.linkUrl, '/all-products'), locale);
    innerHtml = `
      <header class="dandy-section-header">
        <div class="dandy-section-titles">
          ${sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.subtitle)}</p>` : ''}
          <h2 class="dandy-section-heading" dir="auto">${escapeHtml(sec.title || (isEn ? 'Selected Products' : 'منتجات مختارة'))}</h2>
        </div>
        <a href="${escapeHtml(targetLink)}" class="dandy-section-more">
          <span dir="auto">${escapeHtml(sec.linkText || (isEn ? 'View All' : 'عرض الكل'))}</span>
          ${getIconSvg(arrowIcon, { size: 15, strokeWidth: 1.8 })}
        </a>
      </header>
      ${
        products.length > 0
          ? `<div class="dandy-featured-grid">${products.map((p) => renderProductCardHtml(p, pfMap[p.id] || null)).join('')}</div>`
          : `<div class="dandy-featured-empty"><p>${isEn ? 'No products have been selected for this section yet.' : 'لم يتم تحديد منتجات متاحة في هذا القسم بعد.'}</p></div>`
      }
    `;
  } else if (sec.type === 'banner') {
    const targetCtaLink = localizeInternalStoreHref(sanitizeNavHref(sec.ctaLink, '/all-products'), locale);
    innerHtml = `
      <div class="dandy-custom-banner">
        <div class="dandy-custom-banner-copy">
          ${sec.eyebrow || sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.eyebrow || sec.subtitle)}</p>` : ''}
          <h2 class="dandy-story-title" dir="auto">${escapeHtml(sec.title || (isEn ? 'Special Offer from DANDY' : 'عرض خاص من داندي'))}</h2>
          ${sec.desc ? `<p class="dandy-story-text" dir="auto">${escapeHtml(sec.desc)}</p>` : ''}
          <div class="dandy-story-actions">
            <a href="${escapeHtml(targetCtaLink)}" class="dandy-btn dandy-btn--editorial">
              <span dir="auto">${escapeHtml(sec.ctaText || (isEn ? 'Explore Collection' : 'اكتشفي المجموعة'))}</span>
              ${getIconSvg(arrowIcon, { size: 16, strokeWidth: 1.8 })}
            </a>
          </div>
        </div>
        <div class="dandy-custom-banner-media">
          <img src="${escapeHtml(sanitizeMediaUrl(sec.image, fallbackImg))}" alt="${escapeHtml(sec.title || (isEn ? 'DANDY Offer' : 'عرض داندي'))}" width="800" height="600" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="dandy-story-img" onerror="this.onerror=null;this.src='${fallbackImg}';" />
        </div>
      </div>
    `;
  } else if (sec.type === 'story') {
    innerHtml = `
      <div class="dandy-custom-story-card">
        ${sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.subtitle)}</p>` : ''}
        <h2 class="dandy-custom-story-title" dir="auto">${escapeHtml(sec.title || (isEn ? 'Our Botanical Philosophy' : 'فلسفتنا الطبيعية'))}</h2>
        ${sec.content ? `<blockquote class="dandy-custom-story-quote" dir="auto">${escapeHtml(sec.content)}</blockquote>` : ''}
        ${sec.author ? `<p class="dandy-custom-story-author" dir="auto">— ${escapeHtml(sec.author)}</p>` : ''}
      </div>
    `;
  } else if (sec.type === 'faq') {
    const items = sec.items || [];
    innerHtml = `
      <div class="dandy-custom-faq-wrap">
        <header class="dandy-section-header">
          <div class="dandy-section-titles">
            ${sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.subtitle)}</p>` : ''}
            <h2 class="dandy-section-heading" dir="auto">${escapeHtml(sec.title || (isEn ? 'Frequently Asked Questions' : 'الأسئلة الشائعة'))}</h2>
          </div>
        </header>
        <div class="dandy-faq-list" data-faq-accordion>
          ${items
            .map(
              (item, idx) => `
                <div class="dandy-faq-item">
                  <button type="button" class="dandy-faq-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}" data-faq-trigger>
                    <span dir="auto">${escapeHtml(item.q || (isEn ? 'Question' : 'سؤال'))}</span>
                    ${getIconSvg('chevron-down', { size: 18, strokeWidth: 1.85, className: 'dandy-faq-chevron' })}
                  </button>
                  <div class="dandy-faq-panel"${idx !== 0 ? ' hidden' : ''} data-faq-panel>
                    <p dir="auto">${escapeHtml(item.a || '')}</p>
                  </div>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (sec.type === 'video') {
    const media = resolveVideoMedia(sec.videoUrl, sec.poster);
    let mediaHtml = `<div class="dandy-featured-empty"><p>${isEn ? 'Video is currently unavailable.' : 'رابط الفيديو غير متاح حالياً.'}</p></div>`;
    if (media.kind === 'youtube' || media.kind === 'vimeo') {
      mediaHtml = `<div class="dandy-video-frame"><iframe src="${escapeHtml(media.embedUrl)}" title="${escapeHtml(sec.title || (isEn ? 'Video' : 'فيديو'))}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
    } else if (media.kind === 'video') {
      mediaHtml = `<div class="dandy-video-frame is-native"><video src="${escapeHtml(media.src)}" poster="${escapeHtml(media.poster)}" controls playsinline preload="metadata" class="dandy-native-video"></video></div>`;
    }
    innerHtml = `
      <div class="dandy-custom-video-wrap">
        <header class="dandy-section-header">
          <div class="dandy-section-titles">
            ${sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.subtitle)}</p>` : ''}
            <h2 class="dandy-section-heading" dir="auto">${escapeHtml(sec.title || (isEn ? 'Watch DANDY Results' : 'شاهدي نتائج داندي'))}</h2>
          </div>
        </header>
        ${mediaHtml}
      </div>
    `;
  } else if (sec.type === 'gallery') {
    const items = sec.items || [];
    innerHtml = `
      <header class="dandy-section-header">
        <div class="dandy-section-titles">
          ${sec.subtitle ? `<p class="dandy-section-kicker" dir="auto">${escapeHtml(sec.subtitle)}</p>` : ''}
          <h2 class="dandy-section-heading" dir="auto">${escapeHtml(sec.title || (isEn ? 'DANDY Gallery' : 'معرض داندي'))}</h2>
        </div>
      </header>
      <div class="dandy-gallery-grid">
        ${items
          .map((item, idx) => {
            const safeImg = sanitizeMediaUrl(item.image, fallbackImg);
            const safeLink = item.link?.trim() ? localizeInternalStoreHref(sanitizeNavHref(item.link), locale) : '';
            const imgTag = `<img src="${escapeHtml(safeImg)}" alt="${escapeHtml(item.title || (isEn ? `Image ${idx + 1}` : `صورة ${idx + 1}`))}" width="640" height="480" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="dandy-gallery-img" onerror="this.onerror=null;this.src='${fallbackImg}';" />`;
            return `
              <figure class="dandy-gallery-card">
                ${safeLink ? `<a href="${escapeHtml(safeLink)}" class="dandy-gallery-link">${imgTag}</a>` : `<div class="dandy-gallery-link">${imgTag}</div>`}
                ${item.title ? `<figcaption class="dandy-gallery-caption" dir="auto">${escapeHtml(item.title)}</figcaption>` : ''}
              </figure>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return `
    <section
      class="dandy-home-section dandy-custom-section dandy-custom-type-${escapeHtml(sec.type)}"
      data-studio-section="${escapeHtml(sec.id)}"
      data-custom-type="${escapeHtml(sec.type)}"
    >
      <div class="dandy-container">${innerHtml}</div>
    </section>
  `;
}

function syncCustomSectionsDom(
  mainEl: HTMLElement,
  state: HomepageStudioState,
  bootstrap: StudioBootstrapPayload | null
): void {
  const activeCustomIds = new Set<string>();
  (state.customSections || []).forEach((sec) => {
    if (!sec || !sec.id) return;
    activeCustomIds.add(sec.id);

    const html = buildCustomSectionHtml(sec, bootstrap);
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    const newEl = tpl.content.firstElementChild as HTMLElement | null;
    if (!newEl) return;

    const existing = mainEl.querySelector<HTMLElement>(`[data-studio-section="${CSS.escape(sec.id)}"]`);
    if (existing) {
      existing.replaceWith(newEl);
    } else {
      mainEl.appendChild(newEl);
    }
  });

  // Remove deleted custom sections cleanly
  mainEl.querySelectorAll<HTMLElement>('[data-custom-type]').forEach((el) => {
    const id = el.getAttribute('data-studio-section');
    if (id && !activeCustomIds.has(id)) {
      el.remove();
    }
  });
}

function syncOrderAndVisibilityDom(
  mainEl: HTMLElement,
  state: HomepageStudioState,
  includePinkFriday: boolean
): void {
  const ordered = resolveOrderedHomepageEntries(state, includePinkFriday);
  ordered.forEach((entry) => {
    const el = mainEl.querySelector<HTMLElement>(`[data-studio-section="${CSS.escape(entry.id)}"]`);
    if (!el) return;
    if (entry.visible) {
      el.removeAttribute('hidden');
    } else {
      el.setAttribute('hidden', '');
    }
    mainEl.appendChild(el);
  });
}

function decorateStudioSectionBadges(state: HomepageStudioState | null): void {
  const isEn = getRuntimeLocale() === 'en';
  const labelsMap = isEn ? SECTION_LABELS_EN : SECTION_LABELS_AR;
  const sections = document.querySelectorAll<HTMLElement>('[data-studio-section]');
  sections.forEach((sec) => {
    const id = sec.getAttribute('data-studio-section') || '';
    const customLabel = state?.customSections?.find((c) => c.id === id)?.title;
    const label = customLabel || labelsMap[id] || id;
    sec.setAttribute('data-studio-label', label);
    sec.classList.toggle('is-studio-selected', id === activeSelectedSectionId);
  });
}

function applyStudioPreviewHighlight(secId: string, scrollIntoView = true): void {
  activeSelectedSectionId = secId;
  document.querySelectorAll<HTMLElement>('[data-studio-section]').forEach((sec) => {
    const isMatch = sec.getAttribute('data-studio-section') === secId;
    sec.classList.toggle('is-studio-selected', isMatch);
    if (isMatch && scrollIntoView && !sec.hasAttribute('hidden')) {
      sec.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

function setStudioEditMode(mode: 'edit' | 'preview'): void {
  currentMode = mode;
  document.documentElement.classList.toggle('dandy-studio-edit-mode', mode === 'edit');
  document.documentElement.classList.toggle('dandy-studio-preview-mode', mode === 'preview');
}

function readBootstrapPayload(): StudioBootstrapPayload | null {
  const scriptEl = document.getElementById('dandy-home-studio-bootstrap');
  if (!scriptEl || !scriptEl.textContent) return null;
  try {
    return JSON.parse(scriptEl.textContent) as StudioBootstrapPayload;
  } catch {
    return null;
  }
}

function updateSiteBrandingDom(state: HomepageStudioState): void {
  if (!state.siteBranding) return;
  const safe = sanitizeSiteBrandingLogo(state.siteBranding);
  const locale = getRuntimeLocale();
  const effectiveAlt = resolveEffectiveLogoAlt(safe, locale);
  const compactUrl = resolveEffectiveCompactLogoUrl(safe);

  const header = document.getElementById('site-header');
  if (header) {
    header.style.setProperty('--dandy-logo-desktop-max-w', `${safe.desktopMaxWidth}px`);
    header.style.setProperty('--dandy-logo-mobile-max-w', `${safe.mobileMaxWidth}px`);
    header.style.setProperty('--dandy-logo-max-h', `${safe.maxHeight}px`);
  }

  const applyImg = (el: HTMLImageElement, src: string, width: number, height: number) => {
    delete el.dataset.logoFallback;
    el.setAttribute('data-fallback-src', DEFAULT_LOGO_URL);
    if (el.getAttribute('src') !== src) {
      el.setAttribute('src', src);
    }
    el.setAttribute('alt', effectiveAlt);
    el.setAttribute('width', String(width));
    el.setAttribute('height', String(height));
  };

  document.querySelectorAll<HTMLImageElement>('img[data-site-logo="desktop"]').forEach((img) => {
    applyImg(img, safe.desktopUrl || DEFAULT_LOGO_URL, safe.desktopMaxWidth, safe.maxHeight);
  });

  document.querySelectorAll<HTMLImageElement>('img[data-site-logo="compact"]').forEach((img) => {
    applyImg(img, compactUrl, safe.mobileMaxWidth, Math.min(34, safe.maxHeight));
  });

  document.querySelectorAll<HTMLImageElement>('img[data-site-logo="drawer"]').forEach((img) => {
    applyImg(img, compactUrl, Math.min(130, safe.mobileMaxWidth), Math.min(34, safe.maxHeight));
  });
}

function initStudioPreviewBridge(): void {
  const params = new URLSearchParams(window.location.search);
  const isStudioPreview = params.get('studio_preview') === '1';
  if (!isStudioPreview) return;

  document.documentElement.classList.add('dandy-studio-preview');
  studioBootstrap = readBootstrapPayload();
  currentState = studioBootstrap?.state || null;
  rawCurrentState = studioBootstrap?.rawState || studioBootstrap?.state || null;
  setStudioEditMode('edit');
  decorateStudioSectionBadges(currentState);

  // Intercept clicks in Edit Mode inside iframe so admin clicks select sections instead of navigating
  document.addEventListener(
    'click',
    (event: MouseEvent) => {
      if (currentMode !== 'edit') return;
      const target = event.target as HTMLElement | null;
      const sec = target?.closest<HTMLElement>('[data-studio-section]');
      if (!sec) return;
      const secId = sec.getAttribute('data-studio-section');
      if (!secId) return;

      // Allow hero dot/prev/next controls to inspect slide navigation even in edit mode
      if (target?.closest('[data-hero-controls]')) {
        window.parent?.postMessage(
          { type: 'STUDIO_SECTION_CLICKED', sectionId: secId },
          window.location.origin
        );
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      applyStudioPreviewHighlight(secId, false);
      window.parent?.postMessage(
        { type: 'STUDIO_SECTION_CLICKED', sectionId: secId },
        window.location.origin
      );
    },
    true
  );

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'STUDIO_SET_MODE') {
      setStudioEditMode(data.mode === 'preview' ? 'preview' : 'edit');
    } else if (data.type === 'STUDIO_SELECT_SECTION') {
      if (typeof data.sectionId === 'string' && data.sectionId) {
        applyStudioPreviewHighlight(data.sectionId, true);
      }
    } else if (data.type === 'STUDIO_RELOAD') {
      window.location.reload();
    } else if (data.type === 'STUDIO_UPDATE_STATE') {
      const mainEl = document.getElementById('main-content');
      if (!mainEl || !rawCurrentState) return;

      const locale = getRuntimeLocale();
      rawCurrentState = mergeStudioPreviewState(rawCurrentState, data.state);
      currentState =
        locale === 'en'
          ? resolveLocalizedHomepageStudioState(rawCurrentState, 'en', EN_HOMEPAGE_STUDIO_OVERLAY)
          : rawCurrentState;
      updateSiteBrandingDom(currentState);
      updateHeroDom(currentState);
      updateTrustDom(currentState);
      updateCategoriesDom(currentState);
      updateDynamicProductSectionDom(currentState, 'offers', studioBootstrap);
      updateDynamicProductSectionDom(currentState, 'newArrivals', studioBootstrap);
      updatePromoBannerDom(currentState);
      updateBlogDom(currentState, studioBootstrap);
      updateReviewsDom(currentState);
      syncCustomSectionsDom(mainEl, currentState, studioBootstrap);
      syncOrderAndVisibilityDom(mainEl, currentState, Boolean(studioBootstrap?.showPinkFriday));
      decorateStudioSectionBadges(currentState);
    }
  });

  // Notify parent Studio dashboard that preview frame is ready for state sync
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'STUDIO_PREVIEW_READY' }, window.location.origin);
  }
}

export function initHomepageStudio(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (initialized) return;
  initialized = true;

  initHeroControls();
  initFaqDelegation();
  initStudioPreviewBridge();
}
