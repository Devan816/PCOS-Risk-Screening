import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Activity,
  TrendingUp,
  Moon,
  Flower2,
  Smile,
  Info,
  Loader2,
  Download,
  Stethoscope
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { getCombinedInsights, extractApiError } from '../services/api';
import { computeCycleMetrics } from '../utils/cycleMetrics';
import { generatePdfReport } from '../utils/pdfReport';
import { useToast } from '../components/Toast';

export default function InsightsPage() {
  const { addToast } = useToast();
  const [range, setRange] = useState('month'); // 'week' | 'month' | 'year'
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    cycles: [],
    yoga_activities: [],
    mood_records: [],
    sleep_records: [],
    latest_screening: null,
    total_screenings: 0,
    reports: [],
  });

  useEffect(() => {
    const fetchInsights = async () => {
      setLoading(true);
      try {
        const res = await getCombinedInsights(range);
        setData(res);
      } catch (err) {
        addToast(extractApiError(err, 'Failed to load combined health insights.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, [range]);

  const metrics = computeCycleMetrics(data.cycles, data.latest_screening);
  const periodTrends = metrics.periodLogs
    .slice()
    .reverse()
    .map((c) => ({
      date: c.start_date,
      duration: c.cycle_length || 5,
      pain: c.pain_level || 1,
    }));

  const symptomCounts = {};
  (data.cycles || []).forEach((c) => {
    (c.symptoms || []).forEach((s) => {
      symptomCounts[s] = (symptomCounts[s] || 0) + 1;
    });
  });
  const symptomChart = Object.entries(symptomCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const moodChart = (data.mood_records || [])
    .slice()
    .reverse()
    .map((m) => ({
      date: m.record_date,
      stress: m.stress_level,
      energy: m.energy_level,
    }));

  const sleepChart = (data.sleep_records || [])
    .slice()
    .reverse()
    .map((s) => ({
      date: s.sleep_date,
      hours: s.hours_slept,
    }));

  const yogaChart = (data.yoga_activities || [])
    .slice()
    .reverse()
    .map((y) => ({
      date: y.activity_date,
      minutes: y.duration_minutes,
    }));

  const totalYogaMins = (data.yoga_activities || []).reduce((sum, y) => sum + (Number(y.duration_minutes) || 0), 0);
  const avgSleep = data.sleep_records?.length
    ? (data.sleep_records.reduce((s, r) => s + Number(r.hours_slept || 0), 0) / data.sleep_records.length).toFixed(1)
    : null;

  const latest = data.latest_screening;

  const handleDownloadPdf = () => {
    if (!latest) return;
    generatePdfReport(
      {
        session_id: latest.session_id,
        age: latest.age,
        bmi: latest.bmi,
        symptoms: latest.symptoms || [],
        cycle_regularity: latest.cycle_regularity || 'Regular',
        cycle_length: latest.cycle_length || 28,
        period_duration: latest.period_duration || 5,
      },
      {
        risk_category: latest.risk_category,
        risk_score: latest.risk_score,
        contributing_factors: latest.contributing_factors || [],
        recommendations: ['Discuss results with a licensed gynecologist or endocrinologist.'],
      }
    );
    addToast('PDF report downloaded!', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header + Timeframe Filter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-purple-100 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Sakhi Holistic Health Analytics</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Health Insights & Trends
          </h1>
          <p className="text-xs text-slate-600">
            Unified analytics across your menstrual cycles, symptoms, moods, yoga minutes, and sleep logs.
          </p>
        </div>

        {/* Weekly / Monthly / Yearly Filter */}
        <div className="inline-flex bg-white p-1 rounded-2xl border border-purple-100 shadow-2xs self-start md:self-auto">
          {[
            { id: 'week', label: 'Weekly' },
            { id: 'month', label: 'Monthly' },
            { id: 'year', label: 'Yearly' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                range === opt.id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-purple-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transparency Notice: Facts vs Estimates */}
      <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-950 flex items-start space-x-2.5">
        <Info className="w-4 h-4 text-purple-700 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Fact vs. Estimate Transparency:</strong> Every chart below plots only your <strong>recorded</strong> entries within the selected timeframe. Upcoming period dates are statistical <strong>estimates</strong> based on recorded cycle gaps and are never medical diagnoses.
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-slate-500">Recorded Period Logs</span>
          <div className="text-3xl font-extrabold text-purple-900 mt-1">{metrics.periodLogs.length}</div>
          <p className="text-[11px] text-slate-500">
            {metrics.periodLogs.length >= 2
              ? `Measured avg: ${metrics.averageCycleLength} days`
              : 'Estimate: 28d baseline'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-slate-500">Exercise / Yoga Minutes</span>
          <div className="text-3xl font-extrabold text-pink-600 mt-1">{totalYogaMins} <span className="text-sm font-semibold">min</span></div>
          <p className="text-[11px] text-slate-500">{data.yoga_activities?.length || 0} recorded sessions</p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-slate-500">Average Sleep</span>
          <div className="text-3xl font-extrabold text-indigo-700 mt-1">{avgSleep ? `${avgSleep}h` : '—'}</div>
          <p className="text-[11px] text-slate-500">{data.sleep_records?.length || 0} recorded nights</p>
        </div>

        <div className="p-5 rounded-3xl bg-purple-50 border border-purple-200 shadow-soft">
          <span className="text-[11px] font-bold uppercase text-purple-800">Mood & Reports</span>
          <div className="text-2xl font-extrabold text-purple-950 mt-1">
            {data.mood_records?.length || 0} moods · {data.reports?.length || 0} labs
          </div>
          <p className="text-[11px] text-purple-700">Recorded in this account</p>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Cycle Duration & Pain Trends */}
          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              <span>Bleeding Duration & Pain-Level Trends</span>
            </h3>
            {periodTrends.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={periodTrends} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="duration" name="Duration (Days)" stroke="#9333EA" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="pain" name="Pain (1-10)" stroke="#EC4899" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="h-44 flex items-center justify-center text-xs text-slate-400">No recorded period cycles in this range.</p>
            )}
          </div>

          {/* 2. Symptom Frequency */}
          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
              <Activity className="w-4 h-4 text-pink-500" />
              <span>Recorded Symptom Frequency</span>
            </h3>
            {symptomChart.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={symptomChart} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Occurrences" fill="#A855F7" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="h-44 flex items-center justify-center text-xs text-slate-400">No symptoms logged in this timeframe.</p>
            )}
          </div>

          {/* 3. Mood Stress & Energy Trends */}
          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
              <Smile className="w-4 h-4 text-purple-600" />
              <span>Mood Stress & Energy Trends</span>
            </h3>
            {moodChart.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={moodChart} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="stress" name="Stress (1-10)" stroke="#E11D48" strokeWidth={2} />
                    <Line type="monotone" dataKey="energy" name="Energy (1-10)" stroke="#10B981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="h-44 flex items-center justify-center text-xs text-slate-400">Log mood check-ins to track stress & energy.</p>
            )}
          </div>

          {/* 4. Yoga Exercise Minutes & Sleep Trends */}
          <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
              <Flower2 className="w-4 h-4 text-emerald-600" />
              <span>Exercise Minutes & Sleep Hours</span>
            </h3>
            {yogaChart.length > 0 || sleepChart.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={yogaChart}>
                    <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 9 }} />
                    <Tooltip />
                    <Bar dataKey="minutes" name="Yoga Min" fill="#EC4899" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sleepChart}>
                    <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 9 }} />
                    <Tooltip />
                    <Bar dataKey="hours" name="Sleep Hrs" fill="#7E22CE" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="h-44 flex items-center justify-center text-xs text-slate-400">Log yoga or sleep entries to see movement & rest charts.</p>
            )}
          </div>
        </div>
      )}

      {/* Latest PCOS Screening Summary + Export */}
      <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-purple-700">Latest PCOS Risk Screening</span>
          <h3 className="text-lg font-extrabold text-slate-900">
            {latest ? `${latest.risk_category} (${Math.round((latest.risk_score || 0) * 100)}%)` : 'No Screening Completed Yet'}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/doctor-prep" className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl border border-purple-200 text-xs font-bold text-purple-800 hover:bg-purple-50">
            <Stethoscope className="w-4 h-4" />
            <span>Doctor Visit Prep</span>
          </Link>
          {latest && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF Summary</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
