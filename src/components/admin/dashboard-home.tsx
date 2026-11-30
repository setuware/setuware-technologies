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
      <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_19rem] lg:items-center">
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
