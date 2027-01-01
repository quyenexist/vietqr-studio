"use client";

import { useEffect, useState } from "react";
import { bankSnapshot, type Bank, type BankList } from "@/lib/banks";
import { CheckImage } from "./CheckImage";
import { Editor } from "./Editor";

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
  const banks = useBanks();
  const [mode, setMode] = useState<"create" | "check">("create");
  return (
    <div className={mode === "create" ? "relative flex h-dvh min-h-136 flex-col overflow-hidden" : ""}>
      <header className="flex items-center justify-between gap-2 border-b border-ink/15 bg-paper/95 px-3 py-1 md:px-4 md:py-2">
        <h1 className="dot-brand text-2xl leading-none text-accent md:text-4xl">VietQR Studio</h1>
        <nav aria-label="Chế độ" className="flex gap-1">
          {(["create", "check"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold whitespace-nowrap hover:text-accent aria-pressed:bg-accent aria-pressed:text-white md:px-3 md:text-base"
            >
              {id === "create" ? "Tạo mã" : "Kiểm tra mã"}
            </button>
          ))}
        </nav>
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
