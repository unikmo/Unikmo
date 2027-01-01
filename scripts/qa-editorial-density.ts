import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:net';

const SOURCE_PAGES = [
  'app/page.tsx',
  'app/airlines/page.tsx',
  'app/contact/page.tsx',
  'app/privacy/page.tsx',
  'app/cookies/page.tsx',
  'app/terms/page.tsx',
  'app/imprint/page.tsx',
  'app/faq/page.tsx',
  'app/unlock/page.tsx',
  'app/upload/page.tsx',
  'app/checkout/success/page.tsx',
  'app/partner/login/page.tsx',
  'components/LegalPageShell.tsx',
];

const RENDER_ROUTES = ['/', '/airlines', '/contact', '/privacy', '/cookies', '/terms', '/imprint', '/faq', '/partner/login'];

function words(text: string): string[] {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\{[^}]+\}/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function assertCounts(label: string, headline: string, subhead?: string) {
  const headlineWords = words(headline);
  assert.ok(headlineWords.length > 0, `${label} headline is empty`);
  assert.ok(headlineWords.length < 10, `${label} headline has ${headlineWords.length} words: ${headline}`);
  if (subhead) {
    const subWords = words(subhead);
    assert.ok(subWords.length > 0, `${label} subheadline is empty`);
    assert.ok(subWords.length < 25, `${label} subheadline has ${subWords.length} words: ${subhead}`);
  }
}

function extractMarked(html: string, kind: 'headline' | 'subhead'): string[] {
  const pattern = new RegExp(`data-editorial="${kind}"[^>]*>([\\s\\S]*?)</(?:h1|p)>`, 'gi');
  return [...html.matchAll(pattern)].map((match) => match[1]);
}

function checkSource() {
  for (const file of SOURCE_PAGES) {
    const source = readFileSync(file, 'utf8');
    if (file === 'components/LegalPageShell.tsx') {
      assert.match(source, /data-editorial="headline"/);
      assert.match(source, /data-editorial="subhead"/);
      continue;
    }
    const headlines = extractMarked(source, 'headline');
    const subheads = extractMarked(source, 'subhead');
    if (file.startsWith('app/privacy') || file.startsWith('app/cookies') || file.startsWith('app/terms') || file.startsWith('app/imprint') || file.startsWith('app/contact')) {
      const intro = source.match(/intro=(?:"([^"]+)"|\{`([^`]+)`\}|\{"([^"]+)"\})/);
      const title = source.match(/title="([^"]+)"/);
      assert.ok(title?.[1], `${file} is missing a title`);
      assertCounts(file, title![1], intro?.[1] || intro?.[2] || intro?.[3]);
      continue;
    }
    assert.ok(headlines.length > 0, `${file} is missing a marked headline`);
    assertCounts(file, headlines[0], subheads[0]);
  }

  const airlines = readFileSync('app/airlines/page.tsx', 'utf8');
  assert.match(airlines, /Turn 24-hour delayed baggage into a personal human recovery\./);
  assert.match(airlines, /included with the delivered baggage or mailed directly to the passenger/);
  assert.match(airlines, /500-card minimum order/);
  const home = readFileSync('app/page.tsx', 'utf8');
  assert.match(home, /100-card pilot uses the standardized luxury navy-and-gold foil layout/);
  assert.match(home, /500-card minimum order/);
}

async function checkRendered(base: string) {
  for (const route of RENDER_ROUTES) {
    const response = await fetch(base.replace(/\/$/, '') + route, { redirect: 'follow' });
    assert.equal(response.ok, true, `${route} status ${response.status}`);
    const html = await response.text();
    const headlines = extractMarked(html, 'headline');
    const subheads = extractMarked(html, 'subhead');
    assert.ok(headlines.length > 0, `rendered ${route} is missing a headline`);
    assertCounts(`rendered ${route}`, headlines[0], subheads[0]);
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Could not allocate a port'));
        return;
      }
      const port = address.port;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

async function waitFor(url: string, child: ChildProcess) {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    if (child.exitCode != null) throw new Error('Editorial QA server exited before it was ready');
    try {
      const response = await fetch(url);
      if (response.ok || response.status === 404) return;
    } catch {
      /* retry */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Editorial QA server did not become ready');
}

async function withLocalServer(run: (base: string) => Promise<void>) {
  const port = await freePort();
  const child = spawn('npx', ['next', 'start', '-p', String(port)], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  try {
    const base = `http://127.0.0.1:${port}`;
    await waitFor(base + '/', child);
    await run(base);
  } finally {
    child.kill('SIGTERM');
  }
}

function buildIsFresh(): boolean {
  if (!existsSync('.next/BUILD_ID')) return false;
  const builtAt = statSync('.next/BUILD_ID').mtimeMs;
  return SOURCE_PAGES.every((file) => statSync(file).mtimeMs <= builtAt);
}

async function verify() {
  checkSource();
  const base = process.env.QA_RENDER_BASE_URL?.trim();
  if (base) {
    await checkRendered(base);
    console.log('PASS editorial headline and subheadline word counts on source and rendered pages.');
    return;
  }
  if (buildIsFresh() && process.env.QA_EDITORIAL_RENDER !== '0') {
    await withLocalServer(checkRendered);
    console.log('PASS editorial headline and subheadline word counts on source and rendered pages.');
    return;
  }
  console.log('PASS editorial headline and subheadline word counts on page source. Rendered check runs after a fresh build.');
}

verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
