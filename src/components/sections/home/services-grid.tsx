import Image from "next/image";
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
import { servicePhotos } from "@/lib/service-photos";
import { cn } from "@/lib/utils";
import { CircuitLines, Eyebrow, SectionTitle } from "./shared";
import { SectionBackdrop } from "@/components/ui/section-backdrop";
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

/** White service cards with one blue highlighted card, each with a photo of the work. */
export function ServicesGrid() {
  return (
    <section id="services" className="relative isolate overflow-hidden bg-background py-16 md:py-24">
      <SectionBackdrop pattern="grid" />
      <CircuitLines className="absolute -right-10 top-10 hidden w-[26rem] text-[#2f56d8]/10 lg:block" />
      <div className="container-figma relative">
        <FadeUp className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[44rem]">
            <Eyebrow>All services</Eyebrow>
            <SectionTitle>
              Digital services for <span className="text-setu">every stage of growth</span>
            </SectionTitle>
          </div>
          <Link
            href="/services"
            className="group btn-sheen relative inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-setu px-6 text-sm font-semibold text-white transition-colors hover:bg-setu-dark lg:self-auto"
          >
            View all services
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeUp>

        <Stagger className="swipe-row max-sm:!mt-8 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CARDS.map((card, i) => {
            const featured = i === 0;
            const Icon = ICONS[card.icon] ?? Code2;
            const photo = servicePhotos[card.slug];
            return (
              <StaggerItem key={card.slug}>
                <Link
                  href={`/services/${card.slug}`}
                  className={cn(
                    "group relative flex h-full flex-col overflow-hidden rounded-2xl border p-7 transition-all duration-300 hover:-translate-y-1",
                    featured
                      ? "border-transparent bg-[linear-gradient(135deg,#3b6cf6,#1d4ed8_60%,#1e3a8a)] text-white shadow-[0_24px_50px_-24px_rgba(29,78,216,0.8)]"
                      : "border-border bg-white text-[#0f1330] shadow-[0_10px_30px_-22px_rgba(15,19,48,0.35)] hover:border-transparent hover:bg-[linear-gradient(135deg,#3b6cf6,#1d4ed8_60%,#1e3a8a)] hover:text-white hover:shadow-[0_24px_50px_-24px_rgba(29,78,216,0.8)] dark:border-white/10 dark:bg-surface dark:text-white",
                  )}
                >
                  {photo ? (
                    // Decorative: the heading below names the service.
                    <div className="relative -mx-7 -mt-7 mb-6 aspect-[16/9] overflow-hidden" aria-hidden>
                      <Image
                        src={photo.src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                      <span
                        className={cn(
                          "absolute inset-0",
                          featured
                            ? "bg-[linear-gradient(to_top,rgba(29,78,216,0.55),rgba(29,78,216,0.1)_60%)]"
                            : "bg-[linear-gradient(to_top,rgba(15,19,48,0.35),rgba(15,19,48,0)_55%)]",
                        )}
                      />
                    </div>
                  ) : null}
                  <CircuitLines
                    className={cn(
                      "absolute -bottom-4 -right-6 w-48 transition-opacity duration-300",
                      featured ? "text-white/20" : "text-white/20 opacity-0 group-hover:opacity-100",
                    )}
                  />
                  <span
                    className={cn(
                      "inline-flex size-14 items-center justify-center rounded-xl transition-[color,background-color,transform] duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110",
                      featured
                        ? "bg-white/15 text-white"
                        : "bg-[#eef2ff] text-[#2f56d8] group-hover:bg-white/15 group-hover:text-white dark:bg-white/10 dark:text-[#7c9bff]",
                    )}
                  >
                    <Icon className="size-7" aria-hidden />
                  </span>
                  <h3 className="mt-6 text-[1.25rem] font-bold tracking-[-0.01em]">{card.title}</h3>
                  <p
                    className={cn(
                      "mt-3 flex-1 text-[0.95rem] leading-relaxed transition-colors duration-300",
                      featured ? "text-white/85" : "text-[#5a6180] group-hover:text-white/85 dark:text-white/65",
                    )}
                  >
                    {card.body}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                    Learn more
                    <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>

        <FadeUp className="mt-8 flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6 shadow-[0_10px_30px_-22px_rgba(15,19,48,0.35)] md:flex-row md:items-center md:justify-between md:p-7">
          <div>
            <h3 className="text-[1.25rem] font-bold tracking-[-0.01em] text-foreground">
              See your website before you call us
            </h3>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted-foreground">
              Type your business name, pick the features you need, and see a sample with a price and timeline.
            </p>
          </div>
          <Link
            href="/website-preview"
            className="group btn-sheen relative inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-setu px-6 text-sm font-semibold text-white transition-colors hover:bg-setu-dark md:self-auto"
          >
            Try it now
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}
