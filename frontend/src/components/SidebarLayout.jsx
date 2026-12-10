import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarHeart,
  FileSearch,
  HeartPulse,
  Utensils,
  Flower2,
  Brain,
  BarChart3,
  MessageSquareHeart,
  Settings,
  LogOut,
  Menu,
  X,
  Globe,
  ShieldCheck,
  User
} from 'lucide-react';
import SakhiLogo from './SakhiLogo';
import { useAuth } from '../context/AuthContext';
import { languages, useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Menstrual Cycle Tracker', path: '/tracker', aliases: ['/calendar'], icon: CalendarHeart },
  { label: 'Health Report Analysis', path: '/reports', icon: FileSearch },
  {
    label: 'PCOS Support',
    path: '/pcos-support',
    aliases: ['/screening', '/result', '/analysis', '/learn', '/about', '/doctor-prep'],
    icon: HeartPulse
  },
  { label: 'Food & Nutrition', path: '/nutrition', icon: Utensils },
  { label: 'Yoga & Exercise', path: '/yoga', icon: Flower2 },
  { label: 'Mental Wellness', path: '/mental-wellness', aliases: ['/log'], icon: Brain },
  { label: 'Health Insights', path: '/insights', icon: BarChart3 },
  { label: 'User Feedback', path: '/feedback', aliases: ['/contact'], icon: MessageSquareHeart },
  { label: 'Profile & Settings', path: '/profile', aliases: ['/settings', '/privacy'], icon: Settings },
];

export default function SidebarLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { addToast } = useToast();

  const isActive = (item) => {
    if (location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)) {
      return true;
    }
    if (item.aliases) {
      return item.aliases.some(
        (al) => location.pathname === al || location.pathname.startsWith(`${al}/`)
      );
    }
    return false;
  };

  const handleLogout = () => {
    logout();
    addToast('Logged out safely from Sakhi.', 'info');
    navigate('/');
  };

  const activeItem = SIDEBAR_ITEMS.find((item) => isActive(item));

  const renderSidebarLinks = (onItemClick) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Sakhi Navigation">
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={onItemClick}
            className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all duration-150 ${
              active
                ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-md shadow-purple-200/80'
                : 'text-slate-600 hover:bg-purple-50 hover:text-purple-800'
            }`}
          >
            <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-white' : 'text-purple-500'}`} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}

      {/* 11. Logout Button */}
      <div className="pt-3 mt-3 border-t border-purple-100">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#FAF8FD] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:fixed lg:inset-y-0 bg-white border-r border-purple-100 shadow-soft z-30 w-64">
        <div className="h-20 px-5 flex items-center border-b border-purple-100">
          <Link to="/dashboard">
            <SakhiLogo showSubtitle size="sm" />
          </Link>
        </div>

        {renderSidebarLinks(undefined)}

        {/* Sidebar Bottom Privacy & Academic Card */}
        <div className="p-3 border-t border-purple-100 bg-purple-50/40">
          <Link
            to="/privacy"
            className="flex items-center space-x-2 p-2.5 rounded-xl bg-white border border-purple-100 text-[11px] font-semibold text-purple-900 hover:border-purple-300 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="truncate">Private & Encrypted Records</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop + Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="h-20 px-5 flex items-center justify-between border-b border-purple-100">
              <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                <SakhiLogo size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-purple-50"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-purple-100 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-purple-50 hover:text-purple-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 hidden sm:inline">
                Sakhi ·{' '}
              </span>
              <span className="text-sm font-bold text-slate-900">
                {activeItem?.label || 'Wellness Companion'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {/* Language Switcher */}
            <div className="inline-flex items-center space-x-1.5 rounded-xl border border-purple-100 bg-purple-50/50 px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-purple-600" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Choose language"
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer pr-1"
              >
                {languages.map((item) => (
                  <option key={item.short} value={item.short}>
                    {item.native}
                  </option>
                ))}
              </select>
            </div>

            <Link
              to="/profile"
              className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-100 text-xs font-bold text-purple-900 hover:bg-purple-100 transition-colors"
            >
              <User className="w-3.5 h-3.5 text-purple-600" />
              <span className="max-w-[110px] truncate hidden sm:inline">
                {user?.display_name || 'Profile'}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0">
          {children}
        </main>

        {/* Compact Medical & Academic Footer */}
        <footer className="border-t border-purple-100 bg-white/80 py-5 px-4 sm:px-8 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026–27 Sakhi — Your Personal Women’s Health Companion · GEC Hassan (CSE)</p>
          <div className="flex items-center space-x-4">
            <Link to="/privacy" className="hover:text-purple-700 font-medium">Privacy Policy</Link>
            <Link to="/about-project" className="hover:text-purple-700 font-medium">About Project</Link>
            <Link to="/feedback" className="hover:text-purple-700 font-medium">Feedback</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
