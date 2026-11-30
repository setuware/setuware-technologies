"use server";

import { refresh } from "next/cache";

import { parseAmountPaise } from "@/lib/cms/expense-types";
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
  try {
    saveSalary(Number(form.get("user_id")), {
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
    }, actor.id);
    refresh();
    return { ok: "Salary profile saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Salary could not be saved." };
  }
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
      const skippedOwnSlips = recalculateRun(id, actor.id);
      refresh();
      return { ok: skippedOwnSlips > 0 ? "Your own payslip wasn't recalculated — someone else must recalculate it." : "Payroll updated." };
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
