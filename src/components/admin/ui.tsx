import Link from "next/link";

import { cn } from "@/lib/utils";

/** Shared building blocks for admin pages (server-safe). */

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back ? (
          <Link
            href={back.href}
            className="mb-3 inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ← {back.label}
          </Link>
        ) : null}
        <h1 className="font-display text-[1.7rem] font-semibold tracking-[-0.02em] text-foreground">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <div
      id={id}
      className={cn(
        "rounded-xl border border-border bg-surface shadow-[0_1px_0_rgb(var(--shadow-color)/0.03)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

const TONES: Record<string, string> = {
  published: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  open: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  hired: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  won: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  paid: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  processing: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  draft: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
  closed: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
  new: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  scheduled: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  reviewing: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  contacted: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  shortlisted: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300",
  qualified: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300",
  interview: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
  proposal: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
  offer: "bg-teal-500/12 text-teal-700 dark:text-teal-300",
  rejected: "bg-red-500/10 text-red-700 dark:text-red-400",
  lost: "bg-red-500/10 text-red-700 dark:text-red-400",
  spam: "bg-red-500/10 text-red-700 dark:text-red-400",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ring-current/15",
        TONES[status.toLowerCase()] ?? "bg-slate-500/12 text-slate-600 dark:text-slate-300",
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

const AVATAR_TONES = [
  "bg-[#2f56d8]/12 text-[#2448c0] dark:text-[#9db4ff]",
  "bg-[#0a8ea6]/14 text-[#0a7388] dark:text-[#5fd0ec]",
  "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  "bg-rose-500/12 text-rose-700 dark:text-rose-300",
];

/** Initials on a tint chosen from the name, so a person keeps one colour. */
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials =
    name
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset ring-current/15",
        AVATAR_TONES[hash % AVATAR_TONES.length],
        size === "sm" ? "size-7 text-[10px]" : size === "lg" ? "size-12 text-base" : "size-9 text-xs",
      )}
    >
      {initials}
    </span>
  );
}

/** "just now", "5m ago", "3h ago", "2d ago", then the date. */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDay(iso);
}

const STAT_TONES = {
  blue: { tile: "bg-[#2f56d8]/10", text: "text-[#2f56d8] dark:text-[#8fb0ff]" },
  teal: { tile: "bg-[#0a8ea6]/10", text: "text-[#0a8ea6] dark:text-[#5fd0ec]" },
  violet: { tile: "bg-[#7c3aed]/10", text: "text-[#7c3aed] dark:text-[#c4b5fd]" },
  amber: { tile: "bg-[#f59e0b]/12", text: "text-[#b45309] dark:text-[#fcd34d]" },
} as const;

/** ▲/▼ percentage against the previous period. */
export function Change({ value, label = "vs previous" }: { value: number | null; label?: string }) {
  if (value === null) return <span className="font-semibold text-emerald-600 dark:text-emerald-400">New</span>;
  const tone = value > 0 ? "text-emerald-600 dark:text-emerald-400" : value < 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground";
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold tabular-nums", tone)} title={label}>
      {value > 0 ? "▲" : value < 0 ? "▼" : "•"} {Math.abs(value)}%<span className="sr-only"> {label}</span>
    </span>
  );
}

/** Tiny inline trend line; colour comes from `currentColor`. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const width = 84;
  const height = 28;
  const max = Math.max(1, ...values);
  const step = width / Math.max(1, values.length - 1);
  const points = values.map((value, index) => `${(index * step).toFixed(1)},${(height - 2 - (value / max) * (height - 4)).toFixed(1)}`);
  return (
    <svg aria-hidden viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={cn("shrink-0 overflow-visible", className)}>
      <polygon points={`0,${height} ${points.join(" ")} ${width},${height}`} fill="currentColor" opacity="0.12" />
      <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Stat({
  label,
  value,
  hint,
  href,
  icon,
  tone = "blue",
  change,
  spark,
}: {
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
  icon?: React.ReactNode;
  tone?: keyof typeof STAT_TONES;
  /** Percentage change against the previous period; null means no earlier data. */
  change?: number | null;
  spark?: number[];
}) {
  const t = STAT_TONES[tone];
  const body = (
    <Card className={cn("group relative h-full overflow-hidden p-4 sm:p-5", href && "transition-colors hover:border-setu/50")}>
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase leading-snug tracking-[0.1em] text-muted-foreground">{label}</p>
        {icon ? (
          <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-9", t.tile, t.text)}>
            {icon}
          </span>
        ) : null}
      </div>
      <div className="relative mt-2 flex items-end justify-between gap-3 sm:mt-3">
        <p className="font-display text-[1.65rem] font-semibold sm:text-[2.1rem] leading-none tabular-nums tracking-tight text-foreground">{value}</p>
        {spark && spark.length > 1 ? <Sparkline values={spark} className={cn("hidden sm:block", t.text)} /> : null}
      </div>
      {hint || change !== undefined ? (
        <p className="relative mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {change !== undefined ? <Change value={change} /> : null}
          {hint ? <span>{hint}</span> : null}
        </p>
      ) : null}
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <span aria-hidden className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl border border-dashed border-border text-lg text-muted-foreground">
        –
      </span>
      <p className="font-medium text-foreground">{title}</p>
      {children ? <div className="mt-2 text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}

export const buttonClass = {
  primary:
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2f56d8] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2448c0] disabled:opacity-60",
  secondary:
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:border-foreground/30 disabled:opacity-60",
  danger:
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-500/30 px-4 text-sm font-semibold text-red-600 transition-colors hover:bg-red-500/8 dark:text-red-400",
} as const;

export const inputClass =
  "w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-setu focus:ring-2 focus:ring-setu/20";

export function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(
    new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso),
  );
}

/** Table header row styling shared by admin lists. */
export const theadClass =
  "border-b border-border bg-foreground/[0.025] text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";
