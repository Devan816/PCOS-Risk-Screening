import React from 'react';
import { ShieldAlert, Info } from 'lucide-react';

const DisclaimerBanner = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="flex items-start space-x-2.5 p-3.5 rounded-2xl bg-[#FDF4F5] border border-[#F3CCD4] text-[#7D3244] text-xs">
        <Info className="w-4 h-4 text-[#B55469] flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <span className="font-semibold">Wellness Note:</span> Preliminary symptom-based screening only. Does not replace professional clinical evaluation or pelvic ultrasound.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#FDF4F5] via-[#FFF9F6] to-[#FDECEF] border border-[#F2D5DC] p-5 sm:p-6 shadow-card">
      <div className="flex items-start space-x-4">
        <div className="p-2.5 rounded-2xl bg-[#B55469] text-white shadow-sm flex-shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-[#4A202B] flex flex-wrap items-center gap-2">
            <span>Clinical Wellness & Medical Disclaimer</span>
            <span className="px-2.5 py-0.5 text-[10px] font-semibold bg-[#FDECEF] text-[#9E4257] border border-[#F3CCD4] rounded-full">
              Rotterdam Criteria
            </span>
          </h4>
          <p className="text-xs text-[#6A5058] leading-relaxed">
            <strong className="text-[#7D3244]">Important:</strong> SAKHI provides preliminary symptom-based PCOS screening and cycle tracking for personal awareness. It cannot confirm or rule out Polycystic Ovary Syndrome (PCOS). Please consult a qualified gynecologist or endocrinologist for hormone panels and ultrasound evaluation.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DisclaimerBanner;
