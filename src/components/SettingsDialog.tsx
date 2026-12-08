// Einstellungen der App (pro Rechner): Speicherorte für Wallpaper und Exporte.
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useDialog } from "../lib/useDialog";
import { isTauri } from "../lib/platform";
import { pickFolder, type AppSettings } from "../lib/settings";
import { setLang, t, useLang } from "../lib/i18n";
import type { Detected, SystemChoice } from "../lib/system";
import { SystemSettings } from './SystemSettings';

const tabs = ['general', 'background'] as const;

interface Props {
  value: AppSettings;
  singleKeys: boolean;
  onSingleKeys: (on: boolean) => void;
  system: SystemChoice;
  detected?: Detected;
  onSystem: (c: SystemChoice) => void;
  onSave: (s: AppSettings) => void;
  onClose: () => void;
  onBackup: () => void;     // Sammlung sichern & wiederherstellen öffnen
}

export function SettingsDialog({ value, singleKeys, onSingleKeys, system, detected, onSystem, onSave, onClose, onBackup }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef);
  const [s, setS] = useState(value);
  const [tab, setTab] = useState<typeof tabs[number]>('general');
  const lang = useLang();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const choose = async (key: "wallpaperDir" | "exportDir") => {
    const dir = await pickFolder(s[key]);
    if (dir) setS({ ...s, [key]: dir });
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t("Einstellungen")} onClick={onClose}>
      <div ref={sheetRef} tabIndex={-1} className="sheet settings" onClick={(e) => e.stopPropagation()}>
        <div className="wh-head">
          <h2>{t("Einstellungen")}</h2>
          <span className="grow" />
          <button type="button" className="ghost icon" onClick={onClose} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
        </div>
        <div className="settings-tabs" role="tablist" aria-label={t('Einstellungen')}>
          {tabs.map(id => <button key={id} type="button" role="tab" id={`option-${id}`} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} aria-controls="options-panel" onClick={() => setTab(id)} onKeyDown={e => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            const next = e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs[tabs.length - 1] : tabs[(tabs.indexOf(id) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
            setTab(next); document.getElementById(`option-${next}`)?.focus();
          }}>{id === 'general' ? t('Allgemein') : t('Autostart & Dienste')}</button>)}
        </div>
        <div role="tabpanel" id="options-panel" aria-labelledby={`option-${tab}`} className="settings-content">
        {tab === 'background' ? (isTauri && detected?.system === 'windows' ? <SystemSettings /> : <p className="hint pad">{t('Autostart, Infobereich und Hintergrunddienste lassen sich in der Windows-Desktop-App verwalten.')}</p>) : <>
        {!isTauri ? (
          <p className="empty pad">{t("Speicherorte gibt es in der Desktop-App. Im Browser landen Dateien im Download-Ordner des Browsers.")}</p>
        ) : (
          <div className="pad form">
            <label>
              <span>{t("Wallpaper-Ordner")}<small>{t("wallhaven-Bilder werden hier gespeichert")}</small></span>
              <div className="pick">
                <input className="name" value={s.wallpaperDir} onChange={(e) => setS({ ...s, wallpaperDir: e.target.value })} />
                <button type="button" className="ghost" onClick={() => choose("wallpaperDir")}>{t("Wählen …")}</button>
              </div>
            </label>
            <label>
              <span>{t("Export-Ordner")}<small>{t("„Herunterladen“ speichert Theme-Dateien, VS-Code-Erweiterung usw. hier")}</small></span>
              <div className="pick">
                <input className="name" value={s.exportDir} onChange={(e) => setS({ ...s, exportDir: e.target.value })} />
                <button type="button" className="ghost" onClick={() => choose("exportDir")}>{t("Wählen …")}</button>
              </div>
            </label>
            <label className="check">
              <input type="checkbox" checked={s.askOnSave} onChange={(e) => setS({ ...s, askOnSave: e.target.checked })} />
              <span>{t("Beim Speichern jedes Mal nach dem Ort fragen")}</span>
            </label>
          </div>
        )}
        <div className="pad form">
          <div className="lang-row">
            <span>{t("System")}<small>{t("wofür „Anwenden“ Themes einrichtet")}</small></span>
            <div className="seg" role="group" aria-label={t("System")}>
              <button type="button" aria-pressed={system === "auto"} onClick={() => onSystem("auto")}
                title={detected ? t("erkannt: {name}", { name: detected.name }) : undefined}>
                {t("Automatisch")}{detected ? ` (${detected.system === "windows" ? "Windows" : "Linux"})` : ""}</button>
              <button type="button" aria-pressed={system === "windows"} onClick={() => onSystem("windows")}>Windows</button>
              <button type="button" aria-pressed={system === "linux"} onClick={() => onSystem("linux")}>Linux</button>
            </div>
          </div>
          {detected && system !== "auto" && system !== detected.system &&
            <small className="warn">{t("Achtung: Die App läuft auf {name} – Anwenden für {sys} wird hier vermutlich nicht funktionieren.", { name: detected.name, sys: system === "windows" ? "Windows" : "Linux" })}</small>}
          <div className="lang-row">
            <span>{t("Sprache")}</span>
            <div className="seg" role="group" aria-label={t("Sprache")}>
              <button type="button" aria-pressed={lang === "de"} onClick={() => setLang("de")}>Deutsch</button>
              <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
            </div>
          </div>
          <div className="lang-row">
            <span>{t("Sammlung")}<small>{t("alle Themes als ZIP sichern oder auf einem anderen Rechner zurückspielen")}</small></span>
            <button type="button" className="ghost" onClick={onBackup}>{t("Sichern & wiederherstellen …")}</button>
          </div>
          <label className="check">
            <input type="checkbox" checked={singleKeys} onChange={(e) => onSingleKeys(e.target.checked)} />
            <span>{t("Einzeltasten-Kürzel (1–9 Variante, D/H dunkel/hell, Z Zufall, B Seitenleiste)")}<small>{" "}{t("– ausschalten, falls du Spracheingabe oder einen Screenreader nutzt")}</small></span>
          </label>
          <p className="hint privacy" data-testid="privacy-note">
            <b>{t("Datenschutz")}:</b>{" "}
            {t("Kein Konto, keine Nutzungsdaten. Bilder, Themes und Sammlung bleiben auf diesem Gerät, geteilte Links tragen das Theme nur in der Adresse.")}{" "}
            {isTauri
              ? t("Ins Internet geht die App nur für die wallhaven-Suche (wallhaven.cc), Nerd Fonts (GitHub) und die Update-Prüfung beim Start (GitHub Releases).")
              : t("Diese Webseite liegt auf GitHub Pages; die wallhaven-Suche gibt es nur in der Desktop-App.")}
          </p>
        </div>
        </>}
        </div>
        <div className="wh-foot">
          <span className="grow" />
          <button type="button" className="ghost" onClick={onClose}>{t("Schließen")}</button>
          <button type="button" className="primary" onClick={() => { onSave(s); onClose(); }}>{t("Übernehmen")}</button>
        </div>
      </div>
    </div>
  );
}
