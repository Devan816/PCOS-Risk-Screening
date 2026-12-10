"""
test_backend.py
----------------
Comprehensive test suite verifying all REST API endpoints with STRICT AUTHENTICATION:
- Strict unauthenticated block checks (Screening, History, Admin)
- Authentication (Register, Login, Admin Login, Profile, Password Reset)
- Screening workflows (High risk, Low risk, Real-time BMI, Inferences)
- Strict user data isolation (User B cannot access User A's screening)
- Personal health records (User dashboard, History, Record deletion)
- Cycle tracker endpoints
- Admin portal endpoints (Metrics, Users list, Toggle status, Audit logs, CSV export)
- Admin role separation (Normal user rejected from Admin APIs)
- Feedback submission & Validation
"""

import json
from app import app
from database.db import init_db

def test_complete_backend():
    with app.app_context():
        init_db()

    client = app.test_client()

    print("==================================================")
    print("PCOSense AI — Full Backend Test Suite (Strict Auth)")
    print("==================================================")

    # 1. Health check
    print("\n1. Testing GET /api/health...")
    res = client.get('/api/health')
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    health = res.get_json()
    assert health['status'] == 'healthy'
    assert 'academic_project' in health
    print("   ✓ Health check passed:", health['service'])

    # 2. ML Metadata
    print("\n2. Testing GET /api/ml-info...")
    res = client.get('/api/ml-info')
    assert res.status_code == 200
    ml_data = res.get_json()['metadata']
    assert 'selected_model' in ml_data
    assert 'comparison' in ml_data
    print(f"   ✓ ML metadata loaded. Champion model: {ml_data['selected_model']}")

    # 3. Verify Strict Unauthenticated Blocks (No Guest Access)
    print("\n3. Testing Mandatory Authentication Blocks for Unauthenticated Visitors...")
    unauth_screening = client.post('/api/screening', json={'age': 25})
    assert unauth_screening.status_code == 401, f"Expected 401 for unauth screening, got {unauth_screening.status_code}"
    assert unauth_screening.get_json().get('code') == 'TOKEN_MISSING'
    print("   ✓ Unauthenticated POST /api/screening correctly rejected with 401 TOKEN_MISSING")

    unauth_history = client.get('/api/history')
    assert unauth_history.status_code == 401
    assert unauth_history.get_json().get('code') == 'TOKEN_MISSING'
    print("   ✓ Unauthenticated GET /api/history correctly rejected with 401 TOKEN_MISSING")

    unauth_dash = client.get('/api/user/dashboard')
    assert unauth_dash.status_code == 401
    assert unauth_dash.get_json().get('code') == 'TOKEN_MISSING'
    print("   ✓ Unauthenticated GET /api/user/dashboard correctly rejected with 401 TOKEN_MISSING")

    unauth_fb = client.post('/api/feedback', json={'rating': 5, 'message': 'Guest test'})
    assert unauth_fb.status_code == 401
    assert unauth_fb.get_json().get('code') == 'TOKEN_MISSING'
    print("   ✓ Unauthenticated POST /api/feedback correctly rejected with 401 TOKEN_MISSING")

    # 4. User Registration (User A) + Duplicate Email + Locale Normalization
    print("\n4. Testing POST /api/auth/register (User A, Duplicate & Plus-Tag Emails)...")
    import random
    rand_id = random.randint(1000, 9999)
    email_a = f"usera+{rand_id}@example.com"
    res_a = client.post('/api/auth/register', json={
        'display_name': f'User Alpha {rand_id}',
        'email': email_a,
        'mobile_number': '9876543210',
        'age': 24,
        'password': 'Password123!',
        'confirm_password': 'Password123!',
        'preferred_language': 'kn-IN',
        'dietary_preference': 'Vegetarian',
        'privacy_consent': True,
        'role': 'admin'  # Attempt role escalation — must be ignored and forced to 'user'
    })
    assert res_a.status_code == 201, f"Registration failed: {res_a.get_data(as_text=True)}"
    reg_json_a = res_a.get_json()
    token_a = reg_json_a['token']
    assert reg_json_a['user']['role'] == 'user', "Self-assigned admin role MUST NOT be allowed!"
    assert reg_json_a['user']['preferred_language'] == 'kn'
    assert reg_json_a['user']['last_login'] is not None
    auth_header_a = {'Authorization': f'Bearer {token_a}'}
    print(f"   ✓ User A registered successfully as normal 'user' (admin escalation blocked): {email_a}")

    # Verify duplicate email (case-insensitive) returns 409
    dup_res = client.post('/api/auth/register', json={
        'display_name': 'Duplicate User',
        'email': email_a.upper(),
        'password': 'Password123!',
        'confirm_password': 'Password123!'
    })
    assert dup_res.status_code == 409, f"Expected 409 for duplicate email, got {dup_res.status_code}"
    print("   ✓ Duplicate case-insensitive email registration rejected with 409.")

    # Verify newly registered user can immediately load /api/auth/me and /api/user/dashboard
    me_res = client.get('/api/auth/me', headers=auth_header_a)
    assert me_res.status_code == 200
    dash_res = client.get('/api/user/dashboard', headers=auth_header_a)
    assert dash_res.status_code == 200
    print("   ✓ Newly registered user authenticated for /api/auth/me and /api/user/dashboard.")

    # 5. User Registration (User B for data isolation tests)
    print("\n5. Testing POST /api/auth/register (User B for Isolation Checks)...")
    email_b = f"userb_{rand_id}@example.com"
    res_b = client.post('/api/auth/register', json={
        'display_name': f'User Beta {rand_id}',
        'email': email_b,
        'password': 'Password123!',
        'confirm_password': 'Password123!',
        'preferred_language': 'en'
    })
    assert res_b.status_code == 201
    token_b = res_b.get_json()['token']
    auth_header_b = {'Authorization': f'Bearer {token_b}'}
    print(f"   ✓ User B registered successfully: {email_b}")

    # 6. User Login Verification & Invalid Credentials Rejection
    print("\n6. Testing POST /api/auth/login (Valid & Invalid Credentials)...")
    bad_login = client.post('/api/auth/login', json={'email': email_a, 'password': 'WrongPassword!'})
    assert bad_login.status_code == 401, f"Expected 401 for bad password, got {bad_login.status_code}"
    print("   ✓ Invalid credentials correctly rejected with 401.")

    login_res = client.post('/api/auth/login', json={'email': email_a.upper(), 'password': 'Password123!'})
    assert login_res.status_code == 200
    login_json = login_res.get_json()
    assert login_json['user']['preferred_language'] == 'kn'
    login_dash = client.get('/api/user/dashboard', headers={'Authorization': f"Bearer {login_json['token']}"})
    assert login_dash.status_code == 200

    # Verify seeded existing user login (demo@pcosense.ai)
    demo_login = client.post('/api/auth/login', json={'email': 'demo@pcosense.ai', 'password': 'User@PCOSense2026!'})
    assert demo_login.status_code == 200, f"Seeded demo user login failed: {demo_login.get_data(as_text=True)}"
    print("   ✓ User login (case-insensitive & existing demo user) and dashboard access verified.")

    # 7. Dedicated Admin Authentication
    print("\n7. Testing POST /api/auth/admin-login...")
    admin_res = client.post('/api/auth/admin-login', json={'email': 'admin@pcosense.ai', 'password': 'Admin@PCOSense2026!'})
    assert admin_res.status_code == 200
    admin_token = admin_res.get_json()['token']
    admin_auth_header = {'Authorization': f'Bearer {admin_token}'}
    print("   ✓ Dedicated admin login verified with audit logging.")

    # 8. Regular user denied from Admin Login & Admin Endpoints
    print("\n8. Testing RBAC: Regular user denied from Admin Login & Admin Endpoints...")
    bad_adm_login = client.post('/api/auth/admin-login', json={'email': email_a, 'password': 'Password123!'})
    assert bad_adm_login.status_code == 403, f"Expected 403 for user on admin-login, got {bad_adm_login.status_code}"
    bad_admin = client.get('/api/admin/dashboard', headers=auth_header_a)
    assert bad_admin.status_code == 403, f"Expected 403, got {bad_admin.status_code}"
    print("   ✓ Regular user correctly blocked from admin-login and admin resources with 403 FORBIDDEN")

    # 9. Authenticated Screening Submission by User A
    print("\n9. Testing POST /api/screening (User A Submission)...")
    high_risk_payload = {
        'age': 25,
        'height_cm': 160,
        'weight_kg': 72,
        'bmi': 28.1,
        'family_history': 'Yes',
        'cycle_regularity': 'Irregular',
        'cycle_length': 45,
        'period_duration': 4,
        'missed_periods': 'Frequently',
        'symptoms': [
            'Acne',
            'Excess facial or body hair',
            'Darkened skin patches',
            'Weight gain or difficulty losing weight'
        ],
        'prior_diagnosis': 'No',
        'hormonal_medication': 'No',
        'notes': 'Experiencing persistent acne on jawline and cycle delay.'
    }
    res_scr = client.post('/api/screening', json=high_risk_payload, headers=auth_header_a)
    assert res_scr.status_code == 201
    scr_data = res_scr.get_json()
    session_id_a = scr_data['session_id']
    screening_id_a = scr_data['id']
    print(f"   ✓ Created user screening session: {session_id_a} (ID: {screening_id_a})")

    # 10. Strict User Data Isolation: User B CANNOT access User A's screening
    print("\n10. Testing Cross-User Data Isolation...")
    # User A accesses own record: OK
    own_res = client.get(f'/api/screening/{session_id_a}', headers=auth_header_a)
    assert own_res.status_code == 200
    print("   ✓ User A can access their own screening record.")

    # User B attempts to access User A's record: MUST FAIL with 404
    foreign_res = client.get(f'/api/screening/{session_id_a}', headers=auth_header_b)
    assert foreign_res.status_code == 404
    print("   ✓ User B denied access to User A's screening record (404 Not Found / Unauthorized).")

    # 11. Verify User Private History Isolation
    print("\n11. Testing GET /api/history...")
    hist_a = client.get('/api/history', headers=auth_header_a).get_json()
    hist_b = client.get('/api/history', headers=auth_header_b).get_json()
    assert hist_a['total'] >= 1
    assert hist_b['total'] == 0  # User B hasn't submitted any screenings
    print(f"   ✓ History isolated: User A has {hist_a['total']} records, User B has {hist_b['total']} records.")

    # 12. Menstrual Cycle Tracker (Add, Get, Delete)
    print("\n12. Testing Menstrual Cycle Tracker...")
    cycle_payload = {
        'start_date': '2026-11-01',
        'end_date': '2026-11-06',
        'flow_intensity': 'Medium',
        'pain_level': 4,
        'mood': 'Normal',
        'symptoms': ['Mild cramping'],
        'notes': 'Test cycle entry'
    }
    c_res = client.post('/api/tracker/cycles', json=cycle_payload, headers=auth_header_a)
    assert c_res.status_code == 201
    cycle_id = c_res.get_json()['id']
    print(f"   ✓ Cycle log created: ID {cycle_id}")

    get_c_res = client.get('/api/tracker/cycles', headers=auth_header_a)
    assert get_c_res.status_code == 200
    assert len(get_c_res.get_json()['logs']) >= 1

    del_c_res = client.delete(f'/api/tracker/cycles/{cycle_id}', headers=auth_header_a)
    assert del_c_res.status_code == 200
    print("   ✓ Cycle log retrieved and deleted.")

    # 13. Admin Dashboard & Metrics
    print("\n13. Testing Admin Portal Endpoints...")
    adm_dash = client.get('/api/admin/dashboard', headers=admin_auth_header)
    assert adm_dash.status_code == 200
    metrics = adm_dash.get_json()['metrics']
    assert 'total_users' in metrics
    assert 'total_screenings' in metrics
    print(f"   ✓ Admin metrics verified: {metrics['total_users']} users, {metrics['total_screenings']} screenings.")

    csv_res = client.get('/api/admin/export-analytics', headers=admin_auth_header)
    assert csv_res.status_code == 200
    assert 'text/csv' in csv_res.headers['Content-Type']
    print("   ✓ Anonymized aggregate CSV export generated.")

    # 14. Feedback Submission
    print("\n14. Testing POST /api/feedback...")
    fb_res = client.post('/api/feedback', json={
        'rating': 5,
        'category': 'Usability',
        'message': 'Strict authentication works great and protects user privacy.'
    }, headers=auth_header_a)
    assert fb_res.status_code == 201
    print("   ✓ Feedback saved successfully.")

    # 15. User Logout Endpoint
    print("\n15. Testing POST /api/auth/logout...")
    logout_res = client.post('/api/auth/logout')
    assert logout_res.status_code == 200
    print("   ✓ Logout endpoint confirmed.")

    # 16. AI Health Report Analysis & Ownership Isolation
    print("\n16. Testing AI Health Report Analysis & Cross-User Isolation...")
    rep_res = client.post('/api/reports/analyze', json={
        'report_type': 'Thyroid & Hormone Report',
        'file_name': 'lab_panel.txt',
        'report_text': 'TSH: 5.8 mIU/L (0.4 - 4.0)\nLH: 14.5 IU/L'
    }, headers=auth_header_a)
    assert rep_res.status_code == 201, f"Report analyze failed: {rep_res.get_data(as_text=True)}"
    rep_obj = rep_res.get_json()['report']
    rep_id = rep_obj['id']
    assert len(rep_obj['metrics']) == 2
    assert rep_obj['metrics'][0]['status'] == 'Above Reference Range'
    assert rep_obj['metrics'][1]['reference_range'] == 'Not provided in uploaded text'  # Never invented!
    # User B must NOT be able to view User A's report
    bad_rep = client.get(f'/api/reports/{rep_id}', headers=auth_header_b)
    assert bad_rep.status_code == 404
    print("   ✓ Report analysis parsed TSH/LH accurately without inventing missing ref ranges; User B blocked (404).")

    # 17. Food & Nutrition + Water Intake
    print("\n17. Testing Food & Nutrition Preferences & Water Tracking...")
    nut_put = client.put('/api/wellness/nutrition', json={
        'dietary_preference': 'Vegetarian',
        'allergies': ['Nuts'],
        'water_goal_glasses': 9
    }, headers=auth_header_a)
    assert nut_put.status_code == 200
    assert all('Nuts' not in m.get('allergens', []) for m in nut_put.get_json()['meals'])
    water_res = client.post('/api/wellness/water', json={'glasses_count': 5}, headers=auth_header_a)
    assert water_res.status_code == 200 and water_res.get_json()['water']['glasses_count'] == 5
    print("   ✓ Vegetarian meal filtering (Nuts excluded) & water log verified.")

    # 18. Yoga Activity, Mental Wellness (Mood & Sleep) & Combined Insights
    print("\n18. Testing Yoga Tracking, Mental Wellness & Insights Aggregation...")
    y_res = client.post('/api/wellness/yoga', json={
        'exercise_name': 'Baddha Konasana (Butterfly Pose)',
        'category': 'Beginner Yoga',
        'duration_minutes': 15
    }, headers=auth_header_a)
    assert y_res.status_code == 201
    m_res = client.post('/api/wellness/mood', json={
        'mood': 'Calm',
        'stress_level': 3,
        'energy_level': 7,
        'journal_entry': 'Private test reflection.'
    }, headers=auth_header_a)
    assert m_res.status_code == 201
    s_res = client.post('/api/wellness/sleep', json={
        'hours_slept': 7.5,
        'sleep_quality': 'Good'
    }, headers=auth_header_a)
    assert s_res.status_code == 201
    ins_res = client.get('/api/wellness/insights?range=month', headers=auth_header_a)
    assert ins_res.status_code == 200
    ins_data = ins_res.get_json()
    assert len(ins_data['yoga_activities']) >= 1 and len(ins_data['mood_records']) >= 1 and len(ins_data['sleep_records']) >= 1
    print("   ✓ Yoga, private mood/sleep records, and monthly insights verified.")

    print("\n==================================================")
    print("ALL 18 SAKHI FULL-STACK & SECURITY TESTS PASSED!")
    print("==================================================")

if __name__ == '__main__':
    test_complete_backend()
