import type { CSSProperties } from "react";
import {
  siFigma,
  siFlutter,
  siGoogleanalytics,
  siGooglecloud,
  siLaravel,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siRazorpay,
  siReact,
  siShopify,
  siTailwindcss,
  siWoocommerce,
  siWordpress,
  type SimpleIcon,
} from "simple-icons";

import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./shared";

type Platform = { name: string; icon: SimpleIcon };

const GROUPS: readonly { title: string; use: string; platforms: readonly Platform[] }[] = [
  {
    title: "Websites & web apps",
    use: "Fast, search-friendly front ends",
    platforms: [
      { name: "Next.js", icon: siNextdotjs },
      { name: "React", icon: siReact },
      { name: "WordPress", icon: siWordpress },
      { name: "Tailwind CSS", icon: siTailwindcss },
    ],
  },
  {
    title: "Online stores",
    use: "Catalogue, checkout and payments",
    platforms: [
      { name: "Shopify", icon: siShopify },
      { name: "WooCommerce", icon: siWoocommerce },
      { name: "Razorpay", icon: siRazorpay },
    ],
  },
  {
    title: "Mobile & design",
    use: "iOS and Android from one codebase",
    platforms: [
      { name: "Flutter", icon: siFlutter },
      { name: "React Native", icon: siReact },
      { name: "Figma", icon: siFigma },
    ],
  },
  {
    title: "Backend & cloud",
    use: "APIs, data, hosting and tracking",
    platforms: [
      { name: "Node.js", icon: siNodedotjs },
      { name: "Laravel", icon: siLaravel },
      { name: "PostgreSQL", icon: siPostgresql },
      { name: "Google Cloud", icon: siGooglecloud },
      { name: "Google Analytics", icon: siGoogleanalytics },
    ],
  },
];

/** Brand colours too dark for the dark theme (Next.js black) use the foreground there. */
function isDarkHex(hex: string): boolean {
  const n = Number.parseInt(hex, 16);
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 60;
}

/** WooCommerce's mark is about 4:1, so it is cropped to the artwork and drawn wider. */
const WIDE_VIEWBOX: Record<string, string> = { woocommerce: "0 9.08 24 5.84" };

function PlatformPill({ name, icon }: Platform) {
  const wide = WIDE_VIEWBOX[icon.slug];
  return (
    <li
      style={{ "--brand": `#${icon.hex}` } as CSSProperties}
      className="flex h-9 items-center gap-2 rounded-full border border-[#e6eaf4] bg-[#f8f9fd] pr-3.5 pl-2.5 text-[0.84rem] font-medium text-[#1f2544] dark:border-white/10 dark:bg-white/[0.05] dark:text-white/85"
    >
      <svg
        viewBox={wide ?? "0 0 24 24"}
        aria-hidden
        focusable="false"
        className={cn("shrink-0 text-[var(--brand)]", wide ? "h-2 w-8" : "size-4", isDarkHex(icon.hex) && "dark:text-white")}
      >
        <path d={icon.path} fill="currentColor" />
      </svg>
      {name}
    </li>
  );
}

/** "Tech stack" section under the hero: the platforms we build on, grouped by what they are for. */
export function PlatformsStrip() {
  return (
    <section
      aria-labelledby="platforms-heading"
      className="relative overflow-hidden border-b border-[#e3e8f5] bg-white py-14 dark:border-white/10 dark:bg-[#0b1020] lg:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_26rem_at_85%_0%,rgba(47,86,216,0.07),transparent_70%)] dark:bg-[radial-gradient(60rem_26rem_at_85%_0%,rgba(47,86,216,0.2),transparent_70%)]"
      />
      <div className="container-figma relative grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:items-center lg:gap-16">
        <FadeUp>
          <Eyebrow>Tech stack</Eyebrow>
          <h2
            id="platforms-heading"
            className="mt-3 text-[1.7rem] font-bold leading-[1.18] tracking-[-0.02em] text-[#0f1330] dark:text-white sm:text-[2rem] lg:text-[2.25rem]"
          >
            Built on technology <span className="text-[#2f56d8] dark:text-[#7c9bff]">you can rely on</span>
          </h2>
          <p className="mt-4 max-w-md text-[0.95rem] leading-[1.75] text-[#5a6180] dark:text-white/65">
            Proven, well-supported platforms, chosen for speed, security and easy upkeep, so any
            developer can maintain what we build.
          </p>
        </FadeUp>

        <Stagger className="grid gap-4 sm:grid-cols-2">
          {GROUPS.map((group, index) => (
            <StaggerItem
              key={group.title}
              className="rounded-2xl border border-[#e3e8f5] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_30px_-22px_rgba(31,37,68,0.3)] dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none sm:p-6"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[1.02rem] font-semibold tracking-[-0.01em] text-[#0f1330] dark:text-white">
                  {group.title}
                </h3>
                <span aria-hidden className="text-xs font-semibold tabular-nums text-[#2f56d8]/70 dark:text-[#7c9bff]/80">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-1 text-[0.84rem] text-[#5a6180] dark:text-white/60">{group.use}</p>
              <ul role="list" className="mt-4 flex flex-wrap gap-2">
                {group.platforms.map((platform) => (
                  <PlatformPill key={platform.name} {...platform} />
                ))}
              </ul>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
