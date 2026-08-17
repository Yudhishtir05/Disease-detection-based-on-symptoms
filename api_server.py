import os
import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ml_engine import ml_engine
from Treatment import (
    analyze_medical_image_ai,
    get_clinical_fallback_details,
    get_gemini_disease_details,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "assessments.db")


# Database Initialization & Helpers
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS assessments (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                input_type TEXT NOT NULL,
                category TEXT NOT NULL,
                condition TEXT NOT NULL,
                confidence INTEGER NOT NULL,
                severity TEXT NOT NULL,
                findings TEXT NOT NULL,
                recommendations TEXT NOT NULL,
                status TEXT NOT NULL,
                probabilities TEXT DEFAULT '[]'
            )
        """)
        # Ensure probabilities column exists if table was created previously
        try:
            conn.execute("ALTER TABLE assessments ADD COLUMN probabilities TEXT DEFAULT '[]'")
        except Exception:
            pass
        conn.commit()

        # Seed initial records if empty
        cursor = conn.execute("SELECT COUNT(*) as count FROM assessments")
        if cursor.fetchone()["count"] == 0:
            seed_data = [
                {
                    "id": "asm-1042",
                    "created_at": "2026-08-09T09:24:00.000Z",
                    "input_type": "image",
                    "category": "Dermatology",
                    "condition": "Benign seborrheic keratosis",
                    "confidence": 91,
                    "severity": "low",
                    "findings": json.dumps([{"label": "Border", "detail": "Well-demarcated, symmetric lesion border."}]),
                    "recommendations": json.dumps(["Routine annual skin check."]),
                    "status": "completed",
                    "probabilities": json.dumps([
                        {"disease": "Benign Seborrheic Keratosis", "probability": 91.0, "category": "Dermatology", "severity": "low", "matchedSymptoms": ["Skin Lesion"]},
                        {"disease": "Melanocytic Nevus", "probability": 6.5, "category": "Dermatology", "severity": "low", "matchedSymptoms": ["Skin Lesion"]},
                        {"disease": "Actinic Keratosis", "probability": 2.5, "category": "Dermatology", "severity": "moderate", "matchedSymptoms": ["Skin Lesion"]}
                    ])
                },
                {
                    "id": "asm-1041",
                    "created_at": "2026-08-04T16:02:00.000Z",
                    "input_type": "image",
                    "category": "Radiology",
                    "condition": "Right lower lobe pneumonia",
                    "confidence": 87,
                    "severity": "high",
                    "findings": json.dumps([{"label": "Consolidation", "detail": "Dense right lower lobe opacity."}]),
                    "recommendations": json.dumps(["Same-day physician review."]),
                    "status": "review",
                    "probabilities": json.dumps([
                        {"disease": "Right Lower Lobe Pneumonia", "probability": 87.0, "category": "Radiology / Pulmonology", "severity": "high", "matchedSymptoms": ["Consolidation"]},
                        {"disease": "Atelectasis", "probability": 8.0, "category": "Pulmonology", "severity": "moderate", "matchedSymptoms": ["Opacity"]},
                        {"disease": "Pleural Effusion", "probability": 5.0, "category": "Pulmonology", "severity": "moderate", "matchedSymptoms": ["Costophrenic Blunting"]}
                    ])
                },
                {
                    "id": "asm-1039",
                    "created_at": "2026-07-28T11:45:00.000Z",
                    "input_type": "symptoms",
                    "category": "Infectious Disease",
                    "condition": "Acute viral upper respiratory infection",
                    "confidence": 74,
                    "severity": "moderate",
                    "findings": json.dumps([{"label": "Symptom cluster", "detail": "Fever with sore throat."}]),
                    "recommendations": json.dumps(["Rest and monitor temperature."]),
                    "status": "completed",
                    "probabilities": json.dumps([
                        {"disease": "Acute Viral Upper Respiratory Infection", "probability": 74.0, "category": "Infectious Disease", "severity": "moderate", "matchedSymptoms": ["Fever", "Sore Throat"]},
                        {"disease": "Influenza", "probability": 18.0, "category": "Infectious Disease", "severity": "moderate", "matchedSymptoms": ["Fever", "Fatigue"]},
                        {"disease": "Streptococcal Pharyngitis", "probability": 8.0, "category": "ENT / Infectious", "severity": "moderate", "matchedSymptoms": ["Sore Throat"]}
                    ])
                }
            ]
            for s in seed_data:
                conn.execute("""
                    INSERT INTO assessments (id, created_at, input_type, category, condition, confidence, severity, findings, recommendations, status, probabilities)
                    VALUES (:id, :created_at, :input_type, :category, :condition, :confidence, :severity, :findings, :recommendations, :status, :probabilities)
                """, s)
            conn.commit()


init_db()

app = FastAPI(
    title="Vitalis AI Disease Detection API",
    description="Machine Learning and AI-assisted Clinical Disease Detection API",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Schemas
class SymptomPayload(BaseModel):
    symptoms: List[str] = Field(default_factory=list)
    description: str = ""
    patientAge: Optional[int] = None
    patientSex: Optional[str] = None


class Finding(BaseModel):
    label: str
    detail: str


class DiseaseProbability(BaseModel):
    disease: str
    probability: float
    category: str
    severity: str
    matchedSymptoms: List[str] = Field(default_factory=list)
    totalSymptomsCount: Optional[int] = None


class DiagnosticResult(BaseModel):
    id: str
    createdAt: str
    inputType: str
    category: str
    condition: str
    confidence: int
    severity: str
    findings: List[Finding]
    recommendations: List[str]
    status: str
    probabilities: List[DiseaseProbability] = Field(default_factory=list)


def save_assessment(res: DiagnosticResult):
    with get_db() as conn:
        conn.execute("""
            INSERT INTO assessments (id, created_at, input_type, category, condition, confidence, severity, findings, recommendations, status, probabilities)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            res.id,
            res.createdAt,
            res.inputType,
            res.category,
            res.condition,
            res.confidence,
            res.severity,
            json.dumps([f.model_dump() for f in res.findings]),
            json.dumps(res.recommendations),
            res.status,
            json.dumps([p.model_dump() for p in res.probabilities])
        ))
        conn.commit()



@app.get("/health")
def health_check():
    return {
        "status": "online",
        "model_ready": ml_engine.is_ready,
        "symptoms_count": len(ml_engine.get_all_symptoms()),
        "diseases_count": len(ml_engine.diseases)
    }


@app.get("/api/symptoms")
def get_symptoms():
    """Return all recognizable symptoms from the trained dataset."""
    all_symps = ml_engine.get_all_symptoms()
    # Format symptoms with user-friendly capitalization
    formatted = [{"id": s, "name": s.title()} for s in all_symps]
    return {
        "total": len(formatted),
        "symptoms": formatted
    }


@app.get("/api/co-occurring")
def get_co_occurring(symptoms: str = ""):
    """Return top co-occurring symptoms given a comma-separated list of selected symptoms."""
    if not symptoms:
        return {"co_occurring": []}
    symptom_list = [s.strip().lower() for s in symptoms.split(",") if s.strip()]
    co_occurring = ml_engine.get_co_occurring_symptoms(symptom_list, top_n=6)
    return {
        "co_occurring": [{"id": s, "name": s.title()} for s in co_occurring]
    }


@app.get("/diagnostics", response_model=List[DiagnosticResult])
def get_assessments():
    """Fetch history of previous diagnostic assessments."""
    with get_db() as conn:
        cursor = conn.execute("SELECT * FROM assessments ORDER BY created_at DESC LIMIT 50")
        rows = cursor.fetchall()

    results = []
    for r in rows:
        probs_raw = r["probabilities"] if "probabilities" in r.keys() and r["probabilities"] else "[]"
        try:
            probs_parsed = [DiseaseProbability(**p) for p in json.loads(probs_raw)]
        except Exception:
            probs_parsed = []

        results.append(DiagnosticResult(
            id=r["id"],
            createdAt=r["created_at"],
            inputType=r["input_type"],
            category=r["category"],
            condition=r["condition"],
            confidence=r["confidence"],
            severity=r["severity"],
            findings=[Finding(**f) for f in json.loads(r["findings"])],
            recommendations=json.loads(r["recommendations"]),
            status=r["status"],
            probabilities=probs_parsed
        ))
    return results


@app.post("/diagnostics/symptoms", response_model=DiagnosticResult)
def analyze_symptoms(payload: SymptomPayload):
    """
    Main Symptom Analysis Endpoint:
    Matches symptoms from pills & text, runs ML classification,
    computes full calibrated probabilistic disease distribution,
    enhances with clinical/Gemini insights, and saves to database.
    """
    # 1. Match dataset symptoms
    matched_symptoms = ml_engine.match_symptoms_from_input(payload.symptoms, payload.description)

    # 2. Run prediction with top 8 probabilistic candidates
    predictions = ml_engine.predict(matched_symptoms, top_k=8)

    now_iso = datetime.now(timezone.utc).isoformat()
    asm_id = f"asm-{uuid.uuid4().hex[:8]}"

    if not predictions:
        # Fallback if no matching symptoms detected
        result = DiagnosticResult(
            id=asm_id,
            createdAt=now_iso,
            inputType="symptoms",
            category="General Medicine",
            condition="Nonspecific Symptom Presentation",
            confidence=60,
            severity="low",
            findings=[
                Finding(label="Input Evaluation", detail="No specific biomarker or high-probability symptom match found."),
                Finding(label="Reported Notes", detail=payload.description or "General symptom complaint without primary pathognomonic sign.")
            ],
            recommendations=[
                "Select additional specific symptoms from the catalog for higher precision analysis.",
                "Monitor for onset of fever, localized pain, or persistent fatigue.",
                "Consult a general physician if symptoms persist beyond 48 hours."
            ],
            status="review",
            probabilities=[]
        )
        save_assessment(result)
        return result

    # 3. Process top predicted condition
    top_pred = predictions[0]
    condition_name = top_pred["disease"].title()
    category = top_pred["category"]
    severity = top_pred["severity"]
    confidence = int(min(99, max(30, round(top_pred["probability"]))))

    # 4. Generate structured findings & recommendations via Gemini or Clinical Fallback
    gemini_data = get_gemini_disease_details(top_pred["disease"])
    if gemini_data:
        findings = [Finding(label=f["label"], detail=f["detail"]) for f in gemini_data.get("findings", [])]
        recommendations = gemini_data.get("recommendations", [])
        if "severity" in gemini_data:
            severity = gemini_data["severity"]
    else:
        fallback = get_clinical_fallback_details(top_pred["disease"], category, matched_symptoms)
        findings = [Finding(label=f["label"], detail=f["detail"]) for f in fallback["findings"]]
        recommendations = fallback["recommendations"]

    # Append Differential Diagnosis breakdown in findings
    prob_summary = ", ".join([f"{p['disease']} ({p['probability']}%)" for p in predictions[:4]])
    findings.append(Finding(
        label="Differential Probabilities",
        detail=f"Probabilistic rank order: {prob_summary}."
    ))

    # Format full probabilities list
    prob_list = [
        DiseaseProbability(
            disease=p["disease"],
            probability=p["probability"],
            category=p["category"],
            severity=p["severity"],
            matchedSymptoms=p.get("matched_symptoms", []),
            totalSymptomsCount=p.get("total_symptoms_count", 0)
        )
        for p in predictions
    ]

    result = DiagnosticResult(
        id=asm_id,
        createdAt=now_iso,
        inputType="symptoms",
        category=category,
        condition=condition_name,
        confidence=confidence,
        severity=severity,
        findings=findings,
        recommendations=recommendations,
        status="completed",
        probabilities=prob_list
    )

    save_assessment(result)
    return result


@app.post("/diagnostics/image", response_model=DiagnosticResult)
async def analyze_image(
    file: UploadFile = File(...),
    modality: str = Form("X-ray")
):
    """
    Main Image Analysis Endpoint:
    Processes medical scan (X-ray, MRI, CT, Skin scan) with AI vision
    and returns comprehensive diagnostic report with differential probabilities.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded.")

    content = await file.read()
    now_iso = datetime.now(timezone.utc).isoformat()
    asm_id = f"asm-{uuid.uuid4().hex[:8]}"

    analysis = analyze_medical_image_ai(content, file.content_type, modality)

    findings = [Finding(label=f["label"], detail=f["detail"]) for f in analysis.get("findings", [])]
    recommendations = analysis.get("recommendations", [])
    primary_condition = analysis.get("condition", f"Evaluated {modality} Scan")
    primary_conf = int(analysis.get("confidence", 85))

    # Generate differential imaging probabilities
    prob_list = [
        DiseaseProbability(
            disease=primary_condition,
            probability=float(primary_conf),
            category=analysis.get("category", "Radiology"),
            severity=analysis.get("severity", "moderate"),
            matchedSymptoms=["Primary Scan Signature"]
        ),
        DiseaseProbability(
            disease=f"Secondary {modality} Differential",
            probability=round(max(5.0, (100 - primary_conf) * 0.65), 1),
            category=analysis.get("category", "Radiology"),
            severity="moderate",
            matchedSymptoms=["Secondary Marker"]
        ),
        DiseaseProbability(
            disease="Incidental / Benign Variant",
            probability=round(max(3.0, (100 - primary_conf) * 0.35), 1),
            category=analysis.get("category", "Radiology"),
            severity="low",
            matchedSymptoms=["Baseline Imaging Variant"]
        )
    ]

    result = DiagnosticResult(
        id=asm_id,
        createdAt=now_iso,
        inputType="image",
        category=analysis.get("category", "Radiology"),
        condition=primary_condition,
        confidence=primary_conf,
        severity=analysis.get("severity", "moderate"),
        findings=findings,
        recommendations=recommendations,
        status=analysis.get("status", "completed"),
        probabilities=prob_list
    )

    save_assessment(result)
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api_server:app", host="127.0.0.1", port=8000, reload=True)

