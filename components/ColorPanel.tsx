import { hasLowContrast, PALETTES, STYLES, type ColorPart, type Colors, type Design } from "@/lib/design";
import { Section, Toggle } from "./controls";
import { DotIcon } from "./DotIcon";

const PARTS: { part: ColorPart; label: string }[] = [
  { part: "background", label: "Nền" },
  { part: "dots", label: "Chấm" },
  { part: "eyeFrame", label: "Viền mắt" },
  { part: "eyeBall", label: "Lõi mắt" },
  { part: "smallEye", label: "Mắt phụ" },
  { part: "decoration", label: "Khung trang trí" },
];

interface ColorInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorInput({ label, value, onChange }: ColorInputProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="size-11 shrink-0 cursor-pointer rounded-lg border border-ink/30 bg-white p-1"
      />
      <span>{label}</span>
    </label>
  );
}

interface ColorPanelProps {
  design: Design;
  onChange: (change: Partial<Design>) => void;
}

export function ColorPanel({ design, onChange }: ColorPanelProps) {
  const { colors } = design;
  const setColors = (change: Partial<Colors>) => onChange({ colors: { ...colors, ...change } });
  const parts = PARTS.filter(({ part }) => part !== "decoration" || design.style === "round");
  return (
    <Section icon="color" title="Màu">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Bảng màu sẵn">
        {PALETTES.map((palette) => (
          <button
            key={palette.label}
            type="button"
            title={palette.label}
            aria-label={`Bảng màu ${palette.label}`}
            onClick={() => onChange({ colors: palette.colors })}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-ink/30"
            style={{ background: palette.colors.background }}
          >
            <span
              className="size-5 rounded-full"
              style={{
                background: `linear-gradient(135deg, ${palette.colors.dots} 50%, ${palette.colors.dotsEnd ?? palette.colors.eyeBall} 50%)`,
              }}
            />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {parts.map(({ part, label }) => (
          <ColorInput key={part} label={label} value={colors[part]} onChange={(value) => setColors({ [part]: value })} />
        ))}
        {colors.dotsEnd !== null && (
          <ColorInput label="Chấm (cuối)" value={colors.dotsEnd} onChange={(dotsEnd) => setColors({ dotsEnd })} />
        )}
      </div>
      <div>
        <Toggle
          label="Chấm chuyển màu"
          checked={colors.dotsEnd !== null}
          onChange={(isOn) => setColors({ dotsEnd: isOn ? colors.eyeBall : null })}
        />
        <Toggle
          label="Nền trong suốt"
          checked={design.transparent}
          onChange={(transparent) => onChange({ transparent })}
        />
      </div>
      {hasLowContrast(design) && (
        <p role="status" className="flex items-start gap-2 text-sm text-amber-800">
          <DotIcon name="warn" className="size-5" />
          Màu mã và màu nền gần giống nhau, hoặc mã sáng hơn nền. Nhiều máy sẽ khó quét.
        </p>
      )}
      <button type="button" className="button" onClick={() => onChange({ colors: STYLES[design.style].colors, transparent: false })}>
        Đặt lại màu
      </button>
    </Section>
  );
}
