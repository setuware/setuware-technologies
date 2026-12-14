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
import { cn } from "@/lib/utils";
import { servicePhotos } from "@/lib/service-photos";
import { Accent, Eyebrow, SectionTitle } from "./shared";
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
 * Bento grid of services, each with its photograph: one large feature card
 * for the first service with the photo full-bleed under a dark scrim, and
 * photo-topped cards for the rest. Photos are lazy-loaded below the fold and
 * served as AVIF/WebP by the image pipeline.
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
            const photo = servicePhotos[card.slug];
            return (
              <StaggerItem
                key={card.slug}
                className={cn(featured && "sm:col-span-2 lg:row-span-2")}
              >
                {featured ? (
                  <Link
                    href={`/services/${card.slug}`}
                    className="group relative isolate flex h-full min-h-[26rem] flex-col justify-end overflow-hidden rounded-3xl bg-[#0a0e1a] p-8 text-white shadow-lift sm:p-10 lg:min-h-full"
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(min-width: 1024px) 52rem, (min-width: 640px) 92vw, 100vw"
                      className="-z-20 object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.05]"
                    />
                    <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,9,22,0.15)_0%,rgba(6,9,22,0.55)_45%,rgba(6,9,22,0.94)_100%)]" />
                    <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(36rem_22rem_at_100%_0%,rgba(91,120,255,0.35),transparent_60%)]" />

                    <div className="absolute inset-x-8 top-8 flex items-start justify-between sm:inset-x-10 sm:top-10">
                      <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
                        <Icon className="size-7" aria-hidden />
                      </span>
                      <span aria-hidden className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-display text-sm font-semibold tabular-nums text-white/80 backdrop-blur-md">
                        01
                      </span>
                    </div>

                    <h3 className="text-[2rem] font-semibold leading-[1.1] tracking-[-0.025em] sm:text-[2.5rem]">
                      {card.title}
                    </h3>
                    <p className="mt-3 max-w-[30rem] text-[1.05rem] leading-relaxed text-white/80">{card.body}</p>
                    <span className="mt-7 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0a0e1a] transition-colors group-hover:bg-[#eef1ff]">
                      Learn more
                      <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                ) : (
                  <Link
                    href={`/services/${card.slug}`}
                    className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface p-2.5 text-foreground shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:border-primary/35 hover:shadow-lift motion-safe:hover:-translate-y-1"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[1.25rem] bg-surface-2">
                      <Image
                        src={photo.src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 26rem, (min-width: 640px) 46vw, 92vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      />
                      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(6,9,22,0.45))]" />
                      <span className="absolute bottom-3 left-3 inline-flex size-10 items-center justify-center rounded-xl bg-white/90 text-primary shadow-soft backdrop-blur-md transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground dark:bg-[#0a0e1a]/80">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span aria-hidden className="absolute right-3 top-3 rounded-full bg-black/35 px-2.5 py-0.5 font-display text-xs font-semibold tabular-nums text-white backdrop-blur-md">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-5">
                      <h3 className="text-[1.2rem] font-semibold tracking-[-0.025em]">{card.title}</h3>
                      <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-muted-foreground">{card.body}</p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                        Learn more
                        <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </div>
                  </Link>
                )}
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
