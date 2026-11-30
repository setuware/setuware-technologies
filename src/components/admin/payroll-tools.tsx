"use client";

import { useActionState } from "react";

import { createPayrollRunAction, payrollOperationAction, saveSalaryAction, updatePayslipAction } from "@/app/admin/payroll-actions";
import type { SalaryProfile } from "@/lib/cms/payroll";
import type { PayslipDetails } from "@/lib/cms/payroll";
import { FormMessage, Label, SubmitButton } from "@/components/admin/form-bits";
import { buttonClass, inputClass } from "@/components/admin/ui";
import type { FormState } from "@/app/admin/actions";

const rupees = (paise: number | null | undefined) => paise == null ? "" : (paise / 100).toFixed(2);

export function SalaryForm({ userId, initial }: { userId: number; initial: SalaryProfile | null }) {
  const [state, action] = useActionState<FormState, FormData>(saveSalaryAction, {});
  const fields = [
    ["basic", "Basic pay (₹)", initial?.basicPaise],
    ["hra", "HRA (₹)", initial?.hraPaise],
    ["allowance", "Special allowance (₹)", initial?.allowancePaise],
    ["professional_tax", "Professional tax (₹)", initial?.professionalTaxPaise],
    ["tds", "TDS (₹)", initial?.tdsPaise],
  ] as const;
  return <form action={action} className="grid gap-4 sm:grid-cols-2">
    <input type="hidden" name="user_id" value={userId} />
    {fields.map(([name, label, amount]) => <div key={name}><Label htmlFor={`salary-${name}`}>{label}</Label><input id={`salary-${name}`} name={name} type="number" min="0" step="0.01" required defaultValue={rupees(amount)} className={inputClass} /></div>)}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="pf_enabled" defaultChecked={initial?.pfEnabled ?? true} className="size-4 accent-[#2f56d8]" /> Provident fund enabled</label>
    <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="salary-pan">PAN</Label><input id="salary-pan" name="pan" maxLength={10} defaultValue={initial?.pan} className={inputClass} /></div>
      <div><Label htmlFor="salary-ifsc">IFSC</Label><input id="salary-ifsc" name="ifsc" maxLength={11} defaultValue={initial?.ifsc} className={inputClass} /></div>
      <div><Label htmlFor="salary-bank-name">Bank name</Label><input id="salary-bank-name" name="bank_name" maxLength={100} defaultValue={initial?.bank_name} className={inputClass} /></div>
      <div><Label htmlFor="salary-account">Bank account number</Label><input id="salary-account" name="bank_account" inputMode="numeric" maxLength={18} defaultValue={initial?.bank_account} className={inputClass} /></div>
    </div>
    <div className="sm:col-span-2"><FormMessage state={state} /><SubmitButton>Save salary profile</SubmitButton></div>
  </form>;
}

export function CreateRunForm({ month }: { month: string }) {
  const [state, action] = useActionState<FormState, FormData>(createPayrollRunAction, {});
  return <form action={action} className="flex flex-wrap items-end gap-3"><label className="text-sm font-medium">Month<input name="month" type="month" required defaultValue={month} className={`${inputClass} mt-1`} /></label><SubmitButton>Create draft run</SubmitButton><FormMessage state={state} /></form>;
}

export function PayslipEditForm({ slip }: { slip: PayslipDetails }) {
  const [state, action] = useActionState<FormState, FormData>(updatePayslipAction, {});
  return <form action={action} className="grid gap-3 rounded-xl border border-border bg-background/50 p-3 sm:grid-cols-4">
    <input type="hidden" name="id" value={slip.id} />
    <label className="text-xs">LOP days<input name="lop_days" type="number" min="0" max={slip.employed_days} step="0.5" defaultValue={slip.lop_days} className={`${inputClass} mt-1`} /></label>
    <label className="text-xs">Bonus (₹)<input name="bonus" type="number" min="0" step="0.01" defaultValue={rupees(slip.bonus_paise)} className={`${inputClass} mt-1`} /></label>
    <label className="text-xs">Other deductions (₹)<input name="other_deduction" type="number" min="0" step="0.01" defaultValue={rupees(slip.other_deduction_paise)} className={`${inputClass} mt-1`} /></label>
    <label className="text-xs">Note<input name="note" maxLength={500} defaultValue={slip.note} className={`${inputClass} mt-1`} /></label>
    <div className="flex flex-col justify-end gap-2"><SubmitButton variant="secondary">Save draft slip</SubmitButton><FormMessage state={state} /></div>
  </form>;
}

export function PayrollOperation({ id, operation, label, confirm }: { id: number; operation: string; label: string; confirm?: string }) {
  const [state, action] = useActionState<FormState, FormData>(payrollOperationAction, {});
  return <form action={action} onSubmit={(event) => { if (confirm && !window.confirm(confirm)) event.preventDefault(); }} className="flex flex-col items-start gap-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="operation" value={operation} /><SubmitButton variant={operation === "delete-run" || operation === "remove-slip" ? "danger" : "secondary"}>{label}</SubmitButton><FormMessage state={state} /></form>;
}

export function PrintPayslipButton() {
  return <button type="button" onClick={() => window.print()} className={buttonClass.primary}>Print / Save as PDF</button>;
}
