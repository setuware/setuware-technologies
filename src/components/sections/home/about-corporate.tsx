import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Phone } from "lucide-react";

import { FadeUp, ImageReveal, PopIn, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Counter } from "@/components/ui/counter";
import { stats } from "@/lib/content";
import { site } from "@/lib/site";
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
    <section id="about" className="relative overflow-hidden border-y border-border bg-surface py-24 lg:py-32">
      <div className="container-figma grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
        <FadeUp className="relative mx-auto w-full max-w-[36rem] pb-16 pr-10 lg:mx-0">
          <div aria-hidden className="absolute -left-10 -top-10 size-72 rounded-full bg-[radial-gradient(circle,rgba(91,120,255,0.28),transparent_70%)] blur-2xl" />
          <ImageReveal className="relative aspect-[4/3.4] rounded-[1.75rem] shadow-lift ring-1 ring-border">
            <Image src="/images/team/team-group.jpg" alt="The Setuware team in a planning session" fill sizes="(min-width: 1024px) 36rem, 92vw" className="object-cover" />
          </ImageReveal>
          <PopIn delay={0.35} className="absolute bottom-0 right-0 w-[52%]">
          <div className="overflow-hidden rounded-2xl border-[6px] border-surface shadow-lift">
            <div className="relative aspect-[4/3]">
              <Image src="/images/photos/about-office.jpg" alt="Setuware office workspace" fill sizes="(min-width: 1024px) 18rem, 46vw" className="object-cover" />
            </div>
          </div>
          </PopIn>
          <PopIn delay={0.55} className="absolute bottom-6 left-6">
          <div className="ring-gradient rounded-2xl bg-[#0a0e1a]/90 px-6 py-5 text-white shadow-lift backdrop-blur-md">
            <p className="font-display text-3xl font-semibold leading-none tracking-[-0.03em]">100%</p>
            <p className="mt-1.5 text-xs font-medium text-white/70">Code &amp; account ownership</p>
          </div>
          </PopIn>
        </FadeUp>

        <FadeUp delay={0.1}>
          <Eyebrow>About Setuware</Eyebrow>
          <SectionTitle>
            The bridge between your business idea and a working digital product
          </SectionTitle>
          <p className="mt-5 text-[1.05rem] leading-relaxed text-muted-foreground">
            Setuware Technologies is a software development company in Gurugram. We build websites,
            online stores, mobile apps and business software for companies that want one
            accountable partner from planning to launch.
          </p>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 rounded-2xl border border-border bg-surface-2/60 p-4 text-[0.95rem] font-medium text-foreground/85">
                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link href="/about" className="group inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-7 text-sm font-semibold text-background transition-[opacity,transform] hover:-translate-y-0.5 hover:opacity-90">
              More about us
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <a href={site.phoneHref} className="group inline-flex items-center gap-3">
              <span className="inline-flex size-12 items-center justify-center rounded-full border border-border bg-surface-2 text-primary transition-colors group-hover:border-transparent group-hover:bg-primary group-hover:text-primary-foreground">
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

      <div className="container-figma mt-24">
        <Stagger as="div" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <StaggerItem key={stat.label} className="rounded-3xl border border-border bg-background p-7">
              <p className="font-display text-[2.6rem] font-semibold leading-none tracking-[-0.04em] text-foreground">
                <Counter to={stat.value} />
                <span className="text-accent text-[1.4rem]">{stat.suffix}</span>
              </p>
              <p className="mt-4 text-[1rem] font-semibold text-foreground">{stat.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{stat.hint}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
