import { notFound } from "next/navigation";

import { PrintPayslipButton } from "@/components/admin/payroll-tools";
import { Card, PageHeader } from "@/components/admin/ui";
import { site } from "@/lib/site";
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
  const address = [site.address.street, site.address.city, site.address.region, site.address.postalCode, site.address.country].join(", ");
  return <>
    <PageHeader title="Payslip" description={`${month} · ${slip.name}`} back={{ href: "/admin/payslips", label: "My payslips" }} actions={<div className="payslip-actions"><PrintPayslipButton /></div>} />
    <article className="payslip-print mx-auto max-w-4xl">
      <Card className="overflow-hidden p-6 sm:p-10">
        <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div><h1 className="text-2xl font-bold">{site.name}</h1><p className="mt-1 text-sm text-muted-foreground">{address}</p></div>
          <div className="sm:text-right"><p className="text-xs uppercase tracking-widest text-muted-foreground">Payslip</p><p className="mt-1 text-lg font-semibold">{month}</p></div>
        </header>
        <section className="grid gap-5 border-b border-border py-5 sm:grid-cols-2">
          <div><h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Employee</h2><p className="font-semibold">{slip.name}</p>{slip.employee_code ? <p className="text-sm">{slip.employee_code}</p> : null}{slip.designation || slip.department ? <p className="text-sm">{[slip.designation, slip.department].filter(Boolean).join(" · ")}</p> : null}<p className="mt-2 text-xs text-muted-foreground">PAN · {salary.pan || "—"}</p></div>
          <div><h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Bank details</h2><p className="text-sm">{salary.bank_name || "—"}</p><p className="text-sm">Account · {salary.bank_account || "—"}</p><p className="text-sm">IFSC · {salary.ifsc || "—"}</p></div>
        </section>
        <section className="grid grid-cols-3 gap-3 border-b border-border py-5 text-center"><div><p className="text-xs text-muted-foreground">Days in month</p><p className="mt-1 font-semibold">{slip.days_in_month}</p></div><div><p className="text-xs text-muted-foreground">Paid days</p><p className="mt-1 font-semibold">{slip.result.paidDays}</p></div><div><p className="text-xs text-muted-foreground">LOP days</p><p className="mt-1 font-semibold">{slip.lop_days}</p></div></section>
        <section className="grid gap-8 py-6 sm:grid-cols-2">
          <div><h2 className="mb-3 font-semibold">Earnings</h2><ul className="divide-y divide-border">{slip.result.earnings.map((line) => <li key={line.label} className="flex justify-between gap-3 py-2 text-sm"><span>{line.label}</span><span>{inr(line.paise)}</span></li>)}</ul><p className="mt-3 flex justify-between border-t border-border pt-3 font-semibold"><span>Gross earnings</span><span>{inr(slip.result.grossPaise)}</span></p></div>
          <div><h2 className="mb-3 font-semibold">Deductions</h2><ul className="divide-y divide-border">{slip.result.deductions.map((line) => <li key={line.label} className="flex justify-between gap-3 py-2 text-sm"><span>{line.label}</span><span>{inr(line.paise)}</span></li>)}</ul><p className="mt-3 flex justify-between border-t border-border pt-3 font-semibold"><span>Total deductions</span><span>{inr(slip.result.deductionsPaise)}</span></p></div>
        </section>
        <section className="rounded-xl bg-blue-500/8 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Net pay</h2><p className="text-xl font-bold">{inr(slip.net_paise)}</p></div><p className="mt-2 text-sm text-muted-foreground">{amountInWords(slip.net_paise / 100)}</p></section>
      </Card>
    </article>
  </>;
}
