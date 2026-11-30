import { notFound } from "next/navigation";

import { AssetActionForm, AssetAssignForm, AssetForm, AssetIssueForm } from "@/components/admin/asset-tools";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { can, getUser, listUsers } from "@/lib/cms/auth";
import { assetHistory, canReadAsset, getAsset } from "@/lib/cms/assets";
import { requireUser } from "@/lib/cms/session";

export const instant = false;

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const asset = Number.isInteger(id) ? getAsset(id) : null;
  const canViewAll = can(user, "assets.view") || can(user, "assets.manage");
  if (!asset || !canReadAsset(asset, user.id, canViewAll)) notFound();
  const manages = can(user, "assets.manage");
  const people = listUsers().filter((member) => member.active).map(({ id: personId, name }) => ({ id: personId, name }));
  const events = assetHistory(id);
  const inr = (paise: number | null) => paise == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
  return <>
    <PageHeader title={`${asset.tag} · ${asset.name}`} description={asset.category} back={{ href: "/admin/assets", label: "Equipment" }} />
    <Card className="mb-5 p-5">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div><dt className="text-xs text-muted-foreground">Status</dt><dd className="mt-1"><StatusBadge status={asset.status} /></dd></div>
        <div><dt className="text-xs text-muted-foreground">Serial number</dt><dd>{asset.serial || "—"}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Holder</dt><dd>{asset.assigned_name ?? "Unassigned"}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Assigned since</dt><dd>{asset.assigned_at?.slice(0, 10) ?? "—"}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Purchased</dt><dd>{asset.purchased_on ?? "—"}</dd></div>
        {manages ? <div><dt className="text-xs text-muted-foreground">Cost</dt><dd>{inr(asset.cost_paise)}</dd></div> : null}
        <div className="sm:col-span-2 lg:col-span-3"><dt className="text-xs text-muted-foreground">Notes</dt><dd className="whitespace-pre-wrap">{asset.notes || "—"}</dd></div>
      </dl>
    </Card>
    {asset.assigned_to === user.id ? <Card className="mb-5 p-5"><h2 className="mb-3 font-semibold">Report an issue</h2><AssetIssueForm id={id} /></Card> : null}
    {manages ? <div className="mb-5 grid gap-4 xl:grid-cols-2">
      <AssetForm asset={asset} />
      {asset.status === "available" ? <Card className="p-5"><h2 className="mb-3 font-semibold">Assign equipment</h2><AssetAssignForm id={id} people={people} /></Card> : null}
      {asset.status === "assigned" ? <Card className="p-5"><h2 className="mb-3 font-semibold">Return equipment</h2><AssetActionForm id={id} operation="return" label="Record return" /></Card> : null}
      {asset.status === "available" || asset.status === "assigned" ? <Card className="p-5"><h2 className="mb-3 font-semibold">Repair</h2><AssetActionForm id={id} operation="repair" label="Send to repair" /></Card> : null}
      {asset.status === "repair" ? <Card className="p-5"><h2 className="mb-3 font-semibold">Complete repair</h2><AssetActionForm id={id} operation="repaired" label="Mark repaired" /></Card> : null}
      {asset.status !== "assigned" ? <Card className="p-5"><h2 className="mb-3 font-semibold">Retire equipment</h2><AssetActionForm id={id} operation="retire" label="Retire" /></Card> : null}
    </div> : null}
    <section><h2 className="mb-3 font-semibold">History</h2><Card className="divide-y divide-border">{events.length ? events.map((event) => <div key={event.id} className="p-4"><p className="font-medium">{event.kind[0].toUpperCase() + event.kind.slice(1)} · {event.note}</p><p className="text-xs text-muted-foreground">{event.created_at.slice(0, 16).replace("T", " ")} · {getUser(event.actor_id ?? 0)?.name ?? "System"}{event.user_id ? ` · ${getUser(event.user_id)?.name ?? "Former member"}` : ""}</p></div>) : <p className="p-4 text-sm text-muted-foreground">No equipment history yet.</p>}</Card></section>
  </>;
}
