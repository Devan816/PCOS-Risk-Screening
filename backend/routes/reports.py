"""
reports.py
----------
AI Health Report Analysis routes for SAKHI (PDF, JPG, PNG upload + extraction + structured summary).
Strictly enforces authenticated user ownership on every endpoint.
"""

import os
from flask import Blueprint, request, jsonify, g
from utils.auth import token_required
from utils.report_analyzer import extract_report_text, analyze_medical_report
from database.db import (
    save_health_report_and_analysis,
    get_user_health_reports,
    get_user_health_report_by_id,
    delete_user_health_report
)

reports_bp = Blueprint('reports', __name__)

ALLOWED_EXTENSIONS = {'.pdf', '.jpg', '.jpeg', '.png'}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


@reports_bp.route('/reports/analyze', methods=['POST'])
@token_required
def upload_and_analyze_report():
    """
    Accepts multipart/form-data (file PDF/JPG/PNG + optional manual_text + report_type)
    or JSON payload with report_text, extracts text, parses explicit lab values and
    printed reference ranges, and persists to SQLite linked strictly to g.current_user['id'].
    """
    file_bytes = b''
    file_name = 'manual_report_entry.txt'
    file_mime = 'text/plain'
    report_type = 'PCOS / Hormone Lab Report'
    manual_text = ''

    if request.content_type and 'multipart/form-data' in request.content_type:
        report_type = str(request.form.get('report_type', report_type)).strip() or report_type
        manual_text = str(request.form.get('manual_text', '')).strip()
        uploaded = request.files.get('file')

        if uploaded and uploaded.filename:
            file_name = os.path.basename(uploaded.filename)
            ext = os.path.splitext(file_name)[1].lower()
            if ext not in ALLOWED_EXTENSIONS:
                return jsonify({'error': 'Unsupported file format. Please upload PDF, JPG, or PNG.'}), 400
            file_bytes = uploaded.read()
            if len(file_bytes) > MAX_FILE_BYTES:
                return jsonify({'error': 'File exceeds maximum 10 MB size limit.'}), 400
            file_mime = uploaded.mimetype or ('application/pdf' if ext == '.pdf' else f'image/{ext.lstrip(".")}')
    else:
        data = request.get_json(silent=True) or {}
        report_type = str(data.get('report_type', report_type)).strip() or report_type
        manual_text = str(data.get('report_text', data.get('manual_text', ''))).strip()
        file_name = str(data.get('file_name', 'pasted_lab_report.txt')).strip() or 'pasted_lab_report.txt'

    if not file_bytes and not manual_text:
        return jsonify({'error': 'Please attach a PDF/JPG/PNG report or paste the report text to analyze.'}), 400

    combined_text, extraction_method, ocr_notice = extract_report_text(
        file_bytes=file_bytes,
        file_name=file_name,
        mime_type=file_mime,
        manual_text=manual_text
    )

    if not combined_text:
        return jsonify({
            'status': 'ocr_required',
            'requires_ocr_input': True,
            'error': ocr_notice or 'No readable text could be extracted from this file. Please paste the lab text values below to analyze without fabricating numbers.'
        }), 422

    analysis = analyze_medical_report(combined_text, report_type=report_type)
    report_id = save_health_report_and_analysis(
        user_id=g.current_user['id'],
        report_type=report_type,
        file_name=file_name,
        file_mime=file_mime,
        file_size=len(file_bytes) if file_bytes else len(combined_text.encode('utf-8')),
        extracted_text=combined_text,
        extraction_method=extraction_method,
        analysis_dict=analysis
    )

    saved = get_user_health_report_by_id(report_id, g.current_user['id'])
    return jsonify({
        'status': 'success',
        'report': saved,
        'ultrasound_notes': analysis.get('ultrasound_notes', []),
        'ocr_notice': ocr_notice
    }), 201


@reports_bp.route('/reports', methods=['GET'])
@token_required
def list_user_reports():
    """Return previously uploaded health reports strictly for the authenticated user."""
    reports = get_user_health_reports(g.current_user['id'], limit=50)
    return jsonify({
        'status': 'success',
        'reports': reports,
        'total': len(reports)
    }), 200


@reports_bp.route('/reports/<int:report_id>', methods=['GET'])
@token_required
def get_single_report(report_id):
    """Fetch a specific uploaded report verifying ownership."""
    report = get_user_health_report_by_id(report_id, g.current_user['id'])
    if not report:
        return jsonify({'error': 'Report not found or unauthorized'}), 404
    return jsonify({'status': 'success', 'report': report}), 200


@reports_bp.route('/reports/<int:report_id>', methods=['DELETE'])
@token_required
def remove_report(report_id):
    """Delete an uploaded report verifying ownership."""
    deleted = delete_user_health_report(report_id, g.current_user['id'])
    if not deleted:
        return jsonify({'error': 'Report not found or unauthorized'}), 404
    return jsonify({'status': 'success', 'message': 'Health report deleted successfully.'}), 200
