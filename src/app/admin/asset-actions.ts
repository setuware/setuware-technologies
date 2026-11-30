"use server";

import { refresh } from "next/cache";

import { can, listUsers } from "@/lib/cms/auth";
import { assignAsset, createAsset, markRepaired, reportIssue, returnAsset, retireAsset, sendToRepair, updateAsset } from "@/lib/cms/assets";
import { notify } from "@/lib/cms/notify";
import { requireUser } from "@/lib/cms/session";

import type { FormState } from "./actions";

const text = (form: FormData, key: string, max = 2000) => String(form.get(key) ?? "").trim().slice(0, max);
function assetCost(value: string): number | null {
  if (!value) return null;
  if (!/^(?:\d{1,8}(?:\.\d{1,2})?|\.\d{1,2})$/.test(value)) return Number.NaN;
  return Math.round(Number(value) * 100);
}
const input = (form: FormData) => ({
  tag: text(form, "tag", 40),
  name: text(form, "name", 120),
  category: text(form, "category", 40),
  serial: text(form, "serial", 100),
  purchasedOn: text(form, "purchased_on", 10) || null,
  costPaise: assetCost(text(form, "cost", 24)),
  notes: text(form, "notes", 2000),
});

export async function saveAssetAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("assets.manage");
  try {
    const id = Number(form.get("id"));
    if (id) updateAsset(id, input(form), user.id);
    else createAsset(input(form), user.id);
    refresh();
    return { ok: id ? "Equipment details saved." : "Equipment added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Equipment could not be saved." };
  }
}

export async function assignAssetAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("assets.manage");
  try {
    assignAsset(Number(form.get("id")), Number(form.get("user_id")), user.id, text(form, "note", 500));
    refresh();
    return { ok: "Equipment assigned." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Equipment could not be assigned." };
  }
}

export async function returnAssetAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("assets.manage");
  try {
    returnAsset(Number(form.get("id")), user.id, text(form, "note", 500));
    refresh();
    return { ok: "Equipment returned." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Equipment could not be returned." };
  }
}

export async function assetStateAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("assets.manage");
  const id = Number(form.get("id"));
  const operation = text(form, "operation", 20);
  try {
    if (operation === "repair") sendToRepair(id, user.id, text(form, "note", 500));
    else if (operation === "repaired") markRepaired(id, user.id, text(form, "note", 500));
    else if (operation === "retire") retireAsset(id, user.id, text(form, "note", 500));
    else return { error: "Choose a valid equipment action." };
    refresh();
    return { ok: operation === "repair" ? "Sent for repair." : operation === "repaired" ? "Marked repaired." : "Equipment retired." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Equipment could not be updated." };
  }
}

export async function reportAssetIssueAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = Number(form.get("id"));
  try {
    const asset = reportIssue(id, user.id, text(form, "note", 500));
    for (const manager of listUsers().filter((member) => member.active && can(member, "assets.manage"))) {
      notify(manager.id, `Equipment issue: ${asset.tag}`, [`${user.name} reported an issue with ${asset.name}.`], `/admin/assets/${asset.id}`, "Review issue", "warning");
    }
    refresh();
    return { ok: "Issue reported to the equipment team." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The issue could not be reported." };
  }
}
