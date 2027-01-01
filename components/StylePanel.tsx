import { useMemo, useState } from "react";
import {
  createDesign,
  DOT_SCALE_RANGE,
  LOGO_SIZE_RANGE,
  STYLE_GROUPS,
  STYLE_IDS,
  type Design,
  type StyleGroup,
  type StyleId,
} from "@/lib/design";
import { renderQr } from "@/lib/render";
import { Section, Slider, UploadButton } from "./controls";
import { useText } from "./language";

const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const GROUP_IDS = Object.keys(STYLE_GROUPS) as StyleGroup[];
const groupOf = (style: StyleId) =>
  GROUP_IDS.find((id) => (STYLE_GROUPS[id] as readonly StyleId[]).includes(style)) ?? GROUP_IDS[0];

/** These only make sense as a whole; the others zoom in so the shape of the dots is visible. */
const WHOLE_THUMBNAILS: readonly StyleId[] = ["halftone", "doodle", "gradient", "round"];

interface StylePanelProps {
  design: Design;
  hasImageError: boolean;
  onStyle: (style: StyleId) => void;
  onChange: (change: Partial<Design>) => void;
  onImage: (target: "picture" | "logo", file: File) => void;
}

export function StylePanel({ design, hasImageError, onStyle, onChange, onImage }: StylePanelProps) {
  const { stylePanel: text, styles, styleGroups, common } = useText();
  const [group, setGroup] = useState(() => groupOf(design.style));
  const thumbnails = useMemo(
    () => new Map(STYLE_IDS.map((id) => [id, svgUrl(renderQr("VietQR Studio", createDesign(id)).svg)])),
    [],
  );
  const target = design.style === "halftone" ? "picture" : "logo";
  const image = design[target];
  return (
    <Section icon="style" title={text.title}>
      <div role="group" aria-label={text.groups} className="grid grid-cols-3 rounded-lg border border-ink/15 bg-white">
        {GROUP_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={group === id}
            onClick={() => setGroup(id)}
            className="min-h-11 cursor-pointer rounded-lg text-sm font-semibold hover:text-accent aria-pressed:bg-accent/10 aria-pressed:text-accent"
          >
            {styleGroups[id]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label={text.styles}>
        {STYLE_GROUPS[group].map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={design.style === id}
            onClick={() => onStyle(id)}
            className="grid cursor-pointer gap-1 rounded-xl border-2 border-transparent bg-white p-1 text-sm hover:border-ink/30 aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-accent"
          >
            <span className="block aspect-square w-full overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG, nothing to optimise */}
              <img
                src={thumbnails.get(id)}
                alt=""
                width={120}
                height={120}
                className={`size-full origin-top-left ${WHOLE_THUMBNAILS.includes(id) ? "" : "scale-190"}`}
              />
            </span>
            {styles[id]}
          </button>
        ))}
      </div>
      <Slider
        label={text.dotSize}
        value={design.dotScale * 100}
        min={DOT_SCALE_RANGE.min * 100}
        max={DOT_SCALE_RANGE.max * 100}
        step={5}
        onChange={(value) => onChange({ dotScale: value / 100 })}
      />
      <div className="grid gap-2 border-t border-ink/15 pt-4">
        <p className="font-semibold">{text[target]}</p>
        {!image && <p className="text-sm text-muted">{target === "picture" ? text.pictureHint : text.logoHint}</p>}
        <div className="flex flex-wrap gap-2">
          <UploadButton
            label={image ? common.changeImage : common.chooseImage}
            onFile={(file) => onImage(target, file)}
          />
          {image && (
            <button type="button" className="button" onClick={() => onChange({ [target]: null })}>
              {common.removeImage}
            </button>
          )}
        </div>
        {hasImageError && (
          <p role="alert" className="text-sm text-red-700">
            {common.unreadableImage}
          </p>
        )}
        {target === "logo" && image && (
          <Slider
            label={text.logoSize}
            value={design.logoSize * 100}
            min={LOGO_SIZE_RANGE.min * 100}
            max={LOGO_SIZE_RANGE.max * 100}
            onChange={(value) => onChange({ logoSize: value / 100 })}
          />
        )}
      </div>
    </Section>
  );
}
