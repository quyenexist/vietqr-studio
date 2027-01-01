"use client";

import { useEffect, useState } from "react";
import { bankSnapshot, type Bank, type BankList } from "@/lib/banks";
import { CheckImage } from "./CheckImage";
import { DotIcon } from "./DotIcon";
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

/** With two languages one button is enough: it names the language it switches to. */
function LanguageSwitch() {
  const other = useLanguage() === "vi" ? "en" : "vi";
  const label = other === "vi" ? "Tiếng Việt" : "English";
  return (
    <button
      type="button"
      lang={other}
      title={label}
      aria-label={label}
      onClick={() => setLanguage(other)}
      className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-sm text-muted uppercase transition-colors hover:bg-accent/5 hover:text-accent"
    >
      <DotIcon name="globe" className="size-4.5" />
      {other}
    </button>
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
          <nav aria-label={common.modes} className="flex md:gap-2">
            {(["create", "check"] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className="relative min-h-11 cursor-pointer rounded-full px-2 md:px-3 text-sm whitespace-nowrap text-muted transition-colors after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:scale-0 after:rounded-full after:bg-accent after:transition-transform hover:text-accent aria-pressed:font-semibold aria-pressed:text-accent aria-pressed:after:scale-100 md:text-base"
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
