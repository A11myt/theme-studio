// Mehrere Themes auf einmal teilen (Auswahl in der Sammlung oder Hell/Dunkel-Paar): ein Link, ein Text für einen Post
// und eine Datei. Wer den Link öffnet, kann zwischen den Themes wechseln und alle auf einmal speichern.
import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { palette, SCHEMES } from "../lib/color";
import { t } from "../lib/i18n";
import { MAX_SET, shareSetLink, themeSetFile, type SharedTheme } from "../lib/share";
import { setPostText, type PostFormat } from "../lib/sharePost";
import { useDialog } from "../lib/useDialog";
import { modeLabel } from "../lib/modes";

interface Props {
  themes: SharedTheme[];
  onClose: () => void;
  onCopy: (text: string, message: string) => void;
  onDownload: (filename: string, text: string) => void;
}

/** Ab dieser Länge kürzen manche Messenger/Foren Links – dann auf die Datei hinweisen. */
const LONG_LINK = 2000;

export function ShareSetDialog({ themes: all, onClose, onCopy, onDownload }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const themes = all.slice(0, MAX_SET);
  const [format, setFormat] = useState<PostFormat>("text");
  const link = useMemo(() => shareSetLink(themes), [all]);   // eslint-disable-line react-hooks/exhaustive-deps
  const post = useMemo(() => setPostText(format, themes, link), [format, link]);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t("Mehrere Themes teilen")} onClick={onClose}>
      <div ref={sheetRef} tabIndex={-1} className="sheet share" onClick={(e) => e.stopPropagation()}>
        <div className="wh-head">
          <h2>{t("{n} Themes teilen", { n: themes.length })}</h2>
          <span className="grow" />
          <button type="button" className="ghost icon" onClick={onClose} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
        </div>
        <div className="pad share-body">
          <ul className="share-set" aria-label={t("Themes")}>
            {themes.map((x, i) => {
              const c = palette(x.settings);
              return (
                <li key={i}>
                  <span className="strip" aria-hidden="true">{[c.primary, c.secondary, c.tertiary, c.surface].map((h, j) => <i key={j} style={{ background: h }} />)}</span>
                  <b>{x.name}</b>
                  <small>{SCHEMES[x.settings.scheme].label} · {modeLabel(x.settings)}</small>
                </li>
              );
            })}
          </ul>
          {all.length > MAX_SET && <p className="warn">{t("Es werden nur die ersten {n} Themes geteilt.", { n: MAX_SET })}</p>}

          <section>
            <h3>{t("Link")}</h3>
            <p className="hint">{t("Ein Link für alle – nichts wird hochgeladen. Wer ihn öffnet, kann zwischen den Themes wechseln und alle auf einmal speichern.")}</p>
            <div className="share-row">
              <input className="name" readOnly value={link} aria-label={t("Link für alle Themes")} onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="primary" onClick={() => onCopy(link, t("Link kopiert – er enthält {n} Themes (ohne Bilder)", { n: themes.length }))}>{t("Link kopieren")}</button>
            </div>
            {link.length > LONG_LINK && <p className="hint">{t("Der Link ist lang ({n} Zeichen) – manche Messenger kürzen ihn. Die Datei klappt immer.", { n: link.length })}</p>}
          </section>

          <section>
            <div className="share-title">
              <h3>{t("Text für einen Post")}</h3>
              <div className="seg seg-sm" role="group" aria-label={t("Format")}>
                <button type="button" aria-pressed={format === "text"} onClick={() => setFormat("text")}>{t("Text")}</button>
                <button type="button" aria-pressed={format === "markdown"} onClick={() => setFormat("markdown")}>Markdown</button>
              </div>
            </div>
            <textarea className="share-post" readOnly value={post} rows={Math.min(10, themes.length + (format === "markdown" ? 6 : 3))} aria-label={t("Text für einen Post")} spellCheck={false} />
            <div className="share-row end">
              <button type="button" className="ghost" onClick={() => onCopy(post, t("Text kopiert"))}>{t("Text kopieren")}</button>
            </div>
          </section>

          <section>
            <h3>{t("Datei")}</h3>
            <div className="share-row">
              <p className="hint grow">{t("Eine Datei mit allen Themes – importieren oder auf die Bibliothek ziehen, dann wie ein Link durchblättern und speichern.")}</p>
              <button type="button" className="ghost" onClick={() => { const f = themeSetFile(themes); onDownload(f.filename, f.text); }}>{t("Datei herunterladen")}</button>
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
