import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ExternalLink } from "lucide-react";

import { caseStudyPhoto } from "@/lib/case-study-photos";
import { featuredCaseStudies, type CaseStudy } from "@/lib/content";
import { FadeUp, ImageReveal } from "@/components/motion/primitives";
import { Eyebrow, SectionTitle } from "@/components/sections/home/shared";
import { cn } from "@/lib/utils";

/**
 * Home-page portfolio: one wide showcase row per featured client project,
 * with the live site's desktop screenshot in a browser frame, its phone
 * screenshot overlapping it, the headline results and a link to the live
 * site. Rows alternate sides on large screens.
 */
export function SelectedProjects() {
  const projects = featuredCaseStudies.slice(0, 4);
  return (
    <section
      id="work"
      aria-labelledby="projects-heading"
      className="relative overflow-hidden border-y border-border bg-surface py-24 lg:py-32"
    >
      <div aria-hidden className="pointer-events-none absolute -right-40 top-20 size-[36rem] rounded-full bg-[radial-gradient(circle,rgba(91,120,255,0.14),transparent_65%)]" />
      <div className="container-figma relative">
        <FadeUp className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <Eyebrow>Our work</Eyebrow>
            <SectionTitle>
              <span id="projects-heading">Recent client projects</span>
            </SectionTitle>
            <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-muted-foreground">
              Live products we designed and built, in use by real customers today.
            </p>
          </div>
          <Link
            href="/work"
            className="group inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-6 text-sm font-semibold text-foreground shadow-soft transition-[border-color,transform] hover:-translate-y-0.5 hover:border-foreground/25 md:self-auto"
          >
            View all projects
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeUp>

        <div className="mt-16 flex flex-col gap-20 lg:gap-28">
          {projects.map((study, i) => (
            <ProjectRow key={study.slug} study={study} flip={i % 2 === 1} />
          ))}
        </div>
      </div>
    </section>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function ProjectRow({ study, flip }: { study: CaseStudy; flip: boolean }) {
  const photo = caseStudyPhoto(study.slug);
  const [from, to] = study.accent;
  return (
    <article className="group relative grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      {/* Visual: desktop screenshot in a browser frame, phone screenshot on top. */}
      <div className={cn("relative", flip && "lg:order-2")}>
        <div
          aria-hidden
          className="absolute -inset-6 -z-10 rounded-[2.5rem] opacity-25 blur-2xl transition-opacity duration-700 group-hover:opacity-40"
          style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
        />
        {photo ? (
          <ImageReveal className="relative overflow-hidden rounded-2xl border border-border bg-[#0a0e1a] shadow-lift">
            <div className="flex h-9 items-center gap-2 border-b border-white/10 bg-[#11162a] px-4">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" />
              <span className="size-2.5 rounded-full bg-[#febc2e]" />
              <span className="size-2.5 rounded-full bg-[#28c840]" />
              {study.website ? (
                <span className="ml-3 truncate rounded-md bg-white/[0.06] px-3 py-0.5 text-[0.7rem] text-white/55">
                  {hostOf(study.website)}
                </span>
              ) : null}
            </div>
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 44rem, 92vw"
                className="object-cover object-top transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]"
              />
            </div>
          </ImageReveal>
        ) : null}
        {photo?.mobile ? (
          <div
            className={cn(
              "absolute -bottom-8 hidden w-[24%] min-w-[7.5rem] overflow-hidden rounded-[1.6rem] border-[5px] border-[#0a0e1a] bg-[#0a0e1a] shadow-[0_30px_60px_-20px_rgba(6,9,22,0.6)] transition-transform duration-700 group-hover:-translate-y-2 sm:block",
              flip ? "-left-4 lg:-left-8" : "-right-4 lg:-right-8",
            )}
          >
            <div className="relative aspect-[390/844]">
              <Image
                src={photo.mobile.src}
                alt=""
                fill
                sizes="12rem"
                className="object-cover object-top"
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Copy */}
      <FadeUp className={cn("relative", flip && "lg:order-1")}>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span
            className="rounded-full px-3 py-1 text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-white"
            style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
          >
            {study.sector}
          </span>
          <span className="font-medium text-muted-foreground">
            {study.client} · {study.year}
          </span>
        </div>
        <h3 className="mt-4 text-[1.7rem] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-[2rem]">
          <Link href={`/work/${study.slug}`} className="transition-colors hover:text-primary">
            {study.title}
          </Link>
        </h3>
        <p className="mt-4 text-[1.02rem] leading-relaxed text-muted-foreground">{study.summary}</p>

        <dl className="mt-7 grid grid-cols-2 gap-3">
          {study.results.slice(0, 4).map((metric) => (
            <div key={metric.label} className="flex flex-col-reverse rounded-2xl border border-border bg-background px-4 py-3">
              <dt className="mt-0.5 text-xs text-muted-foreground">{metric.label}</dt>
              <dd className="font-display text-[1.45rem] font-semibold tracking-[-0.02em] text-foreground">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        <ul className="mt-6 flex flex-wrap gap-1.5">
          {study.stack.map((tech) => (
            <li key={tech} className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground/70">
              {tech}
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href={`/work/${study.slug}`}
            className="group/cta inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Read the case study
            <ArrowUpRight className="size-4 transition-transform group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5" aria-hidden />
          </Link>
          {study.website ? (
            <a
              href={study.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Visit {hostOf(study.website)}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : null}
        </div>
      </FadeUp>
    </article>
  );
}
