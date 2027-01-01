import { useCallback, useEffect, useMemo, useState } from "react";
import type { Bank } from "@/lib/banks";
import { DEFAULT_PLACEMENT, type Artwork, type Photo, type Placement } from "@/lib/compose";
import { createDesign, STYLE_COLORS, type Caption, type Design, type StyleId } from "@/lib/design";
import { canvasToBlob, downloadBlob, loadImage, saveImage } from "@/lib/files";
import { paintKeys, paintSelection, selectionColor, type LayerId, type Selection } from "@/lib/regions";
import { centerLogo, renderQr } from "@/lib/render";
import { buildPayload, isValidAccount } from "@/lib/vietqr";
import { BRUSH_SIZES, ColorBar } from "./ColorBar";
import { UploadButton } from "./controls";
import { DotIcon, type DotIconName } from "./DotIcon";
import { formatAmount, InfoPanel, type CaptionForm, type TransferForm } from "./InfoPanel";
import { useText } from "./language";
import { LayerPanel } from "./LayerPanel";
import { PhotoPanel } from "./PhotoPanel";
import { SaveButton } from "./SaveButton";
import { ScanStatus } from "./ScanStatus";
import { Stage } from "./Stage";
import { StylePanel } from "./StylePanel";
import { Toolbar } from "./Toolbar";
import { Toast } from "./Toast";
import { INITIAL_VIEW, zoomView, type ToolId, type View } from "./tools";
import { useAutoColor } from "./useAutoColor";
import { useHistory } from "./useHistory";
import { useVerifiedOutput } from "./useVerifiedOutput";

/** Not a bank transfer, so scanning the placeholder can never send money anywhere. */
const SAMPLE_TEXT = "VietQR Studio: nhap ngan hang va so tai khoan de tao ma cua ban".padEnd(91, ".");
const LOGO_MAX_SIDE = 800;

const TABS: { id: TabId; icon: DotIconName }[] = [
  { id: "info", icon: "info" },
  { id: "style", icon: "style" },
  { id: "layers", icon: "layers" },
  { id: "photo", icon: "image" },
];
type TabId = "info" | "style" | "layers" | "photo";

/** What undo and redo step through. */
interface Edit {
  design: Design;
  placement: Placement;
}

function createCaption(form: TransferForm, caption: CaptionForm, bank: Bank | undefined): Caption | undefined {
  if (!caption.enabled) return undefined;
  return {
    name: caption.showName ? caption.name.trim() : "",
    account: caption.showAccount ? form.account : "",
    bank: caption.showBank ? (bank?.shortName ?? "") : "",
    amount: caption.showAmount && form.amount ? `${formatAmount(form.amount)} đ` : "",
  };
}

export function Editor({ banks, isActive }: { banks: Bank[]; isActive: boolean }) {
  const text = useText();
  const [tab, setTab] = useState<TabId>("info");
  /** Phones can fold the panel away to give the canvas the whole screen. */
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [form, setForm] = useState<TransferForm>({ bankCode: "", account: "", amount: "", note: "" });
  const [captionForm, setCaptionForm] = useState<CaptionForm>({
    enabled: false,
    name: "",
    showName: true,
    showAccount: true,
    showBank: true,
    showAmount: true,
  });
  const edit = useHistory<Edit>(() => ({ design: createDesign("heart"), placement: DEFAULT_PLACEMENT }));
  const { change, undo, redo } = edit;
  const { design, placement } = edit.present;
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [tool, setTool] = useState<ToolId>("select");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [color, setColor] = useState("#0004a6");
  const [brushRadius, setBrushRadius] = useState(BRUSH_SIZES[1]);
  const [view, setView] = useState<View>(INITIAL_VIEW);
  const [hasImageError, setHasImageError] = useState(false);
  const [hasPhotoError, setHasPhotoError] = useState(false);
  const [toast, setToast] = useState<{ text: string } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const bank = banks.find(({ code }) => code === form.bankCode);
  const bin = bank?.bin;
  const payload = useMemo(() => {
    if (!bin || !isValidAccount(form.account)) return null;
    return buildPayload({
      bin,
      account: form.account,
      amount: form.amount ? Number(form.amount) : undefined,
      note: form.note,
    });
  }, [bin, form]);
  const caption = useMemo(() => createCaption(form, captionForm, bank), [form, captionForm, bank]);
  const shown = useAutoColor({ text: payload ?? SAMPLE_TEXT, design, caption, photo, placement });
  const rendered = useMemo(
    () => renderQr(payload ?? SAMPLE_TEXT, shown.design, caption),
    [payload, shown.design, caption],
  );
  const artwork = useMemo<Artwork | null>(
    () => (payload ? { payload, design: shown.design, caption, photo, placement: shown.placement } : null),
    [payload, shown, caption, photo],
  );
  const verification = useVerifiedOutput(artwork);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  useEffect(() => {
    if (!isActive) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      // Text fields keep their own undo.
      const isTyping = event.target instanceof HTMLElement && event.target.matches("input:not([type=range], [type=checkbox]), select");
      if (isTyping) return;
      if (event.key === "Escape") setSelection(null);
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive, undo, redo]);

  const editDesign = (tag: string, update: (design: Design) => Design) =>
    change(tag, (current) => {
      const next = update(current.design);
      return next === current.design ? current : { ...current, design: next };
    });
  const changeDesign = (changes: Partial<Design>) =>
    editDesign(`design:${Object.keys(changes).join()}`, (current) => ({ ...current, ...changes }));
  const setAutoColor = (autoColor: boolean) =>
    // An opaque background would hide the photo that the colours should follow.
    changeDesign(autoColor ? { autoColor, overrides: {}, ...(photo && { transparent: true }) } : { autoColor });
  const changePlacement = (changes: Partial<Placement>) =>
    change("placement", (current) => ({ ...current, placement: { ...current.placement, ...changes } }));
  const handleViewChange = useCallback((update: (view: View) => View) => setView(update), []);

  /** On phones the panel would hide the colours that the next step needs. */
  const showColors = () => {
    if (tab !== "layers") setIsPanelOpen(false);
  };
  const chooseTool = (next: ToolId) => {
    showColors();
    setTool(next);
    if (next === "brush" || next === "eraser") setSelection(null);
  };
  const select = (next: Selection | null) => {
    setSelection(next);
    const current = next && selectionColor(shown.design, next);
    if (current) setColor(current);
  };
  const chooseColor = (next: string) => {
    setColor(next);
    if (!selection) return;
    const target = `${selection.layer}:${selection.whole}:${selection.keys.join(" ")}`;
    editDesign(`color:${target}`, (current) => paintSelection(current, selection, next));
  };
  const hasOwnColor =
    selection !== null && !selection.whole && selection.keys.some((key) => key in design.overrides);

  const chooseStyle = (style: StyleId) => {
    // Parts sit elsewhere in the next style.
    setSelection(null);
    editDesign("style", (current) => {
      // Colours the user picked survive a style change; untouched presets follow the style.
      const isPreset = current.colors === STYLE_COLORS[current.style];
      return { ...current, style, colors: isPreset ? STYLE_COLORS[style] : current.colors };
    });
  };

  const chooseImage = async (target: "picture" | "logo", file: File) => {
    try {
      const canvas = await loadImage(file, LOGO_MAX_SIDE);
      setHasImageError(false);
      changeDesign({ [target]: canvas.toDataURL("image/png") });
    } catch {
      setHasImageError(true);
    }
  };

  const choosePhoto = async (file: File) => {
    try {
      const canvas = await loadImage(file);
      const url = URL.createObjectURL(await canvasToBlob(canvas));
      setHasPhotoError(false);
      setPhoto({ canvas, url });
      setView(INITIAL_VIEW);
      setSelection(null);
      setTool("move");
    } catch {
      setHasPhotoError(true);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setView(INITIAL_VIEW);
    setTool("select");
  };

  const openTab = (next: TabId) => {
    setIsPanelOpen(next !== tab || !isPanelOpen);
    setTab(next);
  };

  const canSave = verification.kind === "done" && verification.verdict !== "red";
  const fileName = `vietqr-${form.bankCode.toLowerCase()}-${form.account.slice(-4)}`;
  const savePng = async () => {
    if (verification.kind !== "done") return;
    const result = await saveImage(verification.blob, `${fileName}.png`);
    if (result === "cancelled") return;
    setToast({ text: text.save[result] });
  };
  const saveSvg = () => {
    downloadBlob(new Blob([rendered.svg], { type: "image/svg+xml" }), `${fileName}.svg`);
    setToast({ text: text.save.svgDownloaded });
  };

  const layers: LayerId[] = [
    ...(rendered.height > rendered.width ? (["caption"] as const) : []),
    ...(centerLogo(design) ? (["image"] as const) : []),
    "eyeBall",
    "eyeFrame",
    "smallEye",
    "dots",
    ...(design.style === "round" ? (["decoration"] as const) : []),
    "background",
  ];
  const needsPicture = design.style === "halftone" && !design.picture;
  const activeSelection =
    selection && (selection.layer === "area" || layers.includes(selection.layer)) ? selection : null;
  const saveProps = { disabled: !canSave, hasSvg: !photo, onPng: savePng, onSvg: saveSvg };

  return (
    <div className="flex h-full flex-col md:grid md:grid-cols-[minmax(0,1fr)_19rem] lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:h-full">
        <div className="border-b border-ink/15 bg-white/90 px-2 py-1 md:px-3">
          <Toolbar
            tool={tool}
            zoom={view.zoom}
            canUndo={edit.canUndo}
            canRedo={edit.canRedo}
            onTool={chooseTool}
            onUndo={undo}
            onRedo={redo}
            onZoom={(zoom) => setView((current) => zoomView(current, zoom))}
          />
          <div className={isPanelOpen && tab !== "layers" ? "hidden md:block" : undefined}>
            <ColorBar
              tool={tool}
              selection={activeSelection}
              color={color}
              brushRadius={brushRadius}
              hasOwnColor={hasOwnColor}
              onColor={chooseColor}
              onWhole={(whole) => activeSelection && select({ ...activeSelection, whole })}
              onBrushRadius={setBrushRadius}
              onClearColor={() => selection && editDesign("clear", (current) => paintKeys(current, selection.keys, null))}
              onDeselect={() => setSelection(null)}
              onEditImage={() => {
                setTab("style");
                setIsPanelOpen(true);
              }}
            />
          </div>
        </div>

        <div className="relative min-h-0 flex-1 bg-ink/10">
          <Stage
            rendered={rendered}
            design={shown.design}
            photo={photo}
            placement={shown.placement}
            isSample={!payload}
            tool={tool}
            brushRadius={brushRadius}
            selection={activeSelection}
            view={view}
            onSelect={(next) => {
              showColors();
              select(next);
            }}
            onPaint={(keys, strokeId) =>
              editDesign(`stroke:${strokeId}`, (current) => paintKeys(current, keys, tool === "brush" ? color : null))
            }
            onPlacementChange={changePlacement}
            onViewChange={handleViewChange}
          />
          {view.zoom > 1 && (
            <button
              type="button"
              onClick={() => setView(INITIAL_VIEW)}
              className="button absolute right-2 bottom-2 text-sm lg:hidden"
            >
              {Math.round(view.zoom * 100)}% · {text.view.fit}
            </button>
          )}
          <Toast message={toast} onDone={hideToast} />
          {needsPicture && !photo && view.zoom === 1 && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap shadow-lg">
              <UploadButton
                label={text.canvas.addPicture}
                onFile={(file) => {
                  setTab("style");
                  void chooseImage("picture", file);
                }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-ink/15 bg-paper px-3 py-1 md:py-2">
          <div className="min-w-0 flex-1">
            <ScanStatus verification={verification} isTransparent={design.transparent && !photo} />
          </div>
          <div className="hidden shrink-0 md:block">
            <SaveButton {...saveProps} className="button button-primary" />
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-col-reverse border-ink/15 md:h-full md:flex-col md:border-l">
        <div className="grid grid-cols-5 gap-1 border-t border-ink/15 bg-white p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:grid-cols-4 md:border-t-0 md:border-b">
          {TABS.map(({ id, icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              aria-expanded={tab === id && isPanelOpen}
              onClick={() => openTab(id)}
              className={`grid min-h-13 cursor-pointer place-items-center content-center gap-0.5 rounded-lg text-xs font-semibold hover:text-accent md:aria-pressed:bg-accent md:aria-pressed:text-white ${isPanelOpen ? "aria-pressed:bg-accent aria-pressed:text-white" : ""}`}
            >
              <DotIcon name={icon} className="size-5" />
              {text.tabs[id]}
            </button>
          ))}
          <div className="grid md:hidden">
            <SaveButton
              {...saveProps}
              className="grid min-h-13 cursor-pointer place-items-center content-center gap-0.5 rounded-lg border border-accent text-xs font-semibold text-accent disabled:cursor-not-allowed disabled:opacity-40"
            />
          </div>
        </div>
        <div
          className={`h-[36dvh] relative overflow-y-auto overscroll-contain border-t border-ink/15 p-2 md:block md:h-auto md:min-h-0 md:flex-1 md:border-t-0 md:p-3 ${isPanelOpen ? "" : "hidden"}`}
        >
          {tab === "info" && (
            <InfoPanel
              banks={banks}
              form={form}
              caption={captionForm}
              onFormChange={(changes) => setForm((current) => ({ ...current, ...changes }))}
              onCaptionChange={(changes) => setCaptionForm((current) => ({ ...current, ...changes }))}
            />
          )}
          {tab === "style" && (
            <StylePanel
              design={design}
              hasImageError={hasImageError}
              onStyle={chooseStyle}
              onChange={changeDesign}
              onImage={chooseImage}
            />
          )}
          {tab === "layers" && (
            <LayerPanel
              design={design}
              shown={shown.design}
              layers={layers}
              selection={activeSelection}
              onSelect={(next) => {
                if (tool !== "select") setTool("select");
                select(next);
              }}
              onChange={changeDesign}
              onAutoColor={setAutoColor}
            />
          )}
          {tab === "photo" && (
              <PhotoPanel
                hasPhoto={photo !== null}
                isTransparent={design.transparent}
                isAutoColor={design.autoColor}
                hasAutoPlate={shown.hasAutoPlate}
                placement={placement}
                hasError={hasPhotoError}
                onPhoto={choosePhoto}
                onRemove={removePhoto}
                onChange={changePlacement}
                onAutoColor={setAutoColor}
                onTransparent={(transparent) => changeDesign({ transparent })}
                onReset={() => changePlacement(DEFAULT_PLACEMENT)}
              />
          )}
          <div className="flex items-center justify-between gap-2 px-1 pt-2 text-sm text-muted">
            <p>{text.common.privacy}</p>
            <a
              href="https://github.com/quyenexist/vietqr-studio"
              title={text.common.sourceCode}
              aria-label={text.common.sourceCode}
              className="grid size-11 shrink-0 place-items-center rounded-lg hover:text-accent"
            >
              <GitHubLogo />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function GitHubLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}
