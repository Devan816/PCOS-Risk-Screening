import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Calendar,
  NotebookPen,
  BarChart3,
  BookOpen,
  HeartHandshake,
  Quote,
  Sun,
  ShieldCheck,
  Loader2,
  Stethoscope,
  Activity
} from 'lucide-react';
import DisclaimerBanner from '../components/DisclaimerBanner';
import { useAuth } from '../context/AuthContext';
import { getCycleLogs, getUserDashboardData } from '../services/api';
import { computeCycleMetrics } from '../utils/cycleMetrics';

const WELLNESS_QUOTES = [
  'Listening to your rhythm is the quietest and strongest form of self-care.',
  'Your body speaks in subtle patterns — gentle awareness turns questions into clarity.',
  'Small, consistent habits nourish hormonal balance one cycle at a time.',
];

const LandingPage = () => {
  const { user } = useAuth();
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [cycleLogs, setCycleLogs] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      try {
        const [cyclesRes, dashRes] = await Promise.all([
          getCycleLogs().catch(() => ({ logs: [] })),
          getUserDashboardData().catch(() => ({ dashboard: null })),
        ]);
        if (!active) return;
        setCycleLogs(cyclesRes?.logs || []);
        setDashboardData(dashRes?.dashboard || null);
      } finally {
        if (active) setLoadingOverview(false);
      }
    };
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  const metrics = computeCycleMetrics(cycleLogs, dashboardData?.latest_screening);
  const quote = WELLNESS_QUOTES[new Date().getDate() % WELLNESS_QUOTES.length];

  return (
    <div className="min-h-screen bg-[#FDF9F6] pb-20 space-y-16">
      {/* 1. SAKHI HERO SECTION */}
      <section className="relative overflow-hidden pt-10 pb-14 md:pt-16 md:pb-20">
        {/* Soft blush & cream radial glow */}
        <div className="absolute inset-0 pointer-events-none -z-10">
          <div className="absolute -top-10 left-10 w-80 h-80 bg-[#F9DCE2]/55 rounded-full blur-3xl"></div>
          <div className="absolute top-20 right-10 w-96 h-96 bg-[#F4E6DC]/70 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Heading, Tagline, Quote & CTAs */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#FDECEF] border border-[#F3CCD4] text-[#9E4257] text-xs font-semibold">
                <HeartHandshake className="w-4 h-4 text-[#B55469]" />
                <span>
                  Namaste{user?.display_name ? `, ${user.display_name}` : ''} · Women’s Cycle & PCOS Companion
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-serif font-bold text-[#2F1F24] tracking-tight leading-none">
                  Sakhi
                </h1>
                <p className="text-xl sm:text-2xl font-serif italic text-[#B55469]">
                  Your cycle, your wellbeing, your way.
                </p>
              </div>

              <p className="text-sm sm:text-base text-[#5F4850] leading-relaxed max-w-xl">
                A calm, private space to follow your menstrual rhythm, record daily mood and physical cues, and screen for PCOS symptom patterns with clinically grounded AI guidance.
              </p>

              {/* Motivational Wellness Quote Card */}
              <div className="rounded-3xl bg-[#FFFDFB] border border-[#F1DCE0] p-5 shadow-card flex items-start space-x-3.5 max-w-xl">
                <div className="w-9 h-9 rounded-2xl bg-[#FDECEF] text-[#B55469] flex items-center justify-center flex-shrink-0">
                  <Quote className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E4257]">
                    Daily Wellness Affirmation
                  </span>
                  <p className="text-sm font-serif italic text-[#3E2830] mt-0.5 leading-relaxed">
                    “{quote}”
                  </p>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <Link
                  to="/screening"
                  className="inline-flex items-center justify-center space-x-2.5 px-7 py-4 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] shadow-soft-lg transition-all hover:-translate-y-0.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Start Screening</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/calendar"
                  className="inline-flex items-center justify-center space-x-2.5 px-7 py-4 rounded-2xl text-sm font-bold text-[#8E394E] bg-white hover:bg-[#FDECEF] border border-[#ECC1CA] shadow-card transition-all hover:-translate-y-0.5"
                >
                  <Calendar className="w-4 h-4 text-[#B55469]" />
                  <span>Track My Cycle</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Cycle & Wellbeing Overview Panel + Small PCOS Awareness Card */}
            <div className="lg:col-span-5 space-y-5">
              {/* Cycle & Wellbeing Overview Panel */}
              <div className="rounded-3xl bg-white border border-[#F2E2E5] p-6 sm:p-7 shadow-soft space-y-5">
                <div className="flex items-center justify-between border-b border-[#F7EAED] pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9E4257]">
                      Live Cycle Snapshot
                    </span>
                    <h2 className="text-xl font-serif font-bold text-[#2F1F24] mt-0.5">
                      Cycle & Wellbeing Overview
                    </h2>
                  </div>
                  <Link
                    to="/dashboard"
                    className="text-xs font-bold text-[#B55469] hover:underline"
                  >
                    Full Dashboard →
                  </Link>
                </div>

                {loadingOverview ? (
                  <div className="py-10 flex flex-col items-center justify-center text-[#8E737B] space-y-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#B55469]" />
                    <span className="text-xs">Loading your cycle overview...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Top Highlight Row */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 rounded-2xl bg-[#FDF4F5] border border-[#F4D6DC]">
                        <span className="text-[11px] font-semibold text-[#8E6F77] block">
                          Current Cycle Day
                        </span>
                        <span className="text-2xl font-serif font-bold text-[#8E394E] mt-1 block">
                          {metrics.currentCycleDay ? `Day ${metrics.currentCycleDay}` : 'Not Started'}
                        </span>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#FAF4EE] border border-[#EFE0D4]">
                        <span className="text-[11px] font-semibold text-[#8E6F77] block">
                          Estimated Next Period
                        </span>
                        <span className="text-sm font-bold text-[#3E2830] mt-1.5 block">
                          {metrics.estimatedNextPeriodFormatted}
                        </span>
                        {metrics.daysUntilNextPeriod !== null && (
                          <span className="text-[11px] text-[#9E4257] font-medium">
                            {metrics.daysUntilNextPeriod > 0
                              ? `In ${metrics.daysUntilNextPeriod} days`
                              : metrics.daysUntilNextPeriod === 0
                                ? 'Expected today'
                                : `${Math.abs(metrics.daysUntilNextPeriod)} days past estimate`}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Phase Card */}
                    <div className={`p-4 rounded-2xl border ${metrics.phase.accent} space-y-1`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold flex items-center space-x-1.5">
                          <Sun className="w-3.5 h-3.5" />
                          <span>{metrics.phase.name}</span>
                        </span>
                        <span className="text-[11px] font-semibold">
                          Avg {metrics.averageCycleLength}d cycle
                        </span>
                      </div>
                      <p className="text-xs opacity-90 leading-relaxed">
                        {metrics.phase.description}
                      </p>
                    </div>

                    {/* Latest Screening Status */}
                    <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2E4] flex items-center justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-[#FDECEF] text-[#B55469] flex items-center justify-center">
                          <Activity className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[11px] text-[#8E737B] block">PCOS Screening Status</span>
                          <span className="text-xs font-bold text-[#2F1F24]">
                            {dashboardData?.latest_screening
                              ? `${dashboardData.latest_screening.risk_category} (${Math.round(
                                  (dashboardData.latest_screening.risk_score || 0) * 100
                                )}%)`
                              : 'No screening completed yet'}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={
                          dashboardData?.latest_screening
                            ? `/result/${dashboardData.latest_screening.session_id}`
                            : '/screening'
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#FDECEF] hover:bg-[#F9DCE2] text-[#9E4257] text-xs font-bold transition-colors"
                      >
                        {dashboardData?.latest_screening ? 'View' : 'Start'}
                      </Link>
                    </div>

                    {/* Quick Daily Check-in Link */}
                    <div className="flex items-center justify-between pt-1">
                      <Link
                        to="/log"
                        className="text-xs font-bold text-[#B55469] hover:underline inline-flex items-center space-x-1"
                      >
                        <NotebookPen className="w-3.5 h-3.5" />
                        <span>Log today’s mood & symptoms →</span>
                      </Link>
                      <span className="text-[11px] text-[#8E737B] inline-flex items-center space-x-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#6A8E76]" />
                        <span>Private</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Small Educational PCOS Awareness Information Card */}
              <div className="rounded-3xl bg-gradient-to-br from-[#FDECEF] via-[#FFF9F6] to-[#FAF2EC] border border-[#F1D5DC] p-5 shadow-card space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#8E394E]">
                    <BookOpen className="w-4 h-4 text-[#B55469]" />
                    <span>PCOS Awareness Note</span>
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#9E4257] border border-[#F3CCD4]">
                    1 in 10 Women
                  </span>
                </div>
                <p className="text-xs text-[#5F4850] leading-relaxed">
                  Cycles longer than 35 days, missed periods, persistent jawline acne, or sudden hair changes can reflect ovulatory or androgen shifts. Early tracking empowers more productive doctor visits.
                </p>
                <Link
                  to="/learn"
                  className="inline-flex items-center space-x-1 text-xs font-bold text-[#9E4257] hover:underline"
                >
                  <span>Explore PCOS Learning Center</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE SAKHI WELLNESS MODULES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#B55469]">
              Everything In One Gentle Place
            </span>
            <h2 className="text-3xl font-serif font-bold text-[#2F1F24] mt-1">
              Your Wellness Toolkit
            </h2>
          </div>
          <Link
            to="/dashboard"
            className="text-xs font-bold text-[#9E4257] hover:underline inline-flex items-center space-x-1"
          >
            <span>Open Cycle Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Link
            to="/calendar"
            className="group p-6 rounded-3xl bg-white border border-[#F2E2E5] shadow-card hover:shadow-soft transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#FDECEF] text-[#B55469] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#2F1F24]">Period Calendar</h3>
            <p className="text-xs text-[#6A5058] leading-relaxed">
              View period dates, predicted upcoming cycles, fertile windows, and cycle consistency across months.
            </p>
          </Link>

          <Link
            to="/log"
            className="group p-6 rounded-3xl bg-white border border-[#F2E2E5] shadow-card hover:shadow-soft transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#FAF2EC] text-[#9A5B25] flex items-center justify-center group-hover:scale-105 transition-transform">
              <NotebookPen className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#2F1F24]">Daily Symptom & Mood Log</h3>
            <p className="text-xs text-[#6A5058] leading-relaxed">
              Record daily emotions, cramps, fatigue, skin flares, and personal notes in seconds.
            </p>
          </Link>

          <Link
            to="/insights"
            className="group p-6 rounded-3xl bg-white border border-[#F2E2E5] shadow-card hover:shadow-soft transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#F7EFF4] text-[#7D3F5A] flex items-center justify-center group-hover:scale-105 transition-transform">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#2F1F24]">Health Insights & Reports</h3>
            <p className="text-xs text-[#6A5058] leading-relaxed">
              Visualize mood and pain trends alongside AI PCOS screening breakdowns and downloadable PDF summaries.
            </p>
          </Link>

          <Link
            to="/doctor-prep"
            className="group p-6 rounded-3xl bg-white border border-[#F2E2E5] shadow-card hover:shadow-soft transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#EEF6F0] text-[#2E6B4E] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Stethoscope className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#2F1F24]">Doctor Visit Prep</h3>
            <p className="text-xs text-[#6A5058] leading-relaxed">
              Bring a structured clinical checklist and cycle summary directly to your gynecologist appointment.
            </p>
          </Link>
        </div>
      </section>

      {/* 3. MEDICAL DISCLAIMER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <DisclaimerBanner />
      </section>
    </div>
  );
};

export default LandingPage;
