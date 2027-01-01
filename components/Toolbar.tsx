import { DotIcon, type DotIconName } from "./DotIcon";
import { useText } from "./language";
import { TOOLS, type ToolId } from "./tools";

interface IconButtonProps {
  label: string;
  icon: DotIconName;
  disabled: boolean;
  onClick: () => void;
}

function IconButton({ label, icon, disabled, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:text-accent disabled:cursor-not-allowed disabled:opacity-35"
    >
      <DotIcon name={icon} className="size-5" />
    </button>
  );
}

interface ToolbarProps {
  tool: ToolId;
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  onTool: (tool: ToolId) => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoom: (zoom: number) => void;
}

export function Toolbar({ tool, zoom, canUndo, canRedo, onTool, onUndo, onRedo, onZoom }: ToolbarProps) {
  const { tools, view } = useText();
  return (
    <div className="flex items-center justify-between gap-1">
      <div role="group" aria-label={tools.group} className="flex min-w-0 gap-0.5">
        {TOOLS.map(({ id, icon }) => (
          <button
            key={id}
            type="button"
            title={tools[id].hint}
            aria-pressed={tool === id}
            onClick={() => onTool(id)}
            className="grid h-12 min-w-11 cursor-pointer place-items-center content-center gap-0.5 rounded-lg px-1 text-xs font-semibold hover:text-accent aria-pressed:bg-accent aria-pressed:text-white lg:min-w-14"
          >
            <DotIcon name={icon} className="size-5" />
            {tools[id].label}
          </button>
        ))}
      </div>
      <div className="flex items-center">
        <IconButton label={view.undo} icon="undo" disabled={!canUndo} onClick={onUndo} />
        <IconButton label={view.redo} icon="redo" disabled={!canRedo} onClick={onRedo} />
        <div className="hidden items-center lg:flex">
          <button
            type="button"
            aria-label={view.zoomOut}
            disabled={zoom <= 1}
            onClick={() => onZoom(zoom / 1.5)}
            className="size-11 cursor-pointer rounded-lg text-xl hover:text-accent disabled:cursor-not-allowed disabled:opacity-35"
          >
            −
          </button>
          <button
            type="button"
            title={view.fit}
            onClick={() => onZoom(1)}
            className="h-11 w-14 cursor-pointer rounded-lg text-sm tabular-nums hover:text-accent"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label={view.zoomIn}
            disabled={zoom >= 8}
            onClick={() => onZoom(zoom * 1.5)}
            className="size-11 cursor-pointer rounded-lg text-xl hover:text-accent disabled:cursor-not-allowed disabled:opacity-35"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
