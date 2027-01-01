const ICONS = {
  info: ["#######", "#.....#", "#######", "#.....#", "#.##..#", "#.....#", "#######"],
  style: [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."],
  color: ["...#...", "..###..", "..###..", ".#####.", "#######", "#####.#", ".#####."],
  image: ["#######", "#.....#", "#.#...#", "#...#.#", "#.#####", "#######", "......."],
  save: ["...#...", "...#...", ".#.#.#.", "..###..", "...#...", "#.....#", "#######"],
  check: [".......", "......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."],
  warn: ["...#...", "..#.#..", "..#.#..", ".#.#.#.", ".#...#.", "#..#..#", "#######"],
  cross: ["#.....#", "##...##", ".##.##.", "..###..", ".##.##.", "##...##", "#.....#"],
  search: [".###...", "#...#..", "#...#..", "#...#..", ".####..", "....##.", ".....##"],
  loading: ["..###..", ".#...#.", "#.....#", "#.....#", "#.....#", ".#...#.", "..###.."],
} as const;

export type DotIconName = keyof typeof ICONS;

interface DotIconProps {
  name: DotIconName;
  className?: string;
  /** Reveals dots from left to right once. */
  animated?: boolean;
}

export function DotIcon({ name, className = "size-6", animated = false }: DotIconProps) {
  const isLoading = name === "loading";
  const dots = ICONS[name].flatMap((row, y) =>
    [...row].flatMap((cell, x) => (cell === "#" ? [{ x, y }] : [])),
  );
  return (
    <svg viewBox="0 0 70 70" className={`shrink-0 ${className}`} fill="currentColor" aria-hidden="true">
      {dots.map(({ x, y }) => {
        const turn = (Math.atan2(y - 3, x - 3) + Math.PI) / (2 * Math.PI);
        const delay = isLoading ? turn * 0.9 - 0.9 : x * 0.05;
        return (
          <circle
            key={`${x}-${y}`}
            cx={x * 10 + 5}
            cy={y * 10 + 5}
            r={4.3}
            className={isLoading ? "dot-pulse" : animated ? "dot-in" : undefined}
            style={isLoading || animated ? { animationDelay: `${delay.toFixed(2)}s` } : undefined}
          />
        );
      })}
    </svg>
  );
}
