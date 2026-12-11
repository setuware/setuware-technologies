import Link from "next/link";
import { ArrowRight, BadgeCheck, FileText, KeyRound, LifeBuoy, Search, ShieldCheck, UserRound } from "lucide-react";

import { HeroBackdrop } from "@/components/interactive/hero-backdrop";
import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { pageVideo } from "@/lib/media";
import { BENEFITS } from "./copy";
import { Eyebrow, SectionTitle } from "./shared";

const ICONS = [FileText, UserRound, KeyRound, ShieldCheck, Search, LifeBuoy] as const;

/** Dark band over muted team-discussion footage, listing why clients choose Setuware. */
export function WhyChoose() {
  const media = pageVideo("about");
  return (
    <section id="why-setuware" className="relative isolate overflow-hidden bg-[#060916] py-24 text-white lg:py-32">
      <div className="absolute inset-0 -z-10">
        <HeroBackdrop sources={media.sources} poster={media.poster} tone="dark" lazy />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,9,22,0.94)_0%,rgba(6,9,22,0.8)_45%,rgba(6,9,22,0.6)_100%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_85%_0%,rgba(91,120,255,0.32),transparent),radial-gradient(40rem_24rem_at_0%_100%,rgba(14,165,198,0.14),transparent)]" />

      <div className="container-figma grid gap-14 lg:grid-cols-[0.9fr_1.4fr] lg:gap-20">
        <FadeUp>
          <Eyebrow light>Why Setuware</Eyebrow>
          <SectionTitle light>
            A technology partner you can rely on, <span className="text-accent">from day one</span>
          </SectionTitle>
          <p className="mt-5 max-w-[30rem] text-[1.02rem] leading-relaxed text-white/70">
            Clear proposals, one accountable team and software you fully own. That is how we work
            on every project, from a five-page website to a multi-module business platform.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/book" className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#0a0e1a] transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-[#eef1ff]">
              Book a free consultation
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link href="/pricing" className="inline-flex h-12 items-center rounded-full border border-white/20 bg-white/[0.05] px-7 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/[0.1]">
              View pricing
            </Link>
          </div>
          <p className="mt-8 inline-flex items-center gap-2 text-sm text-white/60">
            <BadgeCheck className="size-4 text-[#9fb2ff]" aria-hidden />
            Fixed quote before any work begins
          </p>
        </FadeUp>

        <Stagger className="grid gap-4 sm:grid-cols-2">
          {BENEFITS.map((benefit, i) => {
            const Icon = ICONS[i];
            return (
              <StaggerItem key={benefit.title}>
                <div className="group h-full rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-md transition-[border-color,background-color] duration-300 hover:border-[#5b78ff]/50 hover:bg-white/[0.07]">
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-[#a9bcff] transition-colors group-hover:border-transparent group-hover:bg-brand group-hover:text-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <h3 className="mt-6 text-[1.1rem] font-semibold tracking-[-0.02em]">{benefit.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">{benefit.body}</p>
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
