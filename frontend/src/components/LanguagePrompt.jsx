import React, { useState } from 'react';
import { Globe, Sparkles, Check } from 'lucide-react';
import { languages, useLanguage } from '../i18n/LanguageContext';

export default function LanguagePrompt() {
  const [open, setOpen] = useState(() => !localStorage.getItem('pcosense_language_selected'));
  const { language, setLanguage } = useLanguage();

  if (!open) return null;

  const handleSelect = (code) => {
    setLanguage(code);
    localStorage.setItem('pcosense_language_selected', 'true');
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="language-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#FFFDFB] p-7 shadow-2xl border border-[#F2E2E5]">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FDECEF] text-[#B55469] flex items-center justify-center">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h2 id="language-title" className="text-xl font-extrabold text-slate-900">
              Choose Your Preferred Language
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ · अपनी पसंदीदा भाषा चुनें
            </p>
          </div>
        </div>

        <p className="text-sm text-[#6A5058] mb-6 leading-relaxed">
          SAKHI supports 6 Indian languages with voice assistance. You can easily change your language anytime from the top bar without losing your progress.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {languages.map((item) => {
            const isCurrent = language === item.short;
            return (
              <button
                key={item.short}
                onClick={() => handleSelect(item.short)}
                className={`relative flex flex-col items-start p-4 rounded-2xl border transition-all text-left ${
                  isCurrent
                    ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/30 text-slate-800'
                }`}
              >
                <span className="text-base font-bold text-purple-900">{item.native}</span>
                <span className="text-xs text-slate-500">{item.label}</span>
                {isCurrent && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 border-t border-purple-50 pt-4">
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Voice Guide and screen reader compatible</span>
          </div>
          <button
            onClick={() => handleSelect(language || 'en')}
            className="text-purple-700 font-semibold hover:underline"
          >
            Continue in English
          </button>
        </div>
      </div>
    </div>
  );
}
