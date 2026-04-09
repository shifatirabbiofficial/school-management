'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';

type Lang = 'en' | 'bn';

interface LangContextType {
  lang: Lang;
  toggleLang: () => void;
  t: (en: string, bn: string) => string;
  isBn: boolean;
}

const LangContext = createContext<LangContextType>({
  lang: 'en',
  toggleLang: () => {},
  t: (en) => en,
  isBn: false,
});

export const LangProvider = ({ children }: { children: React.ReactNode }) => {
  const [lang, setLang] = useState<Lang>('en');

  useEffect(() => {
    const saved = localStorage.getItem('lang') as Lang;
    if (saved === 'bn' || saved === 'en') setLang(saved);
  }, []);

  const toggleLang = () => {
    const next: Lang = lang === 'en' ? 'bn' : 'en';
    setLang(next);
    localStorage.setItem('lang', next);
  };

  const t = (en: string, bn: string) => (lang === 'bn' ? bn : en);

  return (
    <LangContext.Provider value={{ lang, toggleLang, t, isBn: lang === 'bn' }}>
      {children}
    </LangContext.Provider>
  );
};

export const useLang = () => useContext(LangContext);
