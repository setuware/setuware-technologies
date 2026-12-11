import { MaskRise } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

/** Brand gradient used across the corporate homepage (defined in globals.css). */
export const BLUE_GRADIENT = "bg-brand";

/** Small pill label above section headings. */
export function Eyebrow({
  children,
  light = false,
  className,
}: {
  children: React.ReactNode;
  light?: boolean;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[0.75rem] font-semibold tracking-[0.02em]",
        light
          ? "border-white/15 bg-white/[0.06] text-white/90 backdrop-blur-sm"
          : "border-border bg-surface text-foreground/80 shadow-[0_1px_2px_rgb(15_23_42/0.04)] dark:bg-white/[0.04]",
        className,
      )}
    >
      <span aria-hidden className="relative inline-flex size-1.5">
        <span className="absolute inset-0 rounded-full bg-[#4f6bff] opacity-60 motion-safe:animate-ping" />
        <span className="relative inline-flex size-1.5 rounded-full bg-[linear-gradient(135deg,#5b78ff,#0ea5c6)]" />
      </span>
      {children}
    </p>
  );
}

/** Highlighted words inside a heading: the brand blue-to-cyan gradient. */
export function Accent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("text-accent", className)}>{children}</span>;
}

export function SectionTitle({
  children,
  className,
  light = false,
}: {
  children: React.ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <h2
      className={cn(
        "mt-4 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[2.6rem] lg:text-[3.1rem]",
        light ? "text-white" : "text-foreground",
        className,
      )}
    >
      <MaskRise>{children}</MaskRise>
    </h2>
  );
}

/** Faint circuit-board lines, used as card and band decoration. */
export function CircuitLines({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 220 120"
      fill="none"
      className={cn("pointer-events-none", className)}
    >
      <g stroke="currentColor" strokeWidth="1">
        <path d="M0 20h70l20 20h60l20-20h50" />
        <path d="M0 45h40l15 15h75l25 25h65" />
        <path d="M30 70h50l20 20h120" />
        <path d="M60 100h40l10-10h110" />
        <path d="M110 0v25l15 15" />
        <path d="M160 0v15l-10 10" />
      </g>
      <g fill="currentColor">
        <circle cx="70" cy="20" r="2.5" />
        <circle cx="150" cy="40" r="2.5" />
        <circle cx="55" cy="60" r="2.5" />
        <circle cx="155" cy="85" r="2.5" />
        <circle cx="100" cy="90" r="2.5" />
        <circle cx="110" cy="100" r="2.5" />
        <circle cx="125" cy="40" r="2.5" />
      </g>
    </svg>
  );
}
