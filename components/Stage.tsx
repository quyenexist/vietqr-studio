import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { PLATE_OPACITY, PLATE_RADIUS, type Photo, type Placement } from "@/lib/compose";
import type { Design } from "@/lib/design";
import {
  keysAlong,
  keysInArea,
  selectAt,
  selectionOutline,
  toQrPoint,
  type Point,
  type Selection,
} from "@/lib/regions";
import type { RenderedQr } from "@/lib/render";
import { SIZE_RANGE } from "./PhotoPanel";
import { zoomView, type ToolId, type View } from "./tools";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const normalizeAngle = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;
/** Movement below this many pixels is a tap. */
const TAP_SLOP = 6;

interface Gesture {
  /** Values when the gesture started, so moves never add up rounding errors. */
  placement: Placement;
  view: View;
  center: Point;
  distance: number;
  angle: number;
  isPinch: boolean;
  hasMoved: boolean;
  /** Last brush position, or the fixed corner of an area. */
  from: Point;
  strokeId: number;
}

function measure(points: Point[]): Pick<Gesture, "center" | "distance" | "angle"> {
  const [a, b = a] = points;
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.hypot(b.x - a.x, b.y - a.y),
    angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
  };
}

const rectPath = (a: Point, b: Point) => `M${a.x} ${a.y}H${b.x}V${b.y}H${a.x}z`;

interface StageProps {
  rendered: RenderedQr;
  design: Design;
  photo: Photo | null;
  placement: Placement;
  isSample: boolean;
  tool: ToolId;
  brushRadius: number;
  selection: Selection | null;
  view: View;
  onSelect: (selection: Selection | null) => void;
  /** `strokeId` is the same for every call of one brush stroke. */
  onPaint: (keys: string[], strokeId: number) => void;
  onPlacementChange: (change: Partial<Placement>) => void;
  onViewChange: (update: (view: View) => View) => void;
}

export function Stage(props: StageProps) {
  const { rendered, design, photo, placement, isSample, tool, brushRadius, selection, view } = props;
  const { onSelect, onPaint, onPlacementChange, onViewChange } = props;
  const viewport = useRef<HTMLDivElement>(null);
  const artboard = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const strokes = useRef(0);
  const [area, setArea] = useState<{ from: Point; to: Point } | null>(null);

  // React registers wheel listeners as passive, which would also zoom the page.
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      const focus = {
        x: event.clientX - box.left - box.width / 2,
        y: event.clientY - box.top - box.height / 2,
      };
      onViewChange((current) => zoomView(current, current.zoom * Math.exp(-event.deltaY * 0.01), focus));
    };
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [onViewChange]);

  const toCode = (point: Point): Point => {
    const box = artboard.current?.getBoundingClientRect();
    if (!box) return { x: -1, y: -1 };
    const at = { x: (point.x - box.left) / box.width, y: (point.y - box.top) / box.height };
    return toQrPoint(at, rendered, photo?.canvas ?? null, placement);
  };

  const beginGesture = (hasMoved: boolean) => {
    const points = [...pointers.current.values()];
    if (points.length === 0) {
      gesture.current = null;
      return;
    }
    strokes.current += 1;
    gesture.current = {
      placement,
      view,
      ...measure(points),
      isPinch: points.length === 2,
      hasMoved,
      from: toCode(points[0]),
      strokeId: strokes.current,
    };
  };

  const paintTo = (start: Gesture, to: Point) => {
    onPaint(keysAlong(start.from, to, brushRadius, rendered), start.strokeId);
    start.from = to;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // A second finger turns the gesture into a pinch and drops a half-drawn area.
    if (pointers.current.size === 2) setArea(null);
    beginGesture(pointers.current.size === 2);
  };

  const pinch = (start: Gesture, now: ReturnType<typeof measure>) => {
    const scale = start.distance > 0 ? now.distance / start.distance : 1;
    const box = artboard.current?.getBoundingClientRect();
    if (tool === "move" && photo && box) {
      onPlacementChange({
        x: clamp(start.placement.x + (now.center.x - start.center.x) / box.width, 0, 1),
        y: clamp(start.placement.y + (now.center.y - start.center.y) / box.height, 0, 1),
        size: clamp(start.placement.size * scale, SIZE_RANGE.min, SIZE_RANGE.max),
        rotation: normalizeAngle(start.placement.rotation + now.angle - start.angle),
      });
      return;
    }
    const frame = viewport.current?.getBoundingClientRect();
    if (!frame) return;
    const focus = {
      x: start.center.x - frame.left - frame.width / 2,
      y: start.center.y - frame.top - frame.height / 2,
    };
    onViewChange(() => {
      const zoomed = zoomView(start.view, start.view.zoom * scale, focus);
      if (zoomed.zoom === 1) return zoomed;
      return {
        ...zoomed,
        x: zoomed.x + now.center.x - start.center.x,
        y: zoomed.y + now.center.y - start.center.y,
      };
    });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!start || !pointers.current.has(event.pointerId)) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    const now = measure([...pointers.current.values()]);
    if (start.isPinch) {
      pinch(start, now);
      return;
    }
    const dx = point.x - start.center.x;
    const dy = point.y - start.center.y;
    if (!start.hasMoved && Math.hypot(dx, dy) < TAP_SLOP) return;
    start.hasMoved = true;

    if (tool === "area") {
      setArea({ from: start.from, to: toCode(point) });
    } else if (tool === "brush" || tool === "eraser") {
      paintTo(start, toCode(point));
    } else if (tool === "move" && photo) {
      const box = artboard.current?.getBoundingClientRect();
      if (!box) return;
      onPlacementChange({
        x: clamp(start.placement.x + dx / box.width, 0, 1),
        y: clamp(start.placement.y + dy / box.height, 0, 1),
      });
    } else if (start.view.zoom > 1) {
      onViewChange((current) => ({ ...current, x: start.view.x + dx, y: start.view.y + dy }));
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!pointers.current.delete(event.pointerId) || !start) return;
    const to = toCode({ x: event.clientX, y: event.clientY });
    if (!start.isPinch && !start.hasMoved) {
      if (tool === "brush" || tool === "eraser") paintTo(start, to);
      else if (tool !== "move") onSelect(selectAt(to, rendered));
    } else if (!start.isPinch && area) {
      const keys = keysInArea(area.from, to, rendered);
      onSelect(keys.length > 0 ? { layer: "area", keys, whole: false } : null);
    }
    setArea(null);
    // The finger left over after a pinch must not draw.
    pointers.current.clear();
    gesture.current = null;
  };

  const handlePointerCancel = () => {
    pointers.current.clear();
    gesture.current = null;
    setArea(null);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    const { x, y, size, rotation } = placement;
    const moves: Record<string, Partial<Placement>> = {
      ArrowLeft: { x: clamp(x - step, 0, 1) },
      ArrowRight: { x: clamp(x + step, 0, 1) },
      ArrowUp: { y: clamp(y - step, 0, 1) },
      ArrowDown: { y: clamp(y + step, 0, 1) },
      "+": { size: clamp(size + 0.02, SIZE_RANGE.min, SIZE_RANGE.max) },
      "=": { size: clamp(size + 0.02, SIZE_RANGE.min, SIZE_RANGE.max) },
      "-": { size: clamp(size - 0.02, SIZE_RANGE.min, SIZE_RANGE.max) },
      "[": { rotation: normalizeAngle(rotation - 2) },
      "]": { rotation: normalizeAngle(rotation + 2) },
    };
    const change = photo ? moves[event.key] : undefined;
    if (!change) return;
    event.preventDefault();
    onPlacementChange(change);
  };

  const ratio = photo ? photo.canvas.width / photo.canvas.height : rendered.width / rendered.height;
  const qrRatio = rendered.width / rendered.height;
  const widthShare = photo
    ? (placement.size * Math.min(photo.canvas.width, photo.canvas.height)) / photo.canvas.width
    : 1;
  const codeStyle: CSSProperties = photo
    ? {
        left: `${placement.x * 100}%`,
        top: `${placement.y * 100}%`,
        width: `${widthShare * 100}%`,
        aspectRatio: qrRatio,
        transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)`,
      }
    : { inset: 0 };
  const cursor =
    tool === "move" ? "cursor-move" : tool === "select" ? "cursor-pointer" : "cursor-crosshair";

  return (
    <div
      ref={viewport}
      role="application"
      tabIndex={0}
      aria-label={
        photo
          ? "Khung vẽ. Phím mũi tên để di chuyển mã, cộng trừ để đổi cỡ, ngoặc vuông để xoay. Có thể chọn lớp trong mục Lớp."
          : "Khung vẽ. Có thể chọn lớp trong mục Lớp."
      }
      className={`@container-size relative size-full touch-none overflow-hidden ${cursor}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={handleKeyDown}
    >
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: `min(100cqw - 16px, (100cqh - 16px) * ${ratio})`,
          aspectRatio: ratio,
          transform: `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
        }}
      >
        <div
          ref={artboard}
          className={`relative size-full overflow-hidden shadow-[0_2px_14px_rgba(44,62,80,0.28)] ${photo ? "bg-white" : design.transparent ? "checkerboard" : ""}`}
        >
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- local upload, never leaves the browser
            <img src={photo.url} alt="" draggable={false} className="block size-full select-none" />
          )}
          <div className="absolute" style={codeStyle}>
            {photo && design.transparent && placement.plate && (
              <div
                className="absolute inset-0"
                style={{
                  background: design.colors.background,
                  opacity: PLATE_OPACITY,
                  borderRadius: `${PLATE_RADIUS * 100}% / ${PLATE_RADIUS * qrRatio * 100}%`,
                }}
              />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG, nothing to optimise */}
            <img
              src={`data:image/svg+xml,${encodeURIComponent(rendered.svg)}`}
              alt={isSample ? "Mã QR minh hoạ" : "Mã VietQR của bạn"}
              draggable={false}
              className={`absolute inset-0 block size-full select-none ${isSample ? "opacity-50" : ""}`}
            />
            <svg
              viewBox={`0 0 ${rendered.width} ${rendered.height}`}
              className="pointer-events-none absolute inset-0 size-full"
              aria-hidden="true"
            >
              {selection && <Outline path={selectionOutline(selection, rendered)} />}
              {area && <Outline path={rectPath(area.from, area.to)} />}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Light line under a dashed dark one, so it shows on any colour. */
function Outline({ path }: { path: string }) {
  return (
    <g fill="none">
      <path d={path} stroke="#fff" strokeWidth={3.5} vectorEffect="non-scaling-stroke" />
      <path d={path} stroke="#0004a6" strokeWidth={2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
    </g>
  );
}
