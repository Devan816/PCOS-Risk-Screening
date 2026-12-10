import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import {
  Activity,
  Calendar,
  HeartPulse,
  Download,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Stethoscope,
  Info,
  Scale,
  Brain,
  ListChecks,
  Printer,
  Copy,
  Check,
  Loader2
} from 'lucide-react';
import { getScreeningById, getMlInfo } from '../services/api';
import { generatePdfReport } from '../utils/pdfReport';
import DisclaimerBanner from '../components/DisclaimerBanner';
import { useToast } from '../components/Toast';

const AnalysisPage = () => {
  const { sessionId } = useParams();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [screeningData, setScreeningData] = useState(null);
  const [resultData, setResultData] = useState(null);
  const [mlMetadata, setMlMetadata] = useState(null);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const doctorQuestions = [
    'Would you recommend a pelvic ultrasound to check for polycystic ovarian morphology?',
    'Can we run a comprehensive hormone panel (LH, FSH, Total & Free Testosterone, DHEA-S)?',
    'Should we evaluate fasting insulin and glucose tolerance (HOMA-IR)?',
    'Could my cycle variations or symptoms be related to thyroid (TSH) or prolactin imbalances?',
    'What evidence-based nutritional or lifestyle strategies are most suitable for my metabolic profile?',
    'If medication is warranted, what are the pros and cons of hormonal regulation vs insulin sensitizers?',
  ];

  useEffect(() => {
    const fetchData = async () => {
      // 1. Check local session storage first
      const cached = sessionStorage.getItem('last_screening_result');
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed.session_id === sessionId || !sessionId) {
            setScreeningData({
              ...parsed.data,
              session_id: parsed.session_id,
              id: parsed.id,
            });
            setResultData(parsed.result);
          }
        } catch (e) {
          console.warn('Cache error', e);
        }
      }

      // 2. Fetch screening if needed
      if (sessionId && (!screeningData || screeningData.session_id !== sessionId)) {
        try {
          const res = await getScreeningById(sessionId);
          const raw = res.screening;
          setScreeningData(raw);
          setResultData({
            risk_category: raw.risk_category,
            risk_score: raw.risk_score,
            contributing_factors: raw.contributing_factors,
            recommendations: raw.recommendations,
            model_name: raw.model_name,
          });
        } catch (err) {
          console.error('Fetch error:', err);
        }
      }

      // 3. Fetch ML model metadata for comparison & feature importance
      try {
        const mlRes = await getMlInfo();
        setMlMetadata(mlRes.metadata);
      } catch (err) {
        console.warn('Could not fetch ML metadata', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [sessionId]);

  const handleDownloadPdf = () => {
    if (!screeningData || !resultData) return;
    setGeneratingPdf(true);
    try {
      generatePdfReport(screeningData, resultData);
      addToast('Detailed Medical PDF downloaded successfully!', 'success');
    } catch (e) {
      addToast('Failed to download PDF report.', 'error');
    } finally {
      setTimeout(() => setGeneratingPdf(false), 800);
    }
  };

  const handleCopyQuestions = () => {
    const formatted = doctorQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n\n');
    navigator.clipboard.writeText(formatted);
    setCopiedQuestions(true);
    addToast('Doctor checklist questions copied to clipboard!', 'info');
    setTimeout(() => setCopiedQuestions(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-purple-200 border-t-purple-600 animate-spin"></div>
        <p className="text-sm font-semibold text-purple-900">Assembling In-Depth Clinical Analytics...</p>
      </div>
    );
  }

  if (!screeningData || !resultData) {
    return (
      <div className="max-w-xl mx-auto my-16 px-4 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
          <Activity className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">No Screening Active</h2>
        <p className="text-sm text-slate-500">Please complete a screening to view the comprehensive analysis.</p>
        <div className="flex justify-center space-x-3">
          <Link
            to="/screening"
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-700 transition-colors"
          >
            <span>Start Screening</span>
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl border border-purple-200 text-purple-800 font-semibold hover:bg-purple-50 transition-colors"
          >
            <span>View Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  // Domain Breakdown Calculation
  const symptoms = screeningData.symptoms || [];
  const hasSym = (kw) => symptoms.some((s) => s.toLowerCase().includes(kw.toLowerCase()));

  const domainScores = [
    {
      domain: 'Ovulatory Health',
      score: screeningData.cycle_regularity !== 'Regular' ? 85 : 20,
      fullMark: 100,
    },
    {
      domain: 'Hyperandrogenism',
      score: (hasSym('facial') || hasSym('hirsutism') ? 45 : 0) + (hasSym('acne') ? 30 : 0) + (hasSym('thinning') ? 25 : 0),
      fullMark: 100,
    },
    {
      domain: 'Metabolic Signs',
      score: (hasSym('patches') || hasSym('darkened') ? 50 : 0) + (hasSym('weight') ? 35 : 0) + (parseFloat(screeningData.bmi) >= 28 ? 15 : 0),
      fullMark: 100,
    },
    {
      domain: 'Neurological / Mood',
      score: (hasSym('mood') ? 50 : 0) + (hasSym('fatigue') ? 50 : 0),
      fullMark: 100,
    },
    {
      domain: 'Genetic Susceptibility',
      score: screeningData.family_history === 'Yes' ? 80 : screeningData.family_history === 'Unknown' ? 40 : 10,
      fullMark: 100,
    },
  ];

  // Cycle vs Standard Benchmark Data
  const cycleComparisonData = [
    { name: 'Healthy Standard', days: 28, fill: '#10B981' },
    { name: 'Your Reported Cycle', days: parseInt(screeningData.cycle_length, 10) || 28, fill: '#8B5CF6' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-purple-100 gap-4">
        <div>
          <Link
            to={`/result/${screeningData.session_id}`}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-purple-700 hover:text-purple-900 mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Screening Result</span>
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Detailed Clinical Risk Analysis
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Rotterdam Diagnostic Criteria & Feature Contribution Breakdown (Session: {screeningData.session_id})
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-rose-500 hover:from-purple-700 hover:to-rose-600 shadow-md shadow-purple-200 transition-all disabled:opacity-75"
          >
            {generatingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Report (PDF)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 1. VISUAL CHARTS ROW: Domain Radar & Cycle Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Radar Chart: Clinical Domains */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-purple-100 shadow-soft space-y-4">
          <div className="border-b border-purple-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">Clinical Symptom Domain Profile</h3>
            <p className="text-xs text-slate-500">Distribution across 5 core endocrine and physiological domains</p>
          </div>

          <div className="h-72 w-full min-h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={domainScores}>
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis dataKey="domain" tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <Radar
                  name="Your Profile"
                  dataKey="score"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.35}
                />
                <Tooltip
                  formatter={(value) => [`${value} / 100`, 'Domain Load']}
                  contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E9D5FF' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400 text-center">
            Higher values indicate higher concentration of reported symptoms in that specific clinical category.
          </p>
        </div>

        {/* Bar Chart: Cycle Benchmark */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-purple-100 shadow-soft space-y-4 flex flex-col justify-between">
          <div className="border-b border-purple-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">Cycle Length Comparison</h3>
            <p className="text-xs text-slate-500">Reported cycle length compared to standard 28-day reference</p>
          </div>

          <div className="h-60 w-full min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cycleComparisonData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} />
                <YAxis unit=" d" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [`${value} days`, 'Cycle Length']}
                  contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0' }}
                />
                <Bar dataKey="days" radius={[8, 8, 0, 0]}>
                  {cycleComparisonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3.5 rounded-2xl bg-purple-50/60 border border-purple-100 text-xs text-slate-600">
            <span className="font-semibold text-purple-900">Clinical Context:</span> Cycles extending beyond 35 days (oligomenorrhea) strongly suggest infrequent or irregular ovulation.
          </div>
        </div>

      </div>

      {/* 2. ROTTERDAM CONSENSUS CRITERIA CARD */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft space-y-6">
        <div className="border-b border-purple-100 pb-4">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold mb-2">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Clinical Evaluation Framework</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            The Rotterdam 2003 Diagnostic Consensus
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            In formal clinical practice, a physician diagnoses PCOS when at least <strong className="text-purple-900">2 of the following 3 criteria</strong> are met, with other mimicking disorders ruled out.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* Pillar 1 */}
          <div className="p-5 rounded-2xl bg-purple-50/50 border border-purple-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-700 uppercase tracking-wide">Pillar 1</span>
              {screeningData.cycle_regularity !== 'Regular' ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-200 text-purple-800">Symptom Reported</span>
              ) : (
                <span className="text-[10px] font-medium text-slate-400">Regular Cycle</span>
              )}
            </div>
            <h4 className="text-sm font-bold text-slate-800">Oligo- or Anovulation</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Infrequent menstrual cycles (oligomenorrhea, &gt;35 days apart) or completely absent menstruation (amenorrhea).
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="p-5 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-700 uppercase tracking-wide">Pillar 2</span>
              {hasSym('facial') || hasSym('acne') || hasSym('thinning') ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-200 text-rose-800">Symptom Reported</span>
              ) : (
                <span className="text-[10px] font-medium text-slate-400">No Signs Reported</span>
              )}
            </div>
            <h4 className="text-sm font-bold text-slate-800">Hyperandrogenism</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Clinical signs (hirsutism, cystic acne, hair thinning) or biochemical proof of elevated circulating androgens (blood test).
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="p-5 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wide">Pillar 3</span>
              <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full">Imaging Required</span>
            </div>
            <h4 className="text-sm font-bold text-slate-800">Polycystic Ovarian Morphology</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pelvic ultrasound demonstrating &ge;20 small follicles (2–9 mm) or ovarian volume &ge;10 ml. Cannot be screened via questionnaire alone.
            </p>
          </div>

        </div>
      </div>

      {/* 3. BMI ANALYSIS & LIMITATIONS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft space-y-4">
        <div className="flex items-center space-x-3 border-b border-purple-100 pb-4">
          <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">BMI Analysis & Medical Limitations</h3>
            <p className="text-xs text-slate-500">Why body mass index is never treated as a standalone risk predictor</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <p>
              Your calculated BMI is <strong className="text-purple-900 font-bold">{screeningData.bmi} kg/m²</strong> ({screeningData.bmi_info?.category || 'Standard'}).
            </p>
            <p>
              In our machine learning pipeline, BMI is included strictly as a metabolic co-factor. Up to <strong>20–30% of women diagnosed with PCOS have normal BMI (known clinically as "Lean PCOS")</strong>.
            </p>
            <p className="text-slate-500 italic">
              Therefore, a normal BMI does not rule out PCOS, and an elevated BMI does not confirm it. Hormonal dynamics and ovulatory consistency remain primary.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Standard BMI References</h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-600">Underweight</span>
                <span className="font-semibold text-slate-800">&lt; 18.5 kg/m²</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-600">Normal Range</span>
                <span className="font-semibold text-emerald-700">18.5 – 24.9 kg/m²</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-600">Overweight</span>
                <span className="font-semibold text-amber-700">25.0 – 29.9 kg/m²</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Obese Range</span>
                <span className="font-semibold text-purple-700">&ge; 30.0 kg/m²</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. DOCTOR DISCUSSION CHECKLIST */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-purple-100 pb-4 gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <ListChecks className="w-5 h-5 text-purple-600" />
              <span>Doctor Discussion Checklist</span>
            </h3>
            <p className="text-xs text-slate-500">Suggested questions to ask during your gynecologist or endocrinologist appointment</p>
          </div>
          <div className="flex items-center space-x-2 self-start sm:self-center">
            <button
              onClick={handleCopyQuestions}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-purple-200 text-purple-700 hover:bg-purple-50 transition-colors"
            >
              {copiedQuestions ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedQuestions ? 'Copied' : 'Copy Questions'}</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-purple-200 text-purple-700 hover:bg-purple-50 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Checklist</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {doctorQuestions.map((q, idx) => (
            <div key={idx} className="flex items-start space-x-3 p-3.5 rounded-2xl bg-purple-50/40 border border-purple-100">
              <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <p className="text-xs text-slate-700 font-medium leading-relaxed">{q}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <DisclaimerBanner />

    </div>
  );
};

export default AnalysisPage;
