import type { LayerId } from "@/lib/regions";
import type { DotIconName } from "./DotIcon";

export type ToolId = "select" | "area" | "brush" | "eraser" | "move";

export const TOOLS: { id: ToolId; label: string; icon: DotIconName; hint: string }[] = [
  { id: "select", label: "Chọn", icon: "pointer", hint: "Bấm vào một phần của mã để chọn" },
  { id: "area", label: "Khoanh", icon: "area", hint: "Kéo để khoanh vùng cần tô" },
  { id: "brush", label: "Cọ", icon: "brush", hint: "Kéo trên mã để tô màu đang chọn" },
  { id: "eraser", label: "Tẩy", icon: "eraser", hint: "Kéo trên mã để trả về màu của lớp" },
  { id: "move", label: "Dời", icon: "move", hint: "Kéo để di chuyển" },
];

export const LAYER_LABELS: Record<LayerId, string> = {
  caption: "Chữ dưới mã",
  image: "Logo",
  eyeBall: "Lõi mắt",
  eyeFrame: "Viền mắt",
  smallEye: "Mắt phụ",
  dots: "Chấm",
  decoration: "Khung trang trí",
  background: "Nền",
};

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
