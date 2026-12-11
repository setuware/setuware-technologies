import { heroBackdropPoster, heroBackdropSources, pageVideo, type PageVideoKey } from "@/lib/media";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "@/components/interactive/hero-backdrop";
import { FadeUp } from "@/components/motion/primitives";
import { SectionHeading } from "@/components/ui/section";

export interface PageHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  /** Rendered under the heading — breadcrumbs, badges, buttons. */
  children?: React.ReactNode;
  /** Slot above the heading, used for breadcrumb trails. */
  above?: React.ReactNode;
  className?: string;
  /**
   * Full-bleed background video for the header. The header then renders in
   * the dark theme (light text over a scrim) so copy stays readable.
   */
  video?: PageVideoKey;
}

/**
 * Shared hero for every inner page.
 *
 * Carries the same animated backdrop as the home page, so the motion that
 * makes the landing page feel alive does not stop at the first click. One
 * component means the headline rhythm, spacing and backdrop treatment stay
 * identical across the site.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  align = "center",
  children,
  above,
  className,
  video,
}: PageHeroProps) {
  if (video) {
    const media = pageVideo(video);
    return (
      <section
        className={cn(
          // `dark` flips the semantic colour tokens for everything inside,
          // so headings, breadcrumbs and buttons read light on the footage.
          "dark relative isolate overflow-hidden bg-[#05070d] pb-16 pt-32 text-foreground md:pb-20 md:pt-40",
          className,
        )}
      >
        <HeroBackdrop sources={media.sources} poster={media.poster} tone="dark" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,13,0.55)_0%,rgba(5,7,13,0.62)_55%,rgba(5,7,13,0.85)_100%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_20%,rgba(47,86,216,0.18),transparent_70%)]"
        />

        <div className="container-page relative">
          <FadeUp immediate>{above}</FadeUp>
          <FadeUp immediate delay={0.1}>
            <SectionHeading
              as="h1"
              align={align}
              eyebrow={eyebrow}
              title={title}
              description={description}
            />
          </FadeUp>
          <FadeUp immediate delay={0.25}>{children}</FadeUp>
        </div>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "relative overflow-hidden border-b border-border pb-14 pt-28 md:pb-16 md:pt-36",
        className,
      )}
    >
      <HeroBackdrop sources={heroBackdropSources()} poster={heroBackdropPoster()} />
      <div className="pointer-events-none absolute inset-0 bg-mesh opacity-60" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 bg-dots [mask-image:radial-gradient(ellipse_60%_70%_at_50%_0%,#000_30%,transparent_80%)]"
        aria-hidden
      />

      <div className="container-page relative">
        <FadeUp immediate>{above}</FadeUp>
        <FadeUp immediate delay={0.1}>
          <SectionHeading
            as="h1"
            align={align}
            eyebrow={eyebrow}
            title={title}
            description={description}
          />
        </FadeUp>
        <FadeUp immediate delay={0.25}>{children}</FadeUp>
      </div>
    </section>
  );
}
