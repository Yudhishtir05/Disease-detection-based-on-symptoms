/**
 * REST client for the Disease Detection backend.
 * Point VITE_API_BASE_URL at your server; when unset, mock data is used.
 */

export const API_BASE_URL = import.meta.env["VITE_API_BASE_URL"] ?? "";
export const USE_MOCK = !API_BASE_URL;

export type Severity = "low" | "moderate" | "high" | "critical";

export interface SymptomPayload {
  symptoms: string[];
  description: string;
  patientAge?: number;
  patientSex?: string;
}

export interface Finding {
  label: string;
  detail: string;
}

export interface DiseaseProbability {
  disease: string;
  probability: number;
  category: string;
  severity: Severity;
  matchedSymptoms?: string[];
  totalSymptomsCount?: number;
}

export interface DiagnosticResult {
  id: string;
  createdAt: string;
  inputType: "image" | "symptoms";
  category: string;
  condition: string;
  confidence: number; // 0..100
  severity: Severity;
  findings: Finding[];
  recommendations: string[];
  status: "completed" | "review" | "pending";
  probabilities?: DiseaseProbability[];
}


export class ApiError extends Error {
  code: "network" | "format" | "timeout" | "server";
  constructor(code: ApiError["code"], message: string) {
    super(message);
    this.code = code;
    this.name = "ApiError";
  }
}

const TIMEOUT_MS = 45_000;

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new ApiError(
        res.status === 415 ? "format" : "server",
        `Server responded with ${res.status}. ${res.statusText || "Please try again."}`,
      );
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("timeout", "The analysis timed out. The server took too long to respond.");
    }
    throw new ApiError("network", "Could not reach the diagnostic service. Check your connection.");
  } finally {
    clearTimeout(timer);
  }
}

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/dicom"];
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export function validateImage(file: File) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type) && !file.name.toLowerCase().endsWith(".dcm")) {
    throw new ApiError("format", `Unsupported file type "${file.type || file.name}". Use PNG, JPG, WEBP or DICOM.`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ApiError("format", "File is larger than 15 MB. Please upload a smaller scan.");
  }
}

/** POST /diagnostics/image — multipart/form-data */
export async function analyzeImage(file: File, modality: string): Promise<DiagnosticResult> {
  validateImage(file);
  if (USE_MOCK) return mockAnalyze("image", modality);
  const form = new FormData();
  form.append("file", file);
  form.append("modality", modality);
  return request<DiagnosticResult>("/diagnostics/image", { method: "POST", body: form });
}

/** POST /diagnostics/symptoms — application/json */
export async function analyzeSymptoms(payload: SymptomPayload): Promise<DiagnosticResult> {
  if (USE_MOCK) return mockAnalyze("symptoms", "Symptom triage");
  return request<DiagnosticResult>("/diagnostics/symptoms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/** GET /diagnostics */
export async function fetchAssessments(): Promise<DiagnosticResult[]> {
  if (USE_MOCK) return MOCK_HISTORY;
  return request<DiagnosticResult[]>("/diagnostics", { method: "GET" });
}

export interface SymptomItem {
  id: string;
  name: string;
}

export const FALLBACK_SYMPTOMS: SymptomItem[] = [
  { id: "fever", name: "Fever" },
  { id: "cough", name: "Cough" },
  { id: "shortness of breath", name: "Shortness of breath" },
  { id: "fatigue", name: "Fatigue" },
  { id: "headache", name: "Headache" },
  { id: "sore throat", name: "Sore throat" },
  { id: "chest pain", name: "Chest pain" },
  { id: "nausea", name: "Nausea" },
  { id: "skin rash", name: "Skin rash" },
  { id: "joint pain", name: "Joint pain" },
  { id: "dizziness", name: "Dizziness" },
  { id: "loss of appetite", name: "Loss of appetite" },
  { id: "vomiting", name: "Vomiting" },
  { id: "abdominal pain", name: "Abdominal pain" },
  { id: "chills", name: "Chills" },
  { id: "muscle ache", name: "Muscle ache" },
];

/** GET /api/symptoms */
export async function fetchSymptomsCatalog(): Promise<SymptomItem[]> {
  if (USE_MOCK) return FALLBACK_SYMPTOMS;
  try {
    const data = await request<{ total: number; symptoms: SymptomItem[] }>("/api/symptoms", { method: "GET" });
    return data.symptoms;
  } catch {
    return FALLBACK_SYMPTOMS;
  }
}

/** GET /api/co-occurring?symptoms=... */
export async function fetchCoOccurringSymptoms(symptoms: string[]): Promise<SymptomItem[]> {
  if (USE_MOCK || symptoms.length === 0) return [];
  try {
    const query = encodeURIComponent(symptoms.join(","));
    const data = await request<{ co_occurring: SymptomItem[] }>(`/api/co-occurring?symptoms=${query}`, { method: "GET" });
    return data.co_occurring;
  } catch {
    return [];
  }
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function mockAnalyze(inputType: "image" | "symptoms", category: string): Promise<DiagnosticResult> {
  await delay(3200);
  return inputType === "image"
    ? {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        inputType,
        category,
        condition: "Community-acquired pneumonia (right lower lobe)",
        confidence: 87,
        severity: "high",
        status: "completed",
        findings: [
          { label: "Consolidation", detail: "Dense opacity in the right lower lobe consistent with alveolar consolidation." },
          { label: "Air bronchograms", detail: "Visible branching lucencies within the opacified region." },
          { label: "Costophrenic angle", detail: "Mild blunting on the right, suggesting a small pleural effusion." },
          { label: "Cardiac silhouette", detail: "Within normal limits, no cardiomegaly detected." },
        ],
        recommendations: [
          "Seek same-day evaluation with a pulmonologist or urgent care physician.",
          "Request a confirmatory sputum culture and complete blood count.",
          "Monitor oxygen saturation; seek emergency care if it drops below 92%.",
          "Maintain hydration and rest until clinically reviewed.",
        ],
      }
    : {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        inputType,
        category,
        condition: "Acute viral upper respiratory infection",
        confidence: 74,
        severity: "moderate",
        status: "completed",
        findings: [
          { label: "Symptom cluster", detail: "Fever, sore throat and cough presenting together within 72 hours." },
          { label: "Duration", detail: "Short onset window favours a viral over bacterial aetiology." },
          { label: "Red flags", detail: "No reported shortness of breath or chest pain." },
        ],
        recommendations: [
          "Rest and monitor temperature twice daily for the next 3 days.",
          "Increase fluid intake; use saline gargles for throat discomfort.",
          "Book a primary care follow-up if fever persists beyond 72 hours.",
        ],
      };
}

export const MOCK_HISTORY: DiagnosticResult[] = [
  {
    id: "asm-1042",
    createdAt: "2026-08-09T09:24:00.000Z",
    inputType: "image",
    category: "Dermatology",
    condition: "Benign seborrheic keratosis",
    confidence: 91,
    severity: "low",
    status: "completed",
    findings: [{ label: "Border", detail: "Well-demarcated, symmetric lesion border." }],
    recommendations: ["Routine annual skin check."],
  },
  {
    id: "asm-1041",
    createdAt: "2026-08-04T16:02:00.000Z",
    inputType: "image",
    category: "Radiology",
    condition: "Right lower lobe pneumonia",
    confidence: 87,
    severity: "high",
    status: "review",
    findings: [{ label: "Consolidation", detail: "Dense right lower lobe opacity." }],
    recommendations: ["Same-day physician review."],
  },
  {
    id: "asm-1039",
    createdAt: "2026-07-28T11:45:00.000Z",
    inputType: "symptoms",
    category: "General",
    condition: "Acute viral upper respiratory infection",
    confidence: 74,
    severity: "moderate",
    status: "completed",
    findings: [{ label: "Symptom cluster", detail: "Fever with sore throat." }],
    recommendations: ["Rest and monitor temperature."],
  },
  {
    id: "asm-1035",
    createdAt: "2026-07-19T08:10:00.000Z",
    inputType: "image",
    category: "Neurology",
    condition: "Suspected acute ischemic change",
    confidence: 68,
    severity: "critical",
    status: "review",
    findings: [{ label: "Diffusion signal", detail: "Focal restricted diffusion, left MCA territory." }],
    recommendations: ["Emergency neurology referral."],
  },
  {
    id: "asm-1030",
    createdAt: "2026-07-02T14:31:00.000Z",
    inputType: "symptoms",
    category: "Gastroenterology",
    condition: "Functional dyspepsia",
    confidence: 63,
    severity: "low",
    status: "completed",
    findings: [{ label: "Pattern", detail: "Post-prandial fullness without alarm features." }],
    recommendations: ["Dietary log for two weeks."],
  },
];
