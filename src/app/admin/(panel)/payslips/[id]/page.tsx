import { notFound } from "next/navigation";

import { LogoMark } from "@/components/layout/logo";
import { PrintPayslipButton } from "@/components/admin/payroll-tools";
import { Card, PageHeader } from "@/components/admin/ui";
import { site } from "@/lib/site";
import { getUser } from "@/lib/cms/auth";
import { amountInWords } from "@/lib/cms/payroll-words";
import { getPayslip, salaryForPayslip } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;
const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default async function PayslipPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const slip = Number.isInteger(id) ? getPayslip(id, user.id) : null;
  if (!slip) notFound();
  const salary = salaryForPayslip(slip);
  const month = new Date(`${slip.month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const address = [site.address.street, site.address.city, site.address.region, site.address.postalCode, "India"].join(", ");
  const employee = getUser(slip.user_id);
  const joined = slip.joined_on ?? (slip.run_status === "draft" ? employee?.joinedOn ?? null : null);
  const exitOn = slip.exit_on ?? (slip.run_status === "draft" ? employee?.exitOn ?? null : null);
  const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const lastDay = `${slip.month}-${String(slip.days_in_month).padStart(2, "0")}`;
  const lastWorkingDay = exitOn && exitOn <= lastDay ? longDate(exitOn) : "";
  const details: [string, string][] = [
    ["Employee name", slip.name],
    ["Employee code", slip.employee_code || "—"],
    ["Designation", slip.designation || "—"],
    ...(slip.department ? [["Department", slip.department] as [string, string]] : []),
    ["Date of joining", joined ? longDate(joined) : "—"],
    ["PAN", salary.pan || "—"],
    ["UAN", salary.uan || "—"],
    ...(salary.pf_number ? [["PF number", salary.pf_number] as [string, string]] : []),
    ...(salary.esi_number ? [["ESI number", salary.esi_number] as [string, string]] : []),
    ...(employee?.location ? [["Location", employee.location] as [string, string]] : []),
    ...(lastWorkingDay ? [["Last working day", lastWorkingDay] as [string, string]] : []),
    ["Bank", salary.bank_name || "—"],
    ["Account number", salary.bank_account || "—"],
    ["IFSC", salary.ifsc || "—"],
    ...(salary.bank_account ? [["Payment mode", "Bank transfer"] as [string, string]] : []),
    ["Pay period", `${longDate(`${slip.month}-01`)} – ${longDate(lastDay)}`],
  ];
  const rows = Math.max(slip.result.earnings.length, slip.result.deductions.length);
  const status = slip.run_status === "paid" ? "Paid" : slip.run_status === "finalized" ? "Finalized" : "Draft";
  return <>
    <PageHeader title="Payslip" description={`${month} · ${slip.name}`} back={{ href: "/admin/payslips", label: "My payslips" }} actions={<div className="payslip-actions"><PrintPayslipButton /></div>} />
    <article className="payslip-print mx-auto max-w-4xl">
      <Card className="overflow-hidden p-0">
        <div aria-hidden className="h-1.5 bg-[linear-gradient(90deg,#2f56d8,#22d3ee,#8b5cf6)]" />
        <div className="p-6 sm:p-10">
          <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <LogoMark className="size-12 shrink-0" />
              <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">{site.name}</h1>
                <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">{address}</p>
                <p className="text-xs text-muted-foreground">{site.hrEmail} · {site.phone}</p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2f56d8] dark:text-[#8fb0ff]">Payslip</p>
              <p className="mt-1 text-lg font-semibold text-foreground">{month}</p>
              <span className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${status === "Paid" ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : status === "Finalized" ? "bg-[#2f56d8]/10 text-[#2f56d8] dark:text-[#8fb0ff]" : "bg-amber-500/12 text-amber-700 dark:text-amber-300"}`}>{status}</span>
            </div>
          </header>

          <section className="grid gap-x-8 gap-y-3 border-b border-border py-6 sm:grid-cols-2">
            {details.map(([label, text]) => <div key={label} className="flex justify-between gap-4 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium text-foreground [overflow-wrap:anywhere]">{text}</span></div>)}
          </section>

          <section className="grid grid-cols-3 divide-x divide-border border-b border-border py-5 text-center">
            {[["Days in month", slip.days_in_month], ["Paid days", slip.result.paidDays], ["Loss-of-pay days", slip.lop_days]].map(([label, n]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums text-foreground">{n}</p></div>)}
          </section>

          <section className="py-6">
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="divide-y divide-border sm:hidden">
                <section className="p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Earnings</h2>
                  <dl className="mt-2 divide-y divide-border text-sm">
                    {slip.result.earnings.map((earning) => <div key={earning.label} className="flex justify-between gap-4 py-2"><dt className="min-w-0 break-words text-foreground">{earning.label}</dt><dd className="shrink-0 text-right tabular-nums">{inr(earning.paise)}</dd></div>)}
                    <div className="flex justify-between gap-4 py-2 font-semibold"><dt>Gross earnings</dt><dd className="shrink-0 text-right tabular-nums">{inr(slip.result.grossPaise)}</dd></div>
                  </dl>
                </section>
                <section className="p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Deductions</h2>
                  <dl className="mt-2 divide-y divide-border text-sm">
                    {slip.result.deductions.map((deduction) => <div key={deduction.label} className="flex justify-between gap-4 py-2"><dt className="min-w-0 break-words text-foreground">{deduction.label}</dt><dd className="shrink-0 text-right tabular-nums">{inr(deduction.paise)}</dd></div>)}
                    <div className="flex justify-between gap-4 py-2 font-semibold"><dt>Total deductions</dt><dd className="shrink-0 text-right tabular-nums">{inr(slip.result.deductionsPaise)}</dd></div>
                  </dl>
                </section>
              </div>
              <table className="hidden w-full table-fixed text-sm sm:table">
                <thead className="bg-foreground/[0.04] text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="px-3 py-2.5 text-left font-semibold sm:px-4">Earnings</th><th className="w-28 px-3 py-2.5 text-right font-semibold sm:w-32 sm:px-4">Amount</th><th className="border-l border-border px-3 py-2.5 text-left font-semibold sm:px-4">Deductions</th><th className="w-28 px-3 py-2.5 text-right font-semibold sm:w-32 sm:px-4">Amount</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {Array.from({ length: rows }, (_, index) => {
                    const earning = slip.result.earnings[index];
                    const deduction = slip.result.deductions[index];
                    return <tr key={index}>
                      <td className="px-3 py-2.5 sm:px-4">{earning?.label ?? ""}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums sm:px-4">{earning ? inr(earning.paise) : ""}</td>
                      <td className="border-l border-border px-3 py-2.5 sm:px-4">{deduction?.label ?? ""}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums sm:px-4">{deduction ? inr(deduction.paise) : ""}</td>
                    </tr>;
                  })}
                </tbody>
                <tfoot className="bg-foreground/[0.04] font-semibold">
                  <tr><td className="px-3 py-3 sm:px-4">Gross earnings</td><td className="px-3 py-3 text-right tabular-nums sm:px-4">{inr(slip.result.grossPaise)}</td><td className="border-l border-border px-3 py-3 sm:px-4">Total deductions</td><td className="px-3 py-3 text-right tabular-nums sm:px-4">{inr(slip.result.deductionsPaise)}</td></tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section className="payslip-net-pay rounded-2xl bg-[linear-gradient(135deg,#0b1020,#1b2a6b)] p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs uppercase tracking-[0.18em] text-white/60">Net pay</p><p className="mt-1 text-sm text-white/80">Gross earnings − total deductions</p></div>
              <p className="font-display text-3xl font-semibold tabular-nums">{inr(slip.net_paise)}</p>
            </div>
            <p className="mt-3 border-t border-white/15 pt-3 text-sm text-white/85">{amountInWords(slip.net_paise / 100)}</p>
          </section>

          {slip.note ? <p className="mt-4 text-sm text-muted-foreground"><span className="font-medium text-foreground">Note:</span> {slip.note}</p> : null}
          <footer className="mt-8 flex flex-col gap-1 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:justify-between">
            <span>This is a computer-generated payslip and does not need a signature.</span>
            <span>{site.portalName} · {site.name}</span>
          </footer>
        </div>
      </Card>
    </article>
  </>;
}
