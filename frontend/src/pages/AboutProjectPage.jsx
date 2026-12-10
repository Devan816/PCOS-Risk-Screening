import React from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  Award,
  BookOpen,
  Calendar,
  Building,
  HeartPulse,
  Brain,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function AboutProjectPage() {
  const { t } = useLanguage();

  const teamMembers = [
    {
      name: 'B H Sannidhi',
      usn: '4GH24CS016',
      role: 'Full-Stack & Frontend Lead',
      dept: 'Computer Science and Engineering',
      contribution: 'Architected responsive UI, state flows, client-side validation, and multilingual integration.',
    },
    {
      name: 'Benakashetti Pooja',
      usn: '4GH24CS017',
      role: 'Accessibility & Voice Assistant Lead',
      dept: 'Computer Science and Engineering',
      contribution: 'Engineered Web Speech API integration, multi-language speech recognition, and accessibility features.',
    },
    {
      name: 'Diya Shetty',
      usn: '4GH24CS044',
      role: 'Machine Learning & Analytics Lead',
      dept: 'Computer Science and Engineering',
      contribution: 'Developed Scikit-learn classification pipeline, model comparison, confusion matrix, and feature importances.',
    },
    {
      name: 'Devanagouda',
      usn: '4GH25CS401',
      role: 'Backend API & Database Security Lead',
      dept: 'Computer Science and Engineering',
      contribution: 'Implemented Flask REST APIs, SQLite relational schema, password hashing, and role-based access control.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Header Banner */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
          <GraduationCap className="w-4 h-4 text-purple-700" />
          <span>Academic Mini-Project (2026–27)</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          AI-Based PCOS Symptoms Risk Screening and Analysis
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          An innovative, accessible, and privacy-conscious healthcare technology platform developed for academic project evaluation.
        </p>
      </div>

      {/* Institution & Department Card */}
      <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-700 to-rose-500 text-white flex items-center justify-center shadow-md">
            <Building className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Government Engineering College, Hassan
            </h2>
            <p className="text-xs font-semibold text-purple-700 mt-0.5">
              Department of Computer Science and Engineering
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Affiliated to Visvesvaraya Technological University (VTU), Belagavi
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-4 text-xs text-slate-600 border-t md:border-t-0 md:border-l border-purple-100 pt-4 md:pt-0 md:pl-6 w-full md:w-auto justify-between md:justify-start">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Academic Year</span>
            <span className="font-extrabold text-slate-800 text-sm">2026–27</span>
          </div>
          <div className="pl-6">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Domain</span>
            <span className="font-extrabold text-purple-700 text-sm">Healthcare AI & Web</span>
          </div>
        </div>
      </div>

      {/* Project Faculty Guide */}
      <div className="rounded-3xl border border-purple-100 bg-gradient-to-r from-purple-50/70 via-white to-rose-50/50 p-6 sm:p-8 shadow-soft flex flex-col sm:flex-row items-center gap-6">
        <div className="w-16 h-16 rounded-2xl bg-purple-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
          <Award className="w-8 h-8" />
        </div>
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
            Project Guidance
          </span>
          <h3 className="text-xl font-black text-slate-900">
            Ms. Lakshmi K C
          </h3>
          <p className="text-xs text-slate-600">
            Assistant Professor, Department of Computer Science & Engineering
          </p>
          <p className="text-xs text-slate-500">
            Government Engineering College, Hassan
          </p>
        </div>
      </div>

      {/* Project Team Members */}
      <div className="space-y-4">
        <div className="border-b border-purple-100 pb-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-purple-600" />
            <h3 className="text-lg font-extrabold text-slate-900">Project Development Team</h3>
          </div>
          <span className="text-xs font-bold text-purple-700">Dept. of CSE, GEC Hassan</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {teamMembers.map((member) => (
            <div
              key={member.usn}
              className="p-5 rounded-3xl border border-purple-100 bg-white shadow-soft space-y-2 hover:border-purple-300 transition-all"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-base font-extrabold text-slate-900">{member.name}</h4>
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
                  {member.usn}
                </span>
              </div>
              <p className="text-xs font-bold text-purple-700">{member.role}</p>
              <p className="text-xs text-slate-600 leading-relaxed pt-1">
                {member.contribution}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Project Highlights / Technical Innovations */}
      <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-soft space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <span>Core Innovations & Technical Deliverables</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-700">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
            <h4 className="font-bold text-purple-900 text-sm">Multilingual India-Wide</h4>
            <p className="text-slate-600 leading-relaxed">
              Native localization across 6 Indian languages (English, Kannada, Hindi, Tamil, Telugu, Malayalam) with seamless switching.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
            <h4 className="font-bold text-purple-900 text-sm">PCOSense Voice Guide</h4>
            <p className="text-slate-600 leading-relaxed">
              Integrated browser SpeechSynthesis & SpeechRecognition allowing non-technical users to listen and respond using natural speech.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
            <h4 className="font-bold text-purple-900 text-sm">Modular ML & Rotterdam Framework</h4>
            <p className="text-slate-600 leading-relaxed">
              Trained Scikit-learn pipelines with cross-model comparison, explainable factors, and transparent academic demo disclosures.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom CTA to start screening */}
      <div className="text-center pt-4">
        <Link
          to="/screening"
          className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-500 text-white font-bold text-sm shadow-lg shadow-purple-200 hover:shadow-xl transition-all"
        >
          <HeartPulse className="w-4 h-4" />
          <span>Experience the Screening Platform</span>
        </Link>
      </div>

    </div>
  );
}
