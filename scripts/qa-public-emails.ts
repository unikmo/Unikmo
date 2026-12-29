import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC_ROOTS = ['app', 'components'];
const SKIP_PREFIXES = ['app/admin', 'app/api', 'app/partner', 'app/r'];
const FORBIDDEN = [/@unikmo\.com/i, /mailto:/i, /hello@unikmo\.com/i];

const PUBLIC_ROUTES = [
  '/',
  '/airlines',
  '/contact',
  '/faq',
  '/privacy',
  '/cookies',
  '/terms',
  '/imprint',
  '/unlock',
  '/upload',
  '/hotels',
  '/how-unikmo-works',
];

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, files);
    else if (/\.(tsx|ts|jsx|js)$/.test(entry)) files.push(path);
  }
  return files;
}

function isPublicSource(path: string): boolean {
  return !SKIP_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix + '/'));
}

function assertClean(label: string, text: string) {
  for (const pattern of FORBIDDEN) {
    assert.equal(pattern.test(text), false, `${label} contains forbidden public email or mailto (${pattern})`);
  }
}

async function verifyRendered(base: string) {
  for (const route of PUBLIC_ROUTES) {
    const response = await fetch(base.replace(/\/$/, '') + route, { redirect: 'follow' });
    assert.equal(response.ok || response.status === 307 || response.status === 308, true, `${route} status ${response.status}`);
    const html = await response.text();
    assertClean(`rendered ${route}`, html);
  }
  const contact = await fetch(base.replace(/\/$/, '') + '/contact');
  const contactHtml = await contact.text();
  assert.match(contactHtml, /contact form|Send message|Your email/i);
}

async function verify() {
  const files = PUBLIC_ROOTS.flatMap((root) => walk(root)).filter(isPublicSource);
  for (const file of files) {
    assertClean(file, readFileSync(file, 'utf8'));
  }

  const home = readFileSync('app/page.tsx', 'utf8');
  assert.match(home, /No payment required to enquire\./);
  assert.match(home, /href="\/contact"/);
  assert.equal(home.includes('mailto:'), false);

  const contactPage = readFileSync('app/contact/page.tsx', 'utf8');
  assert.match(contactPage, /ContactForm/);

  const base = process.env.QA_RENDER_BASE_URL?.trim();
  if (base) {
    await verifyRendered(base);
    console.log('PASS public pages render without @unikmo.com or mailto, and /contact still serves the form.');
    return;
  }

  console.log('PASS public page sources contain no @unikmo.com or mailto. Set QA_RENDER_BASE_URL to also check rendered HTML.');
}

verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
