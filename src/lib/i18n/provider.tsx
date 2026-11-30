"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import fr from "./fr.json";
import en from "./en.json";

type Locale = "fr" | "en";
type Messages = typeof fr;

const messages: Record<Locale, Messages> = { fr, en };

interface I18nContextType {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  locale: "fr",
  setLocale: () => {},
  t: (key) => key,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window === "undefined") return "fr";
    const saved = localStorage.getItem("fc-locale") as Locale | null;
    return saved === "fr" || saved === "en" ? saved : "fr";
  });

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") localStorage.setItem("fc-locale", l);
  }, []);

  const t = useCallback(
    (key: string) => {
      const parts = key.split(".");
      let cur: any = messages[locale];
      for (const p of parts) {
        if (cur && typeof cur === "object" && p in cur) cur = cur[p];
        else return key;
      }
      return typeof cur === "string" ? cur : key;
    },
    [locale]
  );

  return <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  return useContext(I18nContext);
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();
  return (
    <div className="flex items-center gap-1 rounded-lg border border-[var(--color-fc-gray-light)] bg-white p-0.5">
      {(["fr", "en"] as Locale[]).map((l) => (
        <button
          key={l}
          onClick={() => setLocale(l)}
          className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors ${
            locale === l
              ? "bg-[var(--color-fc-deep)] text-white"
              : "text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
