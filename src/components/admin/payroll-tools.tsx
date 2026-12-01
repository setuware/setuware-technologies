"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";

import { createPayrollRunAction, generateMissingEmployeeCodesAction, lookupIfscAction, payrollOperationAction, saveSalaryAction, updatePayslipAction } from "@/app/admin/payroll-actions";
import { computePay } from "@/lib/cms/payroll-calc";
import { PROFESSIONAL_TAX_MONTHLY_PAISE, suggestSalary } from "@/lib/cms/salary-autofill";
import type { SalaryProfile } from "@/lib/cms/payroll";
import type { PayslipDetails } from "@/lib/cms/payroll";
import { FormMessage, Label, SubmitButton } from "@/components/admin/form-bits";
import { buttonClass, inputClass } from "@/components/admin/ui";
import type { FormState } from "@/app/admin/actions";

const rupees = (paise: number | null | undefined) => paise == null ? "" : (paise / 100).toFixed(2);

const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
const toPaise = (text: string) => {
  const amount = Math.round(Number(text) * 100);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

type AmountKey = "basic" | "hra" | "allowance" | "professional_tax" | "tds";

export function SalaryForm({ userId, initial }: { userId: number; initial: SalaryProfile | null }) {
  const [state, action] = useActionState<FormState, FormData>(saveSalaryAction, {});
  const [amounts, setAmounts] = useState<Record<AmountKey, string>>({
    basic: rupees(initial?.basicPaise),
    hra: rupees(initial?.hraPaise),
    allowance: rupees(initial?.allowancePaise),
    professional_tax: rupees(initial?.professionalTaxPaise ?? PROFESSIONAL_TAX_MONTHLY_PAISE),
    tds: rupees(initial?.tdsPaise),
  });
  const [pf, setPf] = useState(initial?.pfEnabled ?? true);
  const [ctc, setCtc] = useState(() => (initial ? String(Math.round(((initial.basicPaise + initial.hraPaise + initial.allowancePaise) * 12) / 100)) : ""));
  const [metro, setMetro] = useState(false);
  const [fillNote, setFillNote] = useState("");
  const [pan, setPan] = useState(initial?.pan ?? "");
  const [uan, setUan] = useState(initial?.uan ?? "");
  const [pfNumber, setPfNumber] = useState(initial?.pf_number ?? "");
  const [esiNumber, setEsiNumber] = useState(initial?.esi_number ?? "");
  const [ifsc, setIfsc] = useState(initial?.ifsc ?? "");
  const [bankName, setBankName] = useState(initial?.bank_name ?? "");
  const [bankHint, setBankHint] = useState("");
  const [looking, startLookup] = useTransition();
  const lookupSequence = useRef(0);
  const autoFilledBank = useRef<{ ifsc: string; name: string } | null>(null);

  const autofill = () => {
    try {
      const suggested = suggestSalary(Math.round(Number(ctc) * 100), metro);
      setAmounts({
        basic: rupees(suggested.basicPaise),
        hra: rupees(suggested.hraPaise),
        allowance: rupees(suggested.allowancePaise),
        professional_tax: rupees(suggested.professionalTaxPaise),
        tds: rupees(suggested.tdsPaise),
      });
      setPf(true);
      setFillNote("Filled from CTC. Check the amounts, then save.");
    } catch (error) {
      setFillNote(error instanceof Error ? error.message : "Enter a valid annual CTC.");
    }
  };

  const lookupBank = (code: string) => {
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) return;
    const sequence = ++lookupSequence.current;
    startLookup(async () => {
      const result = await lookupIfscAction(code);
      if (lookupSequence.current !== sequence) return;
      if (result.bank) {
        setBankName(result.bank);
        setBankHint(result.branch ? `Branch: ${result.branch}` : "");
        autoFilledBank.current = { ifsc: code, name: result.bank };
      } else setBankHint(result.error ?? "");
    });
  };

  const changeIfsc = (value: string) => {
    const code = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    lookupSequence.current++;
    const previousAutoFill = autoFilledBank.current;
    if (previousAutoFill && previousAutoFill.ifsc !== code) {
      if (bankName === previousAutoFill.name) setBankName("");
      autoFilledBank.current = null;
    }
    setIfsc(code);
    setBankHint("");
    if (code.length === 11) lookupBank(code);
  };

  const preview = (() => {
    try {
      return computePay({
        salary: {
          basicPaise: toPaise(amounts.basic),
          hraPaise: toPaise(amounts.hra),
          allowancePaise: toPaise(amounts.allowance),
          pfEnabled: pf,
          professionalTaxPaise: toPaise(amounts.professional_tax),
          tdsPaise: toPaise(amounts.tds),
        },
        daysInMonth: 30,
        employedDays: 30,
        lopDays: 0,
      });
    } catch {
      return null;
    }
  })();

  const fields: [AmountKey, string][] = [
    ["basic", "Basic pay (₹ / month)"],
    ["hra", "HRA (₹ / month)"],
    ["allowance", "Special allowance (₹ / month)"],
    ["professional_tax", "Professional tax (₹ / month)"],
    ["tds", "TDS (₹ / month)"],
  ];

  return <form action={action} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
    <input type="hidden" name="user_id" value={userId} />
    <div className="grid gap-6">
      <section className="rounded-2xl border border-[#2f56d8]/20 bg-[linear-gradient(135deg,rgb(47_86_216/0.08),rgb(34_211_238/0.06))] p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">Auto-fill from CTC</h2>
        <p className="mt-1 text-xs text-muted-foreground">Basic is 50% of gross, HRA is 40% of basic (50% in metros), and the rest is special allowance. TDS is an estimate under the new tax regime. Haryana has no professional tax.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="min-w-40 flex-1 text-xs font-medium">Annual CTC (₹)<input value={ctc} onChange={(event) => setCtc(event.target.value)} type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 600000" className={`${inputClass} mt-1`} /></label>
          <label className="text-xs font-medium">City<select value={metro ? "metro" : "other"} onChange={(event) => setMetro(event.target.value === "metro")} className={`${inputClass} mt-1`}><option value="other">Non-metro (HRA 40%)</option><option value="metro">Metro (HRA 50%)</option></select></label>
          <button type="button" onClick={autofill} className={buttonClass.primary}>Auto-fill</button>
        </div>
        {fillNote ? <p className="mt-2 text-xs font-medium text-[#2f56d8] dark:text-[#8fb0ff]" role="status">{fillNote}</p> : null}
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {fields.map(([name, label]) => <div key={name}><Label htmlFor={`salary-${name}`}>{label}</Label><input id={`salary-${name}`} name={name} type="number" min="0" step="0.01" required value={amounts[name]} onChange={(event) => setAmounts((current) => ({ ...current, [name]: event.target.value }))} className={inputClass} /></div>)}
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" name="pf_enabled" checked={pf} onChange={(event) => setPf(event.target.checked)} className="size-4 accent-[#2f56d8]" /> Provident fund (12% of basic, up to ₹1,800)</label>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="salary-pan">PAN</Label><input id="salary-pan" name="pan" maxLength={10} value={pan} onChange={(event) => setPan(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} pattern="[A-Z]{5}[0-9]{4}[A-Z]" title="10 characters, e.g. ABCDE1234F" placeholder="ABCDE1234F" className={inputClass} /></div>
        <div><Label htmlFor="salary-uan">UAN</Label><input id="salary-uan" name="uan" inputMode="numeric" maxLength={12} value={uan} onChange={(event) => setUan(event.target.value.replace(/\D/g, "").slice(0, 12))} pattern="[0-9]{12}" title="12 digits" placeholder="12-digit UAN" className={inputClass} /></div>
        <div><Label htmlFor="salary-pf-number">PF number</Label><input id="salary-pf-number" name="pf_number" maxLength={26} value={pfNumber} onChange={(event) => setPfNumber(event.target.value.toUpperCase().replace(/[^A-Z0-9/]/g, ""))} pattern="[A-Z0-9/]{1,26}" title="Up to 26 letters, numbers or slashes" className={inputClass} /></div>
        <div><Label htmlFor="salary-esi-number">ESI number</Label><input id="salary-esi-number" name="esi_number" inputMode="numeric" maxLength={17} value={esiNumber} onChange={(event) => setEsiNumber(event.target.value.replace(/\D/g, "").slice(0, 17))} pattern="([0-9]{10}|[0-9]{17})" title="10 or 17 digits" className={inputClass} /></div>
        <div><Label htmlFor="salary-ifsc">IFSC</Label><input id="salary-ifsc" name="ifsc" maxLength={11} value={ifsc} onChange={(event) => changeIfsc(event.target.value)} pattern="[A-Z]{4}0[A-Z0-9]{6}" title="11 characters, e.g. HDFC0001234" placeholder="HDFC0001234" className={inputClass} />{looking ? <p className="mt-1 text-xs text-muted-foreground">Looking up bank…</p> : bankHint ? <p className="mt-1 text-xs text-muted-foreground">{bankHint}</p> : null}</div>
        <div><Label htmlFor="salary-bank-name">Bank name</Label><input id="salary-bank-name" name="bank_name" maxLength={100} value={bankName} onChange={(event) => { lookupSequence.current++; autoFilledBank.current = null; setBankName(event.target.value); }} placeholder="Filled from IFSC" className={inputClass} /></div>
        <div><Label htmlFor="salary-account">Bank account number</Label><input id="salary-account" name="bank_account" inputMode="numeric" maxLength={18} pattern="[0-9]{9,18}" title="9–18 digits" defaultValue={initial?.bank_account} className={inputClass} /></div>
      </section>
      <div><FormMessage state={state} /><SubmitButton disabled={looking}>Save salary profile</SubmitButton></div>
    </div>
    <aside className="h-fit rounded-2xl border border-border bg-background/60 p-5 lg:sticky lg:top-24">
      <h2 className="text-sm font-semibold text-foreground">Monthly preview</h2>
      <p className="text-xs text-muted-foreground">For a full month with no unpaid days</p>
      {preview ? <>
        <dl className="mt-4 grid gap-2 text-sm">
          {preview.earnings.map((line) => <div key={line.label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{line.label}</dt><dd className="tabular-nums">{inr(line.paise)}</dd></div>)}
          <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold"><dt>Gross</dt><dd className="tabular-nums">{inr(preview.grossPaise)}</dd></div>
          {preview.deductions.map((line) => <div key={line.label} className="flex justify-between gap-3 text-red-700 dark:text-red-300"><dt>{line.label}</dt><dd className="tabular-nums">−{inr(line.paise)}</dd></div>)}
        </dl>
        <div className="mt-4 rounded-xl bg-[linear-gradient(135deg,#2f56d8,#0a8ea6)] p-4 text-white">
          <p className="text-xs opacity-80">Take-home pay</p>
          <p className="font-display text-2xl font-semibold tabular-nums">{inr(preview.netPaise)}</p>
          <p className="mt-1 text-xs opacity-80">{inr(preview.grossPaise * 12)} gross a year</p>
        </div>
      </> : <p className="mt-4 text-sm text-muted-foreground">Enter a basic pay above ₹0 to see the preview.</p>}
    </aside>
  </form>;
}

export function GenerateEmployeeCodesForm() {
  const [state, action] = useActionState<FormState, FormData>(generateMissingEmployeeCodesAction, {});
  return <form action={action} className="flex flex-wrap items-center gap-3">
    <SubmitButton>Generate missing employee codes</SubmitButton>
    <FormMessage state={state} />
  </form>;
}

export function CreateRunForm({ month }: { month: string }) {
  const [state, action] = useActionState<FormState, FormData>(createPayrollRunAction, {});
  return <form action={action} className="flex flex-wrap items-end gap-3"><label className="text-sm font-medium">Month<input name="month" type="month" required defaultValue={month} className={`${inputClass} mt-1`} /></label><SubmitButton>Create draft run</SubmitButton><FormMessage state={state} /></form>;
}

export function PayslipEditForm({ slip }: { slip: PayslipDetails }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [state, action] = useActionState<FormState, FormData>(async (previous, formData) => {
    const result = await updatePayslipAction(previous, formData);
    if (result.ok) {
      setOpen(false);
      setSaved(true);
    }
    return result;
  }, {});
  return <div className="grid gap-2">
    <div className="flex items-center gap-2">
      <button type="button" aria-expanded={open} onClick={() => { setSaved(false); setOpen((current) => !current); }} className={buttonClass.secondary}>Edit slip</button>
      {saved ? <span role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Saved</span> : null}
    </div>
    {open ? <form action={action} className="grid gap-3 rounded-xl border border-border bg-background/50 p-3 sm:grid-cols-4">
      <input type="hidden" name="id" value={slip.id} />
      <label className="text-xs">LOP days<input name="lop_days" type="number" min="0" max={slip.employed_days} step="0.5" defaultValue={slip.lop_days} className={`${inputClass} mt-1`} /></label>
      <label className="text-xs">Bonus (₹)<input name="bonus" type="number" min="0" step="0.01" defaultValue={rupees(slip.bonus_paise)} className={`${inputClass} mt-1`} /></label>
      <label className="text-xs">Other deductions (₹)<input name="other_deduction" type="number" min="0" step="0.01" defaultValue={rupees(slip.other_deduction_paise)} className={`${inputClass} mt-1`} /></label>
      <label className="text-xs">Note<input name="note" maxLength={500} defaultValue={slip.note} className={`${inputClass} mt-1`} /></label>
      <div className="flex flex-col justify-end gap-2"><SubmitButton variant="secondary">Save draft slip</SubmitButton>{state.error ? <FormMessage state={state} /> : null}</div>
    </form> : null}
  </div>;
}

export function PayrollOperation({ id, operation, label, confirm }: { id: number; operation: string; label: string; confirm?: string }) {
  const [state, action] = useActionState<FormState, FormData>(payrollOperationAction, {});
  return <form action={action} onSubmit={(event) => { if (confirm && !window.confirm(confirm)) event.preventDefault(); }} className="flex flex-col items-start gap-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="operation" value={operation} /><SubmitButton variant={operation === "delete-run" || operation === "remove-slip" ? "danger" : "secondary"}>{label}</SubmitButton><FormMessage state={state} /></form>;
}

export function PayslipToolbar({ backHref, fileName, autoPrint }: { backHref: string; fileName: string; autoPrint: boolean }) {
  useEffect(() => {
    document.title = fileName;
    if (!autoPrint) return;
    const timer = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(timer);
  }, [autoPrint, fileName]);
  return <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-3 print:hidden">
    <a href={backHref} className="text-sm font-medium text-[#334155] hover:underline">← Back to Core</a>
    <button type="button" onClick={() => window.print()} className={buttonClass.primary}>Download PDF</button>
  </div>;
}
