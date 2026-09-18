/**
 * Verifies that a configured WhatsApp number produces a working order button.
 *
 * The storefront caches public settings for five minutes (deliberately — see
 * `lib/api/public.ts`), so this sets a number and then waits out that window before
 * checking the rendered page. Waiting is the honest test: it proves the button appears
 * through the normal caching path rather than through a cache I bypassed.
 *
 * The number is cleared again at the end, whatever happens.
 */

const API = process.env.API_BASE_URL ?? 'http://localhost:3001';
const SITE = process.env.SITE_BASE_URL ?? 'http://localhost:3000';
const ORIGIN = process.env.ALLOWED_ORIGIN ?? 'http://localhost:3000';
const USERNAME = process.env.ADMIN_USERNAME ?? 'owner';
const PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const TEST_NUMBER = '96170123456';
const CACHE_WINDOW_MS = 310_000;

if (!PASSWORD) {
  console.error('ADMIN_PASSWORD is required.');
  process.exit(1);
}

const api = (path, options = {}) =>
  fetch(`${API}/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...(options.headers ?? {}) },
  });

const login = await api('/admin/auth/login', {
  method: 'POST',
  body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
});

if (login.status !== 200) {
  console.error(`Sign-in failed (${login.status}). Is the API running?`);
  process.exit(1);
}

const cookies = (login.headers.getSetCookie?.() ?? []).map((line) => line.split(';')[0]);
const cookieHeader = cookies.join('; ');
const csrf = cookies.find((entry) => entry.startsWith('admin_csrf='))?.split('=')[1];

const authed = (path, options = {}) =>
  api(path, {
    ...options,
    headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrf, ...(options.headers ?? {}) },
  });

let failures = 0;
const report = (ok, message) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${message}`);
};

try {
  const set = await authed('/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify({ whatsappNumber: TEST_NUMBER }),
  });
  report(set.status === 200, 'number configured');

  const catalogue = await (await api('/public/products?pageSize=1')).json();
  const product = catalogue.data.items[0];

  console.log(`Waiting ${CACHE_WINDOW_MS / 1000}s for the storefront settings cache to expire…`);
  await new Promise((resolve) => setTimeout(resolve, CACHE_WINDOW_MS));

  const html = await (await fetch(`${SITE}/products/${product.slug}`)).text();

  report(html.includes('اطلب عبر واتساب'), 'the product page shows an order button');

  report(
    html.includes(`wa.me/${TEST_NUMBER}`),
    'the button links to the configured WhatsApp number',
  );

  // The prefilled message must name the product and carry its code and price, so the
  // owner knows what the enquiry is about without asking.
  const decoded = decodeURIComponent(html);

  report(
    decoded.includes('أود الاستفسار عن') && decoded.includes(product.name),
    'the prefilled message asks about the specific product',
  );

  report(
    product.sku ? decoded.includes(`رمز المنتج: ${product.sku}`) : true,
    'the prefilled message includes the product code',
  );

  report(decoded.includes('السعر: $'), 'the prefilled message includes the price');

  // And the public payload itself must still be free of internal fields.
  report(
    !html.includes('costPrice') && !html.includes('stockQuantity'),
    'the product page carries no cost or stock figures',
  );
} finally {
  const cleared = await authed('/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify({ whatsappNumber: '' }),
  });

  const publicSettings = await (await api('/public/settings')).json();

  report(
    cleared.status === 200,
    publicSettings.data.whatsappNumber === ''
      ? 'the test number was cleared again'
      : 'WARNING: the test number is still configured — clear it manually',
  );
}

console.log(failures === 0 ? '\nWhatsApp button verified.' : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
