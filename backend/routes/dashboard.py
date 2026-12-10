import io
import csv
from flask import Blueprint, jsonify, request, g, Response
from database.db import (
    get_public_dashboard_summary, get_all_screenings, clear_all_screenings,
    clear_user_screenings, delete_screening,
    save_cycle_log, get_user_cycle_logs, delete_cycle_log,
    get_admin_dashboard_metrics, get_user_dashboard_summary,
    get_admin_users_list, update_user_status,
    get_audit_logs, record_audit_log,
    get_all_feedback, get_educational_resources, add_educational_resource,
    get_user_health_reports, get_user_mood_records, get_user_yoga_activities,
    get_food_preferences, get_user_sleep_records
)
from utils.auth import token_required, admin_required, optional_token

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/dashboard', methods=['GET'])
@token_required
def get_dashboard():
    """Returns aggregated summary data for authenticated display."""
    try:
        summary = get_public_dashboard_summary()
        return jsonify({
            'status': 'success',
            'summary': summary
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to retrieve dashboard data: {str(e)}'}), 500

@dashboard_bp.route('/user/dashboard', methods=['GET'])
@token_required
def get_user_dashboard():
    """Returns private personalized dashboard summary for the authenticated user."""
    try:
        uid = g.current_user['id']
        data = get_user_dashboard_summary(uid)
        reports = get_user_health_reports(uid, limit=5)
        moods = get_user_mood_records(uid, limit=5)
        yoga = get_user_yoga_activities(uid, limit=5)
        sleeps = get_user_sleep_records(uid, limit=5)
        food_prefs = get_food_preferences(uid)

        data['latest_report'] = reports[0] if reports else None
        data['total_reports'] = len(reports)
        data['latest_mood'] = moods[0] if moods else None
        data['recent_yoga'] = yoga
        data['recent_sleep'] = sleeps
        data['food_preferences'] = food_prefs

        return jsonify({
            'status': 'success',
            'dashboard': data
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to load user dashboard: {str(e)}'}), 500

@dashboard_bp.route('/history', methods=['GET'])
@token_required
def get_history():
    """
    Returns list of screening records strictly for the authenticated user.
    Requires authentication.
    """
    try:
        screenings = get_all_screenings(limit=100, user_id=g.current_user['id'])
        return jsonify({
            'status': 'success',
            'screenings': screenings,
            'total': len(screenings)
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to retrieve screening history: {str(e)}'}), 500

@dashboard_bp.route('/history/<int:screening_id>', methods=['DELETE'])
@token_required
def delete_single_screening(screening_id):
    """Deletes a single screening record owned by the authenticated user (or admin)."""
    try:
        is_admin = g.current_user.get('role') == 'admin'
        success = delete_screening(
            screening_id=screening_id,
            user_id=g.current_user['id'] if not is_admin else None,
            is_admin=is_admin
        )
        if not success:
            return jsonify({'error': 'Record not found or unauthorized to delete'}), 404

        if is_admin:
            record_audit_log(
                admin_id=g.current_user['id'],
                admin_email=g.current_user['email'],
                action='DELETE_SCREENING_RECORD',
                target_resource=f'screening:{screening_id}',
                details=f'Admin deleted screening ID {screening_id}',
                ip_address=request.remote_addr
            )

        return jsonify({
            'status': 'success',
            'message': 'Screening record deleted successfully.'
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to delete record: {str(e)}'}), 500

@dashboard_bp.route('/history', methods=['DELETE'])
@token_required
def delete_history():
    """
    Clears screening records.
    If user, clears ONLY the authenticated user's records (GDPR Right to Erasure).
    If admin with ?scope=all, clears all records globally and records in audit logs.
    """
    try:
        is_admin = g.current_user.get('role') == 'admin'
        scope = request.args.get('scope', 'user')

        if is_admin and scope == 'all':
            clear_all_screenings()
            record_audit_log(
                admin_id=g.current_user['id'],
                admin_email=g.current_user['email'],
                action='GLOBAL_SCREENINGS_PURGE',
                target_resource='screenings',
                details='Admin purged all screening records globally',
                ip_address=request.remote_addr
            )
            message = 'All platform screening records have been cleared.'
        else:
            clear_user_screenings(g.current_user['id'])
            message = 'Your personal screening history has been cleared securely.'

        return jsonify({
            'status': 'success',
            'message': message
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to clear records: {str(e)}'}), 500

# ----------------- Menstrual Cycle & Symptom Tracker -----------------

@dashboard_bp.route('/tracker/cycles', methods=['GET'])
@token_required
def get_cycles():
    logs = get_user_cycle_logs(g.current_user['id'])
    return jsonify({'status': 'success', 'logs': logs}), 200

@dashboard_bp.route('/tracker/cycles', methods=['POST'])
@token_required
def create_cycle():
    data = request.get_json(silent=True) or {}
    if not data.get('start_date') or not data.get('end_date'):
        return jsonify({'error': 'Start date and end date are required.'}), 400
    if str(data['end_date']) < str(data['start_date']):
        return jsonify({'error': 'End date cannot be before start date.'}), 400
    log_id = save_cycle_log(g.current_user['id'], data)
    return jsonify({'status': 'success', 'id': log_id}), 201

@dashboard_bp.route('/tracker/cycles/<int:log_id>', methods=['DELETE'])
@token_required
def remove_cycle(log_id):
    deleted = delete_cycle_log(log_id, g.current_user['id'])
    if not deleted:
        return jsonify({'error': 'Tracker record not found.'}), 404
    return jsonify({'status': 'success', 'message': 'Tracker record deleted.'}), 200

# ----------------- Admin Management & Analytics -----------------

@dashboard_bp.route('/admin/dashboard', methods=['GET'])
@admin_required
def get_admin_dashboard():
    """Returns comprehensive anonymized platform metrics for administrator portal."""
    try:
        metrics = get_admin_dashboard_metrics()
        return jsonify({'status': 'success', 'metrics': metrics}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to load admin metrics: {str(e)}'}), 500

@dashboard_bp.route('/admin/users', methods=['GET'])
@admin_required
def get_admin_users():
    """List registered users with account creation date and screening counts (no medical answers)."""
    try:
        users = get_admin_users_list(limit=100)
        return jsonify({'status': 'success', 'users': users}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to load users list: {str(e)}'}), 500

@dashboard_bp.route('/admin/users/<int:user_id>/status', methods=['PUT'])
@admin_required
def toggle_user_status(user_id):
    """Activate or deactivate user account with audit logging."""
    data = request.get_json(silent=True) or {}
    is_active = data.get('is_active', True)
    try:
        update_user_status(user_id, is_active)
        action_name = 'ACTIVATE_USER' if is_active else 'DEACTIVATE_USER'
        record_audit_log(
            admin_id=g.current_user['id'],
            admin_email=g.current_user['email'],
            action=action_name,
            target_resource=f'user:{user_id}',
            details=f'Account status set to active={is_active}',
            ip_address=request.remote_addr
        )
        return jsonify({
            'status': 'success',
            'message': f"User account {'activated' if is_active else 'deactivated'} successfully."
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to update user status: {str(e)}'}), 500

@dashboard_bp.route('/admin/audit-logs', methods=['GET'])
@admin_required
def get_admin_audit_logs():
    """Inspect sensitive admin actions recorded in audit logs."""
    try:
        logs = get_audit_logs(limit=100)
        return jsonify({'status': 'success', 'logs': logs}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to load audit logs: {str(e)}'}), 500

@dashboard_bp.route('/admin/feedback', methods=['GET'])
@admin_required
def get_admin_feedback():
    """Review user feedback and satisfaction ratings."""
    try:
        items = get_all_feedback()
        return jsonify({'status': 'success', 'feedback': items}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to load feedback: {str(e)}'}), 500

@dashboard_bp.route('/admin/export-analytics', methods=['GET'])
@admin_required
def export_aggregate_analytics():
    """
    Exports permitted aggregate analytics to CSV (no individual PII).
    Audited on execution.
    """
    try:
        metrics = get_admin_dashboard_metrics()
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Summary Section
        writer.writerow(['PCOSense AI — Anonymized Platform Analytics Summary'])
        writer.writerow(['Export Date (UTC)', metrics.get('export_timestamp', '')])
        writer.writerow(['Total Registered Users', metrics.get('total_users', 0)])
        writer.writerow(['Total Screening Sessions', metrics.get('total_screenings', 0)])
        writer.writerow(['Total Menstrual Cycle Logs', metrics.get('total_cycles_logged', 0)])
        writer.writerow(['Average Feedback Rating (1-5)', metrics.get('avg_feedback_rating', 0.0)])
        writer.writerow(['Total Feedback Submissions', metrics.get('total_feedback', 0)])
        writer.writerow([])
        
        # Risk Distribution Section
        writer.writerow(['Risk Category', 'Count'])
        for cat, count in (metrics.get('risk_distribution') or {}).items():
            writer.writerow([cat, count])
        writer.writerow([])
        
        # Symptom Frequencies Section
        writer.writerow(['Anonymized Symptom', 'Report Frequency'])
        for sym, count in (metrics.get('symptom_counts') or {}).items():
            writer.writerow([sym, count])
            
        csv_data = output.getvalue()
        output.close()

        record_audit_log(
            admin_id=g.current_user['id'],
            admin_email=g.current_user['email'],
            action='EXPORT_ANONYMIZED_ANALYTICS',
            target_resource='analytics_csv',
            details='Exported aggregate analytics report as CSV',
            ip_address=request.remote_addr
        )

        return Response(
            csv_data,
            mimetype='text/csv',
            headers={'Content-Disposition': 'attachment; filename=pcosense_analytics_aggregate.csv'}
        )
    except Exception as e:
        return jsonify({'error': f'Failed to generate export: {str(e)}'}), 500

# ----------------- Educational Resources -----------------

@dashboard_bp.route('/education', methods=['GET'])
def get_education():
    """Retrieve educational articles, supporting optional language filter."""
    lang = request.args.get('lang')
    try:
        articles = get_educational_resources(language=lang)
        return jsonify({'status': 'success', 'articles': articles}), 200
    except Exception as e:
        return jsonify({'error': f'Failed to load educational content: {str(e)}'}), 500

@dashboard_bp.route('/admin/education', methods=['POST'])
@admin_required
def create_education():
    """Publish a new educational article."""
    data = request.get_json(silent=True) or {}
    title = str(data.get('title', '')).strip()
    category = str(data.get('category', 'General Guidance')).strip()
    summary = str(data.get('summary', '')).strip()
    content = str(data.get('content', '')).strip()
    language = str(data.get('language', 'en')).strip().lower()

    if not title or not content:
        return jsonify({'error': 'Title and content are required.'}), 400

    try:
        art_id = add_educational_resource(title, category, summary, content, language)
        record_audit_log(
            admin_id=g.current_user['id'],
            admin_email=g.current_user['email'],
            action='PUBLISH_EDUCATIONAL_ARTICLE',
            target_resource=f'article:{art_id}',
            details=f"Published '{title}' ({language})",
            ip_address=request.remote_addr
        )
        return jsonify({'status': 'success', 'id': art_id, 'message': 'Article published successfully.'}), 201
    except Exception as e:
        return jsonify({'error': f'Failed to publish article: {str(e)}'}), 500
