/**
 * Dandy Cosmetics — Scoped, Non-Blocking Interactive Snow Click/Gust Handler
 * Triggers gentle localized powder bursts ONLY when clicking safe decorative
 * snowy zones — never interferes with links, buttons, forms, product cards, or checkout.
 */

export interface SnowInteractionOptions {
  enabled: boolean;
  clickGust: boolean;
  clickBurst: boolean;
  burstIntensity: number;
  onGust: (strength: number) => void;
  onBurst: (x: number, y: number, strength: number) => void;
}

const INTERACTIVE_BLOCKLIST =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [data-product-action], .dandy-pcard-cta, .dandy-pcard-body, .dandy-nav-link, .ct-greeting-bar__close, .ct-promo-banner__cta';

const SAFE_SNOW_ZONES =
  '[data-christmas-snow-surface="hero"], [data-christmas-snow-surface="promo-banner"], [data-christmas-snow-surface="footer"], [data-christmas-snow-surface="heading"], .dandy-hero-visual, .ct-promo-banner__inner, .dandy-footer';

export function attachSnowInteractions(initialOpts: SnowInteractionOptions) {
  let opts = { ...initialOpts };
  let lastTriggerAt = 0;

  const onClick = (e: MouseEvent) => {
    if (!opts.enabled) return;
    if (!opts.clickGust && !opts.clickBurst) return;
    const now = performance.now();
    if (now - lastTriggerAt < 450) return; // Gentle cooldown prevents rapid spam

    const target = e.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;

    // Never interfere with real shopping, navigation, or form controls
    if (target.closest(INTERACTIVE_BLOCKLIST)) return;

    // Only react inside approved snowy decorative zones
    if (!target.closest(SAFE_SNOW_ZONES)) return;

    lastTriggerAt = now;
    if (opts.clickBurst) {
      opts.onBurst(e.clientX, e.clientY, opts.burstIntensity);
    }
    if (opts.clickGust) {
      opts.onGust(Math.min(1.3, opts.burstIntensity * 0.72));
    }
  };

  document.addEventListener('click', onClick, { passive: true });

  return {
    update(next: Partial<SnowInteractionOptions>) {
      opts = { ...opts, ...next };
    },
    destroy() {
      document.removeEventListener('click', onClick);
    },
  };
}
