import * as React from "react";

import { type Faq as FaqItem } from "@/lib/content";
import { cn } from "@/lib/utils";
import { TextReveal } from "@/components/motion/text-reveal";
import { FadeUp } from "@/components/motion/primitives";
import { FaqColumns, FaqContactLink } from "@/components/sections/faq";

/**
 * Shared building blocks for the inner pages (process, pricing, estimate and
 * contact), so their cards, headings and FAQs share one visual language.
 */

/** White card with a hairline border and a layered soft shadow. */
export const CARD =
  "rounded-2xl border border-slate-200/80 bg-surface shadow-[0_1px_2px_rgb(15_23_42/0.04),0_6px_16px_-8px_rgb(15_23_42/0.08),0_24px_48px_-24px_rgb(15_23_42/0.16)] dark:border-border dark:shadow-[0_1px_2px_rgb(0_0_0/0.3),0_24px_48px_-24px_rgb(0_0_0/0.6)]";

/** Hover treatment for cards that are links. */
export const CARD_HOVER =
  "transition-[transform,border-color,box-shadow] duration-300 hover:border-setu/45 hover:shadow-[0_1px_2px_rgb(15_23_42/0.04),0_10px_24px_-10px_rgb(47_86_216/0.22),0_30px_60px_-30px_rgb(15_23_42/0.22)] motion-safe:hover:-translate-y-0.5";

/** Rounded blue tile that holds a lucide icon. */
export function IconTile({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-setu/15 to-setu/5 text-setu ring-1 ring-inset ring-setu/20",
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface SectionIntroProps {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  align?: "left" | "center";
  id?: string;
  className?: string;
  children?: React.ReactNode;
  /** Smaller lead, for dense pages such as pricing. */
  compact?: boolean;
}

/** Eyebrow, animated H2 and an optional lead paragraph. */
export function SectionIntro({
  eyebrow,
  title,
  description,
  align = "center",
  id,
  className,
  children,
  compact = false,
}: SectionIntroProps) {
  return (
    <div
      className={cn(
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl",
        className,
      )}
    >
      <span className="eyebrow">
        {eyebrow}
      </span>
      <TextReveal
        as="h2"
        id={id}
        className="mt-3 heading-section"
      >
        {title}
      </TextReveal>
      {description || children ? (
        <FadeUp delay={0.2} y={20}>
          {description ? (
            <p
              className={cn(
                "leading-relaxed text-muted-foreground",
                compact ? "mt-3 text-[0.95rem]" : "mt-4 text-[1.02rem]",
              )}
            >
              {description}
            </p>
          ) : null}
          {children}
        </FadeUp>
      ) : null}
    </div>
  );
}

/**
 * FAQ block for inner pages: a heading row above two columns of questions.
 * Sits inside a `Section`, so the page chooses the surface.
 */
export function FaqCards({
  items,
  description = "Answers to common questions. For anything else, our team responds within one business day.",
  compact = false,
}: {
  items: readonly FaqItem[];
  description?: string;
  compact?: boolean;
}) {
  return (
    <div className="container-page">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
        <SectionIntro
          compact={compact}
          align="left"
          eyebrow="FAQ"
          title="Frequently asked questions"
          description={description}
        />
        <FaqContactLink />
      </div>
      <FaqColumns items={items} className="mt-8" />
    </div>
  );
}
