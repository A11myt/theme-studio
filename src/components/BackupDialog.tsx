// Sammlung sichern & wiederherstellen: eine ZIP mit allen Themes (optional mit den Wallpapern der Bibliothek),
// zurückspielen mit Zusammenführen. Öffnet aus der Sammlung (⋯) und aus den Einstellungen.
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { t } from "../lib/i18n";
import type { StoredImage, StoredTheme } from "../lib/store";
import { usedImageIds } from "../lib/backup";
import { useDialog } from "../lib/useDialog";

interface Props {
  themes: StoredTheme[];
  images: StoredImage[];
  onBackup: (withImages: boolean) => Promise<void>;
  onRestore: (file: File) => Promise<string>;
  onClose: () => void;
}

/** Größe lesbar: KB unter 1 MB, darüber MB (eine Nachkommastelle bis 10 MB). */
const size = (bytes: number) => bytes < 1024 * 1024
  ? `${Math.max(1, Math.round(bytes / 1024))} KB`
  : `${(bytes / 1024 / 1024).toLocaleString(undefined, { maximumFractionDigits: bytes < 10 * 1024 * 1024 ? 1 : 0 })} MB`;

export function BackupDialog({ themes, images, onBackup, onRestore, onClose }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const [withImages, setWithImages] = useState(images.length > 0);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const total = images.reduce((n, i) => n + i.blob.size, 0);
  const used = usedImageIds(themes);
  const usedCount = images.filter((i) => used.has(i.id)).length;

  const run = async (job: () => Promise<void>) => { setWorking(true); try { await job(); } finally { setWorking(false); } };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t("Sammlung sichern & wiederherstellen")} onClick={onClose}>
      <div ref={sheetRef} tabIndex={-1} className="sheet backup" onClick={(e) => e.stopPropagation()}>
        <div className="wh-head">
          <h2>{t("Sammlung sichern & wiederherstellen")}</h2>
          <span className="grow" />
          <button type="button" className="ghost icon" onClick={onClose} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
        </div>
        <div className="pad share-body">
          <p className="hint">{t("Themes und Bilder liegen nur in dieser App bzw. diesem Browser. Eine Sicherung bringt sie auf einen anderen Rechner oder zurück, wenn die Browserdaten gelöscht wurden.")}</p>
          <section>
            <h3>{t("Sichern")}</h3>
            <p data-testid="backup-summary">
              {t(themes.length === 1 ? "1 Theme" : "{n} Themes", { n: themes.length })}
              {images.length > 0 && <>{" · "}{t(images.length === 1 ? "1 Bild in der Bibliothek" : "{n} Bilder in der Bibliothek", { n: images.length })}</>}
            </p>
            {images.length > 0 && (
              <label className="check">
                <input type="checkbox" checked={withImages} onChange={(e) => setWithImages(e.target.checked)} />
                <span>{t("Wallpaper mitsichern ({size})", { size: size(total) })}
                  <small>{" "}{usedCount
                    ? t("– {n} davon gehören zu gespeicherten Themes", { n: usedCount })
                    : t("– ohne Bilder bleiben die Themes vollständig, nur die Vorschau zeigt kein Wallpaper")}</small></span>
              </label>
            )}
            <div className="share-row end">
              <button type="button" className="primary" disabled={working || (!themes.length && !(withImages && images.length))}
                onClick={() => void run(() => onBackup(withImages))}>{t("Sicherung herunterladen")}</button>
            </div>
          </section>
          <section>
            <h3>{t("Wiederherstellen")}</h3>
            <p className="hint">{t("Wird zusammengeführt: Vorhandene Themes bleiben, schon vorhandene werden übersprungen, nichts wird überschrieben.")}</p>
            <div className="share-row end">
              <button type="button" className="ghost" disabled={working} onClick={() => fileRef.current?.click()}>{t("Sicherung öffnen …")}</button>
              <input ref={fileRef} type="file" accept=".zip,application/zip" hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void run(async () => setResult(await onRestore(f)));
                }} />
            </div>
            <p className="backup-result" role="status" aria-live="polite">{result}</p>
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
