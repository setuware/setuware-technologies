import { notFound } from "next/navigation";

import { SalaryForm } from "@/components/admin/payroll-tools";
import { Card, PageHeader } from "@/components/admin/ui";
import { getUser } from "@/lib/cms/auth";
import { getSalary } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

export const instant = false;

export default async function SalaryPage({ params }: { params: Promise<{ userId: string }> }) {
  const manager = await requireUser("payroll.manage");
  const userId = Number((await params).userId);
  if (!Number.isInteger(userId)) notFound();
  const employee = getUser(userId);
  if (!employee) notFound();
  const profile = getSalary(userId, manager.id);
  return <>
    <PageHeader title={`Salary · ${employee.name}`} description="Sensitive payroll and bank details are visible only to payroll managers and the employee." back={{ href: "/admin/payroll", label: "Payroll" }} />
    <Card className="p-5"><SalaryForm userId={userId} initial={profile} /></Card>
  </>;
}
