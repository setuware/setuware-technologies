import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";

import { CreateRunForm, GenerateEmployeeCodesForm } from "@/components/admin/payroll-tools";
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
  const profileById = new Map(profiles.map((profile) => [profile.user_id, profile]));
  const configuredActive = people.filter((person) => profileIds.has(person.id)).length;
  const readiness = people.map((person) => {
    const profile = profileById.get(person.id);
    const missing: { label: string; href: string }[] = [];
    const profileHref = `/admin/people/${person.id}?tab=edit`;
    const salaryHref = `/admin/payroll/salary/${person.id}`;
    if (!profile) missing.push({ label: "Salary profile", href: salaryHref });
    if (!person.employeeCode.trim()) missing.push({ label: "Employee code", href: profileHref });
    if (!person.designation.trim()) missing.push({ label: "Designation", href: profileHref });
    if (!person.department.trim()) missing.push({ label: "Department", href: profileHref });
    if (!person.joinedOn) missing.push({ label: "Joining date", href: profileHref });
    if (profile) {
      if (!profile.pan) missing.push({ label: "PAN", href: salaryHref });
      if (!profile.bank_account) missing.push({ label: "Bank account", href: salaryHref });
      if (!profile.ifsc) missing.push({ label: "IFSC", href: salaryHref });
      if (profile.pfEnabled && !profile.uan) missing.push({ label: "UAN", href: salaryHref });
    }
    return { person, missing };
  });
  const ready = readiness.filter((item) => item.missing.length === 0);
  const needsDetails = readiness.filter((item) => item.missing.length > 0);
  const savedId = Number(saved);
  const savedProfile = Number.isSafeInteger(savedId) && savedId > 0 ? profiles.find((profile) => profile.user_id === savedId) : undefined;
  const ownSalary = getSalary(user.id, user.id);
  return <>
    <PageHeader title="Payroll" description="Monthly payroll runs, status and totals." />
    {savedProfile ? <p role="status" className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">Salary saved for {savedProfile.name}.</p> : null}
    {manages ? <Card className="mb-5 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div><h2 className="font-semibold">Ready for payroll</h2><p className="mt-1 text-sm text-muted-foreground">{ready.length} ready · {needsDetails.length} need details</p></div>
        <GenerateEmployeeCodesForm />
      </div>
      {needsDetails.length ? <ul className="mt-4 divide-y divide-border">
        {needsDetails.map(({ person, missing }) => <li key={person.id} className="flex flex-col gap-2 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
          <Link href={`/admin/people/${person.id}`} className="font-medium hover:underline">{person.name}</Link>
          <div className="flex flex-wrap gap-2">{missing.map((item) => <Link key={item.label} href={item.href} className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-500/15 dark:text-amber-300">Fix {item.label}</Link>)}</div>
        </li>)}
      </ul> : <p className="mt-4 text-sm text-muted-foreground">All active employees have the details needed to prepare payroll.</p>}
      {ready.length ? <details className="mt-3 border-t border-border pt-3">
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground">Ready employees ({ready.length})</summary>
        <ul className="mt-2 divide-y divide-border">{ready.map(({ person }) => <li key={person.id} className="py-2"><Link href={`/admin/people/${person.id}`} className="text-sm hover:underline">{person.name}</Link></li>)}</ul>
      </details> : null}
    </Card> : null}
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
