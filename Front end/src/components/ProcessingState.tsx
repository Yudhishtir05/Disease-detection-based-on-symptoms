import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useProcessingStage } from "@/hooks/useDiagnostics";

export function ProcessingState() {
  const { stage, stages, index } = useProcessingStage(true);

  return (
    <Card className="gap-5 p-6">
      <div className="flex min-w-0 items-center gap-3">
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
        <p className="min-w-0 animate-pulse truncate text-sm font-semibold">{stage}</p>
      </div>
      <Progress value={((index + 1) / stages.length) * 100} />
      <div className="space-y-3">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    </Card>
  );
}
