import type { Bank } from "@/lib/banks";
import { isValidAccount, MAX_ACCOUNT_LENGTH, MAX_AMOUNT_DIGITS, MAX_NOTE_LENGTH, toPlainNote } from "@/lib/vietqr";
import { Field, Section, Toggle } from "./controls";

export interface TransferForm {
  bankCode: string;
  account: string;
  /** Digits only. */
  amount: string;
  note: string;
}

export interface CaptionForm {
  enabled: boolean;
  name: string;
  showName: boolean;
  showAccount: boolean;
  showBank: boolean;
  showAmount: boolean;
}

export const formatAmount = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, ".");

interface InfoPanelProps {
  banks: Bank[];
  form: TransferForm;
  caption: CaptionForm;
  onFormChange: (change: Partial<TransferForm>) => void;
  onCaptionChange: (change: Partial<CaptionForm>) => void;
}

export function InfoPanel({ banks, form, caption, onFormChange, onCaptionChange }: InfoPanelProps) {
  const plainNote = toPlainNote(form.note);
  const isAccountInvalid = form.account !== "" && !isValidAccount(form.account);
  return (
    <Section icon="info" title="Thông tin">
      <Field label="Ngân hàng">
        {(props) => (
          <select
            {...props}
            className="field"
            value={form.bankCode}
            onChange={(event) => onFormChange({ bankCode: event.target.value })}
          >
            <option value="">Chọn ngân hàng</option>
            {banks.map((bank) => (
              <option key={bank.code} value={bank.code}>
                {bank.shortName} – {bank.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="Số tài khoản"
        error={isAccountInvalid ? `Chỉ gồm chữ và số, tối đa ${MAX_ACCOUNT_LENGTH} ký tự.` : undefined}
        hint="App không kiểm tra được tên chủ tài khoản. Hãy quét thử và xem tên hiện ra."
      >
        {(props) => (
          <input
            {...props}
            className="field"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={form.account}
            onChange={(event) => onFormChange({ account: event.target.value.replace(/[\s.-]/g, "") })}
          />
        )}
      </Field>
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Số tiền (không bắt buộc)">
          {(props) => (
            <input
              {...props}
              className="field"
              inputMode="numeric"
              autoComplete="off"
              placeholder="150.000"
              value={formatAmount(form.amount)}
              onChange={(event) =>
                onFormChange({
                  amount: event.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_AMOUNT_DIGITS),
                })
              }
            />
          )}
        </Field>
        <Field
          label="Nội dung (không bắt buộc)"
          hint={
            plainNote && plainNote !== form.note
              ? `Trong mã: ${plainNote}`
              : `Tối đa ${MAX_NOTE_LENGTH} ký tự, tự bỏ dấu.`
          }
        >
          {(props) => (
            <input
              {...props}
              className="field"
              autoComplete="off"
              value={form.note}
              onChange={(event) => onFormChange({ note: event.target.value })}
            />
          )}
        </Field>
      </div>

      <div className="border-t border-ink/15 pt-2">
        <Toggle
          label="In thông tin dưới mã"
          checked={caption.enabled}
          onChange={(enabled) => onCaptionChange({ enabled })}
        />
        {caption.enabled && (
          <div className="mt-2 grid gap-2">
            <Field label="Tên chủ tài khoản" hint="Chỉ là chữ trên ảnh, không nằm trong mã.">
              {(props) => (
                <input
                  {...props}
                  className="field"
                  autoComplete="off"
                  maxLength={50}
                  value={caption.name}
                  onChange={(event) => onCaptionChange({ name: event.target.value })}
                />
              )}
            </Field>
            <div className="grid grid-cols-2">
              <Toggle label="Tên" checked={caption.showName} onChange={(showName) => onCaptionChange({ showName })} />
              <Toggle
                label="Số tài khoản"
                checked={caption.showAccount}
                onChange={(showAccount) => onCaptionChange({ showAccount })}
              />
              <Toggle
                label="Ngân hàng"
                checked={caption.showBank}
                onChange={(showBank) => onCaptionChange({ showBank })}
              />
              <Toggle
                label="Số tiền"
                checked={caption.showAmount}
                onChange={(showAmount) => onCaptionChange({ showAmount })}
              />
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
