export const prerender = false;

// src/pages/api/shipping-zones/admin.js
// Protected Admin API for Shipping Zones & Regional Delivery Rates
// Isolated RTDB namespace: settings/shippingZones
// Never modifies existing orders or Firebase security rules.
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';
import {
  buildShippingZoneId,
  getInitialShippingZonesMap,
  parseShippingZonesFromRaw,
  SHIPPING_CURRENCY,
  validateShippingZoneInput,
} from '../../../utils/shipping-zones.ts';
import { invalidateShippingZonesCache } from '../../../utils/shipping-zones-server.ts';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

function getAdminApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const saEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!saEnv) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is missing');
  }

  const serviceAccount = typeof saEnv === 'string' ? JSON.parse(saEnv) : { ...saEnv };
  if (
    serviceAccount.private_key &&
    typeof serviceAccount.private_key === 'string' &&
    serviceAccount.private_key.includes('\\n')
  ) {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
  }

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
    console.warn('[ShippingZones Admin API] Auth verification failed:', err?.message);
  }
  return null;
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: NO_STORE_HEADERS });
}

function isSafeZoneId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{3,120}$/.test(id);
}

/**
 * Ensures `settings/shippingZones` is initialized from the certified PDF seed
 * on the first admin write so no Mansoura entry is ever accidentally lost.
 */
async function ensureInitializedZones(adminDb, adminEmail) {
  const ref = adminDb.ref('settings/shippingZones');
  const snap = await ref.once('value');
  const raw = snap.val();

  if (raw === null || raw === undefined) {
    const nowIso = new Date().toISOString();
    const seededMap = getInitialShippingZonesMap();
    const envelope = {
      version: 1,
      initialized: true,
      zones: seededMap,
      updatedAt: nowIso,
      updatedBy: adminEmail,
    };
    await ref.set(envelope);
    return parseShippingZonesFromRaw(envelope);
  }

  const parsed = parseShippingZonesFromRaw(raw);
  if (!parsed.initialized) {
    const nowIso = new Date().toISOString();
    const seededMap = getInitialShippingZonesMap();
    const envelope = {
      version: 1,
      initialized: true,
      zones: seededMap,
      updatedAt: nowIso,
      updatedBy: adminEmail,
    };
    await ref.set(envelope);
    return parseShippingZonesFromRaw(envelope);
  }

  return parsed;
}

export async function GET({ request }) {
  const admin = await authenticateAdmin(request);
  if (!admin) {
    return jsonResponse({ success: false, error: 'UNAUTHORIZED', message: 'غير مصرح لك بالوصول.' }, 401);
  }

  try {
    const app = getAdminApp();
    const adminDb = getDatabase(app);
    const snap = await adminDb.ref('settings/shippingZones').once('value');
    const raw = snap.val();
    const parsed = parseShippingZonesFromRaw(raw);

    return jsonResponse({
      success: true,
      initialized: parsed.initialized,
      source: parsed.initialized ? 'rtdb' : 'seed',
      updatedAt: parsed.updatedAt || null,
      updatedBy: parsed.updatedBy || null,
      currency: SHIPPING_CURRENCY,
      count: parsed.zones.length,
      zones: parsed.zones,
    });
  } catch (error) {
    console.error('[ShippingZones Admin API GET] Error:', error);
    return jsonResponse(
      { success: false, error: 'INTERNAL_ERROR', message: 'تعذر تحميل مناطق الشحن.' },
      500
    );
  }
}

export async function POST({ request }) {
  const admin = await authenticateAdmin(request);
  if (!admin) {
    return jsonResponse({ success: false, error: 'UNAUTHORIZED', message: 'غير مصرح لك بالتعديل.' }, 401);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const action = typeof body.action === 'string' ? body.action.trim().toUpperCase() : '';
    const app = getAdminApp();
    const adminDb = getDatabase(app);
    const adminEmail = String(admin.email || 'admin@dandy.com').toLowerCase();
    const nowIso = new Date().toISOString();

    if (action === 'SEED_DEFAULTS') {
      const ref = adminDb.ref('settings/shippingZones');
      const snap = await ref.once('value');
      const existing = parseShippingZonesFromRaw(snap.val());
      if (existing.initialized) {
        return jsonResponse({
          success: true,
          alreadyInitialized: true,
          message: 'مناطق الشحن مهيأة بالفعل ولم يتم استبدال أي تعديلات حالية.',
          count: existing.zones.length,
          zones: existing.zones,
        });
      }

      const seededMap = getInitialShippingZonesMap();
      await ref.set({
        version: 1,
        initialized: true,
        zones: seededMap,
        updatedAt: nowIso,
        updatedBy: adminEmail,
      });
      invalidateShippingZonesCache();
      const zones = Object.values(seededMap);
      return jsonResponse({
        success: true,
        alreadyInitialized: false,
        message: `تم حفظ ${zones.length} منطقة توصيل معتمدة للمنصورة بنجاح.`,
        count: zones.length,
        zones,
      });
    }

    if (action === 'UPSERT_ZONE') {
      const rawZone = body.zone && typeof body.zone === 'object' ? body.zone : {};
      const requestedId = typeof rawZone.id === 'string' ? rawZone.id.trim() : '';
      const isEdit = Boolean(requestedId);

      if (isEdit && !isSafeZoneId(requestedId)) {
        return jsonResponse(
          { success: false, error: 'INVALID_ZONE_ID', message: 'معرّف المنطقة غير صالح.' },
          400
        );
      }

      const current = await ensureInitializedZones(adminDb, adminEmail);
      const existingRecord = isEdit ? current.zones.find((z) => z.id === requestedId) : null;

      if (isEdit && !existingRecord) {
        return jsonResponse(
          { success: false, error: 'ZONE_NOT_FOUND', message: 'لم يتم العثور على المنطقة المطلوبة.' },
          404
        );
      }

      const validation = validateShippingZoneInput(rawZone, current.zones, {
        excludeId: isEdit ? requestedId : undefined,
      });

      if (!validation.valid || !validation.sanitized) {
        return jsonResponse(
          {
            success: false,
            error: 'VALIDATION_ERROR',
            errors: validation.errors,
            message: validation.errors[0] || 'بيانات المنطقة غير صالحة.',
          },
          400
        );
      }

      const finalId = isEdit
        ? requestedId
        : buildShippingZoneId(
            validation.sanitized.governorate,
            validation.sanitized.city,
            current.zones.map((z) => z.id)
          );

      const savedZone = {
        id: finalId,
        ...validation.sanitized,
        source: existingRecord?.source || 'admin_manual',
        updatedAt: nowIso,
        updatedBy: adminEmail,
      };

      // Partial atomic write to the single zone + envelope metadata
      await adminDb.ref('settings/shippingZones').update({
        [`zones/${finalId}`]: savedZone,
        initialized: true,
        version: 1,
        updatedAt: nowIso,
        updatedBy: adminEmail,
      });

      invalidateShippingZonesCache();

      return jsonResponse({
        success: true,
        zone: savedZone,
        action: isEdit ? 'updated' : 'created',
        message: isEdit
          ? `تم تحديث بيانات المنطقة "${savedZone.area}" بنجاح.`
          : `تمت إضافة المنطقة "${savedZone.area}" بنجاح.`,
      });
    }

    if (action === 'TOGGLE_ZONE') {
      const zoneId = typeof body.zoneId === 'string' ? body.zoneId.trim() : '';
      const enabled = Boolean(body.enabled);
      if (!isSafeZoneId(zoneId)) {
        return jsonResponse(
          { success: false, error: 'INVALID_ZONE_ID', message: 'معرّف المنطقة غير صالح.' },
          400
        );
      }

      const current = await ensureInitializedZones(adminDb, adminEmail);
      const target = current.zones.find((z) => z.id === zoneId);
      if (!target) {
        return jsonResponse(
          { success: false, error: 'ZONE_NOT_FOUND', message: 'المنطقة غير موجودة.' },
          404
        );
      }

      await adminDb.ref('settings/shippingZones').update({
        [`zones/${zoneId}/enabled`]: enabled,
        [`zones/${zoneId}/updatedAt`]: nowIso,
        [`zones/${zoneId}/updatedBy`]: adminEmail,
        updatedAt: nowIso,
        updatedBy: adminEmail,
      });

      invalidateShippingZonesCache();

      return jsonResponse({
        success: true,
        zoneId,
        enabled,
        message: enabled
          ? `تم تفعيل المنطقة "${target.area}".`
          : `تم تعطيل المنطقة "${target.area}".`,
      });
    }

    if (action === 'DELETE_ZONE') {
      const zoneId = typeof body.zoneId === 'string' ? body.zoneId.trim() : '';
      if (!isSafeZoneId(zoneId)) {
        return jsonResponse(
          { success: false, error: 'INVALID_ZONE_ID', message: 'معرّف المنطقة غير صالح.' },
          400
        );
      }

      const current = await ensureInitializedZones(adminDb, adminEmail);
      const target = current.zones.find((z) => z.id === zoneId);
      if (!target) {
        return jsonResponse(
          { success: false, error: 'ZONE_NOT_FOUND', message: 'المنطقة غير موجودة.' },
          404
        );
      }

      // Remove only from shippingZones config; historical orders keep their snapshot unchanged
      await adminDb.ref('settings/shippingZones').update({
        [`zones/${zoneId}`]: null,
        updatedAt: nowIso,
        updatedBy: adminEmail,
      });

      invalidateShippingZonesCache();

      return jsonResponse({
        success: true,
        zoneId,
        message: `تم حذف المنطقة "${target.area}". الطلبات السابقة لم تتأثر وتحتفظ بسعرها التاريخي.`,
      });
    }

    return jsonResponse(
      { success: false, error: 'UNKNOWN_ACTION', message: 'الإجراء المطلوب غير معروف.' },
      400
    );
  } catch (error) {
    console.error('[ShippingZones Admin API POST] Error:', error);
    return jsonResponse(
      { success: false, error: 'INTERNAL_ERROR', message: 'تعذر حفظ التغييرات على مناطق الشحن.' },
      500
    );
  }
}

export async function ALL() {
  return jsonResponse({ error: 'Method not allowed' }, 405);
}
