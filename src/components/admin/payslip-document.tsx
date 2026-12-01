import { LogoMark } from "@/components/layout/logo";
import { site } from "@/lib/site";
import { getUser } from "@/lib/cms/auth";
import { amountInWords } from "@/lib/cms/payroll-words";
import { salaryForPayslip, type PayslipDetails } from "@/lib/cms/payroll";
import type { PayLine } from "@/lib/cms/payroll-calc";

const inr = (paise: number) => new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100);
const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export const payslipMonth = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/** File name browsers suggest when the payslip is saved as PDF. */
export const payslipFileName = (slip: PayslipDetails) => `Payslip ${payslipMonth(slip.month)} ${slip.employee_code || slip.name}`.trim();

function Lines({ title, lines, total, totalLabel, rows }: { title: string; lines: PayLine[]; total: number; totalLabel: string; rows: number }) {
  return <table className="w-full border-collapse text-[13px]">
    <thead><tr className="bg-[#f1f4f9] text-[#334155]"><th className="border border-[#d5dbe5] px-3 py-2 text-left font-semibold">{title}</th><th className="w-36 border border-[#d5dbe5] px-3 py-2 text-right font-semibold">Amount (₹)</th></tr></thead>
    <tbody>
      {lines.map((line) => <tr key={line.label}><td className="border border-[#d5dbe5] px-3 py-2">{line.label}</td><td className="border border-[#d5dbe5] px-3 py-2 text-right tabular-nums">{inr(line.paise)}</td></tr>)}
      {Array.from({ length: rows - lines.length }, (_, index) => <tr key={`pad-${index}`} aria-hidden className="hidden sm:table-row print:table-row"><td className="border border-[#d5dbe5] px-3 py-2">&nbsp;</td><td className="border border-[#d5dbe5] px-3 py-2" /></tr>)}
    </tbody>
    <tfoot><tr className="bg-[#f1f4f9] font-semibold text-[#0f172a]"><td className="border border-[#d5dbe5] px-3 py-2">{totalLabel}</td><td className="border border-[#d5dbe5] px-3 py-2 text-right tabular-nums">{inr(total)}</td></tr></tfoot>
  </table>;
}

/** A payslip laid out like a printed company statement: same look on screen, in print and as PDF. */
export function PayslipDocument({ slip }: { slip: PayslipDetails }) {
  const salary = salaryForPayslip(slip);
  const employee = getUser(slip.user_id);
  const draft = slip.run_status === "draft";
  const joined = slip.joined_on ?? (draft ? employee?.joinedOn ?? null : null);
  const exitOn = slip.exit_on ?? (draft ? employee?.exitOn ?? null : null);
  const lastDay = `${slip.month}-${String(slip.days_in_month).padStart(2, "0")}`;
  const address = [site.address.street, site.address.city, `${site.address.region} ${site.address.postalCode}`, "India"].join(", ");
  const details: [string, string][] = [
    ["Employee name", slip.name],
    ["Employee ID", slip.employee_code || "—"],
    ["Designation", slip.designation || "—"],
    ["Department", slip.department || "—"],
    ["Date of joining", joined ? longDate(joined) : "—"],
    ...(exitOn && exitOn <= lastDay ? [["Last working day", longDate(exitOn)] as [string, string]] : []),
    ...(employee?.location ? [["Work location", employee.location] as [string, string]] : []),
    ["PAN", salary.pan || "—"],
    ["UAN", salary.uan || "—"],
    ...(salary.pf_number ? [["PF number", salary.pf_number] as [string, string]] : []),
    ...(salary.esi_number ? [["ESI number", salary.esi_number] as [string, string]] : []),
    ["Bank", salary.bank_name || "—"],
    ["Account number", salary.bank_account ? `XXXX ${salary.bank_account.slice(-4)}` : "—"],
    ["IFSC", salary.ifsc || "—"],
  ];
  const rows = Math.max(slip.result.earnings.length, slip.result.deductions.length);
  const status = slip.run_status === "paid" ? "Paid" : slip.run_status === "finalized" ? "Processed" : "Draft";

  return <article className="payslip-sheet relative mx-auto overflow-hidden w-full max-w-[210mm] border border-[#d5dbe5] bg-white p-5 text-[13px] leading-5 text-[#1e293b] shadow-[0_1px_3px_rgb(15_23_42/0.08)] sm:p-10">
    {draft ? <p aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center text-[96px] font-bold tracking-[0.2em] text-[#b45309]/[0.07] [transform:rotate(-24deg)]">DRAFT</p> : null}
    <header className="flex flex-col gap-4 border-b-2 border-[#1b2a6b] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-4">
        <LogoMark className="h-11" />
        <div>
          <p className="text-[17px] font-semibold text-[#0f172a]">{site.name}</p>
          <p className="text-[12px] text-[#475569]">{address}</p>
          <p className="text-[12px] text-[#475569]">{site.hrEmail} · {site.phone}</p>
        </div>
      </div>
      <div className="sm:text-right">
        <h1 className="text-[16px] font-semibold text-[#0f172a]">Payslip for {payslipMonth(slip.month)}</h1>
        <p className="text-[12px] text-[#475569]">Pay period {longDate(`${slip.month}-01`)} to {longDate(lastDay)}</p>
        <p className={`mt-1 text-[12px] font-semibold ${draft ? "text-[#b45309]" : "text-[#1b2a6b]"}`}>{draft ? "Draft · not yet finalized" : status}</p>
      </div>
    </header>

    <section className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,1fr)_14rem]">
      <div>
        <h2 className="mb-2 text-[12px] font-semibold text-[#1b2a6b]">Employee details</h2>
        <dl className="grid gap-x-8 sm:grid-cols-2">
          {details.map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-dashed border-[#e2e8f0] py-1.5"><dt className="shrink-0 text-[#64748b]">{label}</dt><dd className="text-right font-medium text-[#0f172a] [overflow-wrap:anywhere]">{value}</dd></div>)}
        </dl>
      </div>
      <div className="h-fit border border-[#d5dbe5]">
        <div className="border-b border-[#d5dbe5] bg-[#f1f4f9] px-4 py-3">
          <p className="text-[12px] text-[#475569]">Net pay</p>
          <p className="text-[22px] font-semibold tabular-nums text-[#0f172a]">₹{inr(slip.net_paise)}</p>
        </div>
        <dl className="px-4 py-2">
          {([["Days in month", slip.days_in_month], ["Paid days", slip.result.paidDays], ["Loss-of-pay days", slip.lop_days]] as const).map(([label, value]) => <div key={label} className="flex justify-between py-1"><dt className="text-[#64748b]">{label}</dt><dd className="font-medium tabular-nums text-[#0f172a]">{value}</dd></div>)}
        </dl>
      </div>
    </section>

    <section className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-0 print:grid-cols-2 print:gap-0 [&>table+table]:sm:-ml-px">
      <Lines title="Earnings" lines={slip.result.earnings} total={slip.result.grossPaise} totalLabel="Gross earnings" rows={rows} />
      <Lines title="Deductions" lines={slip.result.deductions} total={slip.result.deductionsPaise} totalLabel="Total deductions" rows={rows} />
    </section>

    <section className="mt-6 border border-[#1b2a6b]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 bg-[#1b2a6b] px-4 py-2.5 text-white">
        <p className="font-semibold">Net pay for the month <span className="font-normal text-white/75">(Gross earnings − Total deductions)</span></p>
        <p className="text-[17px] font-semibold tabular-nums">₹{inr(slip.net_paise)}</p>
      </div>
      <p className="px-4 py-2.5"><span className="text-[#64748b]">Amount in words: </span><span className="font-medium text-[#0f172a]">{amountInWords(slip.net_paise / 100)}</span></p>
    </section>

    {slip.note ? <p className="mt-4 [overflow-wrap:anywhere]"><span className="text-[#64748b]">Note: </span>{slip.note}</p> : null}

    <footer className="mt-10 flex flex-col gap-1 border-t border-[#d5dbe5] pt-3 text-[11px] text-[#64748b] sm:flex-row sm:justify-between">
      <span>This is a system-generated payslip and does not require a signature.</span>
      <span>{site.name} · {site.url.replace(/^https?:\/\//, "")}</span>
    </footer>
  </article>;
}
