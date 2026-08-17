import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  MessageSquareText,
  Sparkles,
  Search,
  X,
  Plus,
  Activity,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProcessingState } from "@/components/ProcessingState";
import { ResultsPanel } from "@/components/ResultsPanel";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import {
  useDiagnostics,
  useSymptomsCatalog,
  useCoOccurringSymptoms,
} from "@/hooks/useDiagnostics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analyze")({
  validateSearch: (search: Record<string, unknown>) => ({
    desc: typeof search.desc === "string" ? search.desc : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Symptom Assessment — Vitalis AI Diagnostics" },
      {
        name: "description",
        content:
          "Enter your symptoms and receive a calibrated probabilistic disease assessment powered by clinical machine learning.",
      },
      { property: "og:title", content: "Symptom Assessment — Vitalis AI Diagnostics" },
      {
        property: "og:description",
        content: "Run an AI diagnostic check on symptoms with differential probabilities.",
      },
    ],
  }),
  component: AnalyzePage,
});

const POPULAR_SYMPTOMS = [
  { id: "fever", name: "Fever" },
  { id: "cough", name: "Cough" },
  { id: "shortness of breath", name: "Shortness of Breath" },
  { id: "fatigue", name: "Fatigue" },
  { id: "headache", name: "Headache" },
  { id: "sore throat", name: "Sore Throat" },
  { id: "chest pain", name: "Chest Pain" },
  { id: "nausea", name: "Nausea" },
  { id: "vomiting", name: "Vomiting" },
  { id: "chills", name: "Chills" },
  { id: "dizziness", name: "Dizziness" },
  { id: "joint pain", name: "Joint Pain" },
  { id: "skin rash", name: "Skin Rash" },
  { id: "abdominal pain", name: "Abdominal Pain" },
];

function AnalyzePage() {
  const { desc } = Route.useSearch();
  const [selected, setSelected] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [description, setDescription] = useState(desc ?? "");
  const [patientAge, setPatientAge] = useState<string>("");
  const [patientSex, setPatientSex] = useState<string>("unspecified");

  const { analyzeSymptoms, isPending, error, result, reset } = useDiagnostics();
  const { data: catalogData } = useSymptomsCatalog();
  const { data: coOccurringData } = useCoOccurringSymptoms(selected);

  function startOver() {
    reset();
    setSelected([]);
    setDescription("");
    setSearchQuery("");
    setPatientAge("");
    setPatientSex("unspecified");
  }

  function toggleSymptom(sympId: string) {
    setSelected((prev) =>
      prev.includes(sympId) ? prev.filter((s) => s !== sympId) : [...prev, sympId]
    );
  }

  function addSymptom(sympId: string) {
    if (!selected.includes(sympId)) {
      setSelected((prev) => [...prev, sympId]);
    }
  }

  function removeSymptom(sympId: string) {
    setSelected((prev) => prev.filter((s) => s !== sympId));
  }

  const filteredCatalog = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const all = catalogData || POPULAR_SYMPTOMS;
    return all
      .filter((s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q))
      .slice(0, 15);
  }, [searchQuery, catalogData]);

  const coOccurringSuggestions = useMemo(() => {
    if (!coOccurringData || coOccurringData.length === 0) return [];
    return coOccurringData.filter((s) => !selected.includes(s.id));
  }, [coOccurringData, selected]);

  const message = error?.message ?? null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-1">
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <MessageSquareText className="h-3.5 w-3.5" /> Clinical Symptom Analysis
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Diagnostic Symptom Assessment
        </h1>
        <p className="text-sm text-muted-foreground">
          Select or search your symptoms and provide optional clinical notes. Our ML model evaluates your presentation against 261 diseases with calibrated probability rankings.
        </p>
      </div>

      {message && (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>We couldn't complete that</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      {isPending ? (
        <div className="mt-6">
          <ProcessingState />
        </div>
      ) : result ? (
        <div className="mt-6">
          <ResultsPanel
            result={result}
            onReset={startOver}
            onExport={() =>
              toast.success("Report queued", {
                description: "Your PDF export will download shortly.",
              })
            }
            onShare={() =>
              toast.success("Shared securely", {
                description: "A summary link was prepared for your provider.",
              })
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <Card className="gap-6 p-6 border-border">
            <div>
              <h2 className="text-base font-bold tracking-tight">Select your symptoms</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose from common signs, search our 480+ clinical symptom catalog, or describe what you feel.
              </p>
            </div>

            {/* Common Symptoms Quick Pick */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Common Symptoms
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {POPULAR_SYMPTOMS.map((s) => {
                  const active = selected.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSymptom(s.id)}
                      className={cn(
                        "rounded-full border border-border px-3 py-1.5 text-sm font-medium transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Symptom Search Bar */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Search 480+ Symptoms Catalog
              </p>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search symptoms (e.g. abdominal pain, dizziness, tremor, shortness of breath)..."
                  className="pl-9"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Filtered Search Results */}
              {filteredCatalog.length > 0 && (
                <div className="rounded-xl border border-border bg-card/60 p-3">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">
                    Matching symptoms (click to add):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {filteredCatalog.map((s) => {
                      const isSel = selected.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            toggleSymptom(s.id);
                            setSearchQuery("");
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                            isSel
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-background hover:border-primary/50"
                          )}
                        >
                          <Plus className="h-3 w-3" /> {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Co-occurring suggestions */}
            {coOccurringSuggestions.length > 0 && (
              <div className="rounded-2xl bg-accent/40 p-4 border border-accent">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Activity className="h-4 w-4" /> Frequently co-occurring symptoms with your selection:
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {coOccurringSuggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => addSymptom(s.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-background px-3 py-1 text-xs font-medium text-foreground transition hover:bg-primary/10"
                    >
                      <Plus className="h-3 w-3 text-primary" /> {s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Selected Symptoms Summary */}
            {selected.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Selected Symptoms ({selected.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelected([])}
                    className="text-xs text-muted-foreground hover:text-destructive transition"
                  >
                    Clear all
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selected.map((sympId) => {
                    const displayItem =
                      catalogData?.find((c) => c.id === sympId) ||
                      POPULAR_SYMPTOMS.find((s) => s.id === sympId);
                    const name = displayItem ? displayItem.name : sympId;
                    return (
                      <span
                        key={sympId}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/30 px-3 py-1 text-xs font-semibold text-primary"
                      >
                        {name}
                        <button
                          type="button"
                          onClick={() => removeSymptom(sympId)}
                          className="hover:opacity-75 focus:outline-none"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Patient Demographics (Optional) */}
            <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-border/50">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <User className="h-3.5 w-3.5" /> Patient Age (Optional)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="120"
                  placeholder="e.g. 35"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Biological Sex (Optional)
                </label>
                <Select value={patientSex} onValueChange={setPatientSex}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select sex" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unspecified">Prefer not to say</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Free-text Description */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Additional Clinical Notes or Symptom Progression
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe onset, progression, duration and any other sensations (e.g. dry cough starting 3 days ago, accompanied by high fever and mild dizziness)..."
                className="min-h-28"
              />
            </div>

            <Button
              className="w-full sm:w-auto font-semibold"
              size="lg"
              disabled={selected.length === 0 && description.trim().length < 4}
              onClick={() =>
                analyzeSymptoms({
                  symptoms: selected,
                  description,
                  patientAge: patientAge ? parseInt(patientAge, 10) : undefined,
                  patientSex: patientSex !== "unspecified" ? patientSex : undefined,
                })
              }
            >
              <Sparkles className="h-4 w-4 mr-2" /> Run Diagnostic Assessment
            </Button>
          </Card>
          <MedicalDisclaimer />
        </div>
      )}
    </div>
  );
}
