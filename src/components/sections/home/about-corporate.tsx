import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Phone } from "lucide-react";

import { FadeUp, ImageReveal, PopIn, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Counter } from "@/components/ui/counter";
import { stats } from "@/lib/content";
import { site } from "@/lib/site";
import { SectionBackdrop } from "@/components/ui/section-backdrop";
import { Eyebrow, SectionTitle } from "./shared";

const POINTS = [
  "Strategy, design and engineering in one team",
  "Fixed-price proposals agreed before work begins",
  "Dedicated project manager on every engagement",
  "Three months of post-launch support included",
] as const;

/** Layered team photography beside company copy and commitments. */
export function AboutCorporate() {
  return (
    <section id="about" className="relative isolate overflow-hidden bg-surface py-16 md:py-24">
      <SectionBackdrop pattern="dots" />
      <div className="container-figma grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
        <FadeUp className="relative mx-auto w-full max-w-[36rem] pb-16 pr-10 lg:mx-0">
          <div aria-hidden className="absolute -left-6 -top-6 size-40 rounded-3xl bg-[radial-gradient(#2f56d8_1.5px,transparent_1.5px)] [background-size:14px_14px] opacity-30" />
          <ImageReveal className="relative aspect-[4/3.4] rounded-3xl shadow-[0_30px_60px_-30px_rgba(15,19,48,0.5)]">
            <Image src="/images/team/team-group.jpg" alt="The Setuware team in a planning session" fill sizes="(min-width: 1024px) 36rem, 92vw" className="object-cover" />
          </ImageReveal>
          <PopIn delay={0.35} className="absolute bottom-0 right-0 w-[52%]">
          <div className="overflow-hidden rounded-2xl border-[6px] border-white shadow-[0_24px_50px_-20px_rgba(15,19,48,0.55)] dark:border-surface">
            <div className="relative aspect-[4/3]">
              <Image src="/images/photos/about-office.jpg" alt="Setuware office workspace" fill sizes="(min-width: 1024px) 18rem, 46vw" className="object-cover" />
            </div>
          </div>
          </PopIn>
          <PopIn delay={0.55} className="absolute bottom-6 left-6">
          <div className="rounded-2xl bg-[linear-gradient(135deg,#3b6cf6,#1d4ed8)] px-6 py-5 text-white shadow-[0_20px_40px_-18px_rgba(29,78,216,0.9)]">
            <p className="text-3xl font-extrabold leading-none">100%</p>
            <p className="mt-1.5 text-xs font-medium text-white/85">Code &amp; account ownership</p>
          </div>
          </PopIn>
        </FadeUp>

        <FadeUp delay={0.1}>
          <Eyebrow>About Setuware</Eyebrow>
          <SectionTitle>
            The bridge between your business idea and a working digital product
          </SectionTitle>
          <p className="mt-5 text-[1.02rem] leading-relaxed text-muted-foreground">
            Setuware Technologies is a software development company in Gurugram. We build websites,
            online stores, mobile apps and business software for companies that want one
            accountable partner from planning to launch.
          </p>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-[0.95rem] font-medium text-[#1f2544] dark:text-white/85">
                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-setu text-white">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link href="/about" className="group btn-sheen relative inline-flex h-12 items-center gap-2 rounded-full bg-setu px-7 text-sm font-semibold text-white transition-colors hover:bg-setu-dark">
              More about us
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <a href={site.phoneHref} className="group inline-flex items-center gap-3">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-[#eef2ff] text-[#2f56d8] transition-colors group-hover:bg-setu group-hover:text-white dark:bg-white/10 dark:text-white">
                <Phone className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-xs font-medium text-muted-foreground">Call us</span>
                <span className="block text-[1.05rem] font-bold text-foreground">{site.phone}</span>
              </span>
            </a>
          </div>
        </FadeUp>
      </div>

      <div className="container-figma mt-12 md:mt-20">
        <Stagger as="div" className="grid gap-px overflow-hidden rounded-3xl border border-border bg-[#e3e8f5] grid-cols-2 lg:grid-cols-4 dark:border-white/10 dark:bg-white/10">
          {stats.map((stat) => (
            <StaggerItem key={stat.label} className="bg-[#f8f9fe] px-3 py-6 text-center sm:p-8 dark:bg-surface-2">
              <p className="text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] text-setu">
                <Counter to={stat.value} />
                <span className="text-[1.4rem]">{stat.suffix}</span>
              </p>
              <p className="mt-3 text-[1rem] font-semibold text-foreground">{stat.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{stat.hint}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
