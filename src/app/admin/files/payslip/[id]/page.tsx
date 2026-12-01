import { Suspense } from "react";
import { notFound } from "next/navigation";

import { PayslipDocument, payslipFileName } from "@/components/admin/payslip-document";
import { PayslipToolbar } from "@/components/admin/payroll-tools";
import { getPayslip } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> };

/** A payslip on its own page, without the Core sidebar, for printing and saving as PDF. */
export default function PrintablePayslipPage(props: Props) {
  return <div className="min-h-dvh bg-[#e9edf3] px-3 py-6 sm:py-10 print:min-h-0 print:bg-white print:p-0">
    <Suspense fallback={<div className="mx-auto h-[297mm] max-w-[210mm] bg-white" aria-busy="true" />}>
      <PrintablePayslip {...props} />
    </Suspense>
  </div>;
}

async function PrintablePayslip({ params, searchParams }: Props) {
  const user = await requireUser();
  const id = Number((await params).id);
  const slip = Number.isInteger(id) ? getPayslip(id, user.id) : null;
  if (!slip) notFound();
  const { print } = await searchParams;
  return <>
    <PayslipToolbar backHref={`/admin/payslips/${slip.id}`} fileName={payslipFileName(slip)} autoPrint={print === "1"} />
    <PayslipDocument slip={slip} />
  </>;
}
