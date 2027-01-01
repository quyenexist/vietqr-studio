/** The style picker shows one group at a time. */
export const STYLE_GROUPS = {
  shapes: ["classic", "dots", "fluid", "rows", "columns", "diamond", "hexagon", "leaf"],
  cute: ["heart", "star", "flower", "clover", "paw", "cat", "fish", "drop"],
  art: ["halftone", "doodle", "gradient", "round", "bubbles", "sparkle", "stitch", "confetti"],
} as const;
export type StyleGroup = keyof typeof STYLE_GROUPS;
export type StyleId = (typeof STYLE_GROUPS)[StyleGroup][number];
export const STYLE_IDS: readonly StyleId[] = Object.values(STYLE_GROUPS).flat();

export interface Colors {
  background: string;
  dots: string;
  /** Second gradient stop; null paints the dots in one colour. */
  dotsEnd: string | null;
  eyeFrame: string;
  eyeBall: string;
  /** Alignment pattern, the small extra eyes. */
  smallEye: string;
  /** Ring of decorative dots around the "round" style. */
  decoration: string;
  /** Text printed under the code. */
  caption: string;
}

export type ColorPart = Exclude<keyof Colors, "dotsEnd">;

export interface Caption {
  name: string;
  account: string;
  bank: string;
  amount: string;
}

export interface Design {
  style: StyleId;
  colors: Colors;
  /** Colours of single parts, keyed as in lib/regions.ts. They win over `colors`. */
  overrides: Record<string, string>;
  transparent: boolean;
  /** Colours follow what is behind the code; see lib/auto-color.ts. */
  autoColor: boolean;
  /** 0.6–1, relative to the style's full dot size. */
  dotScale: number;
  /** Data URL of the picture behind the dots; only "halftone" shows it. */
  picture: string | null;
  /** Data URL of the centre logo; every style but "halftone" shows it. */
  logo: string | null;
  /** Logo width relative to the code width. */
  logoSize: number;
}

const palette = (
  background: string,
  dots: string,
  rest: Partial<Omit<Colors, "background" | "dots">> = {},
): Colors => ({
  background,
  dots,
  dotsEnd: null,
  eyeFrame: dots,
  eyeBall: dots,
  smallEye: dots,
  decoration: dots,
  caption: dots,
  ...rest,
});

export const STYLE_COLORS: Record<StyleId, Colors> = {
  classic: palette("#ffffff", "#111111"),
  dots: palette("#dff3f2", "#0f4c5c"),
  fluid: palette("#dceaff", "#1a3a8f"),
  rows: palette("#fde7d3", "#7a2e0e", { eyeBall: "#b4470b" }),
  columns: palette("#e4ecf5", "#22405f", { eyeBall: "#0b6e8a" }),
  diamond: palette("#e6e4fb", "#35246e", { eyeBall: "#8c1455" }),
  hexagon: palette("#fff0c2", "#5c3a00", { eyeBall: "#9a4a00" }),
  leaf: palette("#daf0dc", "#1e4a3d"),
  heart: palette("#ffdbe8", "#85184a"),
  star: palette("#fff2db", "#1b2a6b", { eyeFrame: "#8a2a0c" }),
  flower: palette("#f3def5", "#5a2346"),
  clover: palette("#e9f5d3", "#25561f"),
  paw: palette("#fbe6dc", "#5d3423", { eyeBall: "#a8324a" }),
  cat: palette("#ffe9c7", "#2f2a3a", { eyeBall: "#9c4a06" }),
  fish: palette("#d5f0f7", "#0b4a6f", { eyeBall: "#b0401c" }),
  drop: palette("#dbeafe", "#123c86"),
  halftone: palette("#ffffff", "#13203a"),
  doodle: palette("#ffe8a6", "#232226"),
  gradient: palette("#ece6ff", "#3f2f9f", { dotsEnd: "#8c1455", eyeBall: "#8c1455", smallEye: "#731a6b" }),
  round: palette("#ffdfcd", "#7d2a0c"),
  bubbles: palette("#e0f7ee", "#0c5a52", { dotsEnd: "#1d3f91", smallEye: "#16506c", eyeBall: "#1d3f91" }),
  sparkle: palette("#f6ecff", "#4a1d7a", { eyeBall: "#8f1d5c" }),
  stitch: palette("#fbf3e6", "#9b1c2e", { eyeBall: "#1f4d3a" }),
  confetti: palette("#fff6d9", "#a01f4f", { dotsEnd: "#274c9b", smallEye: "#3b4590", eyeBall: "#274c9b" }),
};

export type PaletteId = "ink" | "paper" | "plum" | "forest" | "sunset" | "mono";

export const PALETTES: { id: PaletteId; colors: Colors }[] = [
  { id: "ink", colors: palette("#f8f9e7", "#0004a6") },
  { id: "paper", colors: palette("#f8f9e7", "#2c3e50", { eyeFrame: "#b4470b", eyeBall: "#b4470b" }) },
  { id: "plum", colors: palette("#ffdbe8", "#85184a") },
  { id: "forest", colors: palette("#daf0dc", "#1e4a3d") },
  { id: "sunset", colors: palette("#fff0e0", "#9c2c10", { dotsEnd: "#5b1a75", eyeBall: "#5b1a75" }) },
  { id: "mono", colors: palette("#ffffff", "#111111") },
];

export const DEFAULT_LOGO_SIZE = 0.22;
export const LOGO_SIZE_RANGE = { min: 0.12, max: 0.4 };
export const DOT_SCALE_RANGE = { min: 0.5, max: 1 };

export function createDesign(style: StyleId): Design {
  return {
    style,
    colors: STYLE_COLORS[style],
    overrides: {},
    transparent: false,
    autoColor: false,
    dotScale: 1,
    picture: null,
    logo: null,
    logoSize: DEFAULT_LOGO_SIZE,
  };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const MIN_CONTRAST = 3;

/** True when any part needed for scanning is too close to, or lighter than, the background. */
export function hasLowContrast({ colors, overrides, transparent }: Design): boolean {
  const light = transparent ? 1 : luminance(colors.background);
  const needed = [colors.dots, colors.dotsEnd, colors.eyeFrame, colors.eyeBall, colors.smallEye];
  return [...needed, ...Object.values(overrides)].some(
    (color) => color !== null && (light + 0.05) / (luminance(color) + 0.05) < MIN_CONTRAST,
  );
}
