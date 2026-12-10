import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Calendar,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Info,
  CheckCircle2,
  AlertCircle,
  HeartPulse,
  Flame,
  Layers,
  Sparkle,
  TrendingUp,
  Smile,
  Zap,
  HelpCircle,
  Loader2,
  RotateCcw,
  Edit3,
  X
} from 'lucide-react';
import { submitScreening } from '../services/api';
import { useToast } from '../components/Toast';
import { useLanguage } from '../i18n/LanguageContext';
import VoiceGuide from '../components/VoiceGuide';

const STORAGE_KEY = 'pcosense_screening_draft';

const ScreeningPage = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { t, language } = useLanguage();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [confirmedReview, setConfirmedReview] = useState(false);
  const [activeTermModal, setActiveTermModal] = useState(null);

  // Form State initialized from sessionStorage draft if available
  const [formData, setFormData] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      age: '24',
      height_cm: '162',
      weight_kg: '62',
      bmi: '23.6',
      family_history: 'No',
      cycle_regularity: 'Regular',
      cycle_length: '28',
      period_duration: '5',
      missed_periods: 'Never',
      symptoms: [],
      prior_diagnosis: 'No',
      hormonal_medication: 'No',
      notes: '',
    };
  });

  // Preserve form data across language switches or re-renders
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    } catch (e) {}
  }, [formData]);

  // Real-time BMI calculation
  useEffect(() => {
    const h = parseFloat(formData.height_cm);
    const w = parseFloat(formData.weight_kg);
    if (h >= 80 && w >= 25) {
      const heightInMeters = h / 100.0;
      const calculatedBmi = (w / (heightInMeters * heightInMeters)).toFixed(1);
      setFormData((prev) => ({ ...prev, bmi: calculatedBmi }));
    } else {
      setFormData((prev) => ({ ...prev, bmi: '' }));
    }
  }, [formData.height_cm, formData.weight_kg]);

  // BMI Category Helper
  const getBmiBadge = (bmiVal) => {
    const val = parseFloat(bmiVal);
    if (!val || isNaN(val)) return null;
    if (val < 18.5) {
      return { label: 'Underweight (<18.5)', color: 'bg-blue-100 text-blue-800 border-blue-200' };
    } else if (val < 25.0) {
      return { label: 'Healthy Weight (18.5 - 24.9)', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    } else if (val < 30.0) {
      return { label: 'Overweight (25.0 - 29.9)', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    } else {
      return { label: 'Obese Range (≥30.0)', color: 'bg-purple-100 text-purple-800 border-purple-200' };
    }
  };

  const bmiBadge = getBmiBadge(formData.bmi);

  // Available Symptoms Definitions
  const symptomOptions = useMemo(() => [
    {
      id: 'Acne',
      title: t('screening.step3.acne.title', 'Persistent Acne'),
      description: t('screening.step3.acne.desc', 'Breakouts along jawline, chin, chest or upper back.'),
      medNote: t('screening.step3.acne.medNote', 'Correlates with elevated free serum androgens that stimulate skin sebaceous glands.'),
      icon: Flame,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      id: 'Excess facial or body hair',
      title: t('screening.step3.facialHair.title', 'Excess Facial / Body Hair (Hirsutism)'),
      description: t('screening.step3.facialHair.desc', 'Coarse, dark hair growth on upper lip, chin, neck, chest or abdomen.'),
      medNote: t('screening.step3.facialHair.medNote', 'A primary Rotterdam clinical hyperandrogenism hallmark present in ~70% of presentations.'),
      icon: Sparkle,
      color: 'text-rose-600 bg-rose-50',
    },
    {
      id: 'Hair thinning or hair loss',
      title: t('screening.step3.hairThinning.title', 'Scalp Hair Thinning / Hair Fall'),
      description: t('screening.step3.hairThinning.desc', 'Female-pattern hair thinning characterized by widening hair part.'),
      medNote: t('screening.step3.hairThinning.medNote', 'Driven by androgen receptor sensitivity in scalp hair follicles.'),
      icon: Layers,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      id: 'Weight gain or difficulty losing weight',
      title: t('screening.step3.weightGain.title', 'Weight Gain / Difficulty Losing Weight'),
      description: t('screening.step3.weightGain.desc', 'Unexplained weight changes despite balanced diet and exercise.'),
      medNote: t('screening.step3.weightGain.medNote', 'Frequently tied to underlying peripheral insulin resistance and hyperinsulinemia.'),
      icon: TrendingUp,
      color: 'text-purple-600 bg-purple-50',
    },
    {
      id: 'Darkened skin patches',
      title: t('screening.step3.skinPatches.title', 'Darkened Skin Patches (Acanthosis Nigricans)'),
      description: t('screening.step3.skinPatches.desc', 'Darkened, velvety folds on neck, armpits, or groin.'),
      medNote: t('screening.step3.skinPatches.medNote', 'A strong dermatological marker of insulin resistance.'),
      icon: Sparkles,
      color: 'text-violet-600 bg-violet-50',
    },
    {
      id: 'Fatigue',
      title: t('screening.step3.fatigue.title', 'Chronic Fatigue & Energy Crashes'),
      description: t('screening.step3.fatigue.desc', 'Persistent afternoon lethargy or unrefreshing sleep.'),
      medNote: t('screening.step3.fatigue.medNote', 'Associated with glucose fluctuations and metabolic stress.'),
      icon: Zap,
      color: 'text-yellow-600 bg-yellow-50',
    },
    {
      id: 'Mood changes',
      title: t('screening.step3.moodChanges.title', 'Mood Fluctuations or Anxiety'),
      description: t('screening.step3.moodChanges.desc', 'Heightened anxiety, brain fog, or emotional shifts.'),
      medNote: t('screening.step3.moodChanges.medNote', 'Hormonal fluctuations impact neurotransmitter regulation.'),
      icon: Smile,
      color: 'text-teal-600 bg-teal-50',
    },
  ], [t]);

  const handleSymptomToggle = (symptomId) => {
    setFormData((prev) => {
      const exists = prev.symptoms.includes(symptomId);
      if (exists) {
        return { ...prev, symptoms: prev.symptoms.filter((s) => s !== symptomId) };
      } else {
        return { ...prev, symptoms: [...prev.symptoms, symptomId] };
      }
    });
  };

  // Step Validation logic
  const validateCurrentStep = (targetStep = step) => {
    const newErrors = {};

    if (targetStep === 1) {
      const ageNum = parseInt(formData.age, 10);
      if (!formData.age || isNaN(ageNum) || ageNum < 14 || ageNum > 70) {
        newErrors.age = t('screening.validation.ageError', 'Please enter an age between 14 and 70 years.');
      }
      const hNum = parseFloat(formData.height_cm);
      if (!formData.height_cm || isNaN(hNum) || hNum < 90 || hNum > 230) {
        newErrors.height_cm = t('screening.validation.heightError', 'Please enter a realistic height between 90 and 230 cm.');
      }
      const wNum = parseFloat(formData.weight_kg);
      if (!formData.weight_kg || isNaN(wNum) || wNum < 25 || wNum > 230) {
        newErrors.weight_kg = t('screening.validation.weightError', 'Please enter a realistic weight between 25 and 230 kg.');
      }
      if (!formData.family_history) {
        newErrors.family_history = 'Please select a family history option.';
      }
    }

    if (targetStep === 2) {
      if (!formData.cycle_regularity) {
        newErrors.cycle_regularity = 'Please select cycle regularity.';
      }
      const cycleLen = parseInt(formData.cycle_length, 10);
      if (!formData.cycle_length || isNaN(cycleLen) || cycleLen < 15 || cycleLen > 120) {
        newErrors.cycle_length = t('screening.validation.cycleLengthError', 'Cycle length is typically between 15 and 120 days.');
      }
      const periodDur = parseInt(formData.period_duration, 10);
      if (!formData.period_duration || isNaN(periodDur) || periodDur < 1 || periodDur > 14) {
        newErrors.period_duration = t('screening.validation.periodDurationError', 'Period duration is typically between 1 and 14 days.');
      }
      if (!formData.missed_periods) {
        newErrors.missed_periods = 'Please select missed period frequency.';
      }
    }

    if (targetStep === 4) {
      if (!formData.prior_diagnosis) {
        newErrors.prior_diagnosis = 'Please select prior diagnosis status.';
      }
      if (!formData.hormonal_medication) {
        newErrors.hormonal_medication = 'Please select hormonal medication status.';
      }
      if (formData.notes && formData.notes.length > 2000) {
        newErrors.notes = 'Notes must not exceed 2000 characters.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep(step)) {
      if (step === 4) setConfirmedReview(false);
      setStep((prev) => Math.min(5, prev + 1));
      window.scrollTo({ top: 100, behavior: 'smooth' });
    } else {
      addToast(t('screening.validation.fillRequired', 'Please complete all required fields.'), 'error');
    }
  };

  const handleBack = () => {
    setErrors({});
    setConfirmedReview(false);
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 100, behavior: 'smooth' });
  };

  // Strictly prevents skipping or jumping to uncompleted forward steps
  const handleJumpToStep = (targetStep) => {
    if (targetStep < step) {
      // Going back is always safe and allowed
      setErrors({});
      setConfirmedReview(false);
      setStep(targetStep);
      window.scrollTo({ top: 100, behavior: 'smooth' });
    } else if (targetStep === step + 1) {
      // Only advance one step if current step is fully valid
      if (validateCurrentStep(step)) {
        setStep(targetStep);
        window.scrollTo({ top: 100, behavior: 'smooth' });
      } else {
        addToast(t('screening.validation.fillRequired', 'Please complete the current step first.'), 'error');
      }
    } else {
      // Direct skipping forward is strictly blocked
      addToast('Please complete each step in order.', 'info');
    }
  };

  const handleResetForm = () => {
    const defaultData = {
      age: '24',
      height_cm: '162',
      weight_kg: '62',
      bmi: '23.6',
      family_history: 'No',
      cycle_regularity: 'Regular',
      cycle_length: '28',
      period_duration: '5',
      missed_periods: 'Never',
      symptoms: [],
      prior_diagnosis: 'No',
      hormonal_medication: 'No',
      notes: '',
    };
    setFormData(defaultData);
    setErrors({});
    setStep(1);
    setConfirmedReview(false);
    sessionStorage.removeItem(STORAGE_KEY);
    addToast('Questionnaire reset to default values.', 'info');
    window.scrollTo({ top: 100, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (step !== 5 || !confirmedReview) {
      addToast('Please review and confirm your answers before submission.', 'error');
      return;
    }

    // Full questionnaire validation before submission
    for (let s = 1; s <= 4; s++) {
      if (!validateCurrentStep(s)) {
        setStep(s);
        addToast(`Incomplete answers found in Step ${s}. Please verify.`, 'error');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        age: parseInt(formData.age, 10),
        height_cm: parseFloat(formData.height_cm),
        weight_kg: parseFloat(formData.weight_kg),
        bmi: parseFloat(formData.bmi),
        family_history: formData.family_history,
        cycle_regularity: formData.cycle_regularity,
        cycle_length: parseInt(formData.cycle_length, 10),
        period_duration: parseInt(formData.period_duration, 10),
        missed_periods: formData.missed_periods,
        symptoms: formData.symptoms,
        prior_diagnosis: formData.prior_diagnosis,
        hormonal_medication: formData.hormonal_medication,
        notes: formData.notes || '',
      };

      const response = await submitScreening(payload);
      addToast('Screening completed successfully!', 'success');
      
      // Cache last result in sessionStorage
      sessionStorage.setItem('last_screening_result', JSON.stringify(response));
      sessionStorage.removeItem(STORAGE_KEY);

      navigate(`/result/${response.session_id}`);
    } catch (err) {
      console.error('Submission error:', err);
      const errMsg = err.response?.data?.error || 'Failed to complete screening. Please ensure backend is running.';
      addToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Step Meta info
  const stepTitles = [
    { num: 1, title: t('screening.step1.title', 'Basic Info'), icon: User, desc: t('screening.step1.desc', 'Age, BMI & Family History') },
    { num: 2, title: t('screening.step2.title', 'Menstrual History'), icon: Calendar, desc: t('screening.step2.desc', 'Cycle length & regularity') },
    { num: 3, title: t('screening.step3.title', 'Symptom Checklist'), icon: Sparkles, desc: t('screening.step3.desc', 'Cutaneous & metabolic signs') },
    { num: 4, title: t('screening.step4.title', 'Health Profile'), icon: Info, desc: t('screening.step4.desc', 'Diagnosis history & notes') },
    { num: 5, title: t('screening.step5.title', 'Review & Confirm'), icon: CheckCircle2, desc: t('screening.step5.desc', 'Review answers before analysis') },
  ];

  // Voice Assistant Options & Question Text for current step
  const currentStepVoiceData = useMemo(() => {
    if (step === 1) {
      return {
        title: `${t('screening.step1.title')}`,
        text: `Please enter your age, height in centimeters, and weight in kilograms. Does anyone in your family have a history of PCOS?`,
        options: [
          { label: t('screening.step1.yes'), value: 'Yes' },
          { label: t('screening.step1.no'), value: 'No' },
          { label: t('screening.step1.unknown'), value: 'Unknown' },
        ],
        onSelect: (val) => setFormData((prev) => ({ ...prev, family_history: val }))
      };
    }
    if (step === 2) {
      return {
        title: `${t('screening.step2.title')}`,
        text: `How regular is your menstrual cycle? You can choose Regular, Irregular, or Absent.`,
        options: [
          { label: t('screening.step2.regular'), value: 'Regular' },
          { label: t('screening.step2.irregular'), value: 'Irregular' },
          { label: t('screening.step2.absent'), value: 'Absent' },
        ],
        onSelect: (val) => setFormData((prev) => ({ ...prev, cycle_regularity: val }))
      };
    }
    if (step === 3) {
      return {
        title: `${t('screening.step3.title')}`,
        text: `Select any symptoms you experience, such as Acne, Facial hair, Hair thinning, or Darkened skin patches.`,
        options: symptomOptions.map((s) => ({ label: s.title, value: s.id })),
        onSelect: (val) => handleSymptomToggle(val)
      };
    }
    if (step === 4) {
      return {
        title: `${t('screening.step4.title')}`,
        text: `Have you previously been diagnosed with PCOS by a doctor? Are you taking hormonal medications?`,
        options: [
          { label: 'Prior Diagnosis Yes', value: 'Yes' },
          { label: 'Prior Diagnosis No', value: 'No' }
        ],
        onSelect: (val) => setFormData((prev) => ({ ...prev, prior_diagnosis: val }))
      };
    }
    return {
      title: `${t('screening.step5.title')}`,
      text: `Review your answers. When ready, confirm and submit for AI risk screening.`,
      options: [
        { label: 'Confirm and Submit', value: 'submit' }
      ],
      onSelect: () => {
        setConfirmedReview(true);
        handleSubmit();
      }
    };
  }, [step, t, symptomOptions]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Banner */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
          <HeartPulse className="w-3.5 h-3.5" />
          <span>{t('screening.badge')}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {t('screening.title')}
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          {t('screening.subtitle')}
        </p>
      </div>

      {/* Embedded Multilingual PCOSense Voice Guide */}
      <VoiceGuide
        embedded={true}
        currentTitle={currentStepVoiceData.title}
        currentText={currentStepVoiceData.text}
        options={currentStepVoiceData.options}
        onVoiceSelect={currentStepVoiceData.onSelect}
        onNavigate={(action) => {
          if (action === 'next') handleNext();
          if (action === 'back') handleBack();
        }}
      />

      {/* Strict Step Progress Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-purple-100 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
            Step {step} of 5: {stepTitles[step - 1].title}
          </span>
          <span className="text-xs font-semibold text-slate-400">
            {Math.round((step / 5) * 100)}% Complete
          </span>
        </div>

        {/* Progress Line */}
        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-6">
          <div
            className="bg-gradient-to-r from-purple-600 to-rose-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          ></div>
        </div>

        {/* Clickable Step Pills (Only allows navigation to previously completed steps) */}
        <div className="grid grid-cols-5 gap-2 sm:gap-3 text-center">
          {stepTitles.map((s) => {
            const Icon = s.icon;
            const isCurrent = step === s.num;
            const isCompleted = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => handleJumpToStep(s.num)}
                disabled={s.num > step}
                className={`flex flex-col items-center p-2 sm:p-3 rounded-2xl border transition-all text-left ${
                  isCurrent
                    ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                    : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-50 cursor-pointer'
                    : 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed opacity-60'
                }`}
                title={s.desc}
              >
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center mb-1 text-xs font-bold ${
                    isCurrent
                      ? 'bg-purple-600 text-white'
                      : isCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : s.num}
                </div>
                <span className="text-[11px] font-semibold truncate max-w-full hidden sm:block">
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Questionnaire Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-purple-100 shadow-soft">
        
        {/* STEP 1: BASIC INFORMATION */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-purple-100 pb-3">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                <User className="w-5 h-5 text-purple-600" />
                <span>{t('screening.step1.title')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">{t('screening.step1.desc')}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Age */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t('screening.step1.age')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="14"
                  max="70"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    errors.age ? 'border-rose-400 bg-rose-50' : 'border-purple-100 bg-slate-50/50'
                  }`}
                  placeholder="24"
                />
                {errors.age && <p className="text-xs text-rose-600 mt-1">{errors.age}</p>}
              </div>

              {/* Height */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t('screening.step1.height')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="90"
                  max="230"
                  value={formData.height_cm}
                  onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    errors.height_cm ? 'border-rose-400 bg-rose-50' : 'border-purple-100 bg-slate-50/50'
                  }`}
                  placeholder="162"
                />
                {errors.height_cm && <p className="text-xs text-rose-600 mt-1">{errors.height_cm}</p>}
              </div>

              {/* Weight */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t('screening.step1.weight')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="25"
                  max="230"
                  value={formData.weight_kg}
                  onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    errors.weight_kg ? 'border-rose-400 bg-rose-50' : 'border-purple-100 bg-slate-50/50'
                  }`}
                  placeholder="62"
                />
                {errors.weight_kg && <p className="text-xs text-rose-600 mt-1">{errors.weight_kg}</p>}
              </div>
            </div>

            {/* Real-time Calculated BMI Callout */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-rose-50/50 border border-purple-100 gap-3">
              <div>
                <span className="text-xs font-bold text-purple-900 block">
                  {t('screening.step1.bmi')}
                </span>
                <span className="text-2xl font-black text-slate-900">
                  {formData.bmi ? `${formData.bmi} kg/m²` : '--'}
                </span>
              </div>
              {bmiBadge && (
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${bmiBadge.color}`}>
                  {bmiBadge.label}
                </span>
              )}
            </div>

            {/* Family History */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {t('screening.step1.familyHistory')} <span className="text-rose-500">*</span>
              </label>
              <p className="text-xs text-slate-500 mb-3">{t('screening.step1.familyHistoryDesc')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { val: 'Yes', label: t('screening.step1.yes') },
                  { val: 'No', label: t('screening.step1.no') },
                  { val: 'Unknown', label: t('screening.step1.unknown') }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, family_history: item.val })}
                    className={`p-3.5 rounded-2xl border text-sm font-bold text-left transition-all ${
                      formData.family_history === item.val
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {errors.family_history && <p className="text-xs text-rose-600 mt-1">{errors.family_history}</p>}
            </div>
          </div>
        )}

        {/* STEP 2: MENSTRUAL HISTORY */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-purple-100 pb-3">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-purple-600" />
                <span>{t('screening.step2.title')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">{t('screening.step2.desc')}</p>
            </div>

            {/* Cycle Regularity */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {t('screening.step2.regularity')} <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { val: 'Regular', label: t('screening.step2.regular') },
                  { val: 'Irregular', label: t('screening.step2.irregular') },
                  { val: 'Absent', label: t('screening.step2.absent') }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, cycle_regularity: item.val })}
                    className={`p-4 rounded-2xl border text-sm font-bold text-left transition-all ${
                      formData.cycle_regularity === item.val
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {errors.cycle_regularity && <p className="text-xs text-rose-600 mt-1">{errors.cycle_regularity}</p>}
            </div>

            {/* Numeric Cycle Length and Period Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t('screening.step2.cycleLength')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="15"
                  max="120"
                  value={formData.cycle_length}
                  onChange={(e) => setFormData({ ...formData, cycle_length: e.target.value })}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    errors.cycle_length ? 'border-rose-400 bg-rose-50' : 'border-purple-100 bg-slate-50/50'
                  }`}
                  placeholder="28"
                />
                {errors.cycle_length && <p className="text-xs text-rose-600 mt-1">{errors.cycle_length}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t('screening.step2.periodDuration')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="14"
                  value={formData.period_duration}
                  onChange={(e) => setFormData({ ...formData, period_duration: e.target.value })}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    errors.period_duration ? 'border-rose-400 bg-rose-50' : 'border-purple-100 bg-slate-50/50'
                  }`}
                  placeholder="5"
                />
                {errors.period_duration && <p className="text-xs text-rose-600 mt-1">{errors.period_duration}</p>}
              </div>
            </div>

            {/* Missed Periods Frequency */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {t('screening.step2.missedPeriods')} <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { val: 'Never', label: t('screening.step2.never') },
                  { val: 'Occasionally', label: t('screening.step2.occasionally') },
                  { val: 'Frequently', label: t('screening.step2.frequently') },
                  { val: 'Several months', label: t('screening.step2.severalMonths') }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, missed_periods: item.val })}
                    className={`p-3.5 rounded-2xl border text-sm font-bold text-left transition-all ${
                      formData.missed_periods === item.val
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {errors.missed_periods && <p className="text-xs text-rose-600 mt-1">{errors.missed_periods}</p>}
            </div>
          </div>
        )}

        {/* STEP 3: SYMPTOMS CHECKLIST */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-purple-100 pb-3 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                  <span>{t('screening.step3.title')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">{t('screening.step3.desc')}</p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-100 text-purple-700">
                {formData.symptoms.length} Selected
              </span>
            </div>

            <div className="space-y-3">
              {symptomOptions.map((sym) => {
                const isSelected = formData.symptoms.includes(sym.id);
                const Icon = sym.icon;
                return (
                  <div
                    key={sym.id}
                    onClick={() => handleSymptomToggle(sym.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-purple-200 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-2.5 rounded-xl ${sym.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{sym.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {sym.description}
                        </p>
                        {sym.medNote && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveTermModal(sym);
                            }}
                            className="inline-flex items-center space-x-1 text-[11px] font-semibold text-purple-700 hover:underline mt-1.5"
                          >
                            <Info className="w-3 h-3" />
                            <span>{t('screening.step3.infoTerm', 'Clinical significance')}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all mt-1 ${
                        isSelected
                          ? 'border-purple-600 bg-purple-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-4 h-4" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: HEALTH PROFILE & NOTES */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-purple-100 pb-3">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                <Info className="w-5 h-5 text-purple-600" />
                <span>{t('screening.step4.title')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">{t('screening.step4.desc')}</p>
            </div>

            {/* Prior Diagnosis */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {t('screening.step4.priorDiagnosis')} <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { val: 'Yes', label: t('screening.step1.yes') },
                  { val: 'No', label: t('screening.step1.no') }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, prior_diagnosis: item.val })}
                    className={`p-3.5 rounded-2xl border text-sm font-bold text-left transition-all ${
                      formData.prior_diagnosis === item.val
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {errors.prior_diagnosis && <p className="text-xs text-rose-600 mt-1">{errors.prior_diagnosis}</p>}
            </div>

            {/* Hormonal Medication */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {t('screening.step4.hormonalMed')} <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { val: 'Yes', label: t('screening.step1.yes') },
                  { val: 'No', label: t('screening.step1.no') }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, hormonal_medication: item.val })}
                    className={`p-3.5 rounded-2xl border text-sm font-bold text-left transition-all ${
                      formData.hormonal_medication === item.val
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {errors.hormonal_medication && <p className="text-xs text-rose-600 mt-1">{errors.hormonal_medication}</p>}
            </div>

            {/* Personal Notes / Questions for doctor */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {t('screening.step4.notes')}
              </label>
              <textarea
                rows="4"
                maxLength={2000}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full rounded-2xl border border-purple-100 bg-slate-50/50 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder={t('screening.step4.notesPlaceholder')}
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>Optional. Included in your downloadable report.</span>
                <span>{formData.notes.length}/2000 characters</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: REVIEW & CONFIRMATION */}
        {step === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="border-b border-purple-100 pb-3">
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>{t('screening.step5.title')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">{t('screening.step5.desc')}</p>
            </div>

            {/* Review Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Step 1 Review */}
              <div className="p-4 rounded-2xl border border-purple-100 bg-slate-50/70 space-y-2">
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                  <h4 className="text-xs font-bold text-purple-900 uppercase">1. Basic Info</h4>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs text-purple-700 font-semibold hover:underline inline-flex items-center space-x-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="text-xs text-slate-700 space-y-1">
                  <p>Age: <strong>{formData.age} years</strong></p>
                  <p>Height: <strong>{formData.height_cm} cm</strong> | Weight: <strong>{formData.weight_kg} kg</strong></p>
                  <p>BMI: <strong>{formData.bmi} kg/m²</strong></p>
                  <p>Family History: <strong>{formData.family_history}</strong></p>
                </div>
              </div>

              {/* Step 2 Review */}
              <div className="p-4 rounded-2xl border border-purple-100 bg-slate-50/70 space-y-2">
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                  <h4 className="text-xs font-bold text-purple-900 uppercase">2. Menstrual History</h4>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs text-purple-700 font-semibold hover:underline inline-flex items-center space-x-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="text-xs text-slate-700 space-y-1">
                  <p>Regularity: <strong>{formData.cycle_regularity}</strong></p>
                  <p>Cycle Length: <strong>{formData.cycle_length} days</strong></p>
                  <p>Duration: <strong>{formData.period_duration} days</strong></p>
                  <p>Missed Periods: <strong>{formData.missed_periods}</strong></p>
                </div>
              </div>

              {/* Step 3 Review */}
              <div className="p-4 rounded-2xl border border-purple-100 bg-slate-50/70 space-y-2 sm:col-span-2">
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                  <h4 className="text-xs font-bold text-purple-900 uppercase">3. Reported Symptoms ({formData.symptoms.length})</h4>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-xs text-purple-700 font-semibold hover:underline inline-flex items-center space-x-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                {formData.symptoms.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No cutaneous or metabolic symptoms selected.</p>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {formData.symptoms.map((s) => (
                      <span key={s} className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 4 Review */}
              <div className="p-4 rounded-2xl border border-purple-100 bg-slate-50/70 space-y-2 sm:col-span-2">
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                  <h4 className="text-xs font-bold text-purple-900 uppercase">4. Health Profile & Prior Care</h4>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="text-xs text-purple-700 font-semibold hover:underline inline-flex items-center space-x-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="text-xs text-slate-700 space-y-1">
                  <p>Prior Diagnosis: <strong>{formData.prior_diagnosis}</strong></p>
                  <p>Hormonal Medication: <strong>{formData.hormonal_medication}</strong></p>
                  {formData.notes && <p className="pt-1 italic text-slate-600">"{formData.notes}"</p>}
                </div>
              </div>
            </div>

            {/* Confirmation Checkbox */}
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedReview}
                  onChange={(e) => setConfirmedReview(e.target.checked)}
                  className="w-5 h-5 rounded text-purple-600 focus:ring-purple-500 mt-0.5 accent-purple-600"
                />
                <span className="text-xs text-slate-800 leading-relaxed font-medium">
                  {t('screening.step5.confirmStatement')}
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Action Buttons Toolbar */}
        <div className="mt-8 pt-6 border-t border-purple-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            {step > 1 && (
              <button
                type="button"
                onClick={handleBack}
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-5 py-3 rounded-2xl border border-purple-200 text-sm font-bold text-purple-900 hover:bg-purple-50 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t('screening.buttons.back')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleResetForm}
              disabled={loading}
              className="text-xs text-slate-400 hover:text-rose-600 font-semibold inline-flex items-center space-x-1 px-3 py-2"
              title="Reset form"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('screening.buttons.reset')}</span>
            </button>
          </div>

          <div className="w-full sm:w-auto">
            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-500 text-sm font-bold text-white shadow-md shadow-purple-200 hover:shadow-lg hover:shadow-purple-300 transition-all active:scale-95"
              >
                <span>{t('screening.buttons.next')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!confirmedReview || loading}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-500 text-sm font-bold text-white shadow-lg shadow-purple-200 hover:shadow-xl hover:shadow-purple-300 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{t('screening.buttons.submitting')}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>{t('screening.step5.submitButton')}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Clinical Term Explanation Modal */}
      {activeTermModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-purple-100 space-y-4">
            <div className="flex items-center justify-between border-b border-purple-100 pb-3">
              <div className="flex items-center space-x-2">
                <Info className="w-5 h-5 text-purple-600" />
                <h4 className="text-base font-extrabold text-slate-900">
                  {activeTermModal.title}
                </h4>
              </div>
              <button
                onClick={() => setActiveTermModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-700 space-y-2 leading-relaxed">
              <p>{activeTermModal.description}</p>
              <div className="p-3 rounded-2xl bg-purple-50 text-purple-900 font-medium">
                <strong>Rotterdam Relevance:</strong> {activeTermModal.medNote}
              </div>
            </div>

            <button
              onClick={() => setActiveTermModal(null)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-xs font-bold text-white shadow-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default ScreeningPage;
