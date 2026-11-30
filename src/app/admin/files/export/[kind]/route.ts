import { can, listUsers, seesAll } from "@/lib/cms/auth";
import { localDay, localTime, register } from "@/lib/cms/attendance";
import { getSheet, sheetRows, weekDays, weekStart } from "@/lib/cms/timesheets";
import { teamScope } from "@/lib/cms/notify";
import { currentVerifiedUser } from "@/lib/cms/session";
import { listSubscribers } from "@/lib/cms/crm";
import { listApplications, listEnquiries } from "@/lib/cms/store";
import { listClaims } from "@/lib/cms/expenses";
import { listAssets } from "@/lib/cms/assets";
import { getRun, listSlipsForRun } from "@/lib/cms/payroll";

/** Quotes a CSV cell and defuses spreadsheet formulas (=, +, -, @). */
function cell(value: unknown): string {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function csv(rows: Record<string, unknown>[], columns: string[]): string {
  return [columns.map(cell).join(","), ...rows.map((row) => columns.map((column) => cell(row[column])).join(","))].join("\r\n");
}

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const user = await currentVerifiedUser();
  const search = new URL(request.url).searchParams;
  if (user && kind === "assets" && (can(user, "assets.view") || can(user, "assets.manage"))) {
    const rows = listAssets().map((asset) => ({
      tag: asset.tag,
      name: asset.name,
      category: asset.category,
      serial: asset.serial,
      status: asset.status,
      holder: asset.assigned_name ?? "",
      assigned_at: asset.assigned_at ?? "",
      purchased_on: asset.purchased_on ?? "",
      cost_inr: can(user, "assets.manage") && asset.cost_paise != null ? (asset.cost_paise / 100).toFixed(2) : "",
      notes: asset.notes,
    }));
    const body = csv(rows, ["tag", "name", "category", "serial", "status", "holder", "assigned_at", "purchased_on", "cost_inr", "notes"]);
    return new Response(`\ufeff${body}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="setuware-assets-${localDay()}.csv"`, "cache-control": "private, no-store" } });
  }
  if (kind === "payroll") {
    const runId = Number(search.get("run"));
    const run = user && can(user, "payroll.manage") && Number.isInteger(runId) ? getRun(runId) : null;
    if (!user || !run || !["finalized", "paid"].includes(run.status)) return new Response("Not found", { status: 404 });
    const rows = listSlipsForRun(run.id, user.id).map((slip) => ({
      employee_code: slip.employee_code,
      name: slip.name,
      bank_name: slip.salary.bank_name,
      bank_account: slip.salary.bank_account,
      ifsc: slip.salary.ifsc,
      net_pay: (slip.net_paise / 100).toFixed(2),
    }));
    const body = csv(rows, ["employee_code", "name", "bank_name", "bank_account", "ifsc", "net_pay"]);
    return new Response(`\ufeff${body}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="setuware-payroll-${run.month}.csv"`, "cache-control": "private, no-store" } });
  }
  const attendanceScope = user ? teamScope(user, "attendance") : null;
  if (user && attendanceScope && kind === "attendance" && (attendanceScope.all || attendanceScope.ids.length)) {
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(search.get("month") ?? "") ? (search.get("month") as string) : localDay().slice(0, 7);
    const role = search.get("role");
    const rows = register(
      month,
      listUsers().filter((member) => member.active && (!role || member.role === role) && (attendanceScope.all || attendanceScope.ids.includes(member.id))),
    ).flatMap((row) =>
      row.cells.map((cell) => ({
        name: row.name,
        date: cell.day,
        code: cell.code,
        check_in: cell.record ? localTime(cell.record.check_in_at) : "",
        check_out: cell.record?.check_out_at ? localTime(cell.record.check_out_at) : "",
        break_minutes: cell.record?.break_minutes ?? "",
        worked_hours: cell.minutes ? (cell.minutes / 60).toFixed(2) : "",
        late: cell.late ? "yes" : "",
        mode: cell.record?.mode ?? "",
        leave: cell.leave ?? "",
        holiday: cell.holiday ?? "",
        summary: cell.record?.summary ?? "",
        edited_by: cell.record?.edited_by ?? "",
      })),
    );
    const body = csv(rows, ["name", "date", "code", "check_in", "check_out", "break_minutes", "worked_hours", "late", "mode", "leave", "holiday", "summary", "edited_by"]);
    return new Response(`\ufeff${body}`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="setuware-attendance-${month}.csv"`,
        "cache-control": "private, no-store",
      },
    });
  }
  const sheetScope = user ? teamScope(user, "timesheets") : null;
  if (user && sheetScope && kind === "timesheets" && (sheetScope.all || sheetScope.ids.length)) {
    const monday = weekStart(/^\d{4}-\d{2}-\d{2}$/.test(search.get("week") ?? "") ? (search.get("week") as string) : localDay());
    const days = weekDays(monday);
    const rows = listUsers()
      .filter((member) => member.active && (sheetScope.all || sheetScope.ids.includes(member.id)))
      .flatMap((member) => {
        const status = getSheet(member.id, monday).status;
        return sheetRows(member.id, monday).map((row) => ({
          name: member.name,
          week: monday,
          status,
          task: row.title,
          project: row.project,
          ...Object.fromEntries(days.map((day, i) => [day, row.days[i] ? (row.days[i] / 60).toFixed(2) : ""])),
          total_hours: (row.total / 60).toFixed(2),
        }));
      });
    const body = csv(rows, ["name", "week", "status", "task", "project", ...days, "total_hours"]);
    return new Response(`\ufeff${body}`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="setuware-timesheets-${monday}.csv"`,
        "cache-control": "private, no-store",
      },
    });
  }
  const expensesScope = user ? teamScope(user, "expenses") : null;
  if (user && expensesScope && kind === "expenses" && (expensesScope.all || expensesScope.ids.length)) {
    const month = search.get("month") ?? undefined;
    const status = search.get("status") ?? undefined;
    const names = new Map(listUsers().map((member) => [member.id, member.name]));
    const rows = listClaims({
      month,
      status: ["pending", "approved", "rejected", "paid", "cancelled"].includes(status ?? "") ? (status as "pending" | "approved" | "rejected" | "paid" | "cancelled") : undefined,
    })
      .filter((claim) => expensesScope.all || expensesScope.ids.includes(claim.user_id))
      .map((claim) => ({
        employee: names.get(claim.user_id) ?? "",
        spent_on: claim.spent_on,
        category: claim.category,
        amount_inr: (claim.amount_paise / 100).toFixed(2),
        description: claim.description,
        status: claim.status,
        decided_at: claim.decided_at ?? "",
        decision_note: claim.decision_note,
        paid_at: claim.paid_at ?? "",
        created_at: claim.created_at,
      }));
    const body = csv(rows, ["employee", "spent_on", "category", "amount_inr", "description", "status", "decided_at", "decision_note", "paid_at", "created_at"]);
    const monthPart = /^\d{4}-(0[1-9]|1[0-2])$/.test(month ?? "") ? `-${month}` : "";
    return new Response(`\ufeff${body}`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="setuware-expenses${monthPart}.csv"`,
        "cache-control": "private, no-store",
      },
    });
  }
  if (!user || !["enquiries", "applications", "subscribers"].includes(kind) || !can(user, `${kind}.export`)) {
    return new Response("Not found", { status: 404 });
  }
  const filter = {
    q: search.get("q") || undefined,
    status: search.get("status") || undefined,
  };
  const body =
    kind === "subscribers"
      ? csv(listSubscribers() as unknown as Record<string, unknown>[], ["email", "source", "created_at"])
      : kind === "enquiries"
      ? csv(listEnquiries({ ...filter, kind: search.get("kind") || undefined, assignee: seesAll(user, "enquiries") ? undefined : user.name }) as unknown as Record<string, unknown>[], [
          "created_at",
          "reference",
          "source",
          "status",
          "name",
          "email",
          "phone",
          "service",
          "message",
          "assignee",
          "follow_up_at",
          "internal_notes",
        ])
      : csv(listApplications({ ...filter, job: search.get("job") || undefined, assignee: seesAll(user, "applications") ? undefined : user.name }) as unknown as Record<string, unknown>[], [
          "created_at",
          "job_title",
          "status",
          "name",
          "email",
          "phone",
          "links",
          "note",
          "rating",
          "interview_at",
          "assignee",
          "internal_notes",
        ]);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${body}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="setuware-${kind}-${date}.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
