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
        "group/chip mx-1.5 flex h-[3.75rem] shrink-0 items-center gap-3 rounded-2xl border border-[#e3e8f5] bg-white/85 py-2 backdrop-blur-sm pr-5 pl-2 whitespace-nowrap md:mx-2",
        "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-16px_rgba(31,37,68,0.28)]",
        "transition-[translate,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
        "hover:border-[color-mix(in_oklab,var(--brand)_35%,#e3e8f5)] hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_18px_36px_-18px_rgba(31,37,68,0.35)] motion-safe:hover:-translate-y-0.5",
        "dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none dark:hover:border-white/20",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-10 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--brand)_10%,transparent)] text-[var(--brand)]",
          dark && "text-[#1f2544] dark:bg-white/10 dark:text-white",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden focusable="false">
          <path d={icon.path} fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[0.95rem] font-semibold tracking-[-0.01em] text-[#1f2544] dark:text-white/90">{name}</span>
        <span className="mt-0.5 text-xs text-[#5a6180] dark:text-white/55">{use}</span>
      </span>
    </span>
  );
}

/** "Platforms we build on" strip under the hero, in place of a client-logo row. */
export function PlatformsStrip() {
  return (
    <section
      aria-labelledby="platforms-heading"
      className="relative overflow-hidden border-b border-[#e3e8f5] bg-[linear-gradient(180deg,#f3f6ff,#fbfcff_55%,#f2fbfd)] dark:border-white/10 dark:bg-none dark:bg-[#0b1020]"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(47,86,216,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(47,86,216,0.09)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_70%_90%_at_50%_50%,#000_30%,transparent_80%)] dark:bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)]" />
        <div className="absolute -left-24 top-1/2 h-64 w-[28rem] -translate-y-1/2 rounded-full bg-[#2f56d8]/[0.22] blur-3xl motion-safe:animate-float dark:bg-[#2f56d8]/30" />
        <div className="absolute -right-20 top-1/2 h-56 w-[26rem] -translate-y-1/2 rounded-full bg-[#22d3ee]/[0.26] blur-3xl motion-safe:animate-float motion-safe:[animation-delay:-3.5s] dark:bg-[#0a8ea6]/25" />
        <div className="absolute left-1/2 top-0 h-40 w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7c5cff]/[0.14] blur-3xl dark:bg-[#7c5cff]/20" />
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(47,86,216,0.45),rgba(34,211,238,0.45),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(124,92,255,0.3),rgba(47,86,216,0.3),transparent)]" />
      </div>
      <div className="container-figma relative flex flex-col gap-4 py-7 md:flex-row md:items-center md:gap-10 md:py-9">
        <div className="shrink-0 md:w-60 lg:w-64">
          <h2
            id="platforms-heading"
            className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#2f56d8] dark:text-[#8fb0ff]"
          >
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-[#22d3ee] motion-safe:animate-ping motion-safe:[animation-duration:2.4s] opacity-60" />
              <span className="relative size-2 rounded-full bg-[#22d3ee]" />
            </span>
            Platforms we build on
          </h2>
          <p className="mt-1.5 text-sm text-[#5a6180] dark:text-white/60">
            Proven technology for web, commerce, mobile and cloud.
          </p>
        </div>
        <div className="-mx-5 min-w-0 flex-1 md:mx-0 md:border-l md:border-[#e3e8f5] md:pl-4 md:dark:border-white/10">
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
