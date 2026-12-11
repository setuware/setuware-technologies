import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Code2,
  Globe,
  Megaphone,
  Palette,
  Server,
  ShoppingCart,
  Smartphone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import type { IconName } from "@/lib/content";
import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";
import { Accent, CircuitLines, Eyebrow, SectionTitle } from "./shared";
import { SERVICE_CARDS } from "./copy";

const ICONS: Partial<Record<IconName, LucideIcon>> = {
  globe: Globe,
  cart: ShoppingCart,
  code: Code2,
  smartphone: Smartphone,
  boxes: Boxes,
  sparkles: Sparkles,
  palette: Palette,
  megaphone: Megaphone,
  server: Server,
};

/**
 * Bento grid of services: one large dark feature card for the first service,
 * quiet bordered cards for the rest. Brand colour is kept for icons, accents
 * and hover states so the grid reads calm rather than loud.
 */
export function ServicesGrid() {
  return (
    <section id="services" className="relative overflow-hidden bg-background py-24 lg:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-dots [mask-image:radial-gradient(ellipse_55%_80%_at_50%_0%,#000_25%,transparent_75%)]" />
      <div className="container-figma relative">
        <FadeUp className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[46rem]">
            <Eyebrow>All services</Eyebrow>
            <SectionTitle>
              Digital services for <Accent>every stage of growth</Accent>
            </SectionTitle>
          </div>
          <Link
            href="/services"
            className="group inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-6 text-sm font-semibold text-foreground shadow-soft transition-[border-color,transform] hover:-translate-y-0.5 hover:border-foreground/25 lg:self-auto"
          >
            View all services
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeUp>

        <Stagger className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {SERVICE_CARDS.map((card, i) => {
            const featured = i === 0;
            const Icon = ICONS[card.icon] ?? Code2;
            return (
              <StaggerItem
                key={card.slug}
                className={cn(featured && "sm:col-span-2 lg:row-span-2")}
              >
                <Link
                  href={`/services/${card.slug}`}
                  className={cn(
                    "group relative flex h-full flex-col overflow-hidden rounded-3xl border transition-[transform,border-color,box-shadow] duration-300 motion-safe:hover:-translate-y-1",
                    featured
                      ? "ring-gradient isolate border-transparent bg-[#0a0e1a] p-8 text-white shadow-lift sm:p-10"
                      : "border-border bg-surface p-7 text-foreground shadow-soft hover:border-primary/35 hover:shadow-lift",
                  )}
                >
                  {featured ? (
                    <>
                      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(40rem_24rem_at_100%_0%,rgba(91,120,255,0.45),transparent_60%),radial-gradient(30rem_20rem_at_0%_100%,rgba(14,165,198,0.22),transparent_65%)]" />
                      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_80%_70%_at_80%_20%,#000_20%,transparent_75%)]" />
                      <CircuitLines className="absolute -bottom-6 -right-8 w-72 text-white/[0.12]" />
                    </>
                  ) : null}

                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center rounded-2xl transition-colors duration-300",
                        featured
                          ? "size-14 bg-brand text-white shadow-glow"
                          : "size-12 border border-border bg-surface-2 text-primary group-hover:border-transparent group-hover:bg-primary group-hover:text-primary-foreground",
                      )}
                    >
                      <Icon className={featured ? "size-7" : "size-6"} aria-hidden />
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "font-display text-sm font-semibold tabular-nums",
                        featured ? "text-white/40" : "text-muted-foreground/60",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3
                    className={cn(
                      "font-semibold tracking-[-0.025em]",
                      featured ? "mt-auto pt-16 text-[2rem] leading-[1.1] sm:text-[2.5rem]" : "mt-8 text-[1.2rem]",
                    )}
                  >
                    {card.title}
                  </h3>
                  <p
                    className={cn(
                      "mt-3 leading-relaxed",
                      featured ? "max-w-[28rem] text-[1.05rem] text-white/70" : "flex-1 text-[0.95rem] text-muted-foreground",
                    )}
                  >
                    {card.body}
                  </p>
                  <span
                    className={cn(
                      "mt-7 inline-flex items-center gap-1.5 text-sm font-semibold",
                      featured
                        ? "w-fit rounded-full bg-white px-5 py-2.5 text-[#0a0e1a] transition-colors group-hover:bg-[#eef1ff]"
                        : "text-primary",
                    )}
                  >
                    Learn more
                    <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
