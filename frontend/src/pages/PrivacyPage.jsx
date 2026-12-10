import React from 'react';
import {
  ShieldCheck,
  Lock,
  Trash2,
  Database,
  EyeOff,
  UserCheck,
  Download,
  AlertCircle,
  FileText,
  KeyRound,
  CheckCircle2
} from 'lucide-react';
import { clearScreeningHistory } from '../services/api';
import { useToast } from '../components/Toast';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function PrivacyPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const { logout } = useAuth();

  const handleClearData = async () => {
    if (!window.confirm('Delete all your stored health records from the database and sign out?')) {
      return;
    }
    try {
      await clearScreeningHistory('user');
      logout();
      addToast('Health data and login session cleared.', 'info');
      window.location.href = '/';
    } catch (err) {
      addToast('Failed to complete data deletion request.', 'error');
    }
  };

  const principles = [
    {
      icon: Database,
      title: 'What Data Is Collected',
      desc: 'We only collect the age, measurements, cycle characteristics, and symptoms you choose to submit in the screening questionnaire, along with optional period tracker entries.',
      color: 'bg-purple-50 text-purple-700 border-purple-100',
    },
    {
      icon: EyeOff,
      title: 'Why It Is Collected',
      desc: 'Data is strictly utilized to compute the multi-factor symptom indicator score, identify Rotterdam-aligned patterns, and generate your printable clinical consultation report.',
      color: 'bg-rose-50 text-rose-700 border-rose-100',
    },
    {
      icon: Lock,
      title: 'Where It Is Stored',
      desc: 'Data is stored in a secured SQLite database with foreign-key constraints. Passwords are never stored in plain text; they are hashed with Werkzeug pbkdf2-sha256.',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    },
    {
      icon: UserCheck,
      title: 'Strict User Ownership',
      desc: 'Health records are tied to your personal account ID. Every backend query strictly validates user ownership. Users cannot access another person’s health records by altering URL parameters.',
      color: 'bg-amber-50 text-amber-700 border-amber-100',
    },
    {
      icon: ShieldCheck,
      title: 'Admin Anonymity Protection',
      desc: 'The administrator portal presents only aggregated, anonymized statistics. Individual medical responses are never displayed by default.',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    },
    {
      icon: Trash2,
      title: 'Right to Erasure (Data Deletion)',
      desc: 'You maintain absolute control over your information. You can delete individual screening entries or permanently wipe all your records at any time with a single click.',
      color: 'bg-rose-50 text-rose-600 border-rose-100',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-purple-700" />
          <span>Privacy & Security Architecture</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Privacy, Data Governance & Security
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          How PCOSense AI handles, protects, and gives you total control over your health information.
        </p>
      </div>

      {/* Core Principles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {principles.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="p-6 rounded-3xl border border-purple-100 bg-white shadow-soft space-y-3"
            >
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${item.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Compliance & Ethical Disclosures */}
      <div className="rounded-3xl border border-purple-100 bg-purple-50/60 p-6 sm:p-8 space-y-3 text-xs text-slate-700">
        <h3 className="text-sm font-bold text-purple-900 uppercase tracking-wider flex items-center space-x-2">
          <KeyRound className="w-4 h-4 text-purple-600" />
          <span>Security Implementation Summary</span>
        </h3>
        <ul className="space-y-2 list-disc pl-5 leading-relaxed">
          <li><strong>Cryptographic Password Security:</strong> Passwords are hashed using salted cryptographic hash functions before storage.</li>
          <li><strong>JWT Authorization:</strong> Protected routes require valid JSON Web Tokens with strict role and expiration validation.</li>
          <li><strong>SQL Injection Protection:</strong> All database queries use parameterized SQL execution (`?` placeholders).</li>
          <li><strong>Immutable Audit Logging:</strong> Administrative actions, login attempts, and data exports are permanently recorded in audit logs.</li>
          <li><strong>Microphone Privacy:</strong> PCOSense Voice Guide never records audio automatically; audio is processed transiently in the browser and raw recordings are never saved.</li>
          <li><strong>Regulatory Notice:</strong> Built as an academic demonstration for the Department of CSE at GEC Hassan. While industry privacy patterns are implemented, full formal HIPAA/GDPR clinical compliance certification requires accredited institutional assessment.</li>
        </ul>
      </div>

      {/* Delete / Clear Data Action Box */}
      <div className="rounded-3xl border border-rose-200 bg-rose-50/40 p-6 sm:p-8 space-y-4">
        <div className="flex items-center space-x-3 text-rose-800">
          <Trash2 className="w-6 h-6 text-rose-600 flex-shrink-0" />
          <div>
            <h3 className="text-base font-extrabold text-rose-900">Right to Erasure & Account Cleanup</h3>
            <p className="text-xs text-rose-700">
              Permanently delete all your personal health entries and cycle logs from the system database.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearData}
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-md shadow-rose-200 transition-all active:scale-95"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete All My Health Records & Sign Out</span>
        </button>
      </div>

    </div>
  );
}
