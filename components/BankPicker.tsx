import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { bankLogo, filterBanks, type Bank } from "@/lib/banks";
import { DotIcon } from "./DotIcon";
import { useText } from "./language";

export function BankLogo({ bank }: { bank: Bank }) {
  const src = bankLogo(bank);
  return (
    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-ink/10 bg-white">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- already a small WebP
        <img src={src} alt="" width={32} height={32} loading="lazy" className="size-8 object-contain" />
      ) : (
        <span aria-hidden="true" className="font-semibold text-muted">
          {bank.shortName[0]}
        </span>
      )}
    </span>
  );
}

interface BankPickerProps {
  banks: Bank[];
  value: string;
  onChange: (code: string) => void;
}

/** A dialog rather than a dropdown: it is not cut off by the scrolling panel and fits phones. */
export function BankPicker({ banks, value, onChange }: BankPickerProps) {
  const { info, bankPicker: text } = useText();
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const selected = banks.find(({ code }) => code === value);
  return (
    <div className="grid min-w-0 gap-1">
      <span id={`${id}-label`} className="font-semibold">
        {info.bank}
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setIsOpen(true)}
        className="field flex! cursor-pointer items-center gap-3 py-1! text-left"
      >
        {selected && <BankLogo bank={selected} />}
        <span id={`${id}-value`} className={`min-w-0 flex-1 truncate ${selected ? "font-semibold" : "text-muted"}`}>
          {selected?.shortName ?? text.choose}
        </span>
        <span aria-hidden="true">▾</span>
      </button>
      {isOpen && (
        <BankDialog
          banks={banks}
          value={value}
          onClose={() => setIsOpen(false)}
          onPick={(code) => {
            onChange(code);
            setIsOpen(false);
          }}
        />
      )}
    </div>
  );
}

interface BankDialogProps {
  banks: Bank[];
  value: string;
  onPick: (code: string) => void;
  onClose: () => void;
}

function BankDialog({ banks, value, onPick, onClose }: BankDialogProps) {
  const { info, bankPicker: text } = useText();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() => Math.max(0, banks.findIndex(({ code }) => code === value)));
  const results = filterBanks(banks, query);
  const activeBank = results[active];

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, query]);

  // Closing while still mounted lets the browser return focus to the button.
  const close = () => {
    dialog.current?.close();
    onClose();
  };
  const pick = (code: string) => {
    dialog.current?.close();
    onPick(code);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const last = results.length - 1;
    const targets: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
    };
    if (event.key in targets) {
      event.preventDefault();
      setActive(targets[event.key]);
    } else if (event.key === "Enter" && activeBank) {
      event.preventDefault();
      pick(activeBank.code);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label={text.choose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        // The dialog itself is only hit outside its content, on the backdrop.
        if (event.target === event.currentTarget) close();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-paper text-ink backdrop:bg-ink/50 md:m-auto md:h-[min(40rem,85dvh)] md:w-120 md:rounded-2xl"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-ink/15 p-3">
          <input
            role="combobox"
            aria-label={text.search}
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={activeBank ? `${id}-${activeBank.code}` : undefined}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder={text.placeholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={handleKeyDown}
            className="field"
          />
          <button
            type="button"
            aria-label={text.close}
            onClick={close}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:text-accent"
          >
            <DotIcon name="cross" className="size-5" />
          </button>
        </div>
        <ul id={`${id}-list`} role="listbox" aria-label={info.bank} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {results.map((bank, i) => (
            <li
              key={bank.code}
              id={`${id}-${bank.code}`}
              role="option"
              aria-selected={i === active}
              onClick={() => pick(bank.code)}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-2 py-1 hover:bg-accent/5 aria-selected:bg-accent/10"
            >
              <BankLogo bank={bank} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{bank.shortName}</span>
                <span className="block truncate text-sm text-muted">{bank.name}</span>
              </span>
              {bank.code === value && <DotIcon name="check" className="size-5 text-accent" />}
            </li>
          ))}
        </ul>
        <p role="status" className="px-4 pb-3 text-sm text-muted">
          {results.length === 0 ? text.none : text.count(results.length)}
        </p>
      </div>
    </dialog>
  );
}
