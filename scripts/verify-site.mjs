// One-off smoke check of the built frontend. Prints status + key content per route.
const BASE = process.env.SITE_BASE_URL ?? 'http://localhost:3000';

const checks = [
  { path: '/', expect: ['نور للكهرباء والصحية', 'href="/products"', 'تسوّق حسب التصنيف', 'dir="rtl"'] },
  { path: '/products', expect: ['كل المنتجات', '/products/'] },
  { path: '/products?search=cable', expect: ['نتائج البحث عن'] },
  { path: '/categories', expect: ['التصنيفات', 'قواطع كهربائية'] },
  { path: '/categories/circuit-breakers', expect: ['قواطع كهربائية', 'مسار التنقل'] },
  { path: '/contact', expect: ['تواصل معنا', 'معلومات المتجر'] },
  { path: '/robots.txt', expect: ['Disallow: /admin', 'sitemap.xml'] },
  { path: '/sitemap.xml', expect: ['/products/', '/categories/'] },
  { path: '/admin/login', expect: ['إدارة المتجر', 'اسم المستخدم', 'كلمة المرور'] },
  {
    // A client-guarded page: the server sends the shell's skeleton and the guard
    // redirects once it has asked the API who is signed in.
    path: '/admin',
    expect: ['animate-pulse'],
  },
  {
    // Rendered by the (public) catch-all, so it keeps the storefront chrome.
    path: '/this-page-does-not-exist',
    expect: ['لم نتمكن من العثور على هذه الصفحة'],
    status: [404],
  },
];

// A public product page, discovered from the catalogue.
const listResponse = await fetch(`${BASE}/products`);
const listHtml = await listResponse.text();
const slugMatch = listHtml.match(/href="\/products\/([a-z0-9-]+)"/);
if (slugMatch) {
  checks.push({
    path: `/products/${slugMatch[1]}`,
    expect: ['رمز المنتج', 'application/ld+json'],
  });
}

let failures = 0;

for (const check of checks) {
  const response = await fetch(`${BASE}${check.path}`);
  const body = await response.text();

  const expectedStatus = check.status ?? [200];
  const statusOk = expectedStatus.includes(response.status);
  const missing = check.expect.filter((needle) => !body.includes(needle));

  const ok = statusOk && missing.length === 0;
  if (!ok) failures += 1;

  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${check.path}  [${response.status}]` +
      (statusOk ? '' : ` expected ${expectedStatus.join('/')}`) +
      (missing.length ? `  missing: ${missing.join(' | ')}` : ''),
  );
}

// A public page must never carry internal figures.
const publicBody = await (await fetch(`${BASE}/products`)).text();
const leaks = ['costPrice', 'stockQuantity', 'minimumStock', 'supplierName', 'cogs'].filter((key) =>
  publicBody.includes(key),
);
console.log(
  `${leaks.length === 0 ? 'PASS' : 'FAIL'}  public catalogue carries no internal field names` +
    (leaks.length ? `  leaked: ${leaks.join(', ')}` : ''),
);
if (leaks.length > 0) failures += 1;

// The admin shell must not render data before a session is established. A signed-out
// visitor gets the client shell only — no table markup.
const adminBody = await (await fetch(`${BASE}/admin`)).text();
const adminLeaks = ['grossProfit', 'costPrice'].filter((key) => adminBody.includes(key));
console.log(
  `${adminLeaks.length === 0 ? 'PASS' : 'FAIL'}  /admin renders no data while signed out` +
    (adminLeaks.length ? `  leaked: ${adminLeaks.join(', ')}` : ''),
);
if (adminLeaks.length > 0) failures += 1;

// The WhatsApp ordering path. The seeded store deliberately has no number set, so the
// product page must show the fallback notice rather than a button that goes nowhere.
const productBody = await (await fetch(`${BASE}/products/${slugMatch?.[1] ?? ''}`)).text();
const whatsappReady = productBody.includes('اطلب عبر واتساب');
const whatsappFallback = productBody.includes('الطلب عبر واتساب غير متاح حالياً');
console.log(
  `${whatsappReady || whatsappFallback ? 'PASS' : 'FAIL'}  product page has an explicit ordering path` +
    (whatsappReady ? ' (WhatsApp button present)' : whatsappFallback ? ' (configured fallback shown)' : ''),
);
if (!whatsappReady && !whatsappFallback) failures += 1;

console.log(failures === 0 ? '\nAll frontend checks passed.' : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
