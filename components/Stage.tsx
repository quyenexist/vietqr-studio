import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { PLATE_OPACITY, PLATE_RADIUS, type Photo, type Placement } from "@/lib/compose";
import type { Design } from "@/lib/design";
import type { RenderedQr } from "@/lib/render";
import { SIZE_RANGE } from "./PhotoPanel";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const normalizeAngle = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

interface Point {
  x: number;
  y: number;
}

interface Gesture {
  placement: Placement;
  center: Point;
  distance: number;
  angle: number;
}

function measure(points: Point[]): Omit<Gesture, "placement"> {
  const [a, b = a] = points;
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.hypot(b.x - a.x, b.y - a.y),
    angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
  };
}

interface StageProps {
  rendered: RenderedQr;
  design: Design;
  photo: Photo | null;
  placement: Placement;
  isSample: boolean;
  onPlacementChange: (change: Partial<Placement>) => void;
}

export function Stage({ rendered, design, photo, placement, isSample, onPlacementChange }: StageProps) {
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);

  const ratio = photo ? photo.canvas.width / photo.canvas.height : rendered.width / rendered.height;
  const frame: CSSProperties = {
    width: `min(100%, calc(var(--stage) * ${ratio}))`,
    aspectRatio: ratio,
  };
  const qrImage = (
    // eslint-disable-next-line @next/next/no-img-element -- generated SVG, nothing to optimise
    <img
      src={`data:image/svg+xml,${encodeURIComponent(rendered.svg)}`}
      alt={isSample ? "Mã QR minh hoạ" : "Mã VietQR của bạn"}
      draggable={false}
      className={`relative block size-full select-none ${isSample ? "opacity-35" : ""}`}
    />
  );

  if (!photo) {
    return (
      <div
        className={`mx-auto overflow-hidden rounded-xl border border-ink/15 ${design.transparent ? "checkerboard" : ""}`}
        style={frame}
      >
        {qrImage}
      </div>
    );
  }

  const beginGesture = () => {
    const points = [...pointers.current.values()];
    gesture.current = points.length > 0 ? { placement, ...measure(points) } : null;
  };
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (pointers.current.size >= 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    beginGesture();
  };
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!start || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const now = measure([...pointers.current.values()]);
    const box = event.currentTarget.getBoundingClientRect();
    onPlacementChange({
      x: clamp(start.placement.x + (now.center.x - start.center.x) / box.width, 0, 1),
      y: clamp(start.placement.y + (now.center.y - start.center.y) / box.height, 0, 1),
      ...(pointers.current.size === 2 &&
        start.distance > 0 && {
          size: clamp((start.placement.size * now.distance) / start.distance, SIZE_RANGE.min, SIZE_RANGE.max),
          rotation: normalizeAngle(start.placement.rotation + now.angle - start.angle),
        }),
    });
  };
  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (pointers.current.delete(event.pointerId)) beginGesture();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const { x, y, size, rotation } = placement;
    const step = event.shiftKey ? 0.05 : 0.01;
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
    const change = moves[event.key];
    if (!change || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    onPlacementChange(change);
  };

  const widthShare = (placement.size * Math.min(photo.canvas.width, photo.canvas.height)) / photo.canvas.width;
  const qrRatio = rendered.width / rendered.height;
  return (
    <div
      role="application"
      tabIndex={0}
      aria-label="Ảnh ghép. Phím mũi tên để di chuyển mã, cộng trừ để đổi cỡ, ngoặc vuông để xoay."
      className="relative mx-auto cursor-move touch-none overflow-hidden rounded-xl border border-ink/15 bg-white"
      style={frame}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- local upload, never leaves the browser */}
      <img src={photo.url} alt="" draggable={false} className="block size-full select-none" />
      <div
        className="absolute"
        style={{
          left: `${placement.x * 100}%`,
          top: `${placement.y * 100}%`,
          width: `${widthShare * 100}%`,
          aspectRatio: qrRatio,
          transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)`,
        }}
      >
        {design.transparent && placement.plate && (
          <div
            className="absolute inset-0"
            style={{
              background: design.colors.background,
              opacity: PLATE_OPACITY,
              borderRadius: `${PLATE_RADIUS * 100}% / ${PLATE_RADIUS * qrRatio * 100}%`,
            }}
          />
        )}
        {qrImage}
      </div>
    </div>
  );
}
