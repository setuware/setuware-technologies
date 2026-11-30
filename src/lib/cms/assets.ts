import { audit, getUser } from "./auth";
import { localDay } from "./attendance";
import { getDb } from "./db";
import { notify } from "./notify";
import { ASSET_CATEGORIES, ASSET_STATUSES, type AssetCategory, type AssetEventKind, type AssetStatus } from "./asset-types";

export const MAX_ASSET_COST_PAISE = 1_000_000_000;

export interface Asset {
  id: number;
  tag: string;
  name: string;
  category: AssetCategory;
  serial: string;
  purchased_on: string | null;
  cost_paise: number | null;
  status: AssetStatus;
  assigned_to: number | null;
  assigned_at: string | null;
  notes: string;
  created_at: string;
  assigned_name: string | null;
}

export interface AssetInput {
  tag: string;
  name: string;
  category: string;
  serial?: string;
  purchasedOn?: string | null;
  costPaise?: number | null;
  notes?: string;
}

export interface AssetEvent {
  id: number;
  asset_id: number;
  kind: AssetEventKind;
  user_id: number | null;
  actor_id: number | null;
  note: string;
  created_at: string;
}

function validate(input: AssetInput): Omit<AssetInput, "tag" | "name"> & { tag: string; name: string; category: AssetCategory; serial: string; notes: string } {
  const tag = input.tag.trim();
  const name = input.name.trim();
  const serial = (input.serial ?? "").trim();
  const notes = (input.notes ?? "").trim();
  if (tag.length < 2 || tag.length > 40 || !/^[A-Za-z0-9_-]+$/.test(tag)) throw new Error("Asset tags must be 2–40 letters, numbers, hyphens or underscores.");
  if (name.length < 2 || name.length > 120) throw new Error("Asset name must be 2–120 characters.");
  if (!(ASSET_CATEGORIES as readonly string[]).includes(input.category)) throw new Error("Choose a valid equipment category.");
  if (serial.length > 100) throw new Error("Serial number must be 100 characters or fewer.");
  if (notes.length > 2000) throw new Error("Notes must be 2,000 characters or fewer.");
  if (input.costPaise != null && (!Number.isInteger(input.costPaise) || input.costPaise < 0 || input.costPaise > MAX_ASSET_COST_PAISE)) {
    throw new Error("Cost must be between ₹0 and ₹1,00,00,000.");
  }
  if (input.purchasedOn) {
    const date = input.purchasedOn;
    const parsed = new Date(`${date}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || date > localDay()) {
      throw new Error("Choose a valid purchase date that is not in the future.");
    }
  }
  return { ...input, tag, name, category: input.category as AssetCategory, serial, notes };
}

function recordEvent(assetId: number, kind: AssetEventKind, userId: number | null, actorId: number, note: string): void {
  getDb().prepare("INSERT INTO asset_events (asset_id,kind,user_id,actor_id,note,created_at) VALUES (?,?,?,?,?,?)").run(assetId, kind, userId, actorId, note.slice(0, 1000), new Date().toISOString());
}

function actorName(actorId: number): string {
  return getUser(actorId)?.name ?? "System";
}

function getAssetOrThrow(id: number): Asset {
  const asset = getAsset(id);
  if (!asset) throw new Error("Equipment not found.");
  return asset;
}

export function createAsset(input: AssetInput, actorId: number): number {
  const value = validate(input);
  const db = getDb();
  try {
    const result = db.prepare(
      `INSERT INTO assets (tag,name,category,serial,purchased_on,cost_paise,status,notes,created_at)
       VALUES (?,?,?,?,?,?,'available',?,?)`,
    ).run(value.tag, value.name, value.category, value.serial, value.purchasedOn || null, value.costPaise ?? null, value.notes, new Date().toISOString());
    const id = Number(result.lastInsertRowid);
    recordEvent(id, "added", null, actorId, "Equipment added to the register");
    audit(actorName(actorId), "added equipment", "asset", `${value.tag} ${value.name}`);
    return id;
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed: assets.tag/i.test(error.message)) throw new Error("That asset tag is already in use.");
    throw error;
  }
}

export function updateAsset(id: number, input: AssetInput, actorId: number): Asset {
  const current = getAssetOrThrow(id);
  const value = validate(input);
  try {
    getDb().prepare("UPDATE assets SET tag=?,name=?,category=?,serial=?,purchased_on=?,cost_paise=?,notes=? WHERE id=?")
      .run(value.tag, value.name, value.category, value.serial, value.purchasedOn || null, value.costPaise ?? null, value.notes, id);
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed: assets.tag/i.test(error.message)) throw new Error("That asset tag is already in use.");
    throw error;
  }
  recordEvent(id, "edited", current.assigned_to, actorId, "Equipment details updated");
  audit(actorName(actorId), "edited equipment", "asset", `${value.tag} ${value.name}`);
  return getAssetOrThrow(id);
}

export function assignAsset(id: number, userId: number, actorId: number, note = ""): Asset {
  const asset = getAssetOrThrow(id);
  const target = getUser(userId);
  if (asset.status !== "available") throw new Error("Only available equipment can be assigned.");
  if (!target?.active) throw new Error("Choose an active team member.");
  const now = new Date().toISOString();
  getDb().prepare("UPDATE assets SET status='assigned',assigned_to=?,assigned_at=? WHERE id=? AND status='available'").run(userId, now, id);
  recordEvent(id, "assigned", userId, actorId, note.trim() || "Equipment assigned");
  audit(actorName(actorId), "assigned equipment", "asset", `${asset.tag} ${asset.name} to ${target.name}`);
  notify(userId, `Equipment assigned: ${asset.tag} ${asset.name}`, [`${actorName(actorId)} assigned this equipment to you.`], "/admin/assets", "View equipment");
  return getAssetOrThrow(id);
}

export function returnAsset(id: number, actorId: number, conditionNote: string): Asset {
  const asset = getAssetOrThrow(id);
  if (asset.status !== "assigned" || asset.assigned_to == null) throw new Error("Only assigned equipment can be returned.");
  getDb().prepare("UPDATE assets SET status='available',assigned_to=NULL,assigned_at=NULL WHERE id=? AND status='assigned'").run(id);
  recordEvent(id, "returned", asset.assigned_to, actorId, conditionNote.trim() || "Equipment returned");
  audit(actorName(actorId), "returned equipment", "asset", `${asset.tag} ${asset.name}`);
  notify(asset.assigned_to, `Equipment returned: ${asset.tag} ${asset.name}`, [`${actorName(actorId)} recorded the return.`], "/admin/assets", "View equipment");
  return getAssetOrThrow(id);
}

export function sendToRepair(id: number, actorId: number, note = ""): Asset {
  const asset = getAssetOrThrow(id);
  if (asset.status !== "available" && asset.status !== "assigned") throw new Error("Only available or assigned equipment can go to repair.");
  const holder = asset.assigned_to;
  getDb().prepare("UPDATE assets SET status='repair',assigned_to=NULL,assigned_at=NULL WHERE id=?").run(id);
  if (holder != null) {
    recordEvent(id, "returned", holder, actorId, "Returned for repair");
    notify(holder, `Equipment returned: ${asset.tag} ${asset.name}`, [`${actorName(actorId)} sent it for repair.`], "/admin/assets", "View equipment");
  }
  recordEvent(id, "repair", holder, actorId, note.trim() || "Sent for repair");
  audit(actorName(actorId), "sent equipment for repair", "asset", `${asset.tag} ${asset.name}`);
  return getAssetOrThrow(id);
}

export function markRepaired(id: number, actorId: number, note = ""): Asset {
  const asset = getAssetOrThrow(id);
  if (asset.status !== "repair") throw new Error("Only equipment in repair can be marked repaired.");
  getDb().prepare("UPDATE assets SET status='available' WHERE id=? AND status='repair'").run(id);
  recordEvent(id, "repaired", null, actorId, note.trim() || "Repair completed");
  audit(actorName(actorId), "marked equipment repaired", "asset", `${asset.tag} ${asset.name}`);
  return getAssetOrThrow(id);
}

export function retireAsset(id: number, actorId: number, note = ""): Asset {
  const asset = getAssetOrThrow(id);
  if (asset.status === "assigned") throw new Error("Return the equipment before retiring it.");
  getDb().prepare("UPDATE assets SET status='retired' WHERE id=? AND status<>'assigned'").run(id);
  recordEvent(id, "retired", null, actorId, note.trim() || "Equipment retired");
  audit(actorName(actorId), "retired equipment", "asset", `${asset.tag} ${asset.name}`);
  return getAssetOrThrow(id);
}

export function reportIssue(id: number, userId: number, note: string): Asset {
  const asset = getAssetOrThrow(id);
  const clean = note.trim();
  if (asset.status !== "assigned" || asset.assigned_to !== userId) throw new Error("Equipment not found.");
  if (clean.length < 3 || clean.length > 500) throw new Error("Issue details must be 3–500 characters.");
  recordEvent(id, "issue", userId, userId, clean);
  audit(actorName(userId), "reported an equipment issue", "asset", `${asset.tag}: ${clean.slice(0, 160)}`);
  return asset;
}

export function getAsset(id: number): Asset | null {
  return (getDb().prepare(
    `SELECT a.*, u.name AS assigned_name FROM assets a LEFT JOIN users u ON u.id=a.assigned_to WHERE a.id=?`,
  ).get(id) as Asset | undefined) ?? null;
}

export function listAssets(filter: { status?: string; category?: string; userId?: number; q?: string } = {}): Asset[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if ((ASSET_STATUSES as readonly string[]).includes(filter.status ?? "")) {
    clauses.push("a.status=?");
    params.push(filter.status as string);
  }
  if ((ASSET_CATEGORIES as readonly string[]).includes(filter.category ?? "")) {
    clauses.push("a.category=?");
    params.push(filter.category as string);
  }
  if (filter.userId !== undefined) {
    clauses.push("a.assigned_to=?");
    params.push(filter.userId);
  }
  const q = filter.q?.trim();
  if (q) {
    clauses.push("(a.tag LIKE ? OR a.name LIKE ? OR a.serial LIKE ? OR u.name LIKE ?)");
    params.push(...Array(4).fill(`%${q}%`));
  }
  return getDb().prepare(
    `SELECT a.*,u.name AS assigned_name FROM assets a LEFT JOIN users u ON u.id=a.assigned_to${clauses.length ? ` WHERE ${clauses.join(" AND ")}` : ""} ORDER BY a.created_at DESC,a.id DESC`,
  ).all(...params) as Asset[];
}

export function assetHistory(id: number): AssetEvent[] {
  return getDb().prepare("SELECT * FROM asset_events WHERE asset_id=? ORDER BY id DESC").all(id) as AssetEvent[];
}

export function assetsFor(userId: number): Asset[] {
  return listAssets({ userId });
}

export function canReadAsset(asset: Asset, userId: number, canViewAll: boolean): boolean {
  return canViewAll || asset.assigned_to === userId;
}

export function assetCategories(): readonly AssetCategory[] {
  return ASSET_CATEGORIES;
}
