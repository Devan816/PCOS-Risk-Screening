import React, { useEffect, useState } from 'react';
import {
  NotebookPen,
  Smile,
  Frown,
  Meh,
  Sun,
  CloudRain,
  Sparkles,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Heart
} from 'lucide-react';
import { deleteCycleLog, getCycleLogs, saveCycleLog, extractApiError } from '../services/api';
import { useToast } from '../components/Toast';
import { toIsoDate, formatReadableDate } from '../utils/cycleMetrics';

const MOODS = [
  { value: 'Energized', label: 'Energized', icon: Sun },
  { value: 'Normal', label: 'Balanced', icon: Smile },
  { value: 'Low', label: 'Low Energy', icon: Meh },
  { value: 'Anxious', label: 'Anxious', icon: CloudRain },
  { value: 'Irritable', label: 'Irritable', icon: Frown },
];

const DAILY_SYMPTOMS = [
  'Cramping',
  'Bloating',
  'Fatigue',
  'Acne Flare',
  'Headache',
  'Backache',
  'Mood Swings',
  'Sugar Cravings',
  'Breast Tenderness',
  'Sleep Disruption',
];

export default function DailyLogPage() {
  const { addToast } = useToast();
  const todayIso = toIsoDate(new Date());

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    log_date: todayIso,
    mood: 'Normal',
    pain_level: 2,
    flow_intensity: 'None',
    symptoms: [],
    notes: '',
  });

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCycleLogs();
      setLogs(data.logs || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load daily logs.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const toggleSymptom = (sym) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(sym)
        ? prev.symptoms.filter((s) => s !== sym)
        : [...prev.symptoms, sym],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.log_date) {
      setError('Please choose a date for your check-in.');
      return;
    }

    setSubmitting(true);
    try {
      await saveCycleLog({
        start_date: form.log_date,
        end_date: form.log_date,
        cycle_length: 1,
        flow_intensity: form.flow_intensity,
        pain_level: form.pain_level,
        mood: form.mood,
        symptoms: form.symptoms,
        notes: form.notes.trim(),
      });
      addToast('Daily symptom & mood check-in saved!', 'success');
      setForm((prev) => ({
        ...prev,
        symptoms: [],
        notes: '',
      }));
      loadLogs();
    } catch (err) {
      const msg = extractApiError(err, 'Could not save daily log.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this daily check-in?')) return;
    try {
      await deleteCycleLog(id);
      addToast('Entry deleted.', 'success');
      loadLogs();
    } catch (err) {
      addToast(extractApiError(err, 'Could not delete entry.'), 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-[#F2E2E5] pb-5 space-y-2">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#FDECEF] text-[#9E4257] border border-[#F3CCD4] text-xs font-semibold">
          <NotebookPen className="w-3.5 h-3.5 text-[#B55469]" />
          <span>SAKHI Daily Wellbeing Check-in</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#2F1F24]">
          Daily Symptom & Mood Log
        </h1>
        <p className="text-xs text-[#6A5058] max-w-2xl">
          Take 30 seconds to note how your body and mind feel today. Patterns across days help uncover hormonal triggers and prepare clearer doctor notes.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-2xl bg-[#FDF2F4] border border-[#F0BCC6] text-xs font-semibold text-[#8E2A3F] flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-[#B55469] flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Check-in Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-3xl bg-white border border-[#F2E2E5] p-6 sm:p-8 shadow-card space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                Check-in Date <span className="text-[#C96B7E]">*</span>
              </label>
              <input
                type="date"
                required
                value={form.log_date}
                onChange={(e) => setForm({ ...form, log_date: e.target.value })}
                className="w-full rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 px-4 py-2.5 text-xs font-semibold text-[#2F1F24] focus:outline-none focus:ring-2 focus:ring-[#C96B7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                Bleeding / Flow Today
              </label>
              <select
                value={form.flow_intensity}
                onChange={(e) => setForm({ ...form, flow_intensity: e.target.value })}
                className="w-full rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 px-4 py-2.5 text-xs font-semibold text-[#2F1F24] focus:outline-none focus:ring-2 focus:ring-[#C96B7E]"
              >
                <option value="None">None (Symptom Check-in Only)</option>
                <option value="Light">Light Flow</option>
                <option value="Medium">Medium Flow</option>
                <option value="Heavy">Heavy Flow</option>
              </select>
            </div>
          </div>

          {/* Mood Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-2">
              How Are You Feeling Today?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {MOODS.map((m) => {
                const Icon = m.icon;
                const active = form.mood === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setForm({ ...form, mood: m.value })}
                    className={`p-3 rounded-2xl border text-center flex flex-col items-center space-y-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FDECEF] border-[#B55469] text-[#8E394E] shadow-xs'
                        : 'bg-[#FAF5F1]/60 border-[#EEDFE2] text-[#5F4850] hover:border-[#DDA9B5]'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-[#B55469]' : 'text-[#8E737B]'}`} />
                    <span className="text-[11px] font-bold">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pain / Discomfort Slider */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850]">
                Discomfort / Cramp Level
              </label>
              <span className="text-xs font-extrabold text-[#9E4257] bg-[#FDECEF] px-2.5 py-0.5 rounded-full">
                {form.pain_level} / 10
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={form.pain_level}
              onChange={(e) => setForm({ ...form, pain_level: parseInt(e.target.value, 10) })}
              className="w-full accent-[#B55469]"
            />
            <div className="flex justify-between text-[10px] text-[#8E737B] mt-1">
              <span>1 · Calm & comfortable</span>
              <span>5 · Moderate cramps</span>
              <span>10 · Severe pain</span>
            </div>
          </div>

          {/* Symptom Tags */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-2">
              Physical & Hormonal Cues
            </label>
            <div className="flex flex-wrap gap-2">
              {DAILY_SYMPTOMS.map((sym) => {
                const selected = form.symptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#B55469] text-white border-[#B55469] shadow-2xs'
                        : 'bg-[#FAF5F1]/60 text-[#5F4850] border-[#EEDFE2] hover:border-[#DDA9B5]'
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
              Personal Journal Notes (Optional)
            </label>
            <textarea
              rows="3"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Sleep quality, cravings, workouts, or anything you'd like to remember..."
              className="w-full rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 p-3.5 text-xs text-[#2F1F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] text-white text-xs font-bold shadow-soft transition-all disabled:opacity-60 inline-flex items-center justify-center space-x-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Check-in...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Daily Check-in</span>
              </>
            )}
          </button>
        </form>

        {/* Recent Check-ins Timeline */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-[#F2E2E5] p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-[#F7EAED] pb-3">
            <h2 className="text-base font-serif font-bold text-[#2F1F24] flex items-center space-x-2">
              <Heart className="w-4 h-4 text-[#B55469]" />
              <span>Recent Check-ins ({logs.length})</span>
            </h2>
          </div>

          {loading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#B55469]" />
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-[#D98899] mx-auto" />
              <p className="text-xs font-bold text-[#4A343B]">No check-ins recorded yet</p>
              <p className="text-[11px] text-[#8E737B]">
                Submit your first daily log on the left to start tracking patterns.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-2xl bg-[#FAF5F1]/70 border border-[#F2E2E5] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#2F1F24]">
                        {formatReadableDate(entry.start_date)}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="px-2 py-0.5 rounded-full bg-[#FDECEF] text-[#9E4257] text-[10px] font-bold">
                          Mood: {entry.mood}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#EEDFE2] text-[#5F4850] text-[10px] font-semibold">
                          Pain {entry.pain_level}/10
                        </span>
                        {entry.flow_intensity && entry.flow_intensity !== 'None' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#B55469] text-white text-[10px] font-bold">
                            {entry.flow_intensity} Flow
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="p-1.5 text-[#9E848B] hover:text-[#9E4257] rounded-lg hover:bg-[#FDECEF]"
                      title="Delete check-in"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {entry.symptoms?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {entry.symptoms.map((sym) => (
                        <span
                          key={sym}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#EEDFE2] text-[#6A5058]"
                        >
                          {sym}
                        </span>
                      ))}
                    </div>
                  )}

                  {entry.notes && (
                    <p className="text-[11px] text-[#6A5058] italic leading-relaxed">
                      “{entry.notes}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
