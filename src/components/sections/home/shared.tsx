import { MaskRise } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

/** Brand blue used across the corporate homepage. */
export const BLUE_GRADIENT = "gradient-pan bg-[linear-gradient(110deg,#2f56d8,#1d4ed8_35%,#1e3a8a_65%,#2f56d8)]";

/** Short rule + label above section headings. */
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
        "eyebrow",
        light && "text-white",
        className,
      )}
    >
      {children}
    </p>
  );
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
        "mt-3 heading-section",
        light && "text-white",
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
