import { useEffect, useMemo, useState } from "react";
import {
  applyAutoColor,
  needsPlate,
  parseHex,
  photoBackdrop,
  pictureBackdrop,
  throughPlate,
  type Backdrop,
  type Pixels,
} from "@/lib/auto-color";
import { PLATE_OPACITY, type Photo, type Placement } from "@/lib/compose";
import { PLACEHOLDER_PICTURE } from "@/lib/default-images";
import type { Caption, Design } from "@/lib/design";
import { renderQr } from "@/lib/render";

/** Detailed enough for one colour per dot, small enough to sample while dragging. */
const SAMPLE_SIDE = 240;

function readPixels(source: HTMLCanvasElement | HTMLImageElement, width: number, height: number): Pixels | null {
  const scale = Math.min(1, SAMPLE_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.imageSmoothingQuality = "high";
  // Clear parts of a picture show the white page.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function usePicturePixels(url: string | null): Pixels | null {
  const [loaded, setLoaded] = useState<{ url: string; pixels: Pixels | null } | null>(null);
  useEffect(() => {
    if (!url) return;
    let isStale = false;
    const image = new Image();
    image.src = url;
    image
      .decode()
      .then(() => {
        if (!isStale) setLoaded({ url, pixels: readPixels(image, image.naturalWidth, image.naturalHeight) });
      })
      .catch(() => {
        // Without pixels the colours follow the plain background.
      });
    return () => {
      isStale = true;
    };
  }, [url]);
  return loaded && loaded.url === url ? loaded.pixels : null;
}

interface Input {
  text: string;
  design: Design;
  caption: Caption | undefined;
  photo: Photo | null;
  placement: Placement;
}

interface Result {
  design: Design;
  placement: Placement;
  /** The photo is so dark that a plate was added without being asked for. */
  hasAutoPlate: boolean;
}

/** The design and placement to draw: the user's own, or recoloured to stand out from what is behind the code. */
export function useAutoColor({ text, design, caption, photo, placement }: Input): Result {
  const { autoColor, transparent, style } = design;
  const isHalftone = style === "halftone";
  const photoPixels = useMemo(
    () => (autoColor && photo ? readPixels(photo.canvas, photo.canvas.width, photo.canvas.height) : null),
    [autoColor, photo],
  );
  const picturePixels = usePicturePixels(autoColor && isHalftone ? (design.picture ?? PLACEHOLDER_PICTURE) : null);

  return useMemo(() => {
    if (!autoColor) return { design, placement, hasAutoPlate: false };
    const geometry = renderQr(text, design, caption);
    const { background } = design.colors;
    const plain = parseHex(background);
    let backdrop: Backdrop = () => plain;
    let hasAutoPlate = false;
    if (transparent && photoPixels) {
      backdrop = photoBackdrop(photoPixels, placement, geometry);
      hasAutoPlate = !placement.plate && !isHalftone && needsPlate(backdrop, geometry);
      if (placement.plate || hasAutoPlate) backdrop = throughPlate(backdrop, background, PLATE_OPACITY);
    } else if (transparent) {
      backdrop = () => [255, 255, 255];
    }
    if (picturePixels) backdrop = pictureBackdrop(picturePixels, geometry, backdrop);
    return {
      design: applyAutoColor(design, backdrop, geometry),
      placement: hasAutoPlate ? { ...placement, plate: true } : placement,
      hasAutoPlate,
    };
  }, [autoColor, text, design, caption, transparent, isHalftone, photoPixels, picturePixels, placement]);
}
