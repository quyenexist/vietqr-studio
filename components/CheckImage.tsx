import { useEffect, useRef, useState } from "react";
import { bankNameByBin, type Bank } from "@/lib/banks";
import { ERROR_MESSAGES } from "@/lib/messages";
import type { InspectOutcome } from "@/lib/scan-types";
import { inspectImage } from "@/lib/scanner";
import { BankLogo } from "./BankPicker";
import { Section, UploadButton } from "./controls";
import { DotIcon } from "./DotIcon";
import { formatAmount } from "./InfoPanel";

type State =
  | { kind: "idle" }
  | { kind: "loading"; url: string }
  | { kind: "unreadable" }
  | { kind: "done"; url: string; outcome: InspectOutcome };

export function CheckImage({ banks }: { banks: Bank[] }) {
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
      <Section icon="search" title="Kiểm tra mã có sẵn">
        <p className="text-muted">
          Chọn hoặc thả ảnh có mã QR vào đây để xem mã chuyển tiền cho tài khoản nào. Ảnh không rời khỏi máy bạn.
        </p>
        <UploadButton label={url ? "Chọn ảnh khác" : "Chọn ảnh có mã QR"} onFile={check} />
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- local upload, never leaves the browser
          <img src={url} alt="Ảnh bạn đã chọn" className="mx-auto h-64 max-w-full rounded-xl object-contain" />
        )}
        <div role="status" className="min-h-40">
          {state.kind === "loading" && (
            <p className="flex items-center gap-2 text-muted">
              <DotIcon name="loading" className="size-7 text-accent" />
              Đang đọc mã…
            </p>
          )}
          {state.kind === "unreadable" && (
            <p className="text-red-700">Không mở được ảnh này. Hãy thử ảnh JPG hoặc PNG.</p>
          )}
          {state.kind === "done" && <Result outcome={state.outcome} banks={banks} />}
        </div>
      </Section>
    </div>
  );
}

function Result({ outcome, banks }: { outcome: InspectOutcome; banks: Bank[] }) {
  if (!outcome.ok) {
    return (
      <div className="grid gap-1">
        <p className="flex items-start gap-2 text-red-700">
          <DotIcon name="cross" className="size-6" />
          {/* This view has nothing to edit, so the shared "adjust it" advice does not fit. */}
          {outcome.code === "QR_DAMAGED"
            ? "Thấy mã QR nhưng không đọc được. Hãy chọn ảnh rõ hơn."
            : ERROR_MESSAGES[outcome.code]}
        </p>
        <p className="font-mono text-xs text-muted">Mã lỗi: {outcome.code}</p>
      </div>
    );
  }
  const { bin, account, amount, note } = outcome.info;
  const bank = banks.find((item) => item.bin === bin);
  const rows = [
    ["Ngân hàng", bankNameByBin(banks, bin) ?? `Không rõ (mã ${bin})`],
    ["Số tài khoản", account],
    ["Số tiền", amount ? `${formatAmount(String(amount))} đ` : "Người chuyển tự nhập"],
    ["Nội dung", note ?? "Không có"],
  ];
  return (
    <div className="grid gap-3">
      <p className="dot-title flex items-center gap-2 text-green-800">
        <DotIcon name="check" animated />
        Mã VietQR hợp lệ
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="flex items-center gap-2 font-semibold break-all">
              {label === "Ngân hàng" && bank && <BankLogo bank={bank} />}
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted">App không biết tên chủ tài khoản. Hãy xem tên trong app ngân hàng trước khi chuyển.</p>
    </div>
  );
}
