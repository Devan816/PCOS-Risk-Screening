import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Plus,
  Trash2,
  TrendingUp,
  AlertCircle,
  Info,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Smile,
  Activity
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { deleteCycleLog, getCycleLogs, saveCycleLog, extractApiError } from '../services/api';
import { useToast } from '../components/Toast';
import { useLanguage } from '../i18n/LanguageContext';
import { computeCycleMetrics, toIsoDate, formatReadableDate, parseIsoDate } from '../utils/cycleMetrics';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function HealthTrackerPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [historyFilter, setHistoryFilter] = useState('all'); // 'month' | 'year' | 'all'

  const today = new Date();
  const [viewMonth, setViewMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(toIsoDate(today));

  const [form, setForm] = useState({
    start_date: toIsoDate(today),
    end_date: toIsoDate(today),
    flow_intensity: 'Medium',
    pain_level: 3,
    mood: 'Normal',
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
      setError(extractApiError(err, 'Tracker data could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleSymptomCheck = (sym) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(sym)
        ? prev.symptoms.filter((s) => s !== sym)
        : [...prev.symptoms, sym],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.start_date || !form.end_date) {
      setError('Please select both start and end dates.');
      return;
    }
    if (form.end_date < form.start_date) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    const d1 = new Date(form.start_date);
    const d2 = new Date(form.end_date);
    const diffDays = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);

    setSubmitting(true);
    try {
      await saveCycleLog({ ...form, cycle_length: diffDays });
      addToast('Cycle entry saved successfully.', 'success');
      setForm({
        start_date: selectedDate || toIsoDate(today),
        end_date: selectedDate || toIsoDate(today),
        flow_intensity: 'Medium',
        pain_level: 3,
        mood: 'Normal',
        symptoms: [],
        notes: '',
      });
      loadLogs();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save cycle entry.'));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this cycle log entry?')) return;
    try {
      await deleteCycleLog(id);
      addToast('Cycle entry deleted.', 'success');
      loadLogs();
    } catch (err) {
      setError(extractApiError(err, 'Record could not be deleted.'));
    }
  };

  const update = (key, value) => setForm((curr) => ({ ...curr, [key]: value }));

  const metrics = computeCycleMetrics(logs);

  // Compute factual cycle irregularity observations across consecutive period start dates
  const gaps = [];
  for (let i = 0; i < metrics.periodLogs.length - 1; i += 1) {
    const newer = parseIsoDate(metrics.periodLogs[i].start_date);
    const older = parseIsoDate(metrics.periodLogs[i + 1].start_date);
    if (newer && older) {
      const diff = Math.round((newer - older) / (1000 * 60 * 60 * 24));
      if (diff >= 10 && diff <= 120) gaps.push(diff);
    }
  }
  let irregularityNote =
    'Log at least 2 separate menstrual cycles to compute cycle-to-cycle length variation.';
  if (gaps.length >= 1) {
    const minG = Math.min(...gaps);
    const maxG = Math.max(...gaps);
    const variation = maxG - minG;
    if (gaps.some((g) => g < 21 || g > 35) || variation > 7) {
      irregularityNote = `Recorded cycle intervals range from ${minG} to ${maxG} days (variation: ${variation} days). Cycles outside 21–35 days or varying by >7 days are worth sharing with your gynecologist.`;
    } else {
      irregularityNote = `Recorded cycle intervals (${minG}–${maxG} days) fall within the typical 21–35 day reference window.`;
    }
  }

  // Monthly / Yearly history filtering
  const filteredLogs = logs.filter((log) => {
    if (historyFilter === 'all') return true;
    const prefix =
      historyFilter === 'month'
        ? `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}`
        : `${viewMonth.getFullYear()}`;
    return (log.start_date || '').startsWith(prefix);
  });

  // Calendar grid generation
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = viewMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const calendarCells = [];
  for (let i = 0; i < firstDayOffset; i += 1) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) calendarCells.push(new Date(year, month, d));

  const todayIso = toIsoDate(today);
  const selectedDayLogs = logs.filter(
    (l) => selectedDate && l.start_date <= selectedDate && (l.end_date || l.start_date) >= selectedDate
  );

  // Pain & duration chart data
  const chartData = metrics.periodLogs
    .slice()
    .reverse()
    .map((log) => ({
      date: log.start_date,
      duration: log.cycle_length || 5,
      pain: log.pain_level || 1,
    }));

  // Flow intensity trend distribution
  const flowCounts = { Light: 0, Medium: 0, Heavy: 0 };
  metrics.periodLogs.forEach((p) => {
    if (p.flow_intensity in flowCounts) flowCounts[p.flow_intensity] += 1;
  });
  const flowChartData = Object.entries(flowCounts).map(([intensity, count]) => ({ intensity, count }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-purple-100 pb-5">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Sakhi Menstrual Cycle Tracker</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('tracker.title')}
          </h1>
          <p className="text-xs text-slate-600 max-w-xl">{t('tracker.subtitle')}</p>
        </div>

        <div className="flex flex-wrap gap-2.5 text-xs">
          <div className="px-4 py-2 rounded-2xl bg-white border border-purple-100 shadow-2xs">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Cycle Day</span>
            <span className="font-bold text-purple-800">
              {metrics.currentCycleDay ? `Day ${metrics.currentCycleDay}` : 'Not started'}
            </span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-white border border-purple-100 shadow-2xs">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Avg Length</span>
            <span className="font-bold text-slate-900">{metrics.averageCycleLength} days</span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-purple-50 border border-purple-200 shadow-2xs">
            <span className="text-purple-700 block text-[10px] uppercase font-bold">Next Period Est.</span>
            <span className="font-bold text-purple-950">{metrics.estimatedNextPeriodFormatted}</span>
          </div>
        </div>
      </div>

      {/* Cycle Irregularity Insight + Disclaimer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 text-xs text-purple-950 flex items-start space-x-2.5">
          <Activity className="w-4 h-4 text-purple-700 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="block">Cycle Regularity Insight</strong>
            <span className="leading-relaxed">{irregularityNote}</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start space-x-2.5">
          <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span className="leading-relaxed">{t('tracker.disclaimer')}</span>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Calendar + Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Monthly Calendar */}
        <div className="lg:col-span-7 rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">{monthLabel}</h2>
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                className="p-2 rounded-xl border border-purple-100 text-slate-600 hover:bg-purple-50"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                  setSelectedDate(todayIso);
                }}
                className="px-3 py-1.5 rounded-xl border border-purple-100 text-xs font-bold text-purple-700 hover:bg-purple-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                className="p-2 rounded-xl border border-purple-100 text-slate-600 hover:bg-purple-50"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-slate-400">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-1.5">{wd}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cellDate, idx) => {
              if (!cellDate) return <div key={`empty-${idx}`} className="h-12 sm:h-14 rounded-2xl bg-purple-50/30" />;
              const iso = toIsoDate(cellDate);
              const isPeriod = metrics.loggedPeriodDaySet.has(iso);
              const isPredicted = !isPeriod && metrics.predictedPeriodDaySet.has(iso);
              const isFertile = !isPeriod && !isPredicted && metrics.fertileWindowDaySet.has(iso);
              const hasCheckIn = metrics.dailyLogDaySet.has(iso);
              const isToday = iso === todayIso;
              const isSelected = iso === selectedDate;

              let cellStyle = 'bg-white border-purple-100 text-slate-700 hover:border-purple-300';
              if (isPeriod) {
                cellStyle = 'bg-gradient-to-br from-purple-600 to-pink-500 border-purple-600 text-white shadow-xs';
              } else if (isPredicted) {
                cellStyle = 'bg-pink-50 border-dashed border-pink-300 text-pink-800';
              } else if (isFertile) {
                cellStyle = 'bg-emerald-50 border-emerald-200 text-emerald-800';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`relative h-12 sm:h-14 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${cellStyle} ${
                    isSelected ? 'ring-2 ring-purple-700 ring-offset-1' : ''
                  } ${isToday && !isPeriod ? 'underline decoration-pink-500 decoration-2' : ''}`}
                >
                  <span>{cellDate.getDate()}</span>
                  {hasCheckIn && (
                    <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isPeriod ? 'bg-white' : 'bg-pink-500'}`} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-purple-50 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-full bg-purple-600" />
              <span>Logged Period</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-full bg-pink-50 border border-dashed border-pink-300" />
              <span>Predicted Period</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-50 border border-emerald-200" />
              <span>Estimated Fertile Window</span>
            </span>
          </div>
        </div>

        {/* Selected Date + Period Entry Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-purple-100 bg-purple-50/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Selected Date</span>
                <h3 className="text-lg font-extrabold text-slate-900">{formatReadableDate(selectedDate)}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  update('start_date', selectedDate);
                  update('end_date', selectedDate);
                }}
                className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-800 hover:bg-purple-50"
              >
                Use Date ↓
              </button>
            </div>
            {selectedDayLogs.length > 0 ? (
              <div className="space-y-2">
                {selectedDayLogs.map((item) => (
                  <div key={item.id} className="p-3 rounded-2xl bg-white border border-purple-100 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{item.flow_intensity === 'None' ? 'Symptom Check-in' : `${item.flow_intensity} Flow`}</span>
                      <span className="text-purple-700">Mood: {item.mood} · Pain {item.pain_level}/10</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No entries recorded on this date.</p>
            )}
          </div>

          <form onSubmit={submit} className="rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
              <Plus className="w-4 h-4 text-purple-600" />
              <span>{t('tracker.addEntry')}</span>
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('tracker.startDate')} *</label>
                <input
                  required
                  type="date"
                  value={form.start_date}
                  onChange={(e) => update('start_date', e.target.value)}
                  className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('tracker.endDate')} *</label>
                <input
                  required
                  type="date"
                  value={form.end_date}
                  onChange={(e) => update('end_date', e.target.value)}
                  className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('tracker.flow')}</label>
                <select
                  value={form.flow_intensity}
                  onChange={(e) => update('flow_intensity', e.target.value)}
                  className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
                >
                  <option value="Light">{t('tracker.light')}</option>
                  <option value="Medium">{t('tracker.medium')}</option>
                  <option value="Heavy">{t('tracker.heavy')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('tracker.mood')}</label>
                <select
                  value={form.mood}
                  onChange={(e) => update('mood', e.target.value)}
                  className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs"
                >
                  <option value="Normal">{t('tracker.normal')}</option>
                  <option value="Low">{t('tracker.low')}</option>
                  <option value="Anxious">{t('tracker.anxious')}</option>
                  <option value="Irritable">{t('tracker.irritable')}</option>
                  <option value="Energized">{t('tracker.energized')}</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">{t('tracker.painLevel')}:</label>
                <span className="text-xs font-extrabold text-purple-700">{form.pain_level} / 10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={form.pain_level}
                onChange={(e) => update('pain_level', parseInt(e.target.value, 10))}
                className="w-full accent-purple-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Associated Symptoms</label>
              <div className="flex flex-wrap gap-1.5">
                {['Acne Flare', 'Cramping', 'Bloating', 'Fatigue', 'Headache', 'Backache'].map((sym) => {
                  const isSelected = form.symptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => handleSymptomCheck(sym)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
                        isSelected
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-purple-200'
                      }`}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">{t('tracker.notes')}</label>
              <textarea
                rows="2"
                value={form.notes}
                onChange={(e) => update('notes', e.target.value)}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 p-2.5 text-xs"
                placeholder="Observations..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-xs font-bold text-white shadow-md transition-all disabled:opacity-60"
            >
              {submitting ? 'Saving...' : t('tracker.saveEntry')}
            </button>
          </form>
        </div>
      </div>

      {/* Charts: Pain & Bleeding Duration Trends + Flow Intensity Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-4">
          <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2 border-b border-purple-50 pb-3">
            <TrendingUp className="w-4 h-4 text-purple-600" />
            <span>Bleeding Duration & Pain-Level Trends</span>
          </h3>
          {loading ? (
            <div className="h-56 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-purple-600" /></div>
          ) : chartData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="duration" name="Duration (Days)" stroke="#7E22CE" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="pain" name="Pain Level (1-10)" stroke="#EC4899" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="h-44 flex items-center justify-center text-xs text-slate-400">Log a period cycle to view duration & pain trends.</p>
          )}
        </div>

        <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-4">
          <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2 border-b border-purple-50 pb-3">
            <Activity className="w-4 h-4 text-pink-500" />
            <span>Flow Intensity Distribution</span>
          </h3>
          {metrics.periodLogs.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={flowChartData}>
                  <XAxis dataKey="intensity" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Logged Cycles" fill="#9333EA" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="h-44 flex items-center justify-center text-xs text-slate-400">Log cycles to see flow intensity trends.</p>
          )}
        </div>
      </div>

      {/* Monthly & Yearly History Filter */}
      <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-50 pb-3">
          <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider">
            Cycle History ({filteredLogs.length})
          </h3>
          <div className="inline-flex bg-purple-50 p-1 rounded-xl text-xs font-bold">
            {[
              { id: 'month', label: 'Selected Month' },
              { id: 'year', label: 'Selected Year' },
              { id: 'all', label: 'All History' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setHistoryFilter(f.id)}
                className={`px-3 py-1 rounded-lg ${
                  historyFilter === f.id ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-purple-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">{t('tracker.emptyLogs')}</p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-2xl border border-purple-100 bg-purple-50/30 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-900">
                    <span>
                      {log.flow_intensity === 'None'
                        ? `${log.start_date} (Daily Check-in)`
                        : `${log.start_date} → ${log.end_date}`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px]">
                      {log.flow_intensity === 'None' ? 'Check-in' : `${log.flow_intensity} Flow`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-purple-100 text-slate-600 text-[10px] inline-flex items-center space-x-1">
                      <Smile className="w-3 h-3 text-pink-500" />
                      <span>{log.mood}</span>
                    </span>
                  </div>
                  {log.symptoms?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {log.symptoms.map((sym) => (
                        <span key={sym} className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-purple-100 text-slate-600">
                          {sym}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.notes && <p className="text-[11px] text-slate-500 italic">"{log.notes}"</p>}
                </div>
                <button
                  type="button"
                  onClick={() => remove(log.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
