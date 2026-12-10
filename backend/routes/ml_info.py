from flask import Blueprint, jsonify
from ml.predictor import get_metrics

ml_info_bp = Blueprint('ml_info', __name__)

@ml_info_bp.route('/ml-info', methods=['GET'])
def get_ml_info():
    """Returns model metrics, evaluation comparison, and demonstration mode disclosures."""
    try:
        metrics = get_metrics()
        return jsonify({
            'status': 'success',
            'metadata': metrics
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to retrieve ML metadata: {str(e)}'}), 500
