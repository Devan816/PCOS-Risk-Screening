import sqlite3
import os
import json
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'database', 'pcos_screening.db')
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), 'schema.sql')

def get_db_connection():
    """Return a new database connection with row factory configured."""
    conn = sqlite3.connect(DB_PATH, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    """Initialize database tables from schema.sql and perform migrations and seeding."""
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = get_db_connection()
    cursor = conn.cursor()

    # Migration: feedback table predates authenticated user association.
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='feedback';")
    if cursor.fetchone():
        cursor.execute("PRAGMA table_info(feedback);")
        feedback_columns = [col['name'] for col in cursor.fetchall()]
        if 'user_id' not in feedback_columns:
            cursor.execute("ALTER TABLE feedback ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL")
            conn.commit()

    # Pre-migration: check if screenings table already exists without user_id
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='screenings';")
    if cursor.fetchone():
        cursor.execute("PRAGMA table_info(screenings);")
        columns = [col['name'] for col in cursor.fetchall()]
        if 'user_id' not in columns:
            cursor.execute("ALTER TABLE screenings ADD COLUMN user_id INTEGER REFERENCES users(id);")
            conn.commit()

    # Execute base schema
    with open(SCHEMA_PATH, 'r', encoding='utf-8') as f:
        schema_sql = f.read()
    cursor.executescript(schema_sql)
    conn.commit()

    # Post-migration index
    try:
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_screenings_user_id ON screenings(user_id);")
        conn.commit()
    except Exception:
        pass

    # Seed Default Administrator if not present
    cursor.execute("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    admin_exists = cursor.fetchone()
    if not admin_exists:
        admin_pass = os.environ.get('DEFAULT_ADMIN_PASSWORD', 'Admin@PCOSense2026!')
        admin_hash = generate_password_hash(admin_pass)
        cursor.execute("""
            INSERT INTO users (display_name, email, password_hash, role, is_active, preferred_language)
            VALUES (?, ?, ?, 'admin', 1, 'en')
        """, ('PCOSense Administrator', 'admin@pcosense.ai', admin_hash))
        conn.commit()

    # Seed Demo User for easy evaluation
    cursor.execute("SELECT id FROM users WHERE email = 'demo@pcosense.ai'")
    demo_exists = cursor.fetchone()
    if not demo_exists:
        user_pass = os.environ.get('DEFAULT_USER_PASSWORD', 'User@PCOSense2026!')
        user_hash = generate_password_hash(user_pass)
        cursor.execute("""
            INSERT INTO users (display_name, email, password_hash, role, is_active, preferred_language)
            VALUES (?, ?, ?, 'user', 1, 'en')
        """, ('Demo User', 'demo@pcosense.ai', user_hash))
        conn.commit()

    # Seed initial educational articles if table empty
    cursor.execute("SELECT COUNT(*) as count FROM educational_resources")
    if cursor.fetchone()['count'] == 0:
        articles = [
            (
                "Understanding PCOS: Rotterdam Consensus Criteria",
                "Clinical Fundamentals",
                "Overview of the clinical diagnostic framework established in 2003.",
                "Polycystic Ovary Syndrome (PCOS) is primarily diagnosed according to the Rotterdam Consensus criteria (2003). A clinical diagnosis requires the presence of at least two of the following three features after ruling out secondary etiologies (such as congenital adrenal hyperplasia, thyroid disorders, or hyperprolactinemia):\n\n1. Oligo- or anovulation (irregular or infrequent menstrual periods)\n2. Clinical and/or biochemical signs of hyperandrogenism (excess facial/body hair, persistent acne, or elevated serum free testosterone)\n3. Polycystic ovarian morphology visible on pelvic ultrasonography.\n\nSymptom-based digital screening helps identify potential patterns early, prompting timely professional clinical consultations.",
                "en"
            ),
            (
                "ಪಿಸಿಓಎಸ್ (PCOS) ಕುರಿತು ಅಗತ್ಯ ಮಾಹಿತಿ",
                "ಮೂಲ ಆರೋಗ್ಯ ಮಾಹಿತಿ",
                "ಪಿಸಿಓಎಸ್ ಲಕ್ಷಣಗಳು ಮತ್ತು ರೋಟೆರ್‌ಡ್ಯಾಮ್ ಮಾರ್ಗಸೂಚಿಗಳ ವಿವರಣೆ.",
                "ಪಾಲಿಸಿಸ್ಟಿಕ್ ಓವರಿ ಸಿಂಡ್ರೋಮ್ (PCOS) ಮಹಿಳೆಯರಲ್ಲಿ ಹಾರ್ಮೋನ್ ಏರುಪೇರಿನಿಂದ ಉಂಟಾಗುವ ಒಂದು ಸಾಮಾನ್ಯ ಸ್ಥಿತಿ. ರೋಟೆರ್‌ಡ್ಯಾಮ್ ಮಾನದಂಡಗಳ ಪ್ರಕಾರ ಈ ಕೆಳಗಿನ ಮೂರರಲ್ಲಿ ಕನಿಷ್ಠ ಎರಡು ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದರೆ ವೈದ್ಯಕೀಯ ತಪಾಸಣೆ ಅತ್ಯಗತ್ಯ:\n\n1. ಅನಿಯಮಿತ ಋತುಚಕ್ರ (ತಿಂಗಳ ಮುಟ್ಟು ತಡವಾಗುವುದು ಅಥವಾ ತಪ್ಪಿಹೋಗುವುದು)\n2. ಆಂಡ್ರೋಜನ್ ಹಾರ್ಮೋನ್ ಹೆಚ್ಚಳದ ಲಕ್ಷಣಗಳು (ಮುಖದ ಮೇಲೆ ಅತಿಯಾದ ಕೂದಲು, ಮೊಡವೆ)\n3. ಅಂಡಾಶಯದಲ್ಲಿ ಸಣ್ಣ ಚೀಲಗಳು (ಅಲ್ಟ್ರಾಸೌಂಡ್ ಪರೀಕ್ಷೆಯಲ್ಲಿ ಕಂಡುಬರುವುದು).\n\nಆರೋಗ್ಯಕರ ಆಹಾರ ಪದ್ಧತಿ, ವ್ಯಾಯಾಮ ಮತ್ತು ತಜ್ಞ ವೈದ್ಯರ ಸಲಹೆಯಿಂದ ಇದನ್ನು ಸುಲಭವಾಗಿ ನಿರ್ವಹಿಸಬಹುದು.",
                "kn"
            ),
            (
                "Nutrition and Metabolic Balance in PCOS",
                "Lifestyle & Wellness",
                "Evidence-based dietary strategies for insulin sensitivity.",
                "Up to 70% of individuals with PCOS experience underlying insulin resistance. Eating a low-glycemic index (GI) diet rich in complex fibers, leafy vegetables, lean proteins, and anti-inflammatory healthy fats helps regulate blood glucose and insulin levels. Regular physical activity, such as moderate aerobic exercise combined with strength training, significantly improves metabolic balance and restores ovulatory cycles.",
                "en"
            )
        ]
        cursor.executemany("""
            INSERT INTO educational_resources (title, category, summary, content, language, published)
            VALUES (?, ?, ?, ?, ?, 1)
        """, articles)
        conn.commit()

    conn.close()

# ----------------- User Authentication Operations -----------------

def create_user(display_name, email, password_hash, role='user', preferred_language='en'):
    """Create a new user with hashed password."""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO users (display_name, email, password_hash, role, is_active, preferred_language)
            VALUES (?, ?, ?, ?, 1, ?)
        """, (display_name.strip(), email.strip().lower(), password_hash, role, preferred_language))
        conn.commit()
        return cursor.lastrowid
    except sqlite3.IntegrityError:
        return None
    finally:
        conn.close()

def get_user_by_email(email):
    """Retrieve user record by case-insensitive email."""
    if not email:
        return None
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE LOWER(TRIM(email)) = LOWER(?)", (email.strip(),))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def get_user_by_id(user_id):
    """Retrieve user record by numeric ID."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, display_name, email, role, is_active, preferred_language, created_at, last_login FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def update_user_profile(user_id, display_name, preferred_language):
    """Update profile settings for an existing user."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE users
        SET display_name = ?, preferred_language = ?
        WHERE id = ?
    """, (display_name.strip(), preferred_language, user_id))
    conn.commit()
    conn.close()
    return True

def update_user_password(user_id, new_password_hash):
    """Update user password with new hash."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET password_hash = ? WHERE id = ?", (new_password_hash, user_id))
    conn.commit()
    conn.close()
    return True

def update_user_last_login(user_id):
    """Update timestamp of last successful user login."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()

def update_user_status(user_id, is_active):
    """Admin function to activate or deactivate a user account."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET is_active = ? WHERE id = ?", (1 if is_active else 0, user_id))
    conn.commit()
    conn.close()
    return True

# ----------------- Password Reset Tokens -----------------

def create_password_reset(user_id, token, expires_at):
    """Store password reset token."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO password_resets (user_id, reset_token, expires_at, used)
        VALUES (?, ?, ?, 0)
    """, (user_id, token, expires_at))
    conn.commit()
    conn.close()

def get_password_reset(token):
    """Retrieve valid reset record."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM password_resets
        WHERE reset_token = ? AND used = 0 AND expires_at > datetime('now')
    """, (token,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def mark_password_reset_used(reset_id):
    """Mark reset token as used."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE password_resets SET used = 1 WHERE id = ?", (reset_id,))
    conn.commit()
    conn.close()

# ----------------- Screening Operations -----------------

def save_screening(data, user_id=None):
    """
    Save a new screening and its AI result in a single atomic transaction.
    Optionally associates with a registered user.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO screenings (
                session_id, user_id, age, height_cm, weight_kg, bmi, family_history,
                cycle_regularity, cycle_length, period_duration, missed_periods,
                symptoms, prior_diagnosis, hormonal_medication, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data['session_id'],
            user_id,
            int(data['age']),
            float(data['height_cm']),
            float(data['weight_kg']),
            float(data['bmi']),
            data['family_history'],
            data['cycle_regularity'],
            int(data['cycle_length']),
            int(data['period_duration']),
            data['missed_periods'],
            json.dumps(data.get('symptoms', [])),
            data['prior_diagnosis'],
            data['hormonal_medication'],
            data.get('notes', '')
        ))
        screening_id = cursor.lastrowid

        result = data['result']
        cursor.execute("""
            INSERT INTO screening_results (
                screening_id, risk_category, risk_score, contributing_factors,
                recommendations, model_name, is_demo_mode
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            screening_id,
            result['risk_category'],
            float(result['risk_score']),
            json.dumps(result.get('contributing_factors', [])),
            json.dumps(result.get('recommendations', [])),
            result.get('model_name', 'RandomForestClassifier (Demonstration)'),
            1 if result.get('is_demo_mode', True) else 0
        ))

        conn.commit()
        return screening_id
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()

def get_screening_by_id(identifier, user_id=None, is_admin=False):
    """
    Fetch screening and result data.
    If user_id is provided and not admin, ensures user ownership.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    
    int_id = None
    try:
        int_id = int(identifier)
    except (ValueError, TypeError):
        int_id = None

    if is_admin:
        query = """
            SELECT s.*, r.risk_category, r.risk_score, r.contributing_factors,
                   r.recommendations, r.model_name, r.is_demo_mode, r.created_at AS result_created_at
            FROM screenings s
            JOIN screening_results r ON s.id = r.screening_id
            WHERE (s.id = ? AND ? IS NOT NULL) OR s.session_id = ?
        """
        params = (int_id, int_id, str(identifier))
    elif user_id is not None:
        query = """
            SELECT s.*, r.risk_category, r.risk_score, r.contributing_factors,
                   r.recommendations, r.model_name, r.is_demo_mode, r.created_at AS result_created_at
            FROM screenings s
            JOIN screening_results r ON s.id = r.screening_id
            WHERE ((s.id = ? AND ? IS NOT NULL) OR s.session_id = ?) AND s.user_id = ?
        """
        params = (int_id, int_id, str(identifier), user_id)
    else:
        # Strict security: No unauthenticated guest access to health records
        conn.close()
        return None

    cursor.execute(query, params)
    row = cursor.fetchone()
    conn.close()

    if not row:
        return None

    data = dict(row)
    data['symptoms'] = json.loads(data['symptoms']) if data['symptoms'] else []
    data['contributing_factors'] = json.loads(data['contributing_factors']) if data['contributing_factors'] else []
    data['recommendations'] = json.loads(data['recommendations']) if data['recommendations'] else []
    return data

def get_all_screenings(limit=50, user_id=None):
    """Fetch screenings for a specific user, or recent global screenings if user_id is None."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    if user_id:
        cursor.execute("""
            SELECT s.id, s.session_id, s.age, s.bmi, s.created_at, s.symptoms,
                   r.risk_category, r.risk_score, r.model_name, r.is_demo_mode
            FROM screenings s
            JOIN screening_results r ON s.id = r.screening_id
            WHERE s.user_id = ?
            ORDER BY s.id DESC
            LIMIT ?
        """, (user_id, limit))
    else:
        cursor.execute("""
            SELECT s.id, s.session_id, s.age, s.bmi, s.created_at, s.symptoms,
                   r.risk_category, r.risk_score, r.model_name, r.is_demo_mode
            FROM screenings s
            JOIN screening_results r ON s.id = r.screening_id
            ORDER BY s.id DESC
            LIMIT ?
        """, (limit,))
        
    rows = cursor.fetchall()
    conn.close()

    results = []
    for row in rows:
        item = dict(row)
        item['symptoms'] = json.loads(item['symptoms']) if item['symptoms'] else []
        results.append(item)
    return results

def delete_screening(screening_id, user_id=None, is_admin=False):
    """Delete a screening record with authorization check."""
    conn = get_db_connection()
    cursor = conn.cursor()
    if is_admin:
        cursor.execute("DELETE FROM screening_results WHERE screening_id = ?", (screening_id,))
        cursor.execute("DELETE FROM screenings WHERE id = ?", (screening_id,))
    elif user_id:
        cursor.execute("SELECT id FROM screenings WHERE id = ? AND user_id = ?", (screening_id, user_id))
        if not cursor.fetchone():
            conn.close()
            return False
        cursor.execute("DELETE FROM screening_results WHERE screening_id = ?", (screening_id,))
        cursor.execute("DELETE FROM screenings WHERE id = ? AND user_id = ?", (screening_id, user_id))
    else:
        conn.close()
        return False
    conn.commit()
    conn.close()
    return True

def clear_user_screenings(user_id):
    """Clear all screenings belonging to a particular user (Right to Erasure / GDPR)."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM screenings WHERE user_id = ?", (user_id,))
    ids = [row['id'] for row in cursor.fetchall()]
    for s_id in ids:
        cursor.execute("DELETE FROM screening_results WHERE screening_id = ?", (s_id,))
    cursor.execute("DELETE FROM screenings WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()
    return True

def clear_all_screenings():
    """Clear all screenings globally (Admin maintenance only)."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM screening_results")
    cursor.execute("DELETE FROM screenings")
    conn.commit()
    conn.close()
    return True

# ----------------- Menstrual Cycle & Symptom Tracker -----------------

def save_cycle_log(user_id, data):
    """Save a cycle entry for a user."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO cycle_logs (
            user_id, start_date, end_date, cycle_length, flow_intensity,
            pain_level, mood, symptoms, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        user_id,
        data['start_date'],
        data['end_date'],
        data.get('cycle_length'),
        data.get('flow_intensity', 'Medium'),
        int(data.get('pain_level', 1)),
        data.get('mood', 'Normal'),
        json.dumps(data.get('symptoms', [])),
        data.get('notes', '')
    ))
    conn.commit()
    log_id = cursor.lastrowid
    conn.close()
    return log_id

def get_user_cycle_logs(user_id, limit=30):
    """Fetch cycle logs for a user ordered by start_date descending."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM cycle_logs
        WHERE user_id = ?
        ORDER BY start_date DESC
        LIMIT ?
    """, (user_id, limit))
    rows = cursor.fetchall()
    conn.close()

    results = []
    for row in rows:
        item = dict(row)
        item['symptoms'] = json.loads(item['symptoms']) if item['symptoms'] else []
        results.append(item)
    return results

def delete_cycle_log(log_id, user_id):
    """Delete a user's cycle log entry."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM cycle_logs WHERE id = ? AND user_id = ?", (log_id, user_id))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

# ----------------- Audit Logs & Security -----------------

def record_audit_log(admin_id, admin_email, action, target_resource=None, details=None, ip_address=None):
    """Record administrative or high-privilege actions for transparency."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO audit_logs (admin_id, admin_email, action, target_resource, details, ip_address)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (admin_id, admin_email, action, target_resource, details, ip_address))
    conn.commit()
    conn.close()

def get_audit_logs(limit=100):
    """Fetch recent audit log entries for admin inspection."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM audit_logs
        ORDER BY id DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ----------------- Dashboard & Analytics Operations -----------------

def get_user_dashboard_summary(user_id):
    """Generate personalized dashboard metrics for a registered user."""
    conn = get_db_connection()
    cursor = conn.cursor()

    # Total user screenings
    cursor.execute("SELECT COUNT(*) as total FROM screenings WHERE user_id = ?", (user_id,))
    total_screenings = cursor.fetchone()['total']

    # Latest screening
    cursor.execute("""
        SELECT s.id, s.session_id, s.age, s.bmi, s.created_at, s.symptoms,
               s.cycle_regularity, s.cycle_length, s.period_duration,
               r.risk_category, r.risk_score, r.model_name
        FROM screenings s
        JOIN screening_results r ON s.id = r.screening_id
        WHERE s.user_id = ?
        ORDER BY s.id DESC
        LIMIT 1
    """, (user_id,))
    latest_row = cursor.fetchone()
    latest_screening = None
    if latest_row:
        latest_screening = dict(latest_row)
        latest_screening['symptoms'] = json.loads(latest_screening['symptoms']) if latest_screening['symptoms'] else []

    # Screening history
    cursor.execute("""
        SELECT s.id, s.session_id, s.age, s.bmi, s.created_at, s.symptoms,
               r.risk_category, r.risk_score
        FROM screenings s
        JOIN screening_results r ON s.id = r.screening_id
        WHERE s.user_id = ?
        ORDER BY s.id DESC
        LIMIT 10
    """, (user_id,))
    history_rows = cursor.fetchall()

    # User's recent cycle logs
    cursor.execute("""
        SELECT * FROM cycle_logs
        WHERE user_id = ?
        ORDER BY start_date DESC
        LIMIT 5
    """, (user_id,))
    cycle_rows = cursor.fetchall()

    conn.close()

    history = []
    for r in history_rows:
        item = dict(r)
        item['symptoms'] = json.loads(item['symptoms']) if item['symptoms'] else []
        history.append(item)

    cycles = []
    for c in cycle_rows:
        c_item = dict(c)
        c_item['symptoms'] = json.loads(c_item['symptoms']) if c_item['symptoms'] else []
        cycles.append(c_item)

    return {
        "total_screenings": total_screenings,
        "latest_screening": latest_screening,
        "screening_history": history,
        "recent_cycles": cycles
    }

def get_admin_dashboard_metrics():
    """
    Generate privacy-preserving aggregate metrics for Admin dashboard.
    Crucial: DOES NOT expose individual user responses or identifiable health records by default.
    """
    conn = get_db_connection()
    cursor = conn.cursor()

    # Total counts (aggregate only — no private medical answers, reports, or mood journals exposed)
    cursor.execute("SELECT COUNT(*) as total_users FROM users WHERE role = 'user'")
    total_users = cursor.fetchone()['total_users']

    cursor.execute("SELECT COUNT(*) as active_users FROM users WHERE role = 'user' AND is_active = 1")
    active_users = cursor.fetchone()['active_users']

    cursor.execute("SELECT COUNT(*) as total_screenings FROM screenings")
    total_screenings = cursor.fetchone()['total_screenings']

    cursor.execute("SELECT COUNT(*) as total_cycles FROM cycle_logs")
    total_cycles = cursor.fetchone()['total_cycles']

    cursor.execute("SELECT COUNT(*) as total_reports FROM health_reports")
    total_reports = cursor.fetchone()['total_reports']

    cursor.execute("SELECT COUNT(*) as total_yoga FROM yoga_activities")
    total_yoga = cursor.fetchone()['total_yoga']

    cursor.execute("SELECT COUNT(*) as total_moods FROM mood_records")
    total_moods = cursor.fetchone()['total_moods']

    # Risk distribution (Aggregate only)
    cursor.execute("""
        SELECT risk_category, COUNT(*) as count
        FROM screening_results
        GROUP BY risk_category
    """)
    risk_distribution = {row['risk_category']: row['count'] for row in cursor.fetchall()}

    # Aggregate symptom frequency (Anonymized)
    cursor.execute("SELECT symptoms FROM screenings")
    symptom_rows = cursor.fetchall()
    symptom_counts = {}
    for r in symptom_rows:
        try:
            syms = json.loads(r['symptoms'])
            for s in syms:
                symptom_counts[s] = symptom_counts.get(s, 0) + 1
        except Exception:
            pass

    # User activity trends (by day)
    cursor.execute("""
        SELECT DATE(created_at) as date, COUNT(*) as count
        FROM screenings
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 14
    """)
    screening_trends = [dict(r) for r in cursor.fetchall()]

    # Feedback overview
    cursor.execute("SELECT AVG(rating) as avg_rating, COUNT(*) as total_feedback FROM feedback")
    fb_row = cursor.fetchone()
    avg_rating = round(fb_row['avg_rating'], 1) if fb_row and fb_row['avg_rating'] else 0.0
    total_feedback = fb_row['total_feedback'] if fb_row else 0

    # Recent feedback items
    cursor.execute("""
        SELECT id, rating, category, message, created_at
        FROM feedback
        ORDER BY id DESC
        LIMIT 8
    """)
    recent_feedback = [dict(r) for r in cursor.fetchall()]

    # Feedback category breakdown
    cursor.execute("""
        SELECT category, COUNT(*) as count, ROUND(AVG(rating), 1) as avg_rating
        FROM feedback
        GROUP BY category
    """)
    feedback_by_category = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_screenings": total_screenings,
        "total_cycles_logged": total_cycles,
        "total_reports_analyzed": total_reports,
        "total_yoga_sessions": total_yoga,
        "total_mood_entries": total_moods,
        "risk_distribution": risk_distribution,
        "symptom_counts": symptom_counts,
        "screening_trends": screening_trends,
        "avg_feedback_rating": avg_rating,
        "total_feedback": total_feedback,
        "feedback_by_category": feedback_by_category,
        "recent_feedback": recent_feedback
    }

def get_admin_users_list(limit=50):
    """
    Fetch registered user accounts for administrative management.
    Includes account status, creation date, and screening count.
    Does NOT include individual medical questionnaire answers.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT u.id, u.display_name, u.email, u.role, u.is_active, u.preferred_language,
               u.created_at, u.last_login,
               COUNT(s.id) as screening_count
        FROM users u
        LEFT JOIN screenings s ON u.id = s.user_id
        GROUP BY u.id
        ORDER BY u.created_at DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_public_dashboard_summary():
    """Public summary for unauthenticated exploration."""
    return get_admin_dashboard_metrics()

def save_feedback(rating, category, message, user_id=None):
    """Store user feedback."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO feedback (user_id, rating, category, message)
        VALUES (?, ?, ?, ?)
    """, (user_id, int(rating), category, message))
    conn.commit()
    feedback_id = cursor.lastrowid
    conn.close()
    return feedback_id

def get_all_feedback():
    """Fetch all feedback for admin review."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT f.*, u.email as user_email
        FROM feedback f
        LEFT JOIN users u ON f.user_id = u.id
        ORDER BY f.id DESC
    """)
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_educational_resources(language=None):
    """Fetch active educational articles."""
    conn = get_db_connection()
    cursor = conn.cursor()
    if language:
        cursor.execute("SELECT * FROM educational_resources WHERE published = 1 AND language = ? ORDER BY id ASC", (language,))
    else:
        cursor.execute("SELECT * FROM educational_resources WHERE published = 1 ORDER BY id ASC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def add_educational_resource(title, category, summary, content, language='en'):
    """Add a new educational article."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO educational_resources (title, category, summary, content, language, published)
        VALUES (?, ?, ?, ?, ?, 1)
    """, (title, category, summary, content, language))
    conn.commit()
    res_id = cursor.lastrowid
    conn.close()
    return res_id

# ----------------- Extended User Profile Operations -----------------

def upsert_user_profile(user_id, mobile_number=None, age=None, health_notes='',
                        dietary_preference='Vegetarian', allergies='',
                        water_goal_glasses=8, privacy_consent=1):
    """Create or update extended user profile linked to user_id."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM user_profiles WHERE user_id = ?", (user_id,))
    exists = cursor.fetchone()
    if exists:
        cursor.execute("""
            UPDATE user_profiles
            SET mobile_number = COALESCE(?, mobile_number),
                age = COALESCE(?, age),
                health_notes = ?,
                dietary_preference = ?,
                allergies = ?,
                water_goal_glasses = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ?
        """, (
            mobile_number,
            int(age) if age not in (None, '') else None,
            health_notes or '',
            dietary_preference or 'Vegetarian',
            allergies or '',
            int(water_goal_glasses or 8),
            user_id
        ))
    else:
        cursor.execute("""
            INSERT INTO user_profiles (
                user_id, mobile_number, age, health_notes,
                dietary_preference, allergies, water_goal_glasses, privacy_consent
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            user_id,
            mobile_number or '',
            int(age) if age not in (None, '') else None,
            health_notes or '',
            dietary_preference or 'Vegetarian',
            allergies or '',
            int(water_goal_glasses or 8),
            1 if privacy_consent else 0
        ))
    conn.commit()
    conn.close()
    return get_user_profile(user_id)

def get_user_profile(user_id):
    """Fetch extended profile for authenticated user."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM user_profiles WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

# ----------------- Health Report & AI Analysis Operations -----------------

def save_health_report_and_analysis(user_id, report_type, file_name, file_mime, file_size,
                                    extracted_text, extraction_method, analysis_dict):
    """Atomically store uploaded lab report and its structured analysis for user_id."""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO health_reports (
                user_id, report_type, file_name, file_mime, file_size, extracted_text, extraction_method
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (user_id, report_type, file_name, file_mime, int(file_size), extracted_text, extraction_method))
        report_id = cursor.lastrowid

        cursor.execute("""
            INSERT INTO report_analyses (
                report_id, user_id, summary, metrics_json, attention_items_json, disclaimer
            ) VALUES (?, ?, ?, ?, ?, ?)
        """, (
            report_id,
            user_id,
            analysis_dict['summary'],
            json.dumps(analysis_dict.get('metrics', [])),
            json.dumps(analysis_dict.get('attention_items', [])),
            analysis_dict['disclaimer']
        ))
        conn.commit()
        return report_id
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def get_user_health_reports(user_id, limit=30):
    """Fetch user's own uploaded health reports and analyses."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT r.id, r.report_type, r.file_name, r.file_mime, r.file_size,
               r.extraction_method, r.created_at,
               a.summary, a.metrics_json, a.attention_items_json, a.disclaimer
        FROM health_reports r
        JOIN report_analyses a ON r.id = a.report_id
        WHERE r.user_id = ?
        ORDER BY r.id DESC
        LIMIT ?
    """, (user_id, limit))
    rows = cursor.fetchall()
    conn.close()

    results = []
    for row in rows:
        item = dict(row)
        item['metrics'] = json.loads(item.pop('metrics_json') or '[]')
        item['attention_items'] = json.loads(item.pop('attention_items_json') or '[]')
        results.append(item)
    return results

def get_user_health_report_by_id(report_id, user_id):
    """Fetch a single report strictly verifying user_id ownership."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT r.*, a.summary, a.metrics_json, a.attention_items_json, a.disclaimer
        FROM health_reports r
        JOIN report_analyses a ON r.id = a.report_id
        WHERE r.id = ? AND r.user_id = ?
    """, (report_id, user_id))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    item = dict(row)
    item['metrics'] = json.loads(item.pop('metrics_json') or '[]')
    item['attention_items'] = json.loads(item.pop('attention_items_json') or '[]')
    return item

def delete_user_health_report(report_id, user_id):
    """Delete a health report owned by user_id."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM health_reports WHERE id = ? AND user_id = ?", (report_id, user_id))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

# ----------------- Food Preferences & Water Intake -----------------

def get_food_preferences(user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM food_preferences WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return {
            'user_id': user_id,
            'dietary_preference': 'Vegetarian',
            'allergies': [],
            'health_goals': 'Hormonal & Iron Balance',
            'water_goal_glasses': 8,
        }
    item = dict(row)
    item['allergies'] = json.loads(item.pop('allergies_json') or '[]')
    return item

def upsert_food_preferences(user_id, dietary_preference='Vegetarian', allergies=None,
                            health_goals='Hormonal & Iron Balance', water_goal_glasses=8):
    allergies_list = allergies if isinstance(allergies, list) else []
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO food_preferences (user_id, dietary_preference, allergies_json, health_goals, water_goal_glasses, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET
            dietary_preference = excluded.dietary_preference,
            allergies_json = excluded.allergies_json,
            health_goals = excluded.health_goals,
            water_goal_glasses = excluded.water_goal_glasses,
            updated_at = CURRENT_TIMESTAMP
    """, (user_id, dietary_preference, json.dumps(allergies_list), health_goals, int(water_goal_glasses or 8)))
    conn.commit()
    conn.close()
    return get_food_preferences(user_id)

def get_water_log(user_id, log_date):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM water_logs WHERE user_id = ? AND log_date = ?", (user_id, log_date))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else {'user_id': user_id, 'log_date': log_date, 'glasses_count': 0}

def upsert_water_log(user_id, log_date, glasses_count):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO water_logs (user_id, log_date, glasses_count, updated_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id, log_date) DO UPDATE SET
            glasses_count = excluded.glasses_count,
            updated_at = CURRENT_TIMESTAMP
    """, (user_id, log_date, max(0, int(glasses_count))))
    conn.commit()
    conn.close()
    return get_water_log(user_id, log_date)

# ----------------- Yoga & Exercise Activity Tracking -----------------

def save_yoga_activity(user_id, data):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO yoga_activities (user_id, activity_date, exercise_name, category, duration_minutes, intensity, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        user_id,
        data['activity_date'],
        data['exercise_name'],
        data.get('category', 'Beginner Yoga'),
        int(data.get('duration_minutes', 15)),
        data.get('intensity', 'Gentle'),
        data.get('notes', '')
    ))
    conn.commit()
    act_id = cursor.lastrowid
    conn.close()
    return act_id

def get_user_yoga_activities(user_id, limit=60):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM yoga_activities
        WHERE user_id = ?
        ORDER BY activity_date DESC, id DESC
        LIMIT ?
    """, (user_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def delete_yoga_activity(activity_id, user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM yoga_activities WHERE id = ? AND user_id = ?", (activity_id, user_id))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

# ----------------- Mental Wellness: Private Mood & Sleep Records -----------------

def save_mood_record(user_id, data):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO mood_records (user_id, record_date, mood, stress_level, energy_level, journal_entry, gratitude_note)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        user_id,
        data['record_date'],
        data.get('mood', 'Calm'),
        int(data.get('stress_level', 3)),
        int(data.get('energy_level', 6)),
        data.get('journal_entry', ''),
        data.get('gratitude_note', '')
    ))
    conn.commit()
    rec_id = cursor.lastrowid
    conn.close()
    return rec_id

def get_user_mood_records(user_id, limit=60):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM mood_records
        WHERE user_id = ?
        ORDER BY record_date DESC, id DESC
        LIMIT ?
    """, (user_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def delete_mood_record(record_id, user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM mood_records WHERE id = ? AND user_id = ?", (record_id, user_id))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

def save_sleep_record(user_id, data):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO sleep_records (user_id, sleep_date, hours_slept, sleep_quality, notes)
        VALUES (?, ?, ?, ?, ?)
    """, (
        user_id,
        data['sleep_date'],
        float(data.get('hours_slept', 7.0)),
        data.get('sleep_quality', 'Good'),
        data.get('notes', '')
    ))
    conn.commit()
    rec_id = cursor.lastrowid
    conn.close()
    return rec_id

def get_user_sleep_records(user_id, limit=60):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM sleep_records
        WHERE user_id = ?
        ORDER BY sleep_date DESC, id DESC
        LIMIT ?
    """, (user_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def delete_sleep_record(record_id, user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM sleep_records WHERE id = ? AND user_id = ?", (record_id, user_id))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0
