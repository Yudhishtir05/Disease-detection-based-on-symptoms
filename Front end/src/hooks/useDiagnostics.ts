import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ApiError,
  analyzeImage,
  analyzeSymptoms,
  fetchAssessments,
  fetchSymptomsCatalog,
  fetchCoOccurringSymptoms,
  type DiagnosticResult,
  type SymptomPayload,
} from "@/lib/api";

export const assessmentsQuery = {
  queryKey: ["assessments"] as const,
  queryFn: fetchAssessments,
};

export function useAssessments() {
  return useQuery(assessmentsQuery);
}

export function useSymptomsCatalog() {
  return useQuery({
    queryKey: ["symptoms-catalog"] as const,
    queryFn: fetchSymptomsCatalog,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
}

export function useCoOccurringSymptoms(symptoms: string[]) {
  return useQuery({
    queryKey: ["co-occurring", symptoms] as const,
    queryFn: () => fetchCoOccurringSymptoms(symptoms),
    enabled: symptoms.length > 0,
    staleTime: 1000 * 60 * 5,
  });
}


export function useDiagnostics() {
  const queryClient = useQueryClient();

  const symptomMutation = useMutation({
    mutationFn: (payload: SymptomPayload) => analyzeSymptoms(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: assessmentsQuery.queryKey }),
  });

  return {
    analyzeSymptoms: symptomMutation.mutate,
    isPending: symptomMutation.isPending,
    error: symptomMutation.error as ApiError | null,
    result: symptomMutation.data as DiagnosticResult | undefined,
    reset: () => {
      symptomMutation.reset();
    },
    activeStatus: symptomMutation.status,
  };
}

const STAGES = [
  "Parsing symptoms & clinical descriptions…",
  "Expanding WordNet medical synonyms…",
  "Evaluating multi-class Logistic Regression ML model…",
  "Calibrating Bayesian differential probabilities across 261 diseases…",
  "Compiling findings, recommendations & doctor consultation links…",
];

export function useProcessingStage(active: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) {
      setIndex(0);
      return;
    }
    const t = setInterval(() => setIndex((i) => Math.min(i + 1, STAGES.length - 1)), 900);
    return () => clearInterval(t);
  }, [active]);
  return { stage: STAGES[index], stages: STAGES, index };
}

