import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  MessageSquareText,
  Stethoscope,
  Sparkles,
  Search,
  ExternalLink,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { SeverityBadge } from "@/components/SeverityBadge";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { useAssessments } from "@/hooks/useDiagnostics";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Vitalis AI Disease Detection" },
      {
        name: "description",
        content:
          "Start an AI-assisted diagnostic check from symptom descriptions and find certified doctors nearby.",
      },
      { property: "og:title", content: "Dashboard — Vitalis AI Disease Detection" },
      {
        property: "og:description",
        content: "AI-assisted disease detection from symptom inputs with instant doctor consultation links.",
      },
    ],
  }),
  component: Dashboard,
});

const quickActions = [
  {
    title: "Symptom Assessment",
    description: "Describe what you feel and get calibrated multi-disease probability rankings.",
    icon: MessageSquareText,
    to: "/analyze",
    external: false,
  },
  {
    title: "480+ Symptoms Catalog",
    description: "Browse comprehensive clinical symptom markers and co-occurrence patterns.",
    icon: Search,
    to: "/analyze",
    external: false,
  },
  {
    title: "Consult Doctors Nearby",
    description: "Directly find and connect with certified medical specialists in your area.",
    icon: MapPin,
    href: "https://www.google.com/maps/search/doctors+near+me",
    external: true,
  },
];

function Dashboard() {
  const { data, isLoading } = useAssessments();
  const [quickDesc, setQuickDesc] = useState("");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <section className="surface-clinical shadow-soft overflow-hidden rounded-3xl border border-border p-6 sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold text-teal ring-1 ring-teal/20">
          <Sparkles className="h-3.5 w-3.5" /> Clinical ML Model v4.2 · 261 Diseases
        </span>
        <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          Understand what your symptoms are telling you.
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
          Describe how you feel or pick your symptoms. Vitalis returns calibrated probability distributions across 261 conditions, key findings, and direct links to doctors nearby.
        </p>

        <Card className="mt-6 max-w-2xl gap-3 p-4">
          <Textarea
            value={quickDesc}
            onChange={(e) => setQuickDesc(e.target.value)}
            placeholder="Describe your symptoms — e.g. persistent dry cough and mild fever for three days…"
            className="min-h-24 resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
          />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="min-w-0 truncate text-xs text-muted-foreground">
              Search 480+ symptoms catalog or type clinical notes.
            </p>
            <Button asChild className="shrink-0 font-semibold">
              <Link
                to="/analyze"
                search={quickDesc.trim() ? { desc: quickDesc.trim() } : undefined}
              >
                Start assessment <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </Card>
      </section>

      {/* Quick Action Cards */}
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {quickActions.map((a) =>
          a.external ? (
            <a
              key={a.title}
              href={a.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group"
            >
              <Card className="h-full gap-3 p-5 transition-all hover:border-emerald-500/50 hover:bg-emerald-500/5 hover:shadow-sm">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <a.icon className="h-5 w-5" />
                </span>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-bold tracking-tight text-foreground">{a.title}</h2>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-70 group-hover:opacity-100" />
                </div>
                <p className="text-sm text-muted-foreground">{a.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-emerald-600">
                  Open Google Maps <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Card>
            </a>
          ) : (
            <Link key={a.title} to={a.to} className="group">
              <Card className="h-full gap-3 p-5 transition-all hover:border-primary/40 hover:shadow-sm">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <a.icon className="h-5 w-5" />
                </span>
                <h2 className="text-base font-bold tracking-tight text-foreground">{a.title}</h2>
                <p className="text-sm text-muted-foreground">{a.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Card>
            </Link>
          )
        )}
      </section>

      {/* Recent Assessments */}
      <section className="mt-10">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <h2 className="min-w-0 truncate text-lg font-bold tracking-tight">Recent assessments</h2>
          <Button asChild variant="ghost" size="sm" className="shrink-0">
            <Link to="/history">View all</Link>
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {isLoading &&
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
          {data?.slice(0, 4).map((item) => (
            <Card key={item.id} className="gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.condition}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.createdAt).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {item.category} · {item.confidence}% confidence
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <SeverityBadge severity={item.severity} />
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">
                  {item.status}
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <div className="mt-8">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
