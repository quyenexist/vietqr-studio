/** VietQR payload: EMVCo TLV fields plus a CRC16 checksum. */

const NAPAS_AID = "A000000727";

/** EMVCo caps "purpose of transaction" (62-08) at 25 characters. */
export const MAX_NOTE_LENGTH = 25;
export const MAX_ACCOUNT_LENGTH = 19;
export const MAX_AMOUNT_DIGITS = 12;

export interface TransferInfo {
  bin: string;
  account: string;
  /** Whole VND; omit to let the payer type it. */
  amount?: number;
  note?: string;
}

export type ParseResult =
  | { ok: true; info: TransferInfo }
  | { ok: false; code: "NOT_VIETQR" | "CRC_INVALID" };

export function crc16(text: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function field(id: string, value: string): string {
  if (value.length > 99) throw new RangeError(`Field ${id} is longer than 99 characters`);
  return id + String(value.length).padStart(2, "0") + value;
}

/** Drops Vietnamese accents and anything banks may reject in a transfer note. */
export function toPlainNote(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 .,\-_/]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NOTE_LENGTH)
    .trim();
}

export function isValidAccount(account: string): boolean {
  return new RegExp(`^[A-Za-z0-9]{1,${MAX_ACCOUNT_LENGTH}}$`).test(account);
}

export function buildPayload({ bin, account, amount, note }: TransferInfo): string {
  if (!/^\d{6}$/.test(bin)) throw new RangeError("Invalid bank BIN");
  if (!isValidAccount(account)) throw new RangeError("Invalid account number");
  const hasAmount = amount !== undefined && amount > 0;
  if (hasAmount && (!Number.isSafeInteger(amount) || String(amount).length > MAX_AMOUNT_DIGITS)) {
    throw new RangeError("Invalid amount");
  }

  const beneficiary = field("00", bin) + field("01", account);
  const merchant = field("00", NAPAS_AID) + field("01", beneficiary) + field("02", "QRIBFTTA");
  const plainNote = toPlainNote(note ?? "");
  const body =
    field("00", "01") +
    field("01", hasAmount ? "12" : "11") +
    field("38", merchant) +
    field("53", "704") +
    (hasAmount ? field("54", String(amount)) : "") +
    field("58", "VN") +
    (plainNote ? field("62", field("08", plainNote)) : "") +
    "6304";
  return body + crc16(body);
}

function readFields(text: string): Map<string, string> | null {
  const fields = new Map<string, string>();
  let at = 0;
  while (at < text.length) {
    const head = text.slice(at, at + 4);
    if (!/^\d{4}$/.test(head)) return null;
    const end = at + 4 + Number(head.slice(2));
    if (end > text.length) return null;
    fields.set(head.slice(0, 2), text.slice(at + 4, end));
    at = end;
  }
  return fields;
}

export function parsePayload(text: string): ParseResult {
  const payload = text.trim();
  const isTransferCode = payload.startsWith("0002") && payload.includes(NAPAS_AID);
  if (!isTransferCode) return { ok: false, code: "NOT_VIETQR" };
  if (crc16(payload.slice(0, -4)) !== payload.slice(-4).toUpperCase()) {
    return { ok: false, code: "CRC_INVALID" };
  }

  const fields = readFields(payload);
  const merchant = readFields(fields?.get("38") ?? "");
  const beneficiary = readFields(merchant?.get("01") ?? "");
  const bin = beneficiary?.get("00");
  const account = beneficiary?.get("01");
  if (!fields || merchant?.get("00") !== NAPAS_AID || !bin || !account) {
    return { ok: false, code: "NOT_VIETQR" };
  }

  const amount = Number(fields.get("54"));
  const note = readFields(fields.get("62") ?? "")?.get("08");
  return {
    ok: true,
    info: { bin, account, ...(amount > 0 && { amount }), ...(note && { note }) },
  };
}
