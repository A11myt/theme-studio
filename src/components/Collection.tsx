// Sammlung: alle gespeicherten Themes als Karten – Favoriten, Suche, Sortierung, Umbenennen, Duplizieren, Löschen.
import { useEffect, useMemo, useState } from "react";
import { argbFromHex, effectiveSource, palette, SCHEMES } from "../lib/color";
import { Hct } from "@material/material-color-utilities";
import { DEFAULT_FONTS } from "../lib/fonts";
import type { StoredTheme } from "../lib/store";
import { Desktop, type Os } from "./Desktop";
import { MoreMenu } from "./MoreMenu";
import { comboText, shortcuts } from "../lib/keys";
import { t } from "../lib/i18n";
import { modeLabel, otherMode, pairPalettes } from "../lib/modes";
import type { Palette, ThemeSettings } from "../lib/color";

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
  onShareMany?: (themes: StoredTheme[]) => void;   // mehrere ausgewählte Themes als ein Link/eine Datei teilen
}

/** Vorschau einer Karte: bei einem Paar diagonal geteilt – links der Standard-Modus, rechts der andere. */
function Thumb({ settings, c, ...rest }: { settings: ThemeSettings; c: Palette } & Omit<Parameters<typeof Desktop>[0], "c">) {
  if (!settings.pair) return <Desktop c={c} {...rest} />;
  const other = pairPalettes(settings)[otherMode(settings.mode)];
  return (
    <span className="tc-pair">
      <Desktop c={c} {...rest} />
      <span className="tc-pair-other" aria-hidden="true"><Desktop c={other} {...rest} /></span>
    </span>
  );
}

/** Farbstreifen unter dem Namen – bei einem Paar beide Hälften (Standard zuerst). */
function Strips({ settings, c }: { settings: ThemeSettings; c: Palette }) {
  const strip = (p: Palette, key?: string) => <span className="strip" key={key}>{[p.primary, p.secondary, p.tertiary, p.surface].map((x, i) => <i key={i} style={{ background: x }} />)}</span>;
  if (!settings.pair) return strip(c);
  const other = pairPalettes(settings)[otherMode(settings.mode)];
  return <span className="tc-strips" title={modeLabel(settings)}>{strip(c, "a")}{strip(other, "b")}</span>;
}

/** Bis zu so vielen Themes füllt eine Tipp-Karte die sonst leere Fläche. */
export const TIP_MAX_THEMES = 3;

type Sort = "neu" | "name" | "farbe";

export function Collection({ themes, urls, os, onOpen, onUpdate, onDuplicate, onDelete, onShare, onApply, onImport, onNew, onBackup, onShareMany }: Props) {
  const [applying, setApplying] = useState<string>();
  const [q, setQ] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("neu");
  const [renaming, setRenaming] = useState<string>();
  const [confirmDel, setConfirmDel] = useState<string>();
  // Auswahl für „Mehrere teilen“: null = aus
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const togglePick = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  useEffect(() => {
    if (!picked) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector(".overlay")) setPicked(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [picked]);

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
        {(onBackup || onImport || onShareMany) && <MoreMenu label={t("Weitere Aktionen für die Sammlung")} items={[
          ...(onShareMany && themes.length > 1 ? [{ label: t("Mehrere teilen …"), onSelect: () => setPicked(new Set()) }] : []),
          ...(onImport ? [{ label: t("Theme-Datei importieren …"), onSelect: onImport }] : []),
          ...(onBackup ? [{ label: t("Sichern & wiederherstellen …"), onSelect: onBackup }] : []),
        ]} />}
      </div>
      {picked && onShareMany && (
        <div className="pick-bar" role="region" aria-label={t("Auswahl zum Teilen")}>
          <span className="grow" data-testid="pick-count">{picked.size
            ? t(picked.size === 1 ? "1 Theme ausgewählt" : "{n} Themes ausgewählt", { n: picked.size })
            : t("Themes zum Teilen antippen – z. B. mehrere zum selben Wallpaper.")}</span>
          <button type="button" className="ghost" onClick={() => setPicked(picked.size === shown.length ? new Set() : new Set(shown.map((x) => x.id)))}>
            {picked.size === shown.length ? t("Keine") : t("Alle")}</button>
          <button type="button" className="ghost" onClick={() => setPicked(null)}>{t("Abbrechen")}</button>
          <button type="button" className="primary" disabled={picked.size < 2}
            onClick={() => { onShareMany(shown.filter((x) => picked.has(x.id))); setPicked(null); }}>{t("Teilen …")}</button>
        </div>
      )}
      {!shown.length && <p className="empty">{t("Nichts gefunden.")}</p>}
      <ul className="theme-grid">
        {shown.map((th) => {
          const c = palette(th.settings);
          const f = th.fonts ?? DEFAULT_FONTS;
          return (
            <li key={th.id} className={`theme-card ${picked?.has(th.id) ? "picked" : ""}`}>
              {picked ? (
                <label className="tc-preview tc-pick">
                  <input type="checkbox" checked={picked.has(th.id)} onChange={() => togglePick(th.id)} aria-label={t("{name} auswählen", { name: th.name })} />
                  <Thumb settings={th.settings} c={c} os={os} image={th.imageId ? urls[th.imageId] : undefined} fonts={f} />
                </label>
              ) : (
              <button type="button" className="tc-preview" onClick={() => onOpen(th)} title={t("Öffnen")} aria-label={t("Theme {name} öffnen", { name: th.name })}>
                <Thumb settings={th.settings} c={c} os={os} image={th.imageId ? urls[th.imageId] : undefined} fonts={f} />
              </button>
              )}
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
                    <small>{[SCHEMES[th.settings.scheme].label, modeLabel(th.settings), f.mono].filter(Boolean).join(" · ")}</small>
                  </span>
                )}
                <Strips settings={th.settings} c={c} />
              </div>
              {!picked && <div className="tc-actions">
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
              </div>}
            </li>
          );
        })}
        {!picked && themes.length <= TIP_MAX_THEMES && shown.length === themes.length && (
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
