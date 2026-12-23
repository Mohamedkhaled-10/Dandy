export const prerender = false;

// src/pages/api/christmas-theme/public.js
// Fail-closed public API endpoint returning only active storefront Christmas Theme fields.
import {
  CHRISTMAS_THEME_TIMEZONE,
  getPublishedChristmasTheme,
} from '../../../utils/christmas-theme-server.ts';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function GET() {
  try {
    const payload = await getPublishedChristmasTheme(true);
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    console.error('[ChristmasTheme Public API] Error:', error);
    return new Response(
      JSON.stringify({
        enabled: false,
        isVisible: false,
        status: 'disabled',
        timezone: CHRISTMAS_THEME_TIMEZONE,
      }),
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }
}
