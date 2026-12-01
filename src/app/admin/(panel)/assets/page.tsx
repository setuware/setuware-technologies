import Link from "next/link";
import { Laptop, Plus, Search } from "lucide-react";

import { AssetForm, AssetIssueForm } from "@/components/admin/asset-tools";
import { Card, Empty, PageHeader, StatusBadge, inputClass } from "@/components/admin/ui";
import { can } from "@/lib/cms/auth";
import { assetsFor, listAssets } from "@/lib/cms/assets";
import { ASSET_CATEGORIES, ASSET_STATUSES } from "@/lib/cms/asset-types";
import { requireUser } from "@/lib/cms/session";

export const instant = false;

export default async function AssetsPage({ searchParams }: { searchParams: Promise<{ status?: string; category?: string; q?: string; user?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const manages = can(user, "assets.manage");
  const canViewAll = can(user, "assets.view") || manages;
  const mine = assetsFor(user.id);
  const selectedUser = params.user && /^\d+$/.test(params.user) ? Number(params.user) : undefined;
  const filters = { status: params.status, category: params.category, q: params.q, userId: selectedUser };
  const inventory = canViewAll ? listAssets(filters) : [];
  const all = canViewAll ? listAssets() : [];
  return <>
    <PageHeader title="Equipment" description="Company equipment assigned to you and the equipment register." actions={canViewAll ? <Link href="/admin/files/export/assets" className="text-sm font-semibold text-[#2f56d8] hover:underline dark:text-[#8fb0ff]">Export CSV</Link> : null} />
    <section className="mb-6">
      <h2 className="mb-3 text-base font-semibold">My equipment</h2>
      {mine.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{mine.map((asset) => <Card key={asset.id} className="p-4"><Link href={`/admin/assets/${asset.id}`} className="flex items-start gap-3"><Laptop className="mt-1 size-5 shrink-0 text-[#2f56d8]" aria-hidden /><span className="min-w-0"><strong className="block">{asset.tag} · {asset.name}</strong><span className="mt-1 block text-sm text-muted-foreground">{asset.category}{asset.serial ? ` · S/N ${asset.serial}` : ""}</span><span className="mt-1 block text-xs text-muted-foreground">Assigned since {asset.assigned_at?.slice(0, 10) ?? "—"}</span></span></Link><StatusBadge status={asset.status} /><details className="mt-3 border-t border-border pt-3"><summary className="cursor-pointer text-xs font-semibold">Report an issue</summary><div className="mt-3"><AssetIssueForm id={asset.id} /></div></details></Card>)}</div> : <Card className="p-5"><Empty title="No company equipment is assigned to you." /></Card>}
    </section>
    {canViewAll ? <>
      <div className="mb-4 flex flex-wrap gap-2">{ASSET_STATUSES.map((status) => <span key={status} className="rounded-xl border border-border px-3 py-2 text-xs">{status}: <strong>{all.filter((asset) => asset.status === status).length}</strong></span>)}</div>
      <Card className="mb-5 p-4"><form method="get" className="grid gap-3 sm:grid-cols-4"><label className="text-sm">Status<select name="status" defaultValue={params.status ?? ""} className={`${inputClass} mt-1`}><option value="">All</option>{ASSET_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label className="text-sm">Category<select name="category" defaultValue={params.category ?? ""} className={`${inputClass} mt-1`}><option value="">All</option>{ASSET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label className="text-sm sm:col-span-2">Search<input name="q" defaultValue={params.q} placeholder="Tag, name, serial or holder" className={`${inputClass} mt-1`} /></label><button className="rounded-xl bg-[#0b1020] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-4 sm:justify-self-start"><Search className="mr-1 inline size-4" aria-hidden /> Filter</button></form></Card>
      <Card className="mb-5 overflow-hidden"><div className="border-b border-border px-4 py-3 font-semibold">Equipment register</div>{inventory.length ? <>
        <div className="hidden overflow-x-auto sm:block"><table className="w-full text-left text-sm"><thead className="bg-foreground/[0.03] text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Tag</th><th className="px-4 py-3">Equipment</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Serial</th><th className="px-4 py-3">Holder</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-border">{inventory.map((asset) => <tr key={asset.id}><td className="px-4 py-3 font-mono text-xs">{asset.tag}</td><td className="px-4 py-3"><Link href={`/admin/assets/${asset.id}`} className="font-semibold hover:underline">{asset.name}</Link></td><td className="px-4 py-3">{asset.category}</td><td className="px-4 py-3">{asset.serial || "—"}</td><td className="px-4 py-3">{asset.assigned_name ?? "Unassigned"}</td><td className="px-4 py-3"><StatusBadge status={asset.status} /></td></tr>)}</tbody></table></div>
        <ul className="divide-y divide-border sm:hidden">{inventory.map((asset) => <li key={asset.id} className="p-4">
          <Link href={`/admin/assets/${asset.id}`} className="font-semibold text-foreground hover:underline">{asset.name}</Link>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div><dt className="text-muted-foreground">Tag</dt><dd className="mt-0.5 font-mono">{asset.tag}</dd></div>
            <div><dt className="text-muted-foreground">Category</dt><dd className="mt-0.5">{asset.category}</dd></div>
            <div><dt className="text-muted-foreground">Serial</dt><dd className="mt-0.5">{asset.serial || "—"}</dd></div>
            <div><dt className="text-muted-foreground">Holder</dt><dd className="mt-0.5">{asset.assigned_name ?? "Unassigned"}</dd></div>
            <div><dt className="text-muted-foreground">Status</dt><dd className="mt-0.5"><StatusBadge status={asset.status} /></dd></div>
          </dl>
        </li>)}</ul>
      </> : <div className="p-5"><Empty title="No equipment matches these filters." /></div>}</Card>
      {manages ? <Card className="mb-5 p-1"><details className="p-4"><summary className="cursor-pointer font-semibold"><Plus className="mr-1 inline size-4" />Add equipment</summary><div className="mt-4"><AssetForm /></div></details></Card> : null}
    </> : null}
  </>;
}
