"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { parseAmountPaise } from "@/lib/cms/expense-types";
import { audit, can, listUsers, nextEmployeeCode, updateEmployment } from "@/lib/cms/auth";
import { getDb } from "@/lib/cms/db";
import { createRun, deleteRun, finalizeRun, markRunPaid, recalculateRun, removeSlip, saveSalary, updateSlip } from "@/lib/cms/payroll";
import { requireUser } from "@/lib/cms/session";

import type { FormState } from "./actions";

const value = (form: FormData, key: string, max = 100) => String(form.get(key) ?? "").trim().slice(0, max);
function paise(form: FormData, key: string): number {
  const amount = parseAmountPaise(value(form, key, 24));
  if (!Number.isInteger(amount) || amount < 0) throw new Error("Enter a valid amount in rupees.");
  return amount;
}

export async function saveSalaryAction(_state: FormState, form: FormData): Promise<FormState> {
  const actor = await requireUser("payroll.manage");
  const userId = Number(form.get("user_id"));
  try {
    saveSalary(userId, {
      basicPaise: paise(form, "basic"),
      hraPaise: paise(form, "hra"),
      allowancePaise: paise(form, "allowance"),
      pfEnabled: form.get("pf_enabled") === "on",
      professionalTaxPaise: paise(form, "professional_tax"),
      tdsPaise: paise(form, "tds"),
      pan: value(form, "pan", 20),
      bankName: value(form, "bank_name", 100),
      bankAccount: value(form, "bank_account", 20),
      ifsc: value(form, "ifsc", 20),
      uan: value(form, "uan", 20),
      pfNumber: value(form, "pf_number", 30),
      esiNumber: value(form, "esi_number", 20),
    }, actor.id);
    refresh();
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Salary could not be saved." };
  }
  redirect(`/admin/payroll?saved=${userId}`);
}

export async function generateMissingEmployeeCodesAction(_state: FormState): Promise<FormState> {
  const actor = await requireUser();
  if (!can(actor, "users.manage") && !can(actor, "payroll.manage")) return { error: "You do not have permission to generate employee codes." };
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  let assigned = 0;
  try {
    const missing = listUsers().filter((member) => !member.employeeCode.trim()).sort((a, b) => a.id - b.id);
    for (const member of missing) {
      updateEmployment(member.id, { employeeCode: nextEmployeeCode(), employmentType: member.employmentType, exitOn: member.exitOn });
      assigned += 1;
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    return { error: error instanceof Error ? error.message : "Employee codes could not be generated." };
  }
  audit(actor.name, "generated missing employee codes", "employees", `${assigned} users`);
  refresh();
  return { ok: assigned ? `Generated employee codes for ${assigned} employee(s).` : "All employees already have employee codes." };
}

export async function createPayrollRunAction(_state: FormState, form: FormData): Promise<FormState> {
  const actor = await requireUser("payroll.manage");
  try {
    const id = createRun(value(form, "month", 7), actor.id);
    refresh();
    return { ok: `Payroll run #${id} created.` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Payroll run could not be created." };
  }
}

export async function updatePayslipAction(_state: FormState, form: FormData): Promise<FormState> {
  const actor = await requireUser("payroll.manage");
  try {
    updateSlip(Number(form.get("id")), {
      lopDays: Number(value(form, "lop_days", 12)),
      bonusPaise: paise(form, "bonus"),
      otherDeductionPaise: paise(form, "other_deduction"),
      note: value(form, "note", 500),
    }, actor.id);
    refresh();
    return { ok: "Draft payslip saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Payslip could not be saved." };
  }
}

export async function payrollOperationAction(_state: FormState, form: FormData): Promise<FormState> {
  const actor = await requireUser("payroll.manage");
  const id = Number(form.get("id"));
  const operation = value(form, "operation", 20);
  try {
    if (operation === "recalculate") {
      const { skippedOwnSlips, added, removed } = recalculateRun(id, actor.id);
      refresh();
      return { ok: `Payroll updated.${added > 0 ? ` Added ${added} employee(s).` : ""}${removed > 0 ? ` Removed ${removed} employee(s).` : ""}${skippedOwnSlips > 0 ? " Your own payslip wasn't recalculated — someone else must recalculate it." : ""}` };
    } else if (operation === "finalize") finalizeRun(id, actor.id);
    else if (operation === "paid") markRunPaid(id, actor.id);
    else if (operation === "delete-run") deleteRun(id, actor.id);
    else if (operation === "remove-slip") removeSlip(id, actor.id);
    else return { error: "Choose a payroll action." };
    refresh();
    return { ok: "Payroll updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Payroll could not be updated." };
  }
}

/** Looks up a bank and branch for an IFSC so the salary form can fill the bank name. */
export async function lookupIfscAction(code: string): Promise<{ bank?: string; branch?: string; error?: string }> {
  await requireUser("payroll.manage");
  const ifsc = String(code ?? "").trim().toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return { error: "Enter a valid 11-character IFSC." };
  try {
    const response = await fetch(`https://ifsc.razorpay.com/${ifsc}`, { signal: AbortSignal.timeout(4000), cache: "force-cache" });
    if (response.status === 404) return { error: "No bank branch found for this IFSC." };
    if (!response.ok) return { error: "Bank lookup is unavailable; enter the bank name yourself." };
    const data = (await response.json()) as { BANK?: unknown; BRANCH?: unknown; CITY?: unknown };
    const bank = typeof data.BANK === "string" ? data.BANK.slice(0, 100) : "";
    const branch = [data.BRANCH, data.CITY].filter((part): part is string => typeof part === "string" && part.length > 0).join(", ").slice(0, 160);
    return bank ? { bank, branch } : { error: "No bank branch found for this IFSC." };
  } catch {
    return { error: "Bank lookup is unavailable; enter the bank name yourself." };
  }
}
