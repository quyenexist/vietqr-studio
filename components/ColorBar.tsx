import type { Selection } from "@/lib/regions";
import { LAYER_LABELS, TOOLS, type ToolId } from "./tools";

/** Dark enough to scan on a light background, followed by light tones for backgrounds. */
const SWATCHES = [
  { color: "#111111", label: "Đen" },
  { color: "#2c3e50", label: "Xanh đen" },
  { color: "#0004a6", label: "Xanh mực" },
  { color: "#1a5fb4", label: "Xanh dương" },
  { color: "#1e4a3d", label: "Xanh rừng" },
  { color: "#1f7a3a", label: "Xanh lá" },
  { color: "#85184a", label: "Hồng mận" },
  { color: "#5b1a75", label: "Tím" },
  { color: "#b01c2e", label: "Đỏ" },
  { color: "#9c2c10", label: "Cam đất" },
  { color: "#6b4226", label: "Nâu" },
  { color: "#ffffff", label: "Trắng" },
  { color: "#f8f9e7", label: "Giấy" },
  { color: "#ffdbe8", label: "Hồng nhạt" },
  { color: "#daf0dc", label: "Lá nhạt" },
  { color: "#dceaff", label: "Trời nhạt" },
  { color: "#ffe8a6", label: "Vàng nhạt" },
];

export const BRUSH_SIZES = [
  { radius: 0.5, label: "Nhỏ" },
  { radius: 1.5, label: "Vừa" },
  { radius: 3, label: "To" },
];

const segment =
  "h-9 cursor-pointer rounded-md px-2 text-sm font-semibold whitespace-nowrap hover:text-accent aria-pressed:bg-accent aria-pressed:text-white pointer-coarse:h-11";

interface ColorBarProps {
  tool: ToolId;
  selection: Selection | null;
  color: string;
  brushRadius: number;
  hasOwnColor: boolean;
  onColor: (color: string) => void;
  onWhole: (whole: boolean) => void;
  onBrushRadius: (radius: number) => void;
  onClearColor: () => void;
  onDeselect: () => void;
  onEditImage: () => void;
}

export function ColorBar(props: ColorBarProps) {
  const { tool, selection, color, onColor } = props;
  const isBlocked = selection?.layer === "image" || tool === "eraser";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      <div className="flex h-11 items-center gap-2 overflow-x-auto">
        <Context {...props} />
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto py-1" role="group" aria-label="Màu">
        <label
          className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 border-ink/40"
          title="Chọn màu khác"
          style={{ background: color }}
        >
          <span className="sr-only">Màu đang dùng, bấm để chọn màu khác</span>
          <input
            type="color"
            value={color}
            disabled={isBlocked}
            onChange={(event) => onColor(event.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 grid size-4 place-items-center rounded-tl bg-white text-sm leading-none"
          >
            +
          </span>
        </label>
        {SWATCHES.map((swatch) => (
          <button
            key={swatch.color}
            type="button"
            title={swatch.label}
            aria-label={`Màu ${swatch.label}`}
            aria-pressed={swatch.color === color}
            disabled={isBlocked}
            onClick={() => onColor(swatch.color)}
            className="size-9 shrink-0 cursor-pointer rounded-md border border-ink/30 disabled:cursor-not-allowed disabled:opacity-35 aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-accent pointer-coarse:size-11"
            style={{ background: swatch.color }}
          />
        ))}
      </div>
    </div>
  );
}

function Context(props: ColorBarProps) {
  const { tool, selection, brushRadius, hasOwnColor, onWhole, onBrushRadius, onClearColor, onDeselect, onEditImage } =
    props;
  if (tool === "brush" || tool === "eraser") {
    return (
      <div role="group" aria-label="Cỡ nét" className="flex items-center gap-1">
        <span className="text-sm text-muted">Cỡ nét</span>
        {BRUSH_SIZES.map(({ radius, label }) => (
          <button
            key={radius}
            type="button"
            aria-pressed={brushRadius === radius}
            onClick={() => onBrushRadius(radius)}
            className={segment}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }
  if (!selection) {
    return <p className="truncate text-sm text-muted">{TOOLS.find(({ id }) => id === tool)?.hint}</p>;
  }

  const isArea = selection.layer === "area";
  const canNarrow = !isArea && selection.keys.length > 0;
  return (
    <>
      <span className="text-sm font-semibold whitespace-nowrap">
        {selection.layer === "area" ? `Vùng ${selection.keys.length} phần` : LAYER_LABELS[selection.layer]}
      </span>
      {canNarrow && (
        <div role="group" aria-label="Phạm vi" className="flex rounded-lg border border-ink/15 bg-white">
          <button type="button" aria-pressed={selection.whole} onClick={() => onWhole(true)} className={segment}>
            Cả lớp
          </button>
          <button type="button" aria-pressed={!selection.whole} onClick={() => onWhole(false)} className={segment}>
            {selection.layer === "dots" ? "Chấm này" : "Mắt này"}
          </button>
        </div>
      )}
      {selection.layer === "image" && (
        <button type="button" onClick={onEditImage} className={segment}>
          Đổi logo
        </button>
      )}
      {hasOwnColor && (
        <button type="button" onClick={onClearColor} className={segment}>
          Bỏ màu riêng
        </button>
      )}
      <button type="button" onClick={onDeselect} className={`${segment} ml-auto`}>
        Bỏ chọn
      </button>
    </>
  );
}
