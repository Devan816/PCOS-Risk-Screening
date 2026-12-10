import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  User,
  LogOut,
  Home,
  Calendar,
  NotebookPen,
  BarChart3,
  BookOpen,
  Sparkles,
  LayoutDashboard,
  Settings,
  Globe
} from 'lucide-react';
import { languages, useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';
import SakhiLogo from './SakhiLogo';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const { user: currentUser, isAuthenticated, logout } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    addToast('Logged out successfully.', 'info');
    navigate('/');
  };

  const navLinks = isAuthenticated
    ? [
        { name: 'Home', path: '/home', icon: Home },
        { name: 'Calendar', path: '/calendar', icon: Calendar },
        { name: 'Log', path: '/log', icon: NotebookPen },
        { name: 'Insights', path: '/insights', icon: BarChart3 },
        { name: 'Learn', path: '/learn', icon: BookOpen },
        { name: 'Screening', path: '/screening', icon: Sparkles },
      ]
    : [];

  const isActive = (path) => {
    if (path === '/calendar') {
      return location.pathname.startsWith('/calendar') || location.pathname.startsWith('/tracker');
    }
    if (path === '/learn') {
      return location.pathname.startsWith('/learn') || location.pathname.startsWith('/about');
    }
    if (path === '/insights') {
      return (
        location.pathname.startsWith('/insights') ||
        location.pathname.startsWith('/analysis') ||
        location.pathname.startsWith('/result')
      );
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FFFDFB]/95 backdrop-blur-md border-b border-[#F2E2E5] transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-3">
          {/* Top-Left SAKHI Logo */}
          <Link to={isAuthenticated ? '/home' : '/'} className="flex-shrink-0">
            <SakhiLogo showSubtitle />
          </Link>

          {/* Desktop Navigation Bar: Home, Calendar, Log, Insights, Learn, Screening */}
          {isAuthenticated && (
            <nav className="hidden lg:flex items-center space-x-1 bg-[#FAF3EE] p-1.5 rounded-2xl border border-[#F0DFE2]">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      active
                        ? 'bg-white text-[#9E4257] shadow-card border border-[#F3D8DE]'
                        : 'text-[#6A5058] hover:text-[#9E4257] hover:bg-white/60'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#B55469]' : 'text-[#9A7D85]'}`} />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right Toolbar */}
          <div className="hidden md:flex items-center space-x-2.5 flex-shrink-0">
            {/* Language Switcher */}
            <div className="inline-flex items-center space-x-1.5 rounded-xl border border-[#EEDFE2] bg-[#FAF5F1] px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-[#B55469]" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Choose language"
                className="bg-transparent text-xs font-semibold text-[#4A343B] focus:outline-none cursor-pointer pr-1"
              >
                {languages.map((item) => (
                  <option key={item.short} value={item.short}>
                    {item.native}
                  </option>
                ))}
              </select>
            </div>

            {isAuthenticated && currentUser ? (
              <div className="flex items-center space-x-2">
                <Link
                  to="/dashboard"
                  className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    location.pathname.startsWith('/dashboard')
                      ? 'bg-[#B55469] text-white border-[#B55469] shadow-sm'
                      : 'bg-[#FDECEF] text-[#8E394E] border-[#F3CCD4] hover:bg-[#F9DCE2]'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Link>

                <Link
                  to={currentUser.role === 'admin' ? '/admin' : '/profile'}
                  className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white text-[#4A343B] border border-[#EEDFE2] text-xs font-semibold hover:border-[#DDA9B5] transition-all"
                  title="Profile & Settings"
                >
                  <User className="w-3.5 h-3.5 text-[#B55469]" />
                  <span className="max-w-[90px] truncate">{currentUser.display_name}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 text-[#8A6E76] hover:text-[#B55469] rounded-xl hover:bg-[#FDECEF] transition-colors cursor-pointer"
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold text-[#5F4850] hover:text-[#9E4257] hover:bg-[#FDECEF] rounded-xl transition-colors"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center space-x-1 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] rounded-xl shadow-sm"
                >
                  <span>{t('nav.register')}</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex lg:hidden items-center space-x-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Choose language"
              className="text-xs font-semibold rounded-lg border border-[#EEDFE2] bg-white px-2 py-1 text-[#4A343B]"
            >
              {languages.map((item) => (
                <option key={item.short} value={item.short}>
                  {item.native}
                </option>
              ))}
            </select>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-xl text-[#5F4850] hover:text-[#9E4257] hover:bg-[#FDECEF] focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="lg:hidden border-b border-[#F2E2E5] bg-[#FFFDFB] px-5 pt-3 pb-6 space-y-2 shadow-lg">
          {isAuthenticated ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#FDECEF] text-[#9E4257] border border-[#F3CCD4]'
                          : 'bg-[#FAF5F1] text-[#5F4850] hover:bg-[#FDECEF]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{link.name}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-[#B55469] text-white text-xs font-bold"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl border border-[#EEDFE2] bg-white text-[#4A343B] text-xs font-bold"
                >
                  <Settings className="w-3.5 h-3.5 text-[#B55469]" />
                  <span>Profile & Settings</span>
                </Link>
              </div>

              <div className="pt-2 border-t border-[#F2E2E5] flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF5F1]">
                <span className="text-xs font-bold text-[#4A343B]">{currentUser?.display_name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs text-[#9E4257] font-bold inline-flex items-center space-x-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2 pt-2">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="block text-center py-2.5 px-4 rounded-xl border border-[#ECC1CA] text-[#8E394E] text-xs font-bold hover:bg-[#FDECEF]"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                onClick={() => setIsOpen(false)}
                className="block text-center py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#C96B7E] to-[#B55469] text-white text-xs font-bold shadow-xs"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
