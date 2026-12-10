import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Activity,
  BarChart3,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Download,
  CheckCircle2,
  AlertTriangle,
  Lock,
  TrendingUp,
  Brain,
  FileText,
  Clock,
  Sparkles,
  Server,
  BookOpen,
  Plus,
  RefreshCw,
  Eye,
  LogOut
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import api, {
  adminLogin,
  getAdminMetrics,
  getAdminUsers,
  toggleUserStatus,
  getAdminAuditLogs,
  getAdminFeedback,
  getMlInfo,
  createEducationArticle,
  extractApiError
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { useLanguage } from '../i18n/LanguageContext';

export default function AdminPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const { user: authUser, isAuthenticated, login, logout } = useAuth();

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'users', 'models', 'feedback', 'education', 'audit'

  // Admin Login credentials
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard Data
  const [metrics, setMetrics] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [mlData, setMlData] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  // New Educational Article modal
  const [showAddArticle, setShowAddArticle] = useState(false);
  const [newArticle, setNewArticle] = useState({
    title: '',
    category: 'Clinical Fundamentals',
    summary: '',
    content: '',
    language: 'en'
  });

  // Verify Admin Session on Mount / AuthContext changes
  useEffect(() => {
    if (isAuthenticated && authUser?.role === 'admin') {
      setIsAdminLoggedIn(true);
      loadAdminData();
    } else {
      setIsAdminLoggedIn(false);
    }
  }, [isAuthenticated, authUser]);

  const loadAdminData = async () => {
    setLoadingData(true);
    try {
      const [metricsRes, usersRes, auditRes, fbRes, mlRes] = await Promise.all([
        getAdminMetrics().catch(() => ({ metrics: null })),
        getAdminUsers().catch(() => ({ users: [] })),
        getAdminAuditLogs().catch(() => ({ logs: [] })),
        getAdminFeedback().catch(() => ({ feedback: [] })),
        getMlInfo().catch(() => ({ metadata: null })),
      ]);

      if (metricsRes?.metrics) setMetrics(metricsRes.metrics);
      if (usersRes?.users) setUsersList(usersRes.users);
      if (auditRes?.logs) setAuditLogs(auditRes.logs);
      if (fbRes?.feedback) setFeedbackList(fbRes.feedback);
      if (mlRes?.metadata) setMlData(mlRes.metadata);
    } catch (err) {
      console.error('Error loading admin data:', err);
      addToast('Some admin modules could not load.', 'error');
    } finally {
      setLoadingData(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const data = await adminLogin(credentials);
      login(data.token, data.user);
      setIsAdminLoggedIn(true);
      addToast('Administrator authenticated successfully.', 'success');
      loadAdminData();
    } catch (err) {
      setLoginError(extractApiError(err, 'Invalid administrator credentials.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    setIsAdminLoggedIn(false);
    addToast('Logged out of administrator portal.', 'info');
  };

  const handleToggleUser = async (userId, currentActive) => {
    try {
      await toggleUserStatus(userId, !currentActive);
      addToast(`User ${!currentActive ? 'activated' : 'deactivated'} successfully.`, 'success');
      // Refresh users list and audit logs
      const usersRes = await getAdminUsers();
      setUsersList(usersRes.users || []);
      const auditRes = await getAdminAuditLogs();
      setAuditLogs(auditRes.logs || []);
    } catch (err) {
      addToast('Failed to update user account status.', 'error');
    }
  };

  const handlePublishArticle = async (e) => {
    e.preventDefault();
    try {
      await createEducationArticle(newArticle);
      addToast('Article published successfully!', 'success');
      setShowAddArticle(false);
      setNewArticle({ title: '', category: 'Clinical Fundamentals', summary: '', content: '', language: 'en' });
      const auditRes = await getAdminAuditLogs();
      setAuditLogs(auditRes.logs || []);
    } catch (err) {
      addToast('Failed to publish article.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/admin/export-analytics', { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', 'sakhi_analytics_aggregate.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      addToast('Anonymized aggregate analytics CSV downloaded.', 'success');
    } catch (err) {
      addToast(extractApiError(err, 'Failed to export CSV analytics.'), 'error');
    }
  };

  // 1. Separate Admin Login Screen
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFFDFB] via-[#FDF6F2] to-[#FAF0EE] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#F2E2E5] bg-white p-8 shadow-soft-lg space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#3A2229] text-white flex items-center justify-center mx-auto shadow-md">
            <Lock className="w-7 h-7 text-[#F3C3CD]" />
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-2xl font-serif font-bold text-[#2F1F24]">
              SAKHI Administrator Portal
            </h1>
            <p className="text-xs text-[#7E646C] font-medium">
              Role-restricted system control and privacy-preserving analytics
            </p>
          </div>

          {loginError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-[#FDF2F4] border border-[#F0BCC6] text-xs font-semibold text-[#8E2A3F] flex items-start space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#B55469]" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#5F4850] uppercase tracking-wider mb-1.5">
                Admin Email
              </label>
              <input
                required
                type="email"
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                className="w-full rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 px-4 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A2229]"
                placeholder="admin@pcosense.ai"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5F4850] uppercase tracking-wider mb-1.5">
                Admin Password
              </label>
              <input
                required
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                className="w-full rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 px-4 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A2229]"
                placeholder="••••••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3.5 rounded-2xl bg-[#3A2229] hover:bg-[#26151A] text-sm font-bold text-white shadow-soft transition-all active:scale-95 disabled:opacity-60"
            >
              {loginLoading ? 'Authenticating...' : 'Secure Admin Login'}
            </button>
          </form>

          <div className="pt-3 text-center text-xs text-[#7E646C] border-t border-[#F7EAED] space-y-2">
            <p>Protected by cryptographic password hashing and role verification.</p>
            <Link
              to="/"
              className="inline-block text-[#9E4257] font-semibold hover:underline"
            >
              ← Back to SAKHI Authentication Page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Charts Data
  const riskPieColors = {
    'Low Risk': '#10B981',
    'Moderate Risk': '#F59E0B',
    'Higher Risk': '#A855F7',
  };

  const riskPieData = Object.entries(metrics?.risk_distribution || {}).map(([key, val]) => ({
    name: key,
    value: val,
    color: riskPieColors[key] || '#8B5CF6',
  }));

  const symptomBarData = Object.entries(metrics?.symptom_counts || {})
    .map(([symptom, count]) => ({
      symptom: symptom.length > 18 ? symptom.substring(0, 16) + '...' : symptom,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Admin Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-purple-100 pb-5">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-900 text-purple-300 text-xs font-semibold mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Administrator Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            System Operations & Anonymized Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Privacy-preserving aggregate metrics. No individual health responses are exposed.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl border border-purple-200 bg-white text-xs font-bold text-purple-900 hover:bg-purple-50 transition-all shadow-2xs"
          >
            <Download className="w-4 h-4 text-purple-600" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-bold">
        {[
          { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
          { id: 'users', label: `Users (${usersList.length})`, icon: Users },
          { id: 'models', label: 'ML Model Health', icon: Brain },
          { id: 'feedback', label: `Feedback (${feedbackList.length})`, icon: MessageSquare },
          { id: 'education', label: 'Education Manager', icon: BookOpen },
          { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-purple-700 hover:bg-purple-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & ANONYMIZED ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Active / Total Users',
                value: `${metrics?.active_users ?? metrics?.total_users ?? usersList.length} / ${metrics?.total_users ?? usersList.length}`,
                icon: Users,
                color: 'text-purple-700 bg-purple-50 border-purple-100',
              },
              {
                label: 'Screenings & Lab Reports',
                value: `${metrics?.total_screenings ?? 0} · ${metrics?.total_reports_analyzed ?? 0}`,
                icon: Activity,
                color: 'text-rose-700 bg-rose-50 border-rose-100',
              },
              {
                label: 'Cycle, Yoga & Mood Logs',
                value: `${(metrics?.total_cycles_logged ?? 0) + (metrics?.total_yoga_sessions ?? 0) + (metrics?.total_mood_entries ?? 0)}`,
                icon: TrendingUp,
                color: 'text-emerald-700 bg-emerald-50 border-emerald-100',
              },
              {
                label: 'Average Feedback Rating',
                value: `${metrics?.avg_feedback_rating ?? 5.0} / 5.0`,
                icon: MessageSquare,
                color: 'text-amber-700 bg-amber-50 border-amber-100',
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-3xl border bg-white p-5 shadow-soft space-y-3"
                >
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${kpi.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-900">{kpi.value}</h3>
                    <p className="text-xs text-slate-500 font-semibold">{kpi.label}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Risk Distribution Chart */}
            <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-4">
              <div className="border-b border-purple-50 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Risk Category Distribution (Anonymized)
                </h3>
                <p className="text-xs text-slate-500">Aggregate screening classification results</p>
              </div>

              {riskPieData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        {riskPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No screening data recorded yet.
                </div>
              )}
            </div>

            {/* Common Symptoms Bar Chart */}
            <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-soft space-y-4">
              <div className="border-b border-purple-50 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Commonly Reported Symptoms (Frequency)
                </h3>
                <p className="text-xs text-slate-500">Aggregated symptom frequencies across all sessions</p>
              </div>

              {symptomBarData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={symptomBarData} layout="vertical" margin={{ left: 20 }}>
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="symptom" width={110} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#7E22CE" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  No symptoms logged yet.
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: USER ACCOUNT MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft space-y-4">
          <div className="border-b border-purple-50 pb-3">
            <h3 className="text-base font-extrabold text-slate-900">
              Registered User Accounts
            </h3>
            <p className="text-xs text-slate-500">
              Manage accounts, view registration date, and toggle activation status. Sensitive health answers are private.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-3">Name</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Lang</th>
                  <th className="py-3 px-3">Registered On</th>
                  <th className="py-3 px-3">Screenings</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-900">{u.display_name}</td>
                    <td className="py-3 px-3 text-slate-600">{u.email}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.role === 'admin' ? 'bg-slate-900 text-purple-300' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 uppercase text-slate-500">{u.preferred_language || 'en'}</td>
                    <td className="py-3 px-3 text-slate-500">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{u.screening_count || 0}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u.id, u.is_active)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            u.is_active
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ML MODEL HEALTH & EVALUATION */}
      {activeTab === 'models' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-purple-50 pb-4">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Champion Model: {mlData?.selected_model || 'Logistic Regression'}</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Machine Learning Model Performance & Evaluation
                </h3>
                <p className="text-xs text-slate-500">
                  Rigorous holdout test set evaluation across multiple candidate algorithms.
                </p>
              </div>

              <div className="text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span>Demonstration Mode: <strong>Active (Rotterdam Benchmarked)</strong></span>
              </div>
            </div>

            {/* Model Comparison Table */}
            {mlData?.comparison && (
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Comparative Algorithm Performance (Holdout Test Set)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border border-slate-100 rounded-2xl overflow-hidden">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-3 px-3">Model Candidate</th>
                        <th className="py-3 px-3">Accuracy</th>
                        <th className="py-3 px-3">Precision</th>
                        <th className="py-3 px-3">Recall (Sensitivity)</th>
                        <th className="py-3 px-3">Specificity</th>
                        <th className="py-3 px-3">F1-Score</th>
                        <th className="py-3 px-3">ROC-AUC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {Object.entries(mlData.comparison).map(([name, m]) => {
                        const isChamp = name === mlData.selected_model;
                        return (
                          <tr key={name} className={isChamp ? 'bg-purple-50/70 font-bold' : ''}>
                            <td className="py-3 px-3 flex items-center space-x-1.5">
                              {isChamp && <Sparkles className="w-3.5 h-3.5 text-purple-600" />}
                              <span>{name}</span>
                            </td>
                            <td className="py-3 px-3">{(m.accuracy * 100).toFixed(2)}%</td>
                            <td className="py-3 px-3">{(m.precision * 100).toFixed(2)}%</td>
                            <td className="py-3 px-3">{(m.recall * 100).toFixed(2)}%</td>
                            <td className="py-3 px-3">{(m.specificity * 100).toFixed(2)}%</td>
                            <td className="py-3 px-3 text-purple-700">{(m.f1_score * 100).toFixed(2)}%</td>
                            <td className="py-3 px-3 text-emerald-700">{m.roc_auc || '0.98'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Top Predictive Clinical Features */}
            {mlData?.feature_importances && mlData.feature_importances.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Top Influential Predictive Features
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {mlData.feature_importances.slice(0, 8).map((f) => (
                    <div key={f.feature} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                      <span className="font-mono text-purple-900 block truncate font-bold">{f.feature}</span>
                      <span className="text-[10px] text-slate-500 font-semibold">Weight: {f.importance}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Limitations Notice */}
            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 text-xs text-purple-900 space-y-1">
              <span className="font-bold block">Model Validation & Limitations Statement:</span>
              <p className="leading-relaxed">
                {mlData?.limitations_statement ||
                  'This screening model was benchmarked on synthetic Rotterdam criteria aligned distributions for academic demonstration. Clinical deployment requires IRB-approved hospital datasets.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: USER FEEDBACK REVIEW */}
      {activeTab === 'feedback' && (
        <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft space-y-4">
          <div className="border-b border-purple-50 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                User Satisfaction, Technical Issues & Recommendation Reviews
              </h3>
              <p className="text-xs text-slate-500">
                Breakdown across general feedback, food/yoga helpfulness, suggestions, and technical problem reports.
              </p>
            </div>
            <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full">
              {feedbackList.length} total submissions
            </span>
          </div>

          {metrics?.feedback_by_category?.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {metrics.feedback_by_category.map((cat) => (
                <div key={cat.category} className="p-3 rounded-2xl bg-purple-50/50 border border-purple-100 text-xs">
                  <span className="font-bold text-purple-900 block truncate">{cat.category}</span>
                  <span className="text-[11px] text-slate-600">{cat.count} item(s) · ★ {cat.avg_rating}</span>
                </div>
              ))}
            </div>
          )}

          {feedbackList.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No user feedback recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackList.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900">{item.category}</span>
                    <span className="text-amber-600 font-bold">
                      {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                    </span>
                  </div>
                  <p className="text-slate-700 italic">"{item.message}"</p>
                  <div className="flex justify-between text-[10px] text-slate-400 pt-1">
                    <span>{item.user_email || 'Anonymous Guest'}</span>
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: EDUCATIONAL CONTENT MANAGER */}
      {activeTab === 'education' && (
        <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft space-y-6">
          <div className="flex items-center justify-between border-b border-purple-50 pb-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Educational Resources & Guidance
              </h3>
              <p className="text-xs text-slate-500">
                Publish Rotterdam clinical guides and awareness articles in English and regional languages.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddArticle(true)}
              className="inline-flex items-center space-x-1 px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold shadow-xs hover:bg-purple-700"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Article</span>
            </button>
          </div>

          {/* Modal / Form for publishing */}
          {showAddArticle && (
            <form onSubmit={handlePublishArticle} className="p-5 rounded-2xl bg-purple-50 border border-purple-200 space-y-3">
              <h4 className="text-xs font-bold text-purple-900 uppercase">Publish New Health Resource</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Article Title"
                  value={newArticle.title}
                  onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
                  className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={newArticle.language}
                  onChange={(e) => setNewArticle({ ...newArticle, language: e.target.value })}
                  className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="en">English (en)</option>
                  <option value="kn">Kannada (kn)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="ta">Tamil (ta)</option>
                  <option value="te">Telugu (te)</option>
                  <option value="ml">Malayalam (ml)</option>
                </select>
              </div>
              <textarea
                required
                rows="4"
                placeholder="Full Article Content..."
                value={newArticle.content}
                onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
                className="w-full rounded-xl border border-purple-200 bg-white p-3 text-xs"
              />
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddArticle(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-bold"
                >
                  Publish
                </button>
              </div>
            </form>
          )}

          <p className="text-xs text-slate-500">
            Articles published here are served via the public <code>/api/education</code> endpoint in their respective languages.
          </p>
        </div>
      )}

      {/* TAB 6: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft space-y-4">
          <div className="border-b border-purple-50 pb-3">
            <h3 className="text-base font-extrabold text-slate-900">
              Administrative Audit Trail
            </h3>
            <p className="text-xs text-slate-500">
              Immutable log of high-privilege operations, logins, status toggles, and data exports.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3">Admin</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Target</th>
                  <th className="py-3 px-3">Details</th>
                  <th className="py-3 px-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-purple-50/20 transition-colors">
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{log.admin_email || 'System'}</td>
                    <td className="py-3 px-3 font-mono text-[11px] font-bold text-purple-700">
                      {log.action}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{log.target_resource || '--'}</td>
                    <td className="py-3 px-3 text-slate-700">{log.details || '--'}</td>
                    <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">{log.ip_address || '127.0.0.1'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
