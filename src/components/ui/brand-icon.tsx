import { useId } from "react";

import {
  ACCENT_CYAN,
  BRAND_S_PATH,
  BRAND_STROKE,
  BRAND_W_PATH,
  BUBBLE_PATH,
  TILE_STOPS,
} from "@/lib/brand-icon";
import { cn } from "@/lib/utils";

/**
 * The app icon as inline SVG: the white SW monogram on the brand-blue tile.
 * Same art as the favicon (src/lib/brand-icon.ts), with no image request.
 * Decorative; size and corner radius come from `className`.
 */
export function BrandTile({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className={cn("block", className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={TILE_STOPS[0]} />
          <stop offset=".5" stopColor={TILE_STOPS[1]} />
          <stop offset="1" stopColor={TILE_STOPS[2]} />
        </linearGradient>
        <radialGradient id={`${id}glow`} cx="22" cy="8" r="70" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}w`} x1="50" y1="67" x2="82" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#fff" />
          <stop offset="1" stopColor={ACCENT_CYAN} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id}bg)`} />
      <rect width="100" height="100" fill={`url(#${id}glow)`} />
      <g
        transform="translate(50 50) scale(.86) translate(-49.4 -47.3)"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={BRAND_STROKE}
      >
        <path d={BRAND_S_PATH} stroke="#fff" />
        <path d={BRAND_W_PATH} stroke={`url(#${id}w)`} />
      </g>
    </svg>
  );
}

/**
 * The chat launcher's glyph: a white speech bubble holding the SW monogram
 * in brand blue, so the button reads as "chat" and as Setuware at once.
 * Drawn on a transparent ground; the button supplies the blue circle.
 */
export function AssistantBubble({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className={cn("block", className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}ink`} x1="20" y1="70" x2="82" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={TILE_STOPS[1]} />
          <stop offset=".7" stopColor={TILE_STOPS[1]} />
          <stop offset="1" stopColor="#0ea5c6" />
        </linearGradient>
      </defs>
      <g transform="translate(50 51) scale(.7) translate(-50 -50)">
        <path d={BUBBLE_PATH} fill="#fff" />
        <g
          transform="translate(50 45.5) scale(.62) translate(-49.4 -47.3)"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={10}
          stroke={`url(#${id}ink)`}
        >
          <path d={BRAND_S_PATH} />
          <path d={BRAND_W_PATH} />
        </g>
      </g>
    </svg>
  );
}
