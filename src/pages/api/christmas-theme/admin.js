export const prerender = false;

// src/pages/api/christmas-theme/admin.js
// Protected Admin API for Dandy Christmas (Winter Rose) Seasonal Theme
// Isolated namespace: settings/christmasTheme (never touches settings/pinkFriday)
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import {
  INITIAL_CHRISTMAS_THEME,
  sanitizeChristmasThemeConfig,
  validateChristmasDates,
  evaluateChristmasThemeState,
  invalidateChristmasThemeCache,
} from '../../../utils/christmas-theme-server.ts';

function getAdminApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const saEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!saEnv) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is missing');
  }

  const serviceAccount = typeof saEnv === 'string' ? JSON.parse(saEnv) : saEnv;

  return initializeApp({
    credential: cert(serviceAccount),
    databaseURL: 'https://dandy-562fc-default-rtdb.europe-west1.firebasedatabase.app',
  });
}

async function authenticateAdmin(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.substring(7).trim();
  if (!idToken) return null;

  try {
    const app = getAdminApp();
    const adminAuth = getAuth(app);
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (decoded && decoded.email && decoded.email.toLowerCase() === 'admin@dandy.com') {
      return decoded;
    }
  } catch (err) {
    console.warn('[ChristmasTheme Admin API] Auth verification failed:', err?.message);
  }
  return null;
}

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function GET({ request }) {
  const admin = await authenticateAdmin(request);
  if (!admin) {
    return new Response(JSON.stringify({ success: false, error: 'UNAUTHORIZED' }), {
      status: 401,
      headers: NO_STORE_HEADERS,
    });
  }

  try {
    const app = getAdminApp();
    const adminDb = getDatabase(app);
    const snap = await adminDb.ref('settings/christmasTheme').once('value');
    const data = snap.val();

    if (!data || (!data.draft && !data.published)) {
      const baseline = structuredClone(INITIAL_CHRISTMAS_THEME);
      return new Response(
        JSON.stringify({
          success: true,
          draft: baseline,
          published: null,
          status: 'disabled',
          isActive: false,
          isVisible: false,
        }),
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const draft = sanitizeChristmasThemeConfig(data.draft || data.published || INITIAL_CHRISTMAS_THEME, {
      preserveMetadata: true,
    });
    const published = data.published
      ? sanitizeChristmasThemeConfig(data.published, { preserveMetadata: true })
      : null;
    const evaluated = evaluateChristmasThemeState(published);

    return new Response(
      JSON.stringify({
        success: true,
        draft,
        published,
        status: evaluated.status,
        isActive: evaluated.isActive,
        isVisible: evaluated.isVisible,
      }),
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[ChristmasTheme Admin API GET] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error?.message || 'INTERNAL_ERROR' }),
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST({ request }) {
  const admin = await authenticateAdmin(request);
  if (!admin) {
    return new Response(JSON.stringify({ success: false, error: 'UNAUTHORIZED' }), {
      status: 401,
      headers: NO_STORE_HEADERS,
    });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return new Response(JSON.stringify({ success: false, error: 'INVALID_JSON' }), {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }

    const { action, themeData } = body;
    const app = getAdminApp();
    const adminDb = getDatabase(app);
    let adminFs;
    try {
      adminFs = getFirestore(app);
    } catch {
      // Optional Firestore activity log
    }

    const nowIso = new Date().toISOString();

    if (action === 'save_draft') {
      if (!themeData || typeof themeData !== 'object') {
        return new Response(JSON.stringify({ success: false, error: 'INVALID_PAYLOAD' }), {
          status: 400,
          headers: NO_STORE_HEADERS,
        });
      }

      const sanitized = sanitizeChristmasThemeConfig(themeData);
      const dateCheck = validateChristmasDates(sanitized.startAt, sanitized.endAt);
      if (!dateCheck.valid) {
        return new Response(
          JSON.stringify({
            success: false,
            error: dateCheck.reason,
            message: 'تواريخ البداية والنهاية غير صالحة',
          }),
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const draftPayload = {
        ...sanitized,
        updatedAt: nowIso,
        updatedBy: admin.email,
      };

      await adminDb.ref('settings/christmasTheme/draft').set(draftPayload);
      invalidateChristmasThemeCache();

      if (adminFs) {
        try {
          await adminFs.collection('change_logs').add({
            adminEmail: admin.email,
            action: 'حفظ مسودة ثيم الكريسماس (Winter Rose)',
            timestamp: FieldValue.serverTimestamp(),
          });
        } catch (fsErr) {
          console.warn('[change_logs] Error writing log:', fsErr?.message);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'تم حفظ المسودة بنجاح دون التأثير على المتجر المنشور',
          draft: draftPayload,
        }),
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'publish') {
      let source = themeData;
      if (!source || typeof source !== 'object') {
        const draftSnap = await adminDb.ref('settings/christmasTheme/draft').once('value');
        source = draftSnap.val();
      }
      if (!source || typeof source !== 'object') {
        return new Response(JSON.stringify({ success: false, error: 'DRAFT_NOT_FOUND' }), {
          status: 400,
          headers: NO_STORE_HEADERS,
        });
      }

      const sanitized = sanitizeChristmasThemeConfig(source);
      const dateCheck = validateChristmasDates(sanitized.startAt, sanitized.endAt);
      if (!dateCheck.valid) {
        return new Response(
          JSON.stringify({
            success: false,
            error: dateCheck.reason,
            message: 'لا يمكن النشر: تواريخ بداية ونهاية الثيم غير صالحة',
          }),
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const publishedPayload = {
        ...sanitized,
        unpublished: false,
        unpublishedAt: null,
        unpublishedBy: null,
        publishedAt: nowIso,
        publishedBy: admin.email,
        updatedAt: nowIso,
        updatedBy: admin.email,
      };

      await Promise.all([
        adminDb.ref('settings/christmasTheme/draft').set(publishedPayload),
        adminDb.ref('settings/christmasTheme/published').set(publishedPayload),
      ]);
      invalidateChristmasThemeCache();

      const evaluated = evaluateChristmasThemeState(publishedPayload);

      if (adminFs) {
        try {
          await adminFs.collection('change_logs').add({
            adminEmail: admin.email,
            action: publishedPayload.enabled
              ? 'اعتماد ونشر ثيم الكريسماس (Winter Rose)'
              : 'نشر إيقاف ثيم الكريسماس (Winter Rose)',
            timestamp: FieldValue.serverTimestamp(),
          });
        } catch (fsErr) {
          console.warn('[change_logs] Error writing log:', fsErr?.message);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: publishedPayload.enabled
            ? 'تم اعتماد ونشر ثيم الكريسماس بنجاح'
            : 'تم نشر حالة الإيقاف للثيم بنجاح',
          draft: publishedPayload,
          published: publishedPayload,
          status: evaluated.status,
          isActive: evaluated.isActive,
          isVisible: evaluated.isVisible,
        }),
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'unpublish') {
      const [pubSnap, draftSnap] = await Promise.all([
        adminDb.ref('settings/christmasTheme/published').once('value'),
        adminDb.ref('settings/christmasTheme/draft').once('value'),
      ]);
      const basePublished = sanitizeChristmasThemeConfig(
        pubSnap.val() || draftSnap.val() || INITIAL_CHRISTMAS_THEME,
        { preserveMetadata: true }
      );
      const baseDraft = sanitizeChristmasThemeConfig(draftSnap.val() || basePublished, {
        preserveMetadata: true,
      });

      const unpublishedPayload = {
        ...basePublished,
        enabled: false,
        unpublished: true,
        unpublishedAt: nowIso,
        unpublishedBy: admin.email,
        updatedAt: nowIso,
        updatedBy: admin.email,
      };
      const updatedDraft = {
        ...baseDraft,
        enabled: false,
        unpublished: true,
        unpublishedAt: nowIso,
        unpublishedBy: admin.email,
        updatedAt: nowIso,
        updatedBy: admin.email,
      };

      await Promise.all([
        adminDb.ref('settings/christmasTheme/published').set(unpublishedPayload),
        adminDb.ref('settings/christmasTheme/draft').set(updatedDraft),
      ]);
      invalidateChristmasThemeCache();

      if (adminFs) {
        try {
          await adminFs.collection('change_logs').add({
            adminEmail: admin.email,
            action: 'إيقاف وإلغاء نشر ثيم الكريسماس فوراً',
            timestamp: FieldValue.serverTimestamp(),
          });
        } catch (fsErr) {
          console.warn('[change_logs] Error writing log:', fsErr?.message);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'تم إيقاف الثيم وإلغاء نشره على المتجر فوراً',
          draft: updatedDraft,
          published: unpublishedPayload,
          status: 'unpublished',
          isActive: false,
          isVisible: false,
        }),
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'restore_published') {
      const pubSnap = await adminDb.ref('settings/christmasTheme/published').once('value');
      const published = pubSnap.val();
      if (!published || typeof published !== 'object') {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'NO_PUBLISHED_VERSION',
            message: 'لا توجد نسخة منشورة سابقة لاستعادتها',
          }),
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const restoredDraft = {
        ...sanitizeChristmasThemeConfig(published, { preserveMetadata: true }),
        updatedAt: nowIso,
        updatedBy: admin.email,
      };

      await adminDb.ref('settings/christmasTheme/draft').set(restoredDraft);
      invalidateChristmasThemeCache();

      return new Response(
        JSON.stringify({
          success: true,
          message: 'تمت استعادة آخر نسخة منشورة إلى المسودة',
          draft: restoredDraft,
        }),
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    return new Response(JSON.stringify({ success: false, error: 'UNKNOWN_ACTION' }), {
      status: 400,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    console.error('[ChristmasTheme Admin API POST] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error?.message || 'INTERNAL_ERROR' }),
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
