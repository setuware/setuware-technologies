"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";

import { renderEmail, textToBlocks } from "@/lib/email-kit";
import { meetingLinkEmail } from "@/lib/email-templates";
import { RateLimiter } from "@/lib/rate-limit";
import {
  audit,
  can,
  listUsers,
  seesAll,
  type AdminUser,
  completeTwoFactor,
  createPasswordToken,
  createUser,
  describeDevice,
  deleteUser,
  disableTwoFactor,
  enableTwoFactor,
  getUser,
  getUserByEmail,
  isNewDeviceSignIn,
  newTotpSecret,
  ownerCount,
  passwordProblem,
  pendingTwoFactor,
  revokeOtherSessions,
  revokeSession,
  sessionAfterPasswordSet,
  unlockUser,
  redeemPasswordToken,
  SESSION_COOKIE,
  SESSION_DAYS,
  setPassword,
  signIn,
  signOut,
  nextEmployeeCode,
  updateEmployment,
  updateProfile,
  updateUser,
  verifyPassword,
  type Role,
} from "@/lib/cms/auth";
import { getDb } from "@/lib/cms/db";
import { slugify } from "@/lib/cms/markdown";
import { CMS_TAGS } from "@/lib/cms/public";
import { requireUser } from "@/lib/cms/session";
import {
  APPLICATION_STATUSES,
  deleteJob,
  deletePost,
  ENQUIRY_STATUSES,
  getApplication,
  getEnquiry,
  getJobRecord,
  getPostRecord,
  jobLists,
  saveJob,
  savePost,
  slugTaken,
  type ApplicationRecord,
  type EnquiryRecord,
  type JobInput,
  type PostInput,
} from "@/lib/cms/store";
import { saveUpload, UploadError } from "@/lib/cms/uploads";
import { credentialsEmail, generatePassword, inviteEmail, newSignInEmail, welcomeEmail, type WelcomeAccess } from "@/lib/cms/account-emails";
import { sendAccountEmail, sendEmail } from "@/lib/cms/mailer";
import { notify } from "@/lib/cms/notify";
import { deleteRole, getRole, roleInUse, roleName, saveRole } from "@/lib/cms/rbac";
import { getLead, leadStatuses, syncLeads, type CrmLead } from "@/lib/cms/crm-leads";
import { addZohoLeadNote, updateZohoLead, zohoUsers } from "@/lib/zoho-crm";
import {
  addNote,
  bulkStatus,
  deleteMedia,
  deleteSubscriber,
  deleteTemplate,
  saveTemplate,
  setAssignee,
  setFollowUp,
  setInterview,
  setRating,
  setSetting,
  setStatus,
} from "@/lib/cms/crm";
import { bookingInvite, emailConfigured, getTransporter, senderAddress } from "@/lib/lead-email";
import { authUrl } from "@/lib/portal";
import { site } from "@/lib/site";
import { esc } from "@/lib/slack";
import { slackJobChange, slackPostPublished, slackSecurity, slackSignIn, slackTeam, slackWelcome, slackWin } from "@/lib/slack-events";

export interface FormState {
  error?: string;
  fields?: Record<string, string>;
  ok?: string;
  /** Sign-in: the password was right, now ask for the 2-step code. */
  step?: "code";
  /** Invite / reset link to copy when e-mail is not available. */
  link?: string;
  /** Temporary password to share by hand when it could not be e-mailed. */
  password?: string;
  /** Recovery codes, shown once after turning on 2-step verification. */
  codes?: string[];
}

const text = (form: FormData, key: string, max = 2000) => String(form.get(key) ?? "").trim().slice(0, max);
const lines = (form: FormData, key: string) =>
  text(form, key, 8000)
    .split("\n")
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);

/* -------------------------------------------------------------------------- */
/* Sign in / out                                                               */
/* -------------------------------------------------------------------------- */

const loginLimiter = new RateLimiter({ limit: 8, windowMs: 15 * 60_000 });
const codeLimiter = new RateLimiter({ limit: 10, windowMs: 15 * 60_000 });
const forgotLimiter = new RateLimiter({ limit: 5, windowMs: 60 * 60_000 });

async function device(): Promise<{ userAgent?: string; ip?: string }> {
  const h = await headers();
  return {
    userAgent: h.get("user-agent") ?? undefined,
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || undefined,
  };
}

function alertNewDeviceSignIn(user: AdminUser, token: string, info: { userAgent?: string; ip?: string }): void {
  try {
    if (!isNewDeviceSignIn(user.id, info.userAgent, token)) return;
    const time = new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
      timeZoneName: "short",
    }).format(new Date());
    const email = newSignInEmail({
      time,
      device: describeDevice(info.userAgent ?? null).label,
      ip: info.ip ?? "Unknown IP",
    });
    void sendEmail(user.email, email).catch(() => undefined);
  } catch {
    return;
  }
}

async function setSessionCookie(token: string, days = SESSION_DAYS): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: days * 86_400,
  });
}

const minutesUntil = (iso?: string) => Math.max(1, Math.ceil(((iso ? Date.parse(iso) : Date.now()) - Date.now()) / 60_000));

export async function loginAction(_previous: FormState, form: FormData): Promise<FormState> {
  const info = await device();
  const limit = loginLimiter.consume(`login:${info.ip ?? "local"}`);
  if (!limit.ok) return { error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.` };

  const email = text(form, "email", 254);
  const result = await signIn(email, String(form.get("password") ?? ""), info);
  if (!result.ok) {
    if (result.reason === "locked") {
      audit(email, "account locked", "account", "too many wrong passwords");
      slackSecurity("Setuware Core account locked", `*${esc(email)}* was locked after too many wrong passwords.`, [["IP address", info.ip]]);
      return { error: `This account is locked after too many wrong passwords. Try again in ${minutesUntil(result.lockedUntil)} minutes, or ask the owner to unlock it.` };
    }
    return { error: "That email and password do not match an active account." };
  }
  if (result.needsCode) {
    await setSessionCookie(result.token, 1);
    return { step: "code" };
  }
  await setSessionCookie(result.token);
  alertNewDeviceSignIn(result.user, result.token, info);
  audit(result.user.name, "signed in", "account", result.user.email);
  slackSignIn(result.user, info);
  redirect("/admin");
}

export async function verifyCodeAction(_previous: FormState, form: FormData): Promise<FormState> {
  const info = await device();
  if (!codeLimiter.consume(`code:${info.ip ?? "local"}`).ok) return { step: "code", error: "Too many attempts. Wait a few minutes." };
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!pendingTwoFactor(token)) return { error: "Your sign-in expired. Enter your password again." };
  const user = completeTwoFactor(token, text(form, "code", 20));
  if (!user) return { step: "code", error: "That code is not correct. Use the current 6-digit code or a recovery code." };
  await setSessionCookie(token as string);
  alertNewDeviceSignIn(user, token as string, info);
  audit(user.name, "signed in", "account", `${user.email} (2-step)`);
  slackSignIn(user, info);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const jar = await cookies();
  signOut(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/** Always answers the same way, so it cannot be used to find out who has an account. */
export async function forgotPasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const info = await device();
  if (!forgotLimiter.consume(`forgot:${info.ip ?? "local"}`).ok) return { error: "Too many requests. Try again later." };
  const email = text(form, "email", 254).toLowerCase();
  const user = getUserByEmail(email);
  if (user?.active) {
    const token = createPasswordToken(user.id, "reset");
    await sendAccountEmail(
      user.email,
      "Reset your Setuware Core password",
      [`Hi ${user.name.split(" ")[0]},`, "Someone asked to reset the password for your Setuware Core account. This link works once and expires in one hour."],
      { url: authUrl("set-password", `?token=${token}`), label: "Choose a new password" },
    );
    audit(user.name, "requested password reset", "account", user.email);
    slackSecurity("Password reset requested", `A reset link was emailed to *${esc(user.name)}* (${esc(user.email)}) from the sign-in page.`, [["IP address", info.ip]]);
  }
  return { ok: "If that email has an account, a reset link is on its way. Check your inbox (and spam)." };
}

export async function setPasswordFromLinkAction(_previous: FormState, form: FormData): Promise<FormState> {
  const token = text(form, "token", 200);
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (password !== String(form.get("confirm") ?? "")) return { error: "The passwords do not match." };
  const user = await redeemPasswordToken(token, password);
  if (!user) return { error: "This link has expired or was already used. Ask for a new one." };
  audit(user.name, "set password from link", "account", user.email);
  slackSecurity("Password changed", `*${esc(user.name)}* (${esc(user.email)}) set a new password from an emailed link.`);
  const session = sessionAfterPasswordSet(user, await device());
  await setSessionCookie(session.token, session.needsCode ? 1 : SESSION_DAYS);
  if (session.needsCode) redirect("/admin/login?step=code");
  redirect("/admin");
}

/* -------------------------------------------------------------------------- */
/* Posts                                                                       */
/* -------------------------------------------------------------------------- */

export async function savePostAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("posts");
  const id = Number(form.get("id")) || undefined;
  if (!can(user, id ? "posts.edit" : "posts.create")) return { error: "Your role cannot " + (id ? "edit" : "create") + " posts." };
  const title = text(form, "title", 200);
  const slug = slugify(text(form, "slug", 120) || title);
  const fields: Record<string, string> = {};
  if (title.length < 5) fields.title = "Give the post a title (at least 5 characters).";
  if (!slug) fields.slug = "Enter a URL slug.";
  else if (slugTaken("posts", slug, id)) fields.slug = "Another post already uses this URL.";
  const body = String(form.get("body") ?? "").slice(0, 200_000);
  const status = form.get("intent") === "publish" ? "published" : form.get("intent") === "draft" ? "draft" : (text(form, "status") as "draft" | "published");
  if (status === "published" && body.trim().length < 50) fields.body = "Write at least a paragraph before publishing.";
  if (status === "published" && !can(user, "posts.publish")) {
    return { error: "Your role can save drafts but not publish. Save as draft and ask an editor to publish." };
  }
  if (Object.keys(fields).length) return { error: "Please fix the highlighted fields.", fields };

  let coverSrc = text(form, "cover_src", 500);
  const cover = form.get("cover");
  if (cover instanceof File && cover.size > 0) {
    try {
      coverSrc = `/media/${(await saveUpload("media", cover)).file}`;
    } catch (error) {
      return { error: error instanceof UploadError ? error.message : "The image could not be saved.", fields: { cover: "Upload failed." } };
    }
  }

  const publishedAt = text(form, "published_at", 30) || new Date().toISOString().slice(0, 10);
  const input: PostInput = {
    slug,
    title,
    excerpt: text(form, "excerpt", 400),
    category: text(form, "category", 60) || "Insights",
    author_name: text(form, "author_name", 80) || user.name,
    author_role: text(form, "author_role", 80),
    cover_src: coverSrc,
    cover_alt: text(form, "cover_alt", 200) || title,
    body,
    seo_title: text(form, "seo_title", 70) || null,
    seo_description: text(form, "seo_description", 170) || null,
    featured: form.get("featured") === "on" ? 1 : 0,
    status,
    published_at: publishedAt,
  };
  const wasPublished = id ? getPostRecord(id)?.status === "published" : false;
  const savedId = savePost(input, user.name, id);
  if (status === "published" && !wasPublished && publishedAt <= new Date().toISOString()) {
    slackPostPublished({ id: savedId, title, slug, excerpt: input.excerpt, author: input.author_name });
  }
  audit(user.name, id ? "updated post" : "created post", "post", `${title} (${status})`);
  updateTag(CMS_TAGS.posts);
  if (!id) redirect(`/admin/posts/${savedId}?saved=1`);
  refresh();
  return { ok: status === "published" ? "Saved and live on the site." : "Draft saved." };
}

export async function deletePostAction(form: FormData): Promise<void> {
  const user = await requireUser("posts.delete");
  const id = Number(form.get("id"));
  const record = getPostRecord(id);
  if (record) {
    deletePost(id);
    audit(user.name, "deleted post", "post", record.title);
    updateTag(CMS_TAGS.posts);
  }
  redirect("/admin/posts");
}

/** Uploads an image for use inside a post body; returns its URL. */
export async function uploadImageAction(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireUser("media.upload");
  const file = form.get("file");
  if (!(file instanceof File)) return { error: "Choose an image." };
  try {
    return { url: `/media/${(await saveUpload("media", file)).file}` };
  } catch (error) {
    return { error: error instanceof UploadError ? error.message : "Upload failed." };
  }
}

/* -------------------------------------------------------------------------- */
/* Jobs                                                                        */
/* -------------------------------------------------------------------------- */

export async function saveJobAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("jobs");
  const id = Number(form.get("id")) || undefined;
  if (!can(user, id ? "jobs.edit" : "jobs.create")) return { error: "Your role cannot " + (id ? "edit" : "create") + " jobs." };
  const title = text(form, "title", 120);
  const slug = slugify(text(form, "slug", 120) || title);
  const summary = text(form, "summary", 300);
  const fields: Record<string, string> = {};
  if (title.length < 3) fields.title = "Enter the job title.";
  if (!slug) fields.slug = "Enter a URL slug.";
  else if (slugTaken("jobs", slug, id)) fields.slug = "Another job already uses this URL.";
  if (summary.length < 30) fields.summary = "Write a one- or two-sentence summary (30+ characters).";
  const responsibilities = lines(form, "responsibilities");
  const requirements = lines(form, "requirements");
  if (responsibilities.length === 0) fields.responsibilities = "Add at least one responsibility.";
  if (requirements.length === 0) fields.requirements = "Add at least one requirement.";
  if (Object.keys(fields).length) return { error: "Please fix the highlighted fields.", fields };

  const status = (["draft", "open", "closed"].includes(text(form, "status")) ? text(form, "status") : "open") as JobInput["status"];
  const input: JobInput = {
    slug,
    title,
    short_title: text(form, "short_title", 60) || null,
    team: text(form, "team", 60) || "Engineering",
    location: text(form, "location", 80) || "Gurugram (on-site)",
    type: text(form, "type", 30) || "Full-time",
    experience: text(form, "experience", 40),
    summary,
    skills: text(form, "skills", 600).split(",").map((skill) => skill.trim()).filter(Boolean),
    responsibilities,
    requirements,
    nice_to_haves: lines(form, "nice_to_haves"),
    status,
    posted_at: text(form, "posted_at", 30) || new Date().toISOString().slice(0, 10),
  };
  const previousStatus = id ? getJobRecord(id)?.status : undefined;
  const savedId = saveJob(input, user.name, id);
  if (status !== previousStatus && (status === "open" || previousStatus === "open")) {
    slackJobChange({ id: savedId, title, slug, location: input.location, type: input.type }, status === "open" ? "opened" : "closed", user.name);
  }
  audit(user.name, id ? "updated job" : "created job", "job", `${title} (${status})`);
  updateTag(CMS_TAGS.jobs);
  if (!id) redirect(`/admin/jobs/${savedId}?saved=1`);
  refresh();
  return { ok: status === "open" ? "Saved and live on the careers page." : "Saved." };
}

export async function deleteJobAction(form: FormData): Promise<void> {
  const user = await requireUser("jobs.delete");
  const id = Number(form.get("id"));
  const record = getJobRecord(id);
  if (record) {
    deleteJob(id);
    audit(user.name, "deleted job", "job", record.title);
    updateTag(CMS_TAGS.jobs);
  }
  redirect("/admin/jobs");
}

/* -------------------------------------------------------------------------- */
/* Applications and enquiries                                                  */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Team                                                                        */
/* -------------------------------------------------------------------------- */


/**
 * Adds a team member. By default it generates a temporary password and
 * e-mails the login details; "invite" e-mails a link to choose a password
 * instead. A welcome e-mail with their role and first-day steps follows.
 */
export async function createUserAction(_previous: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser("users.manage");
  const email = text(form, "email", 254).toLowerCase();
  const name = text(form, "name", 80);
  const role = text(form, "role") as Role;
  const method = form.get("method") === "invite" ? "invite" : "credentials";
  const password = method === "credentials" ? String(form.get("password") ?? "").trim() || generatePassword() : "";
  const joinedOn = text(form, "joined_on", 10);
  const managerId = Number(form.get("manager_id")) || null;
  const fields: Record<string, string> = {};
  if (!/^\S+@\S+\.\S+$/.test(email)) fields.email = "Enter a valid email.";
  if (name.length < 2) fields.name = "Enter a name.";
  if (!getRole(role)) fields.role = "Choose a role.";
  if (password) {
    const problem = passwordProblem(password);
    if (problem) fields.password = problem;
  }
  if (joinedOn && !/^\d{4}-\d{2}-\d{2}$/.test(joinedOn)) fields.joined_on = "Choose a valid date.";
  if (managerId && !getUser(managerId)) fields.manager_id = "Choose someone on the team.";
  if (getUserByEmail(email)) fields.email = "This email already has an account.";
  if (Object.keys(fields).length) return { error: "Please fix the highlighted fields.", fields };

  const user = await createUser({ email, name, role, ...(password ? { password } : {}) });
  updateEmployment(user.id, {
    employeeCode: text(form, "employee_code", 30) || nextEmployeeCode(),
    employmentType: "",
    exitOn: null,
  });
  const profile = { designation: text(form, "designation", 80), department: text(form, "department", 60), joinedOn: joinedOn || null, managerId };
  if (profile.designation || profile.department || profile.joinedOn || profile.managerId) {
    updateProfile(user.id, { ...profile, phone: "", birthday: null });
  }
  audit(owner.name, "added team member", "user", `${name} (${role}, ${method})`);
  const joining = [profile.designation, profile.department].filter(Boolean).join(", ");
  slackTeam(
    `New team member · ${name}`,
    `${esc(owner.name)} added *${esc(name)}*${joining ? ` (${esc(joining)})` : ""} as *${esc(roleName(role))}*.${profile.joinedOn ? ` Joining on ${esc(profile.joinedOn)}.` : ""}`,
    { text: "View profile", path: `/admin/people/${user.id}` },
  );
  slackWelcome({ name, designation: profile.designation, department: profile.department, joinedOn: profile.joinedOn, managerName: managerId ? getUser(managerId)?.name : undefined });
  slackSecurity("New team account", `${esc(owner.name)} created a Setuware Core account for *${esc(name)}* (${esc(email)}) with the *${esc(roleName(role))}* role.`);
  refresh();

  const access = password ? await emailCredentials(user.id, password, owner) : await sendInvite(user.id, owner);
  if (form.get("welcome") !== "on") return access;
  const welcomed = await emailWelcome(user.id, owner, method);
  if (!welcomed || !access.ok) return access;
  return access.password ? access : { ...access, ok: `${access.ok} A welcome email was sent too.` };
}

async function emailCredentials(userId: number, password: string, sender: AdminUser): Promise<FormState> {
  const user = getUser(userId);
  if (!user) return { error: "User not found." };
  const sent = await sendEmail(user.email, credentialsEmail(user, password, sender.name), sender.email);
  return sent
    ? { ok: `Login details emailed to ${user.email}. They will choose their own password at first sign-in.` }
    : { ok: "Email is not set up, so share these login details privately (they must change the password at first sign-in).", password, link: authUrl("login") };
}

async function emailWelcome(userId: number, sender: AdminUser, access?: WelcomeAccess): Promise<boolean> {
  const user = getUser(userId);
  if (!user) return false;
  const manager = user.managerId ? getUser(user.managerId) : null;
  const how = access ?? (!user.hasPassword ? "invited" : user.mustChangePassword ? "temporary" : "active");
  return sendEmail(user.email, welcomeEmail({ ...user, managerName: manager?.name }, sender.name, how), sender.email);
}

async function sendInvite(userId: number, sender: AdminUser): Promise<FormState> {
  const user = getUser(userId);
  if (!user) return { error: "User not found." };
  const token = createPasswordToken(user.id, "invite");
  const url = authUrl("set-password", `?token=${token}`);
  const sent = await sendEmail(user.email, inviteEmail(user, url, sender.name), sender.email);
  return sent
    ? { ok: `Invite emailed to ${user.email}.`, link: url }
    : { ok: "Email is not set up, so copy this invite link and send it to them (WhatsApp works).", link: url };
}

/** Sets a fresh temporary password and e-mails the login details. */
export async function emailLoginDetailsAction(_previous: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser("users.manage");
  const user = getUser(Number(form.get("id")));
  if (!user) return { error: "User not found." };
  if (!user.active) return { error: `${user.name} cannot sign in right now. Tick "Can sign in" and save first.` };
  const password = generatePassword();
  await setPassword(user.id, password, true);
  audit(owner.name, "emailed login details", "user", user.email);
  slackSecurity("Temporary password issued", `${esc(owner.name)} reset *${esc(user.name)}*'s password and emailed new login details.`);
  refresh();
  return emailCredentials(user.id, password, owner);
}

export async function sendWelcomeAction(_previous: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser("users.manage");
  const user = getUser(Number(form.get("id")));
  if (!user) return { error: "User not found." };
  const sent = await emailWelcome(user.id, owner);
  if (sent) audit(owner.name, "sent welcome email", "user", user.email);
  return sent ? { ok: `Welcome email sent to ${user.email}.` } : { error: "Email is not set up on the server, so the welcome email could not be sent." };
}

export async function resendInviteAction(_previous: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser("users.manage");
  const state = await sendInvite(Number(form.get("id")), owner);
  audit(owner.name, "sent invite", "user", `#${form.get("id")}`);
  return state;
}

export async function sendResetLinkAction(_previous: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser("users.manage");
  const user = getUser(Number(form.get("id")));
  if (!user) return { error: "User not found." };
  const token = createPasswordToken(user.id, "reset");
  const url = authUrl("set-password", `?token=${token}`);
  const sent = await sendAccountEmail(
    user.email,
    "Reset your Setuware Core password",
    [`Hi ${user.name.split(" ")[0]},`, `${owner.name} sent you a link to choose a new password. It works once and expires in one hour.`],
    { url, label: "Choose a new password" },
  );
  audit(owner.name, "sent reset link", "user", user.email);
  slackSecurity("Password reset link sent", `${esc(owner.name)} sent *${esc(user.name)}* (${esc(user.email)}) a password reset link.`);
  return sent ? { ok: `Reset link emailed to ${user.email}.`, link: url } : { ok: "Email is not set up; copy this link and send it to them.", link: url };
}

export async function updateUserAction(form: FormData): Promise<void> {
  const owner = await requireUser("users.manage");
  const id = Number(form.get("id"));
  const target = getUser(id);
  if (!target) redirect("/admin/users");
  const role = text(form, "role") as Role;
  const active = form.get("active") === "on";
  // Never leave the portal without an active owner.
  const removingOwner = target.role === "owner" && (role !== "owner" || !active);
  if (removingOwner && ownerCount() <= 1) redirect("/admin/users?error=last-owner");
  updateUser(id, { role: getRole(role) ? role : target.role, active }, owner.id);
  audit(owner.name, "updated team member", "user", `${target.name} → ${role}${active ? "" : " (disabled)"}`);
  const changes = [
    getRole(role) && role !== target.role ? `role changed from *${esc(roleName(target.role))}* to *${esc(roleName(role))}*` : "",
    target.active && !active ? "sign-in *disabled*" : "",
    !target.active && active ? "sign-in *re-enabled*" : "",
  ].filter(Boolean);
  if (changes.length) slackSecurity(`Access changed · ${target.name}`, `${esc(owner.name)} updated *${esc(target.name)}*: ${changes.join(", ")}.`);
  redirect("/admin/users");
}

export async function removeUserAction(form: FormData): Promise<void> {
  const owner = await requireUser("users.manage");
  const target = getUser(Number(form.get("id")));
  if (!target) redirect("/admin/users");
  if (target.id === owner.id) redirect("/admin/users?error=self");
  if (target.role === "owner" && target.active && ownerCount() <= 1) redirect("/admin/users?error=last-owner");
  deleteUser(target.id, owner.id);
  audit(owner.name, "removed team member", "user", `${target.name} (${target.email})`);
  slackSecurity(`Team member removed · ${target.name}`, `${esc(owner.name)} removed *${esc(target.name)}* (${esc(target.email)}) and their Setuware Core access.`);
  slackTeam(`Team member removed · ${target.name}`, `${esc(owner.name)} removed *${esc(target.name)}* from the team.`);
  redirect(`/admin/users?removed=${encodeURIComponent(target.name)}`);
}

export async function resetUserPasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser("users.manage");
  const id = Number(form.get("id"));
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  await setPassword(id, password, true);
  audit(owner.name, "set temporary password", "user", `#${id}`);
  const member = getUser(id);
  slackSecurity("Temporary password set", `${esc(owner.name)} set a temporary password for *${esc(member?.name ?? `#${id}`)}*. They are signed out everywhere.`);
  return { ok: "Temporary password set. They are signed out and must choose a new password at next sign-in." };
}

export async function userSecurityAction(form: FormData): Promise<void> {
  const owner = await requireUser("users.manage");
  const id = Number(form.get("id"));
  const user = getUser(id);
  if (!user) redirect("/admin/users");
  const op = text(form, "op");
  if (op === "unlock") unlockUser(id);
  if (op === "signout") revokeOtherSessions(id);
  if (op === "reset-2fa") disableTwoFactor(id);
  const done = op === "unlock" ? "unlocked account" : op === "signout" ? "signed out everywhere" : "reset 2-step verification";
  audit(owner.name, done, "user", user.email);
  slackSecurity(
    `${op === "unlock" ? "Account unlocked" : op === "signout" ? "Signed out everywhere" : "2-step verification reset"} · ${user.name}`,
    `${esc(owner.name)} ${op === "unlock" ? "unlocked" : op === "signout" ? "signed out all sessions of" : "turned off 2-step verification for"} *${esc(user.name)}* (${esc(user.email)}).`,
  );
  refresh();
}

export async function changeOwnPasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(undefined, { allowPasswordChange: true, allowTwoFactorSetup: true });
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const row = getDb().prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as { password_hash: string };
  if (!(await verifyPassword(current, row.password_hash))) return { error: "Your current password is not correct." };
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next === current) return { error: "Choose a password different from the current one." };
  if (next !== String(form.get("confirm") ?? "")) return { error: "The new passwords do not match." };
  await setPassword(user.id, next);
  audit(user.name, "changed password", "account", user.email);
  const session = sessionAfterPasswordSet({ ...user, twoFactor: false }, await device());
  await setSessionCookie(session.token);
  redirect("/admin?password=changed");
}

/* Two-step verification and devices (own account) */

export async function startTwoFactorAction(): Promise<void> {
  const user = await requireUser(undefined, { allowPasswordChange: true, allowTwoFactorSetup: true });
  if (!user.twoFactor) getDb().prepare("UPDATE users SET totp_secret = ? WHERE id = ?").run(newTotpSecret(), user.id);
  refresh();
}

export async function confirmTwoFactorAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(undefined, { allowPasswordChange: true, allowTwoFactorSetup: true });
  const currentToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!currentToken) return { error: "Your session expired. Sign in again and restart setup." };
  const row = getDb().prepare("SELECT totp_secret FROM users WHERE id = ?").get(user.id) as { totp_secret: string | null };
  if (!row.totp_secret) return { error: "Start the setup again." };
  const codes = enableTwoFactor(user.id, row.totp_secret, text(form, "code", 10));
  if (!codes) return { error: "That code is not correct. Check the time on your phone and try the newest code." };
  revokeOtherSessions(user.id, currentToken);
  audit(user.name, "turned on 2-step verification", "account", user.email);
  return { ok: "2-step verification is on. Other devices have been signed out.", codes };
}

export async function disableTwoFactorAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const row = getDb().prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as { password_hash: string };
  if (!(await verifyPassword(String(form.get("password") ?? ""), row.password_hash))) return { error: "Enter your current password to turn this off." };
  disableTwoFactor(user.id);
  audit(user.name, "turned off 2-step verification", "account", user.email);
  slackSecurity(`2-step verification turned off · ${user.name}`, `*${esc(user.name)}* (${esc(user.email)}) turned off 2-step verification on their account.`);
  refresh();
  return { ok: "2-step verification is off." };
}

export async function revokeSessionAction(form: FormData): Promise<void> {
  const user = await requireUser(undefined, { allowPasswordChange: true, allowTwoFactorSetup: true });
  const jar = await cookies();
  if (form.get("all") === "1") revokeOtherSessions(user.id, jar.get(SESSION_COOKIE)?.value);
  else revokeSession(user.id, text(form, "session", 100));
  audit(user.name, "signed out a device", "account", user.email);
  refresh();
}

/* -------------------------------------------------------------------------- */
/* Team workflow: timeline, e-mail, assignment, bulk, duplicates, settings     */
/* -------------------------------------------------------------------------- */

type Entity = "enquiry" | "application" | "lead";
const AREA: Record<Entity, "enquiries" | "applications" | "leads"> = { enquiry: "enquiries", application: "applications", lead: "leads" };

/** People without "all records" may only act on records assigned to them. */
function inScope(user: AdminUser, entity: Entity, record: { assignee: string | null } | null): boolean {
  return Boolean(record) && (seesAll(user, AREA[entity]) || record?.assignee === user.name);
}

function entityOf(form: FormData): Entity {
  const value = form.get("entity");
  return value === "application" ? "application" : value === "lead" ? "lead" : "enquiry";
}

type AnyRecord = (EnquiryRecord | ApplicationRecord | CrmLead) & { status: string; assignee: string | null; email: string; name: string };

function getRecord(entity: Entity, id: number): AnyRecord | null {
  return (entity === "enquiry" ? getEnquiry(id) : entity === "application" ? getApplication(id) : getLead(id)) as AnyRecord | null;
}

/** Writes a change back to Zoho for CRM leads; returns a warning on failure. */
async function toZoho(entity: Entity, record: AnyRecord, work: (zohoId: string) => Promise<void>): Promise<string | null> {
  if (entity !== "lead") return null;
  try {
    await work((record as CrmLead).zoho_id);
    return null;
  } catch (error) {
    return `Saved here, but Zoho was not updated (${error instanceof Error ? error.message : "error"}).`;
  }
}

export async function addNoteAction(_previous: FormState, form: FormData): Promise<FormState> {
  const entity = entityOf(form);
  const user = await requireUser(`${AREA[entity]}.edit`);
  const body = text(form, "body", 5000);
  if (body.length < 2) return { error: "Write a note first." };
  const target = getRecord(entity, Number(form.get("id")));
  if (!target || !inScope(user, entity, target)) return { error: "This record is not assigned to you." };
  addNote(entity, Number(form.get("id")), "note", user.name, body);
  const warning = await toZoho(entity, target, (zohoId) => addZohoLeadNote(zohoId, `Note from ${user.name}`, body));
  refresh();
  return warning ? { error: warning } : { ok: entity === "lead" ? "Note added here and in Zoho." : "Note added." };
}

/** Status, owner, follow-up date (enquiries) or rating and interview (applications). */
export async function updateRecordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const entity = entityOf(form);
  const user = await requireUser(`${AREA[entity]}.edit`);
  const id = Number(form.get("id"));
  const record = getRecord(entity, id);
  if (!record || !inScope(user, entity, record)) return { error: "Record not found." };
  const allowed: readonly string[] = entity === "enquiry" ? ENQUIRY_STATUSES : entity === "application" ? APPLICATION_STATUSES : leadStatuses();
  const warnings: string[] = [];

  const status = text(form, "status", 60);
  if (status && allowed.includes(status) && status !== record.status) {
    setStatus(entity, id, status);
    addNote(entity, id, "status", user.name, `Status changed from ${record.status || "none"} to ${status}`);
    if (status === "won" && entity !== "application") slackWin([record], entity, user.name);
    const warning = await toZoho(entity, record, (zohoId) => updateZohoLead(zohoId, { Lead_Status: status }));
    if (warning) warnings.push(warning);
  }
  const assignee = text(form, "assignee", 80) || null;
  // Only people who see every record (or may assign leads) can hand records to someone else.
  const mayAssign = entity === "lead" ? can(user, "leads.assign") : seesAll(user, AREA[entity]);
  if (mayAssign && assignee !== (record.assignee ?? null)) {
    setAssignee(entity, id, assignee);
    addNote(entity, id, "assign", user.name, assignee ? `Assigned to ${assignee}` : "Unassigned");
    const assigned = assignee ? listUsers().find((member) => member.name === assignee && member.active) : null;
    if (assigned && assigned.id !== user.id) {
      const path = entity === "lead" ? `/admin/leads/${id}` : entity === "enquiry" ? `/admin/enquiries/${id}` : `/admin/applications/${id}`;
      const kind = entity === "lead" ? "lead" : entity === "enquiry" ? "enquiry" : "applicant";
      notify(assigned.id, `New ${kind} for you: ${record.name || record.email || "a visitor"}`, [`${user.name} assigned this ${kind} to you.`], path, `Open the ${kind}`);
    }
    if (entity === "lead" && assignee) {
      const staff = listUsers().find((member) => member.name === assignee);
      const warning = await toZoho(entity, record, async (zohoId) => {
        const zohoUser = (await zohoUsers()).find((item) => item.email === staff?.email.toLowerCase());
        if (zohoUser) await updateZohoLead(zohoId, { Owner: { id: zohoUser.id } });
      });
      if (warning) warnings.push(warning);
    }
  }
  if (entity === "enquiry" || entity === "lead") {
    const followUp = text(form, "follow_up_at", 10) || null;
    if (followUp !== ((record as EnquiryRecord).follow_up_at ?? null)) {
      setFollowUp(id, followUp, entity);
      addNote(entity, id, "system", user.name, followUp ? `Follow-up set for ${followUp}` : "Follow-up cleared");
    }
  } else {
    const rating = Number(form.get("rating")) || null;
    if (rating !== ((record as ApplicationRecord).rating ?? null)) setRating(id, rating && rating >= 1 && rating <= 5 ? rating : null);
    const interview = text(form, "interview_at", 16) || null;
    if (interview !== ((record as ApplicationRecord).interview_at ?? null)) {
      setInterview(id, interview);
      addNote(entity, id, "system", user.name, interview ? `Interview scheduled for ${interview.replace("T", " ")}` : "Interview cleared");
    }
  }
  audit(user.name, `updated ${entity}`, entity, `#${id}`);
  refresh();
  return warnings.length ? { error: warnings[0] } : { ok: entity === "lead" ? "Saved here and in Zoho." : "Saved." };
}

export async function sendEmailAction(_previous: FormState, form: FormData): Promise<FormState> {
  const entity = entityOf(form);
  const user = await requireUser(`${AREA[entity]}.edit`);
  const id = Number(form.get("id"));
  const record = getRecord(entity, id);
  if (!record || !inScope(user, entity, record)) return { error: "Record not found." };
  if (!record.email) return { error: "This record has no email address." };
  const subject = text(form, "subject", 200);
  const body = String(form.get("body") ?? "").trim().slice(0, 20_000);
  if (subject.length < 3 || body.length < 10) return { error: "Add a subject and a message." };
  if (!emailConfigured()) return { error: "Email is not set up on the server (SMTP settings)." };
  try {
    await getTransporter().sendMail({
      from: { name: `${user.name} | ${site.name}`, address: senderAddress() },
      to: record.email,
      replyTo: user.email,
      subject,
      text: body,
      html: renderEmail({
        subject,
        preheader: body.slice(0, 120),
        heading: subject,
        blocks: textToBlocks(body),
        contactLine: true,
        reason: `You are receiving this email because you contacted or applied to ${site.name}.`,
      }),
    });
  } catch (error) {
    return { error: `Email could not be sent: ${error instanceof Error ? error.message : "unknown error"}` };
  }
  addNote(entity, id, "email", user.name, `Emailed: ${subject}\n\n${body}`);
  await toZoho(entity, record, (zohoId) => addZohoLeadNote(zohoId, `Email sent by ${user.name}: ${subject}`, body));
  if (entity === "enquiry" && record.status === "new") {
    setStatus(entity, id, "contacted");
    addNote(entity, id, "status", user.name, "Status changed from new to contacted");
  }
  audit(user.name, "sent email", entity, `${record.email}: ${subject}`);
  refresh();
  return { ok: `Sent to ${record.email}.` };
}

/** E-mails the join link for a booked video consultation, with an updated calendar invite. */
export async function sendMeetingLinkAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("enquiries.edit");
  const id = Number(form.get("id"));
  const record = getRecord("enquiry", id);
  if (!record || !inScope(user, "enquiry", record)) return { error: "Record not found." };
  const meetingUrl = String(form.get("meeting_url") ?? "").trim();
  if (meetingUrl.length > 2000) return { error: "That link is too long. Paste the meeting's short join link." };
  let parsed: URL | null = null;
  try {
    parsed = new URL(meetingUrl);
  } catch {}
  if (!parsed || parsed.protocol !== "https:") return { error: "Paste the full meeting link, starting with https://." };
  const enquiry = getEnquiry(id);
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(enquiry?.payload || "{}") as Record<string, unknown>;
  } catch {}
  if (!enquiry || enquiry.kind !== "booking") return { error: "This enquiry is not a consultation booking." };
  const lead = { kind: "booking" as const, reference: enquiry.reference, receivedAt: enquiry.created_at, payload };
  const email = meetingLinkEmail(lead, parsed.href, user.name);
  if (!email) return { error: "This booking has no time slot or email address." };
  if (!emailConfigured()) return { error: "Email is not set up on the server (SMTP settings)." };
  try {
    const invite = bookingInvite(lead, parsed.href);
    await getTransporter().sendMail({
      from: { name: `${user.name} | ${site.name}`, address: senderAddress() },
      to: enquiry.email,
      replyTo: user.email,
      ...email,
      ...(invite ? { icalEvent: invite } : {}),
    });
  } catch (error) {
    return { error: `Email could not be sent: ${error instanceof Error ? error.message : "unknown error"}` };
  }
  addNote("enquiry", id, "email", user.name, `Sent the meeting link: ${parsed.href}`);
  if (enquiry.status === "new") {
    setStatus("enquiry", id, "contacted");
    addNote("enquiry", id, "status", user.name, "Status changed from new to contacted");
  }
  audit(user.name, "sent meeting link", "enquiry", `${enquiry.email}: ${parsed.href}`);
  refresh();
  return { ok: `Meeting link sent to ${enquiry.email}.` };
}

export async function bulkStatusAction(form: FormData): Promise<void> {
  const entity = entityOf(form);
  const user = await requireUser(`${AREA[entity]}.edit`);
  const status = text(form, "bulk_status");
  const allowed: readonly string[] = entity === "enquiry" ? ENQUIRY_STATUSES : entity === "application" ? APPLICATION_STATUSES : leadStatuses();
  const ids = [...new Set(form.getAll("ids").map(Number))]
    .filter(Boolean)
    .slice(0, 500)
    .filter((id) => inScope(user, entity, getRecord(entity, id)));
  if (ids.length && allowed.includes(status)) {
    const won = status === "won" && entity !== "application" ? ids.map((id) => getRecord(entity, id)).filter((record) => record && record.status !== "won") : [];
    bulkStatus(entity, ids, status, user.name);
    if (entity !== "application") slackWin(won.filter((record) => record !== null), entity, user.name);
    if (entity === "lead") {
      for (const id of ids.slice(0, 100)) {
        const lead = getLead(id);
        if (lead) await updateZohoLead(lead.zoho_id, { Lead_Status: status }).catch(() => undefined);
      }
    }
    audit(user.name, "bulk update", entity, `${ids.length} → ${status}`);
  }
  refresh();
}

export async function duplicatePostAction(form: FormData): Promise<void> {
  const user = await requireUser("posts.create");
  const post = getPostRecord(Number(form.get("id")));
  if (!post) redirect("/admin/posts");
  let slug = `${post.slug}-copy`;
  for (let n = 2; slugTaken("posts", slug); n += 1) slug = `${post.slug}-copy-${n}`;
  const { id: _id, created_at: _c, updated_at: _u, updated_by: _b, ...rest } = post;
  const newId = savePost({ ...rest, slug, title: `${post.title} (copy)`, status: "draft" }, user.name);
  audit(user.name, "duplicated post", "post", post.title);
  redirect(`/admin/posts/${newId}`);
}

export async function duplicateJobAction(form: FormData): Promise<void> {
  const user = await requireUser("jobs.create");
  const job = getJobRecord(Number(form.get("id")));
  if (!job) redirect("/admin/jobs");
  let slug = `${job.slug}-copy`;
  for (let n = 2; slugTaken("jobs", slug); n += 1) slug = `${job.slug}-copy-${n}`;
  const lists = jobLists(job);
  const newId = saveJob(
    {
      slug,
      title: `${job.title} (copy)`,
      short_title: job.short_title,
      team: job.team,
      location: job.location,
      type: job.type,
      experience: job.experience,
      summary: job.summary,
      ...lists,
      status: "draft",
      posted_at: new Date().toISOString().slice(0, 10),
    },
    user.name,
  );
  audit(user.name, "duplicated job", "job", job.title);
  redirect(`/admin/jobs/${newId}`);
}

export async function saveTemplateAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("templates.edit");
  const name = text(form, "name", 80);
  const subject = text(form, "subject", 200);
  const body = String(form.get("body") ?? "").trim().slice(0, 10_000);
  const audience = form.get("audience") === "application" ? "application" : "enquiry";
  if (name.length < 3 || subject.length < 3 || body.length < 10) return { error: "Fill in the name, subject and message." };
  const id = Number(form.get("id")) || undefined;
  saveTemplate({ name, audience, subject, body }, id);
  audit(user.name, id ? "updated template" : "created template", "template", name);
  refresh();
  return { ok: "Template saved." };
}

export async function deleteTemplateAction(form: FormData): Promise<void> {
  const user = await requireUser("templates.edit");
  deleteTemplate(Number(form.get("id")));
  audit(user.name, "deleted template", "template", `#${form.get("id")}`);
  refresh();
}

export async function deleteSubscriberAction(form: FormData): Promise<void> {
  const user = await requireUser("subscribers.delete");
  deleteSubscriber(Number(form.get("id")));
  audit(user.name, "removed subscriber", "subscriber", `#${form.get("id")}`);
  refresh();
}

export async function deleteMediaAction(form: FormData): Promise<void> {
  const user = await requireUser("media.delete");
  const name = text(form, "name", 120);
  await deleteMedia(name);
  audit(user.name, "deleted image", "media", name);
  refresh();
}

export async function saveAnnouncementAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("settings.manage");
  const value = {
    enabled: form.get("enabled") === "on",
    text: text(form, "text", 160),
    link: text(form, "link", 300),
    linkLabel: text(form, "linkLabel", 40),
  };
  if (value.enabled && value.text.length < 3) return { error: "Write the announcement text first." };
  if (value.link && !/^(\/|https?:\/\/)/.test(value.link)) return { error: "Links must start with / or https://" };
  setSetting("announcement", value);
  audit(user.name, "updated announcement", "settings", value.enabled ? value.text : "off");
  updateTag(CMS_TAGS.settings);
  return { ok: value.enabled ? "Announcement is live on the website." : "Announcement turned off." };
}

export async function saveSecuritySettingsAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("settings.manage");
  const required = form.get("require2faAdmins") === "on";
  setSetting("require2faAdmins", required);
  audit(user.name, "updated sign-in security settings", "settings", `Two-step sign-in required for admins: ${required ? "on" : "off"}`);
  refresh();
  return { ok: required ? "Two-step sign-in is required for administrators." : "Optional two-step sign-in is restored." };
}

/* -------------------------------------------------------------------------- */
/* Roles                                                                       */
/* -------------------------------------------------------------------------- */

export async function saveRoleAction(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("roles.manage");
  const name = text(form, "name", 60);
  if (name.length < 2) return { error: "Give the role a name." };
  const key = text(form, "key", 60) || undefined;
  if (key === "owner") return { error: "The Owner role always has full access." };
  const permissions = form.getAll("permissions").map(String);
  const saved = saveRole({ key, name, description: text(form, "description", 200), permissions });
  audit(user.name, key ? "updated role" : "created role", "role", `${name} (${permissions.length} permissions)`);
  refresh();
  return { ok: key ? "Role saved. Changes apply on each person's next page load." : `Role "${name}" created (${saved}).` };
}

export async function deleteRoleAction(form: FormData): Promise<void> {
  const user = await requireUser("roles.manage");
  const key = text(form, "key", 60);
  if (roleInUse(key) === 0) {
    deleteRole(key);
    audit(user.name, "deleted role", "role", key);
  }
  refresh();
}

/* -------------------------------------------------------------------------- */
/* CRM sync                                                                    */
/* -------------------------------------------------------------------------- */

export async function syncLeadsAction(): Promise<void> {
  const user = await requireUser("leads.sync");
  const result = await syncLeads();
  audit(user.name, "synced CRM leads", "leads", result.error ?? `${result.synced} changed`);
  refresh();
}
