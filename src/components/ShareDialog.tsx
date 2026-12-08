// Teilen-Dialog: Link (enthält das ganze Theme), fertiger Text für einen Post (schlicht oder Markdown) und die Theme-Datei.
// Öffnet über ⋯ Mehr › „Teilen …“ und an jeder Karte der Sammlung. Nichts wird hochgeladen – alles steckt im Link.
import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import type { ThemeSettings } from "../lib/color";
import { exportsFor, slug } from "../lib/exporters";
import type { Fonts } from "../lib/fonts";
import { t } from "../lib/i18n";
import { shareLink } from "../lib/share";
import { postColors, postText, type PostFormat } from "../lib/sharePost";
import { cardFilename, drawCard, loadImage, type CardFormat } from "../lib/shareCard";
import { useDialog } from "../lib/useDialog";

export interface ShareTarget { name: string; settings: ThemeSettings; fonts: Fonts; image?: string }

interface Props extends ShareTarget {
  onClose: () => void;
  onCopy: (text: string, message: string) => void;
  onDownload: (filename: string, text: string) => void;
  onDownloadBytes: (filename: string, bytes: Uint8Array) => void;
  onFlash: (message: string, ms?: number) => void;
}

const canCopyImage = () => typeof ClipboardItem !== "undefined" && typeof navigator !== "undefined" && !!navigator.clipboard?.write;
const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("PNG"))), "image/png"));

const canNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

export function ShareDialog({ name, settings: own, fonts, image, onClose, onCopy, onDownload, onDownloadBytes, onFlash }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  // Einzelnes Theme als Paar teilen: Link, Text, Bild und Datei tragen dann beide Modi (ein Theme, das mit dem System umschaltet)
  const [asPair, setAsPair] = useState(false);
  const settings = useMemo(() => (asPair && !own.pair ? { ...own, pair: true } : own), [own, asPair]);
  const [format, setFormat] = useState<PostFormat>("text");
  const link = useMemo(() => shareLink(name, settings, fonts), [name, settings, fonts]);
  const post = useMemo(() => postText(format, name, settings, fonts, link), [format, name, settings, fonts, link]);
  const colors = useMemo(() => postColors(settings), [settings]);
  // Theme-Karte als Bild: neu zeichnen, wenn Format, Theme oder Wallpaper wechseln (erst wenn die Schriften geladen sind)
  const [cardFormat, setCardFormat] = useState<CardFormat>("wide");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cardReady, setCardReady] = useState(false);
  useEffect(() => {
    let live = true;
    setCardReady(false);
    void Promise.all([loadImage(image), document.fonts?.ready]).then(([img]) => {
      if (!live || !canvasRef.current) return;
      drawCard(canvasRef.current, cardFormat, { name, settings, fonts, image: img });
      setCardReady(true);
    });
    return () => { live = false; };
  }, [cardFormat, name, settings, fonts, image]);
  const cardPng = async () => toBlob(canvasRef.current!);
  const downloadCard = async () => onDownloadBytes(cardFilename(slug(name), cardFormat), new Uint8Array(await (await cardPng()).arrayBuffer()));
  const copyCard = async () => {
    try {
      const png = await cardPng();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      onFlash(t("Bild kopiert – zum Einfügen in einen Post oder Chat"), 3500);
    } catch {
      onFlash(t("Bild kopieren geht hier nicht – „Bild herunterladen“ klappt immer"), 4500);
    }
  };

  const themeFile = () => exportsFor(name, settings, undefined, fonts).find((f) => f.id === "theme")!;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t("Theme teilen")} onClick={onClose}>
      <div ref={sheetRef} tabIndex={-1} className="sheet share" onClick={(e) => e.stopPropagation()}>
        <div className="wh-head">
          <h2>{t("Teilen")}: <span className="share-name">{name}</span></h2>
          <span className="grow" />
          <button type="button" className="ghost icon" onClick={onClose} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
        </div>
        <div className="pad share-body">
          {!own.pair && (
            <label className="check share-pair">
              <input type="checkbox" checked={asPair} onChange={(e) => setAsPair(e.target.checked)} />
              <span>{t("Als Paar teilen – hell + dunkel, folgt dem System")}</span>
            </label>
          )}
          <ul className="share-colors" aria-label={t("Hauptfarben")}>
            {colors.map(([label, hex]) => (
              <li key={label}><i style={{ background: hex }} aria-hidden="true" /><span>{label}</span><code>{hex}</code></li>
            ))}
          </ul>

          <section>
            <h3>{t("Link")}</h3>
            <p className="hint">{t("Der Link enthält das ganze Theme (ohne Bild) – nichts wird hochgeladen. Wer ihn öffnet, sieht es sofort; in der App genügt Einfügen.")}</p>
            <div className="share-row">
              <input className="name" readOnly value={link} aria-label={t("Theme-Link")} onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="primary" onClick={() => onCopy(link, t("Link kopiert – wer ihn öffnet, sieht genau dieses Theme (ohne Bild)"))}>{t("Link kopieren")}</button>
              {canNativeShare() && (
                <button type="button" className="ghost" onClick={() => void navigator.share({ title: name, text: t("Theme „{name}“ aus Theme Studio", { name }), url: link }).catch(() => undefined)}>{t("Teilen …")}</button>
              )}
            </div>
          </section>

          <section>
            <div className="share-title">
              <h3>{t("Text für einen Post")}</h3>
              <div className="seg seg-sm" role="group" aria-label={t("Format")}>
                <button type="button" aria-pressed={format === "text"} onClick={() => setFormat("text")}>{t("Text")}</button>
                <button type="button" aria-pressed={format === "markdown"} onClick={() => setFormat("markdown")}>Markdown</button>
              </div>
            </div>
            <p className="hint">{format === "markdown"
              ? t("Mit Farbtabelle – für Reddit, GitHub oder Discord.")
              : t("Name, Variante, Hauptfarben und Link – für Messenger und überall sonst.")}</p>
            <textarea className="share-post" readOnly value={post} rows={format === "markdown" ? 8 : 5} aria-label={t("Text für einen Post")} spellCheck={false} />
            <div className="share-row end">
              <button type="button" className="ghost" onClick={() => onCopy(post, t("Text kopiert"))}>{t("Text kopieren")}</button>
            </div>
          </section>

          <section>
            <div className="share-title">
              <h3>{t("Bild")}</h3>
              <div className="seg seg-sm" role="group" aria-label={t("Bildformat")}>
                <button type="button" aria-pressed={cardFormat === "wide"} onClick={() => setCardFormat("wide")}>{t("Quer")} 1200×630</button>
                <button type="button" aria-pressed={cardFormat === "square"} onClick={() => setCardFormat("square")}>{t("Quadrat")} 1080×1080</button>
              </div>
            </div>
            <p className="hint">{image
              ? t("Wallpaper, Terminal und Farben auf einer Karte – zum Posten, wo Links keine Vorschau zeigen.")
              : t("Farben und Terminal auf einer Karte – ohne Wallpaper, weil das Theme kein Bild hat.")}</p>
            <canvas ref={canvasRef} className={`share-card ${cardFormat}`} role="img" aria-label={t("Vorschau der Theme-Karte")} data-ready={cardReady || undefined} />
            <div className="share-row end">
              {canCopyImage() && <button type="button" className="ghost" disabled={!cardReady} onClick={() => void copyCard()}>{t("Bild kopieren")}</button>}
              <button type="button" className="ghost" disabled={!cardReady} onClick={() => void downloadCard()}>{t("Bild herunterladen")}</button>
            </div>
          </section>

          <section>
            <h3>{t("Datei")}</h3>
            <div className="share-row">
              <p className="hint grow">{t("Die Theme-Datei (.theme.json) lässt sich überall importieren, auch ohne Internet – zum Aufheben oder per Mail.")}</p>
              <button type="button" className="ghost" onClick={() => { const f = themeFile(); onDownload(f.filename, f.text); }}>{t("Theme-Datei herunterladen")}</button>
            </div>
          </section>
        </div>
        <div className="wh-foot">
          <span className="grow" />
          <button type="button" className="ghost" onClick={onClose}>{t("Schließen")}</button>
        </div>
      </div>
    </div>
  );
}
