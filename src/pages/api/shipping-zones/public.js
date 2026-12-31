export const prerender = false;

// src/pages/api/shipping-zones/public.js
// Public read-only API endpoint returning enabled custom shipping zones only.
// On fetch failure, returns ok: false with loadFailed: true so callers fall back
// safely to legacy governorate rates (never 0 EGP).
import { getShippingZonesConfig } from '../../../utils/shipping-zones-server.ts';
import {
  getActiveShippingPricingSchedule,
  SHIPPING_CURRENCY,
} from '../../../utils/shipping-zones.ts';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function GET() {
  try {
    const config = await getShippingZonesConfig({ bypassCache: false });
    if (config.loadFailed) {
      return new Response(
        JSON.stringify({
          success: false,
          ok: false,
          loadFailed: true,
          currency: SHIPPING_CURRENCY,
          zones: [],
        }),
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const publicZones = config.zones
      .filter((z) => z && z.enabled === true)
      .map((z) => ({
        id: z.id,
        governorate: z.governorate,
        city: z.city,
        area: z.area,
        shippingFee: z.shippingFee,
        currency: z.currency || SHIPPING_CURRENCY,
        enabled: true,
      }));

    const serverNowMs = Date.now();
    const pricingSchedule = getActiveShippingPricingSchedule(serverNowMs);

    return new Response(
      JSON.stringify({
        success: true,
        ok: true,
        loadFailed: false,
        currency: SHIPPING_CURRENCY,
        source: config.source,
        serverNowMs,
        pricing: {
          version: pricingSchedule.version,
          is2027Active: pricingSchedule.is2027Active,
          effectiveTimezone: pricingSchedule.effectiveTimezone,
          effectiveDateCairo: pricingSchedule.effectiveDateCairo,
        },
        zones: publicZones,
      }),
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[ShippingZones Public API] Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        ok: false,
        loadFailed: true,
        currency: SHIPPING_CURRENCY,
        zones: [],
      }),
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
