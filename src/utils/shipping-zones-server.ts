/**
 * ============================================================================
 * DANDY COSMETICS — SHIPPING ZONES SERVER LOADER & CACHE
 * Isolated RTDB namespace: settings/shippingZones
 * Never writes to Firebase on read.
 * Never returns 0 EGP on fetch failures (flags loadFailed: true so callers
 * safely fall back to legacy governorate rates).
 * ============================================================================
 */

import {
  INITIAL_SHIPPING_ZONES,
  parseShippingZonesFromRaw,
  type ShippingZoneRecord,
} from './shipping-zones.ts';

export const SHIPPING_ZONES_RTDB_URL =
  'https://dandy-562fc-default-rtdb.europe-west1.firebasedatabase.app/settings/shippingZones.json';

const CACHE_TTL_MS = 60 * 1000;

export interface LoadedShippingZonesResult {
  ok: boolean;
  loadFailed: boolean;
  initialized: boolean;
  zones: ShippingZoneRecord[];
  updatedAt?: string;
  updatedBy?: string;
  source: 'rtdb' | 'seed' | 'error_fallback';
}

let cachedResult: { data: LoadedShippingZonesResult; expiresAt: number } | null = null;

export function invalidateShippingZonesCache(): void {
  cachedResult = null;
}

export async function getShippingZonesConfig(options: {
  bypassCache?: boolean;
  adminDb?: { ref: (path: string) => { once: (event: string) => Promise<{ val: () => unknown }> } };
  timeoutMs?: number;
} = {}): Promise<LoadedShippingZonesResult> {
  const now = Date.now();
  if (!options.bypassCache && !options.adminDb && cachedResult && cachedResult.expiresAt > now) {
    return cachedResult.data;
  }

  try {
    let raw: unknown = null;

    if (options.adminDb) {
      const snap = await options.adminDb.ref('settings/shippingZones').once('value');
      raw = snap.val();
    } else {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 4000);
      try {
        const res = await fetch(SHIPPING_ZONES_RTDB_URL, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        raw = await res.json();
      } finally {
        clearTimeout(timer);
      }
    }

    if (raw === null || raw === undefined) {
      const seedResult: LoadedShippingZonesResult = {
        ok: true,
        loadFailed: false,
        initialized: false,
        zones: INITIAL_SHIPPING_ZONES.map((z) => ({ ...z })),
        source: 'seed',
      };
      if (!options.adminDb) {
        cachedResult = { data: seedResult, expiresAt: now + CACHE_TTL_MS };
      }
      return seedResult;
    }

    const parsed = parseShippingZonesFromRaw(raw);
    const result: LoadedShippingZonesResult = {
      ok: true,
      loadFailed: false,
      initialized: parsed.initialized,
      zones: parsed.zones,
      updatedAt: parsed.updatedAt,
      updatedBy: parsed.updatedBy,
      source: parsed.initialized ? 'rtdb' : 'seed',
    };

    if (!options.adminDb) {
      cachedResult = { data: result, expiresAt: now + CACHE_TTL_MS };
    }
    return result;
  } catch (err: any) {
    console.warn('[ShippingZones] Failed to load shipping zones (falling back safely to legacy governorate rates):', err?.message || err);
    return {
      ok: false,
      loadFailed: true,
      initialized: false,
      zones: [],
      source: 'error_fallback',
    };
  }
}
