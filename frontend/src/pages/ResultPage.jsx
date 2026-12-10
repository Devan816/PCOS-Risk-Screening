import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Download,
  BarChart2,
  RefreshCw,
  Home,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Info,
  Calendar,
  HeartPulse,
  Activity,
  ArrowRight,
  FileText,
  Copy,
  Check,
  Loader2,
  Stethoscope,
  Smile,
  ShieldCheck
} from 'lucide-react';
import { getScreeningById } from '../services/api';
import { generatePdfReport } from '../utils/pdfReport';
import RiskMeter from '../components/RiskMeter';
import DisclaimerBanner from '../components/DisclaimerBanner';
import { useToast } from '../components/Toast';
import { useLanguage } from '../i18n/LanguageContext';

const ResultPage = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { t, language } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [screeningData, setScreeningData] = useState(null);
  const [resultData, setResultData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  useEffect(() => {
    const loadResult = async () => {
      // 1. Check if freshly submitted in sessionStorage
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
            setLoading(false);
            return;
          }
        } catch (e) {
          console.warn('Could not parse cached result', e);
        }
      }

      // 2. Otherwise fetch from API
      if (sessionId) {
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
            is_demo_mode: Boolean(raw.is_demo_mode),
          });
        } catch (err) {
          setError('Screening record could not be loaded. It may have been cleared or the session expired.');
        } finally {
          setLoading(false);
        }
      } else {
        setError('No active screening session found. Please take the screening first.');
        setLoading(false);
      }
    };

    loadResult();
  }, [sessionId]);

  const handleCopySessionId = () => {
    if (screeningData?.session_id) {
      navigator.clipboard.writeText(screeningData.session_id);
      setCopied(true);
      addToast(`Session ID ${screeningData.session_id} copied to clipboard!`, 'info');
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadPdf = () => {
    if (!screeningData || !resultData) return;
    setGeneratingPdf(true);
    try {
      generatePdfReport(screeningData, resultData);
      addToast('Medical PDF Summary downloaded successfully!', 'success');
    } catch (err) {
      console.error('PDF generation error', err);
      addToast('Failed to generate PDF. Please try again.', 'error');
    } finally {
      setTimeout(() => setGeneratingPdf(false), 800);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-purple-200 border-t-purple-600 animate-spin"></div>
        <p className="text-sm font-semibold text-purple-900">Retrieving AI Risk Screening Result...</p>
      </div>
    );
  }

  if (error || !resultData) {
    return (
      <div className="max-w-xl mx-auto my-16 px-4 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-800">No Active Screening Found</h2>
          <p className="text-sm text-slate-500 leading-relaxed">{error}</p>
        </div>
        <div className="flex justify-center space-x-3">
          <Link
            to="/screening"
            className="px-6 py-3 rounded-2xl bg-purple-600 text-white font-bold hover:bg-purple-700 transition-colors"
          >
            Start New Screening
          </Link>
          <Link
            to="/dashboard"
            className="px-6 py-3 rounded-2xl border border-purple-200 text-purple-800 font-bold hover:bg-purple-50 transition-colors"
          >
            View Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const category = resultData.risk_category || 'Low Risk';
  const scorePercent = Math.round((resultData.risk_score || 0) * 100);

  // Category Theme
  let categoryTheme = {
    cardBg: 'from-emerald-500/10 via-teal-500/5 to-white',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    title: t('result.lowRisk', 'Low Risk Category'),
    accent: 'text-emerald-700',
    icon: CheckCircle2,
    desc: t('result.lowRiskDesc', 'Based on your reported responses, your symptoms exhibit low statistical correlation with standard PCOS diagnostic profiles.'),
  };

  if (category === 'Moderate Risk') {
    categoryTheme = {
      cardBg: 'from-amber-500/10 via-orange-500/5 to-white',
      badge: 'bg-amber-100 text-amber-800 border-amber-200',
      title: t('result.modRisk', 'Moderate Risk Category'),
      accent: 'text-amber-700',
      icon: AlertTriangle,
      desc: t('result.modRiskDesc', 'Some reported symptoms correlate with ovulatory irregularity or hormonal patterns. Consulting a healthcare provider for routine evaluation is recommended.'),
    };
  } else if (category === 'Higher Risk') {
    categoryTheme = {
      cardBg: 'from-purple-500/15 via-rose-500/10 to-white',
      badge: 'bg-purple-100 text-purple-800 border-purple-200',
      title: t('result.highRisk', 'Higher Risk Category'),
      accent: 'text-purple-700',
      icon: AlertCircle,
      desc: t('result.highRiskDesc', 'Your reported symptoms suggest that further evaluation by a healthcare professional (gynecologist or endocrinologist) may be helpful.'),
    };
  }

  const CategoryIcon = categoryTheme.icon;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">

      {/* Top Banner / Session meta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-purple-100 gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold mb-2">
            <HeartPulse className="w-3.5 h-3.5" />
            <span>{t('result.badge')}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('result.title')}
          </h1>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mt-1">
            <span>Session ID:</span>
            <span className="font-mono font-semibold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-md border border-purple-100">
              {screeningData.session_id}
            </span>
            <button
              onClick={handleCopySessionId}
              className="p-1 text-slate-400 hover:text-purple-700 transition-colors rounded-md"
              title="Copy session reference ID"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
              ✓ 100% Data Complete
            </span>
          </div>
        </div>

        {/* Action Button Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-rose-500 hover:from-purple-700 hover:to-rose-600 shadow-md shadow-purple-200 hover:shadow-lg transition-all disabled:opacity-75"
          >
            {generatingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{t('result.downloadPdf')}</span>
              </>
            )}
          </button>

          <Link
            to="/doctor-prep"
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-colors"
          >
            <Stethoscope className="w-4 h-4 text-purple-600" />
            <span>{t('result.prepDoctor')}</span>
          </Link>
        </div>
      </div>

      {/* Main Result Card & Risk Meter Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Left: Result Narrative Card */}
        <div className={`lg:col-span-7 bg-gradient-to-br ${categoryTheme.cardBg} rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft-lg space-y-6`}>

          <div className="flex items-center justify-between">
            <span className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border ${categoryTheme.badge}`}>
              <CategoryIcon className="w-4 h-4" />
              <span>{category}</span>
            </span>
            <span className="text-xs font-semibold text-slate-500 bg-white/80 px-3 py-1 rounded-full border border-purple-100">
              {t('result.scoreLabel')}: <strong className="text-purple-900">{scorePercent}%</strong>
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {categoryTheme.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {categoryTheme.desc}
            </p>
          </div>

          {/* Quick Profile Summary Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 bg-white/90 rounded-2xl border border-purple-100 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Age</span>
              <span className="text-sm font-bold text-slate-800">{screeningData.age} yrs</span>
            </div>
            <div className="p-3 bg-white/90 rounded-2xl border border-purple-100 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">BMI</span>
              <span className="text-sm font-bold text-slate-800">{screeningData.bmi}</span>
            </div>
            <div className="p-3 bg-white/90 rounded-2xl border border-purple-100 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Cycle</span>
              <span className="text-sm font-bold text-slate-800 truncate block">{screeningData.cycle_regularity}</span>
            </div>
            <div className="p-3 bg-white/90 rounded-2xl border border-purple-100 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Symptoms</span>
              <span className="text-sm font-bold text-purple-700">{(screeningData.symptoms || []).length} active</span>
            </div>
          </div>

          {/* Demonstration Mode Disclosure */}
          <div className="p-4 rounded-2xl bg-white/90 border border-purple-100 text-xs text-slate-600 space-y-1">
            <div className="flex items-center space-x-1.5 text-purple-900 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>{t('result.activeModel')}: {resultData.model_name || 'Logistic Regression (Demonstration)'}</span>
            </div>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              {t('result.demoDisclosure')}
            </p>
          </div>

        </div>

        {/* Right: Visual Risk Meter */}
        <div className="lg:col-span-5">
          <RiskMeter score={resultData.risk_score} category={category} />
        </div>

      </div>

      {/* Reported Symptoms Breakdown */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft space-y-4">
        <div className="flex items-center justify-between border-b border-purple-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Reported Symptoms</h3>
            <p className="text-xs text-slate-500">Cutaneous and physiological markers selected during questionnaire</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
            {(screeningData.symptoms || []).length} Reported
          </span>
        </div>

        {(screeningData.symptoms || []).length === 0 ? (
          <p className="text-xs text-slate-500 italic py-2">
            No active cutaneous or physiological symptoms were reported.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-2">
            {(screeningData.symptoms || []).map((sym, idx) => (
              <span
                key={idx}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200/80 shadow-2xs"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                <span>{sym}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Model-Derived Contributing Factors */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft space-y-4">
        <div className="border-b border-purple-100 pb-4">
          <h3 className="text-lg font-bold text-slate-900">{t('result.factorsTitle')}</h3>
          <p className="text-xs text-slate-500">
            Explainable AI factors identified as elevating or mitigating your screening risk score
          </p>
        </div>

        {(resultData.contributing_factors || []).length === 0 ? (
          <p className="text-xs text-slate-500 italic">No significant elevated risk factors found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {(resultData.contributing_factors || []).map((factor, idx) => {
              const isDecreasing = factor.direction === 'Decreases Risk';
              return (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border transition-all ${isDecreasing
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-purple-50/40 border-purple-100'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-900">{factor.factor}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isDecreasing
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-purple-100 text-purple-800'
                        }`}
                    >
                      {factor.direction}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{factor.explanation}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Health Recommendations */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-purple-100 shadow-soft space-y-4">
        <div className="border-b border-purple-100 pb-4">
          <h3 className="text-lg font-bold text-slate-900">{t('result.recommendationsTitle')}</h3>
          <p className="text-xs text-slate-500">Holistic lifestyle and physiological guidance</p>
        </div>

        <div className="space-y-3 pt-2">
          {(resultData.recommendations || []).map((rec, idx) => (
            <div key={idx} className="flex items-start space-x-3 p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100">
              <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                {idx + 1}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed font-medium">{rec}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Medical Disclaimer Banner */}
      <DisclaimerBanner />

      {/* Bottom Nav Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-purple-100">
        <Link
          to="/"
          className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl border border-purple-200 text-purple-900 font-bold hover:bg-purple-50 transition-colors"
        >
          <Home className="w-4 h-4 text-purple-600" />
          <span>Back to Home</span>
        </Link>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <Link
            to="/screening"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl border border-purple-200 bg-white text-purple-900 font-bold hover:bg-purple-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-purple-600" />
            <span>{t('result.takeAgain')}</span>
          </Link>

          <Link
            to="/doctor-prep"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl font-bold text-white bg-gradient-to-r from-purple-600 to-rose-500 hover:from-purple-700 hover:to-rose-600 shadow-md shadow-purple-200 transition-all"
          >
            <Stethoscope className="w-4 h-4" />
            <span>Prepare Doctor Visit</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

    </div>
  );
};

export default ResultPage;
