// Ankunft eines geteilten Themes (Link geöffnet oder eingefügt): sagt, was passiert ist, und bietet die nächsten
// Schritte an – speichern, passendes Wallpaper suchen, zurück zum vorher offenen Theme.
import { X } from "lucide-react";
import type { ThemeSettings } from "../lib/color";
import { t } from "../lib/i18n";
import type { StoredTheme } from "../lib/store";
import type { SharedArrival } from "../useStudio";

interface Props {
  arrival: SharedArrival;
  settings: ThemeSettings;
  themes: StoredTheme[];
  onSave: () => void;
  onWallpaper?: () => void;     // nur, wo die wallhaven-Suche geht
  onBack: () => void;
  onClose: () => void;
}

const same = (a: ThemeSettings, b: ThemeSettings) =>
  a.source === b.source && a.scheme === b.scheme && a.mode === b.mode && a.contrast === b.contrast &&
  JSON.stringify(a.tune ?? null) === JSON.stringify(b.tune ?? null) && JSON.stringify(a.overrides ?? {}) === JSON.stringify(b.overrides ?? {});

export function SharedBanner({ arrival, settings, themes, onSave, onWallpaper, onBack, onClose }: Props) {
  const saved = themes.some((x) => same(x.settings, settings));
  return (
    <div className="update-banner shared-banner" role="status" aria-label={t("Geteiltes Theme")}>
      <span className="shared-text">
        <b>{t("Geteiltes Theme „{name}“ geöffnet.", { name: arrival.name })}</b>{" "}
        <span className="empty">{saved
          ? t("Es ist schon in deiner Sammlung.")
          : t("Das Wallpaper reist nicht mit – such dir eins aus oder nimm ein eigenes.")}</span>
      </span>
      <span className="shared-actions">
        {!saved && <button type="button" className="primary" onClick={onSave}>{t("In Sammlung speichern")}</button>}
        {onWallpaper && <button type="button" className="ghost" onClick={onWallpaper}>{t("Passendes Wallpaper suchen")}</button>}
        {arrival.before && <button type="button" className="ghost" onClick={onBack}>{t("Zurück zu meinem Theme")}</button>}
        <button type="button" className="ghost icon" onClick={onClose} aria-label={t("Hinweis schließen")}><X size={16} aria-hidden="true" /></button>
      </span>
    </div>
  );
}
