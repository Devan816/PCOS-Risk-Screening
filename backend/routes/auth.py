"""
auth.py
-------
Flask authentication routes for user registration, user login, admin login,
profile updates, and secure password reset flow.
Academic Mini-Project: AI-Based PCOS Symptoms Risk Screening and Analysis
GEC Hassan, Dept. of CSE (2026-27)
"""

import re
import secrets
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify, g
from utils.auth import (
    generate_token, hash_password, verify_password,
    token_required, admin_required
)
from database.db import (
    create_user, get_user_by_email, get_user_by_id,
    update_user_profile, update_user_password, update_user_last_login,
    create_password_reset, get_password_reset, mark_password_reset_used,
    record_audit_log, upsert_user_profile, get_user_profile,
    upsert_food_preferences
)

auth_bp = Blueprint('auth', __name__)

EMAIL_REGEX = re.compile(r'^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$')

@auth_bp.route('/auth/register', methods=['POST'])
def register():
    """Register a new user account."""
    data = request.get_json(silent=True) or {}
    display_name = str(data.get('display_name', '')).strip()
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))
    confirm_password = str(data.get('confirm_password', ''))
    raw_lang = str(data.get('preferred_language', 'en')).strip().lower()
    preferred_language = raw_lang.split('-')[0] if raw_lang else 'en'
    mobile_number = str(data.get('mobile_number', '')).strip()
    raw_age = data.get('age')
    health_notes = str(data.get('health_notes', '')).strip()
    dietary_preference = str(data.get('dietary_preference', 'Vegetarian')).strip() or 'Vegetarian'
    allergies = str(data.get('allergies', '')).strip()
    privacy_consent = data.get('privacy_consent', True)

    if preferred_language not in ['en', 'hi', 'kn', 'ta', 'te', 'ml']:
        preferred_language = 'en'

    if not display_name or len(display_name) < 2:
        return jsonify({'error': 'Please enter a valid display name (at least 2 characters)'}), 400

    if not email or not EMAIL_REGEX.match(email):
        return jsonify({'error': 'Please enter a valid email address'}), 400

    if mobile_number:
        digits = re.sub(r'\D', '', mobile_number)
        if len(digits) < 10 or len(digits) > 15:
            return jsonify({'error': 'Please enter a valid 10 to 15 digit mobile number'}), 400

    parsed_age = None
    if raw_age not in (None, ''):
        try:
            parsed_age = int(raw_age)
            if parsed_age < 12 or parsed_age > 100:
                return jsonify({'error': 'Age must be between 12 and 100 years'}), 400
        except (ValueError, TypeError):
            return jsonify({'error': 'Age must be a valid number'}), 400

    if privacy_consent is False:
        return jsonify({'error': 'Consent to the privacy policy is required to register'}), 400

    if not password or len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters long'}), 400

    if password != confirm_password:
        return jsonify({'error': 'Password and confirmation password do not match'}), 400

    existing_user = get_user_by_email(email)
    if existing_user:
        return jsonify({'error': 'An account with this email already exists'}), 409

    pwd_hash = hash_password(password)
    user_id = create_user(
        display_name=display_name,
        email=email,
        password_hash=pwd_hash,
        role='user',
        preferred_language=preferred_language
    )

    if not user_id:
        if get_user_by_email(email):
            return jsonify({'error': 'An account with this email already exists'}), 409
        return jsonify({'error': 'Registration failed. Please try again later.'}), 500

    profile = upsert_user_profile(
        user_id=user_id,
        mobile_number=mobile_number,
        age=parsed_age,
        health_notes=health_notes,
        dietary_preference=dietary_preference,
        allergies=allergies,
        privacy_consent=1
    )
    if dietary_preference or allergies:
        allergy_list = [a.strip() for a in allergies.split(',') if a.strip()] if allergies else []
        upsert_food_preferences(user_id=user_id, dietary_preference=dietary_preference, allergies=allergy_list)

    update_user_last_login(user_id)
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'Registration succeeded but user profile could not be loaded.'}), 500
    user['profile'] = profile

    token = generate_token(user_id=user['id'], role=user['role'], email=user['email'])

    return jsonify({
        'message': 'Account created successfully',
        'token': token,
        'user': user
    }), 201

@auth_bp.route('/auth/login', methods=['POST'])
def login():
    """Standard user authentication."""
    data = request.get_json(silent=True) or {}
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    user = get_user_by_email(email)
    if not user or not verify_password(user['password_hash'], password):
        return jsonify({'error': 'Invalid email or password'}), 401

    if not user.get('is_active', 1):
        return jsonify({'error': 'This account has been deactivated. Please contact support.'}), 403

    update_user_last_login(user['id'])
    token = generate_token(user_id=user['id'], role=user['role'], email=user['email'])

    safe_user = {
        'id': user['id'],
        'display_name': user['display_name'],
        'email': user['email'],
        'role': user['role'],
        'preferred_language': user.get('preferred_language', 'en'),
        'created_at': user['created_at'],
        'last_login': user.get('last_login')
    }

    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': safe_user
    }), 200

@auth_bp.route('/auth/admin-login', methods=['POST'])
def admin_login():
    """
    Dedicated admin portal authentication.
    Strictly verifies role == 'admin' on backend and records in audit logs.
    """
    data = request.get_json(silent=True) or {}
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))

    if not email or not password:
        return jsonify({'error': 'Admin email and password are required'}), 400

    user = get_user_by_email(email)
    if not user or not verify_password(user['password_hash'], password):
        return jsonify({'error': 'Invalid administrator credentials'}), 401

    if user.get('role') != 'admin':
        # Log unauthorized attempt
        record_audit_log(
            admin_id=None,
            admin_email=email,
            action='UNAUTHORIZED_ADMIN_LOGIN_ATTEMPT',
            target_resource='admin_portal',
            details='Non-admin user attempted admin login',
            ip_address=request.remote_addr
        )
        return jsonify({'error': 'Access denied. Account does not have administrator privileges.'}), 403

    if not user.get('is_active', 1):
        return jsonify({'error': 'Administrator account is currently deactivated.'}), 403

    update_user_last_login(user['id'])
    token = generate_token(user_id=user['id'], role='admin', email=user['email'])

    # Record successful admin login
    record_audit_log(
        admin_id=user['id'],
        admin_email=user['email'],
        action='ADMIN_LOGIN_SUCCESS',
        target_resource='admin_portal',
        details='Successful administrator authentication',
        ip_address=request.remote_addr
    )

    safe_user = {
        'id': user['id'],
        'display_name': user['display_name'],
        'email': user['email'],
        'role': 'admin',
        'preferred_language': user.get('preferred_language', 'en'),
        'created_at': user['created_at'],
        'last_login': user.get('last_login')
    }

    return jsonify({
        'message': 'Admin authentication successful',
        'token': token,
        'user': safe_user
    }), 200

@auth_bp.route('/auth/me', methods=['GET'])
@token_required
def get_current_user():
    """Retrieve currently authenticated user profile and extended health preferences."""
    user = dict(g.current_user)
    user['profile'] = get_user_profile(user['id'])
    return jsonify({
        'user': user
    }), 200

@auth_bp.route('/auth/profile', methods=['PUT'])
@token_required
def update_profile():
    """Update profile preferences and optional health profile fields."""
    data = request.get_json(silent=True) or {}
    display_name = str(data.get('display_name', g.current_user['display_name'])).strip()
    raw_lang = str(data.get('preferred_language', g.current_user['preferred_language'])).strip().lower()
    preferred_language = raw_lang.split('-')[0] if raw_lang else 'en'

    if preferred_language not in ['en', 'hi', 'kn', 'ta', 'te', 'ml']:
        preferred_language = 'en'

    if not display_name or len(display_name) < 2:
        return jsonify({'error': 'Display name must be at least 2 characters'}), 400

    mobile_number = data.get('mobile_number')
    if mobile_number is not None and str(mobile_number).strip():
        digits = re.sub(r'\D', '', str(mobile_number))
        if len(digits) < 10 or len(digits) > 15:
            return jsonify({'error': 'Please enter a valid 10 to 15 digit mobile number'}), 400

    age = data.get('age')
    if age not in (None, ''):
        try:
            age_val = int(age)
            if age_val < 12 or age_val > 100:
                return jsonify({'error': 'Age must be between 12 and 100 years'}), 400
        except (ValueError, TypeError):
            return jsonify({'error': 'Age must be a valid number'}), 400

    update_user_profile(g.current_user['id'], display_name, preferred_language)
    existing_profile = get_user_profile(g.current_user['id']) or {}
    profile = upsert_user_profile(
        user_id=g.current_user['id'],
        mobile_number=str(mobile_number).strip() if mobile_number is not None else existing_profile.get('mobile_number'),
        age=age if age not in (None, '') else existing_profile.get('age'),
        health_notes=data.get('health_notes', existing_profile.get('health_notes', '')),
        dietary_preference=data.get('dietary_preference', existing_profile.get('dietary_preference', 'Vegetarian')),
        allergies=data.get('allergies', existing_profile.get('allergies', '')),
        water_goal_glasses=data.get('water_goal_glasses', existing_profile.get('water_goal_glasses', 8)),
    )
    updated_user = get_user_by_id(g.current_user['id'])
    updated_user['profile'] = profile

    return jsonify({
        'message': 'Profile updated successfully',
        'user': updated_user
    }), 200

@auth_bp.route('/auth/change-password', methods=['PUT'])
@token_required
def change_password():
    """Change password for authenticated user."""
    data = request.get_json(silent=True) or {}
    current_password = str(data.get('current_password', ''))
    new_password = str(data.get('new_password', ''))
    confirm_new_password = str(data.get('confirm_new_password', ''))

    user = get_user_by_email(g.current_user['email'])
    if not verify_password(user['password_hash'], current_password):
        return jsonify({'error': 'Current password does not match'}), 400

    if len(new_password) < 8:
        return jsonify({'error': 'New password must be at least 8 characters'}), 400

    if new_password != confirm_new_password:
        return jsonify({'error': 'New password and confirmation do not match'}), 400

    new_hash = hash_password(new_password)
    update_user_password(user['id'], new_hash)

    return jsonify({'message': 'Password changed successfully'}), 200

@auth_bp.route('/auth/forgot-password', methods=['POST'])
def forgot_password():
    """
    Generate password reset token for forgot password request.
    In demo / academic mode, returns the token and reset link instructions.
    """
    data = request.get_json(silent=True) or {}
    email = str(data.get('email', '')).strip().lower()

    if not email:
        return jsonify({'error': 'Email is required'}), 400

    user = get_user_by_email(email)
    if not user:
        # Return generic message to avoid email enumeration
        return jsonify({
            'message': 'If an account exists with this email, a reset token has been generated.',
            'reset_token': None
        }), 200

    token = secrets.token_urlsafe(32)
    expires_at = (datetime.utcnow() + timedelta(hours=1)).strftime('%Y-%m-%d %H:%M:%S')
    create_password_reset(user['id'], token, expires_at)

    return jsonify({
        'message': 'Password reset token generated successfully. Valid for 1 hour.',
        'reset_token': token,
        'expires_at': expires_at,
        'email': user['email']
    }), 200

@auth_bp.route('/auth/reset-password', methods=['POST'])
def reset_password():
    """Reset password using generated token."""
    data = request.get_json(silent=True) or {}
    token = str(data.get('reset_token', '')).strip()
    new_password = str(data.get('new_password', ''))
    confirm_password = str(data.get('confirm_password', ''))

    if not token:
        return jsonify({'error': 'Reset token is required'}), 400

    if len(new_password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400

    if new_password != confirm_password:
        return jsonify({'error': 'Passwords do not match'}), 400

    reset_record = get_password_reset(token)
    if not reset_record:
        return jsonify({'error': 'Reset token is invalid or has expired'}), 400

    new_hash = hash_password(new_password)
    update_user_password(reset_record['user_id'], new_hash)
    mark_password_reset_used(reset_record['id'])

    return jsonify({'message': 'Password has been reset successfully. You may now log in.'}), 200

@auth_bp.route('/auth/logout', methods=['POST'])
def logout():
    """Client-side token invalidation confirmation."""
    return jsonify({'message': 'Logged out successfully'}), 200
