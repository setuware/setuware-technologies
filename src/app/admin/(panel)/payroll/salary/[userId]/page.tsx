import Link from "next/link";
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
  const formatDay = (day: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  const employment = [
    ["Employee code", employee.employeeCode],
    ["Designation", employee.designation],
    ["Department", employee.department],
    ["Joining date", employee.joinedOn ? formatDay(employee.joinedOn) : ""],
    ["Last working day", employee.exitOn ? formatDay(employee.exitOn) : ""],
  ];
  return <>
    <PageHeader title={`Salary · ${employee.name}`} description="Sensitive payroll and bank details are visible only to payroll managers and the employee." back={{ href: "/admin/payroll", label: "Payroll" }} />
    <Card className="mb-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Employment details</h2>
        <Link href={`/admin/people/${employee.id}`} className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">Edit profile</Link>
      </div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {employment.map(([label, value]) => <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className={value ? "mt-1 text-sm font-medium text-foreground" : "mt-1 inline-block rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300"}>{value || "Not set"}</dd>
        </div>)}
      </dl>
    </Card>
    <Card className="p-5"><SalaryForm userId={userId} initial={profile} /></Card>
  </>;
}
