import assert from 'node:assert/strict';
import { generateMomentCode, isCompleteMomentKey, isMomentCodeFormat, normalizeMomentKey, parseMomentCode } from '../lib/code-generator';
import { buildMomentCodesEmailHtml, MOMENT_CODES_EMAIL_SUBJECT } from '../lib/moment-code-email-html';
import { generateRetailPackBarcode } from '../lib/retail-pack-barcode';

const keys = new Set<string>();
for (let i = 0; i < 10000; i++) {
  const key = generateMomentCode(1, 'physical');
  assert.match(key, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(isMomentCodeFormat(key), true);
  assert.equal(parseMomentCode(key), null);
  assert.equal(keys.has(key), false, 'Duplicate generated key');
  keys.add(key);
}
assert.deepEqual(parseMomentCode('UNIKMO-ABCD-1PAB-ABC'), { quantity: 1, deliveryType: 'physical' });
assert.equal(isMomentCodeFormat('UNIKMO-ABCD-1PAB-ABC'), true);
assert.equal(isMomentCodeFormat('BAD'), false);
assert.equal(isMomentCodeFormat('VRFJ-VRUM'), true);
assert.equal('VRFJ-VRUM'.length, 9);
assert.equal(normalizeMomentKey('  vrfj - vrum '), 'VRFJ-VRUM');
assert.equal(isCompleteMomentKey('vrfj-vrum'), true);
assert.equal(isCompleteMomentKey('UNIKMO-ABCD-1PAB-ABC'), true);
assert.equal(isCompleteMomentKey('VRFJ'), false);

const singleDigital = buildMomentCodesEmailHtml({
  codes: ['VRFJ-VRUM'],
  orderId: '1001',
  baseUrl: 'https://unikmo.com',
  deliveryType: 'digital',
});
assert.equal(MOMENT_CODES_EMAIL_SUBJECT, 'Your UNIKMO keepsake is ready to fill with memories');
assert.match(singleDigital.html, /Something meaningful starts here\./);
assert.match(singleDigital.html, /Your Moment Key is ready — now comes the best part/);
assert.match(singleDigital.html, /share it digitally whenever you&#39;re ready to give it/);
assert.match(singleDigital.text, /1\. Make it theirs\./);
assert.match(singleDigital.html, /upload\?code=VRFJ-VRUM/);
assert.doesNotMatch(singleDigital.html, /UNIKMO-XXXX/);

const pluralPhysical = buildMomentCodesEmailHtml({
  codes: ['VRFJ-VRUM', 'ABCD-EFGH'],
  orderId: '1002',
  baseUrl: 'https://unikmo.com',
  deliveryType: 'physical',
});
assert.match(pluralPhysical.html, /Your Moment Keys are ready — now comes the best part/);
assert.match(pluralPhysical.html, /Open the Personalize link next to each key/);
assert.match(
  pluralPhysical.text,
  /Your Moment Keys are ready to personalize right now, and your physical keepsake cards are on their way separately\./,
);
const barcodes = new Set<string>();
for (let i = 0; i < 10000; i++) {
  const code = generateRetailPackBarcode();
  assert.match(code, /^PK-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(barcodes.has(code), false, 'Duplicate barcode');
  barcodes.add(code);
}
console.log('Offline key and barcode generation checks passed (20,000 identifiers).');
