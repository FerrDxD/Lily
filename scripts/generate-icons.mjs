/** Membuat ikon PWA (192, 512, maskable 512, apple touch) dari public/icon.svg.
 *  Jalankan sekali: bun run icons
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const outDir = join(root, 'public', 'icons');
const svg = await readFile(join(root, 'public', 'icon.svg'), 'utf-8');

await sharp(Buffer.from(svg)).resize(192, 192).png().toFile(join(outDir, 'icon-192.png'));
await sharp(Buffer.from(svg)).resize(512, 512).png().toFile(join(outDir, 'icon-512.png'));

// Ikon maskable: konten dipakai 80% dari kanvas agar aman dipotong jadi lingkaran.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#100E14"/>
  <g transform="translate(51.2 51.2) scale(0.8)">
    <path d="M188 168 V352 H352" fill="none" stroke="#C79BE8" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
await sharp(Buffer.from(maskable))
  .resize(512, 512)
  .png()
  .toFile(join(outDir, 'icon-maskable-512.png'));

await sharp(Buffer.from(svg))
  .resize(180, 180)
  .png()
  .toFile(join(root, 'public', 'apple-touch-icon.png'));

console.log('ikon PWA dibuat di public/icons/');