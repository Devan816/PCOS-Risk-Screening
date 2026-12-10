import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  UserPlus,
  LogIn,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Globe,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  CalendarHeart
} from 'lucide-react';
import { languages, useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser, extractApiError } from '../services/api';
import { useToast } from '../components/Toast';
import SakhiLogo from '../components/SakhiLogo';

export default function WelcomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage } = useLanguage();
  const { isAuthenticated, user, login } = useAuth();
  const { addToast } = useToast();

  // If already authenticated, redirect immediately to dashboard / admin portal
  useEffect(() => {
    if (isAuthenticated) {
      navigate(user?.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // Form tab: 'overview' | 'register' | 'login'
  const [activeTab, setActiveTab] = useState('overview');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    display_name: '',
    email: '',
    password: '',
    confirm_password: '',
    preferred_language: language || 'en',
  });

  const update = (key, value) => {
    setForm((curr) => ({ ...curr, [key]: value }));
    setError('');
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.display_name.trim() || form.display_name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    setLoading(true);
    try {
      const data = await registerUser({
        display_name: form.display_name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirm_password: form.confirm_password,
        preferred_language: language || 'en',
      });

      if (!data?.token || !data?.user) {
        throw new Error('Unexpected response from server during registration.');
      }

      login(data.token, data.user);
      addToast(`Welcome to SAKHI, ${data.user.display_name}!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = extractApiError(err, err.message || 'Registration failed. Please check your details.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (!data?.token || !data?.user) {
        throw new Error('Unexpected response from server during login.');
      }

      login(data.token, data.user);
      if (data.user.preferred_language) {
        setLanguage(data.user.preferred_language);
      }
      addToast(`Welcome back, ${data.user.display_name}!`, 'success');

      const destination =
        location.state?.from?.pathname ||
        (data.user.role === 'admin' ? '/admin' : '/dashboard');
      navigate(destination, { replace: true });
    } catch (err) {
      const msg = extractApiError(err, err.message || 'Invalid email or password.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFDFB] via-[#FDF6F2] to-[#FAF0EE] flex flex-col justify-between">
      {/* Top Header Bar */}
      <header className="border-b border-[#F2E2E5] bg-[#FFFDFB]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <SakhiLogo showSubtitle />

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 bg-white border border-[#EEDFE2] rounded-xl px-2.5 py-1.5 shadow-2xs">
              <Globe className="w-3.5 h-3.5 text-[#B55469]" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Select language"
                className="bg-transparent text-xs font-semibold text-[#4A343B] focus:outline-none cursor-pointer pr-1"
              >
                {languages.map((item) => (
                  <option key={item.short} value={item.short}>
                    {item.native} ({item.label})
                  </option>
                ))}
              </select>
            </div>

            <Link
              to="/admin"
              className="text-xs font-semibold text-[#6A5058] hover:text-[#9E4257] px-3 py-1.5 rounded-xl border border-[#EEDFE2] hover:border-[#DDA9B5] bg-white transition-all hidden md:inline-flex items-center space-x-1.5"
            >
              <Lock className="w-3 h-3 text-[#B55469]" />
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16 flex flex-col justify-center">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-10">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#FDECEF] border border-[#F3CCD4] text-[#9E4257] text-xs font-semibold shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-[#B55469]" />
            <span>Women’s Health & Menstrual Wellness Sanctuary</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#2F1F24] tracking-tight leading-tight">
            Welcome to{' '}
            <span className="text-[#B55469] italic">Sakhi</span>
          </h1>

          <p className="text-base sm:text-lg font-medium text-[#7D3244]">
            Your cycle, your wellbeing, your way.
          </p>

          <p className="text-[#6A5058] text-sm leading-relaxed max-w-2xl mx-auto">
            Track your menstrual cycles, log daily symptoms and moods, explore gentle cycle education, and run confidential AI-assisted PCOS risk screening in 6 Indian languages.
          </p>

          <div className="p-3.5 rounded-2xl bg-[#FFFDFB] border border-[#F1D5DC] text-[#5F4850] text-xs font-medium max-w-xl mx-auto flex items-center space-x-2.5 shadow-2xs">
            <ShieldCheck className="w-4 h-4 text-[#B55469] shrink-0" />
            <span>
              <strong>Private Access Only:</strong> Sign in or create a private SAKHI account so your cycle logs and screening history stay strictly yours.
            </span>
          </div>
        </div>

        {/* 2 Main Action Cards */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto w-full">
            {/* Card 1: Create New Account */}
            <div className="bg-white rounded-3xl p-8 border border-[#F2E2E5] shadow-soft hover:shadow-soft-lg transition-all duration-300 flex flex-col justify-between space-y-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-36 h-36 bg-[#FDECEF]/70 rounded-bl-full pointer-events-none -mr-8 -mt-8 group-hover:scale-110 transition-transform"></div>

              <div className="space-y-4 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#D98899] to-[#B55469] text-white flex items-center justify-center shadow-md shadow-[#F3CCD4]">
                  <UserPlus className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#B55469]">New to SAKHI</span>
                  <h2 className="text-2xl font-serif font-bold text-[#2F1F24] mt-0.5">Create New Account</h2>
                  <p className="text-xs text-[#6A5058] mt-1.5 leading-relaxed">
                    Start your private wellness journal with period calendar predictions, daily mood check-ins, and AI PCOS screening.
                  </p>
                </div>

                <div className="space-y-2 pt-2 text-xs text-[#5F4850]">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B55469] shrink-0" />
                    <span>Interactive period calendar & phase insights</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B55469] shrink-0" />
                    <span>Daily symptom & mood check-ins</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B55469] shrink-0" />
                    <span>AI PCOS symptom risk screening & PDF reports</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#F7EAED] relative z-10">
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="w-full inline-flex items-center justify-center space-x-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] text-white font-bold text-sm shadow-md shadow-[#F3CCD4] hover:shadow-lg transition-all active:scale-95 cursor-pointer"
                >
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-center text-[11px] text-[#8E737B]">
                  Quick setup with only name, email, and password.
                </p>
              </div>
            </div>

            {/* Card 2: Existing User Login */}
            <div className="bg-white rounded-3xl p-8 border border-[#F2E2E5] shadow-soft hover:shadow-soft-lg transition-all duration-300 flex flex-col justify-between space-y-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-36 h-36 bg-[#FAF2EC] rounded-bl-full pointer-events-none -mr-8 -mt-8 group-hover:scale-110 transition-transform"></div>

              <div className="space-y-4 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-[#FDECEF] text-[#9E4257] border border-[#F3CCD4] flex items-center justify-center shadow-xs">
                  <LogIn className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#9E4257]">Returning Member</span>
                  <h2 className="text-2xl font-serif font-bold text-[#2F1F24] mt-0.5">Existing User Login</h2>
                  <p className="text-xs text-[#6A5058] mt-1.5 leading-relaxed">
                    Sign in to view your current cycle day, next period prediction, daily logs, and past PCOS screening reports.
                  </p>
                </div>

                <div className="space-y-2 pt-2 text-xs text-[#5F4850]">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B55469] shrink-0" />
                    <span>Resume cycle tracking & phase dashboard</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B55469] shrink-0" />
                    <span>Review personalized symptom & mood charts</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B55469] shrink-0" />
                    <span>Prepare gynecologist consultation notes</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#F7EAED] relative z-10">
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="w-full inline-flex items-center justify-center space-x-2 py-3.5 px-6 rounded-2xl bg-[#FFFDFB] hover:bg-[#FDECEF] text-[#8E394E] border-2 border-[#E7B6C1] font-bold text-sm shadow-xs hover:border-[#C96B7E] transition-all active:scale-95 cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-[#B55469]" />
                  <span>Existing User Login</span>
                </button>
                <p className="text-center text-[11px] text-[#8E737B]">
                  Protected by cryptographic hashing & JWT session security.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Inline Register Form */}
        {activeTab === 'register' && (
          <div className="max-w-xl mx-auto w-full bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-soft-lg space-y-6">
            <div className="flex items-center justify-between border-b border-[#F7EAED] pb-4">
              <div>
                <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">Create Your SAKHI Account</h2>
                <p className="text-xs text-[#7E646C] mt-1">Register to unlock your cycle calendar, daily logs, and screening.</p>
              </div>
              <button
                type="button"
                onClick={() => { setActiveTab('overview'); setError(''); }}
                className="text-xs font-semibold text-[#9E4257] hover:text-[#7D3244] bg-[#FDECEF] hover:bg-[#F9DCE2] px-3 py-1.5 rounded-xl transition-colors"
              >
                ← Back
              </button>
            </div>

            {error && (
              <div role="alert" className="p-3.5 rounded-2xl bg-[#FDF2F4] border border-[#F0BCC6] text-[#8E2A3F] text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#B55469]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                  Full Name <span className="text-[#C96B7E]">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#A68E95] absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={form.display_name}
                    onChange={(e) => update('display_name', e.target.value)}
                    placeholder="e.g. Aishwarya"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 text-[#2F1F24] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                  Email Address <span className="text-[#C96B7E]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A68E95] absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 text-[#2F1F24] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E] font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                    Password (Min 8 chars) <span className="text-[#C96B7E]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#A68E95] absolute left-3.5 top-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={form.password}
                      onChange={(e) => update('password', e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-3 rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 text-[#2F1F24] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E] font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-[#A68E95] hover:text-[#5F4850]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                    Confirm Password <span className="text-[#C96B7E]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#A68E95] absolute left-3.5 top-3.5" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={form.confirm_password}
                      onChange={(e) => update('confirm_password', e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-3 rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 text-[#2F1F24] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E] font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-3.5 text-[#A68E95] hover:text-[#5F4850]"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] text-white font-bold text-xs shadow-md shadow-[#F3CCD4] transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Creating Account...' : 'Complete Registration & Open Dashboard'}
              </button>

              <div className="text-center pt-2">
                <span className="text-xs text-[#7E646C]">Already registered? </span>
                <button
                  type="button"
                  onClick={() => { setActiveTab('login'); setError(''); }}
                  className="text-xs font-bold text-[#9E4257] hover:underline"
                >
                  Sign in here
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Inline Login Form */}
        {activeTab === 'login' && (
          <div className="max-w-md mx-auto w-full bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-soft-lg space-y-6">
            <div className="flex items-center justify-between border-b border-[#F7EAED] pb-4">
              <div>
                <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">Existing User Login</h2>
                <p className="text-xs text-[#7E646C] mt-1">Sign in to open your SAKHI wellness space.</p>
              </div>
              <button
                type="button"
                onClick={() => { setActiveTab('overview'); setError(''); }}
                className="text-xs font-semibold text-[#9E4257] hover:text-[#7D3244] bg-[#FDECEF] hover:bg-[#F9DCE2] px-3 py-1.5 rounded-xl transition-colors"
              >
                ← Back
              </button>
            </div>

            {error && (
              <div role="alert" className="p-3.5 rounded-2xl bg-[#FDF2F4] border border-[#F0BCC6] text-[#8E2A3F] text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#B55469]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                  Email Address <span className="text-[#C96B7E]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A68E95] absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 text-[#2F1F24] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#5F4850] mb-1.5">
                  Password <span className="text-[#C96B7E]">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A68E95] absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-3 rounded-2xl border border-[#EEDFE2] bg-[#FAF5F1]/60 text-[#2F1F24] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B7E] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-[#A68E95] hover:text-[#5F4850]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  to="/login?forgot=1"
                  className="text-xs text-[#9E4257] hover:underline font-semibold"
                >
                  Forgot your password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] text-white font-bold text-xs shadow-md shadow-[#F3CCD4] transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign In to Dashboard'}
              </button>

              <div className="text-center pt-2">
                <span className="text-xs text-[#7E646C]">Need an account? </span>
                <button
                  type="button"
                  onClick={() => { setActiveTab('register'); setError(''); }}
                  className="text-xs font-bold text-[#9E4257] hover:underline"
                >
                  Create new account
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
          <div className="p-4 rounded-2xl bg-white/80 border border-[#F2E2E5] space-y-1.5 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-[#FDECEF] text-[#B55469] flex items-center justify-center">
              <CalendarHeart className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-[#2F1F24]">Cycle & Phase Clarity</h4>
            <p className="text-[11px] text-[#7E646C] leading-relaxed">
              Track periods, estimate next cycle dates, and understand each hormonal phase at a glance.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-[#F2E2E5] space-y-1.5 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-[#FAF2EC] text-[#9A5B25] flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-[#2F1F24]">Rotterdam AI Screening</h4>
            <p className="text-[11px] text-[#7E646C] leading-relaxed">
              Evidence-aligned PCOS symptom risk screening with calibrated ML insights and PDF reports.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-[#F2E2E5] space-y-1.5 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-[#F7EFF4] text-[#7D3F5A] flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-[#2F1F24]">6 Indian Languages</h4>
            <p className="text-[11px] text-[#7E646C] leading-relaxed">
              Accessible in English, Kannada, Hindi, Tamil, Telugu, and Malayalam with spoken Voice Guide.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 border border-[#F2E2E5] space-y-1.5 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-[#EEF6F0] text-[#2E6B4E] flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-[#2F1F24]">Academic Demo</h4>
            <p className="text-[11px] text-[#7E646C] leading-relaxed">
              Government Engineering College, Hassan — Dept. of CSE (2026–27).
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#F2E2E5] bg-[#FFFDFB]/80 py-6 text-center text-xs text-[#7E646C] space-y-1">
        <p>© 2026–27 SAKHI · PCOSense AI — Department of Computer Science and Engineering, GEC Hassan</p>
        <p className="text-[11px] text-[#9E848B]">
          Developed for academic demonstration and women’s wellness education. Not a substitute for medical diagnosis.
        </p>
      </footer>
    </div>
  );
}
