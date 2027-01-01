import { useCallback, useRef, useState } from "react";

interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

const LIMIT = 60;
const MERGE_MS = 700;

/**
 * State with undo and redo. Quick changes that share a tag, such as one slider drag
 * or one brush stroke, become a single step.
 */
export function useHistory<T>(initial: T | (() => T)) {
  const [history, setHistory] = useState<History<T>>(() => ({
    past: [],
    present: initial instanceof Function ? initial() : initial,
    future: [],
  }));
  const last = useRef({ tag: "", at: 0 });

  const change = useCallback((tag: string, update: (present: T) => T) => {
    const now = performance.now();
    const isSameStep = tag === last.current.tag && now - last.current.at < MERGE_MS;
    last.current = { tag, at: now };
    setHistory((current) => {
      const present = update(current.present);
      if (present === current.present) return current;
      const past = isSameStep ? current.past : [...current.past, current.present].slice(-LIMIT);
      return { past, present, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current.tag = "";
    setHistory(({ past, present, future }) =>
      past.length === 0
        ? { past, present, future }
        : { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] },
    );
  }, []);

  const redo = useCallback(() => {
    last.current.tag = "";
    setHistory(({ past, present, future }) =>
      future.length === 0
        ? { past, present, future }
        : { past: [...past, present], present: future[0], future: future.slice(1) },
    );
  }, []);

  return {
    present: history.present,
    change,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
