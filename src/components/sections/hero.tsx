import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";

import { caseStudyPhoto } from "@/lib/case-study-photos";
import { images } from "@/lib/images";
import { committedVideo, heroBackdropPoster, heroBackdropSources, pageVideo } from "@/lib/media";
import { ButtonLink } from "@/components/ui/button";
import { FadeUp, Magnetic } from "@/components/motion/primitives";
import { TextReveal } from "@/components/motion/text-reveal";
import {
  HeroBackdrop,
  HeroMedia,
  HeroScrollFade,
  HeroVideoReel,
} from "@/components/interactive/hero-backdrop";

/**
 * Full-bleed hero.
 *
 * Figma: the media rectangle (24:2644) runs edge to edge from y 72 — directly
 * under the 72px header — and is 765px tall; the copy block (24:2658) starts
 * 184px into it, 2px inside the 1400px column.
 *
 * The background is a photograph by default and a video when one is
 * configured — `HeroBackdrop` takes over the whole layer in that case. Either
 * way a dark scrim sits between the media and the copy so the headline holds
 * its contrast ratio regardless of what is behind it.
 *
 * `priority` on the image: this is the Largest Contentful Paint element, so it
 * must not wait behind lazy-loaded resources.
 *
 * Motion: the media settles from a slight zoom into a slow Ken Burns drift
 * and sinks with parallax on scroll (`HeroMedia`); the headline rises word by
 * word on mount, the subcopy and buttons follow once it has landed, and the
 * whole copy block recedes as the page scrolls past it (`HeroScrollFade`).
 * Layout and type sizes are the Figma values — only transforms animate.
 */
/** Commitments from the about section, shown as quick proof under the buttons. */
const HERO_PROOF = [
  "Fixed quote before work begins",
  "Dedicated project manager",
  "100% code ownership",
] as const;

export function Hero() {
  const committed = committedVideo("hero-bg");
  const envSources = heroBackdropSources();
  const videoSources = envSources.length > 0 ? envSources : committed.sources;

  return (
    // The header is fixed and solid, so the hero starts below it.
    <section className="pt-16 md:pt-18 lg:pt-[calc(var(--s)*72)]">
      <div className="relative isolate overflow-hidden bg-[#060916]">
        {envSources.length === 0 && committed.sources.length > 0 ? (
          <HeroMedia>
            <HeroVideoReel
              clips={[
                pageVideo("about"),
                pageVideo("process"),
                pageVideo("careers"),
                pageVideo("contact"),
              ]}
            />
          </HeroMedia>
        ) : videoSources.length > 0 ? (
          <HeroMedia>
            <HeroBackdrop
              sources={videoSources}
              poster={heroBackdropPoster() ?? committed.poster ?? images.heroBackdrop.src}
              tone="dark"
            />
          </HeroMedia>
        ) : (
          <>
            <HeroMedia>
              <Image
                src={images.heroBackdrop.src}
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </HeroMedia>
            {/* Scrim stays outside the moving layer so contrast never shifts. */}
            <div
              className="absolute inset-0 bg-[linear-gradient(95deg,rgba(6,9,22,0.95)_0%,rgba(10,18,52,0.82)_46%,rgba(29,63,174,0.35)_100%)]"
              aria-hidden
            />
          </>
        )}

        {/* Finish layers over any backdrop: a brand light, a faint grid and a
            fade into the page, so the hero reads as one composed surface. */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(70rem_36rem_at_12%_-10%,rgba(91,120,255,0.35),transparent_62%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_70%_80%_at_20%_40%,#000_20%,transparent_75%)]" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_top,rgba(6,9,22,0.65),transparent)]" />
        </div>

        <div className="container-figma relative flex min-h-[clamp(30rem,72vh,40rem)] flex-col justify-center py-16 md:py-20 lg:min-h-[max(38rem,calc(var(--s)*765))] lg:justify-start lg:pb-[max(4rem,calc(var(--s)*96))] lg:pt-[max(6rem,calc(var(--s)*150))]">
          <HeroScrollFade className="flex max-w-[46rem] flex-col items-start gap-9 lg:ml-[calc(var(--s)*2)] lg:w-[max(40rem,calc(var(--s)*760))] lg:max-w-none lg:gap-[calc(var(--s)*44)]">
            <div className="flex flex-col gap-5 text-white lg:gap-[calc(var(--s)*26)]">
              {/* The page's one h1 names what we build; the display line below
                  is the brand promise, so it is the subheading. */}
              <h1 className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.07] py-1.5 pl-2 pr-4 font-sans text-xs font-semibold tracking-[0.02em] text-white/90 backdrop-blur-md sm:text-[0.8rem]">
                <span aria-hidden className="inline-flex items-center rounded-full bg-[linear-gradient(135deg,#5b78ff,#0ea5c6)] px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-white">
                  Setuware
                </span>
                Websites, apps &amp; custom software
              </h1>
              <TextReveal
                as="h2"
                immediate
                delay={0.15}
                stagger={0.07}
                className="text-wrap text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.045em] text-white sm:text-[3.8rem] lg:text-[max(3.6rem,calc(var(--s)*88))]"
              >
                From ideas to production-ready software.
              </TextReveal>

              <FadeUp immediate delay={0.75} y={24}>
                <p className="max-w-[36rem] text-base leading-relaxed text-white/72 sm:text-lg lg:text-[max(1.0625rem,calc(var(--s)*19))] lg:leading-[1.7]">
                  We act as a bridge between your business idea and a working
                  digital product, designed, built and supported by one team.
                </p>
              </FadeUp>
            </div>

            <FadeUp
              immediate
              delay={0.9}
              y={24}
              className="flex flex-col gap-7"
            >
              <div className="flex flex-wrap items-center gap-3">
                <Magnetic strength={0.3}>
                  <ButtonLink
                    href="/contact"
                    variant="ghost"
                    className="group h-12 rounded-full bg-white px-6 font-semibold text-[#0a0e1a] shadow-[0_10px_30px_-12px_rgba(91,120,255,0.8)] transition-[background-color,box-shadow] hover:bg-[#eef1ff] hover:text-[#0a0e1a]"
                  >
                    Start a project
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      strokeWidth={2.4}
                      aria-hidden
                    />
                  </ButtonLink>
                </Magnetic>
                <ButtonLink
                  href="/book"
                  variant="ghost"
                  className="h-12 rounded-full border border-white/25 bg-white/[0.06] px-6 font-semibold text-white backdrop-blur-md hover:border-white/45 hover:bg-white/[0.12] hover:text-white"
                >
                  Book a consultation
                </ButtonLink>
              </div>

              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
                {HERO_PROOF.map((point) => (
                  <li key={point} className="inline-flex items-center gap-2">
                    <span className="inline-flex size-4 items-center justify-center rounded-full bg-white/12 text-[#9fb2ff]">
                      <Check className="size-2.5" strokeWidth={3.5} aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </FadeUp>
          </HeroScrollFade>

          <HeroShowcase />
        </div>
      </div>
    </section>
  );
}

/**
 * Wide screens only: two live client projects beside the copy, a desktop
 * screenshot in a browser frame with a phone screenshot over it, so the
 * first screen shows real work rather than empty space. Decorative: the
 * projects are described in full in the work section below.
 */
function HeroShowcase() {
  const desktop = caseStudyPhoto("engineering-expert-learning-platform");
  const phone = caseStudyPhoto("sanskar-kabir-couture-ecommerce")?.mobile;
  if (!desktop) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute right-[calc(var(--s)*8)] top-1/2 hidden w-[41%] max-w-[36rem] -translate-y-1/2 xl:block"
    >
      <div className="enter-rise" style={{ "--enter-delay": "0.5s" } as CSSProperties}>
      <div className="relative motion-safe:animate-float">
        <div className="absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgba(91,120,255,0.45),transparent)] blur-2xl" />
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0a0e1a] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
          <div className="flex h-8 items-center gap-1.5 border-b border-white/10 bg-[#11162a] px-3.5">
            <span className="size-2 rounded-full bg-[#ff5f57]" />
            <span className="size-2 rounded-full bg-[#febc2e]" />
            <span className="size-2 rounded-full bg-[#28c840]" />
            <span className="ml-2.5 rounded bg-white/[0.06] px-2.5 py-0.5 text-[0.65rem] text-white/50">
              myengineeringexpert.com
            </span>
          </div>
          <div className="relative aspect-[16/10]">
            <Image
              src={desktop.src}
              alt=""
              fill
              sizes="36rem"
              className="object-cover object-top"
            />
          </div>
        </div>
        {phone ? (
          <div className="absolute -bottom-12 -left-10 w-[27%] overflow-hidden rounded-[1.4rem] border-[5px] border-[#0a0e1a] bg-[#0a0e1a] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.85)]">
            <div className="relative aspect-[390/844]">
              <Image src={phone.src} alt="" fill sizes="10rem" className="object-cover object-top" />
            </div>
          </div>
        ) : null}
        <div className="absolute -right-4 -top-5 rounded-2xl border border-white/15 bg-[#0a0e1a]/85 px-4 py-3 text-white shadow-lift backdrop-blur-md">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white/55">Live client work</p>
          <p className="mt-0.5 text-sm font-semibold">12 lakh+ engineers learning</p>
        </div>
      </div>
      </div>
    </div>
  );
}
