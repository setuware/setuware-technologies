import Link from "next/link";

import { Card, Empty, PageHeader, StatusBadge } from "@/components/admin/ui";
import { getSalary, listPayslipsFor } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;
const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

export default async function PayslipsPage() {
  const user = await requireUser();
  const slips = listPayslipsFor(user.id);
  const salary = getSalary(user.id, user.id);
  return <>
    <PageHeader title="My payslips" description="Finalized payroll statements and payment status." />
    {salary ? <Card className="mb-5 p-4"><h2 className="font-semibold">Salary summary</h2><p className="mt-1 text-sm text-muted-foreground">Basic {inr(salary.basicPaise)} · HRA {inr(salary.hraPaise)} · Allowance {inr(salary.allowancePaise)}</p><p className="mt-1 text-xs text-muted-foreground">{salary.bank_name || "Bank details"} · Account {salary.bank_account || "not set"}</p></Card> : null}
    <Card className="overflow-hidden">
      {slips.length ? <ul className="divide-y divide-border">{slips.map((slip) => <li key={slip.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold">{new Date(`${slip.month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</p><p className="text-sm text-muted-foreground">Net pay · {inr(slip.net_paise)}</p></div><div className="flex items-center gap-3"><StatusBadge status={slip.run_status === "paid" ? "Paid" : "Processing"} /><Link href={`/admin/payslips/${slip.id}`} className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">View payslip</Link></div></li>)}</ul> : <div className="p-5"><Empty title="No finalized payslips yet">Your payslips will appear here once payroll is finalized.</Empty></div>}
    </Card>
  </>;
}
