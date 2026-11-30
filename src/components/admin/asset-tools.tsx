"use client";

import { useActionState } from "react";

import { assetStateAction, assignAssetAction, reportAssetIssueAction, returnAssetAction, saveAssetAction } from "@/app/admin/asset-actions";
import { ASSET_CATEGORIES } from "@/lib/cms/asset-types";
import type { Asset } from "@/lib/cms/assets";
import { FormMessage, Label, SubmitButton } from "./form-bits";
import { buttonClass, Card, inputClass } from "./ui";
import type { FormState } from "@/app/admin/actions";

export function AssetForm({ asset }: { asset?: Asset }) {
  const [state, action] = useActionState<FormState, FormData>(saveAssetAction, {});
  return <form action={action}><Card className="grid gap-3 p-5 sm:grid-cols-2">
    <h2 className="font-semibold sm:col-span-2">{asset ? "Edit equipment details" : "Add equipment"}</h2>
    {asset ? <input type="hidden" name="id" value={asset.id} /> : null}
    <Label htmlFor="asset-tag">Asset tag<input id="asset-tag" name="tag" required minLength={2} maxLength={40} defaultValue={asset?.tag} className={inputClass} /></Label>
    <Label htmlFor="asset-name">Name<input id="asset-name" name="name" required minLength={2} maxLength={120} defaultValue={asset?.name} className={inputClass} /></Label>
    <Label htmlFor="asset-category">Category<select id="asset-category" name="category" defaultValue={asset?.category ?? "Laptop"} className={inputClass}>{ASSET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></Label>
    <Label htmlFor="asset-serial">Serial number<input id="asset-serial" name="serial" maxLength={100} defaultValue={asset?.serial} className={inputClass} /></Label>
    <Label htmlFor="asset-purchased">Purchased on<input id="asset-purchased" name="purchased_on" type="date" defaultValue={asset?.purchased_on ?? ""} className={inputClass} /></Label>
    <Label htmlFor="asset-cost">Cost (₹)<input id="asset-cost" name="cost" type="number" min="0" max="10000000" step="0.01" inputMode="decimal" defaultValue={asset?.cost_paise == null ? "" : (asset.cost_paise / 100).toFixed(2)} className={inputClass} /></Label>
    <div className="sm:col-span-2"><Label htmlFor="asset-notes">Notes<textarea id="asset-notes" name="notes" rows={2} maxLength={2000} defaultValue={asset?.notes} className={inputClass} /></Label></div>
    <div className="sm:col-span-2"><FormMessage state={state} /><SubmitButton>{asset ? "Save details" : "Add equipment"}</SubmitButton></div>
  </Card></form>;
}

export function AssetIssueForm({ id }: { id: number }) {
  const [state, action] = useActionState<FormState, FormData>(reportAssetIssueAction, {});
  return <form action={action} className="flex flex-col gap-3"><input type="hidden" name="id" value={id} /><Label htmlFor="issue-note">What needs attention?<textarea id="issue-note" name="note" minLength={3} maxLength={500} required rows={3} className={inputClass} /></Label><FormMessage state={state} /><SubmitButton>Report an issue</SubmitButton></form>;
}

export function AssetAssignForm({ id, people }: { id: number; people: { id: number; name: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(assignAssetAction, {});
  return <form action={action} className="flex flex-col gap-3"><input type="hidden" name="id" value={id} /><Label htmlFor="asset-user">Assign to<select id="asset-user" name="user_id" required className={inputClass}>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></Label><Label htmlFor="assign-note">Note (optional)<input id="assign-note" name="note" maxLength={500} className={inputClass} /></Label><FormMessage state={state} /><SubmitButton>Assign equipment</SubmitButton></form>;
}

export function AssetActionForm({ id, operation, label }: { id: number; operation: "return" | "repair" | "repaired" | "retire"; label: string }) {
  const actionFunction = operation === "return" ? returnAssetAction : assetStateAction;
  const [state, action] = useActionState<FormState, FormData>(actionFunction, {});
  return <form action={action} onSubmit={(event) => { if (operation === "retire" && !window.confirm("Retire this equipment?")) event.preventDefault(); }} className="flex flex-col gap-2"><input type="hidden" name="id" value={id} />{operation !== "return" ? <input type="hidden" name="operation" value={operation} /> : null}<Label htmlFor={`asset-note-${operation}`}>Condition / note<input id={`asset-note-${operation}`} name="note" maxLength={500} className={inputClass} /></Label><FormMessage state={state} /><SubmitButton variant={operation === "retire" ? "danger" : "secondary"}>{label}</SubmitButton></form>;
}

export const assetLinkClass = buttonClass.secondary;
