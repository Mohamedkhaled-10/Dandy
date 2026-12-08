// test/meta-pixel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function createPixelHarness({
  pathname = '/product/natural-rose-mist',
  initialLocalStorage = {},
  initialSessionStorage = {},
  throwLocalStorage = false,
  throwSessionStorage = false,
} = {}) {
  const fakeStorage = new Map(Object.entries(initialLocalStorage));
  const fakeSession = new Map(Object.entries(initialSessionStorage));
  const fbqCalls = [];
  let injectedScripts = 0;

  const mockWindow = {
    location: { pathname },
    localStorage: {
      getItem: (k) => {
        if (throwLocalStorage) throw new Error('SecurityError: localStorage blocked');
        return fakeStorage.has(k) ? fakeStorage.get(k) : null;
      },
      setItem: (k, v) => {
        if (throwLocalStorage) throw new Error('SecurityError: localStorage blocked');
        fakeStorage.set(k, String(v));
      },
    },
    sessionStorage: {
      getItem: (k) => {
        if (throwSessionStorage) throw new Error('SecurityError: Access is denied for this document');
        return fakeSession.has(k) ? fakeSession.get(k) : null;
      },
      setItem: (k, v) => {
        if (throwSessionStorage) throw new Error('SecurityError: Access is denied for this document');
        fakeSession.set(k, String(v));
      },
    },
    dispatchEvent: () => {},
    fbq: function (...args) {
      fbqCalls.push(args);
    },
  };
  mockWindow.fbq.queue = [];

  const mockDocument = {
    readyState: 'complete',
    addEventListener: () => {},
    createElement: () => ({ setAttribute: () => {}, src: '', async: true }),
    getElementsByTagName: () => [
      {
        parentNode: {
          insertBefore: () => {
            injectedScripts += 1;
          },
        },
      },
    ],
  };

  const pixelCode = fs.readFileSync(path.resolve('public/assets/js/meta-pixel.js'), 'utf8');
  const fn = new Function('window', 'document', pixelCode);
  fn(mockWindow, mockDocument);

  return {
    window: mockWindow,
    fbqCalls,
    getInjectedScriptsCount: () => injectedScripts,
    setSessionBlocked: (blocked) => {
      throwSessionStorage = blocked;
    },
  };
}

test('Meta Pixel Engine & Auto-Activation Config Validation', async (t) => {
  const pixelScriptPath = path.resolve('public/assets/js/meta-pixel.js');
  assert.ok(fs.existsSync(pixelScriptPath), 'meta-pixel.js must exist in public/assets/js');

  const content = fs.readFileSync(pixelScriptPath, 'utf8');

  await t.test('Correct Meta Pixel ID is embedded', () => {
    assert.match(content, /1678552386587380/, 'Expected Pixel ID 1678552386587380');
  });

  await t.test('Excluded routes filter is defined', () => {
    assert.match(content, /isExcludedRoute/, 'isExcludedRoute function must exist');
    assert.match(content, /\/dashboard/, 'Dashboard routes must be excluded');
    assert.match(content, /\/login/, 'Admin login must be excluded');
    assert.match(content, /\/statues/, 'Internal stats must be excluded');
    assert.match(content, /\/api\//, 'API routes must be excluded');
  });

  await t.test('Legacy consent gating is completely removed for automatic operation', () => {
    assert.doesNotMatch(content, /getConsentStatus/, 'Legacy getConsentStatus must not exist');
    assert.doesNotMatch(content, /setConsentStatus/, 'Legacy setConsentStatus must not exist');
    assert.doesNotMatch(content, /dandy_marketing_consent/, 'Legacy consent storage key must not be read');
    assert.doesNotMatch(content, /dandy_consent_choice/, 'Legacy consent choice key must not be read');
    assert.match(content, /window\.fbq\('consent',\s*'grant'\)/, 'Automatic init must grant consent');
    assert.match(content, /window\.fbq\('init',\s*PIXEL_ID\)/, 'Automatic init must initialize PIXEL_ID');
  });

  await t.test('Standard events are implemented', () => {
    assert.match(content, /trackViewContent/, 'trackViewContent must exist');
    assert.match(content, /trackAddToCart/, 'trackAddToCart must exist');
    assert.match(content, /trackSearch/, 'trackSearch must exist');
    assert.match(content, /trackInitiateCheckout/, 'trackInitiateCheckout must exist');
    assert.match(content, /trackPurchase/, 'trackPurchase must exist');
  });

  await t.test('Duplicate purchase prevention mechanism exists and is protected by try/catch', () => {
    assert.match(content, /dandy_meta_purchase_fired_/, 'Purchase deduplication key must exist');
    assert.match(content, /try\s*\{\s*var\s+sStorage\s*=\s*window\.sessionStorage;/, 'sessionStorage access must be wrapped in try/catch');
    assert.match(content, /sStorage\.setItem\(storageKey,\s*'true'\);/, 'sessionStorage setItem must exist');
  });
});

test('BaseLayout & Consent UI Removal Validation', () => {
  const baseLayoutPath = path.resolve('src/layouts/BaseLayout.astro');
  const layoutContent = fs.readFileSync(baseLayoutPath, 'utf8');

  assert.match(layoutContent, /\/assets\/js\/meta-pixel\.js/, 'BaseLayout must include meta-pixel.js');
  assert.doesNotMatch(layoutContent, /ConsentBanner/, 'BaseLayout must NOT import or render ConsentBanner');
  assert.equal(
    fs.existsSync(path.resolve('src/components/ConsentBanner.astro')),
    false,
    'ConsentBanner.astro component must be removed'
  );
});

test('Cart InitiateCheckout & Invoice Purchase Integration Checks', () => {
  const cartClientContent = fs.readFileSync(path.resolve('src/scripts/cart-client.ts'), 'utf8');
  assert.match(cartClientContent, /step === 2 && !hasFiredInitiateCheckout/, 'InitiateCheckout must be tied to advancing to Step 2');
  assert.match(cartClientContent, /trackInitiateCheckout/, 'cart-client must invoke DandyMeta.trackInitiateCheckout');

  const invoiceClientContent = fs.readFileSync(path.resolve('src/scripts/invoice-client.ts'), 'utf8');
  assert.match(invoiceClientContent, /window\.DandyMeta\.trackPurchase\(order\)/, 'invoice-client must invoke trackPurchase on validated order snapshot');
});

test('PrivacyPolicyView discloses automatic Meta Pixel factually without consent controls', () => {
  const privacyContent = fs.readFileSync(path.resolve('src/components/views/PrivacyPolicyView.astro'), 'utf8');

  assert.match(privacyContent, /1678552386587380/, 'Privacy policy must disclose Meta Pixel ID 1678552386587380');
  assert.match(privacyContent, /PageView/, 'Privacy policy must disclose PageView event');
  assert.match(privacyContent, /ViewContent/, 'Privacy policy must disclose ViewContent event');
  assert.match(privacyContent, /AddToCart/, 'Privacy policy must disclose AddToCart event');
  assert.match(privacyContent, /InitiateCheckout/, 'Privacy policy must disclose InitiateCheckout event');
  assert.match(privacyContent, /Purchase/, 'Privacy policy must disclose Purchase event');
  assert.doesNotMatch(privacyContent, /btn-grant-consent/, 'Privacy policy must NOT render grant consent control');
  assert.doesNotMatch(privacyContent, /btn-revoke-consent/, 'Privacy policy must NOT render revoke consent control');
  assert.doesNotMatch(privacyContent, /dandy-consent-control/, 'Privacy policy must NOT include legacy consent control box');
});

test('Functional Simulation: Automatic Pixel Initialization, Legacy Storage Ignored, Excluded Routes & Events', async (t) => {
  await t.test('1. Fresh visitor initializes automatically and sends PageView once', () => {
    const h = createPixelHarness({ pathname: '/' });
    assert.equal(h.window.DandyMeta.isInitialized(), true);
    assert.ok(h.fbqCalls.some((c) => c[0] === 'consent' && c[1] === 'grant'));
    assert.ok(h.fbqCalls.some((c) => c[0] === 'init' && c[1] === '1678552386587380'));
    const pageViews = h.fbqCalls.filter((c) => c[0] === 'track' && c[1] === 'PageView');
    assert.equal(pageViews.length, 1, 'PageView should fire once on load');

    // Calling init() again must not duplicate PageView
    h.window.DandyMeta.init();
    const pageViewsAfter = h.fbqCalls.filter((c) => c[0] === 'track' && c[1] === 'PageView');
    assert.equal(pageViewsAfter.length, 1, 'PageView must not duplicate');
  });

  await t.test('2. Legacy "denied" or "refused" consent in localStorage is completely ignored', () => {
    const h = createPixelHarness({
      pathname: '/all-products',
      initialLocalStorage: {
        dandy_marketing_consent: 'denied',
        dandy_consent_choice: 'refused',
      },
    });
    assert.equal(h.window.DandyMeta.isInitialized(), true);
    assert.ok(h.fbqCalls.some((c) => c[0] === 'track' && c[1] === 'PageView'));
    assert.equal(
      h.window.DandyMeta.trackViewContent({ id: '-OvPpP6udx6LlLOL9O34', name: 'Cleanser', price: 175 }),
      true
    );
  });

  await t.test('3. Legacy "granted" value also initializes normally without errors', () => {
    const h = createPixelHarness({
      pathname: '/en/special-offers',
      initialLocalStorage: {
        dandy_marketing_consent: 'granted',
        dandy_consent_choice: 'all',
      },
    });
    assert.equal(h.window.DandyMeta.isInitialized(), true);
    assert.ok(h.fbqCalls.some((c) => c[0] === 'track' && c[1] === 'PageView'));
  });

  await t.test('4. Excluded internal routes never initialize or send events', () => {
    for (const route of ['/dashboard', '/dashboard-order', '/login', '/statues', '/api/create-order']) {
      const h = createPixelHarness({ pathname: route });
      assert.equal(h.window.DandyMeta.isExcludedRoute(), true, `Expected ${route} to be excluded`);
      assert.equal(h.window.DandyMeta.isInitialized(), false, `Pixel must not init on ${route}`);
      assert.equal(h.fbqCalls.length, 0, `No fbq calls allowed on ${route}`);
      assert.equal(h.window.DandyMeta.track('PageView'), false, `Tracking blocked on ${route}`);
    }
  });

  await t.test('5. All standard storefront events fire cleanly with EGP currency and stripped IDs', () => {
    const h = createPixelHarness({ pathname: '/cart' });

    assert.equal(
      h.window.DandyMeta.trackViewContent({ id: '-OvPo-cuVeLHWSU8KQ22::v1', name: 'Serum', price: 275 }),
      true
    );
    assert.equal(
      h.window.DandyMeta.trackAddToCart({ id: '-OvPpP6udx6LlLOL9O34', name: 'Cleanser', price: 175, quantity: 2 }),
      true
    );
    assert.equal(h.window.DandyMeta.trackSearch('shampoo'), true);
    assert.equal(h.window.DandyMeta.trackSearch('a'), false, 'Single-char search ignored');
    assert.equal(
      h.window.DandyMeta.trackInitiateCheckout(
        [{ id: '-OvPpP6udx6LlLOL9O34', quantity: 2, price: 175 }],
        350
      ),
      true
    );

    const vc = h.fbqCalls.find((c) => c[1] === 'ViewContent');
    assert.deepEqual(vc[2].content_ids, ['-OvPo-cuVeLHWSU8KQ22']);
    assert.equal(vc[2].currency, 'EGP');

    const atc = h.fbqCalls.find((c) => c[1] === 'AddToCart');
    assert.equal(atc[2].value, 350);
    assert.equal(atc[2].num_items, 2);

    const ic = h.fbqCalls.find((c) => c[1] === 'InitiateCheckout');
    assert.equal(ic[2].value, 350);
  });

  await t.test('6. Purchase validation rejects invalid orders, fires once, and deduplicates', () => {
    const h = createPixelHarness({ pathname: '/invoice' });

    assert.equal(h.window.DandyMeta.trackPurchase(null), false);
    assert.equal(h.window.DandyMeta.trackPurchase({}), false);
    assert.equal(h.window.DandyMeta.trackPurchase({ invoiceCode: 'DNY-1', products: [], totalAmount: 200 }), false);
    assert.equal(
      h.window.DandyMeta.trackPurchase({
        invoiceCode: 'DNY-2',
        products: [{ id: 'p1', quantity: 1, price: 0 }],
        totalAmount: 0,
      }),
      false
    );

    const validOrder = {
      invoiceCode: 'DNY-998877',
      totalAmount: 450,
      products: [
        { id: 'prod_mist::scent_rose', name: 'Rose Mist', quantity: 1, price: 200 },
        {
          type: 'collection',
          name: 'Pink Friday Hair Set',
          quantity: 1,
          items: [{ productId: 'prod_shampoo' }, { productId: 'prod_oil' }],
        },
      ],
    };

    assert.equal(h.window.DandyMeta.trackPurchase(validOrder), true);
    const purchaseCall = h.fbqCalls.find((c) => c[0] === 'track' && c[1] === 'Purchase');
    assert.ok(purchaseCall);
    assert.equal(purchaseCall[2].transaction_id, 'DNY-998877');
    assert.equal(purchaseCall[2].value, 450);
    assert.equal(purchaseCall[2].currency, 'EGP');
    assert.deepEqual(purchaseCall[2].content_ids, ['prod_mist', 'prod_shampoo', 'prod_oil']);
    assert.equal(purchaseCall[3].eventID, 'DNY-998877');

    // Deduplicated repeat call
    assert.equal(h.window.DandyMeta.trackPurchase(validOrder), false);
  });

  await t.test('7. Browser SecurityError on localStorage and sessionStorage does not break tracking', () => {
    const h = createPixelHarness({
      pathname: '/invoice',
      throwLocalStorage: true,
      throwSessionStorage: true,
    });

    assert.equal(h.window.DandyMeta.isInitialized(), true);
    assert.doesNotThrow(() => {
      const fired = h.window.DandyMeta.trackPurchase({
        invoiceCode: 'DNY-PRIV-123',
        totalAmount: 300,
        products: [{ id: 'p_serum', quantity: 1, price: 300 }],
      });
      assert.equal(fired, true);
    });
  });
});
