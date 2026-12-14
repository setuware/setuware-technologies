/**
 * End-to-end checks of the admin portal's server actions: each test signs in
 * as a real user (owner or team member) through the session cookie and drives
 * the same actions the forms call, then reads the result back from the
 * database. Next's request APIs are replaced with small fakes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
const redirects: string[] = [];

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
  headers: async () => new Headers({ "user-agent": "vitest", "x-forwarded-for": "127.0.0.1" }),
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => undefined,
  after: (work: () => unknown) => void Promise.resolve().then(work).catch(() => undefined),
}));
vi.mock("next/cache", () => ({ refresh: vi.fn(), updateTag: vi.fn(), revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    redirects.push(to);
    throw Object.assign(new Error(`NEXT_REDIRECT ${to}`), { digest: `NEXT_REDIRECT;replace;${to};307;` });
  },
  notFound: () => {
    throw Object.assign(new Error("NEXT_NOT_FOUND"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  },
}));
vi.mock("@/lib/cms/mailer", () => ({ sendEmail: vi.fn(async () => false), sendAccountEmail: vi.fn(async () => false) }));

import { createUser, getUser, signIn, SESSION_COOKIE, setPassword } from "@/lib/cms/auth";
import { getDb, resetDb } from "@/lib/cms/db";
import { getTask, timeEntries } from "@/lib/cms/tasks";
import * as admin from "@/app/admin/actions";
import * as work from "@/app/admin/work-actions";
import * as payroll from "@/app/admin/payroll-actions";
import * as expenses from "@/app/admin/expense-actions";
import * as assets from "@/app/admin/asset-actions";
import { getSheet, submitSheet, weekStart } from "@/lib/cms/timesheets";
import { localDay } from "@/lib/cms/attendance";

const empty = {};

function form(values: Record<string, string | string[] | File>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
}

/** Runs an action that may finish with redirect(); returns the redirect target or the result. */
async function run<T>(work: Promise<T>): Promise<T | { redirect: string }> {
  try {
    return await work;
  } catch (error) {
    const digest = (error as { digest?: string }).digest ?? "";
    if (digest.startsWith("NEXT_REDIRECT")) return { redirect: digest.split(";")[2] };
    throw error;
  }
}

async function signInAs(email: string, password: string) {
  const result = await signIn(email, password, { userAgent: "vitest" });
  if (!result.ok || !("token" in result)) throw new Error(`sign-in failed for ${email}: ${JSON.stringify(result)}`);
  jar.set(SESSION_COOKIE, result.token as string);
}

let ownerId = 0;
let devId = 0;

beforeEach(async () => {
  resetDb();
  jar.clear();
  redirects.length = 0;
  process.env.ADMIN_EMAIL = "owner@example.test";
  process.env.ADMIN_PASSWORD = "Owner-pass-12345";
  process.env.ADMIN_NAME = "Olivia Owner";
  await signInAs("owner@example.test", "Owner-pass-12345");
  ownerId = (getDb().prepare("SELECT id FROM users WHERE email = ?").get("owner@example.test") as { id: number }).id;
  devId = (await createUser({ email: "dev@example.test", name: "Dev Kumar", role: "developer", password: "Dev-pass-12345", temporary: false })).id;
  await (createUser({ email: "hr@example.test", name: "Hema HR", role: "hr", password: "Hr-pass-12345", temporary: false }));
});

afterEach(() => {
  resetDb();
  vi.useRealTimers();
});

describe("tasks", () => {
  it("creates, updates, comments, checks off, times and moves a task", async () => {
    const created = await run(work.createTaskAction(empty, form({ title: "Build checkout", assignee_id: String(devId), due_date: "2026-12-20", priority: "high", project: "Acme" })));
    expect(created).toMatchObject({ redirect: expect.stringMatching(/^\/admin\/tasks\/\d+$/) });
    const id = Number((created as { redirect: string }).redirect.split("/").pop());
    expect(getTask(id)).toMatchObject({ title: "Build checkout", assignee_id: devId, priority: "high", due_date: "2026-12-20" });

    expect(await work.updateTaskAction(empty, form({ id: String(id), status: "in_progress" }))).toMatchObject({ ok: "Saved." });
    expect(await work.taskCommentAction(empty, form({ id: String(id), body: "Started on the cart page." }))).toMatchObject({ ok: "Comment added." });
    await work.taskItemAction(form({ task_id: String(id), op: "add", body: "Cart totals" }));
    expect(await work.logTimeAction(empty, form({ task_id: String(id), duration: "1:30" }))).toMatchObject({ ok: "Time logged." });
    expect(timeEntries(id).reduce((sum, entry) => sum + entry.minutes, 0)).toBe(90);
    expect(await work.moveTaskAction(id, "done", null)).toEqual({});
    expect(getTask(id)?.status).toBe("done");
  });

  it("keeps a task whose hours are on a submitted timesheet", async () => {
    await signInAs("dev@example.test", "Dev-pass-12345");
    const created = await run(work.createTaskAction(empty, form({ title: "Fix login" })));
    const id = Number((created as { redirect: string }).redirect.split("/").pop());
    expect(await work.logTimeAction(empty, form({ task_id: String(id), duration: "2" }))).toMatchObject({ ok: "Time logged." });
    submitSheet(devId, weekStart(localDay()), "");
    const result = await run(work.deleteTaskAction(form({ id: String(id) })));
    expect(result).toMatchObject({ redirect: expect.stringContaining(`/admin/tasks/${id}`) });
    expect(getTask(id)).toBeTruthy();
    expect(timeEntries(id)).toHaveLength(1);
  });

  it("deletes a task without locked hours", async () => {
    const created = await run(work.createTaskAction(empty, form({ title: "Throwaway" })));
    const id = Number((created as { redirect: string }).redirect.split("/").pop());
    expect(await run(work.deleteTaskAction(form({ id: String(id) })))).toEqual({ redirect: "/admin/tasks" });
    expect(getTask(id)).toBeFalsy();
  });
});

describe("attendance and timesheets", () => {
  it("checks in, takes a break, checks out and asks for leave", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z")); // Tuesday 09:30 IST
    await signInAs("dev@example.test", "Dev-pass-12345");
    expect(await work.checkInAction(empty, form({ mode: "remote" }))).toMatchObject({ ok: expect.stringContaining("Checked in") });
    await work.breakAction(form({ op: "start" }));
    vi.setSystemTime(new Date("2026-12-15T04:30:00Z"));
    await work.breakAction(form({ op: "end" }));
    vi.setSystemTime(new Date("2026-12-15T13:00:00Z"));
    expect(await work.checkOutAction(empty, form({ summary: "Finished the cart page." }))).toMatchObject({ ok: expect.stringContaining("Checked out") });
    const leave = await work.leaveRequestAction(empty, form({ leave_type: "Casual", from_day: "2026-12-21", to_day: "2026-12-22", reason: "Family function" }));
    expect(leave).toMatchObject({ ok: expect.stringContaining("sent") });
    const request = getDb().prepare("SELECT id FROM leave_requests WHERE user_id = ?").get(devId) as { id: number };
    await signInAs("owner@example.test", "Owner-pass-12345");
    await work.decideRequestAction(form({ id: String(request.id), decision: "approve" }));
    expect((getDb().prepare("SELECT status FROM leave_requests WHERE id = ?").get(request.id) as { status: string }).status).toBe("approved");
  });

  it("saves, submits and approves a weekly timesheet", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-16T06:00:00Z"));
    await signInAs("dev@example.test", "Dev-pass-12345");
    const created = await run(work.createTaskAction(empty, form({ title: "Weekly work" })));
    const id = Number((created as { redirect: string }).redirect.split("/").pop());
    const monday = weekStart(localDay());
    const saved = await work.saveSheetAction(empty, form({ week: monday, [`cell:${id}:${monday}`]: "3", submit: "1" }));
    expect(saved).toMatchObject({ ok: expect.stringContaining("submitted") });
    await signInAs("owner@example.test", "Owner-pass-12345");
    expect(await work.decideSheetAction(empty, form({ user_id: String(devId), week: monday, decision: "approve" }))).toMatchObject({ ok: expect.stringContaining("Approved") });
    expect(getSheet(devId, monday)?.status).toBe("approved");
  });
});

describe("people, projects and team", () => {
  it("saves a profile and a project", async () => {
    expect(await work.saveProfileAction(empty, form({ user_id: String(devId), designation: "Frontend developer", department: "Engineering", joined_on: "2026-06-01", phone: "+91 98765 43210" }))).toMatchObject({ ok: "Profile saved." });
    expect(getUser(devId)).toMatchObject({ designation: "Frontend developer", joinedOn: "2026-06-01" });
    const project = await run(work.saveProjectAction(empty, form({ name: "Acme website", client: "Acme", status: "active", budget_hours: "80" })));
    expect(project).toEqual({ redirect: "/admin/projects/Acme%20website" });
  });

  it("adds a team member and shares the login when email is not set up", async () => {
    const result = await admin.createUserAction(empty, form({ email: "new@example.test", name: "New Person", role: "developer", method: "credentials" }));
    expect(result).toMatchObject({ ok: expect.stringContaining("share these login details"), password: expect.any(String) });
    const added = getDb().prepare("SELECT id, employee_code FROM users WHERE email = ?").get("new@example.test") as { id: number; employee_code: string };
    expect(added.employee_code).toMatch(/\S/);
  });

  it("removes a team member who has history without breaking pages", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
    await signInAs("dev@example.test", "Dev-pass-12345");
    await work.checkInAction(empty, form({ mode: "office" }));
    const created = await run(work.createTaskAction(empty, form({ title: "Left behind" })));
    const id = Number((created as { redirect: string }).redirect.split("/").pop());
    await work.logTimeAction(empty, form({ task_id: String(id), duration: "1" }));
    await signInAs("owner@example.test", "Owner-pass-12345");
    const removed = await run(admin.removeUserAction(form({ id: String(devId) })));
    expect(removed).toMatchObject({ redirect: expect.stringContaining("/admin/users") });
    expect(getTask(id)).toBeTruthy();
  });
});

describe("website content", () => {
  it("creates, publishes, duplicates and deletes a post and a job", async () => {
    const body = "A real paragraph about how we plan, design and build websites for growing businesses in India.";
    const post = await run(admin.savePostAction(empty, form({ title: "How we plan a website", body, intent: "publish" })));
    expect(post).toMatchObject({ redirect: expect.stringMatching(/^\/admin\/posts\/\d+\?saved=1$/) });
    const job = await run(
      admin.saveJobAction(
        empty,
        form({ title: "Frontend developer", summary: "Build fast, accessible interfaces for our client projects.", responsibilities: "- Build pages", requirements: "- React", status: "draft" }),
      ),
    );
    expect(job).toMatchObject({ redirect: expect.stringMatching(/^\/admin\/jobs\/\d+\?saved=1$/) });
    const jobId = (job as { redirect: string }).redirect.match(/\d+/)![0];
    expect(await run(admin.duplicateJobAction(form({ id: jobId })))).toMatchObject({ redirect: expect.stringMatching(/^\/admin\/jobs\/\d+$/) });
    expect(await run(admin.deleteJobAction(form({ id: jobId })))).toEqual({ redirect: "/admin/jobs" });
  });

  it("saves the announcement bar and an email template", async () => {
    expect(await admin.saveAnnouncementAction(empty, form({ enabled: "on", text: "We are hiring", link: "/careers", linkLabel: "See roles" }))).toMatchObject({ ok: expect.any(String) });
    expect(await admin.saveTemplateAction(empty, form({ name: "Follow up", subject: "Following up", body: "Hi {{first_name}}, just checking in." }))).toMatchObject({ ok: "Template saved." });
  });
});

describe("enquiries", () => {
  it("updates status, owner and follow-up and adds notes", async () => {
    const { saveEnquiry } = await import("@/lib/cms/store");
    saveEnquiry({ reference: "STW-TEST01", kind: "contact", source: "Contact form", name: "Ria", email: "ria@example.test", phone: "", service: "", message: "Need a site", payload: "{}", created_at: new Date().toISOString() } as never);
    const id = (getDb().prepare("SELECT id FROM enquiries WHERE reference = ?").get("STW-TEST01") as { id: number }).id;
    expect(await admin.updateRecordAction(empty, form({ entity: "enquiry", id: String(id), status: "contacted", assignee: "Hema HR", follow_up_at: "2026-12-20" }))).toMatchObject({ ok: "Saved." });
    expect(await admin.addNoteAction(empty, form({ entity: "enquiry", id: String(id), body: "Called, will send a proposal." }))).toMatchObject({ ok: "Note added." });
    const row = getDb().prepare("SELECT status, assignee, follow_up_at FROM enquiries WHERE id = ?").get(id);
    expect(row).toMatchObject({ status: "contacted", assignee: "Hema HR", follow_up_at: "2026-12-20" });
  });
});

describe("money", () => {
  it("submits, approves and pays an expense claim", async () => {
    await signInAs("dev@example.test", "Dev-pass-12345");
    expect(await expenses.submitClaimAction(empty, form({ spent_on: localDay(), category: "Travel", amount: "450.50", description: "Cab to the client office" }))).toMatchObject({ ok: expect.any(String) });
    const claim = getDb().prepare("SELECT id FROM expense_claims WHERE user_id = ?").get(devId) as { id: number };
    await signInAs("owner@example.test", "Owner-pass-12345");
    expect(await expenses.decideClaimAction(empty, form({ id: String(claim.id), decision: "approved" }))).toMatchObject({ ok: expect.any(String) });
    expect(await expenses.markClaimPaidAction(empty, form({ id: String(claim.id) }))).toMatchObject({ ok: expect.any(String) });
  });

  it("adds equipment and assigns it", async () => {
    const saved = await run(assets.saveAssetAction(empty, form({ tag: "LAP-9", name: "ThinkPad", category: "Laptop", serial: "X1" })));
    const asset = getDb().prepare("SELECT id FROM assets WHERE tag = 'LAP-9'").get() as { id: number } | undefined;
    expect(asset, JSON.stringify(saved)).toBeTruthy();
    expect(await run(assets.assignAssetAction(empty, form({ id: String(asset!.id), user_id: String(devId) })))).not.toMatchObject({ error: expect.anything() });
  });

  it("sets a salary and runs payroll for a month", async () => {
    getDb().prepare("UPDATE users SET joined_on = '2026-01-01', created_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(devId);
    const saved = await run(payroll.saveSalaryAction(empty, form({ user_id: String(devId), basic: "30000", hra: "10000", allowance: "5000", professional_tax: "200", tds: "0", pf_enabled: "on" })));
    expect(saved).toEqual({ redirect: `/admin/payroll?saved=${devId}` });
    const created = await payroll.createPayrollRunAction(empty, form({ month: "2026-11" }));
    expect(created).toMatchObject({ ok: expect.stringContaining("created") });
    const runId = (getDb().prepare("SELECT id FROM payroll_runs").get() as { id: number }).id;
    expect(await payroll.payrollOperationAction(empty, form({ id: String(runId), operation: "finalize" }))).toMatchObject({ ok: "Payroll updated." });
    expect(await payroll.payrollOperationAction(empty, form({ id: String(runId), operation: "paid" }))).toMatchObject({ ok: "Payroll updated." });
  });
});

describe("account", () => {
  it("changes the owner's own password", async () => {
    const result = await run(admin.changeOwnPasswordAction(empty, form({ current: "Owner-pass-12345", next: "Owner-new-pass-678", confirm: "Owner-new-pass-678" })));
    expect(result).toEqual({ redirect: "/admin?password=changed" });
    await setPassword(ownerId, "Owner-pass-12345");
  });
});
