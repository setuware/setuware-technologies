import { MARK_PATHS } from "@/lib/brand-mark";
import { cn } from "@/lib/utils";
import { BrandTile } from "@/components/ui/brand-icon";

/** The SW mark in a single colour, drawn on the brand-mark grid. */
export function AssistantMark({ className }: { className?: string }) {
  return (
    <svg viewBox="8 22 92 54" className={cn("h-auto w-full", className)} aria-hidden focusable="false">
      <path d={MARK_PATHS.s} fill="none" stroke="currentColor" strokeWidth={10} strokeLinecap="round" />
      <path d={MARK_PATHS.w} fill="currentColor" />
    </svg>
  );
}

/**
 * Assistant avatar: the app icon (white SW on the brand-blue tile, the same
 * art as the favicon) drawn inline, with an optional online/away dot.
 */
export function AssistantAvatar({ className, online }: { className?: string; online?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex size-8 shrink-0 rounded-[30%] shadow-[0_6px_16px_-8px_rgba(47,86,216,0.7)]",
        className,
      )}
    >
      <BrandTile className="size-full overflow-hidden rounded-[inherit]" />
      {online !== undefined ? (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 size-[28%] min-h-2 min-w-2 rounded-full ring-2 ring-[#0b1020]",
            online ? "bg-emerald-400" : "bg-amber-400",
          )}
        />
      ) : null}
    </span>
  );
}
