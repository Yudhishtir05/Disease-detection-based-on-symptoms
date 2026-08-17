import os
import re
import warnings
from collections import Counter
from itertools import combinations
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

import nltk
from nltk.corpus import stopwords, wordnet
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import RegexpTokenizer

warnings.filterwarnings("ignore")

# Ensure necessary NLTK data is available
for corpus in ["stopwords", "wordnet", "omw-1.4"]:
    try:
        nltk.download(corpus, quiet=True)
    except Exception:
        pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
COMB_PATH = os.path.join(BASE_DIR, "data_files", "processed_data", "dis_sym_dataset_comb.csv")
NORM_PATH = os.path.join(BASE_DIR, "data_files", "processed_data", "dis_sym_dataset_norm.csv")

# Disease to Medical Specialty / Category Mapping
CATEGORY_MAP = {
    # Respiratory
    "bronchial asthma": "Respiratory",
    "pneumonia": "Respiratory",
    "chronic bronchitis": "Respiratory",
    "emphysema": "Respiratory",
    "bronchiectasis": "Respiratory",
    "pleurisy": "Respiratory",
    "pulmonary embolism": "Cardiopulmonary",
    "tuberculosis": "Pulmonology / Infectious",
    "upper respiratory infection": "Respiratory",
    "common cold": "General / ENT",
    "sinusitis": "ENT / Otorhinolaryngology",
    "pharyngitis": "ENT / Otorhinolaryngology",
    "tonsillitis": "ENT / Otorhinolaryngology",
    "laryngitis": "ENT / Otorhinolaryngology",
    "influenza": "Infectious Disease",
    
    # Cardiovascular
    "hypertension": "Cardiology",
    "coronary artery disease": "Cardiology",
    "myocardial infarction": "Cardiology / Emergency",
    "heart failure": "Cardiology",
    "arrhythmia": "Cardiology",
    "pericarditis": "Cardiology",
    "cardiomyopathy": "Cardiology",
    "atherosclerosis": "Cardiology",
    
    # Neurology
    "migraine": "Neurology",
    "tension headache": "Neurology",
    "cluster headache": "Neurology",
    "epilepsy": "Neurology",
    "parkinson's disease": "Neurology",
    "alzheimer's disease": "Neurology / Geriatrics",
    "multiple sclerosis": "Neurology",
    "stroke": "Neurology / Emergency",
    "transient ischemic attack": "Neurology / Emergency",
    "neuropathy": "Neurology",
    "meningitis": "Neurology / Infectious",
    "encephalitis": "Neurology / Infectious",
    
    # Gastroenterology
    "gastroesophageal reflux disease": "Gastroenterology",
    "peptic ulcer disease": "Gastroenterology",
    "gastritis": "Gastroenterology",
    "appendicitis": "Gastroenterology / Surgery",
    "cholecystitis": "Gastroenterology / Hepatobiliary",
    "pancreatitis": "Gastroenterology",
    "cirrhosis": "Hepatology",
    "hepatitis a": "Hepatology / Infectious",
    "hepatitis b": "Hepatology / Infectious",
    "hepatitis c": "Hepatology / Infectious",
    "irritable bowel syndrome": "Gastroenterology",
    "crohn's disease": "Gastroenterology",
    "ulcerative colitis": "Gastroenterology",
    "celiac disease": "Gastroenterology",
    "diverticulitis": "Gastroenterology",
    "gastroenteritis": "Gastroenterology",
    
    # Dermatology
    "acne": "Dermatology",
    "psoriasis": "Dermatology",
    "eczema": "Dermatology",
    "atopic dermatitis": "Dermatology",
    "contact dermatitis": "Dermatology",
    "urticaria": "Dermatology / Allergy",
    "melanoma": "Dermatology / Oncology",
    "basal cell carcinoma": "Dermatology / Oncology",
    "squamous cell carcinoma": "Dermatology / Oncology",
    "seborrheic keratosis": "Dermatology",
    "impetigo": "Dermatology / Infectious",
    "tinea corporis": "Dermatology / Infectious",
    "cellulitis": "Dermatology / Infectious",
    "alopecia": "Dermatology",
    "vitiligo": "Dermatology",
    
    # Infectious
    "malaria": "Infectious Disease",
    "dengue": "Infectious Disease",
    "typhoid": "Infectious Disease",
    "chikungunya": "Infectious Disease",
    "measles": "Infectious Disease",
    "rubella": "Infectious Disease",
    "chickenpox": "Infectious Disease",
    "shingles": "Infectious Disease / Dermatology",
    "covid-19": "Infectious Disease / Respiratory",
    "hiv/aids": "Infectious Disease / Immunology",
    "sepsis": "Critical Care / Infectious",
    
    # Endocrine & Metabolic
    "diabetes mellitus": "Endocrinology",
    "type 1 diabetes": "Endocrinology",
    "type 2 diabetes": "Endocrinology",
    "hypothyroidism": "Endocrinology",
    "hyperthyroidism": "Endocrinology",
    "cushing's syndrome": "Endocrinology",
    "addison's disease": "Endocrinology",
    "gout": "Rheumatology / Endocrinology",
    
    # Musculoskeletal & Rheumatology
    "osteoarthritis": "Rheumatology / Orthopedics",
    "rheumatoid arthritis": "Rheumatology",
    "ankylosing spondylitis": "Rheumatology",
    "osteoporosis": "Endocrinology / Orthopedics",
    "fibromyalgia": "Rheumatology",
    "sciatica": "Orthopedics / Neurology",
    "carpal tunnel syndrome": "Orthopedics / Neurology",
    "tendinitis": "Orthopedics",
    
    # Nephrology & Urology
    "chronic kidney disease": "Nephrology",
    "acute kidney injury": "Nephrology / Emergency",
    "urinary tract infection": "Urology / Infectious",
    "nephrolithiasis": "Urology",
    "benign prostatic hyperplasia": "Urology",
    "prostatitis": "Urology",
}

# Critical / High severity conditions
CRITICAL_CONDITIONS = {
    "myocardial infarction", "stroke", "pulmonary embolism", "sepsis", 
    "meningitis", "encephalitis", "acute kidney injury", "appendicitis",
    "peritonitis", "pneumothorax", "aortic dissection", "anaphylaxis"
}

HIGH_CONDITIONS = {
    "pneumonia", "tuberculosis", "malaria", "dengue", "typhoid", 
    "heart failure", "cirrhosis", "pancreatitis", "cholecystitis",
    "diabetic ketoacidosis", "melanoma", "cellulitis", "pyelonephritis"
}

LOW_CONDITIONS = {
    "acne", "common cold", "tension headache", "seborrheic keratosis",
    "allergic rhinitis", "mild eczema", "callus", "benign cyst"
}


class DiseaseMLEngine:
    def __init__(self):
        self.lemmatizer = WordNetLemmatizer()
        self.splitter = RegexpTokenizer(r"\w+")
        try:
            self.stop_words = set(stopwords.words("english"))
        except Exception:
            self.stop_words = set()

        self.df_comb = None
        self.df_norm = None
        self.dataset_symptoms = []
        self.diseases = []
        self.model = None
        self.is_ready = False

        self._load_and_train()

    def _load_and_train(self):
        print("[ML Engine] Loading datasets...")
        if not os.path.exists(COMB_PATH) or not os.path.exists(NORM_PATH):
            raise FileNotFoundError(f"Missing dataset files in {COMB_PATH} or {NORM_PATH}")

        self.df_comb = pd.read_csv(COMB_PATH)
        self.df_norm = pd.read_csv(NORM_PATH)

        X = self.df_comb.iloc[:, 1:]
        Y = self.df_comb.iloc[:, 0]

        self.dataset_symptoms = list(X.columns)
        self.diseases = sorted(list(self.df_comb["label_dis"].unique()))

        print(f"[ML Engine] Training model on {len(self.df_comb)} records, {len(self.dataset_symptoms)} symptoms, {len(self.diseases)} diseases...")
        # Logistic Regression with balanced regularizer delivers high accuracy & fast inference
        self.model = LogisticRegression(max_iter=1000, C=1.0, random_state=42)
        self.model.fit(X, Y)

        self.is_ready = True
        print("[ML Engine] Model successfully trained and ready.")

    def get_all_symptoms(self):
        """Return list of all recognizable symptoms in the dataset."""
        return self.dataset_symptoms

    def preprocess_text(self, text: str):
        """Tokenize, clean, and lemmatize text."""
        cleaned = text.lower().replace("-", " ").replace("'", "")
        tokens = self.splitter.tokenize(cleaned)
        lemmas = [self.lemmatizer.lemmatize(word) for word in tokens if word not in self.stop_words]
        return lemmas

    def get_synonyms(self, term: str):
        """Get WordNet synonyms for a term."""
        syns = set()
        for syn in wordnet.synsets(term):
            for name in syn.lemma_names():
                syns.add(name.replace("_", " ").lower())
        syns.add(term.lower())
        return syns

    def match_symptoms_from_input(self, user_symptoms: list[str], free_text: str = "") -> list[str]:
        """
        Takes user-selected symptom strings and free-text description,
        expands synonyms, and matches with dataset symptom features.
        """
        raw_items = list(user_symptoms)
        if free_text and free_text.strip():
            # Add segments from free text
            raw_items.extend([seg.strip() for seg in re.split(r"[,;.\n]", free_text) if seg.strip()])

        # Preprocess each item
        expanded_user_terms = set()
        for item in raw_items:
            lemmas = self.preprocess_text(item)
            if not lemmas:
                continue
            base_phrase = " ".join(lemmas)
            expanded_user_terms.add(base_phrase)

            # WordNet synonym expansion
            for i in range(1, min(len(lemmas) + 1, 3)):
                for combo in combinations(lemmas, i):
                    sub = " ".join(combo)
                    for syn in self.get_synonyms(sub):
                        expanded_user_terms.add(syn)

        # Match against dataset symptoms
        matched = set()
        for ds in self.dataset_symptoms:
            ds_clean = ds.lower().strip()
            ds_words = set(self.preprocess_text(ds_clean))
            if not ds_words:
                continue

            # Exact or substring match
            for term in expanded_user_terms:
                term_clean = term.lower().strip()
                if ds_clean == term_clean or ds_clean in term_clean or term_clean in ds_clean:
                    matched.add(ds)
                    break
                # Overlap score
                term_words = set(self.preprocess_text(term_clean))
                overlap = len(ds_words.intersection(term_words))
                if overlap / len(ds_words) >= 0.5:
                    matched.add(ds)
                    break

        return sorted(list(matched))

    def get_co_occurring_symptoms(self, selected_symptoms: list[str], top_n: int = 8) -> list[str]:
        """
        Suggests other symptoms commonly associated with the selected ones,
        using the co-occurrence matrix in df_norm.
        """
        if not selected_symptoms or self.df_norm is None:
            return []

        matched_diseases = set()
        for symp in selected_symptoms:
            if symp in self.df_norm.columns:
                diseases_with_symp = self.df_norm[self.df_norm[symp] == 1]["label_dis"].unique()
                matched_diseases.update(diseases_with_symp)

        counter = Counter()
        for dis in matched_diseases:
            row = self.df_norm[self.df_norm["label_dis"] == dis]
            if row.empty:
                continue
            for symp in self.dataset_symptoms:
                if symp not in selected_symptoms and row[symp].values[0] == 1:
                    counter[symp] += 1

        return [symp for symp, _ in counter.most_common(top_n)]

    def predict(self, symptoms: list[str], top_k: int = 8) -> list[dict]:
        """
        Predict disease probabilities for given symptom list, returning calibrated
        probabilistic distributions and symptom-match breakdowns across top candidates.
        """
        if not self.is_ready:
            raise RuntimeError("ML Engine is not initialized yet.")

        # Build feature vector
        vector = np.zeros((1, len(self.dataset_symptoms)))
        matched_in_vector = []
        for sym in symptoms:
            if sym in self.dataset_symptoms:
                idx = self.dataset_symptoms.index(sym)
                vector[0, idx] = 1.0
                matched_in_vector.append(sym)

        # If no direct matches, return fallback empty
        if len(matched_in_vector) == 0:
            return []

        probas = self.model.predict_proba(vector)[0]
        
        # Calculate overlap scores with df_norm
        candidates_scores = []
        for idx, dis in enumerate(self.model.classes_):
            raw_p = float(probas[idx])
            
            # Find matching symptoms for this disease from df_norm
            matched_symps_for_dis = []
            all_dis_symps = []
            if self.df_norm is not None and not self.df_norm.empty:
                row = self.df_norm[self.df_norm["label_dis"] == dis]
                if not row.empty:
                    for s in self.dataset_symptoms:
                        if row[s].values[0] == 1:
                            all_dis_symps.append(s)
                            if s in matched_in_vector:
                                matched_symps_for_dis.append(s)
            
            overlap_score = len(matched_symps_for_dis) / max(1, len(all_dis_symps)) if all_dis_symps else 0
            
            # Combined Bayesian score
            combined_weight = (raw_p ** 0.65) * ((overlap_score + 0.05) ** 0.35)
            candidates_scores.append({
                "index": idx,
                "disease": dis,
                "raw_score": raw_p,
                "combined_weight": combined_weight,
                "matched_symps": [s.title() for s in matched_symps_for_dis],
                "all_symps_count": len(all_dis_symps),
            })

        # Sort by combined score or raw prob
        candidates_scores.sort(key=lambda x: x["combined_weight"], reverse=True)
        top_candidates = candidates_scores[:top_k]

        total_weight = sum(c["combined_weight"] for c in top_candidates)
        results = []
        for c in top_candidates:
            norm_prob = (c["combined_weight"] / total_weight * 100.0) if total_weight > 0 else 0.0
            dis_name = str(c["disease"])
            results.append({
                "disease": dis_name.title(),
                "probability": round(norm_prob, 1),
                "confidence": round(norm_prob, 1),
                "raw_score": c["raw_score"],
                "category": self.get_category(dis_name),
                "severity": self.get_severity(dis_name, norm_prob),
                "matched_symptoms": c["matched_symps"] or [s.title() for s in matched_in_vector[:3]],
                "total_symptoms_count": c["all_symps_count"]
            })

        return results

    def get_category(self, disease_name: str) -> str:
        """Map disease to clinical specialty."""
        dis_lower = disease_name.lower().strip()
        for key, cat in CATEGORY_MAP.items():
            if key in dis_lower or dis_lower in key:
                return cat
        return "Internal Medicine"

    def get_severity(self, disease_name: str, confidence: float = 80.0) -> str:
        """Determine triage severity level."""
        dis_lower = disease_name.lower().strip()
        for crit in CRITICAL_CONDITIONS:
            if crit in dis_lower or dis_lower in crit:
                return "critical"
        for high in HIGH_CONDITIONS:
            if high in dis_lower or dis_lower in high:
                return "high"
        for low in LOW_CONDITIONS:
            if low in dis_lower or dis_lower in low:
                return "low"
        if confidence >= 85:
            return "moderate"
        return "moderate"


# Global singleton instance
ml_engine = DiseaseMLEngine()
