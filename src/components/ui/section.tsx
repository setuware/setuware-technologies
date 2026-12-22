import * as React from "react";

import { FadeUp } from "@/components/motion/primitives";
import { SectionBackdrop } from "@/components/ui/section-backdrop";
import { cn } from "@/lib/utils";

export type SectionSurface = "default" | "subtle" | "tint" | "dots" | "grid" | "ink";

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * Background treatment. Alternate these down a page so long pages keep a
   * rhythm:
   *  - `default`: page background with drifting glows
   *  - `subtle`: light tint with drifting glows
   *  - `tint`: white, drifting glows and lit circuit traces
   *  - `dots`: white, drifting glows and twinkling dots
   *  - `grid`: page background, drifting glows and a panning grid
   *  - `ink`: navy band with circuit traces; text tokens switch to the dark theme
   */
  surface?: SectionSurface;
}

const BACKDROPS: Partial<Record<SectionSurface, React.ComponentProps<typeof SectionBackdrop>>> = {
  default: { pattern: "none", flip: true },
  subtle: { pattern: "none" },
  tint: { pattern: "circuit" },
  dots: { pattern: "dots", flip: true },
  grid: { pattern: "grid" },
  ink: { pattern: "circuit", tone: "ink", flip: true },
};

export function Section({
  className,
  surface = "default",
  children,
  ...props
}: SectionProps) {
  const backdrop = BACKDROPS[surface];
  return (
    <section
      className={cn(
        "relative py-16 md:py-24",
        backdrop && "isolate overflow-clip",
        surface === "subtle" && "bg-background-subtle",
        (surface === "tint" || surface === "dots") && "bg-surface",
        surface === "grid" && "bg-background",
        surface === "ink" && "dark bg-[linear-gradient(120deg,#0b0f2a,#142257)] text-foreground",
        className,
      )}
      {...props}
    >
      {backdrop ? <SectionBackdrop {...backdrop} /> : null}
      {children}
    </section>
  );
}

export interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  as: Tag = "h2",
  className,
}: SectionHeadingProps) {
  // The page h1 is animated by PageHero; section headings fade up on scroll.
  const Root = Tag === "h1" ? "div" : FadeUp;
  return (
    <Root
      className={cn(
        "flex flex-col gap-4",
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl",
        className,
      )}
    >
      {eyebrow ? (
        <span
          className={
            Tag === "h1"
              ? "text-xs font-semibold uppercase tracking-[0.18em] text-primary"
              : cn("eyebrow", align === "center" ? "self-center" : "self-start")
          }
        >
          {eyebrow}
        </span>
      ) : null}
      <Tag
        className={cn(
          Tag === "h1"
            ? "text-4xl font-semibold leading-[1.08] text-foreground sm:text-5xl lg:text-6xl"
            : "heading-section",
        )}
      >
        {title}
      </Tag>
      {description ? (
        <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
          {description}
        </p>
      ) : null}
    </Root>
  );
}
