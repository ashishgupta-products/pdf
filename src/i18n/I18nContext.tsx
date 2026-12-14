import React, { createContext, useContext, useEffect, useMemo } from 'react';
import {
  getHtmlLang,
  isRtlLanguage,
  translate,
  translateCategoryShortName,
  type TranslationKey,
} from './translations';
import type { CategoryId } from '../types/jellykit';

interface I18nContextValue {
  language: string;
  setLanguage: (code: string) => void;
  isRtl: boolean;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tCat: (categoryId: CategoryId, fallback: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'EN',
  setLanguage: () => {},
  isRtl: false,
  t: (key, vars) => translate('EN', key, vars),
  tCat: (categoryId, fallback) => translateCategoryShortName('EN', categoryId, fallback),
});

export const I18nProvider: React.FC<{
  language: string;
  setLanguage: (code: string) => void;
  children: React.ReactNode;
}> = ({ language, setLanguage, children }) => {
  const isRtl = isRtlLanguage(language);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = getHtmlLang(language);
    root.dir = isRtl ? 'rtl' : 'ltr';
  }, [language, isRtl]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      isRtl,
      t: (key, vars) => translate(language, key, vars),
      tCat: (categoryId, fallback) => translateCategoryShortName(language, categoryId, fallback),
    }),
    [language, setLanguage, isRtl]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
