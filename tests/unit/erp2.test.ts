import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearAttendanceRange, daysInMonth, listHolidays, markAttendanceRange, recordFor, removeHoliday, setAttendance, workingDays } from "@/lib/cms/attendance";
import { parseIndiaHolidays } from "@/lib/cms/india-holidays";
import { createUser, deleteUser, updateUser } from "@/lib/cms/auth";
import { assignAsset, assetHistory, createAsset, getAsset, markRepaired, reportIssue, retireAsset, returnAsset, sendToRepair } from "@/lib/cms/assets";
import { getDb, resetDb } from "@/lib/cms/db";
import { computePay } from "@/lib/cms/payroll-calc";
import { createRun, finalizeRun, getPayslip, getRun, getSalary, listPayslipsFor, listSlipsForRun, markRunPaid, recalculateRun, removeSlip, saveSalary, updateSlip } from "@/lib/cms/payroll";
import type { SalaryInput } from "@/lib/cms/payroll";
import { amountInWords } from "@/lib/cms/payroll-words";
import { notify } from "@/lib/cms/notify";

vi.mock("@/lib/cms/notify", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/cms/notify")>();
  return { ...actual, notify: vi.fn() };
});

beforeEach(() => resetDb());
afterEach(() => resetDb());

async function member(email: string, role = "developer") {
  return createUser({ email, name: email.split("@")[0], role, password: "ValidPass123", temporary: false });
}

const salary = (overrides: Partial<SalaryInput> = {}): SalaryInput => ({
  basicPaise: 300_000,
  hraPaise: 100_000,
  allowancePaise: 50_000,
  pfEnabled: true,
  professionalTaxPaise: 0,
  tdsPaise: 0,
  pan: "",
  bankName: "",
  bankAccount: "",
  ifsc: "",
  uan: "",
  pfNumber: "",
  esiNumber: "",
  ...overrides,
});

describe("equipment", () => {
  it("enforces assignment, issue reporting, return, repair and retirement transitions", async () => {
    const owner = await member("owner@example.com", "owner");
    const holder = await member("holder@example.com");
    const other = await member("other@example.com");
    const id = createAsset({ tag: "LAP-1", name: "MacBook", category: "Laptop", serial: "AB123" }, owner.id);
    expect(() => assignAsset(id, holder.id, owner.id)).not.toThrow();
    expect(() => assignAsset(id, other.id, owner.id)).toThrow("Only available equipment can be assigned.");
    expect(() => reportIssue(id, other.id, "Keyboard is broken")).toThrow("Equipment not found.");
    expect(() => reportIssue(id, holder.id, "x")).toThrow("3–500");
    reportIssue(id, holder.id, "Keyboard is broken");
    returnAsset(id, owner.id, "No visible damage");
    assignAsset(id, holder.id, owner.id);
    sendToRepair(id, owner.id, "Replace keyboard");
    markRepaired(id, owner.id);
    retireAsset(id, owner.id);
    expect(getAsset(id)?.status).toBe("retired");
    expect(() => assignAsset(id, holder.id, owner.id)).toThrow("Only available equipment");
    expect(assetHistory(id).map((event) => event.kind)).toEqual(["retired", "repaired", "repair", "returned", "assigned", "returned", "issue", "assigned", "added"]);
  });

  it("validates and uniquely reserves case-insensitive asset tags", async () => {
    const owner = await member("owner@example.com", "owner");
    createAsset({ tag: "EQ-1", name: "Display", category: "Monitor" }, owner.id);
    expect(() => createAsset({ tag: "eq-1", name: "Another display", category: "Monitor" }, owner.id)).toThrow("already in use");
    expect(() => createAsset({ tag: "!", name: "Bad", category: "Other" }, owner.id)).toThrow("Asset tags");
    expect(() => createAsset({ tag: "EQ-2", name: "Screen", category: "Invalid" }, owner.id)).toThrow("category");
    expect(createAsset({ tag: "EQ-3", name: "Display", category: "Monitor", costPaise: 1_000_000_000 }, owner.id)).toBeGreaterThan(0);
    expect(() => createAsset({ tag: "EQ-4", name: "Display", category: "Monitor", costPaise: 1_000_000_001 }, owner.id)).toThrow("Cost");
  });

  it("automatically releases equipment on account disable and removal, preserving the former holder", async () => {
    const owner = await member("owner@example.com", "owner");
    const first = await member("first@example.com");
    const second = await member("second@example.com");
    const one = createAsset({ tag: "EQ-1", name: "Laptop 1", category: "Laptop" }, owner.id);
    const two = createAsset({ tag: "EQ-2", name: "Laptop 2", category: "Laptop" }, owner.id);
    assignAsset(one, first.id, owner.id);
    assignAsset(two, second.id, owner.id);
    updateUser(first.id, { active: false }, owner.id);
    deleteUser(second.id, owner.id);
    expect(getAsset(one)).toMatchObject({ status: "available", assigned_to: null });
    expect(getAsset(two)).toMatchObject({ status: "available", assigned_to: null });
    const events = getDb().prepare("SELECT user_id,note FROM asset_events WHERE kind='returned' ORDER BY id DESC").all() as { user_id: number; note: string }[];
    expect(events).toEqual([
      { user_id: second.id, note: "Returned automatically when the account was removed/deactivated" },
      { user_id: first.id, note: "Returned automatically when the account was removed/deactivated" },
    ]);
  });
});

describe("holidays and bulk attendance", () => {
  it("adds India's public holidays automatically and keeps removed ones removed", () => {
    const holidays = listHolidays("2026");
    expect(holidays).toContainEqual({ day: "2026-08-15", name: "Independence Day" });
    expect(holidays).toContainEqual({ day: "2026-11-08", name: "Diwali" });
    removeHoliday("2026-08-15");
    expect(listHolidays("2026").some((holiday) => holiday.day === "2026-08-15")).toBe(false);
    expect(workingDays("2026-10-01", "2026-10-03")).toEqual(["2026-10-01", "2026-10-03"]);
  });

  it("reads public holidays, not observances, from the calendar feed", () => {
    const ics = ["BEGIN:VEVENT", "DTSTART;VALUE=DATE:20261020", "SUMMARY:Dussehra", "DESCRIPTION:Public holiday", "END:VEVENT", "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20261029", "SUMMARY:Karaka Chaturthi", "DESCRIPTION:Observance", "END:VEVENT", "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270310", "SUMMARY:Ramzan Id (tentative)", "DESCRIPTION:Public holiday", "END:VEVENT"].join("\r\n");
    expect(parseIndiaHolidays(ics, ["2026", "2027"])).toEqual([{ day: "2026-10-20", name: "Dussehra" }, { day: "2027-03-10", name: "Ramzan Id" }]);
  });

  it("marks past working days present without touching existing records", async () => {
    const employee = await member("employee@example.com");
    setAttendance(employee.id, "2026-10-05", "2026-10-05T05:00:00.000Z", "2026-10-05T07:00:00.000Z", "x");
    const result = markAttendanceRange(employee.id, "2026-10-01", "2026-10-10", { inTime: "10:00", outTime: "19:00", by: "Owner", today: "2026-10-09" });
    // 1–8 Oct: Sun 4 Oct off, Gandhi Jayanti 2 Oct off, 5 Oct already recorded, 9–10 Oct not past.
    expect(result).toEqual({ marked: 5, skipped: 1 });
    expect(recordFor(employee.id, "2026-10-05")?.check_out_at).toBe("2026-10-05T07:00:00.000Z");
    expect(recordFor(employee.id, "2026-10-06")?.check_in_at).toBe("2026-10-06T04:30:00.000Z");
    expect(recordFor(employee.id, "2026-10-02")).toBeNull();

    expect(markAttendanceRange(employee.id, "2026-10-05", "2026-10-05", { inTime: "10:00", outTime: "19:00", by: "Owner", today: "2026-10-09", overwrite: true })).toEqual({ marked: 1, skipped: 0 });
    expect(recordFor(employee.id, "2026-10-05")?.check_out_at).toBe("2026-10-05T13:30:00.000Z");
    expect(clearAttendanceRange(employee.id, "2026-10-01", "2026-10-06")).toBe(4);
    expect(recordFor(employee.id, "2026-10-07")).not.toBeNull();
  });
});

describe("payroll", () => {
  it("does not count days before the Core account existed as loss of pay", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    getDb().prepare("UPDATE users SET joined_on='2024-03-01',created_at='2024-04-16T06:00:00.000Z' WHERE id=?").run(employee.id);
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun("2024-04", owner.id);
    const [slip] = listSlipsForRun(runId, owner.id).filter((item) => item.user_id === employee.id);
    expect(slip.employed_days).toBe(30);
    // 16–30 April without check-ins, less two Sundays, are absent; 1–15 April are not.
    expect(slip.lop_days).toBe(13);
  });

  it("explains when salaried employees joined after the payroll month", async () => {
    const owner = await member("owner@example.com", "owner");
    getDb().prepare("UPDATE users SET joined_on=NULL,created_at='2024-05-02T06:00:00.000Z' WHERE id=?").run(owner.id);
    saveSalary(owner.id, salary(), owner.id);
    expect(() => createRun("2024-04", owner.id)).toThrow("owner joined after April 2024. Set the correct joining date");
  });

  it("lets payroll managers, not employees, preview draft payslips", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    getDb().prepare("UPDATE users SET joined_on='2024-04-01',created_at='2024-04-01T00:00:00.000Z' WHERE id=?").run(employee.id);
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun("2024-04", owner.id);
    const [slip] = listSlipsForRun(runId, owner.id).filter((item) => item.user_id === employee.id);
    expect(getPayslip(slip.id, owner.id)?.run_status).toBe("draft");
    expect(getPayslip(slip.id, employee.id)).toBeNull();
    finalizeRun(runId, owner.id);
    expect(getPayslip(slip.id, employee.id)?.run_status).toBe("finalized");
  });

  it("validates PAN, statutory identifiers, IFSC and bank account values and prevents salary self-edits", async () => {
    const owner = await member("owner@example.com", "owner");
    expect(() => saveSalary(owner.id, salary(), owner.id)).not.toThrow();
    const employee = await member("employee@example.com");
    saveSalary(employee.id, salary({ pan: "ABCDE1234F", ifsc: "ABCD0123456", bankAccount: "123456789" }), owner.id);
    saveSalary(employee.id, salary({ uan: "123456789012", pfNumber: "AB/123", esiNumber: "1234567890" }), owner.id);
    expect(() => saveSalary(employee.id, salary({ pan: "invalid" }), owner.id)).toThrow("valid PAN");
    expect(() => saveSalary(employee.id, salary({ ifsc: "BAD" }), owner.id)).toThrow("valid IFSC");
    expect(() => saveSalary(employee.id, salary({ bankAccount: "123" }), owner.id)).toThrow("9–18 digits");
    expect(() => saveSalary(employee.id, salary({ uan: "123" }), owner.id)).toThrow("12 digits");
    expect(() => saveSalary(employee.id, salary({ pfNumber: "A".repeat(27) }), owner.id)).toThrow("26 letters");
    expect(() => saveSalary(employee.id, salary({ esiNumber: "12345" }), owner.id)).toThrow("10 or 17 digits");

    getDb().prepare("UPDATE roles SET permissions=? WHERE key='developer'").run(JSON.stringify(["payroll.view", "payroll.manage"]));
    const payrollManager = await member("manager@example.com");
    expect(() => saveSalary(payrollManager.id, salary(), payrollManager.id)).toThrow("Someone else must change your own salary.");
  });

  it("does not create a payroll run when no eligible employees have salary profiles", async () => {
    const owner = await member("owner@example.com", "owner");
    expect(() => createRun("2024-04", owner.id)).toThrow("No employees have a salary profile for April 2024. Set up salaries first.");
    expect((getDb().prepare("SELECT COUNT(*) AS count FROM payroll_runs").get() as { count: number }).count).toBe(0);
  });

  it("accepts a legacy salary snapshot without statutory identifiers", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, employee.id);
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [slip] = listSlipsForRun(runId, owner.id);
    const snapshot = JSON.parse(slip.salary_json) as Record<string, unknown>;
    delete snapshot.uan;
    delete snapshot.pf_number;
    delete snapshot.esi_number;
    const reorderedSnapshot = Object.fromEntries(Object.entries(snapshot).reverse());
    getDb().prepare("UPDATE payslips SET salary_json=? WHERE id=?").run(JSON.stringify(reorderedSnapshot), slip.id);

    expect(() => finalizeRun(runId, owner.id)).not.toThrow();
  });

  it("excludes employees who left before the month and ignores attendance LOP after exit", async () => {
    const owner = await member("owner@example.com", "owner");
    const former = await member("former@example.com");
    const exiting = await member("exiting@example.com");
    const month = "2026-11";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=?,exit_on=? WHERE id=?").run("2026-01-01T00:00:00.000Z", "2026-01-01", "2026-10-31", former.id);
    getDb().prepare("UPDATE users SET created_at=?,joined_on=?,exit_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, "2026-11-15", exiting.id);
    saveSalary(former.id, salary(), owner.id);
    saveSalary(exiting.id, salary(), owner.id);
    for (const day of daysInMonth(month)) {
      if (day <= "2026-11-15" && new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(exiting.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T12:00:00.000Z"));
    try {
      const runId = createRun(month, owner.id);
      const slips = listSlipsForRun(runId, owner.id);
      expect(slips.map((slip) => slip.user_id)).toEqual([exiting.id]);
      expect(slips[0]).toMatchObject({ exit_on: "2026-11-15", employed_days: 15, lop_days: 0 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("finalizes with the exit-date snapshot calculated on the draft", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=?,exit_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, `${month}-20`, employee.id);
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [before] = listSlipsForRun(runId, owner.id);
    expect(before.exit_on).toBe(`${month}-20`);
    finalizeRun(runId, owner.id);
    expect(listSlipsForRun(runId, owner.id)[0].exit_on).toBe(`${month}-20`);
  });

  it("adds newly profiled eligible employees when recalculating a draft", async () => {
    const owner = await member("owner@example.com", "owner");
    const existing = await member("existing@example.com");
    const added = await member("added@example.com");
    const month = "2024-04";
    for (const user of [existing, added]) getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, user.id);
    saveSalary(existing.id, salary(), owner.id);
    for (const day of daysInMonth(month)) {
      if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(existing.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }

    const runId = createRun(month, owner.id);
    expect(listSlipsForRun(runId, owner.id).map((slip) => slip.user_id)).toEqual([existing.id]);

    saveSalary(added.id, salary(), owner.id);
    for (const day of daysInMonth(month)) {
      if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(added.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }
    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 1, removed: 0 });
    expect(listSlipsForRun(runId, owner.id).map((slip) => slip.user_id).sort((a, b) => a - b)).toEqual([existing.id, added.id].sort((a, b) => a - b));
  });

  it("does not re-add an employee removed from a draft during recalculation", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, employee.id);
    for (const day of daysInMonth(month)) {
      if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(employee.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [slip] = listSlipsForRun(runId, owner.id);

    removeSlip(slip.id, owner.id);

    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 0, removed: 0 });
    expect(listSlipsForRun(runId, owner.id)).toEqual([]);
  });

  it("removes employees who exited before the month and re-adds them if the exit date is cleared", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, employee.id);
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [slip] = listSlipsForRun(runId, owner.id);
    updateSlip(slip.id, { lopDays: 0, bonusPaise: 10_000, otherDeductionPaise: 0 }, owner.id);
    getDb().prepare("UPDATE users SET exit_on=? WHERE id=?").run("2024-03-31", employee.id);

    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 0, removed: 1 });
    expect(listSlipsForRun(runId, owner.id)).toEqual([]);
    expect((getDb().prepare("SELECT COUNT(*) AS count FROM payroll_run_exclusions WHERE run_id=?").get(runId) as { count: number }).count).toBe(0);

    getDb().prepare("UPDATE users SET exit_on=NULL WHERE id=?").run(employee.id);
    expect(() => finalizeRun(runId, owner.id)).toThrow("employee became eligible since this draft was calculated. Recalculate before finalizing.");
    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 1, removed: 0 });
    expect(listSlipsForRun(runId, owner.id)).toMatchObject([{ bonus_paise: 0, exit_on: null }]);
    expect(() => finalizeRun(runId, owner.id)).not.toThrow();
  });

  it("calculates LOP and joiner days from attendance and preserves adjustments on recalculation", async () => {
    const owner = await member("owner@example.com", "owner");
    const alice = await member("alice@example.com");
    const bob = await member("bob@example.com");
    const month = "2024-04";
    for (const person of [alice, bob]) getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, person === bob ? `${month}-15` : `${month}-01`, person.id);
    const days = daysInMonth(month);
    const workdays = days.filter((day) => new Date(`${day}T12:00:00Z`).getUTCDay() !== 0);
    const absent = workdays[0];
    const unpaid = workdays.find((day) => day >= `${month}-15`) as string;
    getDb().prepare("INSERT INTO leave_requests (user_id,kind,leave_type,from_day,to_day,reason,status,created_at) VALUES (?,'leave','Unpaid',?,?,?,'approved',?)")
      .run(bob.id, unpaid, unpaid, "Unpaid day", new Date().toISOString());
    for (const person of [alice, bob]) {
      for (const day of workdays) {
        if ((person === alice && day === absent) || (person === bob && day === unpaid)) continue;
        setAttendance(person.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
      }
      saveSalary(person.id, salary(), owner.id);
    }
    const runId = createRun(month, owner.id);
    const slips = listSlipsForRun(runId, owner.id);
    expect(slips.map((slip) => [slip.name, slip.lop_days])).toEqual([["alice", 1], ["bob", 1]]);
    const bobSlip = slips.find((slip) => slip.user_id === bob.id)!;
    expect(bobSlip.employed_days).toBe(days.filter((day) => day >= `${month}-15`).length);
    const aliceSlip = slips.find((slip) => slip.user_id === alice.id)!;
    expect(aliceSlip.net_paise).toBe(computePay({ salary: salary(), daysInMonth: days.length, employedDays: days.length, lopDays: 1 }).netPaise);
    updateSlip(aliceSlip.id, { lopDays: 1, bonusPaise: 12_345, otherDeductionPaise: 2345, note: "One-time adjustment" }, owner.id);
    saveSalary(alice.id, salary({ basicPaise: 400_000 }), owner.id);
    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 0, removed: 0 });
    const recalculated = listSlipsForRun(runId, owner.id).find((slip) => slip.id === aliceSlip.id)!;
    expect(recalculated).toMatchObject({ bonus_paise: 12_345, other_deduction_paise: 2345, note: "One-time adjustment", salary: { basicPaise: 400_000 } });
  });

  it("preserves manual LOP overrides while refreshing attendance LOP", async () => {
    const owner = await member("owner@example.com", "owner");
    const manual = await member("manual@example.com");
    const automatic = await member("automatic@example.com");
    const month = "2024-04";
    const workdays = daysInMonth(month).filter((day) => new Date(`${day}T12:00:00Z`).getUTCDay() !== 0);
    for (const user of [manual, automatic]) {
      getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, user.id);
      saveSalary(user.id, salary(), owner.id);
      for (const day of workdays) setAttendance(user.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }
    const runId = createRun(month, owner.id);
    const slips = listSlipsForRun(runId, owner.id);
    const manualSlip = slips.find((slip) => slip.user_id === manual.id)!;
    const automaticSlip = slips.find((slip) => slip.user_id === automatic.id)!;
    expect(slips.map((slip) => slip.attendance_lop)).toEqual([0, 0]);

    updateSlip(manualSlip.id, { lopDays: 2, bonusPaise: 0, otherDeductionPaise: 0 }, owner.id);
    const absence = workdays[0];
    getDb().prepare("DELETE FROM attendance WHERE user_id=? AND day=?").run(manual.id, absence);
    getDb().prepare("DELETE FROM attendance WHERE user_id=? AND day=?").run(automatic.id, absence);
    getDb().prepare("UPDATE payslips SET attendance_lop=NULL WHERE id=?").run(automaticSlip.id);

    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 0, removed: 0 });

    const recalculated = listSlipsForRun(runId, owner.id);
    expect(recalculated.find((slip) => slip.id === manualSlip.id)).toMatchObject({ lop_days: 2, attendance_lop: 1 });
    expect(recalculated.find((slip) => slip.id === automaticSlip.id)).toMatchObject({ lop_days: 1, attendance_lop: 1 });
  });

  it("does not recalculate a payroll manager's own payslip", async () => {
    const owner = await member("owner@example.com", "owner");
    getDb().prepare("UPDATE roles SET permissions=? WHERE key='developer'").run(JSON.stringify(["payroll.view", "payroll.manage"]));
    const manager = await member("manager@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, manager.id);
    for (const day of daysInMonth(month)) {
      if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(manager.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }
    saveSalary(manager.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [slip] = listSlipsForRun(runId, owner.id);
    saveSalary(manager.id, salary({ basicPaise: 400_000 }), owner.id);

    expect(recalculateRun(runId, manager.id)).toEqual({ skippedOwnSlips: 1, added: 0, removed: 0 });

    expect(listSlipsForRun(runId, owner.id).find((row) => row.id === slip.id)?.salary.basicPaise).toBe(300_000);
    expect(() => finalizeRun(runId, owner.id)).toThrow("Salary or employment dates changed for manager since this draft was calculated. Recalculate before finalizing.");
    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 0, removed: 0 });
    expect(() => finalizeRun(runId, owner.id)).not.toThrow();
  });

  it("requires recalculation when an employee's exit date changes after draft creation", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, employee.id);
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    getDb().prepare("UPDATE users SET exit_on=? WHERE id=?").run(`${month}-20`, employee.id);

    expect(() => finalizeRun(runId, owner.id)).toThrow("Salary or employment dates changed for employee since this draft was calculated. Recalculate before finalizing.");
    expect(recalculateRun(runId, owner.id)).toEqual({ skippedOwnSlips: 0, added: 0, removed: 0 });
    expect(listSlipsForRun(runId, owner.id)[0].exit_on).toBe(`${month}-20`);
    expect(() => finalizeRun(runId, owner.id)).not.toThrow();
  });

  it("includes inactive employees only when they have activity in the payroll month", async () => {
    const owner = await member("owner@example.com", "owner");
    const active = await member("active@example.com");
    const inactiveAttendance = await member("attendance@example.com");
    const inactiveLeave = await member("leave@example.com");
    const inactiveQuiet = await member("quiet@example.com");
    const joinedLater = await member("later@example.com");
    const month = "2024-04";
    for (const user of [active, inactiveAttendance, inactiveLeave, inactiveQuiet]) {
      getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, user.id);
      saveSalary(user.id, salary(), owner.id);
    }
    for (const user of [inactiveAttendance, inactiveLeave, inactiveQuiet]) getDb().prepare("UPDATE users SET active=0 WHERE id=?").run(user.id);
    getDb().prepare("UPDATE users SET created_at='2024-05-01T00:00:00.000Z',joined_on='2024-05-01' WHERE id=?").run(joinedLater.id);
    saveSalary(joinedLater.id, salary(), owner.id);
    setAttendance(inactiveAttendance.id, `${month}-02`, `${month}-02T04:30:00.000Z`, `${month}-02T12:30:00.000Z`, "test");
    getDb().prepare(
      "INSERT INTO leave_requests (user_id,kind,leave_type,from_day,to_day,reason,status,created_at) VALUES (?,'leave','Unpaid','2024-03-31','2024-04-02','Approved leave','approved',?)",
    ).run(inactiveLeave.id, new Date().toISOString());

    const runId = createRun(month, owner.id);

    expect(listSlipsForRun(runId, owner.id).map((slip) => slip.user_id).sort((a, b) => a - b)).toEqual([active.id, inactiveAttendance.id, inactiveLeave.id].sort((a, b) => a - b));
  });

  it("keeps payslips visible after an employee is deleted", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET employee_code=? WHERE id=?").run("EMP-100", employee.id);
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, employee.id);
    for (const day of daysInMonth(month)) {
      if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(employee.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [slip] = listSlipsForRun(runId, owner.id);
    vi.mocked(notify).mockClear();

    saveSalary(employee.id, salary({ basicPaise: 400_000 }), owner.id);
    deleteUser(employee.id, owner.id);
    expect(listSlipsForRun(runId, owner.id)).toMatchObject([{ id: slip.id, name: "employee", employee_code: "EMP-100" }]);
    expect(getRun(runId)?.headcount).toBe(1);
    finalizeRun(runId, owner.id);

    expect(vi.mocked(notify)).not.toHaveBeenCalled();
    expect(getPayslip(slip.id, owner.id)).toMatchObject({ name: "employee", employee_code: "EMP-100" });
    expect(listPayslipsFor(employee.id)).toMatchObject([{ id: slip.id, name: "employee", employee_code: "EMP-100" }]);
  });

  it("keeps the finalized payslip joining date when the employee profile changes", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const month = "2024-04";
    getDb().prepare("UPDATE users SET created_at=?,joined_on=? WHERE id=?").run(`${month}-01T00:00:00.000Z`, `${month}-01`, employee.id);
    for (const day of daysInMonth(month)) {
      if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) setAttendance(employee.id, day, `${day}T04:30:00.000Z`, `${day}T12:30:00.000Z`, "test");
    }
    saveSalary(employee.id, salary(), owner.id);
    const runId = createRun(month, owner.id);
    const [slip] = listSlipsForRun(runId, owner.id);
    expect(slip.joined_on).toBe(`${month}-01`);

    finalizeRun(runId, owner.id);
    getDb().prepare("UPDATE users SET joined_on=? WHERE id=?").run(`${month}-10`, employee.id);

    expect(getPayslip(slip.id, employee.id)?.joined_on).toBe(`${month}-01`);
  });

  it("rejects duplicate and future months, blocks calculation errors, and restricts finalized payslips", async () => {
    const owner = await member("owner@example.com", "owner");
    const employee = await member("employee@example.com");
    const other = await member("other@example.com");
    getDb().prepare("UPDATE users SET created_at='2024-03-01T00:00:00.000Z',joined_on='2024-03-01' WHERE id=?").run(employee.id);
    saveSalary(employee.id, salary({ basicPaise: 1_000, hraPaise: 0, allowancePaise: 0, pfEnabled: false, tdsPaise: 100_000 }), owner.id);
    expect(() => createRun("2999-01", owner.id)).toThrow("future month");
    const runId = createRun("2024-03", owner.id);
    expect(() => createRun("2024-03", owner.id)).toThrow("A payroll run for March 2024 already exists. Open it from the list below.");
    expect(() => markRunPaid(runId, owner.id)).toThrow("Only finalized");
    const [slip] = listSlipsForRun(runId, owner.id);
    expect(slip.note).toContain("Deductions are more than gross pay");
    expect(listPayslipsFor(employee.id)).toEqual([]);
    expect(() => finalizeRun(runId, owner.id)).toThrow("Resolve every payslip");
    updateSlip(slip.id, { lopDays: 0, bonusPaise: 200_000, otherDeductionPaise: 0 }, owner.id);
    finalizeRun(runId, owner.id);
    expect(getPayslip(slip.id, employee.id)?.user_id).toBe(employee.id);
    expect(getPayslip(slip.id, other.id)).toBeNull();
    expect(listPayslipsFor(employee.id)).toHaveLength(1);
    expect(getSalary(employee.id, other.id)).toBeNull();
    markRunPaid(runId, owner.id);
    expect(listSlipsForRun(runId, owner.id)).toHaveLength(1);
  });

  it("allocates fresh user IDs above asset and payroll references", async () => {
    const owner = await member("owner@example.com", "owner");
    const former = await member("former@example.com");
    const assetId = createAsset({ tag: "KEEP-1", name: "Laptop", category: "Laptop" }, owner.id);
    assignAsset(assetId, former.id, owner.id);
    saveSalary(former.id, salary(), owner.id);
    const run = Number(getDb().prepare("INSERT INTO payroll_runs (month,status,created_by,created_at) VALUES ('2023-12','paid',?,?)").run(owner.id, new Date().toISOString()).lastInsertRowid);
    getDb().prepare("INSERT INTO payslips (run_id,user_id,days_in_month,employed_days,lop_days,salary_json,result_json,net_paise) VALUES (?,?,31,31,0,?,?,0)")
      .run(run, former.id, JSON.stringify(salary()), JSON.stringify({ paidDays: 31, earnings: [], deductions: [], grossPaise: 0, deductionsPaise: 0, netPaise: 0 }));
    deleteUser(former.id, owner.id);
    const replacement = await member("replacement@example.com");
    expect(replacement.id).toBeGreaterThan(former.id);
    expect(getSalary(replacement.id, owner.id)).toBeNull();
    expect(listPayslipsFor(replacement.id)).toEqual([]);
    expect(getAsset(assetId)).toMatchObject({ assigned_to: null, status: "available" });
  });
});

describe("Indian currency in words", () => {
  it.each([
    [0, "Rupees Zero Only"],
    [5, "Rupees Five Only"],
    [100_000, "Rupees One Lakh Only"],
    [42_350.5, "Rupees Forty-Two Thousand Three Hundred Fifty and Fifty Paise Only"],
    [20_833.33, "Rupees Twenty Thousand Eight Hundred Thirty-Three and Thirty-Three Paise Only"],
    [12_345_678, "Rupees One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight Only"],
  ] as const)("formats ₹%s", (amount, expected) => {
    expect(amountInWords(amount)).toBe(expected);
  });

  it("rejects values with a fractional paise", () => {
    expect(() => amountInWords(20_833.335)).toThrow("up to two decimals");
  });
});
