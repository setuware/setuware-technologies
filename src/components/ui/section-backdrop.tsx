import { cn } from "@/lib/utils";

export type BackdropPattern = "grid" | "dots" | "circuit" | "none";

/** Circuit traces as [path, travel time, delay]; a light runs along each one. */
const TRACES = [
  ["M0 90h260l60 60h220l50-50h210", 9, 0],
  ["M0 210h150l55 55h270l80 80h245", 11, -3],
  ["M800 30H610l-60 60H380l-50-50H140", 10, -6],
  ["M800 300H640l-45 45H350l-60 60H0", 12, -2],
] as const;

/**
 * Animated background shared by every section, so the site moves as one:
 * two brand-blue glows drift slowly behind a faint pattern, and the pattern
 * either pans (grid), twinkles (dots) or carries light along traces (circuit).
 *
 * CSS only and compositor-friendly, with no blur filters. Motion stops for
 * visitors who prefer reduced motion. The parent section needs
 * `relative isolate overflow-hidden`.
 */
export function SectionBackdrop({
  pattern = "grid",
  tone = "light",
  flip = false,
  className,
}: {
  pattern?: BackdropPattern;
  /** `ink` is for navy bands: brighter glows and white pattern lines. */
  tone?: "light" | "ink";
  /** Mirror the layout, so neighbouring sections do not repeat. */
  flip?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      data-tone={tone}
      className={cn("section-backdrop", flip && "-scale-x-100", className)}
    >
      <span className="section-glow section-glow-a" />
      <span className="section-glow section-glow-b" />
      {pattern === "grid" ? <span className="section-grid" /> : null}
      {pattern === "dots" ? <span className="section-dots" /> : null}
      {pattern === "circuit" ? (
        <svg viewBox="0 0 800 420" fill="none" preserveAspectRatio="xMidYMin slice" className="section-circuit">
          {TRACES.map(([d, duration, delay]) => (
            <g key={d}>
              <path d={d} stroke="currentColor" strokeOpacity="0.16" />
              <path
                d={d}
                pathLength={100}
                stroke="currentColor"
                strokeOpacity="0.75"
                strokeWidth="1.6"
                strokeLinecap="round"
                className="section-trace"
                style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
              />
            </g>
          ))}
        </svg>
      ) : null}
    </div>
  );
}
