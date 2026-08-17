import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, FileImage, MessageSquareText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SeverityBadge } from "@/components/SeverityBadge";
import { useAssessments } from "@/hooks/useDiagnostics";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Assessment History — Vitalis AI" },
      {
        name: "description",
        content: "Filter and review previous AI diagnostic assessments by date, category and severity.",
      },
      { property: "og:title", content: "Assessment History — Vitalis AI" },
      {
        property: "og:description",
        content: "A filterable record of every diagnostic assessment run in Vitalis AI.",
      },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { data, isLoading } = useAssessments();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [severity, setSeverity] = useState("all");

  const categories = useMemo(
    () => Array.from(new Set((data ?? []).map((d) => d.category))),
    [data],
  );

  const rows = (data ?? []).filter(
    (d) =>
      (category === "all" || d.category === category) &&
      (severity === "all" || d.severity === severity) &&
      d.condition.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Assessment history</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Every analysis run on this account, with its severity and clinical status.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="relative min-w-0">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conditions…"
            className="pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={severity} onValueChange={setSeverity}>
          <SelectTrigger className="sm:w-40">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="moderate">Moderate</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-6 space-y-3">
        {isLoading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}

        {!isLoading && rows.length === 0 && (
          <Card className="p-10 text-center">
            <p className="text-sm font-semibold">No assessments match these filters</p>
            <p className="mt-1 text-sm text-muted-foreground">Try widening the category or severity filter.</p>
          </Card>
        )}

        {rows.map((row) => (
          <Card key={row.id} className="gap-4 p-4 sm:flex-row sm:items-center">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
              {row.inputType === "image" ? (
                <FileImage className="h-5 w-5" />
              ) : (
                <MessageSquareText className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{row.condition}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {row.id} ·{" "}
                {new Date(row.createdAt).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                · {row.category}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {row.confidence}%
              </span>
              <SeverityBadge severity={row.severity} />
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">
                {row.status}
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
