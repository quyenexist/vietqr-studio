import type { Placement } from "@/lib/compose";
import { Section, Slider, Toggle, UploadButton } from "./controls";

export const SIZE_RANGE = { min: 0.2, max: 1.2 };

interface PhotoPanelProps {
  hasPhoto: boolean;
  isTransparent: boolean;
  placement: Placement;
  error: string | null;
  onPhoto: (file: File) => void;
  onRemove: () => void;
  onChange: (change: Partial<Placement>) => void;
  onTransparent: (isTransparent: boolean) => void;
  onReset: () => void;
}

export function PhotoPanel(props: PhotoPanelProps) {
  const { hasPhoto, isTransparent, placement, error, onPhoto, onRemove, onChange, onTransparent, onReset } = props;
  return (
    <Section icon="image" title="Ghép lên ảnh">
      <p className="text-muted">
        {hasPhoto
          ? "Chọn công cụ Dời rồi kéo mã. Trên điện thoại, dùng hai ngón để phóng to và xoay."
          : "Đặt mã lên thiệp, ảnh chụp hoặc poster của bạn. Ảnh không rời khỏi máy."}
      </p>
      <div className="flex flex-wrap gap-2">
        <UploadButton label={hasPhoto ? "Đổi ảnh nền" : "Chọn ảnh nền"} onFile={onPhoto} />
        {hasPhoto && (
          <button type="button" className="button" onClick={onRemove}>
            Bỏ ảnh nền
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {hasPhoto && (
        <div className="grid gap-2">
          <Slider
            label="Cỡ mã"
            value={placement.size * 100}
            min={SIZE_RANGE.min * 100}
            max={SIZE_RANGE.max * 100}
            onChange={(value) => onChange({ size: value / 100 })}
          />
          <Slider label="Xoay" value={placement.rotation} min={-180} max={180} unit="°" onChange={(rotation) => onChange({ rotation })} />
          <Slider label="Ngang" value={placement.x * 100} min={0} max={100} onChange={(value) => onChange({ x: value / 100 })} />
          <Slider label="Dọc" value={placement.y * 100} min={0} max={100} onChange={(value) => onChange({ y: value / 100 })} />
          <Toggle label="Nền trong suốt" checked={isTransparent} onChange={onTransparent} />
          {isTransparent && (
            <Toggle label="Lót nền mờ cho dễ quét" checked={placement.plate} onChange={(plate) => onChange({ plate })} />
          )}
          <button type="button" className="button" onClick={onReset}>
            Đặt lại vị trí
          </button>
        </div>
      )}
    </Section>
  );
}
