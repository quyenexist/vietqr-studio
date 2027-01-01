import type { TransferInfo } from "./vietqr";

/** Order matters: the results are shown in this order. */
export const CONDITION_IDS = ["original", "small", "blur", "rotated", "jpeg", "dim"] as const;
export type ConditionId = (typeof CONDITION_IDS)[number];

export type ReadErrorCode = "QR_NOT_FOUND" | "QR_DAMAGED" | "QR_MISMATCH";
export type PayloadErrorCode = "NOT_VIETQR" | "CRC_INVALID";
export type CauseCode =
  | "LOGO_TOO_BIG"
  | "LOW_CONTRAST"
  | "DOT_TOO_SMALL"
  | "QR_CROPPED"
  | "BUSY_BACKGROUND";
export type ErrorCode = ReadErrorCode | PayloadErrorCode | CauseCode;

export interface ScanOutcome {
  passed: ConditionId[];
  /** Why the remaining conditions failed; absent when all passed. */
  error?: ReadErrorCode;
}

export type InspectOutcome =
  | { ok: true; info: TransferInfo }
  | { ok: false; code: "QR_NOT_FOUND" | "QR_DAMAGED" | PayloadErrorCode };

/** Drops queued scans with an id below this one. */
export interface CancelRequest {
  type: "cancel";
  before: number;
}

export type WorkerRequest = { id: number; image: ImageBitmap } & (
  | { type: "scan"; payload: string; codePixels: number }
  | { type: "inspect" }
);

export type WorkerResponse = { id: number } & (
  | { type: "scan"; outcome: ScanOutcome }
  | { type: "inspect"; outcome: InspectOutcome }
  | { type: "error"; message: string }
);
