/**
 * Programmatic A6 landscape card artwork for hotels and airlines.
 * Text and QR codes are drawn as SVG, then exported to WebP with sharp.
 *
 * Run: npx tsx scripts/generate-card-artwork.ts
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import QRCode from 'qrcode';
import sharp from 'sharp';

const WIDTH = 2960;
const HEIGHT = 2100;
const NAVY = '#0B1A2B';
const NAVY_DEEP = '#07131F';
const GOLD = '#D4B46A';
const GOLD_LIGHT = '#F0D78C';

const HOTEL_TOKEN = 'v-MhUuNkeFwkEcms';
const AIRLINE_TOKEN = 'y2YdSZgMGBq1xmfL';

type CardKind = 'hotel' | 'airline';

function goldDefs(): string {
  return `
    <defs>
      <linearGradient id="foil" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${WIDTH}" y2="${HEIGHT}">
        <stop offset="0%" stop-color="#8C6A2F"/>
        <stop offset="22%" stop-color="#F3E0A4"/>
        <stop offset="48%" stop-color="#C4A35A"/>
        <stop offset="72%" stop-color="#F7E8B4"/>
        <stop offset="100%" stop-color="#A67C32"/>
      </linearGradient>
      <linearGradient id="foilSoft" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${HEIGHT}">
        <stop offset="0%" stop-color="#F6E7B0"/>
        <stop offset="100%" stop-color="#B8923F"/>
      </linearGradient>
      <radialGradient id="vignette" cx="50%" cy="42%" r="70%">
        <stop offset="0%" stop-color="#13283C"/>
        <stop offset="100%" stop-color="${NAVY_DEEP}"/>
      </radialGradient>
    </defs>
  `;
}

function frame(): string {
  return `
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#vignette)"/>
    <rect x="54" y="54" width="${WIDTH - 108}" height="${HEIGHT - 108}" fill="none" stroke="url(#foil)" stroke-width="4"/>
    <rect x="78" y="78" width="${WIDTH - 156}" height="${HEIGHT - 156}" fill="none" stroke="url(#foil)" stroke-width="1.5" opacity="0.55"/>
  `;
}

function hotelCrest(): string {
  return `
    <g transform="translate(1480 700)" fill="none" stroke="url(#foil)" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-240 40 V-70 Q0 -280 240 -70 V40" stroke-width="11"/>
      <path d="M-176 40 V-48 Q0 -200 176 -48 V40" stroke-width="6"/>
      <path d="M-258 40 H258" stroke-width="8"/>
      <circle cx="0" cy="128" r="42" stroke-width="10"/>
      <circle cx="0" cy="128" r="15" stroke-width="6"/>
      <path d="M0 170 V300" stroke-width="12"/>
      <path d="M0 230 H64" stroke-width="12"/>
      <path d="M0 268 H42" stroke-width="12"/>
    </g>
  `;
}

function airlineCrest(): string {
  return `
    <g transform="translate(1480 760)" fill="none" stroke="url(#foil)" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-250 20 L-40 -10 L70 -120 L110 -120 L70 -8 L210 8 L250 -28 L278 -18 L230 28 L278 74 L250 84 L210 48 L70 64 L110 176 L70 176 L-40 66 L-250 36 Z" stroke-width="8"/>
      <rect x="-78" y="150" width="156" height="118" rx="16" stroke-width="8"/>
      <path d="M-28 150 V128 H28 V150" stroke-width="8"/>
      <circle cx="0" cy="208" r="10" fill="url(#foil)" stroke="none"/>
    </g>
  `;
}

function frontSvg(kind: CardKind): string {
  const title = kind === 'hotel' ? 'YOUR HOTEL' : 'YOUR AIRLINE';
  const subtitle = kind === 'hotel' ? 'A PERSONAL WELCOME' : 'PERSONAL BAGGAGE RECOVERY';
  return `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    ${goldDefs()}
    ${frame()}
    ${kind === 'hotel' ? hotelCrest() : airlineCrest()}
    <text x="1480" y="1288" text-anchor="middle" fill="url(#foil)" font-family="Noto Serif, Liberation Serif, serif" font-size="92" letter-spacing="18">${title}</text>
    <text x="1480" y="1398" text-anchor="middle" fill="url(#foilSoft)" font-family="Noto Serif, Liberation Serif, serif" font-size="42" letter-spacing="14">${subtitle}</text>
  </svg>`;
}

function qrModules(url: string): { size: number; cells: boolean[][] } {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const cells: boolean[][] = [];
  for (let y = 0; y < size; y += 1) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x += 1) {
      row.push(Boolean(qr.modules.get(x, y)));
    }
    cells.push(row);
  }
  return { size, cells };
}

function qrSvg(url: string, originX: number, originY: number, box: number): string {
  const { size, cells } = qrModules(url);
  const quiet = 4;
  const dim = size + quiet * 2;
  const cell = box / dim;
  const parts = [
    `<rect x="${originX}" y="${originY}" width="${box}" height="${box}" fill="${NAVY}"/>`,
  ];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!cells[y][x]) continue;
      const px = originX + (x + quiet) * cell;
      const py = originY + (y + quiet) * cell;
      parts.push(
        `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${(cell + 0.4).toFixed(2)}" height="${(cell + 0.4).toFixed(2)}" fill="${GOLD_LIGHT}"/>`,
      );
    }
  }
  return parts.join('');
}

function backSvg(kind: CardKind): string {
  const domain = kind === 'hotel' ? 'YOURHOTEL.COM' : 'YOURAIRLINE.COM';
  const token = kind === 'hotel' ? HOTEL_TOKEN : AIRLINE_TOKEN;
  const url = `https://unikmo.com/r/${token}`;
  const qrBox = 980;
  const qrX = 250;
  const qrY = 430;
  return `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    ${goldDefs()}
    ${frame()}
    <line x1="1480" y1="180" x2="1480" y2="1920" stroke="url(#foil)" stroke-width="2" opacity="0.7"/>
    ${qrSvg(url, qrX, qrY, qrBox)}
    <text x="160" y="1920" fill="url(#foil)" font-family="Noto Serif, Liberation Serif, serif" font-size="36" letter-spacing="6">${domain}</text>
    <text x="2220" y="860" text-anchor="middle" fill="url(#foil)" font-family="Noto Serif, Liberation Serif, serif" font-size="78">Scan for your</text>
    <text x="2220" y="960" text-anchor="middle" fill="url(#foil)" font-family="Noto Serif, Liberation Serif, serif" font-size="78">personal message</text>
    <text x="2220" y="1160" text-anchor="middle" fill="${GOLD_LIGHT}" font-family="Noto Serif, Liberation Serif, serif" font-size="52">Your code: A4-09</text>
    <text x="2800" y="1920" text-anchor="end" fill="url(#foilSoft)" font-family="Noto Serif, Liberation Serif, serif" font-size="32" letter-spacing="6">POWERED BY UNIKMO</text>
  </svg>`;
}

async function writeWebp(svg: string, outPath: string) {
  mkdirSync(dirname(outPath), { recursive: true });
  await sharp(Buffer.from(svg)).webp({ quality: 92 }).toFile(outPath);
}

async function main() {
  const root = process.cwd();
  const outputs: Array<[string, string]> = [
    [frontSvg('hotel'), join(root, 'public/hotels/hotel-card.webp')],
    [backSvg('hotel'), join(root, 'public/hotels/hotel-card-back.webp')],
    [frontSvg('airline'), join(root, 'public/airlines/airline-card.webp')],
    [backSvg('airline'), join(root, 'public/airlines/airline-card-back.webp')],
  ];
  for (const [svg, path] of outputs) {
    if (/TREE PLANTED|PlanetHike|heart/i.test(svg)) {
      throw new Error(`Forbidden artwork copy in ${path}`);
    }
    if (/UKM-\d+/.test(svg)) {
      throw new Error(`Sequential card ID leaked into ${path}`);
    }
    await writeWebp(svg, path);
    console.log('wrote', path);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
