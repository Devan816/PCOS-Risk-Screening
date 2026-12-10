"""
auth.py
-------
Authentication and Role-Based Access Control (RBAC) utilities for PCOSense AI.
Academic Mini-Project: AI-Based PCOS Symptoms Risk Screening and Analysis
GEC Hassan, Dept. of CSE (2026-27)
"""

import hmac
import hashlib
import base64
import json
import time
from functools import wraps
from flask import request, jsonify, g, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from database.db import get_user_by_id

def _b64url_encode(data: bytes) -> str:
    """Encode bytes to base64url string without padding."""
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def _b64url_decode(data_str: str) -> bytes:
    """Decode base64url string with padding restoration."""
    padding = 4 - (len(data_str) % 4)
    if padding and padding != 4:
        data_str += '=' * padding
    return base64.urlsafe_b64decode(data_str.encode('utf-8'))

def generate_token(user_id: int, role: str, email: str, expires_in_hours: int = 24) -> str:
    """
    Generate an RFC 7519 compliant JSON Web Token (JWT) using HMAC-SHA256.
    Zero external dependencies, cryptographically secure.
    """
    secret = current_app.config.get('SECRET_KEY', 'development-only-change-me-before-deployment').encode('utf-8')
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    payload = {
        "sub": user_id,
        "role": role,
        "email": email,
        "iat": now,
        "exp": now + (expires_in_hours * 3600)
    }

    header_b64 = _b64url_encode(json.dumps(header, separators=(',', ':')).encode('utf-8'))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(',', ':')).encode('utf-8'))
    signing_input = f"{header_b64}.{payload_b64}".encode('utf-8')

    signature = hmac.new(secret, signing_input, hashlib.sha256).digest()
    sig_b64 = _b64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{sig_b64}"

def decode_token(token: str) -> dict:
    """
    Verify signature and expiry of a JWT token and return its payload.
    Raises ValueError on invalid token or expiration.
    """
    secret = current_app.config.get('SECRET_KEY', 'development-only-change-me-before-deployment').encode('utf-8')
    parts = token.split('.')
    if len(parts) != 3:
        raise ValueError("Malformed token format")

    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode('utf-8')
    expected_sig = hmac.new(secret, signing_input, hashlib.sha256).digest()

    try:
        actual_sig = _b64url_decode(sig_b64)
    except Exception:
        raise ValueError("Invalid signature encoding")

    if not hmac.compare_digest(expected_sig, actual_sig):
        raise ValueError("Invalid token signature")

    try:
        payload_bytes = _b64url_decode(payload_b64)
        payload = json.loads(payload_bytes.decode('utf-8'))
    except Exception:
        raise ValueError("Invalid token payload")

    if payload.get('exp', 0) < time.time():
        raise ValueError("Token has expired. Please log in again.")

    return payload

def hash_password(password: str) -> str:
    """Securely hash password using Werkzeug's modern scrypt/pbkdf2."""
    return generate_password_hash(password)

def verify_password(password_hash: str, password: str) -> bool:
    """Verify plain password against stored hash safely."""
    if not password_hash or not isinstance(password_hash, str) or not password:
        return False
    try:
        return check_password_hash(password_hash, password)
    except Exception:
        return False

def get_auth_token_from_header() -> str:
    """Extract Bearer token from Authorization HTTP header."""
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        return auth_header[7:].strip()
    return ''

def token_required(f):
    """Decorator ensuring a valid authenticated user session."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = get_auth_token_from_header()
        if not token:
            return jsonify({'error': 'Authentication token is required', 'code': 'TOKEN_MISSING'}), 401

        try:
            payload = decode_token(token)
            user_id = payload.get('sub')
            user = get_user_by_id(user_id)
            if not user:
                return jsonify({'error': 'User account not found', 'code': 'USER_NOT_FOUND'}), 401
            if not user.get('is_active', 1):
                return jsonify({'error': 'This account has been deactivated. Please contact support.', 'code': 'ACCOUNT_DEACTIVATED'}), 403

            g.current_user = user
        except ValueError as e:
            return jsonify({'error': str(e), 'code': 'TOKEN_INVALID'}), 401
        except Exception as e:
            return jsonify({'error': f'Authentication failed: {str(e)}', 'code': 'AUTH_FAILED'}), 401

        return f(*args, **kwargs)
    return decorated

def optional_token(f):
    """Decorator attaching user context if valid token provided; allows anonymous otherwise."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = get_auth_token_from_header()
        g.current_user = None
        if token:
            try:
                payload = decode_token(token)
                user = get_user_by_id(payload.get('sub'))
                if user and user.get('is_active', 1):
                    g.current_user = user
            except Exception:
                # Discard invalid token and proceed anonymously
                g.current_user = None
        return f(*args, **kwargs)
    return decorated

def admin_required(f):
    """Decorator requiring an active administrator account."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = get_auth_token_from_header()
        if not token:
            return jsonify({'error': 'Admin authorization token required', 'code': 'TOKEN_MISSING'}), 401

        try:
            payload = decode_token(token)
            user = get_user_by_id(payload.get('sub'))
            if not user:
                return jsonify({'error': 'User account not found', 'code': 'USER_NOT_FOUND'}), 401
            if not user.get('is_active', 1):
                return jsonify({'error': 'Account deactivated', 'code': 'ACCOUNT_DEACTIVATED'}), 403
            if user.get('role') != 'admin':
                return jsonify({'error': 'Administrator privileges required for this resource', 'code': 'FORBIDDEN'}), 403

            g.current_user = user
        except ValueError as e:
            return jsonify({'error': str(e), 'code': 'TOKEN_INVALID'}), 401
        except Exception as e:
            return jsonify({'error': f'Authentication failed: {str(e)}', 'code': 'AUTH_FAILED'}), 401

        return f(*args, **kwargs)
    return decorated
