import type { DotIconName } from "./DotIcon";

export type ToolId = "select" | "area" | "brush" | "eraser" | "move";

export const TOOLS: { id: ToolId; icon: DotIconName }[] = [
  { id: "select", icon: "pointer" },
  { id: "area", icon: "area" },
  { id: "brush", icon: "brush" },
  { id: "eraser", icon: "eraser" },
  { id: "move", icon: "move" },
];

export interface View {
  zoom: number;
  /** Offset of the artboard's centre in screen pixels. */
  x: number;
  y: number;
}

export const INITIAL_VIEW: View = { zoom: 1, x: 0, y: 0 };
const ZOOM_RANGE = { min: 1, max: 8 };

/** Zooms while keeping the point at `focus` (relative to the centre) in place. */
export function zoomView(view: View, zoom: number, focus = { x: 0, y: 0 }): View {
  const next = Math.min(ZOOM_RANGE.max, Math.max(ZOOM_RANGE.min, zoom));
  if (next === 1) return INITIAL_VIEW;
  const ratio = next / view.zoom;
  return { zoom: next, x: focus.x - (focus.x - view.x) * ratio, y: focus.y - (focus.y - view.y) * ratio };
}
