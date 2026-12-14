import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { industries } from "@/lib/industries";
import { cn } from "@/lib/utils";
import { Accent, Eyebrow, SectionTitle } from "./shared";

/**
 * Photo grid of the industries we build for, each card linking to its
 * industry page. The first two cards are wider on large screens so the grid
 * reads as a composed collage rather than a uniform table.
 */
export function IndustriesShowcase() {
  const items = industries.slice(0, 6);
  return (
    <section id="industries" className="relative overflow-hidden bg-background py-24 lg:py-32">
      <div className="container-figma">
        <FadeUp className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[46rem]">
            <Eyebrow>Industries</Eyebrow>
            <SectionTitle>
              Software built around <Accent>how your sector works</Accent>
            </SectionTitle>
          </div>
          <Link
            href="/industries"
            className="group inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-6 text-sm font-semibold text-foreground shadow-soft transition-[border-color,transform] hover:-translate-y-0.5 hover:border-foreground/25 lg:self-auto"
          >
            All industries
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeUp>

        <Stagger className="mt-14 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {items.map((industry, i) => (
            <StaggerItem key={industry.slug} className={cn(i < 2 && "lg:col-span-2")}>
              <Link
                href={`/industries/${industry.slug}`}
                className={cn(
                  "group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-3xl bg-[#0a0e1a] p-4 text-white shadow-soft transition-shadow duration-500 hover:shadow-lift sm:p-6",
                  i < 2 ? "aspect-[4/5] sm:aspect-[16/10]" : "aspect-[4/5]",
                )}
              >
                <Image
                  src={industry.image.src}
                  alt={industry.image.alt}
                  fill
                  sizes={i < 2 ? "(min-width: 1024px) 40rem, 46vw" : "(min-width: 1024px) 20rem, 46vw"}
                  className="-z-20 object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.07]"
                />
                <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,9,22,0)_30%,rgba(6,9,22,0.85)_100%)]" />
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h3 className="text-[1.02rem] font-semibold leading-snug tracking-[-0.015em] sm:text-[1.2rem]">
                      {industry.name}
                    </h3>
                    <p className="mt-1 hidden text-sm leading-snug text-white/70 sm:line-clamp-2">
                      {industry.summary}
                    </p>
                  </div>
                  <span aria-hidden className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-md transition-[background-color,color,transform] duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-[#0a0e1a] sm:inline-flex">
                    <ArrowUpRight className="size-5" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
