import { useMemo } from "react";
import {
  createDesign,
  DOT_SCALE_RANGE,
  LOGO_SIZE_RANGE,
  STYLE_IDS,
  STYLES,
  type Design,
  type StyleId,
} from "@/lib/design";
import { designImage, renderQr } from "@/lib/render";
import { Section, Slider, UploadButton } from "./controls";

const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

interface StylePanelProps {
  design: Design;
  imageError: string | null;
  onStyle: (style: StyleId) => void;
  onChange: (change: Partial<Design>) => void;
  onImage: (file: File) => void;
}

export function StylePanel({ design, imageError, onStyle, onChange, onImage }: StylePanelProps) {
  const thumbnails = useMemo(
    () => STYLE_IDS.map((id) => ({ id, url: svgUrl(renderQr("VietQR Studio", createDesign(id)).svg) })),
    [],
  );
  const isPicture = design.style === "halftone";
  return (
    <Section icon="style" title="Kiểu">
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Kiểu mã">
        {thumbnails.map(({ id, url }) => (
          <button
            key={id}
            type="button"
            aria-pressed={design.style === id}
            onClick={() => onStyle(id)}
            className="grid cursor-pointer gap-1 rounded-xl border-2 border-transparent bg-white p-1 text-sm hover:border-ink/30 aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-accent"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG, nothing to optimise */}
            <img src={url} alt="" width={120} height={120} className="aspect-square w-full rounded-lg" />
            {STYLES[id].label}
          </button>
        ))}
      </div>
      <Slider
        label="Cỡ chấm"
        value={design.dotScale * 100}
        min={DOT_SCALE_RANGE.min * 100}
        max={DOT_SCALE_RANGE.max * 100}
        step={5}
        onChange={(value) => onChange({ dotScale: value / 100 })}
      />
      <div className="grid gap-2 border-t border-ink/15 pt-4">
        <p className="font-semibold">{isPicture ? "Ảnh lồng trong mã" : "Logo giữa mã"}</p>
        <div className="flex flex-wrap gap-2">
          <UploadButton label={design.image ? "Đổi ảnh" : "Chọn ảnh"} onFile={onImage} />
          {design.image && (
            <button type="button" className="button" onClick={() => onChange({ image: null })}>
              Bỏ ảnh
            </button>
          )}
        </div>
        {imageError && (
          <p role="alert" className="text-sm text-red-700">
            {imageError}
          </p>
        )}
        {!isPicture && designImage(design) && (
          <Slider
            label="Cỡ logo"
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
