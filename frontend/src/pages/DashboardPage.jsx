import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  Sparkles,
  CalendarDays,
  Clock,
  Sun,
  TrendingUp,
  FileSearch,
  Utensils,
  Flower2,
  Smile,
  Activity,
  ArrowRight,
  Loader2,
  Download,
  Trash2,
  Eye
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import {
  getUserDashboardData,
  getCycleLogs,
  deleteSingleScreening,
  extractApiError
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { computeCycleMetrics } from '../utils/cycleMetrics';
import { generatePdfReport } from '../utils/pdfReport';

export default function DashboardPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cycleLogs, setCycleLogs] = useState([]);
  const [dashboard, setDashboard] = useState({
    total_screenings: 0,
    latest_screening: null,
    screening_history: [],
    recent_cycles: [],
    latest_report: null,
    latest_mood: null,
    recent_yoga: [],
    recent_sleep: [],
    food_preferences: { dietary_preference: 'Vegetarian' },
  });

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, cycleRes] = await Promise.all([
        getUserDashboardData(),
        getCycleLogs().catch(() => ({ logs: [] })),
      ]);
      if (dashRes?.dashboard) setDashboard(dashRes.dashboard);
      setCycleLogs(cycleRes?.logs || dashRes?.dashboard?.recent_cycles || []);
    } catch (err) {
      setError(extractApiError(err, 'Could not load dashboard summary.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const latestScreening = dashboard.latest_screening;
  const latestReport = dashboard.latest_report;
  const latestMood = dashboard.latest_mood;
  const metrics = computeCycleMetrics(cycleLogs, latestScreening);

  const handleDownloadPdf = (rec) => {
    if (!rec) return;
    try {
      generatePdfReport(
        {
          session_id: rec.session_id,
          age: rec.age,
          bmi: rec.bmi,
          symptoms: rec.symptoms || [],
          cycle_regularity: rec.cycle_regularity || 'Regular',
          cycle_length: rec.cycle_length || 28,
          period_duration: rec.period_duration || 5,
        },
        {
          risk_category: rec.risk_category,
          risk_score: rec.risk_score,
          contributing_factors: rec.contributing_factors || [],
          recommendations: ['Discuss findings with a qualified gynecologist or endocrinologist.']
        }
      );
      addToast('PDF report downloaded!', 'success');
    } catch {
      addToast('Failed to download PDF.', 'error');
    }
  };

  const handleDeleteScreening = async (id) => {
    if (!window.confirm('Delete this screening entry?')) return;
    try {
      await deleteSingleScreening(id);
      addToast('Screening record deleted.', 'success');
      loadDashboard();
    } catch (err) {
      addToast(extractApiError(err, 'Could not delete record.'), 'error');
    }
  };

  // Build health progress chart from real cycle pain / duration data
  const progressData = metrics.periodLogs
    .slice()
    .reverse()
    .slice(-8)
    .map((log) => ({
      date: log.start_date,
      pain: log.pain_level || 1,
      duration: log.cycle_length || 5,
    }));

  // Build Recent Activities timeline from real saved user records
  const recentActivities = [
    ...cycleLogs.slice(0, 3).map((c) => ({
      id: `cyc-${c.id}`,
      label: c.flow_intensity === 'None' ? 'Logged Daily Symptoms' : `Logged Period (${c.flow_intensity})`,
      date: c.start_date,
      path: '/tracker',
    })),
    ...(latestReport
      ? [{ id: `rep-${latestReport.id}`, label: `Analyzed Report: ${latestReport.file_name}`, date: latestReport.created_at?.slice(0, 10), path: '/reports' }]
      : []),
    ...(dashboard.recent_yoga || []).slice(0, 2).map((y) => ({
      id: `yog-${y.id}`,
      label: `Yoga / Movement: ${y.exercise_name} (${y.duration_minutes}m)`,
      date: y.activity_date,
      path: '/yoga',
    })),
    ...(latestMood
      ? [{ id: `mood-${latestMood.id}`, label: `Mood Check-in: ${latestMood.mood} (Stress ${latestMood.stress_level}/10)`, date: latestMood.record_date, path: '/mental-wellness' }]
      : []),
    ...(latestScreening
      ? [{ id: `scr-${latestScreening.id}`, label: `PCOS Screening: ${latestScreening.risk_category}`, date: latestScreening.created_at?.slice(0, 10), path: `/result/${latestScreening.session_id}` }]
      : []),
  ]
    .sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1))
    .slice(0, 6);

  const dietPref = dashboard.food_preferences?.dietary_preference || 'Vegetarian';
  const foodTip =
    dietPref === 'Non-Vegetarian'
      ? 'Pair iron-rich palak dal or grilled fish with ragi roti and fresh curd.'
      : 'Include ragi malt, palak masoor dal, soaked almonds, guava, and homemade curd today.';

  const yogaTip =
    metrics.phase.short === 'Menstrual'
      ? 'Gentle Supta Baddha Konasana & Child’s Pose (5–8 min) to ease pelvic tension.'
      : '20-min post-meal brisk walk + Anulom Vilom breathing for steady energy.';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. Personalized Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-700 via-purple-600 to-pink-500 p-6 sm:p-8 text-white shadow-soft-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Sakhi — Your Personal Women’s Health Companion</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Welcome back, {user?.display_name || 'Friend'}!
          </h1>
          <p className="text-xs sm:text-sm text-purple-100 max-w-xl">
            {metrics.phase.description}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/tracker"
            className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white transition-all"
          >
            Log Period
          </Link>
          <Link
            to="/reports"
            className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white transition-all"
          >
            Analyze Report
          </Link>
          <Link
            to="/screening"
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-2xl bg-white text-purple-900 hover:bg-purple-50 text-xs font-extrabold shadow-md transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>PCOS Screening</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* 2. Menstrual Cycle Summary + Upcoming Period Estimate */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-purple-700 flex items-center justify-between">
            <span>Current Cycle Day</span>
            <HeartPulse className="w-4 h-4 text-pink-500" />
          </span>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {loading ? <Loader2 className="w-5 h-5 animate-spin text-purple-600" /> : metrics.currentCycleDay ? `Day ${metrics.currentCycleDay}` : '—'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.currentCycleDay ? `Of ~${metrics.averageCycleLength}-day cycle` : 'Log period to start'}
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-slate-500 flex items-center justify-between">
            <span>Last Period Date</span>
            <CalendarDays className="w-4 h-4 text-purple-600" />
          </span>
          <div className="text-lg font-extrabold text-slate-900 mt-2">{metrics.lastPeriodFormatted}</div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.lastPeriodDate ? `${metrics.bleedingDays} bleeding day(s)` : 'No cycle logged'}
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-slate-500 flex items-center justify-between">
            <span>Avg Cycle Length</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </span>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {metrics.periodLogs.length > 0 ? `${metrics.averageCycleLength}d` : '—'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.periodLogs.length >= 2
              ? `From ${metrics.periodLogs.length} cycles`
              : 'Needs 2+ cycles for avg'}
          </p>
        </div>

        <div className="rounded-3xl bg-purple-50/70 border border-purple-200 p-5 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-purple-800 flex items-center justify-between">
            <span>Upcoming Period Est.</span>
            <Clock className="w-4 h-4 text-pink-500" />
          </span>
          <div className="text-lg font-extrabold text-purple-950 mt-2">
            {metrics.periodLogs.length > 0 ? metrics.estimatedNextPeriodFormatted : 'Insufficient data'}
          </div>
          <p className="text-[11px] text-purple-700 font-semibold mt-1">
            {metrics.daysUntilNextPeriod === null
              ? 'Log a period first'
              : metrics.daysUntilNextPeriod > 0
                ? `Estimated in ${metrics.daysUntilNextPeriod} day(s)`
                : metrics.daysUntilNextPeriod === 0
                  ? 'Estimated today'
                  : `${Math.abs(metrics.daysUntilNextPeriod)} day(s) past estimate`}
          </p>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-pink-50 to-purple-50 border border-pink-200 p-5 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-pink-700 flex items-center justify-between">
            <span>Menstrual Phase</span>
            <Sun className="w-4 h-4 text-pink-500" />
          </span>
          <div className="text-lg font-extrabold text-slate-900 mt-2">{metrics.phase.name}</div>
          <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{metrics.phase.description}</p>
        </div>
      </div>

      {/* 3. Latest Health Report Summary + Mood Summary + Daily Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Latest Health Report Summary */}
        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold text-purple-800 uppercase">
              <FileSearch className="w-4 h-4 text-purple-600" />
              <span>Latest Health Report</span>
            </div>
            {latestReport ? (
              <>
                <h3 className="text-sm font-extrabold text-slate-900 truncate">{latestReport.file_name}</h3>
                <p className="text-xs text-slate-600 line-clamp-3">{latestReport.summary}</p>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                No lab report uploaded yet. Upload blood, thyroid, or hormone reports for AI summary.
              </p>
            )}
          </div>
          <Link to="/reports" className="text-xs font-bold text-purple-700 hover:underline inline-flex items-center space-x-1">
            <span>{latestReport ? 'View Report Analysis' : 'Upload Report'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mood Summary */}
        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold text-pink-700 uppercase">
              <Smile className="w-4 h-4 text-pink-500" />
              <span>Mood Summary</span>
            </div>
            {latestMood ? (
              <>
                <h3 className="text-lg font-extrabold text-slate-900">{latestMood.mood}</h3>
                <p className="text-xs text-slate-600">
                  Stress {latestMood.stress_level}/10 · Energy {latestMood.energy_level}/10 ({latestMood.record_date})
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                No mood check-in recorded yet. Track your mood, stress, and sleep privately.
              </p>
            )}
          </div>
          <Link to="/mental-wellness" className="text-xs font-bold text-pink-600 hover:underline inline-flex items-center space-x-1">
            <span>Open Mental Wellness</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Food Recommendation */}
        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-700 uppercase">
              <Utensils className="w-4 h-4 text-emerald-600" />
              <span>Food Recommendation</span>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">{dietPref} Balance</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{foodTip}</p>
          </div>
          <Link to="/nutrition" className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center space-x-1">
            <span>View Meal Plan & Water</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Yoga Recommendation */}
        <div className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 uppercase">
              <Flower2 className="w-4 h-4 text-indigo-600" />
              <span>Yoga Recommendation</span>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">Daily Gentle Movement</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{yogaTip}</p>
          </div>
          <Link to="/yoga" className="text-xs font-bold text-indigo-700 hover:underline inline-flex items-center space-x-1">
            <span>Explore Yoga & Exercise</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 4. Health Progress Chart + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between border-b border-purple-50 pb-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2">
              <Activity className="w-4 h-4 text-purple-600" />
              <span>Health Progress: Cycle Duration & Pain Trends</span>
            </h3>
            <Link to="/insights" className="text-xs font-bold text-purple-700 hover:underline">
              Full Analytics →
            </Link>
          </div>

          {progressData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="duration" name="Bleed Days" stroke="#9333EA" fill="#E9D5FF" />
                  <Area type="monotone" dataKey="pain" name="Pain (1-10)" stroke="#EC4899" fill="#FCE7F3" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2">
              <p>Log cycle dates to view your personal health progress chart.</p>
              <Link to="/tracker" className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold">
                Open Cycle Tracker
              </Link>
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 border-b border-purple-50 pb-3">
            Recent Activities
          </h3>
          {recentActivities.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No recent activities yet. Start by logging your period, uploading a report, or completing a PCOS check.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.map((act) => (
                <Link
                  key={act.id}
                  to={act.path}
                  className="p-3 rounded-2xl bg-purple-50/40 hover:bg-purple-50 border border-purple-100 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="text-xs font-semibold text-slate-800 truncate">{act.label}</span>
                  <span className="text-[11px] text-slate-400 flex-shrink-0">{act.date}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. Recent PCOS Screening History */}
      <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4">
        <div className="flex items-center justify-between border-b border-purple-50 pb-3">
          <h3 className="text-base font-extrabold text-slate-900">
            PCOS Screening History ({dashboard.screening_history?.length || 0})
          </h3>
          <Link to="/screening" className="text-xs font-bold text-purple-700 hover:underline">
            + Start New Screening
          </Link>
        </div>

        {!dashboard.screening_history || dashboard.screening_history.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No PCOS screenings saved yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-purple-100 text-slate-400 uppercase font-semibold">
                  <th className="py-2.5 px-3">Session</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">BMI</th>
                  <th className="py-2.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {dashboard.screening_history.map((rec) => (
                  <tr key={rec.id} className="hover:bg-purple-50/30">
                    <td className="py-2.5 px-3 font-mono font-bold text-purple-900">{rec.session_id}</td>
                    <td className="py-2.5 px-3 text-slate-500">{new Date(rec.created_at).toLocaleDateString()}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold text-[11px]">
                        {rec.risk_category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{rec.bmi} kg/m²</td>
                    <td className="py-2.5 px-3 flex items-center space-x-2">
                      <Link to={`/result/${rec.session_id}`} className="p-1 text-purple-700 hover:bg-purple-100 rounded-lg" title="View">
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      <button type="button" onClick={() => handleDownloadPdf(rec)} className="p-1 text-slate-500 hover:text-purple-700 rounded-lg" title="PDF">
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDeleteScreening(rec.id)} className="p-1 text-slate-400 hover:text-rose-600 rounded-lg" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
