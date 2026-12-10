import React from 'react';
import { ShieldCheck, AlertCircle, AlertTriangle } from 'lucide-react';

const RiskMeter = ({ score = 0.5, category = 'Moderate Risk' }) => {
  // score is 0.0 to 1.0
  const percentage = Math.min(100, Math.max(0, Math.round(score * 100)));
  
  // Calculate angle for semi-circle gauge: -90 deg (0%) to +90 deg (100%)
  const angle = -90 + (percentage / 100) * 180;

  // Visual styling based on risk category
  let badgeTheme = {
    bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    indicator: 'from-emerald-400 to-teal-500',
    ring: 'ring-emerald-100',
    icon: ShieldCheck,
    label: 'Low Symptom Correlation',
    tag: 'Low Risk',
  };

  if (category === 'Moderate Risk') {
    badgeTheme = {
      bg: 'bg-amber-50 border-amber-200 text-amber-800',
      indicator: 'from-amber-400 to-orange-400',
      ring: 'ring-amber-100',
      icon: AlertTriangle,
      label: 'Moderate Symptom Correlation',
      tag: 'Moderate Risk',
    };
  } else if (category === 'Higher Risk') {
    badgeTheme = {
      bg: 'bg-rose-50 border-rose-200 text-rose-800',
      indicator: 'from-purple-500 to-rose-500',
      ring: 'ring-rose-100',
      icon: AlertCircle,
      label: 'Elevated Symptom Correlation',
      tag: 'Higher Risk',
    };
  }

  const IconComponent = badgeTheme.icon;

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-3xl border border-purple-100 shadow-soft">
      
      {/* Semi-circular gauge SVG */}
      <div className="relative w-64 h-36 flex items-end justify-center overflow-hidden">
        <svg viewBox="0 0 200 110" className="w-full h-full">
          <defs>
            <linearGradient id="meterGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />    {/* Emerald */}
              <stop offset="40%" stopColor="#F59E0B" />   {/* Amber */}
              <stop offset="75%" stopColor="#8B5CF6" />   {/* Lavender */}
              <stop offset="100%" stopColor="#F43F5E" />  {/* Rose */}
            </linearGradient>
          </defs>

          {/* Background Arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#F1F5F9"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Active Gradient Arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#meterGradient)"
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray="251.2"
            strokeDashoffset={251.2 - (251.2 * percentage) / 100}
            className="transition-all duration-1000 ease-out"
          />

          {/* Pivot Center Point */}
          <circle cx="100" cy="100" r="7" fill="#64748B" />
          <circle cx="100" cy="100" r="3" fill="#FFFFFF" />

          {/* Needle Indicator */}
          <g transform={`rotate(${angle} 100 100)`} className="transition-transform duration-1000 ease-out">
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="30"
              stroke="#1E293B"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="100" cy="27" r="4" fill="#1E293B" />
          </g>
        </svg>

        {/* Needle Value Badge in Center */}
        <div className="absolute bottom-1 text-center">
          <span className="text-3xl font-extrabold text-slate-800 tracking-tight">
            {percentage}%
          </span>
          <span className="text-[11px] block text-slate-400 font-medium -mt-1">
            Calibrated Index
          </span>
        </div>
      </div>

      {/* Category Tag & Description */}
      <div className="mt-4 text-center">
        <div className={`inline-flex items-center space-x-2 px-4 py-1.5 rounded-full border text-sm font-semibold shadow-xs ${badgeTheme.bg}`}>
          <IconComponent className="w-4 h-4" />
          <span>{category}</span>
        </div>
        <p className="text-xs text-slate-500 font-medium mt-1.5">
          {badgeTheme.label}
        </p>
      </div>

      {/* Segment Legend */}
      <div className="grid grid-cols-3 gap-2 w-full max-w-xs mt-5 pt-4 border-t border-slate-100 text-[11px] text-center font-medium">
        <div className="text-emerald-700">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mx-auto mb-1"></div>
          <span>Low (0–34%)</span>
        </div>
        <div className="text-amber-700">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 mx-auto mb-1"></div>
          <span>Moderate (35–64%)</span>
        </div>
        <div className="text-purple-700">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-600 mx-auto mb-1"></div>
          <span>Higher (65–100%)</span>
        </div>
      </div>

    </div>
  );
};

export default RiskMeter;
