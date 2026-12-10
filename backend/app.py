"""
app.py
------
Flask REST API for PCOSense AI.
Academic Mini-Project: AI-Based PCOS Symptoms Risk Screening and Analysis
GEC Hassan — Department of Computer Science & Engineering (2026-27)
"""

import os
from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database.db import init_db
from routes.screening import screening_bp
from routes.dashboard import dashboard_bp
from routes.feedback import feedback_bp
from routes.ml_info import ml_info_bp
from routes.auth import auth_bp
from routes.reports import reports_bp
from routes.wellness import wellness_bp

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Enable CORS for all API routes (supports both localhost and 127.0.0.1 Vite origins)
    default_origins = 'http://localhost:5173,http://127.0.0.1:5173'
    cors_origins = [o.strip() for o in os.environ.get('CORS_ORIGINS', default_origins).split(',') if o.strip()]
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=True,
        allow_headers=['Content-Type', 'Authorization'],
        methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
    )

    # Initialize database tables
    with app.app_context():
        init_db()

    # Register API blueprints
    app.register_blueprint(screening_bp, url_prefix='/api')
    app.register_blueprint(dashboard_bp, url_prefix='/api')
    app.register_blueprint(feedback_bp, url_prefix='/api')
    app.register_blueprint(ml_info_bp, url_prefix='/api')
    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(reports_bp, url_prefix='/api')
    app.register_blueprint(wellness_bp, url_prefix='/api')

    # Health check endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'PCOSense AI Backend API',
            'version': '1.0.0',
            'academic_project': {
                'title': 'AI-Based PCOS Symptoms Risk Screening and Analysis',
                'year': '2026–27',
                'institution': 'Government Engineering College, Hassan',
                'department': 'Computer Science and Engineering'
            }
        }), 200

    # Global Error Handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Resource not found', 'status_code': 404}), 404

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({'error': 'Bad request', 'status_code': 400}), 400

    @app.errorhandler(500)
    def internal_server_error(error):
        return jsonify({'error': 'Internal server error occurred', 'status_code': 500}), 500

    return app

app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"Starting PCOSense AI Backend on http://127.0.0.1:{port}")
    app.run(host='127.0.0.1', port=port, debug=True)
