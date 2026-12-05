// Übersicht aller Tastenkürzel – öffnet mit „?“ oder über ⋯ Mehr. Einzeltasten-Kürzel erscheinen nur, wenn sie an sind.
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useDialog } from "../lib/useDialog";
import { t } from "../lib/i18n";
import { comboKeys, comboText, isMac, shortcuts } from "../lib/keys";

interface Props { singleKeys: boolean; onClose: () => void }

export function ShortcutsDialog({ singleKeys, onClose }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => (e.key === "Escape" || e.key === "?") && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const k = shortcuts();
  const groups: [string, [string[], string][]][] = [
    [t("Immer"), [
      [comboKeys(k.save), t("Theme in der Sammlung speichern")],
      [comboKeys(k.undo), t("Rückgängig")],
      [comboKeys(k.redo), t("Wiederholen")],
      [comboKeys(k.tab("1–6")), t("Bereich wechseln (Farbe … Sammlung)")],
    ]],
    [t("Einzeltasten"), [
      [["1–9"], t("Variante wählen (im Bereich Farbe)")],
      [["D"], t("Dunkler Modus")],
      [["H"], t("Heller Modus")],
      [["Z"], t("Zufälliges Theme")],
      [["B"], t("Bild-Bibliothek ein-/ausblenden")],
      [["?"], t("Diese Übersicht")],
    ]],
  ];

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t("Tastenkürzel")} onClick={onClose}>
      <div ref={sheetRef} tabIndex={-1} className="sheet shortcuts" onClick={(e) => e.stopPropagation()}>
        <div className="wh-head">
          <h2>{t("Tastenkürzel")}</h2>
          <span className="grow" />
          <button type="button" className="ghost icon" onClick={onClose} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
        </div>
        <div className="shortcuts-body">
          {groups.map(([title, rows]) => (
            <section key={title}>
              <h3>{title}</h3>
              {title === t("Einzeltasten") && !singleKeys &&
                <p className="hint">{t("Einzeltasten-Kürzel sind in den Einstellungen ausgeschaltet.")}</p>}
              <dl className={title === t("Einzeltasten") && !singleKeys ? "off" : ""}>
                {rows.map(([keys, what]) => (
                  <div key={what}>
                    <dt>{keys.map((k, i) => <span key={k}>{i > 0 && !isMac && "+"}<kbd>{k}</kbd></span>)}</dt>
                    <dd>{what}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <p className="hint">{t("Außer {ctrl} greifen Kürzel nicht, solange du in einem Textfeld tippst oder ein Dialog offen ist.", { ctrl: comboText(k.save) })}</p>
        </div>
      </div>
    </div>
  );
}
