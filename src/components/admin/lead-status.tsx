/** Zoho Lead Status as a coloured pill. */
const STATUS_TONE: Record<string, string> = {
  "Not Contacted": "bg-[#2f56d8]/12 text-[#2448c0] dark:text-[#8fb0ff]",
  "Attempted to Contact": "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  Contacted: "bg-cyan-500/12 text-cyan-800 dark:text-cyan-300",
  "Contact in Future": "bg-[#1b2a6b]/10 text-[#1b2a6b] dark:bg-white/10 dark:text-[#c5d3ff]",
  "Pre-Qualified": "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  "Not Qualified": "bg-slate-500/12 text-slate-600 dark:text-slate-300",
  "Junk Lead": "bg-red-500/10 text-red-700 dark:text-red-400",
  "Lost Lead": "bg-red-500/10 text-red-700 dark:text-red-400",
};

export function LeadStatus({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_TONE[status] ?? "bg-slate-500/12 text-slate-600 dark:text-slate-300"}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {status || "No status"}
    </span>
  );
}
