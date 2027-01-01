import { useEffect, useState } from "react";
import { drawArtwork, findCause, passesAll, scanOutput, type Artwork } from "@/lib/compose";
import { canvasToBlob } from "@/lib/files";
import type { CauseCode, ScanOutcome } from "@/lib/scan-types";
import { cancelScans } from "@/lib/scanner";

export type Verdict = "green" | "yellow" | "red";

interface Verified {
  kind: "done";
  artwork: Artwork;
  verdict: Verdict;
  outcome: ScanOutcome;
  cause: CauseCode | null;
  /** The exact image that was scanned, apart from transparency. */
  blob: Blob;
  /** True when the code just became readable, as opposed to staying readable. */
  isNewPass: boolean;
}

interface Failed {
  kind: "failed";
  artwork: Artwork;
}

export type Verification = Verified | Failed | { kind: "pending" } | { kind: "empty" };

const DEBOUNCE_MS = 300;

function judge(outcome: ScanOutcome): Verdict {
  if (passesAll(outcome)) return "green";
  return outcome.passed.length === 0 || outcome.error === "QR_MISMATCH" ? "red" : "yellow";
}

/** Redraws and rescans on every change. A result only counts for the artwork it was made from. */
export function useVerifiedOutput(artwork: Artwork | null): Verification {
  const [result, setResult] = useState<Verified | Failed | null>(null);

  useEffect(() => {
    if (!artwork) return;
    let isStale = false;
    const verify = async () => {
      try {
        const output = await drawArtwork(artwork);
        if (isStale) return;
        const [blob, outcome] = await Promise.all([
          canvasToBlob(output.canvas),
          scanOutput(output, artwork.payload),
        ]);
        if (isStale) return;
        const verdict = judge(outcome);
        const show = (cause: CauseCode | null) =>
          setResult((previous) => ({
            kind: "done",
            artwork,
            verdict,
            outcome,
            cause,
            blob,
            isNewPass: verdict === "green" && !(previous?.kind === "done" && previous.verdict === "green"),
          }));
        show(null);
        if (verdict === "green") return;
        const cause = await findCause(artwork, () => isStale);
        if (!isStale && cause) show(cause);
      } catch (error) {
        if (isStale) return;
        console.error("Checking the code failed", error);
        setResult({ kind: "failed", artwork });
      }
    };
    const timer = setTimeout(verify, DEBOUNCE_MS);
    return () => {
      isStale = true;
      clearTimeout(timer);
      cancelScans();
    };
  }, [artwork]);

  if (!artwork) return { kind: "empty" };
  return result?.artwork === artwork ? result : { kind: "pending" };
}
