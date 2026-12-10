from flask import Blueprint, request, jsonify, g
from database.db import save_feedback
from utils.auth import token_required

feedback_bp = Blueprint('feedback', __name__)

@feedback_bp.route('/feedback', methods=['POST'])
@token_required
def handle_feedback():
    """Accepts user feedback associated with the authenticated user."""
    data = request.get_json(silent=True) or {}
    rating = data.get('rating')
    category = data.get('category', 'General Feedback')
    message = str(data.get('message', '')).strip()

    if not rating or not isinstance(rating, int) or rating < 1 or rating > 5:
        return jsonify({'error': 'Rating must be an integer between 1 and 5.'}), 400

    if not message:
        return jsonify({'error': 'Message content cannot be empty.'}), 400

    user_id = g.current_user['id'] if g.current_user else None

    try:
        feedback_id = save_feedback(rating, category, message, user_id=user_id)
        return jsonify({
            'status': 'success',
            'id': feedback_id,
            'message': 'Thank you! Your feedback has been recorded successfully.'
        }), 201
    except Exception as e:
        return jsonify({'error': f'Failed to record feedback: {str(e)}'}), 500
