import { notFound } from "next/navigation";

import { PayslipDocument, payslipMonth } from "@/components/admin/payslip-document";
import { buttonClass, PageHeader } from "@/components/admin/ui";
import { getPayslip } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;

export default async function PayslipPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const slip = Number.isInteger(id) ? getPayslip(id, user.id) : null;
  if (!slip) notFound();
  const draft = slip.run_status === "draft";
  return <>
    <div className="print:hidden">
    <PageHeader
      title={draft ? "Payslip preview" : "Payslip"}
      description={`${payslipMonth(slip.month)} · ${slip.name}`}
      back={draft ? { href: `/admin/payroll/${slip.run_id}`, label: "Payroll run" } : { href: "/admin/payslips", label: "My payslips" }}
      actions={<a href={`/admin/files/payslip/${slip.id}?print=1`} target="_blank" rel="noopener" className={buttonClass.primary}>Download PDF</a>}
    />
    {draft ? <p className="mx-auto mb-4 max-w-[210mm] rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">This is a draft. The employee can see it after the run is finalized.</p> : null}
    </div>
    <PayslipDocument slip={slip} />
  </>;
}
