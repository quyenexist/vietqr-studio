import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { LANGUAGES, TEXTS, type Language, type Text } from "@/lib/i18n";

const STORAGE_KEY = "language";
const TextContext = createContext<Text>(TEXTS.vi);
const listeners = new Set<() => void>();
let current: Language | null = null;

function readLanguage(): Language {
  if (current) return current;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    current = LANGUAGES.find((language) => language === saved) ?? "vi";
  } catch {
    // Storage can be blocked; the choice then lasts until the page closes.
    current = "vi";
  }
  return current;
}

export function setLanguage(language: Language): void {
  current = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // See readLanguage.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export const useLanguage = () => useSyncExternalStore(subscribe, readLanguage, (): Language => "vi");
export const useText = () => useContext(TextContext);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useLanguage();
  const text = TEXTS[language];
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return (
    <TextContext value={text}>
      <title>{text.title}</title>
      {children}
    </TextContext>
  );
}
