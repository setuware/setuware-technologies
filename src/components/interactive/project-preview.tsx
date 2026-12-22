"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  IndianRupee,
  Lock,
  MessageCircle,
  Monitor,
  Smartphone,
  Sparkles,
  UserRound,
} from "lucide-react";

import { encodeEstimateInput, estimateProject } from "@/lib/pricing";
import {
  BUSINESS_KEYS,
  BUSINESSES,
  PREVIEW_FEATURES,
  previewEstimateInput,
  sampleDomain,
  type BusinessKey,
  type PreviewFeature,
} from "@/lib/project-preview";
import { cn, formatINR } from "@/lib/utils";

/** Every colour carries white text at 4.5:1 or better. */
const COLOURS = [
  { name: "Blue", value: "#2f56d8" },
  { name: "Teal", value: "#0f766e" },
  { name: "Rose", value: "#be123c" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Amber", value: "#b45309" },
] as const;

/** What the demo shows, in order, until the visitor touches a control. */
const DEMO: readonly { business: BusinessKey; colour: string; features: PreviewFeature[] }[] = [
  { business: "shop", colour: "#2f56d8", features: ["payments"] },
  { business: "clinic", colour: "#0f766e", features: ["integrations"] },
  { business: "restaurant", colour: "#be123c", features: ["i18n"] },
  { business: "coaching", colour: "#7c3aed", features: ["auth", "ai"] },
];

const chip =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white";
const chipOff = "border-white/18 bg-white/[0.05] text-white/85 hover:border-white/45";
const chipOn = "border-white bg-white text-[#0b0f2a]";

/**
 * A visitor names their business, picks what it needs, and watches a sample
 * site take shape beside a live price from the estimator's own engine.
 * The choices carry over to /estimate through its shareable URL.
 */
export function ProjectPreview() {
  const [name, setName] = useState("");
  const [business, setBusiness] = useState<BusinessKey>(DEMO[0].business);
  const [colour, setColour] = useState<string>(DEMO[0].colour);
  const [features, setFeatures] = useState<PreviewFeature[]>(DEMO[0].features);
  const [phone, setPhone] = useState(false);
  const [touched, setTouched] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Plays the demo once, only while on screen, and never after an interaction.
  useEffect(() => {
    const node = root.current;
    if (touched || !node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let step = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (!entry?.isIntersecting) return;
        timer = setInterval(() => {
          step += 1;
          const next = DEMO[step % DEMO.length];
          setBusiness(next.business);
          setColour(next.colour);
          setFeatures(next.features);
          if (step >= DEMO.length) {
            clearInterval(timer);
            observer.disconnect();
          }
        }, 3200);
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [touched]);

  const input = previewEstimateInput(business, features);
  const estimate = estimateProject(input);
  const toggle = (key: PreviewFeature) =>
    setFeatures((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );

  return (
    <div
      ref={root}
      onPointerDown={() => setTouched(true)}
      onFocus={() => setTouched(true)}
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-x-14 lg:gap-y-5"
    >
      {/* On phones the preview comes first, so its changes are in view. */}
      <div className="order-2 flex min-w-0 flex-col gap-7 lg:order-none lg:row-span-2">
        <div>
          <label htmlFor="preview-name" className="text-sm font-semibold text-white">
            What is your business called?
          </label>
          <input
            id="preview-name"
            type="text"
            value={name}
            maxLength={28}
            autoComplete="organization"
            placeholder="Type a name and watch"
            onChange={(event) => setName(event.target.value)}
            className="mt-2.5 h-14 w-full rounded-2xl border border-white/20 bg-white/[0.07] px-5 text-lg font-semibold text-white placeholder:font-normal placeholder:text-white/60 focus-visible:border-[#7b9bff] focus-visible:outline-2 focus-visible:outline-[#7b9bff]"
          />
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-white">What do you do?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {BUSINESS_KEYS.map((key) => (
              <label key={key} className={cn(chip, business === key ? chipOn : chipOff)}>
                <input
                  type="radio"
                  name="preview-business"
                  className="sr-only"
                  checked={business === key}
                  onChange={() => setBusiness(key)}
                />
                {BUSINESSES[key].label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-white">What should it do?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {PREVIEW_FEATURES.map(({ key, label }) => {
              const on = features.includes(key);
              return (
                <label key={key} className={cn(chip, on ? chipOn : chipOff)}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(key)} />
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-4 items-center justify-center rounded-full border",
                      on ? "border-transparent bg-setu text-white" : "border-white/45",
                    )}
                  >
                    {on ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-white">Your colour</legend>
          <div className="mt-2.5 flex gap-2">
            {COLOURS.map(({ name: label, value }) => (
              <label
                key={value}
                className={cn(
                  "flex size-11 cursor-pointer items-center justify-center rounded-full border-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white",
                  colour === value ? "border-white" : "border-transparent hover:border-white/40",
                )}
              >
                <input
                  type="radio"
                  name="preview-colour"
                  className="sr-only"
                  aria-label={label}
                  checked={colour === value}
                  onChange={() => setColour(value)}
                />
                <span aria-hidden className="size-8 rounded-full" style={{ backgroundColor: value }} />
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="order-1 min-w-0 lg:order-none">
        <div className="mb-4 hidden justify-end gap-1 md:flex" role="group" aria-label="Preview size">
          {[
            { label: "Computer", Icon: Monitor, value: false },
            { label: "Phone", Icon: Smartphone, value: true },
          ].map(({ label, Icon, value }) => (
            <button
              key={label}
              type="button"
              aria-pressed={phone === value}
              onClick={() => setPhone(value)}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                phone === value ? "bg-white/15 text-white" : "text-white/70 hover:text-white",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>

        <div className="md:flex md:h-[33rem] md:items-start md:justify-center">
          <SampleSite
            name={name.trim() || BUSINESSES[business].sampleName}
            business={business}
            colour={colour}
            features={features}
            phone={phone}
          />
        </div>
      </div>

      <div className="order-3 min-w-0 lg:order-none">
        <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <dl className="flex gap-6 sm:gap-8" aria-live={touched ? "polite" : "off"}>
              <div>
                <dt className="text-xs text-white/70">Estimated price</dt>
                <dd key={estimate.total} className="preview-pop mt-1 whitespace-nowrap text-lg font-bold tabular-nums text-white sm:text-2xl">
                  {formatINR(estimate.low)}–{formatINR(estimate.high)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/70">Ready in</dt>
                <dd key={estimate.weeks} className="preview-pop mt-1 whitespace-nowrap text-lg font-bold text-white sm:text-2xl">
                  ~{estimate.weeks} {estimate.weeks === 1 ? "week" : "weeks"}
                </dd>
              </div>
            </dl>
            <Link
              href={`/estimate?${encodeEstimateInput(input)}`}
              prefetch={false}
              className="group btn-sheen relative inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-setu px-6 text-sm font-semibold text-white transition-colors hover:bg-setu-dark"
            >
              Get this quote
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-white/70">
            Sample design, before GST. You get a fixed price in writing before any work begins.
          </p>
        </div>
      </div>
    </div>
  );
}

/** The sample site itself. A picture to assistive tech, not a second page. */
function SampleSite({
  name,
  business,
  colour,
  features,
  phone,
}: {
  name: string;
  business: BusinessKey;
  colour: string;
  features: PreviewFeature[];
  phone: boolean;
}) {
  const site = BUSINESSES[business];
  const has = (key: PreviewFeature) => features.includes(key);
  const hindi = has("i18n");
  const extras = PREVIEW_FEATURES.filter(({ key }) => has(key)).map(({ label }) => label);

  return (
    <div
      role="img"
      aria-label={`Sample website for ${name}${extras.length ? `, with ${extras.join(", ")}` : ""}`}
      style={{ "--site": colour } as CSSProperties}
      className={cn(
        "@container relative w-full overflow-hidden border border-white/20 bg-white text-[#0f1330] shadow-[0_50px_90px_-40px_rgba(0,0,0,0.9)] transition-[max-width,border-radius] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
        phone ? "max-w-[17.5rem] rounded-[2rem]" : "max-w-full rounded-2xl",
      )}
    >
      <div className="flex items-center gap-3 bg-[#e9edf8] px-4 py-2.5">
        <span className="hidden gap-1.5 @md:flex">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs text-[#4a5170]">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">{sampleDomain(name)}</span>
        </span>
      </div>

      <div className="flex items-center gap-4 px-4 py-3 @md:px-6">
        <span className="flex min-w-0 items-center gap-2 font-bold tracking-tight">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--site)] text-sm text-white transition-colors duration-500">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate">{name}</span>
        </span>
        <span className="ml-auto hidden gap-4 text-xs font-medium text-[#4a5170] @xl:flex">
          {site.menu.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-2 text-xs font-semibold @xl:ml-0">
          {hindi ? <span className="preview-pop rounded-full border border-[#d5dbef] px-2 py-1">EN | हि</span> : null}
          {has("auth") ? (
            <span className="preview-pop inline-flex items-center gap-1 rounded-full border border-[#d5dbef] px-2 py-1">
              <UserRound className="size-3" />
              Sign in
            </span>
          ) : null}
        </span>
      </div>

      <div className="relative h-52 overflow-hidden @md:h-60">
        <Image
          key={site.image}
          src={site.image}
          alt=""
          fill
          sizes="(min-width: 1024px) 44rem, 92vw"
          className="preview-photo object-cover"
        />
        <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,11,30,0.86),rgba(8,11,30,0.55)_55%,rgba(8,11,30,0.15))]" />
        <div
          key={`${business}-${hindi}`}
          className="preview-pop absolute inset-0 flex max-w-[24rem] flex-col items-start justify-center gap-4 px-4 @md:px-6"
        >
          <span lang={hindi ? "hi" : undefined} className="text-xl font-bold leading-snug text-white @md:text-[1.75rem]">
            {hindi ? site.headlineHindi : site.headline}
          </span>
          <span
            lang={hindi ? "hi" : undefined}
            className="rounded-full bg-[var(--site)] px-4 py-2 text-xs font-semibold text-white transition-colors duration-500 @md:text-sm"
          >
            {hindi ? site.actionHindi : site.action}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 p-3 @md:gap-3 @md:p-5">
        {site.cards.map((card) => (
          <span
            key={card}
            className="preview-pop flex flex-col gap-2 rounded-xl border border-[#e3e8f5] p-2 text-[0.7rem] font-semibold leading-tight @md:p-3 @md:text-sm"
          >
            <span className="h-1.5 w-8 rounded-full bg-[var(--site)] transition-colors duration-500" />
            {card}
          </span>
        ))}
      </div>

      <div className="flex min-h-11 flex-wrap items-end gap-2 px-3 pb-3 @md:px-5 @md:pb-4">
        {has("payments") ? (
          <Note Icon={IndianRupee} className="bg-[#0f1330] text-white">
            Paid by UPI
          </Note>
        ) : null}
        {has("integrations") ? (
          <Note Icon={MessageCircle} className="bg-[#d9fdd3] text-[#0b3d1d]">
            {site.message}
          </Note>
        ) : null}
        {has("ai") ? (
          <Note Icon={Sparkles} className="ml-auto bg-[var(--site)] text-white">
            {site.question}
          </Note>
        ) : null}
      </div>
    </div>
  );
}

function Note({
  Icon,
  className,
  children,
}: {
  Icon: typeof Sparkles;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "preview-pop inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shadow-[0_12px_24px_-12px_rgba(15,19,48,0.6)]",
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" />
      {children}
    </span>
  );
}
