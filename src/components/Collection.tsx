// Sammlung: alle gespeicherten Themes als Karten – Favoriten, Suche, Sortierung, Umbenennen, Duplizieren, Löschen.
import { useMemo, useState } from "react";
import { argbFromHex, effectiveSource, palette, SCHEMES } from "../lib/color";
import { Hct } from "@material/material-color-utilities";
import { DEFAULT_FONTS } from "../lib/fonts";
import type { StoredTheme } from "../lib/store";
import { Desktop, type Os } from "./Desktop";
import { MoreMenu } from "./MoreMenu";
import { comboText, shortcuts } from "../lib/keys";
import { t } from "../lib/i18n";

interface Props {
  themes: StoredTheme[];
  urls: Record<string, string>;      // Bild-URLs nach Bild-ID
  os: Os;
  onOpen: (t: StoredTheme) => void;
  onUpdate: (t: StoredTheme) => void;
  onDuplicate: (t: StoredTheme) => void;
  onDelete: (id: string) => void;
  onShare: (t: StoredTheme) => void;
  onApply?: (t: StoredTheme) => Promise<void>;   // direkt anwenden (Desktop-App unter Windows)
  onImport?: () => void;                           // Theme-Datei importieren (Dateiauswahl öffnen)
  onNew?: () => void;                              // zum Bereich Farbe, neues Theme bauen
  onBackup?: () => void;                           // Sammlung sichern & wiederherstellen
}

/** Bis zu so vielen Themes füllt eine Tipp-Karte die sonst leere Fläche. */
export const TIP_MAX_THEMES = 3;

type Sort = "neu" | "name" | "farbe";

export function Collection({ themes, urls, os, onOpen, onUpdate, onDuplicate, onDelete, onShare, onApply, onImport, onNew, onBackup }: Props) {
  const [applying, setApplying] = useState<string>();
  const [q, setQ] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("neu");
  const [renaming, setRenaming] = useState<string>();
  const [confirmDel, setConfirmDel] = useState<string>();

  const shown = useMemo(() => {
    const hue = (t: StoredTheme) => Hct.fromInt(argbFromHex(effectiveSource(t.settings))).hue;
    const list = themes.filter((t) => (!favOnly || t.favorite) && t.name.toLowerCase().includes(q.toLowerCase()));
    return list.sort((a, b) =>
      (Number(!!b.favorite) - Number(!!a.favorite)) ||
      (sort === "name" ? a.name.localeCompare(b.name) : sort === "farbe" ? hue(a) - hue(b) : b.created - a.created));
  }, [themes, q, favOnly, sort]);

  if (!themes.length) {
    return (
      <section className="card empty-state">
        <h2>{t("Noch keine Themes gespeichert")}</h2>
        <p className="empty">{t("Bau dir im Bereich Farbe ein Theme und drück oben „Speichern“ ({keys}) – dann taucht es hier auf.", { keys: comboText(shortcuts().save) })}</p>
        <p className="empty">{t("Geteilten Link bekommen? Einfach einfügen ({keys}) – das Theme öffnet sich, mit „Speichern“ landet es hier.", { keys: comboText({ mod: true, key: "V" }) })}</p>
        {(onNew || onImport || onBackup) && (
          <div className="empty-actions">
            {onNew && <button type="button" className="primary" onClick={onNew}>{t("Neues Theme bauen")}</button>}
            {onImport && <button type="button" className="ghost" onClick={onImport}>{t("Theme-Datei importieren …")}</button>}
            {onBackup && <button type="button" className="ghost" onClick={onBackup}>{t("Sicherung wiederherstellen …")}</button>}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="collection">
      <div className="detail-head">
        <h2>{t("Sammlung")}{" "}<small>{themes.length}{" "}{t("Theme")}{themes.length > 1 ? "s" : ""}</small></h2>
        <span className="grow" />
        <input className="name" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Suchen …")} aria-label={t("Themes suchen")} />
        <label className="check"><input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} />{" "}{t("nur ★")}</label>
        <div className="seg" role="group" aria-label={t("Sortieren")}>
          {(["neu", "name", "farbe"] as Sort[]).map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)}>{t({ neu: "Neu", name: "Name", farbe: "Farbe" }[s])}</button>
          ))}
        </div>
        {(onBackup || onImport) && <MoreMenu label={t("Weitere Aktionen für die Sammlung")} items={[
          ...(onImport ? [{ label: t("Theme-Datei importieren …"), onSelect: onImport }] : []),
          ...(onBackup ? [{ label: t("Sichern & wiederherstellen …"), onSelect: onBackup }] : []),
        ]} />}
      </div>
      {!shown.length && <p className="empty">{t("Nichts gefunden.")}</p>}
      <ul className="theme-grid">
        {shown.map((th) => {
          const c = palette(th.settings);
          const f = th.fonts ?? DEFAULT_FONTS;
          return (
            <li key={th.id} className="theme-card">
              <button type="button" className="tc-preview" onClick={() => onOpen(th)} title={t("Öffnen")} aria-label={t("Theme {name} öffnen", { name: th.name })}>
                <Desktop c={c} os={os} image={th.imageId ? urls[th.imageId] : undefined} fonts={f} />
              </button>
              <div className="tc-body">
                <button type="button" className={`star ${th.favorite ? "on" : ""}`} aria-pressed={!!th.favorite}
                  aria-label={th.favorite ? t("Aus Favoriten entfernen") : t("Zu Favoriten")} onClick={() => onUpdate({ ...th, favorite: !th.favorite })}>
                  {th.favorite ? "★" : "☆"}
                </button>
                {renaming === th.id ? (
                  <input className="name" autoFocus defaultValue={th.name} aria-label={t("Neuer Name")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { onUpdate({ ...th, name: e.currentTarget.value.trim() || th.name }); setRenaming(undefined); }
                      if (e.key === "Escape") setRenaming(undefined);
                    }}
                    onBlur={(e) => { onUpdate({ ...th, name: e.currentTarget.value.trim() || th.name }); setRenaming(undefined); }} />
                ) : (
                  <span className="tc-name" onDoubleClick={() => setRenaming(th.id)}>
                    <b>{th.name}</b>
                    <small>{[SCHEMES[th.settings.scheme].label, th.settings.mode === "dark" ? t("dunkel") : t("hell"), f.mono].filter(Boolean).join(" · ")}</small>
                  </span>
                )}
                <span className="strip">{[c.primary, c.secondary, c.tertiary, c.surface].map((x, i) => <i key={i} style={{ background: x }} />)}</span>
              </div>
              <div className="tc-actions">
                {onApply
                  ? <button type="button" className="primary" disabled={!!applying} onClick={async () => { setApplying(th.id); try { await onApply(th); } finally { setApplying(undefined); } }}>
                      {applying === th.id ? t("Wird angewendet …") : t("Anwenden")}</button>
                  : null}
                <button type="button" className={onApply ? "ghost" : "primary"} onClick={() => onOpen(th)}>{t("Öffnen")}</button>
                <span className="grow" />
                {confirmDel === th.id ? (
                  <>
                    <button type="button" className="ghost" onClick={() => setConfirmDel(undefined)}>{t("Abbrechen")}</button>
                    <button type="button" className="ghost danger" autoFocus onClick={() => { onDelete(th.id); setConfirmDel(undefined); }}>{t("Löschen")}</button>
                  </>
                ) : (
                  <MoreMenu label={t("Weitere Aktionen für {name}", { name: th.name })} items={[
                    { label: t("Umbenennen"), onSelect: () => setRenaming(th.id) },
                    { label: t("Duplizieren"), onSelect: () => onDuplicate(th) },
                    { label: t("Teilen …"), onSelect: () => onShare(th) },
                    { label: t("Löschen …"), onSelect: () => setConfirmDel(th.id) },
                  ]} />
                )}
              </div>
            </li>
          );
        })}
        {themes.length <= TIP_MAX_THEMES && shown.length === themes.length && (
          <li className="theme-card collection-tip" aria-label={t("Tipps zur Sammlung")}>
            <h3>{t("Mehr Themes in die Sammlung")}</h3>
            <ul>
              <li>{t("Teilen: über ⋯ an einer Karte „Teilen …“ – als Link, als Text für einen Post oder als Datei.")}</li>
              <li>{t("Geteilten Link bekommen? Einfach einfügen ({keys}) – das Theme öffnet sich, mit „Speichern“ landet es hier.", { keys: comboText({ mod: true, key: "V" }) })}</li>
              <li>{t("Theme-Dateien (.json) aus dem Export lassen sich genauso wieder öffnen.")}</li>
            </ul>
            <div className="tc-actions">
              {onImport && <button type="button" className="ghost" onClick={onImport}>{t("Theme-Datei importieren …")}</button>}
              {onNew && <button type="button" className="ghost" onClick={onNew}>{t("Neues Theme bauen")}</button>}
            </div>
          </li>
        )}
      </ul>
    </section>
  );
}
