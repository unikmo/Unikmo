/**
 * Photo-style airline A6 cards.
 *
 * The hotel studio photos are the paper and linen base. Gold content is
 * removed with navy-paper inpainting, then crisp foil type and a real QR
 * code are composited. Fonts are local files; nothing is loaded from a CDN.
 *
 * Run: npx tsx scripts/generate-airline-card-photos.ts
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import QRCode from 'qrcode';
import sharp from 'sharp';

const WIDTH = 2960;
const HEIGHT = 2100;
const AIRLINE_TOKEN = 'y2YdSZgMGBq1xmfL';
const AIRLINE_URL = `https://unikmo.com/r/${AIRLINE_TOKEN}`;

type Bounds = { left: number; top: number; right: number; bottom: number };

function isNavy(r: number, g: number, b: number): boolean {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma < 70 && b + 4 >= r && b + 8 >= g && r < 100 && g < 104;
}

async function cardBounds(path: string): Promise<Bounds> {
  const { data, info } = await sharp(path).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width;
  let top = info.height;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * info.channels;
      if (!isNavy(data[i], data[i + 1], data[i + 2])) continue;
      if (x < left) left = x;
      if (y < top) top = y;
      if (x > right) right = x;
      if (y > bottom) bottom = y;
    }
  }
  const inset = Math.round(Math.min(info.width, info.height) * 0.02);
  return {
    left: left + inset,
    top: top + inset,
    right: right - inset,
    bottom: bottom - inset,
  };
}

function inpaintBase(root: string, input: string, output: string) {
  const script = join(root, 'scripts/inpaint-card-photo.py');
  const result = spawnSync('python3', [script, input, output], { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `Inpaint failed for ${input}`);
  }
}

function qrSvg(url: string, size: number): string {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const modules = qr.modules.size;
  const quiet = 4;
  const dim = modules + quiet * 2;
  const cell = size / dim;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">`,
  ];
  for (let y = 0; y < modules; y += 1) {
    for (let x = 0; x < modules; x += 1) {
      if (!qr.modules.get(x, y)) continue;
      parts.push(
        `<rect x="${((x + quiet) * cell).toFixed(2)}" y="${((y + quiet) * cell).toFixed(2)}" width="${(cell + 0.4).toFixed(2)}" height="${(cell + 0.4).toFixed(2)}" fill="#F0DCA0"/>`,
      );
    }
  }
  parts.push('</svg>');
  return parts.join('');
}

function fontFaceCss(root: string): string {
  const serif = join(root, 'scripts/fonts/CormorantGaramond-Medium.ttf');
  const sans = join(root, 'scripts/fonts/Jost-Regular.ttf');
  return `
    @font-face { font-family: 'Cormorant Garamond'; src: url('file://${serif}'); font-weight: 500; }
    @font-face { font-family: 'Jost'; src: url('file://${sans}'); font-weight: 400; }
  `;
}

function foilDefs(card: Bounds): string {
  return `
    <linearGradient id="foil" gradientUnits="userSpaceOnUse" x1="${card.left}" y1="${card.top}" x2="${card.right}" y2="${card.bottom}">
      <stop offset="0%" stop-color="#8C6830"/>
      <stop offset="22%" stop-color="#F6E4AE"/>
      <stop offset="48%" stop-color="#C6A45C"/>
      <stop offset="74%" stop-color="#F8EBC0"/>
      <stop offset="100%" stop-color="#A67C38"/>
    </linearGradient>
    <linearGradient id="foilSoft" gradientUnits="userSpaceOnUse" x1="${card.left}" y1="${card.top}" x2="${card.right}" y2="${card.bottom}">
      <stop offset="0%" stop-color="#CDB57A"/>
      <stop offset="50%" stop-color="#F0DCA4"/>
      <stop offset="100%" stop-color="#B89248"/>
    </linearGradient>
    <filter id="foilLift" x="-12%" y="-12%" width="124%" height="124%">
      <feDropShadow dx="0.4" dy="1.8" stdDeviation="1.15" flood-color="#05080C" flood-opacity="0.42"/>
    </filter>
  `;
}

function airplaneMark(cx: number, cy: number): string {
  return `
    <g transform="translate(${cx} ${cy})" fill="none" stroke="url(#foil)" stroke-linecap="round" stroke-linejoin="round" filter="url(#foilLift)">
      <path d="M-292 8 C-196 2 -108 -6 -28 -14 L78 -118 L118 -118 L78 -12 L214 2 L262 -30 L292 -16 L242 28 L292 72 L262 86 L214 52 L78 66 L118 172 L78 172 L-28 68 C-108 60 -196 50 -292 26 Z" stroke-width="4.4"/>
      <path d="M-28 -14 L78 -12" stroke-width="2.2"/>
      <path d="M78 -12 L96 -78" stroke-width="2.2"/>
      <rect x="-46" y="198" width="92" height="70" rx="8" stroke-width="4.2"/>
      <path d="M-16 198 V184 H16 V198" stroke-width="4.2"/>
      <circle cx="0" cy="232" r="4.6" fill="url(#foil)" stroke="none"/>
    </g>
  `;
}

function frontOverlay(root: string, card: Bounds): string {
  const cx = Math.round((card.left + card.right) / 2);
  const cardH = card.bottom - card.top;
  const markY = Math.round(card.top + cardH * 0.30);
  const titleY = Math.round(card.top + cardH * 0.655);
  const subY = Math.round(card.top + cardH * 0.735);
  return `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <defs>
      <style>${fontFaceCss(root)}</style>
      ${foilDefs(card)}
    </defs>
    ${airplaneMark(cx, markY)}
    <text x="${cx}" y="${titleY}" text-anchor="middle" fill="url(#foil)" font-family="Cormorant Garamond" font-weight="500" font-size="132" letter-spacing="16" filter="url(#foilLift)">YOUR AIRLINE</text>
    <text x="${cx}" y="${subY}" text-anchor="middle" fill="url(#foilSoft)" font-family="Jost" font-size="36" letter-spacing="10">PERSONAL BAGGAGE RECOVERY</text>
  </svg>`;
}

function backOverlay(root: string, card: Bounds): { svg: string; qr: { left: number; top: number; size: number } } {
  const midX = Math.round((card.left + card.right) / 2);
  const cardH = card.bottom - card.top;
  const qrSize = Math.round(cardH * 0.42);
  const qrLeft = Math.round(card.left + (midX - card.left - qrSize) / 2);
  const qrTop = Math.round(card.top + (cardH - qrSize) / 2 - cardH * 0.015);
  const rightCx = Math.round((midX + card.right) / 2);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <defs>
      <style>${fontFaceCss(root)}</style>
      ${foilDefs(card)}
    </defs>
    <rect x="${midX - 1}" y="${card.top + Math.round(cardH * 0.11)}" width="2.4" height="${Math.round(cardH * 0.78)}" fill="url(#foil)"/>
    <text x="${card.left + 86}" y="${card.bottom - 84}" fill="url(#foilSoft)" font-family="Jost" font-size="30" letter-spacing="3.6">YOURAIRLINE.COM</text>
    <text x="${rightCx}" y="${card.top + Math.round(cardH * 0.40)}" text-anchor="middle" fill="url(#foil)" font-family="Cormorant Garamond" font-weight="500" font-size="86" filter="url(#foilLift)">Scan for your</text>
    <text x="${rightCx}" y="${card.top + Math.round(cardH * 0.485)}" text-anchor="middle" fill="url(#foil)" font-family="Cormorant Garamond" font-weight="500" font-size="86" filter="url(#foilLift)">personal message</text>
    <text x="${rightCx}" y="${card.top + Math.round(cardH * 0.575)}" text-anchor="middle" fill="url(#foilSoft)" font-family="Jost" font-size="34">Your code: A4-09</text>
    <text x="${card.right - 86}" y="${card.bottom - 84}" text-anchor="end" fill="url(#foilSoft)" font-family="Jost" font-size="28" letter-spacing="3.4">POWERED BY UNIKMO</text>
  </svg>`;
  return { svg, qr: { left: qrLeft, top: qrTop, size: qrSize } };
}

async function preparePhoto(root: string, source: string, cleaned: string): Promise<{ photo: Buffer; card: Bounds }> {
  inpaintBase(root, source, cleaned);
  const photo = await sharp(cleaned).resize(WIDTH, HEIGHT, { fit: 'fill' }).png().toBuffer();
  await sharp(photo).toFile(cleaned);
  const card = await cardBounds(cleaned);
  return { photo, card };
}

async function writeWebp(input: Buffer, outPath: string) {
  mkdirSync(dirname(outPath), { recursive: true });
  await sharp(input).webp({ quality: 94 }).toFile(outPath);
}

export async function generateAirlineCardPhotos(root = process.cwd()) {
  const work = mkdtempSync(join(tmpdir(), 'unikmo-airline-cards-'));
  const front = await preparePhoto(
    root,
    join(root, 'scripts/card-photo-bases/hotel-card-front.png'),
    join(work, 'front-clean.png'),
  );
  const back = await preparePhoto(
    root,
    join(root, 'scripts/card-photo-bases/hotel-card-back.png'),
    join(work, 'back-clean.png'),
  );

  const frontPng = await sharp(front.photo)
    .composite([{ input: Buffer.from(frontOverlay(root, front.card)), top: 0, left: 0 }])
    .png()
    .toBuffer();

  const overlay = backOverlay(root, back.card);
  const qrPng = await sharp(Buffer.from(qrSvg(AIRLINE_URL, overlay.qr.size))).png().toBuffer();
  const backPng = await sharp(back.photo)
    .composite([
      { input: Buffer.from(overlay.svg), top: 0, left: 0 },
      { input: qrPng, top: overlay.qr.top, left: overlay.qr.left },
    ])
    .png()
    .toBuffer();

  const frontOut = join(root, 'public/airlines/airline-card.webp');
  const backOut = join(root, 'public/airlines/airline-card-back.webp');
  await writeWebp(frontPng, frontOut);
  await writeWebp(backPng, backOut);
  console.log('wrote', frontOut);
  console.log('wrote', backOut);
  console.log('airline qr', AIRLINE_URL);
  return { frontOut, backOut, url: AIRLINE_URL };
}

if (process.argv[1] && process.argv[1].includes('generate-airline-card-photos')) {
  generateAirlineCardPhotos().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
