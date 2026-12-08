// Fertiger Text zum Teilen (Messenger, Forum, r/unixporn): Name, Variante, Hauptfarben, Schrift und der Theme-Link.
// „text“ = schlicht, eine Zeile je Angabe; „markdown“ = mit Farbtabelle für Reddit, GitHub, Discord.
import { effectiveSource, palette, SCHEMES, type ThemeSettings } from "./color";
import type { Fonts } from "./fonts";
import { t } from "./i18n";

export type PostFormat = "text" | "markdown";

/** Die Farben, die im Post stehen – Reihenfolge wie in der Palette der App. */
export function postColors(settings: ThemeSettings): [string, string][] {
  const c = palette(settings);
  return [
    [t("Primär"), c.primary], [t("Sekundär"), c.secondary], [t("Tertiär"), c.tertiary],
    [t("Fläche"), c.surface], [t("Text"), c.on_surface], [t("Fehler"), c.error],
  ];
}

export function postText(format: PostFormat, name: string, settings: ThemeSettings, fonts: Fonts, link: string): string {
  const scheme = SCHEMES[settings.scheme].label;
  const mode = settings.mode === "dark" ? t("dunkel") : t("hell");
  const source = effectiveSource(settings);
  const colors = postColors(settings);
  const font = fonts.mono || fonts.ui;
  if (format === "markdown") {
    return [
      `**${name}** – ${scheme} · ${mode} · ${t("Ausgangsfarbe")} \`${source}\``,
      "",
      `| ${t("Rolle")} | ${t("Farbe")} |`,
      "|---|---|",
      ...colors.map(([label, hex]) => `| ${label} | \`${hex}\` |`),
      "",
      ...(font ? [`${t("Schrift")}: ${font}`, ""] : []),
      `[${t("Theme öffnen")}](${link}) · ${t("gebaut mit Theme Studio")}`,
      "",
    ].join("\n");
  }
  return [
    `${name} – ${scheme} · ${mode}`,
    colors.map(([label, hex]) => `${label} ${hex}`).join(" · "),
    ...(font ? [`${t("Schrift")}: ${font}`] : []),
    `${t("Theme öffnen")}: ${link}`,
    "",
  ].join("\n");
}
