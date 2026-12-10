import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'development-only-change-me-before-deployment')
    DATABASE_PATH = os.path.join(BASE_DIR, 'database', 'pcos_screening.db')
    MODEL_PATH = os.path.join(BASE_DIR, 'models', 'pcos_classifier.joblib')
    METRICS_PATH = os.path.join(BASE_DIR, 'ml', 'model_metrics.json')
    DEMO_MODE = True  # Clearly labels demonstration mode as requested
    CORS_HEADERS = 'Content-Type'
