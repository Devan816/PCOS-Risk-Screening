import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  BookOpen,
  Stethoscope,
  FileSearch,
  ArrowRight,
  HeartPulse,
  ShieldCheck
} from 'lucide-react';
import DisclaimerBanner from '../components/DisclaimerBanner';

export default function PcosSupportPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-700 via-purple-600 to-pink-500 p-7 sm:p-10 text-white shadow-soft-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Sakhi PCOS Support Hub</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            PCOS Screening, Education & Doctor Preparation
          </h1>
          <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
            Use our 5-step multilingual AI PCOS risk screening (with Voice Guide), understand the Rotterdam clinical criteria, and generate printable doctor checklists.
          </p>
        </div>

        <Link
          to="/screening"
          className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-2xl bg-white text-purple-900 font-bold text-sm shadow-lg hover:bg-purple-50 transition-all flex-shrink-0"
        >
          <Sparkles className="w-4 h-4 text-purple-600" />
          <span>Start PCOS Screening</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 4 Core Support Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/screening"
          className="p-6 rounded-3xl bg-white border border-purple-100 shadow-soft hover:shadow-soft-lg transition-all space-y-3 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-purple-700">
            5-Step AI PCOS Symptom Screening
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Interactive questionnaire with live BMI, medical term explainers, Step 5 review, and voice-guided support in 6 Indian languages.
          </p>
          <span className="inline-flex items-center space-x-1 text-xs font-bold text-purple-700">
            <span>Open Screening</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          to="/reports"
          className="p-6 rounded-3xl bg-white border border-purple-100 shadow-soft hover:shadow-soft-lg transition-all space-y-3 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center">
            <FileSearch className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-pink-700">
            Hormone & Ultrasound Report Analysis
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Upload LH, FSH, TSH, testosterone, insulin, or pelvic ultrasound reports for simple explanations and out-of-range highlights.
          </p>
          <span className="inline-flex items-center space-x-1 text-xs font-bold text-pink-700">
            <span>Analyze Lab Report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          to="/learn"
          className="p-6 rounded-3xl bg-white border border-purple-100 shadow-soft hover:shadow-soft-lg transition-all space-y-3 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-indigo-700">
            PCOS Awareness & Rotterdam Criteria
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Understand the 4 Rotterdam clinical phenotypes, menstrual cycle phases, and frequently asked patient questions.
          </p>
          <span className="inline-flex items-center space-x-1 text-xs font-bold text-indigo-700">
            <span>Read Learning Center</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          to="/doctor-prep"
          className="p-6 rounded-3xl bg-white border border-purple-100 shadow-soft hover:shadow-soft-lg transition-all space-y-3 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Stethoscope className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-emerald-700">
            Doctor Visit Preparation Checklist
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Generate a customizable printable summary of your symptoms, duration, and questions to share with your gynecologist.
          </p>
          <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700">
            <span>Prepare Doctor Visit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-purple-100 flex items-center space-x-3 text-xs text-slate-600">
        <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
        <span>
          All PCOS screening records, reports, and personal symptom notes are linked strictly to your private account.
        </span>
      </div>

      <DisclaimerBanner />
    </div>
  );
}
