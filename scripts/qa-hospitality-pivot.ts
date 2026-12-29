import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

async function verify() {
  const require = createRequire(import.meta.url);
  const config = require('../next.config.js');
  const redirects = await config.redirects();
  const expected = ['/test', '/preview', '/curated', '/corporate', '/cruise', '/thoughtful-gifts', '/sentimental-gifts', '/personalized-birthday-gifts', '/personalized-anniversary-gifts', '/long-distance-gifts', '/personalized-video-message', '/qr-code-gift'];
  assert.deepEqual(redirects.map((rule: { source: string }) => rule.source).sort(), expected.sort());
  for (const rule of redirects) {
    assert.equal(rule.destination, '/');
    assert.equal(rule.permanent, false);
  }
  for (const preserved of ['app/unlock/page.tsx', 'app/upload/page.tsx', 'app/hotel/[code]/page.tsx', 'app/checkout/success/page.tsx', 'app/api/webhooks/stripe/route.ts', 'app/api/checkout/route.ts', 'app/api/hotel-cards/[code]/route.ts', 'app/r/[token]/page.tsx', 'app/partner/page.tsx', 'app/admin/partners/page.tsx']) {
    assert(existsSync(preserved), `Customer/guest route missing: ${preserved}`);
  }
  const home = readFileSync('app/page.tsx', 'utf8');
  assert(home.includes('Turn every VIP check-in'));
  assert(home.includes('100 branded cards. $850.'));
  assert(home.includes('Three-year private archive'));
  assert(home.includes('https://tisonik.com/hotels'));
  assert(home.includes('href="/unlock"'));
  assert(home.includes('Request a physical sample'));
  assert(home.includes('href="/contact"'));
  assert(home.includes('No payment required to enquire.'));
  assert(!home.includes('mailto:'));
  assert(!home.includes('@unikmo.com'));
  assert(!home.includes('Choose Your Card') && !home.includes('TestPage'));
  assert(!readFileSync('app/sitemap.ts', 'utf8').includes('thoughtful-gifts'));
  console.log('PASS luxury hospitality homepage, temporary marketing redirects, Tisonik and existing customer routes.');
}
verify().catch((error) => { console.error(error); process.exitCode = 1; });
