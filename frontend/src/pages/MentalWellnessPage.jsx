import React, { useEffect, useState } from 'react';
import {
  Brain,
  Moon,
  Smile,
  Heart,
  Sparkles,
  Lock,
  Trash2,
  Play,
  Square,
  Loader2,
  Wind,
  CheckCircle2
} from 'lucide-react';
import {
  getMentalWellness,
  saveMoodRecord,
  deleteMoodRecord,
  saveSleepRecord,
  deleteSleepRecord,
  extractApiError
} from '../services/api';
import { useToast } from '../components/Toast';
import { toIsoDate } from '../utils/cycleMetrics';

const MOOD_OPTIONS = ['Calm', 'Happy', 'Energized', 'Anxious', 'Stressed', 'Low', 'Irritable'];
const QUALITY_OPTIONS = ['Poor', 'Fair', 'Good', 'Restorative'];
const POSITIVE_REMINDERS = [
  'Rest is productive—especially when your body is navigating hormonal shifts.',
  'One gentle breath at a time is enough for today.',
  'Your feelings are valid signals, never weaknesses.',
];

export default function MentalWellnessPage() {
  const { addToast } = useToast();
  const todayIso = toIsoDate(new Date());

  const [loading, setLoading] = useState(true);
  const [moodRecords, setMoodRecords] = useState([]);
  const [sleepRecords, setSleepRecords] = useState([]);

  const [moodForm, setMoodForm] = useState({
    record_date: todayIso,
    mood: 'Calm',
    stress_level: 4,
    energy_level: 6,
    gratitude_note: '',
    journal_entry: '',
  });

  const [sleepForm, setSleepForm] = useState({
    sleep_date: todayIso,
    hours_slept: 7.5,
    sleep_quality: 'Good',
    notes: '',
  });

  // Guided Breathing Timer
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Ready');
  const [breathTick, setBreathTick] = useState(0);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getMentalWellness();
      setMoodRecords(res?.mood_records || []);
      setSleepRecords(res?.sleep_records || []);
    } catch (err) {
      addToast(extractApiError(err, 'Failed to load mental wellness records.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!breathingActive) {
      setBreathPhase('Ready');
      setBreathTick(0);
      return;
    }
    const phases = [
      { label: 'Inhale Slowly (4s)', sec: 4 },
      { label: 'Hold Gently (4s)', sec: 4 },
      { label: 'Exhale Softly (4s)', sec: 4 },
      { label: 'Rest & Relax (4s)', sec: 4 },
    ];
    let step = 0;
    let count = phases[0].sec;
    setBreathPhase(phases[0].label);
    setBreathTick(count);

    const timer = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        step = (step + 1) % phases.length;
        count = phases[step].sec;
        setBreathPhase(phases[step].label);
      }
      setBreathTick(count);
    }, 1000);

    return () => clearInterval(timer);
  }, [breathingActive]);

  const handleSaveMood = async (e) => {
    e.preventDefault();
    try {
      await saveMoodRecord(moodForm);
      addToast('Private mood & journal entry saved.', 'success');
      setMoodForm((prev) => ({ ...prev, gratitude_note: '', journal_entry: '' }));
      loadData();
    } catch (err) {
      addToast(extractApiError(err, 'Could not save mood entry.'), 'error');
    }
  };

  const handleSaveSleep = async (e) => {
    e.preventDefault();
    try {
      await saveSleepRecord(sleepForm);
      addToast('Sleep log saved.', 'success');
      setSleepForm((prev) => ({ ...prev, notes: '' }));
      loadData();
    } catch (err) {
      addToast(extractApiError(err, 'Could not save sleep entry.'), 'error');
    }
  };

  const handleDeleteMood = async (id) => {
    if (!window.confirm('Delete this private mood/journal entry?')) return;
    try {
      await deleteMoodRecord(id);
      addToast('Mood entry deleted.', 'success');
      loadData();
    } catch (err) {
      addToast(extractApiError(err, 'Could not delete mood entry.'), 'error');
    }
  };

  const handleDeleteSleep = async (id) => {
    if (!window.confirm('Delete this sleep entry?')) return;
    try {
      await deleteSleepRecord(id);
      addToast('Sleep record deleted.', 'success');
      loadData();
    } catch (err) {
      addToast(extractApiError(err, 'Could not delete sleep entry.'), 'error');
    }
  };

  const reminder = POSITIVE_REMINDERS[new Date().getDate() % POSITIVE_REMINDERS.length];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-purple-100 pb-5">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
            <Brain className="w-3.5 h-3.5" />
            <span>Sakhi Emotional & Sleep Wellness</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Mental Wellness & Private Journal
          </h1>
          <p className="text-xs text-slate-600 max-w-2xl">
            Track daily moods, stress, and sleep alongside guided breathing relaxation. Your journal entries remain strictly private to your account.
          </p>
        </div>

        <div className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
          <Lock className="w-4 h-4 text-emerald-600" />
          <span>100% Private User Journal</span>
        </div>
      </div>

      {/* Top Row: Positive Wellness Reminder + Guided Breathing Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-gradient-to-br from-purple-600 via-purple-500 to-pink-500 p-6 text-white shadow-soft-lg flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="inline-flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Positive Wellness Reminder</span>
            </span>
            <p className="text-xl font-serif italic leading-relaxed">“{reminder}”</p>
          </div>
          <div className="text-xs text-purple-100 space-y-1">
            <p className="font-bold text-white">Meditation & Relaxation Ideas:</p>
            <p>• 5-minute body scan before sleep • Gratitude journaling • Gentle humming breath (Bhramari)</p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="space-y-2 text-center sm:text-left">
            <span className="inline-flex items-center space-x-1.5 text-xs font-bold text-purple-700">
              <Wind className="w-4 h-4" />
              <span>Guided Box Breathing (4-4-4-4)</span>
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">{breathPhase}</h2>
            <p className="text-xs text-slate-500">
              Slow rhythmic breathing calms cortisol and eases tension during stressful days.
            </p>
            <button
              type="button"
              onClick={() => setBreathingActive(!breathingActive)}
              className={`mt-2 inline-flex items-center space-x-2 px-5 py-2.5 rounded-2xl text-xs font-bold shadow-sm transition-all ${
                breathingActive
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {breathingActive ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{breathingActive ? 'Stop Session' : 'Start Guided Breathing'}</span>
            </button>
          </div>

          <div
            className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center transition-all duration-700 flex-shrink-0 ${
              breathingActive
                ? 'border-pink-400 bg-gradient-to-br from-purple-100 to-pink-100 scale-105'
                : 'border-purple-100 bg-purple-50/60'
            }`}
          >
            <span className="text-3xl font-extrabold text-purple-800">{breathingActive ? breathTick : '4s'}</span>
            <span className="text-[10px] font-bold uppercase text-purple-600">Cycle</span>
          </div>
        </div>
      </div>

      {/* Forms Row: Mood/Stress/Journal + Sleep Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Mood, Stress & Private Journal Form */}
        <form
          onSubmit={handleSaveMood}
          className="lg:col-span-7 rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4"
        >
          <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
            <Smile className="w-4 h-4 text-purple-600" />
            <span>Daily Mood, Stress & Private Journal</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Date</label>
              <input
                type="date"
                required
                value={moodForm.record_date}
                onChange={(e) => setMoodForm({ ...moodForm, record_date: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mood</label>
              <select
                value={moodForm.mood}
                onChange={(e) => setMoodForm({ ...moodForm, mood: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs font-semibold"
              >
                {MOOD_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Stress Level</span>
                <span className="text-rose-600">{moodForm.stress_level}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={moodForm.stress_level}
                onChange={(e) => setMoodForm({ ...moodForm, stress_level: Number(e.target.value) })}
                className="w-full accent-pink-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Energy Level</span>
                <span className="text-purple-700">{moodForm.energy_level}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={moodForm.energy_level}
                onChange={(e) => setMoodForm({ ...moodForm, energy_level: Number(e.target.value) })}
                className="w-full accent-purple-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              One Thing You Are Grateful For Today
            </label>
            <input
              type="text"
              value={moodForm.gratitude_note}
              onChange={(e) => setMoodForm({ ...moodForm, gratitude_note: e.target.value })}
              placeholder="A warm cup of tea, a good conversation, or taking time to rest..."
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Private Emotional Wellness Journal
            </label>
            <textarea
              rows="3"
              value={moodForm.journal_entry}
              onChange={(e) => setMoodForm({ ...moodForm, journal_entry: e.target.value })}
              placeholder="Write freely — only you can access your personal reflections."
              className="w-full rounded-2xl border border-purple-100 bg-purple-50/20 p-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold shadow-md inline-flex items-center justify-center space-x-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save Private Mood & Journal</span>
          </button>
        </form>

        {/* Sleep Tracking Form */}
        <form
          onSubmit={handleSaveSleep}
          className="lg:col-span-5 rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
              <Moon className="w-4 h-4 text-purple-600" />
              <span>Sleep Duration & Quality</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Sleep Date</label>
              <input
                type="date"
                required
                value={sleepForm.sleep_date}
                onChange={(e) => setSleepForm({ ...sleepForm, sleep_date: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Hours Slept</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="18"
                  required
                  value={sleepForm.hours_slept}
                  onChange={(e) => setSleepForm({ ...sleepForm, hours_slept: Number(e.target.value) })}
                  className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Sleep Quality</label>
                <select
                  value={sleepForm.sleep_quality}
                  onChange={(e) => setSleepForm({ ...sleepForm, sleep_quality: e.target.value })}
                  className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs font-semibold"
                >
                  {QUALITY_OPTIONS.map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Sleep Notes</label>
              <textarea
                rows="3"
                value={sleepForm.notes}
                onChange={(e) => setSleepForm({ ...sleepForm, notes: e.target.value })}
                placeholder="Woke up refreshed, late screen time, herbal tea..."
                className="w-full rounded-2xl border border-purple-100 bg-purple-50/20 p-3 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow-sm"
          >
            Save Sleep Record
          </button>
        </form>
      </div>

      {/* Saved History Lists */}
      {loading ? (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
              <Heart className="w-4 h-4 text-pink-500" />
              <span>Private Mood & Journal History ({moodRecords.length})</span>
            </h3>
            {moodRecords.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No mood entries logged yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {moodRecords.map((rec) => (
                  <div key={rec.id} className="p-3.5 rounded-2xl bg-purple-50/40 border border-purple-100 flex justify-between gap-2">
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-bold text-slate-900">
                        <span>{rec.record_date}</span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px]">{rec.mood}</span>
                        <span className="text-[11px] text-rose-600">Stress {rec.stress_level}/10</span>
                        <span className="text-[11px] text-emerald-700">Energy {rec.energy_level}/10</span>
                      </div>
                      {rec.gratitude_note && <p className="text-[11px] text-purple-800">Grateful for: {rec.gratitude_note}</p>}
                      {rec.journal_entry && <p className="text-[11px] text-slate-600 italic">"{rec.journal_entry}"</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMood(rec.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 self-start"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
              <Moon className="w-4 h-4 text-purple-600" />
              <span>Sleep History ({sleepRecords.length})</span>
            </h3>
            {sleepRecords.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No sleep records logged yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {sleepRecords.map((rec) => (
                  <div key={rec.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center space-x-2 font-bold text-slate-900">
                        <span>{rec.sleep_date}</span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px]">
                          {rec.hours_slept} hrs · {rec.sleep_quality}
                        </span>
                      </div>
                      {rec.notes && <p className="text-[11px] text-slate-500 mt-1">{rec.notes}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSleep(rec.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 self-start"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
