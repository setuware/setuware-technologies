/**
 * The Setuware app icon (Dec 2026): a white SW monogram on the brand-blue
 * gradient tile, drawn with plain strokes on a 100 x 100 grid so it stays
 * crisp from a 16 px browser tab up to a 512 px home-screen icon.
 *
 * It replaces the glossy ribbon raster for the favicon, the app icons and
 * the chat assistant: the ribbon's thin highlights and dark navy background
 * turned to a smudge at small sizes. The header wordmark still uses the
 * ribbon art (`LogoMark`).
 *
 * The same paths feed three places, so they can't drift apart:
 *  - the React components in `src/components/ui/brand-icon.tsx`,
 *  - `src/app/icon.svg` and `public/images/brand-icon-*.svg` (checked by a test),
 *  - the PNG and ICO files that `npm run icons:render` builds from those SVGs.
 */

/** The S: one stroke, round caps. */
export const BRAND_S_PATH =
  "M44 38.5C41.4 34.4 37 32.2 31.2 32.2 24 32.2 19.6 35.9 19.6 41 19.6 51.6 44.2 47.6 44.2 58.6 44.2 64.4 38.6 68 31 68 24.6 68 19.8 65.4 17.2 61";

/** The W: one stroke whose right arm rises above the rest, as in the ribbon logo. */
export const BRAND_W_PATH = "M50 33.5 57.4 67 64.6 45.5 71.8 67 81.6 26.5";

export const BRAND_STROKE = 9;

/** Speech bubble behind the monogram on the chat launcher. */
export const BUBBLE_PATH =
  "M38 19H62A21 21 0 0 1 83 40V51A21 21 0 0 1 62 72H42L28.6 82.6C26.6 84.2 23.8 82.6 24.3 80.1L26 71A21 21 0 0 1 17 51V40A21 21 0 0 1 38 19Z";

/** Tile gradient: the site's `--brand-gradient`, run corner to corner. */
export const TILE_STOPS = ["#5b78ff", "#2f56d8", "#1d3fae"] as const;

/** The W's rising arm fades to the site's cyan accent. */
export const ACCENT_CYAN = "#7fe6ff";

/** Centre of the monogram on the grid, for scaling it about itself. */
const MARK_CENTRE = { x: 49.4, y: 47.3 } as const;

export type BrandIconVariant = "rounded" | "square" | "maskable";

/**
 * Standalone SVG markup for the icon files.
 *
 * - `rounded`: the tile with rounded corners (favicon, manifest "any" icons).
 * - `square`: full bleed, for iOS, which rounds the corners itself.
 * - `maskable`: full bleed with the monogram inside Android's safe circle.
 */
export function brandIconSvg(variant: BrandIconVariant = "rounded"): string {
  const rx = variant === "rounded" ? 22 : 0;
  const scale = variant === "maskable" ? 0.8 : 1;
  const mark =
    `<g transform="translate(50 50) scale(${scale}) translate(${-MARK_CENTRE.x} ${-MARK_CENTRE.y})" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${BRAND_STROKE}">` +
    `<path d="${BRAND_S_PATH}" stroke="#fff"/>` +
    `<path d="${BRAND_W_PATH}" stroke="url(#w)"/>` +
    `</g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<defs>` +
    `<linearGradient id="bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${TILE_STOPS[0]}"/><stop offset=".5" stop-color="${TILE_STOPS[1]}"/><stop offset="1" stop-color="${TILE_STOPS[2]}"/>` +
    `</linearGradient>` +
    `<radialGradient id="glow" cx="22" cy="8" r="70" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<linearGradient id="w" x1="50" y1="67" x2="82" y2="26" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="${ACCENT_CYAN}"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect width="100" height="100" rx="${rx}" fill="url(#bg)"/>` +
    `<rect width="100" height="100" rx="${rx}" fill="url(#glow)"/>` +
    mark +
    `</svg>\n`
  );
}
