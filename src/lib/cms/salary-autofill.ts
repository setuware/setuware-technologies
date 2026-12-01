import type { SalaryStructure } from "./payroll-calc";

/** New-regime slabs (Budget 2025): [upper bound in rupees, rate]. */
const NEW_REGIME_SLABS: [number, number][] = [
  [400_000, 0],
  [800_000, 0.05],
  [1_200_000, 0.1],
  [1_600_000, 0.15],
  [2_000_000, 0.2],
  [2_400_000, 0.25],
  [Number.POSITIVE_INFINITY, 0.3],
];
export const STANDARD_DEDUCTION = 75_000;
/** Section 87A: no tax up to this taxable income, with marginal relief just above it. */
export const REBATE_LIMIT = 1_200_000;
const CESS = 0.04;
/** The office is in Haryana, which levies no professional tax. */
export const PROFESSIONAL_TAX_MONTHLY_PAISE = 0;
export const MAX_ANNUAL_CTC_PAISE = 1_200_000_000;

/** Estimated annual income tax in rupees for a salaried employee under the new regime (surcharge ignored). */
export function estimateAnnualTax(annualGross: number): number {
  const taxable = Math.max(0, annualGross - STANDARD_DEDUCTION);
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of NEW_REGIME_SLABS) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  if (taxable <= REBATE_LIMIT) return 0;
  tax = Math.min(tax, taxable - REBATE_LIMIT);
  return Math.round(tax * (1 + CESS));
}

/**
 * Split an annual CTC (treated as annual gross pay) into a monthly structure:
 * basic is 50% of gross, HRA is 50% (metro) or 40% of basic, the rest is special allowance.
 */
export function suggestSalary(annualCtcPaise: number, metro: boolean): SalaryStructure {
  if (!Number.isInteger(annualCtcPaise) || annualCtcPaise <= 0 || annualCtcPaise > MAX_ANNUAL_CTC_PAISE) {
    throw new Error("Enter an annual CTC between ₹1 and ₹12 crore.");
  }
  const monthly = Math.round(annualCtcPaise / 12);
  const basicPaise = Math.round(monthly * 0.5);
  const hraPaise = Math.round(basicPaise * (metro ? 0.5 : 0.4));
  const tdsRupees = Math.round(estimateAnnualTax(annualCtcPaise / 100) / 12);
  return {
    basicPaise,
    hraPaise,
    allowancePaise: monthly - basicPaise - hraPaise,
    pfEnabled: true,
    professionalTaxPaise: PROFESSIONAL_TAX_MONTHLY_PAISE,
    tdsPaise: tdsRupees * 100,
  };
}
