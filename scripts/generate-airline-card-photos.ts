/**
 * Photo-style airline A6 cards.
 *
 * Rendering lives in scripts/generate-airline-card-photos.py so the
 * Cormorant Garamond and Jost files are drawn with Pillow, not librsvg.
 *
 * Run: npx tsx scripts/generate-airline-card-photos.ts
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export async function generateAirlineCardPhotos(root = process.cwd()) {
  const script = join(root, 'scripts/generate-airline-card-photos.py');
  const result = spawnSync('python3', [script], { cwd: root, encoding: 'utf8' });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'Airline card generation failed');
  }
  return {
    frontOut: join(root, 'public/airlines/airline-card.webp'),
    backOut: join(root, 'public/airlines/airline-card-back.webp'),
    url: 'https://unikmo.com/r/y2YdSZgMGBq1xmfL',
  };
}

if (process.argv[1] && process.argv[1].includes('generate-airline-card-photos')) {
  generateAirlineCardPhotos().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
