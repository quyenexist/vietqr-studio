export const STYLE_IDS = [
  "heart",
  "gradient",
  "leaf",
  "halftone",
  "doodle",
  "logo",
  "star",
  "round",
  "flower",
] as const;
export type StyleId = (typeof STYLE_IDS)[number];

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
  /** 0.6–1, relative to the style's full dot size. */
  dotScale: number;
  /** Data URL. On "halftone" it is the picture behind the dots, otherwise the centre logo. */
  image: string | null;
  /** Logo width relative to the code width. */
  logoSize: number;
}

interface StylePreset {
  label: string;
  colors: Colors;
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

export const STYLES: Record<StyleId, StylePreset> = {
  heart: { label: "Tim", colors: palette("#ffdbe8", "#85184a") },
  gradient: {
    label: "Chuyển màu",
    colors: palette("#ece6ff", "#3f2f9f", {
      dotsEnd: "#8c1455",
      eyeBall: "#8c1455",
      smallEye: "#731a6b",
    }),
  },
  leaf: { label: "Lá", colors: palette("#daf0dc", "#1e4a3d") },
  halftone: { label: "Ảnh chấm", colors: palette("#ffffff", "#13203a") },
  doodle: { label: "Vẽ tay", colors: palette("#ffe8a6", "#232226") },
  logo: { label: "Logo giữa", colors: palette("#dceaff", "#1a3a8f") },
  star: {
    label: "Sao",
    colors: palette("#fff2db", "#1b2a6b", { eyeFrame: "#8a2a0c" }),
  },
  round: { label: "Khung tròn", colors: palette("#ffdfcd", "#7d2a0c") },
  flower: { label: "Hoa", colors: palette("#f3def5", "#5a2346") },
};

export const PALETTES: { label: string; colors: Colors }[] = [
  { label: "Mực xanh", colors: palette("#f8f9e7", "#0004a6") },
  {
    label: "Giấy cam",
    colors: palette("#f8f9e7", "#2c3e50", { eyeFrame: "#b4470b", eyeBall: "#b4470b" }),
  },
  { label: "Hồng mận", colors: palette("#ffdbe8", "#85184a") },
  { label: "Rừng", colors: palette("#daf0dc", "#1e4a3d") },
  {
    label: "Hoàng hôn",
    colors: palette("#fff0e0", "#9c2c10", { dotsEnd: "#5b1a75", eyeBall: "#5b1a75" }),
  },
  { label: "Đen trắng", colors: palette("#ffffff", "#111111") },
];

export const DEFAULT_LOGO_SIZE = 0.22;
export const LOGO_SIZE_RANGE = { min: 0.12, max: 0.4 };
export const DOT_SCALE_RANGE = { min: 0.5, max: 1 };

export function createDesign(style: StyleId): Design {
  return {
    style,
    colors: STYLES[style].colors,
    overrides: {},
    transparent: false,
    dotScale: 1,
    image: null,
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
