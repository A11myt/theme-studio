import { useState } from "react";
import { X } from "lucide-react";
import { OsToggle } from "../components/OsToggle";
import { StepHead } from "../components/StepLayout";

type View = "desktop" | "apps" | "palette";
import { AppPreviews } from "../components/AppPreviews";
import { Desktop, type Os } from "../components/Desktop";
import { Readability } from "../components/Readability";
import { TerminalPreview } from "../components/TerminalPreview";
import { onColor, palette, SCHEMES, type Mode } from "../lib/color";
import { grade, PARTNER, ratio } from "../lib/contrast";
import { PALETTE_GROUPS, type Studio } from "../useStudio";
import { t } from "../lib/i18n";
import { inMode, modeLabel } from "../lib/modes";

export function VorschauPane({ s }: { s: Studio }) {
  const { settings, os, setOs, onlyOs, editRole, setEditRole, fonts, bothModes, setBothModes, prompt, pal, copy, setOverride, bg } = s;
  const both = bothModes || !!settings.pair;   // Paare immer nebeneinander
  const [view, setViewState] = useState<View>(() => { try { return (localStorage.getItem("theme-studio-preview") as View) || "desktop"; } catch { return "desktop"; } });
  const setView = (v: View) => { setViewState(v); try { localStorage.setItem("theme-studio-preview", v); } catch { /* egal */ } };
  return (
    <div className="pane vorschau-pane">
        <section className="card detail" id="vorschau" aria-labelledby="step-vorschau-title">
          <StepHead step="vorschau" hint={t("Alles zusammen prüfen: Desktop, Programme und Lesbarkeit. Farben lassen sich hier einzeln anpassen.")} />
          <div className="detail-head">
            <div className="seg view-tabs" role="tablist" aria-label={t("Ansicht")}>
              {([["desktop", t("Desktop")], ["apps", t("Programme")], ["palette", t("Palette & Lesbarkeit"), t("Palette")]] as [View, string, string?][]).map(([v, l, short]) => (
                <button key={v} type="button" role="tab" aria-selected={view === v} aria-pressed={view === v} onClick={() => setView(v)} aria-label={short ? l : undefined}>
                  {short ? <><span className="lbl-full">{l}</span><span className="lbl-short" aria-hidden="true">{short}</span></> : l}
                </button>
              ))}
            </div>
            <p className="stage-title"><b>{SCHEMES[settings.scheme].label}</b><span>{modeLabel(settings)}</span></p>
            <span className="grow" />
            {view === "desktop" && both && !onlyOs && <OsToggle os={os} onChange={setOs} />}
            {view === "desktop" && <label className="check"><input type="checkbox" checked={both} disabled={!!settings.pair} onChange={(e) => setBothModes(e.target.checked)} />{" "}{t("Hell und dunkel nebeneinander")}</label>}
          </div>
          <div className="view-body">
          {view === "desktop" && (both ? (
            <div className="big">
              {(["light", "dark"] as Mode[]).map((m) => (
                <Desktop key={m} c={palette(inMode(settings, m))} os={onlyOs ?? os} image={bg} size="large" fonts={fonts} />
              ))}
            </div>
          ) : (
            <div className="big">
              {(onlyOs ? [onlyOs] : ["linux", "windows"] as Os[]).map((o) => <Desktop key={o} c={pal} os={o} image={bg} size="large" fonts={fonts} />)}
            </div>
          ))}
          {view === "apps" && (
            <div className="apps-view">
              <TerminalPreview c={pal} t={settings} fonts={fonts} prompt={prompt.enabled ? prompt : undefined} os={s.onlyOs} />
              <AppPreviews c={pal} fonts={fonts} />
            </div>
          )}
          {view === "palette" && (
          <div className="palette-view">
          <Readability c={pal} />
          <div>
          {editRole && (() => {
            const cur = (pal as Record<string, string>)[editRole];
            const orig = (palette({ ...settings, overrides: undefined }) as Record<string, string>)[editRole];
            const partner = PARTNER[editRole] ? (pal as Record<string, string>)[PARTNER[editRole]] : undefined;
            return (
              <div className="role-editor">
                <b>{editRole.replace(/_/g, " ")}</b>
                <input type="color" value={cur} onChange={(e) => setOverride(editRole, e.target.value)} aria-label={t("Farbe wählen")} />
                <code>{cur}</code>
                {settings.overrides?.[editRole] && <small className="empty">{t("vorher")}{" "}<i className="sw inline" style={{ background: orig }} /> {orig}</small>}
                {partner && <span className={`badge ${grade(ratio(cur, partner))}`}>{t("Kontrast")}{" "}{ratio(cur, partner).toFixed(1)}</span>}
                <span className="grow" />
                <button type="button" className="ghost" onClick={() => copy(cur)}>{t("Kopieren")}</button>
                {settings.overrides?.[editRole] && <button type="button" className="ghost" onClick={() => setOverride(editRole, undefined)}>{t("Zurücksetzen")}</button>}
                <button type="button" className="ghost icon" onClick={() => setEditRole(undefined)} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
              </div>
            );
          })()}
          <div className="palette">
            {PALETTE_GROUPS.map(([title, roles]) => (
              <div key={title}>
                <h3>{t(title)}</h3>
                <div className="swatches">
                  {roles.map((r) => {
                    const hex = (pal as Record<string, string>)[r];
                    const partner = PARTNER[r] ? (pal as Record<string, string>)[PARTNER[r]] : undefined;
                    const cr = partner ? ratio(hex, partner) : 0;
                    return (
                      <button key={r} type="button" className={`swatch ${editRole === r ? "editing" : ""}`} style={{ background: hex, color: partner ?? onColor(hex) }}
                        onClick={() => setEditRole(editRole === r ? undefined : r)} aria-pressed={editRole === r}
                        title={t("Klicken zum Bearbeiten") + (partner ? t(" · Kontrast zu {role}: {r}", { role: PARTNER[r].replace(/_/g, " "), r: cr.toFixed(1) }) : "")}>
                        <span>{settings.overrides?.[r] ? "✎ " : ""}{r.replace(/_/g, " ")}</span>
                        <code>{hex}{partner && <b className={`dot ${grade(cr)}`} />}</code>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          </div>
          </div>
          )}
          </div>
        </section>
    </div>
  );
}
