import { useEffect, useRef, useState } from "react";
import { bankNameByBin, type Bank } from "@/lib/banks";
import type { InspectOutcome } from "@/lib/scan-types";
import { inspectImage } from "@/lib/scanner";
import { BankLogo } from "./BankPicker";
import { Section, UploadButton } from "./controls";
import { DotIcon } from "./DotIcon";
import { formatAmount } from "./InfoPanel";
import { useText } from "./language";

type State =
  | { kind: "idle" }
  | { kind: "loading"; url: string }
  | { kind: "unreadable" }
  | { kind: "done"; url: string; outcome: InspectOutcome };

export function CheckImage({ banks }: { banks: Bank[] }) {
  const { check: text, common } = useText();
  const [state, setState] = useState<State>({ kind: "idle" });
  const latest = useRef(0);
  const url = "url" in state ? state.url : null;

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const check = async (file: File) => {
    const run = ++latest.current;
    const preview = URL.createObjectURL(file);
    setState({ kind: "loading", url: preview });
    try {
      const outcome = await inspectImage(file);
      if (run === latest.current) setState({ kind: "done", url: preview, outcome });
    } catch (error) {
      console.error("Reading the image failed", error);
      if (run === latest.current) setState({ kind: "unreadable" });
    }
  };

  return (
    <div
      className="mx-auto max-w-2xl"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) void check(file);
      }}
    >
      <Section icon="search" title={text.title}>
        <p className="text-muted">
          {text.intro}
        </p>
        <UploadButton label={url ? text.another : text.choose} onFile={check} />
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- local upload, never leaves the browser
          <img src={url} alt={text.chosen} className="mx-auto h-64 max-w-full rounded-xl object-contain" />
        )}
        <div role="status" className="min-h-40">
          {state.kind === "loading" && (
            <p className="flex items-center gap-2 text-muted">
              <DotIcon name="loading" className="size-7 text-accent" />
              {text.loading}
            </p>
          )}
          {state.kind === "unreadable" && (
            <p className="text-red-700">{common.unreadableImage}</p>
          )}
          {state.kind === "done" && <Result outcome={state.outcome} banks={banks} />}
        </div>
      </Section>
    </div>
  );
}

function Result({ outcome, banks }: { outcome: InspectOutcome; banks: Bank[] }) {
  const { check: text, errors, info, scan } = useText();
  if (!outcome.ok) {
    return (
      <div className="grid gap-1">
        <p className="flex items-start gap-2 text-red-700">
          <DotIcon name="cross" className="size-6" />
          {/* This view has nothing to edit, so the shared "adjust it" advice does not fit. */}
          {outcome.code === "QR_DAMAGED" ? text.damaged : errors[outcome.code]}
        </p>
        <p className="font-mono text-xs text-muted">{scan.errorCode}: {outcome.code}</p>
      </div>
    );
  }
  const { bin, account, amount, note } = outcome.info;
  const bank = banks.find((item) => item.bin === bin);
  const rows = [
    [info.bank, bankNameByBin(banks, bin) ?? text.unknownBank(bin)],
    [info.account, account],
    [text.amount, amount ? `${formatAmount(String(amount))} đ` : text.anyAmount],
    [text.note, note ?? text.noNote],
  ];
  return (
    <div className="grid gap-3">
      <p className="dot-title flex items-center gap-2 text-green-800">
        <DotIcon name="check" animated />
        {text.valid}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="flex items-center gap-2 font-semibold break-all">
              {label === info.bank && bank && <BankLogo bank={bank} />}
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted">{text.warning}</p>
    </div>
  );
}
