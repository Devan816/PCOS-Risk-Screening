"""
report_analyzer.py
------------------
Extracts text from uploaded medical lab reports (PDF / JPG / PNG) and parses
measured biomarkers, units, and printed laboratory reference ranges.

Strict Rules:
- NEVER invent missing laboratory values or reference ranges.
- If a reference range is absent in the document, explicitly state that it was not supplied.
- Informational educational analysis only; not a medical diagnosis.
"""

import os
import re
import zlib
import json
import base64
import shutil
import subprocess
import tempfile
import urllib.request
import urllib.error


MEDICAL_DISCLAIMER = (
    "Informational Notice: This AI-assisted report summary is for personal awareness and education only. "
    "It is NOT a medical diagnosis. Always review your complete laboratory report and clinical context "
    "with a qualified physician, gynecologist, or endocrinologist."
)

# Known clinical biomarker metadata (plain-language explanations ONLY; NO invented reference ranges!)
BIOMARKER_CATALOG = [
    {
        'key': 'tsh',
        'name': 'Thyroid Stimulating Hormone (TSH)',
        'aliases': [r'\btsh\b', r'thyroid\s+stimulating\s+hormone', r's\.?\s*tsh'],
        'plain_meaning': 'TSH is released by the pituitary gland to regulate thyroid hormone production, which affects metabolism, energy, and menstrual regularity.',
        'high_note': 'A value above the lab reference range can reflect an underactive thyroid (hypothyroidism), which frequently overlaps with irregular periods and fatigue.',
        'low_note': 'A value below the lab reference range can indicate an overactive thyroid (hyperthyroidism) and warrants physician review.',
    },
    {
        'key': 'free_t4',
        'name': 'Free T4 (Thyroxine)',
        'aliases': [r'\bfree\s*t4\b', r'\bft4\b', r'\bt4\s*,?\s*free\b'],
        'plain_meaning': 'Free T4 measures active circulating thyroid hormone available to body tissues.',
        'high_note': 'Elevated Free T4 above reference range may point toward hyperthyroidism.',
        'low_note': 'Reduced Free T4 below reference range may suggest hypothyroidism.',
    },
    {
        'key': 'free_t3',
        'name': 'Free T3 (Triiodothyronine)',
        'aliases': [r'\bfree\s*t3\b', r'\bft3\b'],
        'plain_meaning': 'Free T3 is the biologically active thyroid hormone influencing metabolic rate.',
        'high_note': 'Above the printed reference range; discuss with your clinician alongside TSH.',
        'low_note': 'Below the printed reference range; discuss with your clinician alongside TSH.',
    },
    {
        'key': 'lh',
        'name': 'Luteinizing Hormone (LH)',
        'aliases': [r'\blh\b', r'luteinizing\s+hormone', r's\.?\s*lh'],
        'plain_meaning': 'LH triggers ovulation mid-cycle and stimulates ovarian hormone production. In PCOS evaluation, doctors often inspect LH relative to FSH and cycle day.',
        'high_note': 'LH above the cycle-phase reference range can occur mid-cycle (ovulation surge) or in ovulatory imbalance patterns.',
        'low_note': 'LH below the cycle-phase reference range should be interpreted against the day of your menstrual cycle.',
    },
    {
        'key': 'fsh',
        'name': 'Follicle Stimulating Hormone (FSH)',
        'aliases': [r'\bfsh\b', r'follicle\s+stimulating\s+hormone', r's\.?\s*fsh'],
        'plain_meaning': 'FSH stimulates ovarian follicles to mature before ovulation.',
        'high_note': 'Elevated FSH outside the cycle-phase reference range warrants endocrinology or gynecology follow-up.',
        'low_note': 'Low FSH outside the cycle-phase reference range should be reviewed with cycle timing in mind.',
    },
    {
        'key': 'testosterone',
        'name': 'Testosterone (Total / Free)',
        'aliases': [r'free\s+testosterone', r'total\s+testosterone', r'\btestosterone\b'],
        'plain_meaning': 'Testosterone is an androgen hormone naturally present in women in small amounts; higher levels can relate to acne, excess facial/body hair, or delayed ovulation.',
        'high_note': 'Above the supplied reference range; clinically relevant to hyperandrogenism evaluation in PCOS.',
        'low_note': 'Below the supplied reference range; discuss significance with your healthcare provider.',
    },
    {
        'key': 'dheas',
        'name': 'DHEA-Sulfate (DHEA-S)',
        'aliases': [r'dhea[-\s]*s(?:ulfate)?'],
        'plain_meaning': 'DHEA-S is an adrenal androgen precursor often checked to differentiate ovarian vs. adrenal androgen elevation.',
        'high_note': 'Above the lab reference range; discuss adrenal/endocrine follow-up with your doctor.',
        'low_note': 'Below the lab reference range; discuss clinical relevance with your doctor.',
    },
    {
        'key': 'prolactin',
        'name': 'Prolactin',
        'aliases': [r'\bprolactin\b', r's\.?\s*prolactin'],
        'plain_meaning': 'Prolactin is a pituitary hormone. Doctors test it to rule out other causes of irregular or missed periods before confirming PCOS.',
        'high_note': 'Elevated prolactin can delay ovulation and mimic PCOS-like cycle irregularities.',
        'low_note': 'Below reference range; typically interpreted alongside other pituitary labs.',
    },
    {
        'key': 'amh',
        'name': 'Anti-Müllerian Hormone (AMH)',
        'aliases': [r'\bamh\b', r'anti[-\s]*m[uü]llerian'],
        'plain_meaning': 'AMH reflects small developing ovarian follicles. Higher AMH is frequently observed when multiple small follicles are present.',
        'high_note': 'Above age-specific reference range; often correlates with higher small-follicle counts seen in PCO morphology.',
        'low_note': 'Below age-specific reference range; discuss ovarian reserve context with a gynecologist.',
    },
    {
        'key': 'fasting_insulin',
        'name': 'Fasting Insulin',
        'aliases': [r'fasting\s+insulin', r'insulin[\s,]+fasting', r'\binsulin\b'],
        'plain_meaning': 'Insulin helps move glucose from blood into cells. Elevated fasting insulin can indicate insulin resistance, a common metabolic co-factor in PCOS.',
        'high_note': 'Above the supplied reference range; suggests increased insulin demand worth discussing with your physician.',
        'low_note': 'Below the supplied reference range; confirm fasting state and review with your doctor.',
    },
    {
        'key': 'fasting_glucose',
        'name': 'Fasting Blood Glucose',
        'aliases': [r'fasting\s+(?:blood\s+)?glucose', r'fasting\s+sugar', r'\bfbs\b'],
        'plain_meaning': 'Measures baseline blood sugar after an overnight fast.',
        'high_note': 'Above the supplied reference range; warrants follow-up glucose/HbA1c testing with your clinician.',
        'low_note': 'Below the supplied reference range; monitor symptoms and consult a physician.',
    },
    {
        'key': 'hba1c',
        'name': 'HbA1c (Glycated Hemoglobin)',
        'aliases': [r'\bhba1c\b', r'\ba1c\b', r'glycated\s+hemoglobin'],
        'plain_meaning': 'Reflects average blood sugar control over roughly the past 2 to 3 months.',
        'high_note': 'Above the reference range; indicates elevated multi-month glucose average requiring medical guidance.',
        'low_note': 'Below reference range; interpret alongside red blood cell / hemoglobin values.',
    },
    {
        'key': 'hemoglobin',
        'name': 'Hemoglobin (Hb)',
        'aliases': [r'\bhemoglobin\b', r'\bhaemoglobin\b', r'\bhb\b(?![\da-z])'],
        'plain_meaning': 'Hemoglobin carries oxygen in red blood cells. Low levels can cause fatigue and may be linked to heavy menstrual bleeding or iron deficiency.',
        'high_note': 'Above reference range; discuss hydration and CBC context with your physician.',
        'low_note': 'Below reference range; may suggest anemia—especially important if you experience heavy periods or fatigue.',
    },
    {
        'key': 'ferritin',
        'name': 'Serum Ferritin (Iron Stores)',
        'aliases': [r'\bferritin\b'],
        'plain_meaning': 'Ferritin reflects stored iron in the body. Adequate iron stores support energy, hair health, and recovery from menstruation.',
        'high_note': 'Above reference range; discuss inflammation or iron status with your doctor.',
        'low_note': 'Below reference range; indicates depleted iron stores that can contribute to fatigue and hair shedding.',
    },
    {
        'key': 'vitamin_d',
        'name': 'Vitamin D (25-OH)',
        'aliases': [r'vitamin\s*d\b', r'25[-\s]*oh\s*vitamin\s*d'],
        'plain_meaning': 'Vitamin D supports bone strength, mood regulation, immune balance, and insulin sensitivity.',
        'high_note': 'Above reference range; review supplementation dosage with your clinician.',
        'low_note': 'Below reference range; common insufficiency that a doctor can address safely.',
    },
    {
        'key': 'vitamin_b12',
        'name': 'Vitamin B12',
        'aliases': [r'vitamin\s*b[-\s]*12\b', r'\bb12\b'],
        'plain_meaning': 'Vitamin B12 supports nerve function, red blood cell formation, and energy metabolism.',
        'high_note': 'Above reference range; review recent supplements with your doctor.',
        'low_note': 'Below reference range; common especially in vegetarian diets and linked to fatigue.',
    },
]


def _extract_pdf_text_pure_python(file_bytes: bytes) -> str:
    """
    Lightweight pure-Python PDF text extractor (supports pypdf if installed,
    plus built-in zlib FlateDecode stream & PDF BT/ET text operator parsing).
    """
    # Try pypdf / PyPDF2 first if available in environment
    try:
        import io
        try:
            from pypdf import PdfReader
        except ImportError:
            from PyPDF2 import PdfReader
        reader = PdfReader(io.BytesIO(file_bytes))
        pages_text = [p.extract_text() or '' for p in reader.pages]
        joined = "\n".join(pages_text).strip()
        if joined:
            return joined
    except Exception:
        pass

    # Fallback: Pure-Python FlateDecode + PDF text literal extraction
    extracted_chunks = []
    # Find stream ... endstream blocks
    for match in re.finditer(rb'stream[\r\n]+(.*?)[\r\n]+endstream', file_bytes, re.DOTALL):
        raw_stream = match.group(1)
        decompressed = None
        for wbits in (zlib.MAX_WBITS, -zlib.MAX_WBITS):
            try:
                decompressed = zlib.decompress(raw_stream, wbits)
                break
            except Exception:
                continue
        target = decompressed if decompressed is not None else raw_stream
        try:
            text_stream = target.decode('latin-1', errors='ignore')
        except Exception:
            continue

        # Extract literal strings inside (...) before Tj / TJ operators
        for str_match in re.finditer(r'\(([^()\\]*(?:\\.[^()\\]*)*)\)', text_stream):
            s = str_match.group(1)
            s = s.replace(r'\(', '(').replace(r'\)', ')').replace(r'\\', '\\')
            printable = ''.join(ch for ch in s if ch.isprintable() or ch in '\n\t ')
            if printable.strip():
                extracted_chunks.append(printable)

    return "\n".join(extracted_chunks).strip()


def _extract_via_tesseract(file_bytes: bytes, ext: str) -> str:
    """Optional local Tesseract OCR if installed and configured."""
    tesseract_bin = os.environ.get('TESSERACT_CMD') or shutil.which('tesseract')
    if not tesseract_bin:
        return ''
    if ext not in ('.jpg', '.jpeg', '.png'):
        return ''

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            tmp.write(file_bytes)
            tmp_path = tmp.name
        proc = subprocess.run(
            [tesseract_bin, tmp_path, 'stdout', '--psm', '6'],
            capture_output=True,
            text=True,
            timeout=20
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return proc.stdout.strip()
    except Exception:
        return ''
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
    return ''


def _extract_via_gemini_api(file_bytes: bytes, mime_type: str) -> str:
    """
    Optional Gemini Vision OCR integration using GEMINI_API_KEY env var on the backend.
    Extracts ONLY text/values explicitly printed on the uploaded medical report.
    """
    api_key = os.environ.get('GEMINI_API_KEY', '').strip()
    if not api_key:
        return ''

    b64_data = base64.b64encode(file_bytes).decode('utf-8')
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            "Transcribe all laboratory test names, measured values, units, and printed "
                            "reference ranges (or ultrasound impression text) verbatim from this medical report. "
                            "Format one test per line as: Test Name: Value Unit (Ref: Low - High). "
                            "Do NOT invent any missing numbers or reference ranges."
                        )
                    },
                    {
                        "inline_data": {
                            "mime_type": mime_type,
                            "data": b64_data
                        }
                    }
                ]
            }
        ],
        "generationConfig": {"temperature": 0.0}
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            body = json.loads(resp.read().decode('utf-8'))
            candidates = body.get('candidates') or []
            if candidates:
                parts = candidates[0].get('content', {}).get('parts', [])
                return "\n".join(p.get('text', '') for p in parts).strip()
    except Exception:
        return ''
    return ''


def extract_report_text(file_bytes: bytes, file_name: str, mime_type: str, manual_text: str = ''):
    """
    Attempt text extraction from PDF / JPG / PNG, combining optional manual OCR verification text.
    Returns (combined_text, extraction_method, ocr_notice)
    """
    ext = os.path.splitext(file_name or '')[1].lower()
    extracted = ''
    method = 'manual_text'
    ocr_notice = None

    if file_bytes:
        if ext == '.pdf' or mime_type == 'application/pdf':
            extracted = _extract_pdf_text_pure_python(file_bytes)
            if extracted:
                method = 'pdf_text_parser'
        if not extracted and ext in ('.jpg', '.jpeg', '.png'):
            extracted = _extract_via_tesseract(file_bytes, ext)
            if extracted:
                method = 'tesseract_ocr'
        if not extracted and (os.environ.get('GEMINI_API_KEY') or '').strip():
            extracted = _extract_via_gemini_api(file_bytes, mime_type)
            if extracted:
                method = 'gemini_vision_ocr'

    manual_clean = (manual_text or '').strip()
    if extracted and manual_clean:
        combined = f"{extracted}\n{manual_clean}".strip()
        method = f"{method}+user_verified"
    elif extracted:
        combined = extracted
    else:
        combined = manual_clean

    if not combined:
        if ext in ('.jpg', '.jpeg', '.png') or ext == '.pdf':
            ocr_notice = (
                "Automatic image/scanned-PDF OCR requires setting GEMINI_API_KEY or TESSERACT_CMD in backend/.env. "
                "You can also paste the printed test lines from your report below to analyze values immediately without inventing data."
            )

    return combined, method, ocr_notice


def _parse_line_biomarker(line: str):
    """
    Given a single report line, try matching a known biomarker and extracting:
    - numeric value (explicitly present on the line)
    - unit (explicitly present after value)
    - reference range low/high (ONLY if explicitly printed on the line)
    """
    clean_line = line.strip()
    if not clean_line:
        return None

    matched_spec = None
    match_end = 0
    for spec in BIOMARKER_CATALOG:
        for pattern in spec['aliases']:
            m = re.search(pattern, clean_line, re.IGNORECASE)
            if m:
                matched_spec = spec
                match_end = m.end()
                break
        if matched_spec:
            break

    if not matched_spec:
        return None

    # Search remainder of line (after biomarker name) for value, unit, and optional reference range
    tail = clean_line[match_end:]
    # Avoid confusing "25-OH" or "B12" numbers with the measured value if matched alias ended early
    val_match = re.search(r'[:=\-\s]*([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z%µμ/]+(?:/[a-zA-Z0-9]+)?)?', tail)
    if not val_match:
        return None

    try:
        measured_value = float(val_match.group(1))
    except (ValueError, TypeError):
        return None

    unit = (val_match.group(2) or '').strip()
    after_val = tail[val_match.end():]

    # Look for explicit reference range like (0.4 - 4.0), Ref: 0.4-4.0, [10 - 50], 0.4 to 4.0
    ref_low = None
    ref_high = None
    ref_text = None

    range_match = re.search(
        r'([0-9]+(?:\.[0-9]+)?)\s*(?:-|–|—|\bto\b)\s*([0-9]+(?:\.[0-9]+)?)',
        after_val,
        re.IGNORECASE
    )
    if range_match:
        try:
            r1 = float(range_match.group(1))
            r2 = float(range_match.group(2))
            if r2 >= r1:
                ref_low, ref_high = r1, r2
                ref_text = f"{range_match.group(1)} – {range_match.group(2)}"
        except (ValueError, TypeError):
            pass

    # Determine status ONLY if printed reference range was extracted
    status = 'Reference Range Not Provided'
    flag = 'unknown'
    significance = matched_spec['plain_meaning']
    requires_attention = False

    if ref_low is not None and ref_high is not None:
        if measured_value < ref_low:
            status = 'Below Reference Range'
            flag = 'low'
            significance = matched_spec['low_note']
            requires_attention = True
        elif measured_value > ref_high:
            status = 'Above Reference Range'
            flag = 'high'
            significance = matched_spec['high_note']
            requires_attention = True
        else:
            status = 'Within Reference Range'
            flag = 'normal'
            significance = f"Measured within your laboratory's printed range ({ref_text}). {matched_spec['plain_meaning']}"

    return {
        'test_name': matched_spec['name'],
        'measured_value': measured_value,
        'unit': unit or 'Unit not specified',
        'reference_range': ref_text or 'Not provided in uploaded text',
        'status': status,
        'flag': flag,
        'plain_meaning': matched_spec['plain_meaning'],
        'significance': significance,
        'requires_attention': requires_attention,
        'source_line': clean_line[:180],
    }


def analyze_medical_report(report_text: str, report_type: str = 'General Lab Report'):
    """
    Analyze extracted text from blood, thyroid, hormone, PCOS, or ultrasound reports.
    Never invents missing lab values or reference ranges.
    """
    text = (report_text or '').strip()
    lines = [ln.strip() for ln in re.split(r'[\r\n]+', text) if ln.strip()]

    metrics = []
    seen_keys = set()
    for line in lines:
        parsed = _parse_line_biomarker(line)
        if parsed and parsed['test_name'] not in seen_keys:
            seen_keys.add(parsed['test_name'])
            metrics.append(parsed)

    # Check for ultrasound / PCOS descriptive keywords
    ultrasound_notes = []
    lower_text = text.lower()
    if any(k in lower_text for k in ['polycystic', 'follicle', 'ovarian volume', 'pcod', 'pcos', 'ultrasound', 'usg']):
        if 'polycystic' in lower_text or 'multiple' in lower_text and 'follicle' in lower_text:
            ultrasound_notes.append(
                "The text mentions polycystic ovarian morphology / multiple follicles. In clinical guidelines, ultrasound appearance is evaluated alongside cycle regularity and hormone labs by a gynecologist."
            )
        if 'endometrial' in lower_text or 'endometrium' in lower_text:
            ultrasound_notes.append(
                "Endometrial lining notes were detected; thickness varies naturally depending on the phase of your menstrual cycle."
            )

    attention_items = [
        f"{m['test_name']}: {m['measured_value']} {m['unit']} ({m['status']} vs. {m['reference_range']})"
        for m in metrics
        if m['requires_attention']
    ]

    if metrics:
        out_count = len(attention_items)
        summary = (
            f"Identified {len(metrics)} laboratory marker(s) from your {report_type}. "
            + (
                f"{out_count} marker(s) appear outside the printed laboratory reference range and merit discussion with a doctor."
                if out_count > 0
                else "All parsed markers with printed reference ranges fall within the supplied bounds."
            )
        )
    elif ultrasound_notes:
        summary = f"Reviewed descriptive ultrasound findings in your {report_type}. No numeric blood biomarkers were detected in the text."
    else:
        summary = (
            f"Saved your {report_type} text ({len(text)} characters), but standard test-value lines could not be matched automatically. "
            "Check that each test appears on a line with its name, measured number, and reference range (e.g., TSH: 4.8 mIU/L (0.4-4.0))."
        )

    return {
        'summary': summary,
        'metrics': metrics,
        'attention_items': attention_items,
        'ultrasound_notes': ultrasound_notes,
        'disclaimer': MEDICAL_DISCLAIMER,
    }
