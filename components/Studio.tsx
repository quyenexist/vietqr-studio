"use client";

import { useEffect, useState } from "react";
import { bankSnapshot, type Bank, type BankList } from "@/lib/banks";
import { LANGUAGES } from "@/lib/i18n";
import { CheckImage } from "./CheckImage";
import { Editor } from "./Editor";
import { LanguageProvider, setLanguage, useLanguage, useText } from "./language";

function useBanks(): Bank[] {
  const [banks, setBanks] = useState(bankSnapshot.banks);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/banks", { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<BankList>) : null))
      .then((list) => {
        if (list && list.banks.length > 0) setBanks(list.banks);
      })
      .catch(() => {
        // The bundled list is already on screen.
      });
    return () => controller.abort();
  }, []);
  return banks;
}

export function Studio() {
  return (
    <LanguageProvider>
      <Shell />
    </LanguageProvider>
  );
}

function LanguageSwitch() {
  const language = useLanguage();
  const { common } = useText();
  return (
    <div role="group" aria-label={common.language} className="flex rounded-lg border border-ink/20 bg-white">
      {LANGUAGES.map((id) => (
        <button
          key={id}
          type="button"
          lang={id}
          aria-label={id === "vi" ? "Tiếng Việt" : "English"}
          aria-pressed={language === id}
          onClick={() => setLanguage(id)}
          className="h-11 min-w-9 cursor-pointer rounded-lg text-sm font-semibold uppercase hover:text-accent aria-pressed:bg-accent/10 aria-pressed:text-accent md:min-w-11"
        >
          {id}
        </button>
      ))}
    </div>
  );
}

function Shell() {
  const { common } = useText();
  const banks = useBanks();
  const [mode, setMode] = useState<"create" | "check">("create");
  return (
    <div className={mode === "create" ? "relative flex h-dvh min-h-136 flex-col overflow-hidden" : ""}>
      <header className="flex items-center justify-between gap-2 border-b border-ink/15 bg-paper/95 px-3 py-1 md:px-4 md:py-2">
        <h1 className="dot-brand text-2xl leading-none text-accent md:text-4xl">VietQR Studio</h1>
        <div className="flex items-center gap-1 md:gap-3">
          <nav aria-label={common.modes} className="flex gap-1">
            {(["create", "check"] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold whitespace-nowrap hover:text-accent aria-pressed:bg-accent aria-pressed:text-white md:px-3 md:text-base"
              >
                {id === "create" ? common.createMode : common.checkMode}
              </button>
            ))}
          </nav>
          <LanguageSwitch />
        </div>
      </header>
      {/* Stays mounted so switching modes does not clear the work. */}
      <main hidden={mode !== "create"} className={mode === "create" ? "min-h-0 flex-1" : ""}>
        <Editor banks={banks} isActive={mode === "create"} />
      </main>
      {mode === "check" && (
        <main className="px-4 py-6">
          <CheckImage banks={banks} />
        </main>
      )}
    </div>
  );
}
