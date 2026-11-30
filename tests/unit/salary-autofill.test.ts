import { describe, expect, it } from "vitest";

import { estimateAnnualTax, suggestSalary } from "@/lib/cms/salary-autofill";

describe("estimateAnnualTax", () => {
  it("is nil up to ₹12 lakh taxable income", () => {
    expect(estimateAnnualTax(1_200_000)).toBe(0);
    expect(estimateAnnualTax(1_275_000)).toBe(0);
  });

  it("applies marginal relief just above the rebate limit", () => {
    // Taxable 12,15,000: slab tax 62,250, relief caps it at 15,000; plus 4% cess.
    expect(estimateAnnualTax(1_290_000)).toBe(15_600);
  });

  it("uses slab rates beyond the relief band", () => {
    // Taxable 14,25,000: 20,000 + 40,000 + 33,750 = 93,750; plus 4% cess.
    expect(estimateAnnualTax(1_500_000)).toBe(97_500);
  });
});

describe("suggestSalary", () => {
  it("splits a ₹12 lakh CTC for a non-metro office", () => {
    expect(suggestSalary(120_000_000, false)).toEqual({
      basicPaise: 5_000_000,
      hraPaise: 2_000_000,
      allowancePaise: 3_000_000,
      pfEnabled: true,
      professionalTaxPaise: 0,
      tdsPaise: 0,
    });
  });

  it("uses 50% HRA in metros and spreads TDS monthly", () => {
    const salary = suggestSalary(150_000_000, true);
    expect(salary.hraPaise).toBe(3_125_000);
    expect(salary.basicPaise + salary.hraPaise + salary.allowancePaise).toBe(12_500_000);
    expect(salary.tdsPaise).toBe(812_500);
  });

  it("rejects invalid CTC", () => {
    expect(() => suggestSalary(0, false)).toThrow();
    expect(() => suggestSalary(1.5, false)).toThrow();
  });
});
