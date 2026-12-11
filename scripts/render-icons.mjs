/**
 * Builds every icon file from the vector art in src/lib/brand-icon.ts:
 *
 *   src/app/icon.svg                       browser tab icon (modern browsers)
 *   src/app/favicon.ico                    16 / 32 / 48 px, for older browsers
 *   public/images/brand-icon-square.svg    full-bleed source for the iOS icon
 *   public/images/app-icon-180.png         iOS home screen (served by apple-icon.tsx)
 *   public/images/app-icon-192.png         web manifest
 *   public/images/app-icon-512.png         web manifest
 *   public/images/app-icon-maskable-512.png  web manifest, Android adaptive icon
 *
 * Run after changing the art:  npm run icons:render
 * (Node strips the TypeScript types itself; sharp comes with Next.js.)
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { brandIconSvg } from "../src/lib/brand-icon.ts";

const require = createRequire(import.meta.url);
const sharp = require("sharp");
const root = join(import.meta.dirname, "..");
const out = (path) => join(root, path);

const rounded = brandIconSvg("rounded");
const square = brandIconSvg("square");
const maskable = brandIconSvg("maskable");

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * Math.max(1, size / 50) }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An ICO file holding PNG images (supported by every browser that still asks for .ico). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

writeFileSync(out("src/app/icon.svg"), rounded);
writeFileSync(out("public/images/brand-icon-square.svg"), square);
writeFileSync(out("public/images/app-icon-180.png"), await png(square, 180));
writeFileSync(out("public/images/app-icon-192.png"), await png(rounded, 192));
writeFileSync(out("public/images/app-icon-512.png"), await png(rounded, 512));
writeFileSync(out("public/images/app-icon-maskable-512.png"), await png(maskable, 512));
writeFileSync(
  out("src/app/favicon.ico"),
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(rounded, size) })))),
);

console.log("Icons written.");
