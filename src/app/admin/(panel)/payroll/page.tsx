import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";

import { CreateRunForm } from "@/components/admin/payroll-tools";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/admin/ui";
import { can, listUsers } from "@/lib/cms/auth";
import { localDay } from "@/lib/cms/attendance";
import { getSalary, listRuns, listSalaryProfiles } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;

function previousMonth(): string {
  const date = new Date(`${localDay().slice(0, 7)}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - 1);
  return date.toISOString().slice(0, 7);
}

const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default async function PayrollPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser();
  const manages = can(user, "payroll.manage");
  if (!manages && !can(user, "payroll.view")) redirect("/admin?denied=1");
  const { saved } = await searchParams;
  const runs = listRuns();
  const profiles = manages ? listSalaryProfiles(user.id) : [];
  const people = manages ? listUsers().filter((member) => member.active) : [];
  const profileIds = new Set(profiles.map((profile) => profile.user_id));
  const configuredActive = people.filter((person) => profileIds.has(person.id)).length;
  const savedId = Number(saved);
  const savedProfile = Number.isSafeInteger(savedId) && savedId > 0 ? profiles.find((profile) => profile.user_id === savedId) : undefined;
  const ownSalary = getSalary(user.id, user.id);
  return <>
    <PageHeader title="Payroll" description="Monthly payroll runs, status and totals." />
    {savedProfile ? <p role="status" className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">Salary saved for {savedProfile.name}.</p> : null}
    {manages ? <Card className="mb-5 p-5"><h2 className="mb-2 font-semibold">Create a payroll run</h2><p className="mb-3 text-sm text-muted-foreground">{configuredActive} of {people.length} active employees have a salary profile{configuredActive < people.length ? <> · <Link href="#salary-profiles" className="font-medium text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">Set up missing profiles below</Link></> : null}</p><CreateRunForm month={previousMonth()} /></Card> : null}
    <Card className="mb-6 overflow-hidden">
      <h2 className="border-b border-border px-5 py-4 font-semibold">Payroll runs</h2>
      {runs.length ? <ul className="divide-y divide-border">{runs.map((run) => <li key={run.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold">{new Date(`${run.month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</p><p className="text-sm text-muted-foreground">{run.headcount} employees · Net total {inr(run.net_paise)}</p></div><div className="flex items-center gap-3"><StatusBadge status={run.status} />{manages ? <Link href={`/admin/payroll/${run.id}`} className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">Open run</Link> : null}</div></li>)}</ul> : <div className="p-5"><Empty title="No payroll runs yet">Payroll runs will appear here.</Empty></div>}
    </Card>
    {manages ? <Card id="salary-profiles" className="overflow-hidden">
      <h2 className="border-b border-border px-5 py-4 font-semibold">Salary profiles</h2>
      {people.length ? <ul className="divide-y divide-border">{people.map((person) => <li key={person.id} className="flex items-center justify-between gap-3 p-4"><div><p className="font-medium">{person.name}</p><p className="text-xs text-muted-foreground">{person.employeeCode || person.email}</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${profileIds.has(person.id) ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-slate-500/12 text-slate-600"}`}>{profileIds.has(person.id) ? "Configured" : "Not set"}</span><Link href={`/admin/payroll/salary/${person.id}`} className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">{profileIds.has(person.id) ? "Edit salary" : "Set up salary"}</Link></div></li>)}</ul> : <div className="p-5"><Empty title="No active employees" /></div>}
    </Card> : ownSalary ? <Card className="p-5"><h2 className="mb-3 font-semibold">My salary summary</h2><p className="text-sm text-muted-foreground">Basic {inr(ownSalary.basicPaise)} · HRA {inr(ownSalary.hraPaise)} · Allowance {inr(ownSalary.allowancePaise)}</p><p className="mt-1 text-sm text-muted-foreground">{ownSalary.bank_name || "Bank details"} · Account {ownSalary.bank_account || "not set"}</p></Card> : null}
    {manages ? null : <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><CalendarClock className="size-4" aria-hidden /> Individual pay details are not shown in team totals.</p>}
  </>;
}
