import type { CSSProperties } from "react";
import {
  siClaude,
  siCloudflare,
  siDocker,
  siExpo,
  siFigma,
  siFirebase,
  siFlutter,
  siGithubactions,
  siGoogleads,
  siGoogleanalytics,
  siGooglecloud,
  siLaravel,
  siMeta,
  siN8n,
  siNextdotjs,
  siNodedotjs,
  siOdoo,
  siPostgresql,
  siPython,
  siRazorpay,
  siReact,
  siRedis,
  siSemrush,
  siSentry,
  siShopify,
  siTailwindcss,
  siTypescript,
  siVercel,
  siWhatsapp,
  siWoocommerce,
  siWordpress,
  siZoho,
  type SimpleIcon,
} from "simple-icons";

import { FadeUp } from "@/components/motion/primitives";
import { Marquee } from "@/components/ui/marquee";
import { SectionBackdrop } from "@/components/ui/section-backdrop";
import { cn } from "@/lib/utils";

interface Tool {
  name: string;
  /** What we use it for. */
  use: string;
  icon: SimpleIcon;
}

// Only tools the service pages already name; keep the two in step.
const BUILD: readonly Tool[] = [
  { name: "Next.js", use: "Web apps", icon: siNextdotjs },
  { name: "React", use: "Interfaces", icon: siReact },
  { name: "WordPress", use: "Websites & CMS", icon: siWordpress },
  { name: "Shopify", use: "Online stores", icon: siShopify },
  { name: "Flutter", use: "Mobile apps", icon: siFlutter },
  { name: "Node.js", use: "APIs & backends", icon: siNodedotjs },
  { name: "TypeScript", use: "Reliable code", icon: siTypescript },
  { name: "Laravel", use: "Web platforms", icon: siLaravel },
  { name: "WooCommerce", use: "Online stores", icon: siWoocommerce },
  { name: "Tailwind CSS", use: "Styling", icon: siTailwindcss },
  { name: "Python", use: "AI & automation", icon: siPython },
  { name: "PostgreSQL", use: "Databases", icon: siPostgresql },
  { name: "Expo", use: "iOS & Android", icon: siExpo },
  { name: "Firebase", use: "App services", icon: siFirebase },
  { name: "Docker", use: "Deployment", icon: siDocker },
  { name: "Redis", use: "Caching", icon: siRedis },
];

const RUN_AND_GROW: readonly Tool[] = [
  { name: "Figma", use: "UI/UX design", icon: siFigma },
  { name: "Google Cloud", use: "Hosting & cloud", icon: siGooglecloud },
  { name: "Razorpay", use: "Payments", icon: siRazorpay },
  { name: "WhatsApp API", use: "Customer messaging", icon: siWhatsapp },
  { name: "Google Ads", use: "Paid campaigns", icon: siGoogleads },
  { name: "Google Analytics", use: "Tracking", icon: siGoogleanalytics },
  { name: "Meta Ads", use: "Social campaigns", icon: siMeta },
  { name: "Semrush", use: "SEO", icon: siSemrush },
  { name: "Claude API", use: "AI assistants", icon: siClaude },
  { name: "n8n", use: "Workflow automation", icon: siN8n },
  { name: "Odoo", use: "ERP", icon: siOdoo },
  { name: "Zoho", use: "Books & mail", icon: siZoho },
  { name: "Cloudflare", use: "Speed & security", icon: siCloudflare },
  { name: "Vercel", use: "Hosting", icon: siVercel },
  { name: "GitHub Actions", use: "Automated releases", icon: siGithubactions },
  { name: "Sentry", use: "Error monitoring", icon: siSentry },
];

/** Logos that need their own pairing instead of white on the brand colour. */
const LOGO_TILE: Record<string, string> = {
  React: "bg-[#20232a] text-[#61dafb]",
};

/** Near-black brands (Next.js, Vercel) flip to a white tile in the dark theme. */
function isNearBlack(hex: string): boolean {
  const n = Number.parseInt(hex, 16);
  return Math.max((n >> 16) & 255, (n >> 8) & 255, n & 255) < 48;
}

function ToolCard({ name, use, icon }: Tool) {
  return (
    <li
      style={{ "--brand": `#${icon.hex}` } as CSSProperties}
      className={cn(
        "group/tile mx-1.5 flex shrink-0 items-center gap-3 whitespace-nowrap rounded-2xl border border-border bg-white py-2.5 pl-2.5 pr-5 md:mx-2 md:gap-3.5 md:py-3 md:pl-3 md:pr-6",
        "shadow-[0_12px_24px_-18px_rgba(31,37,68,0.45)] transition-[border-color,box-shadow] duration-300",
        "hover:border-[var(--brand)] hover:shadow-[0_14px_28px_-16px_var(--brand)]",
        "dark:border-white/10 dark:bg-surface-2 dark:shadow-none dark:hover:border-white/30",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-11 items-center justify-center rounded-xl transition-transform duration-300 motion-safe:group-hover/tile:-rotate-6 motion-safe:group-hover/tile:scale-110 md:size-12",
          LOGO_TILE[name] ?? "bg-[var(--brand)] text-white",
          isNearBlack(icon.hex) && "dark:bg-white dark:text-black",
        )}
      >
        {/* WooCommerce's logo is a wide wordmark, so it needs the full tile. */}
        <svg className={name === "WooCommerce" ? "size-10" : "size-6"} aria-hidden focusable="false">
          <use href={`#tool-${icon.slug}`} />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[0.95rem] font-bold tracking-[-0.01em] text-foreground md:text-base">{name}</span>
        <span className="mt-0.5 text-xs text-muted-foreground md:text-[0.8rem]">{use}</span>
      </span>
    </li>
  );
}

function ToolRow({ label, tools, reverse }: { label: string; tools: readonly Tool[]; reverse?: boolean }) {
  return (
    // Without motion the row wraps, so every tool is still in view.
    <Marquee
      durationSeconds={70}
      reverse={reverse}
      className="py-2 motion-reduce:[mask-image:none] motion-reduce:[&>div]:w-full motion-reduce:[&>div>div]:shrink motion-reduce:[&>div>div+div]:hidden"
    >
      <ul aria-label={label} className="flex motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3">
        {tools.map((tool) => (
          <ToolCard key={tool.name} {...tool} />
        ))}
      </ul>
    </Marquee>
  );
}

/** Two rows of tools under the hero, scrolling in opposite directions. */
export function PlatformsStrip() {
  return (
    <section
      aria-labelledby="platforms-heading"
      className="relative isolate overflow-hidden border-b border-border bg-surface py-10 md:py-14"
    >
      <SectionBackdrop pattern="none" flip />

      {/* Each logo is defined once, because the rows render every card twice. */}
      <svg className="absolute size-0" aria-hidden focusable="false">
        {[...BUILD, ...RUN_AND_GROW].map(({ icon }) => (
          <symbol key={icon.slug} id={`tool-${icon.slug}`} viewBox="0 0 24 24">
            <path d={icon.path} fill="currentColor" />
          </symbol>
        ))}
      </svg>

      <FadeUp className="container-figma flex flex-col gap-1.5 md:flex-row md:items-baseline md:justify-between md:gap-8">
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

      <div className="mt-5 flex flex-col md:mt-7">
        <ToolRow label="Tools we build with" tools={BUILD} />
        <ToolRow label="Tools we run and grow projects with" tools={RUN_AND_GROW} reverse />
      </div>
    </section>
  );
}
