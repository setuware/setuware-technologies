import type { DayCell } from "./attendance";

/** Monthly salary structure, all amounts in paise. */
export interface SalaryStructure {
  basicPaise: number;
  hraPaise: number;
  allowancePaise: number;
  pfEnabled: boolean;
  professionalTaxPaise: number;
  tdsPaise: number;
}

export interface PayInput {
  salary: SalaryStructure;
  daysInMonth: number;
  /** Calendar days in the month on or after the joining date. */
  employedDays: number;
  /** Loss-of-pay days, in steps of 0.5. */
  lopDays: number;
  bonusPaise?: number;
  otherDeductionPaise?: number;
}

export interface PayLine {
  label: string;
  paise: number;
}

export interface PayResult {
  paidDays: number;
  earnings: PayLine[];
  deductions: PayLine[];
  grossPaise: number;
  deductionsPaise: number;
  netPaise: number;
}

export const PF_RATE = 0.12;
/** Statutory PF wage ceiling (₹15,000 basic), so employee PF is at most ₹1,800. */
export const PF_WAGE_CEILING_PAISE = 1_500_000;
export const MAX_MONTHLY_COMPONENT_PAISE = 100_000_000;

const money = (value: number) => Number.isInteger(value) && value >= 0 && value <= MAX_MONTHLY_COMPONENT_PAISE;

export function validateSalary(salary: SalaryStructure): void {
  for (const value of [salary.basicPaise, salary.hraPaise, salary.allowancePaise, salary.professionalTaxPaise, salary.tdsPaise]) {
    if (!money(value)) throw new Error("Salary amounts must be between ₹0 and ₹10,00,000 a month.");
  }
  if (salary.basicPaise <= 0) throw new Error("Basic pay must be more than ₹0.");
}

export function computePay(input: PayInput): PayResult {
  const { salary, daysInMonth, employedDays, lopDays } = input;
  const bonus = input.bonusPaise ?? 0;
  const other = input.otherDeductionPaise ?? 0;
  validateSalary(salary);
  if (!money(bonus) || !money(other)) throw new Error("Adjustments must be between ₹0 and ₹10,00,000.");
  if (!Number.isInteger(daysInMonth) || daysInMonth < 28 || daysInMonth > 31) throw new Error("Invalid month length.");
  if (!Number.isInteger(employedDays) || employedDays < 0 || employedDays > daysInMonth) throw new Error("Invalid employed days.");
  if (!Number.isInteger(lopDays * 2) || lopDays < 0 || lopDays > employedDays) throw new Error("Loss-of-pay days must be between 0 and the days employed, in half days.");

  const paidDays = employedDays - lopDays;
  const prorate = (paise: number) => Math.round((paise * paidDays) / daysInMonth);
  const basic = prorate(salary.basicPaise);
  const earnings: PayLine[] = [
    { label: "Basic", paise: basic },
    { label: "House rent allowance", paise: prorate(salary.hraPaise) },
    { label: "Special allowance", paise: prorate(salary.allowancePaise) },
    { label: "Bonus", paise: bonus },
  ].filter((line, index) => index === 0 || line.paise > 0);

  const working = paidDays > 0;
  const deductions: PayLine[] = [
    { label: "Provident fund", paise: salary.pfEnabled ? Math.round(Math.min(basic, PF_WAGE_CEILING_PAISE) * PF_RATE) : 0 },
    { label: "Professional tax", paise: working ? salary.professionalTaxPaise : 0 },
    { label: "Income tax (TDS)", paise: working ? salary.tdsPaise : 0 },
    { label: "Other deductions", paise: other },
  ].filter((line) => line.paise > 0);

  const grossPaise = earnings.reduce((sum, line) => sum + line.paise, 0);
  const deductionsPaise = deductions.reduce((sum, line) => sum + line.paise, 0);
  if (deductionsPaise > grossPaise) throw new Error("Deductions are more than gross pay; reduce the deductions or loss-of-pay days.");
  return { paidDays, earnings, deductions, grossPaise, deductionsPaise, netPaise: grossPaise - deductionsPaise };
}

/** Days in the month within the employee's [joined, exit] dates. */
export function employedDaysIn(days: string[], joined: string | null, exitOn: string | null = null): number {
  return days.filter((day) => (!joined || day >= joined) && (!exitOn || day <= exitOn)).length;
}

/**
 * Loss of pay from an attendance register row: absent days count 1, unpaid
 * leave 1 (0.5 for a half day). Days before joining never count.
 */
export function lopFromCells(cells: Pick<DayCell, "day" | "code" | "leave">[], joined: string | null, exitOn: string | null = null): number {
  let lop = 0;
  for (const cell of cells) {
    if ((joined && cell.day < joined) || (exitOn && cell.day > exitOn)) continue;
    if (cell.code === "A") lop += 1;
    else if (cell.code === "L" && cell.leave === "Unpaid") lop += 1;
    else if (cell.code === "HL" && cell.leave === "Unpaid") lop += 0.5;
  }
  return lop;
}
