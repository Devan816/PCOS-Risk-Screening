import React, { useEffect, useState } from 'react';
import {
  Flower2,
  Clock,
  ShieldAlert,
  CheckCircle2,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
  Activity
} from 'lucide-react';
import { getYogaData, logYogaActivity, deleteYogaActivity, extractApiError } from '../services/api';
import { useToast } from '../components/Toast';
import { toIsoDate } from '../utils/cycleMetrics';

// Clean minimal pose illustration SVG per category
function PoseIllustration({ category }) {
  return (
    <div className="w-full h-28 rounded-2xl bg-gradient-to-br from-purple-50 via-pink-50 to-white border border-purple-100 flex items-center justify-center">
      <svg viewBox="0 0 120 70" className="w-28 h-20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="60" cy="18" r="8" fill="#9333EA" fillOpacity="0.85" />
        {category?.includes('Breathing') ? (
          <>
            <path d="M40 52 C45 35, 75 35, 80 52" stroke="#EC4899" strokeWidth="4" strokeLinecap="round" />
            <path d="M35 42 C48 28, 72 28, 85 42" stroke="#A855F7" strokeWidth="2.5" strokeDasharray="3 3" />
          </>
        ) : category?.includes('Walking') ? (
          <>
            <path d="M60 27 L55 44 L45 60" stroke="#9333EA" strokeWidth="4" strokeLinecap="round" />
            <path d="M56 42 L70 59" stroke="#EC4899" strokeWidth="4" strokeLinecap="round" />
            <path d="M46 33 L72 36" stroke="#A855F7" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M60 27 L60 44" stroke="#9333EA" strokeWidth="4" strokeLinecap="round" />
            <path d="M36 54 Q60 40 84 54" stroke="#EC4899" strokeWidth="4" strokeLinecap="round" />
            <path d="M42 36 Q60 26 78 36" stroke="#A855F7" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}

export default function YogaExercisePage() {
  const { addToast } = useToast();
  const todayIso = toIsoDate(new Date());

  const [exercises, setExercises] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');

  const [form, setForm] = useState({
    activity_date: todayIso,
    exercise_name: 'Baddha Konasana (Butterfly Pose)',
    category: 'Beginner Yoga',
    duration_minutes: 15,
    intensity: 'Gentle',
    notes: '',
  });

  const loadYoga = async () => {
    setLoading(true);
    try {
      const res = await getYogaData();
      setExercises(res?.exercises || []);
      setActivities(res?.activities || []);
    } catch (err) {
      addToast(extractApiError(err, 'Failed to load yoga & exercise guidance.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadYoga();
  }, []);

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await logYogaActivity(form);
      addToast('Yoga / exercise activity logged!', 'success');
      setForm((prev) => ({ ...prev, notes: '' }));
      loadYoga();
    } catch (err) {
      addToast(extractApiError(err, 'Could not log activity.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogExercise = async (ex) => {
    try {
      await logYogaActivity({
        activity_date: todayIso,
        exercise_name: ex.name,
        category: ex.category,
        duration_minutes: ex.duration_minutes,
        intensity: ex.intensity,
        notes: 'Completed via Sakhi Yoga Guide',
      });
      addToast(`Logged "${ex.name}" (${ex.duration_minutes} min)!`, 'success');
      loadYoga();
    } catch (err) {
      addToast(extractApiError(err, 'Could not log session.'), 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this activity entry?')) return;
    try {
      await deleteYogaActivity(id);
      addToast('Activity removed.', 'success');
      loadYoga();
    } catch (err) {
      addToast(extractApiError(err, 'Failed to remove activity.'), 'error');
    }
  };

  const categories = ['All', ...new Set(exercises.map((e) => e.category))];
  const filtered =
    activeCategory === 'All'
      ? exercises
      : exercises.filter((e) => e.category === activeCategory);

  const totalMinutes = activities.reduce((sum, a) => sum + (Number(a.duration_minutes) || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-purple-100 pb-5">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
            <Flower2 className="w-3.5 h-3.5" />
            <span>Sakhi Mindful Movement</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Yoga & Exercise Guidance
          </h1>
          <p className="text-xs text-slate-600 max-w-xl">
            Beginner yoga, gentle stretching, breathing exercises, restorative relaxation, and PCOS-supportive walking routines with clear safety guidance.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-4 py-2.5 rounded-2xl bg-white border border-purple-100 shadow-2xs text-xs">
            <span className="text-slate-400 block text-[10px] font-bold uppercase">Sessions Logged</span>
            <span className="font-extrabold text-purple-900">{activities.length} ({totalMinutes} mins)</span>
          </div>
        </div>
      </div>

      {/* Mandatory Pain / Discomfort Safety Warning */}
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start space-x-3">
        <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Safety First:</strong> Move gently within a comfortable range and breathe naturally. <strong>Stop immediately</strong> if any pose or exercise causes sharp pain, cramping, dizziness, or discomfort, and consult a healthcare professional before resuming.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              activeCategory === cat
                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                : 'bg-white text-slate-600 border-purple-100 hover:border-purple-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ex) => (
            <div
              key={ex.id}
              className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <PoseIllustration category={ex.category} />

                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                    {ex.category}
                  </span>
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-pink-600">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{ex.duration_minutes} min · {ex.intensity}</span>
                  </span>
                </div>

                <h2 className="text-base font-extrabold text-slate-900">{ex.name}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Benefits:</strong> {ex.benefits}
                </p>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-purple-900 uppercase">Instructions</span>
                  <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-600">
                    {ex.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900">
                  <strong>Precautions:</strong> {ex.precautions}
                </div>
              </div>

              <button
                type="button"
                onClick={() => quickLogExercise(ex)}
                className="w-full py-2.5 rounded-xl bg-purple-50 hover:bg-purple-600 text-purple-800 hover:text-white border border-purple-200 text-xs font-bold transition-all inline-flex items-center justify-center space-x-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Completed Today</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Daily Activity Tracker & Logged History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        <form
          onSubmit={handleLogSubmit}
          className="lg:col-span-5 rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4"
        >
          <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
            <Plus className="w-4 h-4 text-purple-600" />
            <span>Log Daily Movement Activity</span>
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Date</label>
              <input
                type="date"
                required
                value={form.activity_date}
                onChange={(e) => setForm({ ...form, activity_date: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Duration (mins)</label>
              <input
                type="number"
                min="1"
                max="240"
                required
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Exercise / Activity Name</label>
            <input
              type="text"
              required
              value={form.exercise_name}
              onChange={(e) => setForm({ ...form, exercise_name: e.target.value })}
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
              >
                <option value="Beginner Yoga">Beginner Yoga</option>
                <option value="Gentle Stretching">Gentle Stretching</option>
                <option value="Breathing Exercises">Breathing Exercises</option>
                <option value="Relaxation Exercises">Relaxation Exercises</option>
                <option value="Walking & Fitness">Walking & Fitness</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Intensity</label>
              <select
                value={form.intensity}
                onChange={(e) => setForm({ ...form, intensity: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
              >
                <option value="Gentle">Gentle</option>
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="Restorative">Restorative</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="How did your body feel?"
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold shadow-md transition-all disabled:opacity-60"
          >
            {submitting ? 'Saving Activity...' : 'Log Activity'}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
            <Activity className="w-4 h-4 text-purple-600" />
            <span>Your Tracked Yoga & Exercise History ({activities.length})</span>
          </h3>

          {activities.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-xs text-slate-400">
              <Sparkles className="w-7 h-7 text-purple-300 mx-auto" />
              <p>No movement sessions logged yet. Tap "Mark Completed Today" on any pose above!</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {activities.map((act) => (
                <div
                  key={act.id}
                  className="p-3.5 rounded-2xl bg-purple-50/40 border border-purple-100 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{act.exercise_name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                        {act.duration_minutes} min · {act.intensity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {act.activity_date} · {act.category}
                      {act.notes ? ` · "${act.notes}"` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(act.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                    title="Delete activity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
