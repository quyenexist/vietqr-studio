import { CONDITION_IDS } from "@/lib/scan-types";
import { DotIcon } from "./DotIcon";
import { useText } from "./language";
import type { Verdict, Verification } from "./useVerifiedOutput";

const LOOKS: Record<Verdict, { icon: "check" | "warn" | "cross"; color: string }> = {
  green: { icon: "check", color: "text-green-800" },
  yellow: { icon: "warn", color: "text-amber-800" },
  red: { icon: "cross", color: "text-red-700" },
};

interface ScanStatusProps {
  verification: Verification;
  isTransparent: boolean;
}

export function ScanStatus({ verification, isTransparent }: ScanStatusProps) {
  return (
    <div role="status" className="grid min-h-12 content-center text-center md:min-h-20 md:justify-items-start md:text-left">
      <StatusBody verification={verification} isTransparent={isTransparent} />
    </div>
  );
}

function StatusBody({ verification, isTransparent }: ScanStatusProps) {
  const { scan: text, conditions, errors } = useText();
  if (verification.kind === "empty") return <p className="text-sm text-muted">{text.empty}</p>;
  if (verification.kind === "pending") {
    return (
      <p className="flex items-center justify-center gap-2 text-muted md:justify-start">
        <DotIcon name="loading" className="size-7 text-accent" />
        {text.pending}
      </p>
    );
  }
  if (verification.kind === "failed") return <p className="text-red-700">{text.failed}</p>;

  const { verdict, outcome, cause } = verification;
  const look = LOOKS[verdict];
  const code = cause ?? outcome.error;
  const failed = CONDITION_IDS.filter((id) => !outcome.passed.includes(id)).map((id) => conditions[id]);
  // "Pick a clearer photo" only makes sense for uploads, not for a code made here.
  const problem = cause ?? (outcome.error === "QR_NOT_FOUND" ? "QR_DAMAGED" : outcome.error);
  return (
    <div className="grid justify-items-center gap-0.5 md:justify-items-start">
      <p className={`dot-title flex items-center gap-2 text-xl! md:text-2xl! ${look.color}`}>
        <DotIcon name={look.icon} className="size-6" animated />
        {text[verdict]}
      </p>
      {verdict === "green" && (
        <p className="text-sm text-muted">
          {isTransparent && `${text.onLight} `}
          {text.advice}
        </p>
      )}
      {verdict === "yellow" && (
        <p className="text-sm">
          {text.hardWhen(failed)} {cause ? errors[cause] : text.tryNext}
        </p>
      )}
      {verdict === "red" && problem && <p className="text-sm">{errors[problem]}</p>}
      {code && (
        <p className="hidden font-mono text-xs text-muted md:block">
          {text.errorCode}: {code}
        </p>
      )}
    </div>
  );
}
