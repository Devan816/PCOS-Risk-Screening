import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  UserPlus,
  LogIn,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Globe,
  Loader2,
  ShieldAlert,
  ArrowLeft,
  Phone,
  Calendar
} from 'lucide-react';
import { languages, useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  loginUser,
  registerUser,
  adminLogin,
  forgotPassword,
  resetPassword,
  extractApiError
} from '../services/api';
import { useToast } from '../components/Toast';
import SakhiLogo from '../components/SakhiLogo';

export default function AuthPage({ mode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, t } = useLanguage();
  const { isAuthenticated, user, login } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState(
    mode === 'register' ? 'register' : mode === 'admin' ? 'admin' : 'login'
  );
  const [loginSubView, setLoginSubView] = useState(null);
  const [showOptionalHealth, setShowOptionalHealth] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [registerForm, setRegisterForm] = useState({
    display_name: '',
    email: '',
    mobile_number: '',
    age: '',
    password: '',
    confirm_password: '',
    dietary_preference: 'Vegetarian',
    allergies: '',
    health_notes: '',
    privacy_consent: false,
  });

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
    reset_token: '',
    new_password: '',
    confirm_new_password: '',
  });

  const [adminForm, setAdminForm] = useState({
    email: '',
    password: '',
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (mode === 'register') {
      setActiveTab('register');
      setLoginSubView(null);
    } else if (mode === 'admin') {
      setActiveTab('admin');
      setLoginSubView(null);
    } else {
      setActiveTab('login');
      setLoginSubView(params.get('forgot') === '1' ? 'forgot' : null);
    }
    setError('');
    setSuccessMsg('');
  }, [mode, location.search]);

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        const target = location.state?.from?.pathname || '/dashboard';
        navigate(target, { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, location]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setLoginSubView(null);
    setError('');
    setSuccessMsg('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const name = registerForm.display_name.trim();
    const email = registerForm.email.trim().toLowerCase();
    const mobile = registerForm.mobile_number.trim();
    const ageVal = registerForm.age;
    const pwd = registerForm.password;
    const confirmPwd = registerForm.confirm_password;

    if (!name || name.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mobile) {
      const digits = mobile.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        setError('Please enter a valid 10 to 15 digit mobile number.');
        return;
      }
    }
    if (ageVal && (Number(ageVal) < 12 || Number(ageVal) > 100)) {
      setError('Age must be between 12 and 100 years.');
      return;
    }
    if (pwd.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (pwd !== confirmPwd) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!registerForm.privacy_consent) {
      setError('Please agree to the privacy policy consent to create your account.');
      return;
    }

    setLoading(true);
    try {
      const data = await registerUser({
        display_name: name,
        email,
        mobile_number: mobile,
        age: ageVal ? Number(ageVal) : null,
        password: pwd,
        confirm_password: confirmPwd,
        preferred_language: language || 'en',
        dietary_preference: registerForm.dietary_preference,
        allergies: registerForm.allergies,
        health_notes: registerForm.health_notes,
        privacy_consent: true,
      });

      if (!data?.token || !data?.user) {
        throw new Error('Unexpected response from server during registration.');
      }

      login(data.token, data.user);
      if (data.user.preferred_language) {
        setLanguage(data.user.preferred_language);
      }
      addToast(`Account created! Welcome to Sakhi, ${data.user.display_name}.`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = extractApiError(err, err.message || 'Registration failed. Please check your details.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const email = loginForm.email.trim().toLowerCase();
    const pwd = loginForm.password;

    if (!email || !pwd) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser({ email, password: pwd });
      if (!data?.token || !data?.user) {
        throw new Error('Unexpected response from server during login.');
      }

      login(data.token, data.user);
      if (data.user.preferred_language) {
        setLanguage(data.user.preferred_language);
      }
      addToast(`Welcome back, ${data.user.display_name}!`, 'success');

      const destination =
        data.user.role === 'admin'
          ? '/admin'
          : location.state?.from?.pathname || '/dashboard';
      navigate(destination, { replace: true });
    } catch (err) {
      const msg = extractApiError(err, err.message || 'Invalid email or password.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const email = loginForm.email.trim().toLowerCase();
    if (!email) {
      setError('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(email);
      if (res?.reset_token) {
        setSuccessMsg(`Reset token generated: ${res.reset_token}`);
        setLoginForm((curr) => ({ ...curr, reset_token: res.reset_token }));
        setLoginSubView('reset');
      } else {
        setSuccessMsg(res?.message || 'If an account exists, reset instructions were generated.');
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to generate reset token.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!loginForm.reset_token.trim()) {
      setError('Please enter the reset token.');
      return;
    }
    if (loginForm.new_password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (loginForm.new_password !== loginForm.confirm_new_password) {
      setError('New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({
        reset_token: loginForm.reset_token.trim(),
        new_password: loginForm.new_password,
        confirm_password: loginForm.confirm_new_password,
      });
      addToast(res?.message || 'Password reset successfully. Please log in.', 'success');
      setSuccessMsg('Password updated! You can now sign in with your new password.');
      setLoginSubView(null);
      setLoginForm((curr) => ({
        ...curr,
        password: '',
        reset_token: '',
        new_password: '',
        confirm_new_password: '',
      }));
    } catch (err) {
      setError(extractApiError(err, 'Invalid or expired reset token.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const email = adminForm.email.trim().toLowerCase();
    const pwd = adminForm.password;

    if (!email || !pwd) {
      setError('Admin email and password are required.');
      return;
    }

    setLoading(true);
    try {
      const data = await adminLogin({ email, password: pwd });
      if (!data?.token || !data?.user || data.user.role !== 'admin') {
        throw new Error('Administrator authorization failed.');
      }

      login(data.token, data.user);
      addToast('Administrator authenticated securely.', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = extractApiError(err, err.message || 'Invalid administrator credentials.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF5FF] via-[#FDF2F8] to-white flex flex-col justify-between">
      {/* Top Bar */}
      <header className="border-b border-purple-100 bg-white/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <SakhiLogo showSubtitle />

          <div className="flex items-center space-x-1.5 bg-white border border-purple-100 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Globe className="w-3.5 h-3.5 text-purple-600" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Choose language"
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer pr-1"
            >
              {languages.map((item) => (
                <option key={item.short} value={item.short}>
                  {item.native} ({item.label})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main Centered Common Authentication Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-12">
        <div className="w-full max-w-lg space-y-5">
          <div className="text-center space-y-1.5">
            <h1 className="text-4xl sm:text-5xl font-serif font-bold bg-gradient-to-r from-purple-800 via-purple-700 to-pink-600 bg-clip-text text-transparent tracking-tight">
              Sakhi
            </h1>
            <p className="text-sm font-medium text-purple-800">
              Your Personal Women’s Health Companion
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-purple-100 shadow-soft-lg overflow-hidden">
            {/* 3 Navigation Buttons at Top of Card: REGISTER | LOGIN | ADMIN */}
            <div
              role="tablist"
              aria-label="Authentication Mode"
              className="grid grid-cols-3 bg-purple-50/70 p-2 gap-1.5 border-b border-purple-100"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => switchTab('register')}
                className={`py-2.5 px-2 rounded-2xl text-xs font-extrabold tracking-wider uppercase transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-md shadow-purple-200'
                    : 'text-slate-600 hover:bg-white hover:text-purple-700'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>REGISTER</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => switchTab('login')}
                className={`py-2.5 px-2 rounded-2xl text-xs font-extrabold tracking-wider uppercase transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-md shadow-purple-200'
                    : 'text-slate-600 hover:bg-white hover:text-purple-700'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>LOGIN</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'admin'}
                onClick={() => switchTab('admin')}
                className={`py-2.5 px-2 rounded-2xl text-xs font-extrabold tracking-wider uppercase transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>ADMIN</span>
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start space-x-2"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start space-x-2 break-all">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* ==================== 1. REGISTER TAB ==================== */}
              {activeTab === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="space-y-0.5">
                    <h2 className="text-xl font-bold text-slate-900">Create Account</h2>
                    <p className="text-xs text-slate-500">
                      One private Sakhi account for your cycle tracker, lab reports, nutrition, yoga, and PCOS care.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Full Name <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        required
                        type="text"
                        value={registerForm.display_name}
                        onChange={(e) => {
                          setRegisterForm({ ...registerForm, display_name: e.target.value });
                          setError('');
                        }}
                        placeholder="Enter your full name"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Email Address <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        required
                        type="email"
                        value={registerForm.email}
                        onChange={(e) => {
                          setRegisterForm({ ...registerForm, email: e.target.value });
                          setError('');
                        }}
                        placeholder="you@example.com"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Mobile Number
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="tel"
                          value={registerForm.mobile_number}
                          onChange={(e) => {
                            setRegisterForm({ ...registerForm, mobile_number: e.target.value });
                            setError('');
                          }}
                          placeholder="10-digit mobile"
                          className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Age (Years)
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="number"
                          min="12"
                          max="100"
                          value={registerForm.age}
                          onChange={(e) => {
                            setRegisterForm({ ...registerForm, age: e.target.value });
                            setError('');
                          }}
                          placeholder="e.g. 24"
                          className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Password (8+ chars) <span className="text-pink-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          required
                          type={showPassword ? 'text' : 'password'}
                          minLength={8}
                          value={registerForm.password}
                          onChange={(e) => {
                            setRegisterForm({ ...registerForm, password: e.target.value });
                            setError('');
                          }}
                          placeholder="••••••••"
                          className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-10 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="p-1 text-slate-400 hover:text-slate-600 absolute right-3 top-2.5"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Confirm Password <span className="text-pink-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          required
                          type={showConfirmPassword ? 'text' : 'password'}
                          minLength={8}
                          value={registerForm.confirm_password}
                          onChange={(e) => {
                            setRegisterForm({ ...registerForm, confirm_password: e.target.value });
                            setError('');
                          }}
                          placeholder="••••••••"
                          className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-10 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                          className="p-1 text-slate-400 hover:text-slate-600 absolute right-3 top-2.5"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Optional Health Profile Toggle */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-3 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowOptionalHealth(!showOptionalHealth)}
                      className="w-full flex items-center justify-between text-xs font-bold text-purple-800"
                    >
                      <span>Optional Health & Diet Profile</span>
                      <span>{showOptionalHealth ? '− Hide' : '+ Add Optional Info'}</span>
                    </button>

                    {showOptionalHealth && (
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">
                              Dietary Preference
                            </label>
                            <select
                              value={registerForm.dietary_preference}
                              onChange={(e) =>
                                setRegisterForm({ ...registerForm, dietary_preference: e.target.value })
                              }
                              className="w-full rounded-xl border border-purple-100 bg-white px-3 py-2 text-xs"
                            >
                              <option value="Vegetarian">Vegetarian</option>
                              <option value="Eggetarian">Eggetarian</option>
                              <option value="Non-Vegetarian">Non-Vegetarian</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">
                              Food Allergies
                            </label>
                            <input
                              type="text"
                              value={registerForm.allergies}
                              onChange={(e) =>
                                setRegisterForm({ ...registerForm, allergies: e.target.value })
                              }
                              placeholder="e.g. Nuts, Dairy"
                              className="w-full rounded-xl border border-purple-100 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">
                            Health Notes (Optional)
                          </label>
                          <input
                            type="text"
                            value={registerForm.health_notes}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, health_notes: e.target.value })
                            }
                            placeholder="e.g. Thyroid history, irregular periods"
                            className="w-full rounded-xl border border-purple-100 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Privacy Consent Checkbox */}
                  <label className="flex items-start space-x-2.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={registerForm.privacy_consent}
                      onChange={(e) => {
                        setRegisterForm({ ...registerForm, privacy_consent: e.target.checked });
                        setError('');
                      }}
                      className="mt-0.5 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span>
                      I consent to the private storage of my wellness records under the Sakhi{' '}
                      <span className="text-purple-700 font-semibold">Privacy Policy</span> and understand this is not a clinical diagnosis tool.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-sm font-bold text-white shadow-md shadow-purple-200 transition-all active:scale-95 disabled:opacity-60 inline-flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                  </button>
                </form>
              )}

              {/* ==================== 2. LOGIN TAB ==================== */}
              {activeTab === 'login' && !loginSubView && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-0.5">
                    <h2 className="text-xl font-bold text-slate-900">Welcome Back</h2>
                    <p className="text-xs text-slate-500">
                      Sign in with your email and password to open your Sakhi dashboard.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Address <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        required
                        type="email"
                        value={loginForm.email}
                        onChange={(e) => {
                          setLoginForm({ ...loginForm, email: e.target.value });
                          setError('');
                        }}
                        placeholder="you@example.com"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-4 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Password <span className="text-pink-600">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginSubView('forgot');
                          setError('');
                          setSuccessMsg('');
                        }}
                        className="text-xs font-semibold text-purple-700 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        required
                        type={showPassword ? 'text' : 'password'}
                        value={loginForm.password}
                        onChange={(e) => {
                          setLoginForm({ ...loginForm, password: e.target.value });
                          setError('');
                        }}
                        placeholder="••••••••"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-11 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="p-1.5 text-slate-400 hover:text-slate-600 absolute right-3 top-2.5 rounded-lg"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-sm font-bold text-white shadow-md shadow-purple-200 transition-all active:scale-95 disabled:opacity-60 inline-flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? 'Signing in...' : 'Login'}</span>
                  </button>
                </form>
              )}

              {/* ---------------- FORGOT PASSWORD ---------------- */}
              {activeTab === 'login' && loginSubView === 'forgot' && (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">{t('auth.forgotPassword')}</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginSubView(null);
                        setError('');
                      }}
                      className="text-xs font-semibold text-purple-700 hover:underline inline-flex items-center space-x-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Enter your registered email address to generate a password reset token.
                  </p>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Address <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        required
                        type="email"
                        value={loginForm.email}
                        onChange={(e) => {
                          setLoginForm({ ...loginForm, email: e.target.value });
                          setError('');
                        }}
                        placeholder="you@example.com"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-4 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-sm font-bold text-white shadow-md transition-all disabled:opacity-60"
                  >
                    {loading ? 'Generating Token...' : 'Generate Reset Token'}
                  </button>
                </form>
              )}

              {/* ---------------- RESET PASSWORD ---------------- */}
              {activeTab === 'login' && loginSubView === 'reset' && (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">Reset Password</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginSubView(null);
                        setError('');
                      }}
                      className="text-xs font-semibold text-purple-700 hover:underline inline-flex items-center space-x-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Reset Token <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        required
                        type="text"
                        value={loginForm.reset_token}
                        onChange={(e) => setLoginForm({ ...loginForm, reset_token: e.target.value })}
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Paste reset token"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      New Password (Min 8 chars) <span className="text-pink-600">*</span>
                    </label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={loginForm.new_password}
                      onChange={(e) => setLoginForm({ ...loginForm, new_password: e.target.value })}
                      className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="••••••••"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Confirm New Password <span className="text-pink-600">*</span>
                    </label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={loginForm.confirm_new_password}
                      onChange={(e) => setLoginForm({ ...loginForm, confirm_new_password: e.target.value })}
                      className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="••••••••"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-sm font-bold text-white shadow-md transition-all disabled:opacity-60"
                  >
                    {loading ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              )}

              {/* ==================== 3. ADMIN TAB ==================== */}
              {activeTab === 'admin' && (
                <form onSubmit={handleAdminSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 text-purple-300 text-[10px] font-bold uppercase tracking-wider">
                      <ShieldAlert className="w-3 h-3" />
                      <span>Restricted Access</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">Administrator Login</h2>
                    <p className="text-xs text-slate-500">
                      Only authorized administrators can access system & feedback analytics.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Admin Email <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        required
                        type="email"
                        value={adminForm.email}
                        onChange={(e) => {
                          setAdminForm({ ...adminForm, email: e.target.value });
                          setError('');
                        }}
                        placeholder="admin@pcosense.ai"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-4 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Admin Password <span className="text-pink-600">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        required
                        type={showPassword ? 'text' : 'password'}
                        value={adminForm.password}
                        onChange={(e) => {
                          setAdminForm({ ...adminForm, password: e.target.value });
                          setError('');
                        }}
                        placeholder="••••••••••••"
                        className="w-full rounded-2xl border border-purple-100 bg-purple-50/30 pl-10 pr-11 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="p-1.5 text-slate-400 hover:text-slate-600 absolute right-3 top-2.5 rounded-lg"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-sm font-bold text-white shadow-md transition-all active:scale-95 disabled:opacity-60 inline-flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4 text-purple-300" />}
                    <span>{loading ? 'Authenticating...' : 'Secure Admin Login'}</span>
                  </button>
                </form>
              )}

              <div className="pt-3 border-t border-purple-50 flex items-center space-x-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Encrypted authentication with salted password hashing & strict role isolation.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-purple-100 bg-white/80 py-5 text-center text-xs text-slate-500">
        <p>© 2026–27 Sakhi — Your Personal Women’s Health Companion · Dept. of CSE, GEC Hassan</p>
      </footer>
    </div>
  );
}
