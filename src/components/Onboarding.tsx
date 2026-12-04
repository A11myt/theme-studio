// Leerer Startzustand (noch kein Wallpaper): kurz erklären, wie die App funktioniert, und einen
// Einstieg ohne eigenes Bild anbieten – ein lokal berechnetes Beispiel-Wallpaper.
import { useRef } from "react";
import { ImagePlus, Sparkles } from "lucide-react";
import { isTauri } from "../lib/platform";
import { sampleWallpaper } from "../lib/sample";
import { t } from "../lib/i18n";

interface Props {
  busy: boolean;
  addImages: (files: File[]) => Promise<void>;
}

export function Onboarding({ busy, addImages }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const steps = [
    [t("Wallpaper hinzufügen"), t("Bild wählen oder auf die Vorschau ziehen – die Ausgangsfarben werden daraus erkannt.")],
    [t("Variante wählen"), t("Neun Varianten aus derselben Farbe, Tasten 1–9. Kontrast und Farbton feinjustieren.")],
    [isTauri ? t("Anwenden oder exportieren") : t("Exportieren"),
      t("Als Datei für Terminal, Editor & Co. herunterladen oder in der Sammlung speichern.")],
  ];
  return (
    <section className="onboarding" aria-labelledby="onboarding-title">
      <h3 id="onboarding-title">{t("So entsteht dein Theme")}</h3>
      <ol>
        {steps.map(([title, text], i) => (
          <li key={i}><b>{title}</b><span>{text}</span></li>
        ))}
      </ol>
      <div className="onboarding-actions">
        <button type="button" className="primary" disabled={busy} onClick={() => fileInput.current?.click()}>
          <ImagePlus size={15} aria-hidden="true" />{t("Wallpaper wählen …")}
        </button>
        <button type="button" className="ghost" disabled={busy}
          onClick={async () => void addImages([await sampleWallpaper(`${t("beispiel")}.png`)])}>
          <Sparkles size={15} aria-hidden="true" />{t("Mit Beispielbild ausprobieren")}
        </button>
      </div>
      <small className="field-hint">{t("Bilder bleiben auf deinem Gerät – nichts wird hochgeladen.")}</small>
      <input ref={fileInput} type="file" accept="image/*" multiple hidden aria-label={t("Wallpaper wählen …")}
        onChange={(e) => { const f = [...(e.target.files ?? [])]; if (f.length) void addImages(f); e.target.value = ""; }} />
    </section>
  );
}
