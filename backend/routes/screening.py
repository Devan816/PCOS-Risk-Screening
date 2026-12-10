from flask import Blueprint, request, jsonify, g
from utils.helpers import validate_screening_payload, generate_session_id, calculate_bmi, get_bmi_category
from ml.predictor import predict_pcos_risk
from database.db import save_screening, get_screening_by_id
from utils.auth import token_required

screening_bp = Blueprint('screening', __name__)

@screening_bp.route('/screening', methods=['POST'])
@token_required
def handle_screening():
    """
    Submits questionnaire answers, runs ML model prediction,
    persists record to SQLite linked to the authenticated user,
    and returns screening result. Strictly requires authentication.
    """
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Missing JSON request body'}), 400

    # Validate input
    is_valid, error_msg = validate_screening_payload(data)
    if not is_valid:
        return jsonify({'error': error_msg}), 400

    # Auto-calculate BMI
    bmi = calculate_bmi(data['height_cm'], data['weight_kg'])
    data['bmi'] = bmi
    bmi_info = get_bmi_category(bmi)

    # Generate session ID
    session_id = generate_session_id()
    data['session_id'] = session_id

    # Run ML prediction
    try:
        ml_result = predict_pcos_risk(data)
    except Exception as e:
        return jsonify({'error': f'Prediction engine error: {str(e)}'}), 500

    # Append BMI info to ML result for frontend rendering
    ml_result['bmi_info'] = bmi_info
    data['result'] = ml_result

    # Save to SQLite database linked to authenticated user
    try:
        screening_id = save_screening(data, user_id=g.current_user['id'])
    except Exception as e:
        return jsonify({'error': f'Database save error: {str(e)}'}), 500

    return jsonify({
        'status': 'success',
        'id': screening_id,
        'session_id': session_id,
        'data': {
            'age': data['age'],
            'height_cm': data['height_cm'],
            'weight_kg': data['weight_kg'],
            'bmi': data['bmi'],
            'bmi_category': bmi_info['category'],
            'family_history': data['family_history'],
            'cycle_regularity': data['cycle_regularity'],
            'cycle_length': data['cycle_length'],
            'period_duration': data['period_duration'],
            'missed_periods': data['missed_periods'],
            'symptoms': data.get('symptoms', []),
            'prior_diagnosis': data['prior_diagnosis'],
            'hormonal_medication': data['hormonal_medication'],
            'notes': data.get('notes', '')
        },
        'result': ml_result
    }), 201

@screening_bp.route('/screening/<identifier>', methods=['GET'])
@token_required
def get_screening(identifier):
    """
    Fetches a saved screening by internal ID or session_id.
    Strictly verifies ownership so users can only access their own screenings.
    """
    current_user = g.current_user
    is_admin = bool(current_user and current_user.get('role') == 'admin')
    data = get_screening_by_id(
        identifier,
        user_id=current_user['id'] if not is_admin else None,
        is_admin=is_admin
    )
    if not data:
        return jsonify({'error': 'Screening record not found or access denied'}), 404

    bmi_info = get_bmi_category(data['bmi'])
    data['bmi_info'] = bmi_info

    return jsonify({
        'status': 'success',
        'screening': data
    }), 200
