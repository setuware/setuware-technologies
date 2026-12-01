import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Quote } from "lucide-react";

import { breadcrumbJsonLd, FOUNDER_PATH, founderProfileJsonLd, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { founder } from "@/lib/team";
import { cn } from "@/lib/utils";
import { JsonLd } from "@/components/seo/json-ld";
import { LIGHT_CARD_SHADOW } from "@/components/sections/services-dark";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { GitHubIcon, LinkedInIcon, XIcon, type SocialIcon } from "@/components/ui/social-icons";
import { FadeUp, Stagger, StaggerItem } from "@/components/motion/primitives";

const DESCRIPTION = `${founder.name} is the founder of ${site.name}, a ${founder.location} studio building websites, mobile apps and custom software. Find him on LinkedIn, GitHub and X.`;

export const metadata = pageMetadata({
  title: `${founder.name} — Founder of ${site.name}`,
  exactTitle: true,
  description: DESCRIPTION,
  path: FOUNDER_PATH,
  ...(founder.photo
    ? { image: { url: founder.photo, width: 640, height: 640, alt: `${founder.name}, founder of ${site.name}` } }
    : {}),
});

/** Username shown on a profile card, taken from the URL's last segment. */
const handle = (url: string) => url.replace(/\/+$/, "").split("/").pop() ?? url;

const PROFILES: { label: string; href?: string; Icon: SocialIcon; note: string }[] = [
  { label: "LinkedIn", href: founder.linkedin, Icon: LinkedInIcon, note: "Career, updates and company news" },
  { label: "GitHub", href: founder.github, Icon: GitHubIcon, note: "Open-source projects and code" },
  { label: "X", href: founder.x, Icon: XIcon, note: "Thoughts on engineering and tech" },
];

const EYEBROW = "text-xs font-semibold uppercase tracking-[0.18em] text-setu";
const H2 = "mt-4 font-display text-3xl font-semibold leading-tight text-foreground sm:text-[2.4rem]";

export default function FounderProfile() {
  const profiles = PROFILES.filter((p): p is typeof p & { href: string } => Boolean(p.href));

  return (
    <>
      <JsonLd data={founderProfileJsonLd()} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "About", path: "/about" },
          { name: founder.name, path: FOUNDER_PATH },
        ])}
      />

      <section className="relative overflow-hidden border-b border-[#e3e8f3] bg-[linear-gradient(180deg,#eef3ff_0%,#f8faff_100%)] pb-16 pt-32 md:pb-20 md:pt-40 dark:border-white/10 dark:bg-[linear-gradient(180deg,#0b1230_0%,#070b1c_100%)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-setu/20 blur-[110px]"
        />
        <div className="container-page relative grid items-center gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <FadeUp immediate>
            <nav aria-label="Breadcrumb" className="mb-6 text-xs text-slate-500 dark:text-slate-400">
              <Link href="/" className="transition-colors hover:text-setu">
                Home
              </Link>
              <span className="mx-1.5" aria-hidden>
                /
              </span>
              <Link href="/about" className="transition-colors hover:text-setu">
                About
              </Link>
              <span className="mx-1.5" aria-hidden>
                /
              </span>
              <span className="text-foreground">{founder.name}</span>
            </nav>

            <p className={EYEBROW}>Founder profile</p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-foreground sm:text-5xl lg:text-6xl">
              {founder.name}
            </h1>
            <p className="mt-3 text-lg font-semibold text-setu">{founder.role}</p>
            <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-muted-foreground">
              {founder.bio}
            </p>
            <p className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/75">
              <MapPin className="size-4 text-setu" aria-hidden />
              {founder.location}, India
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink
                href={`mailto:${founder.email}`}
                size="lg"
                className="rounded-full bg-setu text-white shadow-[0_10px_24px_-10px_rgba(47,86,216,0.8)] hover:bg-setu-dark"
              >
                <Mail className="size-4" aria-hidden />
                Email {founder.name.split(" ")[0]}
              </ButtonLink>
              <ButtonLink href="/book" size="lg" variant="outline" className="rounded-full">
                Book a free consultation
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            </div>
          </FadeUp>

          {founder.photo ? (
            <FadeUp immediate delay={0.15} className="relative mx-auto w-full max-w-sm lg:max-w-md">
              <div
                aria-hidden
                className="absolute -inset-4 rounded-[2.25rem] bg-[conic-gradient(from_200deg,rgba(47,86,216,0.45),rgba(10,52,166,0.12),rgba(47,86,216,0.45))] opacity-70 blur-2xl"
              />
              <div className="relative aspect-square overflow-hidden rounded-[2rem] ring-[6px] ring-white shadow-[0_30px_60px_-24px_rgba(10,52,166,0.6)] dark:ring-white/10">
                <Image
                  src={founder.photo}
                  alt={`${founder.name}, founder of ${site.name}`}
                  fill
                  priority
                  sizes="(min-width: 1024px) 28rem, 90vw"
                  className="object-cover"
                />
              </div>
            </FadeUp>
          ) : null}
        </div>
      </section>

      {profiles.length > 0 ? (
        <Section>
          <div className="container-page">
            <div className="max-w-2xl">
              <span className={EYEBROW}>Elsewhere</span>
              <h2 className={H2}>Find {founder.name} online</h2>
            </div>
            <Stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {profiles.map(({ label, href, Icon, note }) => (
                <StaggerItem key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="me noopener noreferrer"
                    className={cn(
                      "group flex h-full flex-col rounded-[1.5rem] border border-border bg-surface p-6 transition-[border-color,transform] duration-200 hover:border-setu/40 motion-safe:hover:-translate-y-1",
                      LIGHT_CARD_SHADOW,
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#2f56d8_0%,#0a6fb8_55%,#0a34a6_100%)] text-white">
                        <Icon className="size-5" />
                      </span>
                      <ArrowUpRight
                        className="size-5 text-foreground/40 transition-colors group-hover:text-setu"
                        aria-hidden
                      />
                    </div>
                    <p className="mt-6 font-display text-xl font-semibold text-foreground">{label}</p>
                    <p className="mt-1 text-[0.95rem] font-medium text-setu">@{handle(href)}</p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{note}</p>
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </Section>
      ) : null}

      <Section className="border-t border-border">
        <div className="container-page">
          <FadeUp
            y={24}
            className={cn(
              "relative overflow-hidden rounded-[1.75rem] border border-setu/20 bg-[linear-gradient(120deg,#effafd,#ffffff_55%,#eef6fc)] px-6 py-12 sm:px-12 md:py-16 dark:bg-[linear-gradient(120deg,#0d1640,var(--surface))]",
              LIGHT_CARD_SHADOW,
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-setu/20 blur-[90px]"
            />
            <div className="relative max-w-3xl">
              <Quote className="size-7 fill-setu/20 text-setu" aria-hidden />
              <blockquote className="mt-4">
                <p className="font-display text-2xl font-semibold leading-snug tracking-[-0.01em] text-foreground sm:text-[2rem]">
                  {founder.quote}
                </p>
              </blockquote>
              <p className="mt-5 text-sm font-semibold text-foreground/70">
                {founder.name}, {founder.role}
              </p>
              <Link
                href="/about"
                className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-setu hover:underline"
              >
                About {site.name}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </FadeUp>
        </div>
      </Section>
    </>
  );
}
