import { useState } from "react";
import {
  CheckCircle2,
  FileDown,
  RotateCcw,
  ListChecks,
  BarChart3,
  Stethoscope,
  Info,
  ChevronDown,
  ChevronUp,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SeverityBadge } from "@/components/SeverityBadge";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import type { DiagnosticResult, DiseaseProbability } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ResultsPanel({
  result,
  onReset,
  onExport,
  onShare,
}: {
  result: DiagnosticResult;
  onReset: () => void;
  onExport: () => void;
  onShare?: () => void;
}) {
  const [selectedDisease, setSelectedDisease] = useState<DiseaseProbability | null>(
    result.probabilities && result.probabilities.length > 0
      ? result.probabilities[0]
      : null
  );
  const [showAllProbabilities, setShowAllProbabilities] = useState(false);

  const probabilities = result.probabilities || [];
  const displayedProbabilities = showAllProbabilities
    ? probabilities
    : probabilities.slice(0, 5);

  // Dynamic doctor search query based on category/condition
  const specialtyQuery =
    result.category &&
    !result.category.toLowerCase().includes("general") &&
    !result.category.toLowerCase().includes("internal")
      ? `${result.category.split("/")[0].trim()} doctors near me`
      : "doctors near me";

  const doctorsNearbyUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    specialtyQuery
  )}`;

  return (
    <div className="space-y-6">
      {/* Primary Diagnosis Card */}
      <Card className="surface-clinical gap-5 p-6 border-primary/20">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-primary">
              <Stethoscope className="h-3.5 w-3.5" /> Top Clinical Match · {result.category}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground">
              {result.condition}
            </h2>
          </div>
          <SeverityBadge severity={result.severity} className="mt-1" />
        </div>

        {/* Confidence Meter */}
        <div className="rounded-2xl bg-card/80 backdrop-blur-sm p-4 border border-border/50">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1.5 cursor-help">
                  <p className="min-w-0 text-sm font-semibold">Primary Model Confidence</p>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                Normalized probability assigned to the highest ranking condition among all evaluated candidates.
              </TooltipContent>
            </Tooltip>
            <span className="shrink-0 text-2xl font-extrabold tabular-nums text-primary">
              {result.confidence}%
            </span>
          </div>
          <Progress value={result.confidence} className="mt-3 h-2.5" />
        </div>
      </Card>

      {/* Consult Doctors Nearby Callout Card */}
      <Card className="p-5 border-emerald-500/30 bg-emerald-500/5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-600 shrink-0">
              <MapPin className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h4 className="text-base font-bold text-foreground flex items-center gap-1.5">
                Consult a Doctor Nearby
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Recommended
                </span>
              </h4>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Connect with licensed {result.category?.split("/")[0]?.trim() || "general"} physicians, clinics, and hospitals in your area for in-person evaluation.
              </p>
            </div>
          </div>
          <Button
            asChild
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shrink-0 shadow-sm"
          >
            <a href={doctorsNearbyUrl} target="_blank" rel="noopener noreferrer">
              <MapPin className="h-4 w-4 mr-2" /> Find Doctors Nearby
              <ExternalLink className="h-3.5 w-3.5 ml-1.5 opacity-80" />
            </a>
          </Button>
        </div>
      </Card>

      {/* Probabilistic Differential Breakdown */}
      {probabilities.length > 0 && (
        <Card className="gap-5 p-6 border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground">
                <BarChart3 className="h-5 w-5 text-primary" /> Probabilistic Differential Breakdown
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Calibrated probability distribution across top candidate conditions evaluated by the ML model.
              </p>
            </div>
            <span className="inline-flex self-start sm:self-auto rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              {probabilities.length} candidates evaluated
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {displayedProbabilities.map((item, index) => {
              const isTop = index === 0;
              const isSelected = selectedDisease?.disease === item.disease;

              return (
                <div
                  key={item.disease}
                  onClick={() => setSelectedDisease(item)}
                  className={cn(
                    "cursor-pointer rounded-2xl border p-4 transition-all hover:border-primary/50 hover:shadow-sm",
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                      : "border-border/70 bg-card/60"
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                          isTop
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        #{index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {item.disease}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
                      <SeverityBadge severity={item.severity} />
                      <span
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-sm font-extrabold tabular-nums",
                          isTop
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-foreground"
                        )}
                      >
                        {item.probability}%
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          isTop
                            ? "bg-primary"
                            : index === 1
                            ? "bg-teal-500"
                            : index === 2
                            ? "bg-amber-500"
                            : "bg-muted-foreground/40"
                        )}
                        style={{ width: `${Math.min(100, Math.max(4, item.probability))}%` }}
                      />
                    </div>
                  </div>

                  {/* Matched symptoms indicators */}
                  {item.matchedSymptoms && item.matchedSymptoms.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="font-semibold text-xs text-foreground/80">Matched signs:</span>
                      {item.matchedSymptoms.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-background px-2 py-0.5 text-[11px] font-medium border border-border/60"
                        >
                          {s}
                        </span>
                      ))}
                      {item.matchedSymptoms.length > 4 && (
                        <span className="text-[11px] text-muted-foreground">
                          +{item.matchedSymptoms.length - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {probabilities.length > 5 && (
            <div className="pt-2 text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllProbabilities(!showAllProbabilities)}
                className="text-xs font-semibold"
              >
                {showAllProbabilities ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-1" /> Show fewer candidates
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-1" /> Show all {probabilities.length} candidate conditions
                  </>
                )}
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Clinical Findings & Recommendations Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="gap-4 p-6 border-border">
          <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
            <ListChecks className="h-4 w-4 text-primary" /> Key findings &amp; markers
          </h3>
          <ul className="space-y-3">
            {result.findings.map((f) => (
              <li key={f.label} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{f.label}</span>
                  <span className="block text-sm text-muted-foreground">{f.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="gap-4 p-6 border-border">
          <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Recommended next steps
          </h3>
          <ol className="space-y-3">
            {result.recommendations.map((r, i) => (
              <li key={r} className="flex gap-3 text-sm">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                  {i + 1}
                </span>
                <span className="min-w-0 text-muted-foreground">{r}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <MedicalDisclaimer />

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 pt-2">
        <Button
          asChild
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
        >
          <a href={doctorsNearbyUrl} target="_blank" rel="noopener noreferrer">
            <MapPin className="h-4 w-4 mr-2" /> Consult Doctors Nearby
            <ExternalLink className="h-3.5 w-3.5 ml-1.5 opacity-80" />
          </a>
        </Button>
        <Button onClick={onExport} variant="outline" className="font-semibold">
          <FileDown className="h-4 w-4 mr-2" /> Export PDF report
        </Button>
        <Button variant="ghost" onClick={onReset} className="font-semibold">
          <RotateCcw className="h-4 w-4 mr-2" /> Start new assessment
        </Button>
      </div>
    </div>
  );
}
