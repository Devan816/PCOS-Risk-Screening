"""
predictor.py
------------
Predicts PCOS risk screening category and calibrated score using the trained Scikit-learn model.
Provides explainable contributing factors and medical-disclaimer-aligned recommendations.
"""

import os
import json
import joblib
import pandas as pd
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, 'models', 'pcos_classifier.joblib')
METRICS_PATH = os.path.join(BASE_DIR, 'ml', 'model_metrics.json')

_model_cache = None
_metrics_cache = None

def get_model():
    global _model_cache
    if _model_cache is None:
        if os.path.exists(MODEL_PATH):
            _model_cache = joblib.load(MODEL_PATH)
        else:
            raise FileNotFoundError(f"Model file not found at {MODEL_PATH}. Run train_model.py first.")
    return _model_cache

def get_metrics():
    global _metrics_cache
    if _metrics_cache is None:
        if os.path.exists(METRICS_PATH):
            with open(METRICS_PATH, 'r', encoding='utf-8') as f:
                _metrics_cache = json.load(f)
        else:
            _metrics_cache = {}
    return _metrics_cache

def predict_pcos_risk(data):
    """
    Accepts questionnaire payload and computes ML-based screening score.
    Returns:
        dict with risk_category, risk_score (0.0 to 1.0), probabilities,
        contributing_factors, recommendations, and demo disclosure.
    """
    model = get_model()
    metrics = get_metrics()
    
    # Extract symptoms list
    raw_symptoms = data.get('symptoms', [])
    if isinstance(raw_symptoms, str):
        try:
            raw_symptoms = json.loads(raw_symptoms)
        except Exception:
            raw_symptoms = [raw_symptoms]
            
    # Binary flags mapping
    def has_sym(keyword):
        return 1 if any(keyword.lower() in s.lower() for s in raw_symptoms) else 0

    symptom_acne = has_sym('acne')
    symptom_facial_hair = has_sym('facial') or has_sym('excess') or has_sym('hirsutism')
    symptom_hair_thinning = has_sym('thinning') or has_sym('hair loss')
    symptom_weight_gain = has_sym('weight gain') or has_sym('losing weight')
    symptom_skin_patches = has_sym('darkened') or has_sym('patches') or has_sym('acanthosis')
    symptom_fatigue = has_sym('fatigue')
    symptom_mood_changes = has_sym('mood')
    
    # Calculate BMI accurately if not already passed
    height_cm = float(data.get('height_cm', 160))
    weight_kg = float(data.get('weight_kg', 60))
    if 'bmi' in data and data['bmi']:
        bmi = float(data['bmi'])
    else:
        height_m = max(0.5, height_cm / 100.0)
        bmi = round(weight_kg / (height_m ** 2), 1)

    # Prepare DataFrame matching training schema
    sample_df = pd.DataFrame([{
        'age': int(data.get('age', 25)),
        'bmi': bmi,
        'family_history': data.get('family_history', 'No'),
        'cycle_regularity': data.get('cycle_regularity', 'Regular'),
        'cycle_length': int(data.get('cycle_length', 28)),
        'period_duration': int(data.get('period_duration', 5)),
        'missed_periods': data.get('missed_periods', 'Never'),
        'symptom_acne': symptom_acne,
        'symptom_facial_hair': symptom_facial_hair,
        'symptom_hair_thinning': symptom_hair_thinning,
        'symptom_weight_gain': symptom_weight_gain,
        'symptom_skin_patches': symptom_skin_patches,
        'symptom_fatigue': symptom_fatigue,
        'symptom_mood_changes': symptom_mood_changes
    }])
    
    # Model inference
    pred_class_idx = int(model.predict(sample_df)[0])
    probabilities = model.predict_proba(sample_df)[0]
    
    # Calibrated risk probability calculation
    # proba indices: 0 = Low Risk, 1 = Moderate Risk, 2 = Higher Risk
    p_low = float(probabilities[0])
    p_mod = float(probabilities[1]) if len(probabilities) > 1 else 0.0
    p_high = float(probabilities[2]) if len(probabilities) > 2 else 0.0
    
    # Calibrated risk score: 0 to 1 scale
    calibrated_score = round(float(p_mod * 0.45 + p_high * 0.95), 3)
    calibrated_score = max(0.05, min(0.96, calibrated_score))
    
    # Clinical category determination
    if calibrated_score < 0.35:
        risk_category = "Low Risk"
    elif calibrated_score < 0.65:
        risk_category = "Moderate Risk"
    else:
        risk_category = "Higher Risk"
        
    # Analyze contributing factors based on user inputs & model features
    contributing_factors = []
    
    # Cycle Regularity
    if data.get('cycle_regularity') in ['Irregular', 'Absent']:
        contributing_factors.append({
            'factor': f"Menstrual Irregularity ({data.get('cycle_regularity')})",
            'impact': 'High',
            'direction': 'Increases Risk',
            'explanation': 'Irregular or absent menstrual cycles are a primary hallmark of ovulatory dysfunction under the Rotterdam consensus.'
        })
    elif data.get('missed_periods') in ['Frequently', 'Several months']:
        contributing_factors.append({
            'factor': f"Frequent Missed Periods ({data.get('missed_periods')})",
            'impact': 'Moderate',
            'direction': 'Increases Risk',
            'explanation': 'Chronically missed cycles suggest irregular ovulation patterns.'
        })
        
    # Hyperandrogenism Symptoms
    if symptom_facial_hair:
        contributing_factors.append({
            'factor': 'Excess Facial/Body Hair (Hirsutism)',
            'impact': 'High',
            'direction': 'Increases Risk',
            'explanation': 'Hirsutism is a key clinical sign of androgen excess, one of the three Rotterdam diagnostic criteria.'
        })
    if symptom_skin_patches:
        contributing_factors.append({
            'factor': 'Darkened Skin Patches (Acanthosis Nigricans)',
            'impact': 'Moderate',
            'direction': 'Increases Risk',
            'explanation': 'Often associated with insulin resistance and hyperinsulinemia, frequent metabolic co-factors in PCOS.'
        })
    if symptom_acne:
        contributing_factors.append({
            'factor': 'Persistent Acne',
            'impact': 'Moderate',
            'direction': 'Increases Risk',
            'explanation': 'Adult or hormonal acne can correlate with elevated circulating free androgens.'
        })
    if symptom_hair_thinning:
        contributing_factors.append({
            'factor': 'Hair Thinning (Androgenic Pattern)',
            'impact': 'Moderate',
            'direction': 'Increases Risk',
            'explanation': 'Diffuse crown hair thinning is another cutaneous sign of androgen receptor stimulation.'
        })
    if symptom_weight_gain:
        contributing_factors.append({
            'factor': 'Weight Gain / Difficulty Losing Weight',
            'impact': 'Low',
            'direction': 'Increases Risk',
            'explanation': 'Metabolic changes and insulin sensitivity variations can make weight regulation challenging.'
        })
        
    # Family History
    if data.get('family_history') == 'Yes':
        contributing_factors.append({
            'factor': 'Family History of PCOS',
            'impact': 'Moderate',
            'direction': 'Increases Risk',
            'explanation': 'PCOS has known familial and polygenic clustering tendencies.'
        })
        
    # Protective / Low Risk Factors
    if data.get('cycle_regularity') == 'Regular' and data.get('missed_periods') == 'Never':
        contributing_factors.append({
            'factor': 'Predictable Menstrual Cycles',
            'impact': 'High',
            'direction': 'Decreases Risk',
            'explanation': 'Regular monthly cycles strongly indicate consistent ovulatory cycles.'
        })
    if len(raw_symptoms) == 0:
        contributing_factors.append({
            'factor': 'Absence of Hyperandrogenism Signs',
            'impact': 'High',
            'direction': 'Decreases Risk',
            'explanation': 'No reported cutaneous symptoms (acne, hirsutism, alopecia) reduces clinical suspicion.'
        })

    # Health & Lifestyle Recommendations
    recommendations = [
        "Consult a qualified healthcare professional (Gynecologist or Endocrinologist) for a comprehensive clinical evaluation.",
        "Maintain a detailed 3-month menstrual and symptom journal to share with your physician.",
        "Emphasize a balanced, nutrient-dense diet rich in whole foods, dietary fiber, and complex carbohydrates to support metabolic stability.",
        "Incorporate regular moderate-intensity physical activity (e.g. brisk walking, resistance training, yoga) to enhance insulin sensitivity.",
        "Prioritize consistent 7-9 hours of restorative sleep and stress-reduction techniques to support hypothalamic-pituitary-ovarian balance."
    ]
    
    if risk_category in ['Moderate Risk', 'Higher Risk']:
        recommendations.insert(1, "Discuss clinical diagnostic options with your doctor, such as a pelvic ultrasound and a comprehensive hormonal blood panel (LH, FSH, Total/Free Testosterone, Fasting Insulin).")

    return {
        'risk_category': risk_category,
        'risk_score': calibrated_score,
        'probabilities': {
            'low_risk': round(p_low, 3),
            'moderate_risk': round(p_mod, 3),
            'higher_risk': round(p_high, 3)
        },
        'contributing_factors': contributing_factors,
        'recommendations': recommendations,
        'model_name': metrics.get('selected_model', 'Logistic Regression Classifier'),
        'is_demo_mode': True,
        'disclaimer': (
            "Important: This result is a preliminary symptom-based screening indication. "
            "It cannot confirm or rule out PCOS. Please consult a qualified healthcare professional "
            "for proper diagnostic evaluation."
        )
    }

if __name__ == '__main__':
    # Quick self-test
    test_input = {
        'age': 24,
        'height_cm': 162,
        'weight_kg': 68,
        'bmi': 25.9,
        'family_history': 'Yes',
        'cycle_regularity': 'Irregular',
        'cycle_length': 45,
        'period_duration': 4,
        'missed_periods': 'Frequently',
        'symptoms': ['Acne', 'Excess facial or body hair', 'Weight gain or difficulty losing weight'],
        'prior_diagnosis': 'No',
        'hormonal_medication': 'No'
    }
    res = predict_pcos_risk(test_input)
    print("Test Prediction:")
    print("Category:", res['risk_category'])
    print("Score:", res['risk_score'])
    print("Contributing factors:", len(res['contributing_factors']))
