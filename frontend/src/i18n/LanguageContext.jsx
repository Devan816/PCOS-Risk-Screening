import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { en } from './locales/en';
import { hi } from './locales/hi';
import { kn } from './locales/kn';
import { ta } from './locales/ta';
import { te } from './locales/te';
import { ml } from './locales/ml';

export const languages = [
  { code: 'en-IN', short: 'en', label: 'English', native: 'English' },
  { code: 'kn-IN', short: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'hi-IN', short: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'ta-IN', short: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'te-IN', short: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'ml-IN', short: 'ml', label: 'Malayalam', native: 'മലയാളം' },
];

const dictionaries = { en, kn, hi, ta, te, ml };

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('pcosense_language') || 'en';
  });

  const setLanguage = (newLang) => {
    if (dictionaries[newLang]) {
      setLanguageState(newLang);
      localStorage.setItem('pcosense_language', newLang);
      document.documentElement.lang = newLang;
    }
  };

  useEffect(() => {
    localStorage.setItem('pcosense_language', language);
    document.documentElement.lang = language;
  }, [language]);

  /**
   * Helper to retrieve nested keys using dot notation like t('screening.step1.title')
   */
  const t = useMemo(() => {
    return (path, fallback = '') => {
      if (!path) return fallback;

      const keys = path.split('.');
      
      // 1. Try current language
      let current = dictionaries[language];
      for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
          current = current[k];
        } else {
          current = undefined;
          break;
        }
      }

      if (current !== undefined && typeof current !== 'object') {
        return current;
      }

      // 2. Fallback to English
      let fallbackVal = dictionaries['en'];
      for (const k of keys) {
        if (fallbackVal && typeof fallbackVal === 'object' && k in fallbackVal) {
          fallbackVal = fallbackVal[k];
        } else {
          fallbackVal = undefined;
          break;
        }
      }

      if (fallbackVal !== undefined && typeof fallbackVal !== 'object') {
        return fallbackVal;
      }

      return fallback || path;
    };
  }, [language]);

  const activeLangObj = languages.find((item) => item.short === language) || languages[0];

  const value = useMemo(() => ({
    language,
    setLanguage,
    locale: activeLangObj.code,
    activeLanguage: activeLangObj,
    languages,
    t,
    dict: dictionaries[language] || en,
  }), [language, activeLangObj, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
