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
  assert(!/<nav\b[^>]*>[\s\S]*?Tisonik for hotels[\s\S]*?<\/nav>/i.test(home), 'Tisonik must not appear in the navigation');
  assert(home.includes('Explore Tisonik for hotels'), 'Preserve the intended partnership link');
  assert(home.includes('href="/unlock"'));
  assert(home.includes('Request a physical sample'));
  assert(home.includes('href="/contact"'));
  assert(home.includes('No payment required to enquire.'));
  assert(!home.includes('mailto:'));
  assert(!home.includes('@unikmo.com'));
  assert(!home.includes('Choose Your Card') && !home.includes('TestPage'));
  assert(home.includes('/hotels/hotel-card.webp'));
  assert(home.includes('/hotels/hotel-card-back.webp'));
  assert(home.includes('width={1480}'));
  assert(home.includes('height={1050}'));
  assert(!home.includes('Illustrative card concept'));
  assert(home.includes('standardized luxury navy-and-gold foil layout'));
  assert(home.includes('500-card minimum order'));
  const airlines = readFileSync('app/airlines/page.tsx', 'utf8');
  assert(airlines.includes('/airlines/airline-card.webp'));
  assert(airlines.includes('/airlines/airline-card-back.webp'));
  assert(!airlines.includes('/hotels/hotel-card.webp'));
  assert(!airlines.includes('Illustrative card concept'));
  assert(airlines.includes('standardized luxury navy-and-gold foil layout'));
  assert(airlines.includes('500-card minimum order'));
  assert(airlines.includes('included with the delivered baggage or mailed directly to the passenger'));
  assert(airlines.includes('alongside the instant digital video link'));
  assert(!airlines.includes('tucked into the returned bag'));
  assert(!airlines.includes('Tuck physical QR recovery card'));
  for (const asset of ['public/hotels/hotel-card.webp', 'public/hotels/hotel-card-back.webp', 'public/airlines/airline-card.webp', 'public/airlines/airline-card-back.webp', 'scripts/generate-card-artwork.ts']) {
    assert(existsSync(asset), `Card artwork missing: ${asset}`);
  }
  assert(!readFileSync('app/sitemap.ts', 'utf8').includes('thoughtful-gifts'));
  console.log('PASS luxury hospitality homepage, temporary marketing redirects, Tisonik and existing customer routes.');
}
verify().catch((error) => { console.error(error); process.exitCode = 1; });
