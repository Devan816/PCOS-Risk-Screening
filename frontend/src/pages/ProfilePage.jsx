import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Globe,
  Lock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  LogOut,
  Loader2,
  Save
} from 'lucide-react';
import {
  getCurrentUser,
  updateUserProfile,
  changePassword,
  extractApiError
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { languages, useLanguage } from '../i18n/LanguageContext';
import { useToast } from '../components/Toast';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();
  const { setLanguage } = useLanguage();
  const { addToast } = useToast();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileForm, setProfileForm] = useState({
    display_name: user?.display_name || '',
    preferred_language: user?.preferred_language || 'en',
    mobile_number: '',
    age: '',
    dietary_preference: 'Vegetarian',
    allergies: '',
    health_notes: '',
  });

  const [pwdForm, setPwdForm] = useState({
    current_password: '',
    new_password: '',
    confirm_new_password: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    const loadMe = async () => {
      try {
        const res = await getCurrentUser();
        if (res?.user) {
          updateUser(res.user);
          const p = res.user.profile || {};
          setProfileForm({
            display_name: res.user.display_name || '',
            preferred_language: res.user.preferred_language || 'en',
            mobile_number: p.mobile_number || '',
            age: p.age || '',
            dietary_preference: p.dietary_preference || 'Vegetarian',
            allergies: p.allergies || '',
            health_notes: p.health_notes || '',
          });
        }
      } catch (err) {
        console.warn('Could not refresh profile:', err);
      } finally {
        setLoadingProfile(false);
      }
    };
    loadMe();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileMsg('');

    if (!profileForm.display_name.trim() || profileForm.display_name.trim().length < 2) {
      setProfileError('Display name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateUserProfile({
        ...profileForm,
        display_name: profileForm.display_name.trim(),
        age: profileForm.age ? Number(profileForm.age) : null,
      });
      if (res?.user) {
        updateUser(res.user);
        setLanguage(res.user.preferred_language);
      }
      setProfileMsg('Profile and health preferences updated.');
      addToast('Profile saved successfully!', 'success');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update profile.');
      setProfileError(msg);
      addToast(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');

    if (!pwdForm.current_password) {
      setPwdError('Please enter your current password.');
      return;
    }
    if (pwdForm.new_password.length < 8) {
      setPwdError('New password must be at least 8 characters long.');
      return;
    }
    if (pwdForm.new_password !== pwdForm.confirm_new_password) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword(pwdForm);
      addToast('Password changed successfully!', 'success');
      setPwdForm({ current_password: '', new_password: '', confirm_new_password: '' });
    } catch (err) {
      const msg = extractApiError(err, 'Unable to change password.');
      setPwdError(msg);
      addToast(msg, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    addToast('Logged out successfully.', 'info');
    navigate('/');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-purple-100 pb-5">
        <div>
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold mb-1.5">
            <User className="w-3.5 h-3.5" />
            <span>Sakhi Account</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">Profile & Settings</h1>
          <p className="text-xs text-slate-500">
            Update your contact info, age, dietary notes, language, or password.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl border border-rose-200 bg-white hover:bg-rose-50 text-xs font-bold text-rose-700 transition-all self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      {/* Account Overview Card */}
      <div className="rounded-3xl bg-purple-50/70 border border-purple-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-500 text-white flex items-center justify-center text-xl font-extrabold shadow-sm">
            {(user?.display_name || 'S')[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user?.display_name}</h2>
            <p className="text-xs text-slate-600">{user?.email}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Role: <strong className="uppercase">{user?.role || 'user'}</strong>
              {user?.created_at && ` · Joined ${new Date(user.created_at).toLocaleDateString()}`}
            </p>
          </div>
        </div>
        <Link
          to="/privacy"
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-800 hover:bg-purple-50"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Privacy & Data Erasure</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
            <Globe className="w-4 h-4 text-purple-600" />
            <span>Personal & Health Profile</span>
          </h3>

          {loadingProfile && (
            <div className="flex items-center space-x-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
              <span>Refreshing profile...</span>
            </div>
          )}

          {profileError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>{profileError}</span>
            </div>
          )}

          {profileMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.display_name}
              onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })}
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3.5 py-2.5 text-xs font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={profileForm.mobile_number}
                onChange={(e) => setProfileForm({ ...profileForm, mobile_number: e.target.value })}
                placeholder="10-digit mobile"
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3.5 py-2.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Age</label>
              <input
                type="number"
                min="12"
                max="100"
                value={profileForm.age}
                onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3.5 py-2.5 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Language</label>
              <select
                value={profileForm.preferred_language}
                onChange={(e) => setProfileForm({ ...profileForm, preferred_language: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2.5 text-xs font-semibold"
              >
                {languages.map((l) => (
                  <option key={l.short} value={l.short}>
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Dietary Preference</label>
              <select
                value={profileForm.dietary_preference}
                onChange={(e) => setProfileForm({ ...profileForm, dietary_preference: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2.5 text-xs font-semibold"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Eggetarian">Eggetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Health Notes</label>
            <textarea
              rows="2"
              value={profileForm.health_notes}
              onChange={(e) => setProfileForm({ ...profileForm, health_notes: e.target.value })}
              placeholder="Optional personal health notes..."
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 p-3 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold shadow-md inline-flex items-center justify-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handleChangePassword} className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between border-b border-purple-50 pb-3">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <Lock className="w-4 h-4 text-purple-600" />
              <span>Security & Password</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              className="text-xs font-semibold text-purple-700 inline-flex items-center space-x-1"
            >
              {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPwd ? 'Hide' : 'Show'}</span>
            </button>
          </div>

          {pwdError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>{pwdError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Current Password</label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={pwdForm.current_password}
              onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3.5 py-2.5 text-xs"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">New Password (Min 8 chars)</label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={8}
              value={pwdForm.new_password}
              onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3.5 py-2.5 text-xs"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Confirm New Password</label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={8}
              value={pwdForm.confirm_new_password}
              onChange={(e) => setPwdForm({ ...pwdForm, confirm_new_password: e.target.value })}
              className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3.5 py-2.5 text-xs"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
