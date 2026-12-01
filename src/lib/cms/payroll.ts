import { audit, can, getUser, listUsers, type AdminUser } from "./auth";
import { daysInMonth, localDay, register } from "./attendance";
import { getDb } from "./db";
import { notify } from "./notify";
import { computePay, employedDaysIn, lopFromCells, validateSalary, type PayResult, type SalaryStructure } from "./payroll-calc";

export interface SalaryProfile extends SalaryStructure {
  user_id: number;
  pan: string;
  bank_name: string;
  bank_account: string;
  ifsc: string;
  uan: string;
  pf_number: string;
  esi_number: string;
  updated_by: number | null;
  updated_at: string;
}

export interface SalaryInput extends SalaryStructure {
  pan: string;
  bankName: string;
  bankAccount: string;
  ifsc: string;
  uan: string;
  pfNumber: string;
  esiNumber: string;
}

interface SalarySnapshot extends SalaryStructure {
  pan: string;
  bank_name: string;
  bank_account: string;
  ifsc: string;
  uan: string;
  pf_number: string;
  esi_number: string;
}

export interface PayrollRun {
  id: number;
  month: string;
  status: "draft" | "finalized" | "paid";
  created_by: number;
  created_at: string;
  finalized_by: number | null;
  finalized_at: string | null;
  paid_at: string | null;
  headcount: number;
  net_paise: number;
}

export interface Payslip {
  id: number;
  run_id: number;
  user_id: number;
  joined_on: string | null;
  exit_on: string | null;
  days_in_month: number;
  employed_days: number;
  lop_days: number;
  attendance_lop: number | null;
  bonus_paise: number;
  other_deduction_paise: number;
  salary_json: string;
  result_json: string;
  net_paise: number;
  note: string;
  month: string;
  run_status: string;
  name: string;
  employee_code: string | null;
  designation: string | null;
  department: string | null;
}

export type PayslipDetails = Payslip & { salary: SalarySnapshot; result: PayResult & { calculationError?: string } };

function actorFor(actorId: number): AdminUser {
  const actor = getUser(actorId);
  if (!actor || !can(actor, "payroll.manage")) throw new Error("You do not have permission to manage payroll.");
  return actor;
}

function withImmediateTransaction<T>(operation: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function asProfile(row: Record<string, unknown>): SalaryProfile {
  return {
    user_id: Number(row.user_id),
    basicPaise: Number(row.basic_paise),
    hraPaise: Number(row.hra_paise),
    allowancePaise: Number(row.allowance_paise),
    pfEnabled: Number(row.pf_enabled) === 1,
    professionalTaxPaise: Number(row.professional_tax_paise),
    tdsPaise: Number(row.tds_paise),
    pan: String(row.pan ?? ""),
    bank_name: String(row.bank_name ?? ""),
    bank_account: String(row.bank_account ?? ""),
    ifsc: String(row.ifsc ?? ""),
    uan: String(row.uan ?? ""),
    pf_number: String(row.pf_number ?? ""),
    esi_number: String(row.esi_number ?? ""),
    updated_by: row.updated_by == null ? null : Number(row.updated_by),
    updated_at: String(row.updated_at),
  };
}

function asSnapshot(profile: SalaryProfile): SalarySnapshot {
  return {
    basicPaise: profile.basicPaise,
    hraPaise: profile.hraPaise,
    allowancePaise: profile.allowancePaise,
    pfEnabled: profile.pfEnabled,
    professionalTaxPaise: profile.professionalTaxPaise,
    tdsPaise: profile.tdsPaise,
    pan: profile.pan,
    bank_name: profile.bank_name,
    bank_account: profile.bank_account,
    ifsc: profile.ifsc,
    uan: profile.uan,
    pf_number: profile.pf_number,
    esi_number: profile.esi_number,
  };
}

function sameSnapshot(stored: string, current: SalarySnapshot): boolean {
  let storedSnapshot: unknown;
  try {
    storedSnapshot = JSON.parse(stored) as unknown;
  } catch {
    return false;
  }
  if (!storedSnapshot || typeof storedSnapshot !== "object" || Array.isArray(storedSnapshot)) return false;
  const parsed = storedSnapshot as Partial<SalarySnapshot>;
  const normalized = {
    ...parsed,
    uan: parsed.uan ?? "",
    pf_number: parsed.pf_number ?? "",
    esi_number: parsed.esi_number ?? "",
  };
  return (Object.keys(current) as (keyof SalarySnapshot)[]).every((key) => normalized[key] === current[key]);
}

function salaryRaw(userId: number): SalaryProfile | null {
  const row = getDb().prepare("SELECT * FROM salary_profiles WHERE user_id=?").get(userId) as Record<string, unknown> | undefined;
  return row ? asProfile(row) : null;
}

function maskedAccount(account: string): string {
  return account ? `${"•".repeat(Math.max(0, account.length - 4))}${account.slice(-4)}` : "";
}

export function getSalary(userId: number, viewerId: number): SalaryProfile | null {
  const viewer = getUser(viewerId);
  if (!viewer || (viewerId !== userId && !can(viewer, "payroll.manage"))) return null;
  const profile = salaryRaw(userId);
  if (!profile) return null;
  if (viewerId === userId && !can(viewer, "payroll.manage")) return { ...profile, bank_account: maskedAccount(profile.bank_account) };
  return profile;
}

export function listSalaryProfiles(actorId: number): (SalaryProfile & { name: string; employee_code: string })[] {
  actorFor(actorId);
  return (getDb().prepare(
    `SELECT s.*,u.name,u.employee_code FROM salary_profiles s JOIN users u ON u.id=s.user_id ORDER BY u.name`,
  ).all() as (Record<string, unknown> & { name: string; employee_code: string })[]).map((row) => ({ ...asProfile(row), name: row.name, employee_code: row.employee_code }));
}

export function saveSalary(userId: number, input: SalaryInput, actorId: number): SalaryProfile {
  const actor = actorFor(actorId);
  if (userId === actorId && actor.role !== "owner") throw new Error("Someone else must change your own salary.");
  const target = getUser(userId);
  if (!target) throw new Error("Choose a team member.");
  validateSalary(input);
  const pan = input.pan.trim();
  const ifsc = input.ifsc.trim();
  const account = input.bankAccount.trim();
  const uan = input.uan.trim();
  const pfNumber = input.pfNumber.trim().toUpperCase();
  const esiNumber = input.esiNumber.trim();
  if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) throw new Error("Enter a valid PAN or leave it blank.");
  if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) throw new Error("Enter a valid IFSC or leave it blank.");
  if (account && !/^\d{9,18}$/.test(account)) throw new Error("Bank account must be 9–18 digits or blank.");
  if (uan && !/^\d{12}$/.test(uan)) throw new Error("UAN must be 12 digits or blank.");
  if (pfNumber && !/^[A-Z0-9/]{1,26}$/.test(pfNumber)) throw new Error("PF number must be up to 26 letters, numbers or slashes.");
  if (esiNumber && !/^(?:\d{10}|\d{17})$/.test(esiNumber)) throw new Error("ESI number must be 10 or 17 digits.");
  const now = new Date().toISOString();
  getDb().prepare(
    `INSERT INTO salary_profiles (user_id,basic_paise,hra_paise,allowance_paise,pf_enabled,professional_tax_paise,tds_paise,pan,bank_name,bank_account,ifsc,uan,pf_number,esi_number,updated_by,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(user_id) DO UPDATE SET basic_paise=excluded.basic_paise,hra_paise=excluded.hra_paise,allowance_paise=excluded.allowance_paise,pf_enabled=excluded.pf_enabled,professional_tax_paise=excluded.professional_tax_paise,tds_paise=excluded.tds_paise,pan=excluded.pan,bank_name=excluded.bank_name,bank_account=excluded.bank_account,ifsc=excluded.ifsc,uan=excluded.uan,pf_number=excluded.pf_number,esi_number=excluded.esi_number,updated_by=excluded.updated_by,updated_at=excluded.updated_at`,
  ).run(userId, input.basicPaise, input.hraPaise, input.allowancePaise, input.pfEnabled ? 1 : 0, input.professionalTaxPaise, input.tdsPaise, pan, input.bankName.trim(), account, ifsc, uan, pfNumber, esiNumber, actorId, now);
  audit(actor.name, "updated salary details", "salary", `User #${userId}`);
  return salaryRaw(userId) as SalaryProfile;
}

function checkedMonth(month: string): string[] {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Choose a valid payroll month.");
  const days = daysInMonth(month);
  if (month > localDay().slice(0, 7)) throw new Error("Payroll cannot be run for a future month.");
  return days;
}

function monthLabel(month: string): string {
  return new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

function eligibleUsers(days: string[]): { user: AdminUser; profile: SalaryProfile }[] {
  const db = getDb();
  const activityIds = new Set(
    (db.prepare(
      `SELECT user_id FROM attendance WHERE day BETWEEN ? AND ?
       UNION
       SELECT user_id FROM leave_requests WHERE kind='leave' AND status='approved' AND to_day>=? AND from_day<=?`,
    ).all(days[0], days[days.length - 1], days[0], days[days.length - 1]) as { user_id: number }[]).map((row) => Number(row.user_id)),
  );
  return listUsers().flatMap((user) => {
    const joined = user.joinedOn ?? localDay(new Date(user.created_at));
    if ((!user.active && !activityIds.has(user.id)) || joined > days[days.length - 1] || (user.exitOn && user.exitOn < days[0])) return [];
    const profile = salaryRaw(user.id);
    return profile ? [{ user, profile }] : [];
  });
}

/**
 * First day attendance can count as absent: the joining date, or the day the
 * Core account was created if later, since nobody can check in before that.
 */
function attendanceFrom(user: AdminUser): string {
  const joined = user.joinedOn ?? localDay(new Date(user.created_at));
  const created = localDay(new Date(user.created_at));
  return created > joined ? created : joined;
}

function registerFor(month: string, users: AdminUser[]) {
  return new Map(register(month, users.map((user) => ({ id: user.id, name: user.name, created_at: `${attendanceFrom(user)}T00:00:00.000Z` }))).map((row) => [row.userId, row]));
}

function attendanceFor(month: string, user: AdminUser, days: string[]) {
  const joined = user.joinedOn ?? localDay(new Date(user.created_at));
  const row = registerFor(month, [user]).get(user.id);
  return { joined, employed: employedDaysIn(days, joined, user.exitOn), lop: lopFromCells(row?.cells ?? [], joined, user.exitOn) };
}

function computeOrError(salary: SalaryStructure, days: number, employed: number, lop: number, bonus: number, other: number): { result: PayResult; note: string } {
  try {
    return { result: computePay({ salary, daysInMonth: days, employedDays: employed, lopDays: lop, bonusPaise: bonus, otherDeductionPaise: other }), note: "" };
  } catch (error) {
    return { result: { paidDays: 0, earnings: [], deductions: [], grossPaise: 0, deductionsPaise: 0, netPaise: 0 }, note: error instanceof Error ? error.message : "Pay calculation failed." };
  }
}

function insertSlip(runId: number, user: AdminUser, profile: SalaryProfile, days: string[], lop: number): void {
  const joined = user.joinedOn ?? localDay(new Date(user.created_at));
  const employed = employedDaysIn(days, joined, user.exitOn);
  const calculated = computeOrError(profile, days.length, employed, lop, 0, 0);
  getDb().prepare("INSERT INTO payslips (run_id,user_id,employee_name,employee_code,joined_on,exit_on,days_in_month,employed_days,lop_days,attendance_lop,bonus_paise,other_deduction_paise,salary_json,result_json,net_paise,note) VALUES (?,?,?,?,?,?,?,?,?,?,0,0,?,?,?,?)")
    .run(runId, user.id, user.name, user.employeeCode, user.joinedOn, user.exitOn, days.length, employed, lop, lop, JSON.stringify(asSnapshot(profile)), JSON.stringify({ ...calculated.result, calculationError: calculated.note }), calculated.result.netPaise, calculated.note);
}

export function createRun(month: string, actorId: number): number {
  const actor = actorFor(actorId);
  const days = checkedMonth(month);
  const db = getDb();
  const duplicateMessage = `A payroll run for ${monthLabel(month)} already exists. Open it from the list below.`;
  if (db.prepare("SELECT 1 FROM payroll_runs WHERE month=?").get(month)) throw new Error(duplicateMessage);
  const candidates = eligibleUsers(days);
  if (!candidates.length) {
    const lastDay = days[days.length - 1];
    const joinedLater = listUsers().filter((user) => user.active && salaryRaw(user.id) && (user.joinedOn ?? localDay(new Date(user.created_at))) > lastDay);
    if (joinedLater.length) throw new Error(`${joinedLater.map((user) => user.name).join(", ")} joined after ${monthLabel(month)}. Set the correct joining date on their profile, or run payroll for a later month.`);
    throw new Error(`No employees have a salary profile for ${monthLabel(month)}. Set up salaries first.`);
  }
  const attendance = registerFor(month, candidates.map(({ user }) => user));
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = db.prepare("INSERT INTO payroll_runs (month,status,created_by,created_at) VALUES (?,'draft',?,?)").run(month, actorId, new Date().toISOString());
    const runId = Number(result.lastInsertRowid);
    for (const { user, profile } of candidates) {
      const joined = user.joinedOn ?? localDay(new Date(user.created_at));
      const cells = attendance.get(user.id)?.cells ?? [];
      const lop = lopFromCells(cells, joined, user.exitOn);
      insertSlip(runId, user, profile, days, lop);
    }
    db.exec("COMMIT");
    audit(actor.name, "created payroll run", "payroll run", month);
    return runId;
  } catch (error) {
    db.exec("ROLLBACK");
    if (error instanceof Error && /UNIQUE constraint failed: payroll_runs.month/.test(error.message)) throw new Error(duplicateMessage);
    throw error;
  }
}

function runRow(id: number): PayrollRun | null {
  return (getDb().prepare(
    `SELECT r.*,COUNT(p.id) AS headcount,COALESCE(SUM(p.net_paise),0) AS net_paise
     FROM payroll_runs r LEFT JOIN payslips p ON p.run_id=r.id WHERE r.id=? GROUP BY r.id`,
  ).get(id) as PayrollRun | undefined) ?? null;
}

export function listRuns(): PayrollRun[] {
  return getDb().prepare(
    `SELECT r.*,COUNT(p.id) AS headcount,COALESCE(SUM(p.net_paise),0) AS net_paise
     FROM payroll_runs r LEFT JOIN payslips p ON p.run_id=r.id GROUP BY r.id ORDER BY r.month DESC`,
  ).all() as PayrollRun[];
}

export function getRun(id: number): PayrollRun | null {
  return runRow(id);
}

function slipRows(runId: number): Payslip[] {
  return getDb().prepare(
    `SELECT p.*,r.month,r.status AS run_status,COALESCE(u.name,NULLIF(p.employee_name,''),'Former member') AS name,COALESCE(u.employee_code,NULLIF(p.employee_code,'')) AS employee_code,u.designation,u.department
     FROM payslips p JOIN payroll_runs r ON r.id=p.run_id LEFT JOIN users u ON u.id=p.user_id
     WHERE p.run_id=? ORDER BY name`,
  ).all(runId) as Payslip[];
}

export function listSlipsForRun(runId: number, actorId: number): PayslipDetails[] {
  actorFor(actorId);
  return slipRows(runId).map((slip) => ({ ...slip, salary: JSON.parse(slip.salary_json) as SalarySnapshot, result: JSON.parse(slip.result_json) as PayResult }));
}

function getSlipForUpdate(id: number): (Payslip & { created_by: number; salary: SalarySnapshot; result: PayResult }) | null {
  const slip = getDb().prepare(
    `SELECT p.*,r.month,r.status AS run_status,r.created_by,COALESCE(u.name,NULLIF(p.employee_name,''),'Former member') AS name,COALESCE(u.employee_code,NULLIF(p.employee_code,'')) AS employee_code,u.designation,u.department
     FROM payslips p JOIN payroll_runs r ON r.id=p.run_id LEFT JOIN users u ON u.id=p.user_id WHERE p.id=?`,
  ).get(id) as (Payslip & { created_by: number }) | undefined;
  return slip ? { ...slip, salary: JSON.parse(slip.salary_json) as SalarySnapshot, result: JSON.parse(slip.result_json) as PayResult } : null;
}

export function getPayslip(id: number, viewerId: number): PayslipDetails | null {
  const viewer = getUser(viewerId);
  const slip = getSlipForUpdate(id);
  if (!viewer || !slip) return null;
  const manages = can(viewer, "payroll.manage");
  if (slip.run_status === "draft" ? !manages : slip.user_id !== viewerId && !manages) return null;
  return slip;
}

export function listPayslipsFor(userId: number): PayslipDetails[] {
  return getDb().prepare(
    `SELECT p.*,r.month,r.status AS run_status,COALESCE(u.name,NULLIF(p.employee_name,''),'Former member') AS name,COALESCE(u.employee_code,NULLIF(p.employee_code,'')) AS employee_code,u.designation,u.department
     FROM payslips p JOIN payroll_runs r ON r.id=p.run_id LEFT JOIN users u ON u.id=p.user_id
     WHERE p.user_id=? AND r.status IN ('finalized','paid') ORDER BY r.month DESC`,
  ).all(userId).map((row) => {
    const slip = row as Payslip;
    return { ...slip, salary: JSON.parse(slip.salary_json) as SalarySnapshot, result: JSON.parse(slip.result_json) as PayResult };
  });
}

function saveCalculation(slip: Payslip, salary: SalarySnapshot, lop: number, bonus: number, other: number, note = ""): void {
  const result = computeOrError(salary, slip.days_in_month, slip.employed_days, lop, bonus, other);
  const savedNote = result.note || note.trim().slice(0, 500);
  getDb().prepare("UPDATE payslips SET lop_days=?,bonus_paise=?,other_deduction_paise=?,salary_json=?,result_json=?,net_paise=?,note=? WHERE id=?")
    .run(lop, bonus, other, JSON.stringify(salary), JSON.stringify({ ...result.result, calculationError: result.note }), result.result.netPaise, savedNote, slip.id);
}

function editableSlip(id: number, actorId: number): { actor: AdminUser; slip: Payslip & { created_by: number }; salary: SalarySnapshot } {
  const actor = actorFor(actorId);
  const slip = getSlipForUpdate(id);
  if (!slip || slip.run_status !== "draft") throw new Error("Only draft payslips can be edited.");
  if (slip.user_id === actorId && actor.role !== "owner") throw new Error("Someone else must change your own payslip.");
  return { actor, slip, salary: slip.salary };
}

export function updateSlip(id: number, values: { lopDays: number; bonusPaise: number; otherDeductionPaise: number; note?: string }, actorId: number): void {
  const actor = withImmediateTransaction(() => {
    const { actor, slip, salary } = editableSlip(id, actorId);
    if (!Number.isFinite(values.lopDays) || !Number.isInteger(values.lopDays * 2) || values.lopDays < 0 || values.lopDays > slip.employed_days) throw new Error("Loss-of-pay days must be between 0 and the days employed, in half days.");
    saveCalculation(slip, salary, values.lopDays, values.bonusPaise, values.otherDeductionPaise, values.note ?? "");
    return actor;
  });
  audit(actor.name, "edited draft payslip", "payslip", `#${id}`);
}

export function recalculateRun(runId: number, actorId: number): { skippedOwnSlips: number; added: number; removed: number } {
  const { actor, month, skippedOwnSlips, added, removed } = withImmediateTransaction(() => {
    const actor = actorFor(actorId);
    const run = runRow(runId);
    if (!run || run.status !== "draft") throw new Error("Only draft payroll runs can be recalculated.");
    const days = checkedMonth(run.month);
    const users = new Map(listUsers().map((user) => [user.id, user]));
    const slips = slipRows(runId);
    const existingUserIds = new Set(slips.map((slip) => slip.user_id));
    let skippedOwnSlips = 0;
    let removed = 0;
    for (const slip of slips) {
      const user = users.get(slip.user_id);
      if (user?.exitOn && user.exitOn < days[0]) {
        getDb().prepare("DELETE FROM payslips WHERE id=?").run(slip.id);
        existingUserIds.delete(slip.user_id);
        removed++;
        continue;
      }
      if (slip.user_id === actorId && actor.role !== "owner") {
        skippedOwnSlips++;
        continue;
      }
      const profile = salaryRaw(slip.user_id);
      if (!user || !profile) continue;
      const calculated = attendanceFor(run.month, user, days);
      const updated = { ...slip, employed_days: calculated.employed };
      const overriddenLop = slip.attendance_lop !== null && slip.lop_days !== slip.attendance_lop;
      const lop = overriddenLop ? slip.lop_days : calculated.lop;
      const previousResult = JSON.parse(slip.result_json) as PayResult & { calculationError?: string };
      saveCalculation(updated, asSnapshot(profile), lop, slip.bonus_paise, slip.other_deduction_paise, previousResult.calculationError ? "" : slip.note);
      getDb().prepare("UPDATE payslips SET employed_days=?,employee_name=?,employee_code=?,attendance_lop=?,joined_on=?,exit_on=? WHERE id=?").run(updated.employed_days, user.name, user.employeeCode, calculated.lop, user.joinedOn, user.exitOn, slip.id);
    }
    const exclusions = new Set(
      (getDb().prepare("SELECT user_id FROM payroll_run_exclusions WHERE run_id=?").all(runId) as { user_id: number }[]).map((row) => Number(row.user_id)),
    );
    const addedUsers = eligibleUsers(days).filter(({ user }) => !existingUserIds.has(user.id) && !exclusions.has(user.id));
    const attendance = registerFor(run.month, addedUsers.map(({ user }) => user));
    for (const { user, profile } of addedUsers) {
      const joined = user.joinedOn ?? localDay(new Date(user.created_at));
      const lop = lopFromCells(attendance.get(user.id)?.cells ?? [], joined, user.exitOn);
      insertSlip(runId, user, profile, days, lop);
    }
    return { actor, month: run.month, skippedOwnSlips, added: addedUsers.length, removed };
  });
  audit(actor.name, "recalculated payroll run", "payroll run", month);
  return { skippedOwnSlips, added, removed };
}

export function removeSlip(id: number, actorId: number): void {
  const actor = withImmediateTransaction(() => {
    const { actor, slip } = editableSlip(id, actorId);
    getDb().prepare("INSERT OR IGNORE INTO payroll_run_exclusions (run_id,user_id) VALUES (?,?)").run(slip.run_id, slip.user_id);
    getDb().prepare("DELETE FROM payslips WHERE id=?").run(id);
    return actor;
  });
  audit(actor.name, "removed payslip from draft", "payslip", `#${id}`);
}

export function deleteRun(id: number, actorId: number): void {
  const { actor, month } = withImmediateTransaction(() => {
    const actor = actorFor(actorId);
    const run = runRow(id);
    if (!run || run.status !== "draft") throw new Error("Only draft payroll runs can be deleted.");
    getDb().prepare("DELETE FROM payroll_run_exclusions WHERE run_id=?").run(id);
    getDb().prepare("DELETE FROM payslips WHERE run_id=?").run(id);
    getDb().prepare("DELETE FROM payroll_runs WHERE id=?").run(id);
    return { actor, month: run.month };
  });
  audit(actor.name, "deleted draft payroll run", "payroll run", month);
}

export function finalizeRun(id: number, actorId: number): void {
  const { actor, run, slips, existingUsers } = withImmediateTransaction(() => {
    const actor = actorFor(actorId);
    const run = runRow(id);
    if (!run || run.status !== "draft") throw new Error("Only draft payroll runs can be finalized.");
    const slips = slipRows(id);
    const slipUserIds = new Set(slips.map((slip) => slip.user_id));
    const excludedUserIds = new Set(
      (getDb().prepare("SELECT user_id FROM payroll_run_exclusions WHERE run_id=?").all(id) as { user_id: number }[]).map((row) => Number(row.user_id)),
    );
    const newlyEligible = eligibleUsers(checkedMonth(run.month))
      .filter(({ user }) => !slipUserIds.has(user.id) && !excludedUserIds.has(user.id))
      .map(({ user }) => user.name);
    if (newlyEligible.length) throw new Error(`${newlyEligible.join(", ")} became eligible since this draft was calculated. Recalculate before finalizing.`);
    const users = new Map(listUsers().map((user) => [user.id, user]));
    const existingUsers = new Set(users.keys());
    const changedNames = slips.flatMap((slip) => {
      const user = users.get(slip.user_id);
      if (!user) return [];
      const profile = salaryRaw(slip.user_id);
      const salaryChanged = profile !== null && !sameSnapshot(slip.salary_json, asSnapshot(profile));
      const employmentDatesChanged = (slip.exit_on ?? null) !== (user.exitOn ?? null)
        || (slip.joined_on !== null && slip.joined_on !== (user.joinedOn ?? null));
      return salaryChanged || employmentDatesChanged ? [slip.name] : [];
    });
    if (changedNames.length) throw new Error(`Salary or employment dates changed for ${changedNames.join(", ")} since this draft was calculated. Recalculate before finalizing.`);
    if (slips.some((slip) => (JSON.parse(slip.result_json) as { calculationError?: string }).calculationError)) throw new Error("Resolve every payslip calculation error before finalizing.");
    getDb().prepare("UPDATE payslips SET joined_on=COALESCE(joined_on,(SELECT joined_on FROM users WHERE users.id=payslips.user_id)),exit_on=COALESCE(exit_on,(SELECT exit_on FROM users WHERE users.id=payslips.user_id)) WHERE run_id=? AND (joined_on IS NULL OR exit_on IS NULL)").run(id);
    const result = getDb().prepare("UPDATE payroll_runs SET status='finalized',finalized_by=?,finalized_at=? WHERE id=? AND status='draft'").run(actorId, new Date().toISOString(), id);
    if (result.changes !== 1) throw new Error("Only draft payroll runs can be finalized.");
    return { actor, run, slips, existingUsers };
  });
  const label = new Date(`${run.month}-01T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  audit(actor.name, "finalized payroll run", "payroll run", run.month);
  for (const slip of slips) {
    if (existingUsers.has(slip.user_id)) notify(slip.user_id, `Your payslip for ${label} is ready`, ["Your finalized payslip is ready to view or download."], `/admin/payslips/${slip.id}`, "View payslip");
  }
}

export function markRunPaid(id: number, actorId: number): void {
  const { actor, month } = withImmediateTransaction(() => {
    const actor = actorFor(actorId);
    const run = runRow(id);
    if (!run || run.status !== "finalized") throw new Error("Only finalized payroll runs can be marked paid.");
    const result = getDb().prepare("UPDATE payroll_runs SET status='paid',paid_at=? WHERE id=? AND status='finalized'").run(new Date().toISOString(), id);
    if (result.changes !== 1) throw new Error("Only finalized payroll runs can be marked paid.");
    return { actor, month: run.month };
  });
  audit(actor.name, "marked payroll run paid", "payroll run", month);
}

export function salaryForPayslip(slip: PayslipDetails): SalaryProfile {
  return {
    user_id: slip.user_id,
    basicPaise: slip.salary.basicPaise,
    hraPaise: slip.salary.hraPaise,
    allowancePaise: slip.salary.allowancePaise,
    pfEnabled: slip.salary.pfEnabled,
    professionalTaxPaise: slip.salary.professionalTaxPaise,
    tdsPaise: slip.salary.tdsPaise,
    pan: slip.salary.pan,
    bank_name: slip.salary.bank_name,
    bank_account: maskedAccount(slip.salary.bank_account),
    ifsc: slip.salary.ifsc,
    uan: slip.salary.uan,
    pf_number: slip.salary.pf_number,
    esi_number: slip.salary.esi_number,
    updated_by: null,
    updated_at: "",
  };
}
