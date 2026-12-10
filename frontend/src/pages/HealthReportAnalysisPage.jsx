import React, { useEffect, useState } from 'react';
import {
  FileSearch,
  Upload,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Trash2,
  Loader2,
  ShieldAlert,
  Info,
  Sparkles,
  Eye
} from 'lucide-react';
import {
  analyzeHealthReport,
  getHealthReports,
  deleteHealthReport,
  extractApiError
} from '../services/api';
import { useToast } from '../components/Toast';

const REPORT_TYPES = [
  'Blood Test Report (CBC / Iron)',
  'Thyroid Report (TSH / T3 / T4)',
  'Hormone Test Report (LH / FSH / Testosterone)',
  'PCOS / Metabolic Panel (Insulin / Glucose / AMH)',
  'Pelvic Ultrasound Report',
];

export default function HealthReportAnalysisPage() {
  const { addToast } = useToast();

  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  const [reportType, setReportType] = useState(REPORT_TYPES[2]);
  const [file, setFile] = useState(null);
  const [manualText, setManualText] = useState('');
  const [error, setError] = useState('');
  const [ocrNotice, setOcrNotice] = useState('');

  const loadReports = async () => {
    setLoadingList(true);
    try {
      const res = await getHealthReports();
      const list = res?.reports || [];
      setReports(list);
      if (!selectedReport && list.length > 0) {
        setSelectedReport(list[0]);
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not load previously uploaded reports.'));
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    setError('');
    setOcrNotice('');
    if (!picked) {
      setFile(null);
      return;
    }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    const ext = picked.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(picked.type) && !['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      setError('Unsupported file format. Please upload a PDF, JPG, or PNG file.');
      setFile(null);
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB maximum size.');
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const handleAnalyzeSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setOcrNotice('');

    if (!file && !manualText.trim()) {
      setError('Please upload a PDF/JPG/PNG report or paste the report text to analyze.');
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('report_type', reportType);
      if (file) formData.append('file', file);
      if (manualText.trim()) formData.append('manual_text', manualText.trim());

      const res = await analyzeHealthReport(formData);
      if (res?.ocr_notice) setOcrNotice(res.ocr_notice);
      if (res?.report) {
        setSelectedReport(res.report);
        addToast('Health report analyzed and saved securely!', 'success');
        setFile(null);
        setManualText('');
        loadReports();
      }
    } catch (err) {
      const data = err?.response?.data;
      if (data?.requires_ocr_input) {
        setOcrNotice(data.error);
      } else {
        const msg = extractApiError(err, 'Failed to analyze health report.');
        setError(msg);
        addToast(msg, 'error');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this uploaded report and its analysis?')) return;
    try {
      await deleteHealthReport(id);
      addToast('Health report deleted.', 'success');
      if (selectedReport?.id === id) setSelectedReport(null);
      loadReports();
    } catch (err) {
      addToast(extractApiError(err, 'Failed to delete report.'), 'error');
    }
  };

  const loadSampleReportText = () => {
    setManualText(
      'TSH: 5.4 mIU/L (0.4 - 4.0)\n' +
      'LH: 14.2 IU/L (2.0 - 12.6)\n' +
      'FSH: 5.6 IU/L (3.5 - 12.5)\n' +
      'Total Testosterone: 62 ng/dL (15 - 70)\n' +
      'Fasting Insulin: 19.5 uIU/mL (2.6 - 24.9)\n' +
      'Hemoglobin: 10.9 g/dL (12.0 - 15.5)\n' +
      'Vitamin D: 18 ng/mL (30 - 100)'
    );
    setError('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2 border-b border-purple-100 pb-5">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
          <FileSearch className="w-3.5 h-3.5" />
          <span>AI Medical Report Reader</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          AI Health Report Analysis
        </h1>
        <p className="text-xs text-slate-600 max-w-2xl">
          Upload blood, thyroid, hormone, PCOS, or ultrasound reports (PDF, JPG, PNG). Sakhi parses printed values and reference ranges, highlights out-of-range markers, and explains medical terms simply—without ever inventing missing lab numbers.
        </p>
      </div>

      {/* Non-diagnostic Medical Notice */}
      <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-950 flex items-start space-x-3">
        <ShieldAlert className="w-5 h-5 text-purple-700 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Important Clinical Notice:</strong> AI-generated explanations are strictly informational and educational. They do <strong>not</strong> constitute a medical diagnosis. Missing laboratory values or reference ranges are never invented. Always review results with your doctor or gynecologist.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Upload Form + Previous Reports */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleAnalyzeSubmit}
            className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4"
          >
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
              <Upload className="w-4 h-4 text-purple-600" />
              <span>Upload & Analyze Report</span>
            </h2>

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {ocrNotice && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold flex items-center space-x-1.5">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>OCR Configuration / Text Verification Needed</span>
                </p>
                <p className="leading-relaxed">{ocrNotice}</p>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Report Category
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2.5 text-xs font-semibold"
              >
                {REPORT_TYPES.map((rt) => (
                  <option key={rt} value={rt}>{rt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Upload Report File (PDF, JPG, PNG · Max 10 MB)
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-purple-200 hover:border-purple-400 rounded-2xl p-5 bg-purple-50/30 cursor-pointer transition-colors text-center">
                <Upload className="w-6 h-6 text-purple-600 mb-1.5" />
                <span className="text-xs font-bold text-purple-900">
                  {file ? file.name : 'Click to choose PDF, JPG, or PNG'}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Text PDFs parse locally; images use OCR if configured'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Extracted / Printed Report Text (Optional for PDF)
                </label>
                <button
                  type="button"
                  onClick={loadSampleReportText}
                  className="text-[11px] font-bold text-purple-700 hover:underline"
                >
                  Insert Sample Lab Format
                </button>
              </div>
              <textarea
                rows="5"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Paste test lines directly if uploading a scanned JPG/PNG without OCR configured (e.g. TSH: 5.4 mIU/L (0.4 - 4.0))"
                className="w-full rounded-2xl border border-purple-100 bg-purple-50/20 p-3 text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-xs font-bold text-white shadow-md shadow-purple-200 transition-all disabled:opacity-60 inline-flex items-center justify-center space-x-2"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{analyzing ? 'Analyzing Report...' : 'Analyze Health Report'}</span>
            </button>
          </form>

          {/* Previously Uploaded Reports List */}
          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 border-b border-purple-50 pb-2.5">
              Previous Uploaded Reports ({reports.length})
            </h3>

            {loadingList ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
              </div>
            ) : reports.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No reports analyzed yet. Upload your first lab report above.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {reports.map((rep) => {
                  const active = selectedReport?.id === rep.id;
                  return (
                    <div
                      key={rep.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-purple-50 border-purple-300'
                          : 'bg-slate-50/70 border-slate-200 hover:border-purple-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedReport(rep)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-purple-600 flex-shrink-0" />
                          <span className="text-xs font-bold text-slate-900 truncate">{rep.file_name}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {rep.report_type} · {new Date(rep.created_at).toLocaleDateString()}
                        </p>
                      </button>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => setSelectedReport(rep)}
                          className="p-1.5 text-purple-700 hover:bg-purple-100 rounded-lg"
                          title="View Analysis"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rep.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete Report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Structured Analysis Result */}
        <div className="lg:col-span-7">
          {selectedReport ? (
            <div className="rounded-3xl bg-white border border-purple-100 p-6 sm:p-8 shadow-soft space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                    {selectedReport.report_type}
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    {selectedReport.file_name}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Analyzed on {new Date(selectedReport.created_at).toLocaleString()} · Method: {selectedReport.extraction_method}
                  </p>
                </div>
              </div>

              {/* Simple Summary */}
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 space-y-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-900">
                  Simple Report Summary
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{selectedReport.summary}</p>
              </div>

              {/* Out of Range / Needs Medical Attention */}
              {selectedReport.attention_items?.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-800 flex items-center space-x-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Values Requiring Doctor Attention</span>
                  </h3>
                  <ul className="space-y-1 text-xs text-rose-900 list-disc pl-5">
                    {selectedReport.attention_items.map((item, idx) => (
                      <li key={idx} className="font-semibold">{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Parsed Biomarkers Table */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Extracted Biomarkers & Plain-Language Explanations ({selectedReport.metrics?.length || 0})
                </h3>

                {selectedReport.metrics?.length > 0 ? (
                  <div className="space-y-3">
                    {selectedReport.metrics.map((m, i) => {
                      const out = m.requires_attention;
                      const normal = m.flag === 'normal';
                      return (
                        <div
                          key={i}
                          className={`p-4 rounded-2xl border space-y-2 ${
                            out
                              ? 'bg-rose-50/50 border-rose-200'
                              : normal
                                ? 'bg-emerald-50/40 border-emerald-200'
                                : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900">{m.test_name}</h4>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                out
                                  ? 'bg-rose-100 text-rose-800'
                                  : normal
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">Measured Value</span>
                              <span className="font-bold text-slate-900">{m.measured_value} {m.unit}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">Lab Reference Range</span>
                              <span className="font-semibold text-slate-700">{m.reference_range}</span>
                            </div>
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed">{m.significance}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    No numeric biomarker lines matched automatically. Ensure lines include both test name and value (e.g., <code>TSH: 5.2 mIU/L (0.4 - 4.0)</code>).
                  </p>
                )}
              </div>

              {/* Disclaimer */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                <span>{selectedReport.disclaimer}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-purple-100 p-12 shadow-soft text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                <FileSearch className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Ready to Analyze Your Lab Report</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Upload a blood, thyroid, hormone, PCOS, or ultrasound report on the left—or paste lab lines using the sample button—to see plain-language explanations and out-of-range highlights.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
