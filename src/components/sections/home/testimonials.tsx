import { Quote } from "lucide-react";

import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import { testimonials, type Testimonial } from "@/lib/content";
import { Eyebrow, SectionTitle } from "./shared";

/**
 * Client reviews. Renders nothing until `testimonials` in `src/lib/content.ts`
 * holds real, approved quotes, so the home page never shows an invented one.
 * The `#testimonials` anchor appears with the first quote.
 */
export function Testimonials({ items = testimonials }: { items?: readonly Testimonial[] }) {
  if (items.length === 0) return null;

  return (
    <section id="testimonials" className="relative bg-background py-24 lg:py-32">
      <div className="container-figma">
        <FadeUp className="max-w-[40rem]">
          <Eyebrow>Client reviews</Eyebrow>
          <SectionTitle>What our clients say</SectionTitle>
        </FadeUp>

        <Stagger className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <StaggerItem key={`${item.author}-${item.company}`}>
              <figure className="flex h-full flex-col rounded-[1.5rem] border border-border bg-surface p-6 shadow-soft sm:p-8">
                <Quote className="size-6 text-[#4f6bff]" aria-hidden />
                <blockquote className="mt-4 flex-1 text-[1rem] leading-relaxed text-foreground/85">
                  <p>{item.quote}</p>
                </blockquote>
                {item.outcomes.length > 0 ? (
                  <ul className="mt-6 flex flex-wrap gap-2" aria-label="Results">
                    {item.outcomes.map((outcome) => (
                      <li
                        key={outcome}
                        className="rounded-full border border-border bg-surface-2/60 px-3 py-1 text-xs font-medium text-foreground/80"
                      >
                        {outcome}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                  <span
                    aria-hidden
                    className="inline-flex size-10 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
                  >
                    {item.initials}
                  </span>
                  <span className="text-sm">
                    <span className="block font-semibold text-foreground">{item.author}</span>
                    <span className="block text-muted-foreground">
                      {item.role}, {item.company}
                    </span>
                  </span>
                </figcaption>
              </figure>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
