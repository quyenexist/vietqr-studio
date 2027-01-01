import type { Bank } from "@/lib/banks";
import { isValidAccount, MAX_ACCOUNT_LENGTH, MAX_AMOUNT_DIGITS, MAX_NOTE_LENGTH, toPlainNote } from "@/lib/vietqr";
import { BankPicker } from "./BankPicker";
import { Field, Section, Toggle } from "./controls";
import { useText } from "./language";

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
  const { info: text } = useText();
  const plainNote = toPlainNote(form.note);
  const isAccountInvalid = form.account !== "" && !isValidAccount(form.account);
  return (
    <Section icon="info" title={text.title}>
      <BankPicker banks={banks} value={form.bankCode} onChange={(bankCode) => onFormChange({ bankCode })} />
      <Field
        label={text.account}
        error={isAccountInvalid ? text.accountError(MAX_ACCOUNT_LENGTH) : undefined}
        hint={text.accountHint}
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
      <div className="grid gap-4">
        <Field label={text.amount}>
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
          label={text.note}
          hint={
            plainNote && plainNote !== form.note
              ? text.noteInCode(plainNote)
              : text.noteHint(MAX_NOTE_LENGTH)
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
          label={text.caption}
          checked={caption.enabled}
          onChange={(enabled) => onCaptionChange({ enabled })}
        />
        {caption.enabled && (
          <div className="mt-2 grid gap-2">
            <Field label={text.ownerName} hint={text.ownerNameHint}>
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
              <Toggle label={text.showName} checked={caption.showName} onChange={(showName) => onCaptionChange({ showName })} />
              <Toggle
                label={text.account}
                checked={caption.showAccount}
                onChange={(showAccount) => onCaptionChange({ showAccount })}
              />
              <Toggle
                label={text.bank}
                checked={caption.showBank}
                onChange={(showBank) => onCaptionChange({ showBank })}
              />
              <Toggle
                label={text.showAmount}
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
