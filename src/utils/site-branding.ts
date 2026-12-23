/**
 * DANDY COSMETICS — GLOBAL SITE BRANDING (LOGO) UTILITY
 * Isolated RTDB node: settings/siteBranding/logo
 * Shared safely between Astro SSR, Admin Studio, and client live preview.
 * Strictly fail-closed: invalid URLs or fetch failures fall back to /assets/images/logo.png.
 */

export const DEFAULT_LOGO_URL = '/assets/images/logo.png';
export const DEFAULT_LOGO_ALT = 'Dandy Cosmetics';
export const SITE_BRANDING_RTDB_PATH = 'settings/siteBranding/logo';
export const SITE_BRANDING_RTDB_URL =
  'https://dandy-562fc-default-rtdb.europe-west1.firebasedatabase.app/settings/siteBranding/logo.json';

export const LOGO_BOUNDS = {
  desktopMaxWidth: { min: 60, max: 240, fallback: 140 },
  mobileMaxWidth: { min: 56, max: 180, fallback: 118 },
  maxHeight: { min: 24, max: 52, fallback: 38 },
} as const;

export interface SiteBrandingLogoConfig {
  desktopUrl: string;
  compactUrl: string;
  altAr: string;
  altEn: string;
  desktopMaxWidth: number;
  mobileMaxWidth: number;
  maxHeight: number;
  updatedAt: number;
}

export interface LogoUrlValidationResult {
  valid: boolean;
  url: string;
  reason?: string;
}

const UNSAFE_SCHEME_PATTERN = /^(javascript|data|blob|vbscript|file|filesystem):/i;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f<>'"`\\]/;
const CACHE_TTL_MS = 30_000;

let cachedBranding: { value: SiteBrandingLogoConfig; expiresAt: number } | null = null;

export function invalidateSiteBrandingCache(): void {
  cachedBranding = null;
}

export function getDefaultSiteBrandingLogo(): SiteBrandingLogoConfig {
  return {
    desktopUrl: DEFAULT_LOGO_URL,
    compactUrl: '',
    altAr: DEFAULT_LOGO_ALT,
    altEn: DEFAULT_LOGO_ALT,
    desktopMaxWidth: LOGO_BOUNDS.desktopMaxWidth.fallback,
    mobileMaxWidth: LOGO_BOUNDS.mobileMaxWidth.fallback,
    maxHeight: LOGO_BOUNDS.maxHeight.fallback,
    updatedAt: 0,
  };
}

/**
 * Validates and sanitizes logo URLs.
 * Permits only https://, http://, or safe same-origin absolute paths (/assets/...).
 * Rejects javascript:, data:, blob:, vbscript:, file:, protocol-relative //, and HTML/control chars.
 */
export function sanitizeLogoUrl(raw: unknown): LogoUrlValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, url: '', reason: 'EMPTY' };
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') {
    return { valid: false, url: '', reason: 'EMPTY' };
  }
  if (trimmed.length > 1024) {
    return { valid: false, url: '', reason: 'TOO_LONG' };
  }
  if (CONTROL_CHAR_PATTERN.test(trimmed) || /\s/.test(trimmed)) {
    return { valid: false, url: '', reason: 'UNSAFE_CHARS' };
  }
  if (UNSAFE_SCHEME_PATTERN.test(trimmed)) {
    return { valid: false, url: '', reason: 'UNSAFE_SCHEME' };
  }
  if (trimmed.startsWith('//')) {
    return { valid: false, url: '', reason: 'PROTOCOL_RELATIVE' };
  }
  if (trimmed.startsWith('/')) {
    // Same-origin relative path only
    if (trimmed.includes('..')) {
      return { valid: false, url: '', reason: 'PATH_TRAVERSAL' };
    }
    return { valid: true, url: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol !== 'https:' && protocol !== 'http:') {
      return { valid: false, url: '', reason: 'UNSUPPORTED_PROTOCOL' };
    }
    if (!parsed.hostname) {
      return { valid: false, url: '', reason: 'INVALID_HOST' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', reason: 'INVALID_URL' };
  }
}

/**
 * Detects external http:// URLs that may trigger mixed-content blocking on HTTPS storefronts.
 * Local relative paths (/assets/...) and https:// URLs return false.
 */
export function isMixedContentHttpUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('/')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol.toLowerCase() === 'http:';
  } catch {
    return false;
  }
}

/**
 * Pure helper to classify a logo URL test result from Image natural dimensions.
 * Text format validation alone never counts as proof of a loadable image.
 */
export function evaluateLogoImageLoadResult(
  naturalWidth: number,
  naturalHeight: number
): { loaded: boolean; width: number; height: number } {
  const w = Number(naturalWidth);
  const h = Number(naturalHeight);
  if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
    return { loaded: true, width: Math.round(w), height: Math.round(h) };
  }
  return { loaded: false, width: 0, height: 0 };
}

function sanitizeAltText(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[<>]/g, '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, 120);
}

function clampBound(
  raw: unknown,
  bounds: { min: number; max: number; fallback: number }
): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return bounds.fallback;
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(num)));
}

/**
 * Normalizes raw RTDB or postMessage payload into a safe, bounded logo config.
 */
export function sanitizeSiteBrandingLogo(raw: unknown): SiteBrandingLogoConfig {
  const defaults = getDefaultSiteBrandingLogo();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  const desktopCheck = sanitizeLogoUrl(obj.desktopUrl);
  const compactCheck = sanitizeLogoUrl(obj.compactUrl);
  const rawUpdatedAt = Number(obj.updatedAt);

  return {
    desktopUrl: desktopCheck.valid ? desktopCheck.url : defaults.desktopUrl,
    compactUrl: compactCheck.valid ? compactCheck.url : '',
    altAr: sanitizeAltText(obj.altAr, defaults.altAr),
    altEn: sanitizeAltText(obj.altEn, defaults.altEn),
    desktopMaxWidth: clampBound(obj.desktopMaxWidth, LOGO_BOUNDS.desktopMaxWidth),
    mobileMaxWidth: clampBound(obj.mobileMaxWidth, LOGO_BOUNDS.mobileMaxWidth),
    maxHeight: clampBound(obj.maxHeight, LOGO_BOUNDS.maxHeight),
    updatedAt: Number.isFinite(rawUpdatedAt) && rawUpdatedAt > 0 ? Math.floor(rawUpdatedAt) : 0,
  };
}

export function resolveEffectiveLogoAlt(
  branding: SiteBrandingLogoConfig | null | undefined,
  locale: 'ar' | 'en' = 'ar'
): string {
  const safe = branding ? sanitizeSiteBrandingLogo(branding) : getDefaultSiteBrandingLogo();
  return locale === 'en' ? safe.altEn || DEFAULT_LOGO_ALT : safe.altAr || DEFAULT_LOGO_ALT;
}

export function resolveEffectiveCompactLogoUrl(
  branding: SiteBrandingLogoConfig | null | undefined
): string {
  const safe = branding ? sanitizeSiteBrandingLogo(branding) : getDefaultSiteBrandingLogo();
  return safe.compactUrl || safe.desktopUrl || DEFAULT_LOGO_URL;
}

/**
 * Fetches public logo branding from Firebase RTDB with short TTL caching and fail-closed fallback.
 */
export async function getSiteBrandingLogo(
  options: { bypassCache?: boolean; timeoutMs?: number } = {}
): Promise<SiteBrandingLogoConfig> {
  const now = Date.now();
  if (!options.bypassCache && cachedBranding && now < cachedBranding.expiresAt) {
    return cachedBranding.value;
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 3500;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(SITE_BRANDING_RTDB_URL, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'User-Agent': 'Dandy-Astro-SSR/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      return cachedBranding?.value || getDefaultSiteBrandingLogo();
    }
    const raw = await res.json();
    const sanitized = sanitizeSiteBrandingLogo(raw);
    cachedBranding = {
      value: sanitized,
      expiresAt: now + CACHE_TTL_MS,
    };
    return sanitized;
  } catch {
    return cachedBranding?.value || getDefaultSiteBrandingLogo();
  } finally {
    clearTimeout(timer);
  }
}
