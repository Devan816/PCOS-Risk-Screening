import uuid
import re
import math

def generate_session_id():
    """Generates a clean anonymous session reference ID."""
    unique_suffix = uuid.uuid4().hex[:6].upper()
    return f"PCOS-{unique_suffix}"

def calculate_bmi(height_cm, weight_kg):
    """Calculates BMI from height in cm and weight in kg."""
    try:
        h_m = float(height_cm) / 100.0
        w_kg = float(weight_kg)
        if h_m <= 0 or w_kg <= 0:
            return None
        return round(w_kg / (h_m ** 2), 1)
    except (ValueError, TypeError, ZeroDivisionError):
        return None

def get_bmi_category(bmi):
    """Returns clinical BMI category and contextual note."""
    if bmi is None:
        return {'category': 'Unknown', 'note': 'Could not calculate BMI.'}
    if bmi < 18.5:
        return {'category': 'Underweight', 'note': 'Below typical reference range.'}
    elif bmi < 25.0:
        return {'category': 'Normal Weight', 'note': 'Within standard reference range.'}
    elif bmi < 30.0:
        return {'category': 'Overweight', 'note': 'Slightly above reference range.'}
    else:
        return {'category': 'Obese Range', 'note': 'Elevated metabolic co-factor. Not used alone to predict PCOS.'}

def validate_screening_payload(data):
    """
    Validates screening questionnaire inputs.
    Returns: (is_valid, error_message)
    """
    if not isinstance(data, dict):
        return False, "Payload must be a JSON object."
        
    # Required numeric fields
    try:
        age = int(data.get('age', 0))
        if age < 12 or age > 75:
            return False, "Age must be between 12 and 75 years."
    except (ValueError, TypeError):
        return False, "Age must be a valid integer."
        
    try:
        height_cm = float(data.get('height_cm', 0))
        if not math.isfinite(height_cm) or height_cm < 90 or height_cm > 230:
            return False, "Height must be between 90 cm and 230 cm."
    except (ValueError, TypeError):
        return False, "Height must be a valid number."
        
    try:
        weight_kg = float(data.get('weight_kg', 0))
        if not math.isfinite(weight_kg) or weight_kg < 25 or weight_kg > 250:
            return False, "Weight must be between 25 kg and 250 kg."
    except (ValueError, TypeError):
        return False, "Weight must be a valid number."
        
    # Validate dropdown / radio options
    valid_history = ['Yes', 'No', 'Unknown']
    if data.get('family_history') not in valid_history:
        return False, f"Family history must be one of: {', '.join(valid_history)}"
        
    valid_regularity = ['Regular', 'Irregular', 'Absent']
    if data.get('cycle_regularity') not in valid_regularity:
        return False, f"Cycle regularity must be one of: {', '.join(valid_regularity)}"
        
    valid_missed = ['Never', 'Occasionally', 'Frequently', 'Several months']
    if data.get('missed_periods') not in valid_missed:
        return False, f"Missed periods frequency must be one of: {', '.join(valid_missed)}"
        
    valid_diag = ['Yes', 'No', 'Unsure']
    if data.get('prior_diagnosis') not in valid_diag:
        return False, f"Prior diagnosis must be one of: {', '.join(valid_diag)}"
        
    valid_meds = ['Yes', 'No', 'Prefer not to say']
    if data.get('hormonal_medication') not in valid_meds:
        return False, f"Hormonal medication must be one of: {', '.join(valid_meds)}"

    try:
        cycle_length = int(data.get('cycle_length', 0))
        if cycle_length < 15 or cycle_length > 120:
            return False, "Cycle length must be between 15 and 120 days."
    except (ValueError, TypeError):
        return False, "Cycle length must be a valid integer."

    try:
        period_duration = int(data.get('period_duration', 0))
        if period_duration < 1 or period_duration > 14:
            return False, "Period duration must be between 1 and 14 days."
    except (ValueError, TypeError):
        return False, "Period duration must be a valid integer."

    if not isinstance(data.get('symptoms', []), list):
        return False, "Symptoms must be a JSON list."

    if data.get('notes') is not None and len(str(data.get('notes'))) > 2000:
        return False, "Notes must not exceed 2000 characters."
        
    return True, None
