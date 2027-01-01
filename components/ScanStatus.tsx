import { ERROR_MESSAGES } from "@/lib/messages";
import { CONDITION_IDS, type ConditionId, type ReadErrorCode } from "@/lib/scan-types";
import { DotIcon } from "./DotIcon";
import type { Verdict, Verification } from "./useVerifiedOutput";

const CONDITION_LABELS: Record<ConditionId, string> = {
  original: "Ảnh gốc",
  small: "Thu nhỏ",
  blur: "Bị mờ",
  rotated: "Xoay nghiêng",
  jpeg: "Nén ảnh",
  dim: "Thiếu sáng",
};

const LOOKS: Record<Verdict, { icon: "check" | "warn" | "cross"; color: string; title: string }> = {
  green: { icon: "check", color: "text-green-800", title: "Quét được, đúng nội dung" },
  yellow: { icon: "warn", color: "text-amber-800", title: "Có máy sẽ khó quét" },
  red: { icon: "cross", color: "text-red-700", title: "Chưa dùng được" },
};

/** "Pick a clearer photo" only makes sense for uploads, not for a code made here. */
const creatorMessage = (code: ReadErrorCode) => ERROR_MESSAGES[code === "QR_NOT_FOUND" ? "QR_DAMAGED" : code];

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
  if (verification.kind === "empty") {
    return <p className="text-sm text-muted">Đây là hình minh hoạ. Nhập ngân hàng và số tài khoản để tạo mã.</p>;
  }
  if (verification.kind === "pending") {
    return (
      <p className="flex items-center justify-center gap-2 text-muted md:justify-start">
        <DotIcon name="loading" className="size-7 text-accent" />
        Đang quét thử…
      </p>
    );
  }
  if (verification.kind === "failed") {
    return (
      <p className="text-red-700">Không kiểm tra được mã trên trình duyệt này. Hãy tải lại trang hoặc đổi trình duyệt.</p>
    );
  }

  const { verdict, outcome, cause } = verification;
  const look = LOOKS[verdict];
  const code = cause ?? outcome.error;
  return (
    <div className="grid justify-items-center gap-0.5 md:justify-items-start">
      <p className={`dot-title flex items-center gap-2 text-xl! md:text-2xl! ${look.color}`}>
        <DotIcon name={look.icon} className="size-6" animated />
        {look.title}
      </p>
      {verdict === "red" && !cause && outcome.error && <p className="text-sm">{creatorMessage(outcome.error)}</p>}
      {cause && <p className="text-sm">{ERROR_MESSAGES[cause]}</p>}
      {verdict === "yellow" && !cause && (
        <p className="text-sm">Hãy thử chấm to hơn, logo nhỏ hơn hoặc màu đậm hơn.</p>
      )}
      {verdict === "green" && (
        <p className="text-sm text-muted">
          {isTransparent ? "Quét được trên nền sáng. " : ""}Hãy quét thử bằng app ngân hàng trước khi gửi.
        </p>
      )}
      {code && <p className="font-mono text-xs text-muted">Mã lỗi: {code}</p>}
      <ul className="hidden flex-wrap gap-x-3 gap-y-1 text-sm md:flex">
        {CONDITION_IDS.map((id) => {
          const isPassed = outcome.passed.includes(id);
          return (
            <li key={id} className={`flex items-center gap-1 ${isPassed ? "text-green-800" : "text-red-700"}`}>
              <DotIcon name={isPassed ? "check" : "cross"} className="size-3.5" />
              {CONDITION_LABELS[id]}
              <span className="sr-only">{isPassed ? "đạt" : "không đạt"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
