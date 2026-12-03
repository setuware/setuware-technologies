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

import { FadeUp } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./shared";

/** Fifteen platforms: five per row on desktop, three per row on phones, so every row is full. */
const PLATFORMS: readonly { name: string; use: string; icon: SimpleIcon }[] = [
  { name: "Next.js", use: "Web apps", icon: siNextdotjs },
  { name: "React", use: "Interfaces", icon: siReact },
  { name: "WordPress", use: "Websites & CMS", icon: siWordpress },
  { name: "Tailwind CSS", use: "Styling", icon: siTailwindcss },
  { name: "Figma", use: "Product design", icon: siFigma },
  { name: "Shopify", use: "Online stores", icon: siShopify },
  { name: "WooCommerce", use: "Online stores", icon: siWoocommerce },
  { name: "Razorpay", use: "Payments", icon: siRazorpay },
  { name: "Flutter", use: "Mobile apps", icon: siFlutter },
  { name: "React Native", use: "Mobile apps", icon: siReact },
  { name: "Node.js", use: "APIs & backends", icon: siNodedotjs },
  { name: "Laravel", use: "Web platforms", icon: siLaravel },
  { name: "PostgreSQL", use: "Databases", icon: siPostgresql },
  { name: "Google Cloud", use: "Hosting & cloud", icon: siGooglecloud },
  { name: "Google Analytics", use: "Tracking", icon: siGoogleanalytics },
];

/** Brand colours too dark for the dark theme (Next.js black) use the foreground there. */
function isDarkHex(hex: string): boolean {
  const n = Number.parseInt(hex, 16);
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 60;
}

/** WooCommerce's mark is about 4:1, so it is cropped to the artwork and drawn wider. */
const WIDE_VIEWBOX: Record<string, string> = { woocommerce: "0 9.08 24 5.84" };

function PlatformCell({ name, use, icon }: (typeof PLATFORMS)[number]) {
  const wide = WIDE_VIEWBOX[icon.slug];
  return (
    <li
      style={{ "--brand": `#${icon.hex}` } as CSSProperties}
      className="group/cell flex flex-col items-center justify-center gap-3 bg-white px-3 py-7 text-center transition-colors duration-300 hover:bg-[#f7f9fe] dark:bg-[#0b1020] dark:hover:bg-[#10162a] lg:py-9"
    >
      <span aria-hidden className="flex h-8 items-center justify-center">
        <svg
          viewBox={wide ?? "0 0 24 24"}
          focusable="false"
          className={cn(
            "text-[var(--brand)] transition-transform duration-300 motion-safe:group-hover/cell:scale-110",
            wide ? "h-3.5 w-14" : "size-8",
            isDarkHex(icon.hex) && "dark:text-white",
          )}
        >
          <path d={icon.path} fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[0.92rem] font-semibold tracking-[-0.01em] text-[#0f1330] dark:text-white">{name}</span>
        <span className="text-xs text-[#5a6180] dark:text-white/55">{use}</span>
      </span>
    </li>
  );
}

/** "Tech stack" section under the hero: the platforms we build on, as one logo wall. */
export function PlatformsStrip() {
  return (
    <section
      aria-labelledby="platforms-heading"
      className="border-b border-[#e3e8f5] bg-white py-16 dark:border-white/10 dark:bg-[#0b1020] lg:py-24"
    >
      <div className="container-figma">
        <FadeUp className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <Eyebrow>Tech stack</Eyebrow>
          <h2
            id="platforms-heading"
            className="mt-3 text-[1.8rem] font-bold leading-[1.18] tracking-[-0.02em] text-[#0f1330] dark:text-white sm:text-[2.2rem] lg:text-[2.5rem]"
          >
            Built on technology <span className="text-[#2f56d8] dark:text-[#7c9bff]">you can rely on</span>
          </h2>
          <p className="mt-4 text-[0.98rem] leading-[1.75] text-[#5a6180] dark:text-white/65">
            Proven, well-supported platforms, chosen for speed, security and easy upkeep.
          </p>
        </FadeUp>

        <FadeUp delay={0.15} blur={false}>
          <ul
            role="list"
            className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-[#e3e8f5] bg-[#e3e8f5] dark:border-white/10 dark:bg-white/10 lg:mt-14 lg:grid-cols-5"
          >
            {PLATFORMS.map((platform) => (
              <PlatformCell key={platform.name} {...platform} />
            ))}
          </ul>
        </FadeUp>
      </div>
    </section>
  );
}
