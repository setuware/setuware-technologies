import type { CSSProperties } from "react";
import {
  siFigma,
  siFlutter,
  siGooglecloud,
  siLaravel,
  siNextdotjs,
  siNodedotjs,
  siReact,
  siShopify,
  siWordpress,
  type SimpleIcon,
} from "simple-icons";

import { cn } from "@/lib/utils";
import { Marquee } from "@/components/ui/marquee";

const PLATFORMS: readonly { name: string; use: string; icon: SimpleIcon }[] = [
  { name: "Next.js", use: "Web apps", icon: siNextdotjs },
  { name: "React", use: "Interfaces", icon: siReact },
  { name: "Shopify", use: "Commerce", icon: siShopify },
  { name: "WordPress", use: "Websites & CMS", icon: siWordpress },
  { name: "Flutter", use: "Mobile apps", icon: siFlutter },
  { name: "Node.js", use: "APIs & backends", icon: siNodedotjs },
  { name: "Laravel", use: "Web platforms", icon: siLaravel },
  { name: "Google Cloud", use: "Hosting & cloud", icon: siGooglecloud },
  { name: "Figma", use: "Product design", icon: siFigma },
];

/** Brand colours too dark for the dark theme (Next.js black) use the foreground there. */
function isDarkHex(hex: string): boolean {
  const n = Number.parseInt(hex, 16);
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 60;
}

function PlatformChip({ name, use, icon }: (typeof PLATFORMS)[number]) {
  const dark = isDarkHex(icon.hex);
  return (
    <span
      style={{ "--brand": `#${icon.hex}` } as CSSProperties}
      className={cn(
        "group/chip mx-1.5 flex h-[3.75rem] shrink-0 items-center gap-3 rounded-full border border-border bg-surface py-2 pr-5 pl-2 whitespace-nowrap md:mx-2",
        "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-16px_rgba(31,37,68,0.28)]",
        "transition-[translate,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
        "hover:border-[color-mix(in_oklab,var(--brand)_35%,var(--border))] hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_18px_36px_-18px_rgba(31,37,68,0.35)] motion-safe:hover:-translate-y-0.5",
        "dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none dark:hover:border-white/20",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-10 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--brand)_10%,transparent)] text-[var(--brand)]",
          dark && "text-[#1f2544] dark:bg-white/10 dark:text-white",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden focusable="false">
          <path d={icon.path} fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[0.95rem] font-semibold tracking-[-0.01em] text-foreground">{name}</span>
        <span className="mt-0.5 text-xs text-muted-foreground">{use}</span>
      </span>
    </span>
  );
}

/** "Platforms we build on" strip under the hero, in place of a client-logo row. */
export function PlatformsStrip() {
  return (
    <section
      aria-labelledby="platforms-heading"
      className="relative overflow-hidden border-b border-border bg-surface"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-dots opacity-70 [mask-image:radial-gradient(ellipse_70%_90%_at_50%_50%,#000_20%,transparent_80%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(91,120,255,0.5),rgba(14,165,198,0.45),transparent)]" />
      </div>
      <div className="container-figma relative flex flex-col gap-4 py-7 md:flex-row md:items-center md:gap-10 md:py-9">
        <div className="shrink-0 md:w-60 lg:w-64">
          <h2
            id="platforms-heading"
            className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-foreground/70"
          >
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-[#22d3ee] motion-safe:animate-ping motion-safe:[animation-duration:2.4s] opacity-60" />
              <span className="relative size-2 rounded-full bg-[#22d3ee]" />
            </span>
            Platforms we build on
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Proven technology for web, commerce, mobile and cloud.
          </p>
        </div>
        <div className="-mx-5 min-w-0 flex-1 md:mx-0 md:border-l md:border-border md:pl-4">
          <Marquee durationSeconds={40} className="py-1.5 motion-reduce:overflow-x-auto">
            {PLATFORMS.map((platform) => (
              <PlatformChip key={platform.name} {...platform} />
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}
