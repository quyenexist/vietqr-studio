import type { CSSProperties } from "react";

const COLORS = ["#0004a6", "#fb923c", "#dca0a0", "#3a3fd1"];
const BURSTS = [
  { left: 18, top: 24, delay: 0 },
  { left: 80, top: 20, delay: 0.15 },
  { left: 50, top: 50, delay: 0.3 },
];
const RAYS = 12;

/** Plays once when mounted; remount it with a new key to play again. */
export function Fireworks() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {BURSTS.flatMap(({ left, top, delay }, burst) =>
        Array.from({ length: RAYS * 2 }, (_, i) => {
          const angle = (i * 2 * Math.PI) / RAYS;
          const distance = i < RAYS ? 76 : 44;
          const style = {
            left: `${left}%`,
            top: `${top}%`,
            background: COLORS[(i + burst) % COLORS.length],
            animationDelay: `${delay}s`,
            "--dx": `${(Math.cos(angle) * distance).toFixed(1)}px`,
            "--dy": `${(Math.sin(angle) * distance).toFixed(1)}px`,
          } as CSSProperties;
          return <span key={`${burst}-${i}`} className="burst absolute size-2 rounded-full" style={style} />;
        }),
      )}
    </div>
  );
}
