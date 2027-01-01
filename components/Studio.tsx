"use client";

import { useEffect, useMemo, useState } from "react";
import { bankSnapshot, type Bank, type BankList } from "@/lib/banks";
import { DEFAULT_PLACEMENT, type Artwork, type Photo, type Placement } from "@/lib/compose";
import { createDesign, STYLES, type Caption, type Design, type StyleId } from "@/lib/design";
import { canvasToBlob, downloadBlob, loadImage, saveImage } from "@/lib/files";
import { renderQr } from "@/lib/render";
import { buildPayload, isValidAccount } from "@/lib/vietqr";
import { CheckImage } from "./CheckImage";
import { ColorPanel } from "./ColorPanel";
import { DotIcon, type DotIconName } from "./DotIcon";
import { Fireworks } from "./Fireworks";
import { formatAmount, InfoPanel, type CaptionForm, type TransferForm } from "./InfoPanel";
import { PhotoPanel } from "./PhotoPanel";
import { ScanStatus } from "./ScanStatus";
import { Stage } from "./Stage";
import { StylePanel } from "./StylePanel";
import { useVerifiedOutput } from "./useVerifiedOutput";

/** Not a bank transfer, so scanning the placeholder can never send money anywhere. */
const SAMPLE_TEXT = "VietQR Studio: nhap ngan hang va so tai khoan de tao ma cua ban".padEnd(91, ".");
const UNREADABLE_IMAGE = "Không mở được ảnh này. Hãy thử ảnh JPG hoặc PNG.";
const LOGO_MAX_SIDE = 800;

const TABS: { id: TabId; label: string; icon: DotIconName }[] = [
  { id: "info", label: "Thông tin", icon: "info" },
  { id: "style", label: "Kiểu", icon: "style" },
  { id: "color", label: "Màu", icon: "color" },
  { id: "photo", label: "Ảnh", icon: "image" },
];
type TabId = "info" | "style" | "color" | "photo";

function useBanks(): Bank[] {
  const [banks, setBanks] = useState(bankSnapshot.banks);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/banks", { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<BankList>) : null))
      .then((list) => {
        if (list && list.banks.length > 0) setBanks(list.banks);
      })
      .catch(() => {
        // The bundled list is already on screen.
      });
    return () => controller.abort();
  }, []);
  return banks;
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

export function Studio() {
  const banks = useBanks();
  const [mode, setMode] = useState<"create" | "check">("create");
  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 md:pb-8">
      <header className="flex items-center justify-between gap-2 py-2 md:py-5">
        <h1 className="dot-brand text-2xl leading-none text-accent min-[390px]:text-3xl md:text-5xl">VietQR Studio</h1>
        <nav aria-label="Chế độ" className="flex gap-1 rounded-xl border border-ink/15 bg-white/80 p-1">
          {(["create", "check"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold whitespace-nowrap md:px-3 md:text-base hover:text-accent aria-pressed:bg-accent aria-pressed:text-white"
            >
              {id === "create" ? "Tạo mã" : "Kiểm tra mã"}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {/* Stays mounted so switching modes does not clear the form. */}
        <div hidden={mode !== "create"}>
          <Creator banks={banks} />
        </div>
        {mode === "check" && <CheckImage banks={banks} />}
      </main>
      <footer className="mt-8 border-t border-ink/15 pt-4 text-sm text-muted">
        Số tài khoản và ảnh chỉ được xử lý trên máy bạn.{" "}
        <a className="underline hover:text-accent" href="https://github.com/quyenexist/vietqr-studio">
          Mã nguồn
        </a>
      </footer>
    </div>
  );
}

function Creator({ banks }: { banks: Bank[] }) {
  const [tab, setTab] = useState<TabId>("info");
  const [form, setForm] = useState<TransferForm>({ bankCode: "", account: "", amount: "", note: "" });
  const [captionForm, setCaptionForm] = useState<CaptionForm>({
    enabled: false,
    name: "",
    showName: true,
    showAccount: true,
    showBank: true,
    showAmount: true,
  });
  const [design, setDesign] = useState<Design>(() => createDesign("heart"));
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [placement, setPlacement] = useState<Placement>(DEFAULT_PLACEMENT);
  const [imageError, setImageError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  /** Tied to the artwork, so the note disappears after the next change. */
  const [saved, setSaved] = useState<{ artwork: Artwork | null; note: string } | null>(null);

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
  const rendered = useMemo(() => renderQr(payload ?? SAMPLE_TEXT, design, caption), [payload, design, caption]);
  const artwork = useMemo<Artwork | null>(
    () => (payload ? { payload, design, caption, photo, placement } : null),
    [payload, design, caption, photo, placement],
  );
  const verification = useVerifiedOutput(artwork);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const changeDesign = (change: Partial<Design>) => setDesign((current) => ({ ...current, ...change }));
  const changePlacement = (change: Partial<Placement>) => setPlacement((current) => ({ ...current, ...change }));

  const chooseStyle = (style: StyleId) =>
    setDesign((current) => {
      // Colours the user picked survive a style change; untouched presets follow the style.
      const isPreset = current.colors === STYLES[current.style].colors;
      return { ...current, style, colors: isPreset ? STYLES[style].colors : current.colors };
    });

  const chooseImage = async (file: File) => {
    try {
      const canvas = await loadImage(file, LOGO_MAX_SIDE);
      setImageError(null);
      changeDesign({ image: canvas.toDataURL("image/png") });
    } catch {
      setImageError(UNREADABLE_IMAGE);
    }
  };

  const choosePhoto = async (file: File) => {
    try {
      const canvas = await loadImage(file);
      const url = URL.createObjectURL(await canvasToBlob(canvas));
      setPhotoError(null);
      setPhoto({ canvas, url });
      setPlacement(DEFAULT_PLACEMENT);
    } catch {
      setPhotoError(UNREADABLE_IMAGE);
    }
  };

  const canSave = verification.kind === "done" && verification.verdict !== "red";
  const fileName = `vietqr-${form.bankCode.toLowerCase()}-${form.account.slice(-4)}`;
  const savePng = async () => {
    if (verification.kind !== "done") return;
    const result = await saveImage(verification.blob, `${fileName}.png`);
    if (result === "cancelled") return;
    setSaved({ artwork, note: result === "shared" ? "Đã mở bảng lưu ảnh." : "Đã tải ảnh về máy." });
  };
  const saveSvg = () => {
    downloadBlob(new Blob([rendered.svg], { type: "image/svg+xml" }), `${fileName}.svg`);
    setSaved({ artwork, note: "Đã tải SVG về máy." });
  };

  const panelClass = (id: TabId) => (tab === id ? "min-w-0" : "hidden min-w-0 lg:block");

  return (
    <div className="grid items-start gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="sticky top-0 z-10 -mx-4 border-b border-ink/15 bg-paper/95 px-4 py-2 [--stage:min(28svh,15rem)] md:order-2 md:top-4 md:mx-0 md:rounded-2xl md:border md:bg-white/80 md:p-4 md:[--stage:min(52svh,30rem)]">
        <div className="relative grid gap-2">
          <div className="grid min-h-(--stage) items-center md:min-h-0">
            <Stage
              rendered={rendered}
              design={design}
              photo={photo}
              placement={placement}
              isSample={!payload}
              onPlacementChange={changePlacement}
            />
          </div>
          {verification.kind === "done" && verification.isNewPass && <Fireworks />}
          <ScanStatus verification={verification} isTransparent={design.transparent && !photo} />
        </div>
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/15 bg-paper px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:static md:border-0 md:bg-transparent md:p-0 md:pt-3">
          {verification.kind === "done" && verification.verdict === "yellow" && (
            <p className="mb-1 text-center text-sm text-amber-800">Bạn vẫn lưu được, nhưng có máy sẽ không quét được mã này.</p>
          )}
          <div className="flex gap-2">
            <button type="button" className="button button-primary flex-1" disabled={!canSave} onClick={savePng}>
              <DotIcon name="save" className="size-5" />
              Lưu ảnh
            </button>
            {!photo && (
              <button type="button" className="button" disabled={!canSave} onClick={saveSvg}>
                Tải SVG
              </button>
            )}
          </div>
          <p role="status" className="text-center text-sm text-muted empty:hidden">
            {saved?.artwork === artwork ? saved?.note : ""}
          </p>
        </div>
      </div>

      <div className="grid min-w-0 gap-4">
        <div role="group" aria-label="Phần chỉnh" className="grid grid-cols-4 gap-1 rounded-xl border border-ink/15 bg-white/80 p-1 lg:hidden">
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className="grid min-h-14 cursor-pointer place-items-center rounded-lg py-1 text-sm font-semibold hover:text-accent aria-pressed:bg-accent aria-pressed:text-white"
            >
              <DotIcon name={icon} className="size-5" />
              {label}
            </button>
          ))}
        </div>
        <div className={panelClass("info")}>
          <InfoPanel
            banks={banks}
            form={form}
            caption={captionForm}
            onFormChange={(change) => setForm((current) => ({ ...current, ...change }))}
            onCaptionChange={(change) => setCaptionForm((current) => ({ ...current, ...change }))}
          />
        </div>
        <div className={panelClass("style")}>
          <StylePanel design={design} imageError={imageError} onStyle={chooseStyle} onChange={changeDesign} onImage={chooseImage} />
        </div>
        <div className={panelClass("color")}>
          <ColorPanel design={design} onChange={changeDesign} />
        </div>
        <div className={panelClass("photo")}>
          <PhotoPanel
            hasPhoto={photo !== null}
            isTransparent={design.transparent}
            placement={placement}
            error={photoError}
            onPhoto={choosePhoto}
            onRemove={() => setPhoto(null)}
            onChange={changePlacement}
            onReset={() => setPlacement(DEFAULT_PLACEMENT)}
          />
        </div>
      </div>
    </div>
  );
}
