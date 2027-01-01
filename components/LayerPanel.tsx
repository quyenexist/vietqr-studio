import { hasLowContrast, PALETTES, STYLES, type Colors, type Design } from "@/lib/design";
import { partKey, type LayerId, type Selection } from "@/lib/regions";
import { Section, Toggle } from "./controls";
import { DotIcon } from "./DotIcon";
import { LAYER_LABELS } from "./tools";

const EYE_NAMES = ["Trái trên", "Phải trên", "Trái dưới"];

interface LayerPanelProps {
  design: Design;
  /** Top to bottom, as they are stacked. */
  layers: LayerId[];
  selection: Selection | null;
  onSelect: (selection: Selection) => void;
  onChange: (change: Partial<Design>) => void;
}

export function LayerPanel({ design, layers, selection, onSelect, onChange }: LayerPanelProps) {
  const { colors, overrides } = design;
  const setColors = (change: Partial<Colors>) => onChange({ colors: { ...colors, ...change } });
  return (
    <Section icon="layers" title="Lớp">
      <ul className="grid gap-1">
        {layers.map((layer) => {
          const isSelected = selection?.layer === layer;
          const isEye = layer === "eyeFrame" || layer === "eyeBall";
          const isHidden = layer === "background" && design.transparent;
          const hasOwnColors = Object.keys(overrides).some((key) => key.startsWith(`${layer}:`));
          return (
            <li key={layer} className="rounded-lg border border-ink/15 bg-white">
              <button
                type="button"
                aria-pressed={isSelected && selection.whole}
                onClick={() => onSelect({ layer, keys: [], whole: true })}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-2 text-left hover:text-accent aria-pressed:bg-accent aria-pressed:text-white"
              >
                {layer === "image" ? (
                  <DotIcon name="image" className="size-6" />
                ) : (
                  <span
                    className={`size-6 shrink-0 rounded border border-ink/30 ${isHidden ? "checkerboard" : ""}`}
                    style={
                      isHidden
                        ? undefined
                        : {
                            background:
                              layer === "dots" && colors.dotsEnd
                                ? `linear-gradient(135deg, ${colors.dots}, ${colors.dotsEnd})`
                                : colors[layer],
                          }
                    }
                  />
                )}
                <span className="font-semibold">{LAYER_LABELS[layer]}</span>
                {hasOwnColors && <span className="ml-auto text-sm">có màu riêng</span>}
                {isHidden && <span className="ml-auto text-sm">trong suốt</span>}
              </button>
              {isEye && isSelected && (
                <div className="grid grid-cols-3 gap-1 p-1">
                  {EYE_NAMES.map((name, i) => {
                    const key = partKey(layer, i);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={!selection.whole && selection.keys.includes(key)}
                        onClick={() => onSelect({ layer, keys: [key], whole: false })}
                        className="min-h-11 cursor-pointer rounded-md text-sm hover:text-accent aria-pressed:bg-accent aria-pressed:text-white"
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {hasLowContrast(design) && (
        <p role="status" className="flex items-start gap-2 text-sm text-amber-800">
          <DotIcon name="warn" className="size-5" />
          Có phần của mã gần giống màu nền hoặc sáng hơn nền. Nhiều máy sẽ khó quét.
        </p>
      )}
      <div>
        <Toggle
          label="Nền trong suốt"
          checked={design.transparent}
          onChange={(transparent) => onChange({ transparent })}
        />
        <Toggle
          label="Chấm chuyển màu"
          checked={colors.dotsEnd !== null}
          onChange={(isOn) => setColors({ dotsEnd: isOn ? colors.eyeBall : null })}
        />
        {colors.dotsEnd !== null && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="color"
              value={colors.dotsEnd}
              onChange={(event) => setColors({ dotsEnd: event.target.value })}
              className="size-11 cursor-pointer rounded-lg border border-ink/30 bg-white p-1"
            />
            Màu cuối của chấm
          </label>
        )}
      </div>
      <div className="grid gap-2 border-t border-ink/15 pt-4">
        <p className="font-semibold">Bảng màu sẵn</p>
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((palette) => (
            <button
              key={palette.label}
              type="button"
              title={palette.label}
              aria-label={`Bảng màu ${palette.label}`}
              onClick={() => onChange({ colors: palette.colors, overrides: {} })}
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
        <button
          type="button"
          className="button"
          onClick={() => onChange({ colors: STYLES[design.style].colors, overrides: {}, transparent: false })}
        >
          Đặt lại màu
        </button>
      </div>
    </Section>
  );
}
