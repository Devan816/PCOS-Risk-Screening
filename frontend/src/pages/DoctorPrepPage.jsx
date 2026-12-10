import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Printer,
  Edit3,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Calendar,
  Sparkles,
  FileText,
  User,
  Info
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from '../components/Toast';

export default function DoctorPrepPage() {
  const { t } = useLanguage();
  const { addToast } = useToast();

  // Load last screening result if available
  const [screening, setScreening] = useState(() => {
    try {
      const cached = sessionStorage.getItem('last_screening_result');
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return null;
  });

  const [symptomDuration, setSymptomDuration] = useState('6 to 12 months');
  const [customQuestions, setCustomQuestions] = useState([
    t('doctorPrep.q1'),
    t('doctorPrep.q2'),
    t('doctorPrep.q3'),
    t('doctorPrep.q4'),
    t('doctorPrep.q5')
  ]);
  const [newQuestion, setNewQuestion] = useState('');
  const [personalNotes, setPersonalNotes] = useState(
    screening?.data?.notes || 'I would like to discuss my cycle regularity and options for holistic lifestyle and medical management.'
  );

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    setCustomQuestions([...customQuestions, newQuestion.trim()]);
    setNewQuestion('');
    addToast('Question added to your consultation checklist.', 'success');
  };

  const handleRemoveQuestion = (idx) => {
    setCustomQuestions(customQuestions.filter((_, i) => i !== idx));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 print:py-2 print:px-0">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-purple-100 pb-5">
        <div>
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold mb-1">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Clinical Discussion Aid</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('doctorPrep.title')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('doctorPrep.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-xs font-bold text-white shadow-md shadow-purple-200 transition-all print:hidden self-start sm:self-auto"
        >
          <Printer className="w-4 h-4" />
          <span>{t('doctorPrep.printButton')}</span>
        </button>
      </div>

      {/* Prominent Clinical Disclaimer */}
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start space-x-3">
        <Info className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold block">Patient-Reported Summary Notice:</span>
          <p className="leading-relaxed">
            {t('doctorPrep.disclaimer')}
          </p>
        </div>
      </div>

      {/* Main Printable Card */}
      <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-9 shadow-soft space-y-6 print:border-none print:shadow-none print:p-0">
        
        {/* Section 1: User-Reported Symptom & Menstrual Profile */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2 border-b border-purple-50 pb-2">
            <Calendar className="w-4 h-4 text-purple-600" />
            <span>1. Reported Cycle & Health Profile</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Cycle Pattern</span>
              <span className="font-bold text-slate-900 text-sm">
                {screening?.data?.cycle_regularity || 'Not recorded'}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Typical Length</span>
              <span className="font-bold text-slate-900 text-sm">
                {screening?.data?.cycle_length ? `${screening.data.cycle_length} days` : '28-35 days'}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Missed Periods</span>
              <span className="font-bold text-slate-900 text-sm">
                {screening?.data?.missed_periods || 'Occasionally'}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Approx. Duration</span>
              <input
                type="text"
                value={symptomDuration}
                onChange={(e) => setSymptomDuration(e.target.value)}
                className="w-full bg-transparent font-bold text-slate-900 text-sm focus:outline-none border-b border-purple-300 print:border-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Reported Symptoms */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2 border-b border-purple-50 pb-2">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>2. Reported Symptoms of Concern</span>
          </h3>

          {screening?.data?.symptoms && screening.data.symptoms.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {screening.data.symptoms.map((sym) => (
                <span
                  key={sym}
                  className="px-3 py-1 rounded-xl bg-purple-50 text-purple-800 border border-purple-200 text-xs font-bold"
                >
                  ✓ {sym}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">
              User reported general ovulatory inquiry without severe cutaneous signs.
            </p>
          )}
        </div>

        {/* Section 3: Suggested Clinical Questions for Doctor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-purple-50 pb-2">
            <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2">
              <HelpCircle className="w-4 h-4 text-purple-600" />
              <span>3. Questions to Discuss with Your Physician</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-semibold print:hidden">
              You can edit or add questions
            </span>
          </div>

          <div className="space-y-2 text-xs text-slate-700">
            {customQuestions.map((q, idx) => (
              <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3">
                <span className="font-medium leading-relaxed">
                  <strong>Q{idx + 1}:</strong> {q}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveQuestion(idx)}
                  className="text-slate-400 hover:text-rose-600 print:hidden text-xs"
                  title="Remove question"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* Add custom question input */}
          <form onSubmit={handleAddQuestion} className="flex gap-2 print:hidden pt-1">
            <input
              type="text"
              placeholder="Add your own question for the doctor..."
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              className="flex-1 rounded-xl border border-purple-100 bg-slate-50/50 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700"
            >
              Add
            </button>
          </form>
        </div>

        {/* Section 4: Personal Notes & Concerns */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2 border-b border-purple-50 pb-2">
            <Edit3 className="w-4 h-4 text-purple-600" />
            <span>4. {t('doctorPrep.personalNotes')}</span>
          </h3>

          <textarea
            rows="3"
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
            className="w-full rounded-2xl border border-purple-100 bg-slate-50/50 p-3.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 print:border-none print:p-0"
            placeholder="Write any additional details, medications, or concerns..."
          />
        </div>

        {/* Footer print badge */}
        <div className="pt-4 border-t border-purple-50 flex items-center justify-between text-[11px] text-slate-400">
          <span>PCOSense AI — Rotterdam Criteria Clinical Preparation Aid</span>
          <span>Printed on {new Date().toLocaleDateString()}</span>
        </div>

      </div>

    </div>
  );
}
