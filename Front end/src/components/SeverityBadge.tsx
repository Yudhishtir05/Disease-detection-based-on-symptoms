import { cn } from "@/lib/utils";
import type { Severity } from "@/lib/api";

const styles: Record<Severity, string> = {
  low: "bg-severity-low/12 text-severity-low ring-severity-low/25",
  moderate: "bg-severity-moderate/15 text-severity-moderate ring-severity-moderate/30",
  high: "bg-severity-high/12 text-severity-high ring-severity-high/25",
  critical: "bg-severity-critical/12 text-severity-critical ring-severity-critical/30",
};

const labels: Record<Severity, string> = {
  low: "Low",
  moderate: "Moderate",
  high: "High",
  critical: "Critical",
};

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        styles[severity],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[severity]}
    </span>
  );
}
