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

import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { SectionBackdrop } from "@/components/ui/section-backdrop";
import { cn } from "@/lib/utils";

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

/** Logos that need their own pairing instead of white on the brand colour. */
const LOGO_TILE: Record<string, string> = {
  React: "bg-[#20232a] text-[#61dafb]",
  "Next.js": "bg-black text-white dark:bg-white dark:text-black",
};

function PlatformTile({ name, use, icon, index }: (typeof PLATFORMS)[number] & { index: number }) {
  return (
    <div
      style={{ "--brand": `#${icon.hex}`, "--i": index } as CSSProperties}
      className={cn(
        "platform-tile group/tile relative flex h-full flex-col items-center rounded-2xl border border-border bg-white px-1.5 py-4 text-center lg:py-5",
        "shadow-[0_14px_30px_-22px_rgba(31,37,68,0.45)] transition-[translate,box-shadow,border-color] duration-300",
        "hover:border-[var(--brand)] hover:shadow-[0_20px_36px_-20px_var(--brand)] motion-safe:hover:-translate-y-1.5",
        "dark:border-white/10 dark:bg-surface-2 dark:shadow-none dark:hover:border-white/30",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-12 items-center justify-center rounded-[0.9rem] shadow-[0_10px_20px_-10px_var(--brand)] transition-transform duration-300 motion-safe:group-hover/tile:-rotate-6 motion-safe:group-hover/tile:scale-110 lg:size-14",
          LOGO_TILE[name] ?? "bg-[var(--brand)] text-white",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-6 lg:size-7" aria-hidden focusable="false">
          <path d={icon.path} fill="currentColor" />
        </svg>
      </span>
      <span className="mt-3 text-[0.82rem] font-bold leading-tight tracking-[-0.01em] text-foreground xl:text-[0.95rem]">
        {name}
      </span>
      <span className="mt-1 text-[0.7rem] leading-tight text-muted-foreground xl:text-xs">{use}</span>
    </div>
  );
}

/** "Platforms we build on" under the hero, in place of a client-logo row. */
export function PlatformsStrip() {
  return (
    <section
      aria-labelledby="platforms-heading"
      className="relative isolate overflow-hidden border-b border-border bg-surface py-10 md:py-14"
    >
      <SectionBackdrop pattern="none" flip />
      <div className="container-figma">
        <FadeUp className="flex flex-col gap-1.5 md:flex-row md:items-baseline md:justify-between md:gap-8">
          <h2
            id="platforms-heading"
            className="font-display text-[1.4rem] font-bold leading-tight tracking-[-0.025em] text-foreground md:text-[1.7rem]"
          >
            Platforms we build on
          </h2>
          <p className="text-[0.95rem] text-muted-foreground">
            Proven technology for web, commerce, mobile and cloud.
          </p>
        </FadeUp>
        <Stagger
          as="ul"
          stagger={0.05}
          className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-4 md:mt-8 lg:grid-cols-9 lg:gap-3"
        >
          {PLATFORMS.map((platform, index) => (
            <StaggerItem as="li" key={platform.name}>
              <PlatformTile {...platform} index={index} />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
