import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { caseStudyPhoto } from "@/lib/case-study-photos";
import { featuredCaseStudies } from "@/lib/content";
import { FadeUp, ImageReveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Eyebrow, SectionTitle } from "@/components/sections/home/shared";

/** Home-page portfolio: compact cards for the featured client projects. */
export function SelectedProjects() {
  const projects = featuredCaseStudies.slice(0, 4);
  return (
    <section
      id="work"
      aria-labelledby="projects-heading"
      className="relative overflow-hidden border-y border-border bg-surface py-24 lg:py-32"
    >
      <div className="container-figma">
        <FadeUp className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <Eyebrow>Our work</Eyebrow>
            <SectionTitle>
              <span id="projects-heading">Recent client projects</span>
            </SectionTitle>
          </div>
          <Link
            href="/work"
            className="group inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-6 text-sm font-semibold text-foreground shadow-soft transition-[border-color,transform] hover:-translate-y-0.5 hover:border-foreground/25 md:self-auto"
          >
            View all projects
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeUp>

        <Stagger className="mt-14 grid gap-5 md:grid-cols-2">
          {projects.map((study, i) => {
            const photo = caseStudyPhoto(study.slug);
            return (
              <StaggerItem key={study.slug}>
                <article className="group relative h-full overflow-hidden rounded-3xl border border-border bg-background p-2.5 shadow-soft transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-lift">
                  {photo ? (
                    <ImageReveal delay={i * 0.08} className="relative aspect-[16/9] overflow-hidden rounded-[1.25rem] bg-surface-2">
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes="(min-width: 768px) 40rem, 92vw"
                        className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(6,9,22,0.55))] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                      <span className="absolute left-4 top-4 rounded-full border border-white/40 bg-white/85 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-[#0a0e1a] backdrop-blur-md dark:border-white/10 dark:bg-[#0a0e1a]/80 dark:text-white">
                        {study.sector}
                      </span>
                    </ImageReveal>
                  ) : null}
                  <div className="px-4 pb-4 pt-5 sm:px-5">
                    <p className="text-sm font-medium text-muted-foreground">
                      {study.client} · {study.year}
                    </p>
                    <h3 className="mt-1.5 text-[1.3rem] font-semibold leading-snug tracking-[-0.025em] text-foreground">
                      <Link href={`/work/${study.slug}`} className="after:absolute after:inset-0">
                        {study.title}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-muted-foreground">
                      {study.summary}
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-4">
                      <ul className="flex flex-wrap gap-1.5">
                        {study.stack.slice(0, 3).map((tech) => (
                          <li key={tech} className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground/70">
                            {tech}
                          </li>
                        ))}
                      </ul>
                      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-[background-color,color,transform,border-color] duration-300 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-primary group-hover:text-primary-foreground">
                        <ArrowUpRight className="size-5" />
                      </span>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
