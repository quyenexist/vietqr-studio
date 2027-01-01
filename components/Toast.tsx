import { useEffect } from "react";
import { DotIcon } from "./DotIcon";

const VISIBLE_MS = 3000;

interface ToastProps {
  /** A new object shows the toast again, even with the same text. */
  message: { text: string } | null;
  onDone: () => void;
}

/** A short confirmation that leaves by itself. */
export function Toast({ message, onDone }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, onDone]);
  return (
    <div role="status" className="pointer-events-none absolute inset-x-2 top-3 z-10 flex justify-center">
      {message && (
        <p className="toast flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-lg">
          <DotIcon name="check" className="size-4" />
          {message.text}
        </p>
      )}
    </div>
  );
}
