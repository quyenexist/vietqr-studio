import { useEffect, useRef, useState } from "react";
import { DotIcon } from "./DotIcon";
import { useText } from "./language";

interface SaveButtonProps {
  disabled: boolean;
  /** SVG only exists for a code without a photo; otherwise the button saves PNG directly. */
  hasSvg: boolean;
  className: string;
  onPng: () => void;
  onSvg: () => void;
}

export function SaveButton({ disabled, hasSvg, className, onPng, onSvg }: SaveButtonProps) {
  const { save: text } = useText();
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const isMenuOpen = isOpen && hasSvg && !disabled;

  useEffect(() => {
    if (!isMenuOpen) return;
    root.current?.querySelector<HTMLButtonElement>("[data-option]")?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isMenuOpen]);

  const options = [
    { label: "PNG", note: text.pngNote, save: onPng },
    { label: "SVG", note: text.svgNote, save: onSvg },
  ];
  return (
    <div
      ref={root}
      className="relative grid"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isMenuOpen) return;
        event.stopPropagation();
        setIsOpen(false);
        root.current?.querySelector<HTMLButtonElement>("[data-trigger]")?.focus();
      }}
    >
      <button
        type="button"
        data-trigger
        disabled={disabled}
        aria-expanded={hasSvg ? isMenuOpen : undefined}
        onClick={() => (hasSvg ? setIsOpen(!isMenuOpen) : onPng())}
        className={className}
      >
        <DotIcon name="save" className="size-5" />
        <span>
          {text.button}{hasSvg && <span aria-hidden="true"> ▾</span>}
        </span>
      </button>
      {isMenuOpen && (
        <div className="absolute right-0 bottom-full z-20 mb-2 grid w-64 gap-1 rounded-xl border border-ink/20 bg-white p-1 shadow-lg">
          {options.map(({ label, note, save }) => (
            <button
              key={label}
              type="button"
              data-option
              onClick={() => {
                setIsOpen(false);
                save();
              }}
              className="min-h-11 cursor-pointer rounded-lg px-3 py-2 text-left text-ink hover:bg-accent/10"
            >
              <span className="block font-semibold">{label}</span>
              <span className="block text-sm text-muted">{note}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
