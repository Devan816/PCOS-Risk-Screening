"""
wellness.py
-----------
Backend REST endpoints for SAKHI Food & Nutrition preferences, Water Intake,
Yoga & Exercise activity tracking, Mental Wellness (private Mood & Sleep records),
and timeframe-filtered Health Insights.
"""

from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify, g
from utils.auth import token_required
from database.db import (
    get_food_preferences, upsert_food_preferences,
    get_water_log, upsert_water_log,
    save_yoga_activity, get_user_yoga_activities, delete_yoga_activity,
    save_mood_record, get_user_mood_records, delete_mood_record,
    save_sleep_record, get_user_sleep_records, delete_sleep_record,
    get_user_cycle_logs, get_user_dashboard_summary, get_user_health_reports
)

wellness_bp = Blueprint('wellness', __name__)

# Curated practical Indian nutrition catalog (supportive dietary guidance — never claims to cure PCOS)
INDIAN_MEAL_CATALOG = [
    {
        'id': 'ragi-malt-nuts',
        'meal_type': 'Breakfast',
        'title': 'Warm Ragi Malt / Ragi Dosa with Soaked Almonds',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': ['Nuts', 'Dairy'],
        'highlights': ['Whole Grains', 'Ragi', 'Nuts', 'Calcium & Fiber'],
        'nutrients': 'Slow-release complex carbs + plant calcium + healthy fats',
        'description': 'Finger millet (ragi) porridge cooked with water or diluted curd/milk alternative, paired with 5–6 soaked almonds and pumpkin seeds.',
    },
    {
        'id': 'moong-palak-chilla',
        'meal_type': 'Breakfast',
        'title': 'Moong Dal & Spinach (Palak) Chilla with Curd',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': ['Dairy'],
        'highlights': ['Dal', 'Spinach', 'Curd', 'Iron-Rich'],
        'nutrients': 'Plant protein + folate + probiotic curd',
        'description': 'Savory green moong dal pancakes folded with finely chopped spinach and ginger, served with fresh homemade curd.',
    },
    {
        'id': 'egg-bhurji-roti',
        'meal_type': 'Breakfast',
        'title': 'Egg & Spinach Bhurji with Multigrain Roti',
        'diet_tags': ['Eggetarian', 'Non-Vegetarian'],
        'allergens': ['Eggs', 'Gluten'],
        'highlights': ['Spinach', 'Whole Grains', 'High Protein'],
        'nutrients': 'Complete protein + iron + whole-grain fiber',
        'description': 'Lightly spiced scrambled eggs tossed with spinach, tomatoes, and whole-wheat or jowar bhakri.',
    },
    {
        'id': 'palak-dal-jowar-lunch',
        'meal_type': 'Lunch',
        'title': 'Palak Masoor Dal, Jowar Roti & Cucumber Salad',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': [],
        'highlights': ['Dal', 'Spinach', 'Whole Grains', 'Vegetables', 'Iron-Rich'],
        'nutrients': 'Iron + vitamin C (lemon squeeze) + low-GI millet fiber',
        'description': 'Iron-rich red lentil dal simmered with spinach and a squeeze of fresh lemon to support iron absorption alongside jowar roti and cucumber-carrot salad.',
    },
    {
        'id': 'fish-curry-brown-rice',
        'meal_type': 'Lunch',
        'title': 'Grilled Fish / Turmeric Fish Curry with Brown Rice & Greens',
        'diet_tags': ['Non-Vegetarian'],
        'allergens': ['Seafood'],
        'highlights': ['Whole Grains', 'Vegetables', 'Omega-3'],
        'nutrients': 'Omega-3 fatty acids + lean protein + complex fiber',
        'description': 'Light turmeric-coconut fish preparation served with moderate brown rice and sautéed drumstick leaves or beans.',
    },
    {
        'id': 'curd-rice-flax-lunch',
        'meal_type': 'Lunch',
        'title': 'Hand-pounded Rice Curd Bowl with Stir-Fried Bhindi',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': ['Dairy'],
        'highlights': ['Curd', 'Vegetables', 'Whole Grains'],
        'nutrients': 'Gut-supportive probiotics + soluble vegetable fiber',
        'description': 'Cooling homemade curd tempered with mustard seeds and curry leaves, served with crisp sautéed bhindi (okra) and roasted flaxseed powder.',
    },
    {
        'id': 'guava-walnut-snack',
        'meal_type': 'Snacks',
        'title': 'Fresh Guava / Pomegranate Bowl with Walnuts & Roasted Chana',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': ['Nuts'],
        'highlights': ['Fruits', 'Nuts', 'Iron-Rich', 'Vitamin C'],
        'nutrients': 'Antioxidants + vitamin C + plant protein crunch',
        'description': 'Low-glycemic Indian fruits (guava, apple, or pomegranate) paired with roasted chickpeas and 2 walnuts for steady afternoon energy.',
    },
    {
        'id': 'buttermilk-makhana',
        'meal_type': 'Snacks',
        'title': 'Spiced Chaas (Buttermilk) & Roasted Makhana',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': ['Dairy'],
        'highlights': ['Curd', 'Hydration', 'Light Snack'],
        'nutrients': 'Hydration + electrolytes + light roasted lotus seeds',
        'description': 'Jeera-mint buttermilk alongside dry-roasted makhana seasoned with a pinch of turmeric and black pepper.',
    },
    {
        'id': 'lauki-chana-dinner',
        'meal_type': 'Dinner',
        'title': 'Light Lauki Chana Dal Khichdi / Millet Bowl with Sautéed Greens',
        'diet_tags': ['Vegetarian', 'Eggetarian', 'Non-Vegetarian'],
        'allergens': [],
        'highlights': ['Dal', 'Vegetables', 'Whole Grains', 'Easy Digestion'],
        'nutrients': 'Gentle evening fiber + plant protein + calming magnesium',
        'description': 'Warm bottle gourd and chana dal cooked with little millet or oats for easy digestion and restful sleep.',
    },
    {
        'id': 'chicken-veg-soup-dinner',
        'meal_type': 'Dinner',
        'title': 'Clear Chicken & Spinach Vegetable Soup with Ragi Roti',
        'diet_tags': ['Non-Vegetarian'],
        'allergens': [],
        'highlights': ['Spinach', 'Vegetables', 'Ragi', 'Lean Protein'],
        'nutrients': 'Warm lean protein + iron + light dinner balance',
        'description': 'Soothing pepper-ginger chicken and vegetable broth served with one soft ragi roti.',
    },
]

YOGA_LIBRARY = [
    {
        'id': 'baddha-konasana',
        'name': 'Baddha Konasana (Butterfly Pose)',
        'category': 'Beginner Yoga',
        'duration_minutes': 5,
        'intensity': 'Gentle',
        'benefits': 'Gently opens the hips and pelvic area, eases menstrual cramping, and promotes relaxation.',
        'instructions': [
            'Sit comfortably on a mat with your spine tall and legs extended forward.',
            'Bend your knees and bring the soles of your feet together near your pelvis.',
            'Hold your ankles gently, relax your shoulders, and let knees soften toward the floor.',
            'Take 8 to 10 slow belly breaths without bouncing forcefully.'
        ],
        'precautions': 'Place folded cushions under knees if you have tight hips or knee discomfort. Stop immediately if you feel sharp groin or knee pain.'
    },
    {
        'id': 'supta-baddha-konasana',
        'name': 'Supta Baddha Konasana (Reclined Goddess Pose)',
        'category': 'Relaxation Exercises',
        'duration_minutes': 8,
        'intensity': 'Restorative',
        'benefits': 'Calms the nervous system, relieves lower abdominal tension, and supports restful sleep.',
        'instructions': [
            'Place a bolster or two folded pillows lengthwise behind your back.',
            'Bring the soles of your feet together and gently recline your spine onto the support.',
            'Rest palms upward beside your hips and close your eyes softly.',
            'Breathe slowly in through the nose and out through the mouth for 5–8 minutes.'
        ],
        'precautions': 'Support outer thighs with pillows so there is zero strain on the lower back. Exit slowly to one side if you feel dizzy.'
    },
    {
        'id': 'bhujangasana',
        'name': 'Bhujangasana (Gentle Cobra Stretch)',
        'category': 'Gentle Stretching',
        'duration_minutes': 4,
        'intensity': 'Low',
        'benefits': 'Stretches the torso, reduces lower-back stiffness, and helps counter prolonged desk sitting.',
        'instructions': [
            'Lie face down on a mat with palms placed softly under your shoulders.',
            'Inhale and press gently into your palms to lift only your chest a few inches.',
            'Keep elbows slightly bent, neck long, and hips grounded on the mat.',
            'Hold for 3–4 slow breaths, then lower gently on an exhale.'
        ],
        'precautions': 'Avoid during pregnancy or acute lower-back injury. Stop immediately if you feel pinching in your lower spine or abdomen.'
    },
    {
        'id': 'balasana',
        'name': 'Balasana (Child’s Pose)',
        'category': 'Gentle Stretching',
        'duration_minutes': 5,
        'intensity': 'Restorative',
        'benefits': 'Soothes lower-back ache, releases pelvic fatigue, and eases mental overwhelm.',
        'instructions': [
            'Kneel on your mat with big toes touching and knees comfortably wide.',
            'Sit back toward your heels and fold your torso forward between your thighs.',
            'Rest your forehead on the mat or a folded towel and stretch arms softly ahead.',
            'Hold for 6–10 slow, grounding breaths.'
        ],
        'precautions': 'Place a folded blanket under ankles or knees if sensitive. Skip deep kneeling if you have knee pain.'
    },
    {
        'id': 'anulom-vilom',
        'name': 'Anulom Vilom (Alternate Nostril Breathing)',
        'category': 'Breathing Exercises',
        'duration_minutes': 6,
        'intensity': 'Gentle',
        'benefits': 'Supports parasympathetic relaxation, lowers perceived stress, and steadies heart rate.',
        'instructions': [
            'Sit comfortably with an upright, relaxed spine.',
            'Gently close your right nostril with your thumb and inhale slowly through your left nostril for 4 counts.',
            'Close your left nostril with your ring finger, release the right, and exhale slowly for 4–6 counts.',
            'Inhale through the right, switch, and exhale through the left to complete one round.'
        ],
        'precautions': 'Never force or hold your breath if you feel lightheaded. Breathe naturally if you have nasal congestion.'
    },
    {
        'id': 'mindful-walk',
        'name': 'Post-Meal Brisk Walking (PCOS Metabolic Support)',
        'category': 'Walking & Fitness',
        'duration_minutes': 20,
        'intensity': 'Moderate',
        'benefits': 'Supports post-meal blood glucose balance, cardiovascular fitness, and steady mood.',
        'instructions': [
            'Wear supportive footwear and start with 3 minutes of easy pacing.',
            'Walk at a conversational brisk pace for 15–20 minutes (ideally after lunch or dinner).',
            'Cool down with 2 minutes of gentle walking and hydrate afterward.'
        ],
        'precautions': 'Stop and rest if you experience dizziness, chest pain, shortness of breath, or joint pain.'
    },
]


@wellness_bp.route('/wellness/nutrition', methods=['GET', 'PUT'])
@token_required
def nutrition_center():
    """Retrieve or update user's nutrition preferences, water log, and personalized Indian meal suggestions."""
    user_id = g.current_user['id']
    today_str = datetime.utcnow().strftime('%Y-%m-%d')

    if request.method == 'PUT':
        data = request.get_json(silent=True) or {}
        diet = str(data.get('dietary_preference', 'Vegetarian')).strip()
        if diet not in ['Vegetarian', 'Eggetarian', 'Non-Vegetarian']:
            diet = 'Vegetarian'
        allergies = data.get('allergies', [])
        if isinstance(allergies, str):
            allergies = [a.strip() for a in allergies.split(',') if a.strip()]
        goals = str(data.get('health_goals', 'Hormonal & Iron Balance')).strip()
        water_goal = data.get('water_goal_glasses', 8)
        try:
            water_goal = max(4, min(16, int(water_goal)))
        except (ValueError, TypeError):
            water_goal = 8

        prefs = upsert_food_preferences(
            user_id=user_id,
            dietary_preference=diet,
            allergies=allergies,
            health_goals=goals,
            water_goal_glasses=water_goal
        )
    else:
        prefs = get_food_preferences(user_id)

    water_today = get_water_log(user_id, today_str)

    # Filter meals by dietary preference & exclude user's allergies
    diet_pref = prefs.get('dietary_preference', 'Vegetarian')
    user_allergies = {a.lower() for a in (prefs.get('allergies') or [])}
    filtered_meals = []
    for meal in INDIAN_MEAL_CATALOG:
        if diet_pref not in meal['diet_tags']:
            continue
        meal_allergens = {a.lower() for a in meal.get('allergens', [])}
        if user_allergies.intersection(meal_allergens):
            continue
        filtered_meals.append(meal)

    return jsonify({
        'status': 'success',
        'preferences': prefs,
        'water_today': water_today,
        'meals': filtered_meals,
        'disclaimer': 'Nutritional suggestions support balanced energy and iron intake and do not cure PCOS or hormonal conditions.'
    }), 200


@wellness_bp.route('/wellness/water', methods=['POST'])
@token_required
def update_water_intake():
    """Record daily water glasses count."""
    data = request.get_json(silent=True) or {}
    log_date = str(data.get('log_date') or datetime.utcnow().strftime('%Y-%m-%d')).strip()
    try:
        glasses = int(data.get('glasses_count', 0))
    except (ValueError, TypeError):
        return jsonify({'error': 'Water glasses count must be a whole number.'}), 400
    if glasses < 0 or glasses > 30:
        return jsonify({'error': 'Water glasses count must be between 0 and 30.'}), 400

    water = upsert_water_log(g.current_user['id'], log_date, glasses)
    return jsonify({'status': 'success', 'water': water}), 200


@wellness_bp.route('/wellness/yoga', methods=['GET', 'POST'])
@token_required
def yoga_guidance():
    """Fetch curated yoga/exercise guidance + user's activity logs, or log a completed session."""
    user_id = g.current_user['id']
    if request.method == 'POST':
        data = request.get_json(silent=True) or {}
        exercise_name = str(data.get('exercise_name', '')).strip()
        if not exercise_name:
            return jsonify({'error': 'Exercise name is required.'}), 400
        try:
            duration = int(data.get('duration_minutes', 15))
            if duration < 1 or duration > 240:
                return jsonify({'error': 'Duration must be between 1 and 240 minutes.'}), 400
        except (ValueError, TypeError):
            return jsonify({'error': 'Duration must be a valid number of minutes.'}), 400

        act_date = str(data.get('activity_date') or datetime.utcnow().strftime('%Y-%m-%d')).strip()
        act_id = save_yoga_activity(user_id, {
            'activity_date': act_date,
            'exercise_name': exercise_name,
            'category': str(data.get('category', 'Beginner Yoga')).strip(),
            'duration_minutes': duration,
            'intensity': str(data.get('intensity', 'Gentle')).strip(),
            'notes': str(data.get('notes', '')).strip(),
        })
        return jsonify({'status': 'success', 'id': act_id, 'message': 'Activity logged successfully.'}), 201

    activities = get_user_yoga_activities(user_id, limit=60)
    return jsonify({
        'status': 'success',
        'exercises': YOGA_LIBRARY,
        'activities': activities,
        'safety_notice': 'Always move within a comfortable range. Stop immediately if any pose or exercise causes sharp pain, dizziness, or discomfort.'
    }), 200


@wellness_bp.route('/wellness/yoga/<int:activity_id>', methods=['DELETE'])
@token_required
def remove_yoga_activity(activity_id):
    deleted = delete_yoga_activity(activity_id, g.current_user['id'])
    if not deleted:
        return jsonify({'error': 'Activity record not found.'}), 404
    return jsonify({'status': 'success', 'message': 'Activity record deleted.'}), 200


@wellness_bp.route('/wellness/mental', methods=['GET'])
@token_required
def get_mental_wellness():
    """Return private mood, journal, and sleep records strictly for g.current_user['id']."""
    user_id = g.current_user['id']
    moods = get_user_mood_records(user_id, limit=60)
    sleeps = get_user_sleep_records(user_id, limit=60)
    return jsonify({
        'status': 'success',
        'mood_records': moods,
        'sleep_records': sleeps,
        'privacy_notice': 'Your mood check-ins and personal journal reflections are strictly private to your account.'
    }), 200


@wellness_bp.route('/wellness/mood', methods=['POST'])
@token_required
def create_mood_entry():
    data = request.get_json(silent=True) or {}
    rec_date = str(data.get('record_date') or datetime.utcnow().strftime('%Y-%m-%d')).strip()
    try:
        stress = int(data.get('stress_level', 3))
        energy = int(data.get('energy_level', 6))
        if not (1 <= stress <= 10) or not (1 <= energy <= 10):
            return jsonify({'error': 'Stress and energy levels must be between 1 and 10.'}), 400
    except (ValueError, TypeError):
        return jsonify({'error': 'Stress and energy levels must be integers between 1 and 10.'}), 400

    rec_id = save_mood_record(g.current_user['id'], {
        'record_date': rec_date,
        'mood': str(data.get('mood', 'Calm')).strip() or 'Calm',
        'stress_level': stress,
        'energy_level': energy,
        'journal_entry': str(data.get('journal_entry', '')).strip(),
        'gratitude_note': str(data.get('gratitude_note', '')).strip(),
    })
    return jsonify({'status': 'success', 'id': rec_id, 'message': 'Mood check-in saved privately.'}), 201


@wellness_bp.route('/wellness/mood/<int:record_id>', methods=['DELETE'])
@token_required
def remove_mood_entry(record_id):
    if not delete_mood_record(record_id, g.current_user['id']):
        return jsonify({'error': 'Mood record not found.'}), 404
    return jsonify({'status': 'success', 'message': 'Mood entry deleted.'}), 200


@wellness_bp.route('/wellness/sleep', methods=['POST'])
@token_required
def create_sleep_entry():
    data = request.get_json(silent=True) or {}
    sleep_date = str(data.get('sleep_date') or datetime.utcnow().strftime('%Y-%m-%d')).strip()
    try:
        hours = float(data.get('hours_slept', 7.0))
        if hours < 0.5 or hours > 20.0:
            return jsonify({'error': 'Sleep hours must be between 0.5 and 20.'}), 400
    except (ValueError, TypeError):
        return jsonify({'error': 'Hours slept must be a valid number.'}), 400

    rec_id = save_sleep_record(g.current_user['id'], {
        'sleep_date': sleep_date,
        'hours_slept': round(hours, 1),
        'sleep_quality': str(data.get('sleep_quality', 'Good')).strip() or 'Good',
        'notes': str(data.get('notes', '')).strip(),
    })
    return jsonify({'status': 'success', 'id': rec_id, 'message': 'Sleep record saved.'}), 201


@wellness_bp.route('/wellness/sleep/<int:record_id>', methods=['DELETE'])
@token_required
def remove_sleep_entry(record_id):
    if not delete_sleep_record(record_id, g.current_user['id']):
        return jsonify({'error': 'Sleep record not found.'}), 404
    return jsonify({'status': 'success', 'message': 'Sleep record deleted.'}), 200


@wellness_bp.route('/wellness/insights', methods=['GET'])
@token_required
def get_combined_insights():
    """
    Aggregates user's recorded cycles, yoga sessions, mood/sleep logs, health reports,
    and PCOS screenings with timeframe filter (week | month | year).
    Only reports facts directly derived from recorded entries.
    """
    user_id = g.current_user['id']
    timeframe = request.args.get('range', 'month').lower()
    days_back = 7 if timeframe == 'week' else (365 if timeframe == 'year' else 30)
    cutoff_str = (datetime.utcnow() - timedelta(days=days_back)).strftime('%Y-%m-%d')

    cycles = [c for c in get_user_cycle_logs(user_id, limit=120) if (c.get('start_date') or '') >= cutoff_str]
    yoga = [y for y in get_user_yoga_activities(user_id, limit=120) if (y.get('activity_date') or '') >= cutoff_str]
    moods = [m for m in get_user_mood_records(user_id, limit=120) if (m.get('record_date') or '') >= cutoff_str]
    sleeps = [s for s in get_user_sleep_records(user_id, limit=120) if (s.get('sleep_date') or '') >= cutoff_str]
    dash = get_user_dashboard_summary(user_id)
    reports = get_user_health_reports(user_id, limit=10)

    return jsonify({
        'status': 'success',
        'range': timeframe,
        'cutoff_date': cutoff_str,
        'cycles': cycles,
        'yoga_activities': yoga,
        'mood_records': moods,
        'sleep_records': sleeps,
        'latest_screening': dash.get('latest_screening'),
        'total_screenings': dash.get('total_screenings', 0),
        'reports': reports,
    }), 200
