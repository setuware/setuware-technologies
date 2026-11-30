import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardList, Clock3, Laptop, Palmtree, Plus, Receipt, Sheet, Wallet } from "lucide-react";

import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/layout/logo";

import { Clock } from "./live-clock";
import { Card } from "./ui";

/** Building blocks for the personal half of the Core dashboard. */

export function Ring({ value, size = 56, stroke = 6, className, children }: { value: number; size?: number; stroke?: number; className?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

const STATUS = {
  out: { label: "Not checked in", dot: "bg-slate-400", cta: "Check in" },
  in: { label: "Working", dot: "bg-emerald-400 motion-safe:animate-pulse", cta: "Open attendance" },
  break: { label: "On a break", dot: "bg-amber-400", cta: "Open attendance" },
  done: { label: "Day finished", dot: "bg-[#5fd0ec]", cta: "Open attendance" },
} as const;

export function HomeHero({
  greeting,
  firstName,
  summary,
  state,
  dayLine,
  actions,
}: {
  greeting: string;
  firstName: string;
  summary: string;
  state: keyof typeof STATUS;
  dayLine: string;
  actions?: React.ReactNode;
}) {
  const status = STATUS[state];
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date());
  const quick = [
    { href: "/admin/attendance#request-leave", label: "Request leave", Icon: Palmtree },
    { href: "/admin/timesheets", label: "Log time", Icon: Sheet },
    { href: "/admin/tasks/new", label: "New task", Icon: Plus },
    { href: "/admin/expenses", label: "Expense claim", Icon: Receipt },
    { href: "/admin/payslips", label: "Payslips", Icon: Wallet },
  ];
  return (
    <section className="dark relative mb-6 overflow-hidden rounded-[1.75rem] bg-[#0b1020] text-white shadow-[0_30px_70px_-34px_rgba(11,16,32,0.9)]">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_80%_100%_at_30%_0%,#000_20%,transparent_75%)]" />
        <span className="absolute -right-20 -top-28 size-96 rounded-full bg-[#2f56d8]/40 blur-3xl" />
        <span className="absolute -bottom-32 left-1/4 size-80 rounded-full bg-[#0a8ea6]/25 blur-3xl" />
        <span className="absolute right-1/3 top-1/2 size-56 rounded-full bg-[#7c5cff]/15 blur-3xl" />
        <span className="absolute -right-8 -bottom-16 opacity-[0.07]">
          <LogoMark className="size-72" />
        </span>
      </div>
      <div className="relative grid gap-6 p-6 sm:p-8 xl:grid-cols-[1fr_19rem] xl:items-center">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5fd0ec]">{today}</p>
          <h1 className="mt-2 font-display text-[1.9rem] font-semibold leading-tight tracking-[-0.02em] sm:text-[2.4rem]">
            {greeting}, <span className="bg-[linear-gradient(100deg,#ffffff,#9cc0ff_60%,#5fd0ec)] bg-clip-text text-transparent">{firstName}</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/65">{summary}</p>
          <nav aria-label="Quick actions" className="mt-6 flex flex-wrap gap-2">
            {quick.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3.5 text-[0.8rem] font-semibold text-white/85 backdrop-blur transition-colors hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
              >
                <Icon className="size-3.5 text-[#8fb0ff]" aria-hidden /> {label}
              </Link>
            ))}
            {actions}
          </nav>
        </div>
        <Link
          href="/admin/attendance"
          className="group rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md transition-colors hover:border-white/20 hover:bg-white/[0.09]"
        >
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
            <span className={cn("size-2 rounded-full", status.dot)} aria-hidden /> {status.label}
          </p>
          <p className="mt-2 font-display text-4xl font-semibold tabular-nums tracking-tight">
            <Clock />
          </p>
          <p className="mt-1 truncate text-xs text-white/55">{dayLine}</p>
          <span
            className={cn(
              "mt-4 flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-[filter]",
              state === "out" ? "bg-[linear-gradient(100deg,#2f56d8,#0a8ea6)] text-white group-hover:brightness-110" : "bg-white/10 text-white group-hover:bg-white/15",
            )}
          >
            <Clock3 className="size-4" aria-hidden /> {status.cta}
          </span>
        </Link>
      </div>
    </section>
  );
}

const KPI_TONES = {
  blue: "text-[#2f56d8] dark:text-[#8fb0ff]",
  teal: "text-[#0a8ea6] dark:text-[#5fd0ec]",
  violet: "text-[#7c3aed] dark:text-[#c4b5fd]",
  amber: "text-[#f59e0b] dark:text-[#fcd34d]",
} as const;

export function KpiTile({
  href,
  label,
  value,
  hint,
  tone,
  ring,
  icon,
}: {
  href: string;
  label: string;
  value: React.ReactNode;
  hint: React.ReactNode;
  tone: keyof typeof KPI_TONES;
  ring?: number;
  icon: React.ReactNode;
}) {
  return (
    <Link href={href} className="group">
      <Card className="relative flex h-full flex-col items-start gap-3 overflow-hidden p-4 sm:flex-row sm:items-center sm:gap-4 transition-[transform,box-shadow,border-color] duration-300 group-hover:-translate-y-0.5 group-hover:border-foreground/15 group-hover:shadow-[0_18px_40px_-20px_rgb(15_23_42/0.35)] sm:p-5">
        <span aria-hidden className={cn("pointer-events-none absolute -right-10 -top-10 size-28 rounded-full bg-current opacity-[0.07] blur-2xl", KPI_TONES[tone])} />
        {ring !== undefined ? (
          <Ring value={ring} className={KPI_TONES[tone]}>
            <span className="text-[11px] font-bold tabular-nums text-foreground">{Math.round(ring)}%</span>
          </Ring>
        ) : (
          <span className={cn("inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-current/10", KPI_TONES[tone])}>
            <span className="text-current">{icon}</span>
          </span>
        )}
        <span className="w-full min-w-0">
          <span className="block text-xs font-medium text-muted-foreground">{label}</span>
          <span className="mt-0.5 block truncate font-display text-xl font-semibold tabular-nums tracking-tight text-foreground sm:text-2xl">{value}</span>
          <span className="block truncate text-xs text-muted-foreground">{hint}</span>
        </span>
      </Card>
    </Link>
  );
}

export function SideCard({ title, href, link, icon, children }: { title: string; href: string; link: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#2f56d8]/10 text-[#2f56d8] dark:text-[#8fb0ff]">{icon}</span>
          {title}
        </h2>
        <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">
          {link} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      {children}
    </Card>
  );
}

const LEAVE_TONES = ["text-[#2f56d8] dark:text-[#8fb0ff]", "text-[#0a8ea6] dark:text-[#5fd0ec]", "text-[#7c3aed] dark:text-[#c4b5fd]", "text-[#f59e0b] dark:text-[#fcd34d]"];

export function LeaveRings({ items }: { items: { type: string; quota: number; left: number }[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">No leave allowance is set for this year.</p>;
  return (
    <ul className="grid grid-cols-3 gap-2">
      {items.map((item, index) => (
        <li key={item.type} className="flex flex-col items-center gap-1.5 rounded-xl bg-foreground/[0.03] px-1 py-3 text-center">
          <Ring value={item.quota ? (item.left / item.quota) * 100 : 0} size={52} stroke={5} className={LEAVE_TONES[index % LEAVE_TONES.length]}>
            <span className="text-sm font-bold tabular-nums text-foreground">{item.left}</span>
          </Ring>
          <span className="text-xs font-medium text-foreground">{item.type}</span>
          <span className="text-[11px] text-muted-foreground">of {item.quota} days</span>
        </li>
      ))}
    </ul>
  );
}

export function HolidayTiles({ items }: { items: { day: string; name: string }[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">No upcoming holidays scheduled.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((holiday) => {
        const date = new Date(`${holiday.day}T12:00:00Z`);
        return (
          <li key={holiday.day} className="flex items-center gap-3">
            <span className="flex w-11 shrink-0 flex-col overflow-hidden rounded-xl border border-border text-center">
              <span className="bg-[linear-gradient(100deg,#2f56d8,#0a8ea6)] py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                {date.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}
              </span>
              <span className="py-1 font-display text-base font-semibold tabular-nums text-foreground">{date.getUTCDate()}</span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">{holiday.name}</span>
              <span className="block text-xs text-muted-foreground">{date.toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" })}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export const homeIcons = { CalendarDays, CheckCircle2, ClipboardList, Laptop, Palmtree, Wallet };

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Hours per day this week as gradient bars, with the daily target as a dashed line. */
export function WeekBars({ minutes, targetMinutes, todayIndex }: { minutes: number[]; targetMinutes: number; todayIndex: number }) {
  const max = Math.max(targetMinutes * 1.25, ...minutes, 60);
  const targetPct = (targetMinutes / max) * 100;
  return (
    <div className="pt-4">
      <div className="relative h-36">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[#2f56d8]/45" style={{ bottom: `${targetPct}%` }}>
          <span className="absolute -top-2.5 right-0 rounded-full bg-surface px-1.5 text-[10px] font-semibold text-[#2f56d8] dark:text-[#8fb0ff]">{Math.round(targetMinutes / 60)}h target</span>
        </div>
        <ul className="flex h-full items-end gap-2 sm:gap-4">
          {minutes.map((value, index) => {
            const isToday = index === todayIndex;
            return (
              <li key={DAY_NAMES[index]} className="relative flex h-full flex-1 items-end justify-center" title={`${DAY_NAMES[index]}: ${Math.floor(value / 60)}h ${value % 60}m`}>
                <span className="absolute inset-x-0 bottom-0 mx-auto h-full max-w-11 rounded-xl bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(100_116_139/0.07)_6px_7px)]" aria-hidden />
                <span
                  className={cn(
                    "relative w-full max-w-11 rounded-xl transition-[height] duration-700",
                    isToday ? "bg-[linear-gradient(180deg,#22d3ee,#2f56d8)] shadow-[0_10px_24px_-10px_rgba(47,86,216,0.9)]" : "bg-[linear-gradient(180deg,#a5bfff,#4f7cff)]",
                  )}
                  style={{ height: value ? `${Math.max(6, (value / max) * 100)}%` : "4px", opacity: value ? 1 : 0.35 }}
                />
              </li>
            );
          })}
        </ul>
      </div>
      <ul className="mt-2 flex gap-2 sm:gap-4">
        {minutes.map((value, index) => (
          <li key={DAY_NAMES[index]} className="flex flex-1 flex-col items-center">
            <span className={cn("text-[11px] font-semibold", index === todayIndex ? "text-[#2f56d8] dark:text-[#8fb0ff]" : "text-muted-foreground")}>{DAY_NAMES[index]}</span>
            <span className="text-[10px] tabular-nums text-muted-foreground">{value ? `${(value / 60).toFixed(1)}h` : "–"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Open tasks split into overdue, due today and upcoming as a donut. */
export function TaskDonut({ overdue, dueToday, open }: { overdue: number; dueToday: number; open: number }) {
  const upcoming = Math.max(0, open - overdue - dueToday);
  const parts = [
    { label: "Overdue", n: overdue, colour: "#ef4444" },
    { label: "Due today", n: dueToday, colour: "#f59e0b" },
    { label: "Later or no date", n: upcoming, colour: "#4f7cff" },
  ];
  const size = 132;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.08} strokeWidth={stroke} />
          {open
            ? parts.map((part) => {
                const length = (part.n / open) * c;
                const node = part.n ? (
                  <circle key={part.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={part.colour} strokeWidth={stroke} strokeDasharray={`${length} ${c - length}`} strokeDashoffset={-offset} />
                ) : null;
                offset += length;
                return node;
              })
            : null}
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-semibold tabular-nums text-foreground">{open}</span>
          <span className="text-[11px] text-muted-foreground">open</span>
        </span>
      </span>
      <ul className="flex flex-col gap-2.5">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2 text-sm">
            <span className="size-2.5 rounded-full" style={{ background: part.colour }} aria-hidden />
            <span className="text-muted-foreground">{part.label}</span>
            <span className="font-semibold tabular-nums text-foreground">{part.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const HEAT: Record<string, string> = {
  P: "bg-emerald-500 text-white",
  IN: "bg-emerald-400 text-white",
  WFH: "bg-teal-500 text-white",
  HD: "bg-emerald-300 text-emerald-950",
  S: "bg-emerald-300 text-emerald-950",
  L: "bg-violet-500 text-white",
  HL: "bg-violet-300 text-violet-950",
  H: "bg-amber-400 text-amber-950",
  WO: "bg-foreground/[0.06] text-muted-foreground",
  A: "bg-red-500/15 text-red-700 dark:text-red-300",
  MC: "bg-orange-400 text-white",
  "": "bg-foreground/[0.03] text-muted-foreground/60",
};

/** This month's attendance as a calendar heatmap. */
export function MonthHeatmap({ cells, today }: { cells: { day: string; code: string }[]; today: string }) {
  if (!cells.length) return null;
  const lead = (new Date(`${cells[0].day}T12:00:00Z`).getUTCDay() + 6) % 7;
  return (
    <div>
      <ul className="grid grid-cols-7 gap-1.5">
        {DAY_NAMES.map((name) => (
          <li key={name} className="text-center text-[10px] font-semibold uppercase text-muted-foreground">{name.slice(0, 1)}</li>
        ))}
        {Array.from({ length: lead }, (_, n) => <li key={`lead-${n}`} aria-hidden />)}
        {cells.map((cell) => {
          const future = cell.day > today;
          return (
            <li
              key={cell.day}
              title={`${cell.day}${cell.code ? ` · ${cell.code}` : ""}`}
              className={cn(
                "flex aspect-square max-h-9 items-center justify-center rounded-lg text-[10px] font-semibold tabular-nums",
                future ? "border border-dashed border-border text-muted-foreground/50" : HEAT[cell.code] ?? HEAT[""],
                cell.day === today && "ring-2 ring-[#2f56d8] ring-offset-2 ring-offset-surface",
              )}
            >
              {Number(cell.day.slice(8))}
            </li>
          );
        })}
      </ul>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        {[
          ["Present", "bg-emerald-500"],
          ["Leave", "bg-violet-500"],
          ["Holiday", "bg-amber-400"],
          ["Absent", "bg-red-500/40"],
        ].map(([label, tone]) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-sm", tone)} aria-hidden /> {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Avatar stack of colleagues who are in today. */
export function PeopleStack({ names, extra }: { names: string[]; extra: number }) {
  return (
    <span className="flex items-center">
      {names.map((name, index) => (
        <span
          key={`${name}-${index}`}
          title={name}
          className="-ml-2 inline-flex size-8 items-center justify-center rounded-full border-2 border-surface bg-[linear-gradient(135deg,#2f56d8,#0a8ea6)] text-[10px] font-bold text-white first:ml-0"
        >
          {name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
        </span>
      ))}
      {extra > 0 ? <span className="-ml-2 inline-flex size-8 items-center justify-center rounded-full border-2 border-surface bg-foreground/10 text-[10px] font-bold text-foreground">+{extra}</span> : null}
    </span>
  );
}
