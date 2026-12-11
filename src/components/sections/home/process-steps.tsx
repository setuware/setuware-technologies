import Image from "next/image";

import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { processSteps } from "@/lib/content";
import { Accent, Eyebrow, SectionTitle } from "./shared";
import { PROCESS_PHOTOS } from "./copy";

/** Six-step delivery process as a grid of numbered cards with photography. */
export function ProcessSteps() {
  return (
    <section id="process" className="relative overflow-hidden bg-background py-24 lg:py-32">
      <div className="container-figma">
        <FadeUp className="mx-auto max-w-[46rem] text-center">
          <Eyebrow className="justify-center">A refined process</Eyebrow>
          <SectionTitle>
            How we take your project from idea to <Accent>launch</Accent>
          </SectionTitle>
          <p className="mx-auto mt-5 max-w-[38rem] text-[1.05rem] leading-relaxed text-muted-foreground">
            A clear, six-step delivery process with a defined output at every stage, so you always
            know what is happening and what comes next.
          </p>
        </FadeUp>

        <Stagger as="ol" className="relative mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {processSteps.map((step, i) => (
            <StaggerItem as="li" key={step.step} className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-3 shadow-soft transition-[transform,box-shadow,border-color] duration-300 hover:border-primary/30 hover:shadow-lift motion-safe:hover:-translate-y-1">
              <div className="relative aspect-[16/9] overflow-hidden rounded-[1.1rem]">
                <Image
                  src={PROCESS_PHOTOS[i % PROCESS_PHOTOS.length]}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 26rem, (min-width: 640px) 46vw, 92vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(6,9,22,0.55),transparent_55%)]" />
                <span aria-hidden className="absolute bottom-3 left-3 inline-flex size-10 items-center justify-center rounded-full bg-white/90 font-display text-sm font-semibold text-[#0a0e1a] backdrop-blur-md">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="absolute bottom-3 right-3 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {step.duration}
                </span>
              </div>
              <div className="px-4 pb-4 pt-5">
                <h3 className="text-[1.15rem] font-semibold tracking-[-0.02em] text-foreground">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
