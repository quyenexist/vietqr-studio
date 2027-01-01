import type { Selection } from "@/lib/regions";
import { useText } from "./language";
import type { ToolId } from "./tools";

/** Dark enough to scan on a light background, followed by light tones for backgrounds. */
const SWATCHES = [
  "#111111",
  "#2c3e50",
  "#0004a6",
  "#1a5fb4",
  "#1e4a3d",
  "#1f7a3a",
  "#85184a",
  "#5b1a75",
  "#b01c2e",
  "#9c2c10",
  "#6b4226",
  "#ffffff",
  "#f8f9e7",
  "#ffdbe8",
  "#daf0dc",
  "#dceaff",
  "#ffe8a6",
];

/** Radius in modules. */
export const BRUSH_SIZES = [0.5, 1.5, 3];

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
  const { colorBar: text, swatches } = useText();
  const isBlocked = selection?.layer === "image" || tool === "eraser";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      <div className="flex h-11 items-center gap-2 overflow-x-auto">
        <Context {...props} />
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto py-1" role="group" aria-label={text.group}>
        <label
          className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 border-ink/40"
          title={text.pick}
          style={{ background: color }}
        >
          <span className="sr-only">{text.current}</span>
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
            key={swatch}
            type="button"
            title={swatches[swatch]}
            aria-label={text.color(swatches[swatch])}
            aria-pressed={swatch === color}
            disabled={isBlocked}
            onClick={() => onColor(swatch)}
            className="size-9 shrink-0 cursor-pointer rounded-md border border-ink/30 disabled:cursor-not-allowed disabled:opacity-35 aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-accent pointer-coarse:size-11"
            style={{ background: swatch }}
          />
        ))}
      </div>
    </div>
  );
}

function Context(props: ColorBarProps) {
  const { tool, selection, brushRadius, hasOwnColor, onWhole, onBrushRadius, onClearColor, onDeselect, onEditImage } =
    props;
  const { colorBar: text, layers, tools } = useText();
  if (tool === "brush" || tool === "eraser") {
    return (
      <div role="group" aria-label={text.brushSize} className="flex items-center gap-1">
        <span className="text-sm text-muted">{text.brushSize}</span>
        {BRUSH_SIZES.map((radius, i) => (
          <button
            key={radius}
            type="button"
            aria-pressed={brushRadius === radius}
            onClick={() => onBrushRadius(radius)}
            className={segment}
          >
            {text.brushSizes[i]}
          </button>
        ))}
      </div>
    );
  }
  if (!selection) {
    return <p className="truncate text-sm text-muted">{tools[tool].hint}</p>;
  }

  const isArea = selection.layer === "area";
  const canNarrow = !isArea && selection.keys.length > 0;
  return (
    <>
      <span className="text-sm font-semibold whitespace-nowrap">
        {selection.layer === "area" ? text.area(selection.keys.length) : layers[selection.layer]}
      </span>
      {canNarrow && (
        <div role="group" aria-label={text.scope} className="flex rounded-lg border border-ink/15 bg-white">
          <button type="button" aria-pressed={selection.whole} onClick={() => onWhole(true)} className={segment}>
            {text.wholeLayer}
          </button>
          <button type="button" aria-pressed={!selection.whole} onClick={() => onWhole(false)} className={segment}>
            {selection.layer === "dots" ? text.thisDot : text.thisEye}
          </button>
        </div>
      )}
      {selection.layer === "image" && (
        <button type="button" onClick={onEditImage} className={segment}>
          {text.changeLogo}
        </button>
      )}
      {hasOwnColor && (
        <button type="button" onClick={onClearColor} className={segment}>
          {text.clearColor}
        </button>
      )}
      <button type="button" onClick={onDeselect} className={`${segment} ml-auto`}>
        {text.deselect}
      </button>
    </>
  );
}
