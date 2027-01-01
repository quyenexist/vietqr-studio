import type { Placement } from "@/lib/compose";
import { Section, Slider, Toggle, UploadButton } from "./controls";
import { useText } from "./language";

export const SIZE_RANGE = { min: 0.2, max: 1.2 };

interface PhotoPanelProps {
  hasPhoto: boolean;
  isTransparent: boolean;
  isAutoColor: boolean;
  hasAutoPlate: boolean;
  placement: Placement;
  hasError: boolean;
  onPhoto: (file: File) => void;
  onRemove: () => void;
  onChange: (change: Partial<Placement>) => void;
  onTransparent: (isTransparent: boolean) => void;
  onAutoColor: (isOn: boolean) => void;
  onReset: () => void;
}

export function PhotoPanel(props: PhotoPanelProps) {
  const { hasPhoto, isTransparent, isAutoColor, hasAutoPlate, onAutoColor, placement, hasError, onPhoto, onRemove, onChange, onTransparent, onReset } = props;
  const { photo: text, common, layerPanel } = useText();
  return (
    <Section icon="image" title={text.title}>
      <p className="text-muted">
        {hasPhoto ? text.help : text.intro}
      </p>
      <div className="flex flex-wrap gap-2">
        <UploadButton label={hasPhoto ? text.change : text.choose} onFile={onPhoto} />
        {hasPhoto && (
          <button type="button" className="button" onClick={onRemove}>
            {text.remove}
          </button>
        )}
      </div>
      {hasError && (
        <p role="alert" className="text-sm text-red-700">
          {common.unreadableImage}
        </p>
      )}
      {hasPhoto && (
        <div className="grid gap-2">
          <Slider
            label={text.size}
            value={placement.size * 100}
            min={SIZE_RANGE.min * 100}
            max={SIZE_RANGE.max * 100}
            onChange={(value) => onChange({ size: value / 100 })}
          />
          <Slider label={text.rotation} value={placement.rotation} min={-180} max={180} unit="°" onChange={(rotation) => onChange({ rotation })} />
          <Slider label={text.x} value={placement.x * 100} min={0} max={100} onChange={(value) => onChange({ x: value / 100 })} />
          <Slider label={text.y} value={placement.y * 100} min={0} max={100} onChange={(value) => onChange({ y: value / 100 })} />
          <Toggle label={layerPanel.transparentToggle} checked={isTransparent} onChange={onTransparent} />
          <Toggle label={layerPanel.autoColor} checked={isAutoColor} onChange={onAutoColor} />
          {hasAutoPlate && <p className="text-sm text-muted">{text.autoPlate}</p>}
          {isTransparent && !hasAutoPlate && (
            <Toggle label={text.plate} checked={placement.plate} onChange={(plate) => onChange({ plate })} />
          )}
          <button type="button" className="button" onClick={onReset}>
            {text.reset}
          </button>
        </div>
      )}
    </Section>
  );
}
