import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import french from "./fr.json";
import {
  isLanguage,
  pluralSource,
  translate,
  type Language,
  type Parameters,
} from "./engine";
import { readLanguage, writeLanguage } from "./storage";

function useLanguageController() {
  const [language, setLanguage] = useState<Language>("en");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const writing = useRef(false);
  useEffect(() => {
    let active = true;
    void readLanguage()
      .then((value) => {
        if (active && isLanguage(value)) setLanguage(value);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const changeLanguage = useCallback(
    async (next: Language) => {
      if (!isLanguage(next) || writing.current) return false;
      if (next === language) return true;
      writing.current = true;
      setSaving(true);
      setError("");
      try {
        await writeLanguage(next);
        setLanguage(next);
        return true;
      } catch {
        setError("Unable to save your language. Please try again.");
        return false;
      } finally {
        writing.current = false;
        setSaving(false);
      }
    },
    [language],
  );
  const t = useCallback(
    (source: string, parameters?: Parameters) =>
      translate(language, french, source, parameters),
    [language],
  );
  const tn = useCallback(
    (one: string, other: string, count: number, parameters?: Parameters) =>
      t(pluralSource(language, one, other, count), { ...parameters, count }),
    [language, t],
  );
  return useMemo(
    () => ({
      language,
      ready,
      saving,
      error,
      changeLanguage,
      t,
      tn,
      intlLocale: language === "fr" ? "fr-CM" : "en-CM",
    }),
    [language, ready, saving, error, changeLanguage, t, tn],
  );
}
const Context = createContext<ReturnType<typeof useLanguageController> | null>(
  null,
);
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const value = useLanguageController();
  return (
    <Context.Provider value={value}>
      {value.ready ? children : null}
    </Context.Provider>
  );
}
export function useI18n() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing LanguageProvider");
  return value;
}
