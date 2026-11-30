import { describe, expect, it } from "vitest";

import { computePay, employedDaysIn, lopFromCells, type SalaryStructure } from "@/lib/cms/payroll-calc";

const salary: SalaryStructure = {
  basicPaise: 2_500_000, // ₹25,000
  hraPaise: 1_000_000, // ₹10,000
  allowancePaise: 500_000, // ₹5,000
  pfEnabled: true,
  professionalTaxPaise: 20_000, // ₹200
  tdsPaise: 150_000, // ₹1,500
};

describe("computePay", () => {
  it("pays the full month with capped PF", () => {
    const pay = computePay({ salary, daysInMonth: 30, employedDays: 30, lopDays: 0 });
    expect(pay.paidDays).toBe(30);
    expect(pay.grossPaise).toBe(4_000_000);
    expect(pay.deductions).toEqual([
      { label: "Provident fund", paise: 180_000 },
      { label: "Professional tax", paise: 20_000 },
      { label: "Income tax (TDS)", paise: 150_000 },
    ]);
    expect(pay.netPaise).toBe(4_000_000 - 350_000);
  });

  it("prorates for loss of pay and charges PF on earned basic below the ceiling", () => {
    const pay = computePay({ salary: { ...salary, basicPaise: 1_200_000 }, daysInMonth: 31, employedDays: 31, lopDays: 1.5 });
    expect(pay.paidDays).toBe(29.5);
    expect(pay.earnings[0]).toEqual({ label: "Basic", paise: Math.round((1_200_000 * 29.5) / 31) });
    expect(pay.deductions[0]).toEqual({ label: "Provident fund", paise: Math.round(Math.round((1_200_000 * 29.5) / 31) * 0.12) });
  });

  it("handles mid-month joiners, bonus and other deductions", () => {
    const pay = computePay({ salary: { ...salary, pfEnabled: false }, daysInMonth: 30, employedDays: 15, lopDays: 0, bonusPaise: 100_000, otherDeductionPaise: 5_000 });
    expect(pay.grossPaise).toBe(2_000_000 + 100_000);
    expect(pay.deductions.map((line) => line.label)).toEqual(["Professional tax", "Income tax (TDS)", "Other deductions"]);
    expect(pay.netPaise).toBe(2_100_000 - 175_000);
  });

  it("skips fixed deductions when nothing is paid", () => {
    const pay = computePay({ salary, daysInMonth: 30, employedDays: 10, lopDays: 10 });
    expect(pay.grossPaise).toBe(0);
    expect(pay.deductions).toEqual([]);
    expect(pay.netPaise).toBe(0);
  });

  it("rejects bad input", () => {
    expect(() => computePay({ salary, daysInMonth: 30, employedDays: 30, lopDays: 0.3 })).toThrow();
    expect(() => computePay({ salary, daysInMonth: 30, employedDays: 31, lopDays: 0 })).toThrow();
    expect(() => computePay({ salary, daysInMonth: 30, employedDays: 5, lopDays: 6 })).toThrow();
    expect(() => computePay({ salary: { ...salary, basicPaise: 0 }, daysInMonth: 30, employedDays: 30, lopDays: 0 })).toThrow();
    expect(() => computePay({ salary: { ...salary, tdsPaise: 5_000_000 }, daysInMonth: 30, employedDays: 30, lopDays: 0 })).toThrow(/more than gross/);
  });
});

describe("attendance helpers", () => {
  it("counts employed days from joining", () => {
    const days = ["2026-11-01", "2026-11-02", "2026-11-03"];
    expect(employedDaysIn(days, null)).toBe(3);
    expect(employedDaysIn(days, "2026-11-02")).toBe(2);
    expect(employedDaysIn(days, "2026-10-01")).toBe(3);
  });

  it("counts only employment days through the exit date and ignores later LOP", () => {
    const days = Array.from({ length: 30 }, (_, index) => `2026-11-${String(index + 1).padStart(2, "0")}`);
    expect(employedDaysIn(days, "2026-11-01", "2026-11-15")).toBe(15);
    expect(lopFromCells([
      { day: "2026-11-14", code: "A" as const, leave: null },
    ], "2026-11-01", "2026-11-15")).toBe(1);
    expect(lopFromCells([
      { day: "2026-11-16", code: "A" as const, leave: null },
      { day: "2026-11-30", code: "A" as const, leave: null },
    ], "2026-11-01", "2026-11-15")).toBe(0);
  });

  it("counts absences and unpaid leave as loss of pay, ignoring days before joining", () => {
    const cells = [
      { day: "2026-11-01", code: "A" as const, leave: null },
      { day: "2026-11-02", code: "A" as const, leave: null },
      { day: "2026-11-03", code: "L" as const, leave: "Unpaid" },
      { day: "2026-11-04", code: "L" as const, leave: "Casual" },
      { day: "2026-11-05", code: "HL" as const, leave: "Unpaid" },
      { day: "2026-11-06", code: "P" as const, leave: null },
    ];
    expect(lopFromCells(cells, "2026-11-02")).toBe(2.5);
    expect(lopFromCells(cells, null)).toBe(3.5);
  });
});
