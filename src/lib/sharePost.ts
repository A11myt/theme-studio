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

/** Text für mehrere Themes: je Theme eine Zeile (bzw. Tabellenzeile) mit Variante und zwei Hauptfarben, dann der Link. */
export function setPostText(format: PostFormat, themes: { name: string; settings: ThemeSettings }[], link: string): string {
  const row = (x: { name: string; settings: ThemeSettings }) => {
    const c = palette(x.settings);
    return { name: x.name, kind: `${SCHEMES[x.settings.scheme].label} · ${x.settings.mode === "dark" ? t("dunkel") : t("hell")}`, primary: c.primary, surface: c.surface };
  };
  const rows = themes.map(row);
  const head = t("{n} Themes aus Theme Studio", { n: themes.length });
  if (format === "markdown") {
    return [
      `**${head}**`,
      "",
      `| ${t("Theme")} | ${t("Variante")} | ${t("Primär")} | ${t("Fläche")} |`,
      "|---|---|---|---|",
      ...rows.map((r) => `| ${r.name.replace(/\|/g, "\\|")} | ${r.kind} | \`${r.primary}\` | \`${r.surface}\` |`),
      "",
      `[${t("Themes öffnen")}](${link})`,
      "",
    ].join("\n");
  }
  return [
    `${head}:`,
    ...rows.map((r) => `• ${r.name} – ${r.kind} · ${r.primary} / ${r.surface}`),
    `${t("Themes öffnen")}: ${link}`,
    "",
  ].join("\n");
}
