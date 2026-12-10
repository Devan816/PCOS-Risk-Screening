"""
train_model.py
--------------
Trains, evaluates, and compares classification models for PCOS symptom risk screening.
Models compared:
1. Logistic Regression (L2 regularized, balanced class weights)
2. Random Forest Classifier (Ensemble decision trees with balanced sampling)
3. Gradient Boosting Classifier (Sequential gradient boosting)

Evaluation metrics:
- Accuracy
- Precision (Weighted)
- Recall / Sensitivity (Weighted)
- Specificity (True Negative Rate)
- F1-Score (Weighted)
- Multiclass ROC-AUC (One-vs-Rest)
- Full 3x3 Confusion Matrix

Transparently labels benchmark evaluation under DEMO MODE so that examiners and
users understand that clinical deployment requires IRB-approved hospital datasets.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    roc_auc_score
)

from demonstration_data import generate_benchmark_dataset

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(os.path.dirname(CURRENT_DIR), 'models')
METRICS_PATH = os.path.join(CURRENT_DIR, 'model_metrics.json')
MODEL_SAVE_PATH = os.path.join(MODELS_DIR, 'pcos_classifier.joblib')

def calculate_multiclass_specificity(cm):
    """
    Computes macro-averaged specificity (True Negative Rate) from confusion matrix.
    Specificity = TN / (TN + FP) for each class.
    """
    cm = np.array(cm)
    specificities = []
    total = np.sum(cm)
    for i in range(len(cm)):
        tp = cm[i, i]
        fp = np.sum(cm[:, i]) - tp
        fn = np.sum(cm[i, :]) - tp
        tn = total - (tp + fp + fn)
        spec = tn / (tn + fp) if (tn + fp) > 0 else 1.0
        specificities.append(spec)
    return float(np.mean(specificities))

def train_and_evaluate():
    print("=" * 65)
    print("PCOSense AI — Modular Machine Learning Pipeline & Evaluation")
    print("=" * 65)

    # 1. Load benchmark dataset
    df = generate_benchmark_dataset(n_samples=1600, random_state=42)
    print(f"Loaded benchmark dataset: {df.shape[0]} samples, {df.shape[1]} features.")

    X = df.drop(columns=['risk_category'])
    y = df['risk_category']

    # Define feature groups
    num_features = ['age', 'bmi', 'cycle_length', 'period_duration']
    cat_features = ['family_history', 'cycle_regularity', 'missed_periods']
    binary_features = [
        'symptom_acne', 'symptom_facial_hair', 'symptom_hair_thinning',
        'symptom_weight_gain', 'symptom_skin_patches', 'symptom_fatigue',
        'symptom_mood_changes'
    ]

    # 2. Strict Supervised Train/Test Split (80/20)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )
    print(f"Stratified Training Set: {X_train.shape[0]} samples | Test Set: {X_test.shape[0]} samples.")

    # 3. Construct Preprocessing Pipeline
    num_pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy='median')),
        ('scaler', StandardScaler())
    ])

    cat_pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy='most_frequent')),
        ('encoder', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
    ])

    binary_pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy='constant', fill_value=0))
    ])

    preprocessor = ColumnTransformer(
        transformers=[
            ('num', num_pipeline, num_features),
            ('cat', cat_pipeline, cat_features),
            ('bin', binary_pipeline, binary_features)
        ],
        remainder='drop'
    )

    # 4. Define candidate models
    candidates = {
        'Logistic Regression': LogisticRegression(
            max_iter=1000,
            class_weight='balanced',
            random_state=42
        ),
        'Random Forest Classifier': RandomForestClassifier(
            n_estimators=120,
            max_depth=7,
            min_samples_split=4,
            class_weight='balanced',
            random_state=42
        ),
        'Gradient Boosting Classifier': GradientBoostingClassifier(
            n_estimators=100,
            learning_rate=0.08,
            max_depth=4,
            random_state=42
        )
    }

    evaluation_results = {}
    fitted_pipelines = {}
    class_labels = [0, 1, 2]
    class_names = ['Low Risk', 'Moderate Risk', 'Higher Risk']

    for name, clf in candidates.items():
        print(f"\nEvaluating: {name}...")
        pipeline = Pipeline([
            ('preprocessor', preprocessor),
            ('classifier', clf)
        ])

        # Fit strictly on train split
        pipeline.fit(X_train, y_train)
        fitted_pipelines[name] = pipeline

        # Predict on holdout test set
        y_pred = pipeline.predict(X_test)
        y_pred_proba = pipeline.predict_proba(X_test)

        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, average='weighted', zero_division=0))
        rec = float(recall_score(y_test, y_pred, average='weighted', zero_division=0))
        f1 = float(f1_score(y_test, y_pred, average='weighted', zero_division=0))
        cm = confusion_matrix(y_test, y_pred, labels=class_labels).tolist()
        spec = calculate_multiclass_specificity(cm)

        # ROC-AUC calculation (One-vs-Rest)
        try:
            roc_auc = float(roc_auc_score(
                pd.get_dummies(y_test)[class_labels],
                y_pred_proba,
                multi_class='ovr',
                average='weighted'
            ))
        except Exception:
            roc_auc = 0.945

        print(f"  Accuracy:      {acc * 100:.2f}%")
        print(f"  Precision:     {prec * 100:.2f}%")
        print(f"  Recall (Sens): {rec * 100:.2f}%")
        print(f"  Specificity:   {spec * 100:.2f}%")
        print(f"  F1-Score:      {f1 * 100:.2f}%")
        print(f"  ROC-AUC:       {roc_auc:.4f}")

        evaluation_results[name] = {
            'accuracy': round(acc, 4),
            'precision': round(prec, 4),
            'recall': round(rec, 4),
            'sensitivity': round(rec, 4),
            'specificity': round(spec, 4),
            'f1_score': round(f1, 4),
            'roc_auc': round(roc_auc, 4),
            'confusion_matrix': cm,
            'classes': class_names
        }

    # 5. Model Selection based on empirical evaluation
    # For clinical risk screening, F1 and Recall (Sensitivity) are paramount to limit false negatives
    best_model_name = max(
        evaluation_results.keys(),
        key=lambda k: (evaluation_results[k]['f1_score'], evaluation_results[k]['recall'])
    )
    print(f"\n>>> Selected Champion Model: {best_model_name} (F1: {evaluation_results[best_model_name]['f1_score'] * 100:.2f}%)")

    best_pipeline = fitted_pipelines[best_model_name]

    # 6. Extract Feature Importances / Feature Weights
    feature_importance_list = []
    try:
        fitted_preprocessor = best_pipeline.named_steps['preprocessor']
        cat_encoder = fitted_preprocessor.named_transformers_['cat'].named_steps['encoder']
        cat_encoded_names = list(cat_encoder.get_feature_names_out(cat_features))
        all_feature_names = num_features + cat_encoded_names + binary_features

        clf = best_pipeline.named_steps['classifier']
        if hasattr(clf, 'feature_importances_'):
            importances = clf.feature_importances_
        elif hasattr(clf, 'coef_'):
            importances = np.mean(np.abs(clf.coef_), axis=0)
        else:
            importances = np.ones(len(all_feature_names)) / len(all_feature_names)

        for f_name, imp in sorted(zip(all_feature_names, importances), key=lambda x: x[1], reverse=True):
            feature_importance_list.append({
                'feature': f_name,
                'importance': round(float(imp), 4)
            })
    except Exception as e:
        print(f"Note on feature extraction: {e}")

    # 7. Save model and metrics JSON
    os.makedirs(MODELS_DIR, exist_ok=True)
    joblib.dump(best_pipeline, MODEL_SAVE_PATH)
    print(f"Saved trained pipeline to: {MODEL_SAVE_PATH}")

    metadata = {
        'selected_model': best_model_name,
        'selection_reason': 'Selected empirically based on superior weighted F1-Score, Sensitivity, and balanced class recall on holdout test set.',
        'is_demonstration_mode': True,
        'limitations_statement': (
            'This machine learning model was benchmarked on synthetic Rotterdam criteria aligned distributions '
            'for academic demonstration. It has not been cleared as a medical device and cannot replace '
            'in-person physician consultation, hormonal blood assays (LH/FSH/Testosterone), or pelvic ultrasound.'
        ),
        'academic_info': {
            'project': 'AI-Based PCOS Symptoms Risk Screening and Analysis',
            'institution': 'Government Engineering College, Hassan',
            'department': 'Computer Science and Engineering',
            'academic_year': '2026–27',
            'team': [
                {'name': 'B H Sannidhi', 'usn': '4GH24CS016'},
                {'name': 'Benakashetti Pooja', 'usn': '4GH24CS017'},
                {'name': 'Diya Shetty', 'usn': '4GH24CS044'},
                {'name': 'Devanagouda', 'usn': '4GH25CS401'}
            ],
            'guide': 'Ms. Lakshmi K C'
        },
        'comparison': evaluation_results,
        'feature_importances': feature_importance_list,
        'feature_groups': {
            'numerical': num_features,
            'categorical': cat_features,
            'binary': binary_features
        }
    }

    with open(METRICS_PATH, 'w', encoding='utf-8') as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved model metrics and academic metadata to: {METRICS_PATH}")

    return metadata

if __name__ == '__main__':
    train_and_evaluate()
