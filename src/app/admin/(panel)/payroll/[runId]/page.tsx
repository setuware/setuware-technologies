import { notFound } from "next/navigation";

import { PayrollOperation, PayslipEditForm } from "@/components/admin/payroll-tools";
import { Avatar, buttonClass, Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { localDay } from "@/lib/cms/attendance";
import { getRun, listSlipsForRun } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;
const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default async function PayrollRunPage({ params }: { params: Promise<{ runId: string }> }) {
  const manager = await requireUser("payroll.manage");
  const runId = Number((await params).runId);
  if (!Number.isInteger(runId)) notFound();
  const run = getRun(runId);
  if (!run) notFound();
  const slips = listSlipsForRun(runId, manager.id);
  const draft = run.status === "draft";
  const currentMonth = run.month === localDay().slice(0, 7);
  return <>
    <PageHeader title={`Payroll · ${new Date(`${run.month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}`} description={`${slips.length} employees · Net total ${inr(run.net_paise)}`} back={{ href: "/admin/payroll", label: "Payroll" }} actions={["finalized", "paid"].includes(run.status) ? <a href={`/admin/files/export/payroll?run=${run.id}`} className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">Bank transfer CSV</a> : null} />
    {currentMonth && draft ? <p className="mb-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">This month isn&apos;t over; attendance after today counts as paid.</p> : null}
    <Card className="mb-5 flex flex-wrap items-center gap-3 p-4"><StatusBadge status={run.status} />
      {draft ? <><PayrollOperation id={run.id} operation="recalculate" label="Recalculate" /><span className="text-xs text-muted-foreground">Recalculate refreshes salary and attendance; manual loss-of-pay edits, bonus and deductions are kept</span><PayrollOperation id={run.id} operation="finalize" label="Finalize run" confirm="Finalize this payroll run? Employees will be notified." /><PayrollOperation id={run.id} operation="delete-run" label="Delete draft" confirm="Delete this draft run and its payslips?" /></> : null}
      {run.status === "finalized" ? <PayrollOperation id={run.id} operation="paid" label="Mark paid" confirm="Mark this payroll run as paid?" /> : null}
    </Card>
    <Card className="overflow-hidden">
      <ul className="divide-y divide-border">{slips.map((slip) => <li key={slip.id} className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3"><Avatar name={slip.name} size="sm" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{slip.name} · {inr(slip.net_paise)}</h2>{slip.result.calculationError ? <StatusBadge status="error" /> : null}</div><p className="text-xs text-muted-foreground">{slip.employee_code} · {slip.designation} · {slip.department} · {slip.result.paidDays} paid days · {slip.lop_days} LOP · Gross {inr(slip.result.grossPaise)} · Deductions {inr(slip.result.deductionsPaise)}</p>{slip.result.calculationError ? <p className="mt-2 rounded-lg bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">Calculation error: {slip.result.calculationError}</p> : slip.note ? <p className="mt-2 text-xs text-muted-foreground">Note: {slip.note}</p> : null}</div></div>
        <details><summary className="cursor-pointer text-sm font-medium">Earnings and deductions</summary><div className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{slip.result.earnings.map((line) => <p key={line.label}>{line.label}: {inr(line.paise)}</p>)}{slip.result.deductions.map((line) => <p key={line.label}>{line.label}: −{inr(line.paise)}</p>)}</div></details>
        {draft ? <div className="grid gap-3 lg:grid-cols-[1fr_auto]"><PayslipEditForm slip={slip} /><div className="flex flex-wrap items-start gap-3"><a href={`/admin/payslips/${slip.id}`} className={buttonClass.secondary}>Preview payslip</a><PayrollOperation id={slip.id} operation="remove-slip" label="Remove employee" confirm={`Remove ${slip.name} from this draft?`} /></div></div> : <a href={`/admin/payslips/${slip.id}`} className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">View finalized payslip</a>}
      </li>)}</ul>
    </Card>
  </>;
}
