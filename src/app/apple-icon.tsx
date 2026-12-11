import { readFileSync } from "node:fs";
import { join } from "node:path";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * The app icon at 180 px: the iOS home-screen icon, the PNG that emails show
 * and the raster logo that the Organization structured data points search
 * engines at. Full bleed, because iOS rounds the corners itself.
 *
 * Served from the file that `npm run icons:render` builds from the vector art
 * in src/lib/brand-icon.ts, so the route stays at `/apple-icon` for every
 * link that already points there.
 */
export default function AppleIcon() {
  const png = readFileSync(join(process.cwd(), "public/images/app-icon-180.png"));
  return new Response(png, { headers: { "content-type": contentType } });
}
