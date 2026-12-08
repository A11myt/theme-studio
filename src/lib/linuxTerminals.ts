// Linux-Terminals direkt einfärben: kitty, Alacritty, foot, Ghostty, WezTerm.
// Alle nutzen dieselben 16 ANSI-Farben wie Windows Terminal (ansi.ts) und dieselben Rollen für Hinter-/Vordergrund,
// Cursor und Auswahl – so sieht das Theme in jedem Terminal gleich aus.
// Die Dateien sind zum Einbinden gedacht (include / import / config-file), nicht zum Ersetzen der eigenen Konfig.
import { ansi, ANSI_NAMES } from "./ansi";
import type { Palette, ThemeSettings } from "./color";
import type { Fonts } from "./fonts";

export interface TermColors {
  background: string;
  foreground: string;
  cursor: string;
  cursorText: string;
  selectionBackground: string;
  selectionForeground: string;
  url: string;
  normal: string[];   // 0–7
  bright: string[];   // 8–15
}

/** Gemeinsame Zuordnung Palette → Terminalfarben (gleich für alle Terminals). */
export function termColors(c: Palette, t: ThemeSettings): TermColors {
  const a = ansi(c, t);
  return {
    background: c.background, foreground: c.on_surface,
    cursor: c.on_surface_variant, cursorText: c.background,
    selectionBackground: c.primary, selectionForeground: c.on_primary,
    url: c.tertiary,
    normal: a.normal, bright: a.bright,
  };
}

const head = (comment: string, name: string, t: ThemeSettings, how: string) =>
  `${comment} ${name.replace(/\s+/g, " ")} – Theme Studio (${t.scheme}, ${t.mode})\n${comment} ${how}\n`;
const all16 = (k: TermColors) => [...k.normal, ...k.bright];
const q = (s: string) => JSON.stringify(s);   // "…" mit Escapes (TOML/Ghostty verstehen das)

/** kitty: `include theme-studio.conf` in kitty.conf (Neu laden: Strg+Umschalt+F5). */
export function kittyConf(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const k = termColors(c, t);
  const lines = [
    `foreground ${k.foreground}`, `background ${k.background}`,
    `cursor ${k.cursor}`, `cursor_text_color ${k.cursorText}`,
    `selection_foreground ${k.selectionForeground}`, `selection_background ${k.selectionBackground}`,
    `url_color ${k.url}`,
    `active_border_color ${c.primary}`, `inactive_border_color ${c.outline_variant}`, `bell_border_color ${c.error}`,
    `active_tab_foreground ${c.on_primary}`, `active_tab_background ${c.primary}`,
    `inactive_tab_foreground ${c.on_surface_variant}`, `inactive_tab_background ${c.surface_container}`,
    `tab_bar_background ${c.surface_container_low}`,
    ...all16(k).map((v, i) => `color${i} ${v}`),
  ];
  if (f?.mono) lines.push(`font_family ${f.mono}`, `font_size ${f.monoSize}`);
  return head("#", name, t, "in kitty.conf: include theme-studio.conf") + lines.join("\n") + "\n";
}

/** Alacritty (ab 0.13, TOML): `[general] import = ["~/.config/alacritty/theme-studio.toml"]`. */
export function alacrittyToml(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const k = termColors(c, t);
  const table = (vals: string[]) => ANSI_NAMES.map((n, i) => `${n} = "${vals[i]}"`).join("\n");
  let s = head("#", name, t, 'in alacritty.toml: [general] import = ["~/.config/alacritty/theme-studio.toml"]') +
    `\n[colors.primary]\nbackground = "${k.background}"\nforeground = "${k.foreground}"\n` +
    `\n[colors.cursor]\ncursor = "${k.cursor}"\ntext = "${k.cursorText}"\n` +
    `\n[colors.selection]\nbackground = "${k.selectionBackground}"\ntext = "${k.selectionForeground}"\n` +
    `\n[colors.normal]\n${table(k.normal)}\n\n[colors.bright]\n${table(k.bright)}\n`;
  if (f?.mono) s += `\n[font]\nsize = ${f.monoSize}\nnormal = { family = ${q(f.mono)} }\n`;
  return s;
}

/** foot: `include=~/.config/foot/theme-studio.ini` in foot.ini (Farben ohne #). */
export function footIni(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const k = termColors(c, t);
  const h = (x: string) => x.slice(1);
  let s = head("#", name, t, "in foot.ini: include=~/.config/foot/theme-studio.ini");
  if (f?.mono) s += `\n[main]\nfont=${f.mono}:size=${f.monoSize}\n`;
  s += `\n[cursor]\ncolor=${h(k.cursorText)} ${h(k.cursor)}\n` +
    `\n[colors]\nforeground=${h(k.foreground)}\nbackground=${h(k.background)}\n` +
    `selection-foreground=${h(k.selectionForeground)}\nselection-background=${h(k.selectionBackground)}\n` +
    `urls=${h(k.url)}\n` +
    k.normal.map((v, i) => `regular${i}=${h(v)}`).join("\n") + "\n" +
    k.bright.map((v, i) => `bright${i}=${h(v)}`).join("\n") + "\n";
  return s;
}

/** Ghostty: `config-file = theme-studio` in ~/.config/ghostty/config (Neu laden: Strg+Umschalt+,). */
export function ghosttyConf(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const k = termColors(c, t);
  const lines = [
    `background = ${k.background}`, `foreground = ${k.foreground}`,
    `cursor-color = ${k.cursor}`, `cursor-text = ${k.cursorText}`,
    `selection-background = ${k.selectionBackground}`, `selection-foreground = ${k.selectionForeground}`,
    ...all16(k).map((v, i) => `palette = ${i}=${v}`),
  ];
  if (f?.mono) lines.push(`font-family = ${q(f.mono)}`, `font-size = ${f.monoSize}`);
  return head("#", name, t, "in ~/.config/ghostty/config: config-file = theme-studio") + lines.join("\n") + "\n";
}

/** WezTerm-Farbschema (TOML) für ~/.config/wezterm/colors/ – dann `config.color_scheme = "<name>"`. */
export function weztermToml(name: string, c: Palette, t: ThemeSettings): string {
  const k = termColors(c, t);
  const arr = (vals: string[]) => `[${vals.map((v) => `"${v}"`).join(", ")}]`;
  return head("#", name, t, `copy to ~/.config/wezterm/colors/, then in wezterm.lua: config.color_scheme = ${q(name)}`) +
    `\n[colors]\nforeground = "${k.foreground}"\nbackground = "${k.background}"\n` +
    `cursor_bg = "${k.cursor}"\ncursor_fg = "${k.cursorText}"\ncursor_border = "${k.cursor}"\n` +
    `selection_bg = "${k.selectionBackground}"\nselection_fg = "${k.selectionForeground}"\n` +
    `ansi = ${arr(k.normal)}\nbrights = ${arr(k.bright)}\n` +
    `\n[colors.tab_bar]\nbackground = "${c.surface_container_low}"\n` +
    `\n[metadata]\nname = ${q(name)}\nauthor = "Theme Studio"\n`;
}

/** Ghostty-Paar: Hauptdatei wählt per `theme = light:…,dark:…` eine der beiden Dateien in ~/.config/ghostty/themes/. */
export function ghosttyPairConf(name: string, t: ThemeSettings, f?: Fonts): string {
  const lines = ["theme = light:theme-studio-light,dark:theme-studio-dark"];
  if (f?.mono) lines.push(`font-family = ${q(f.mono)}`, `font-size = ${f.monoSize}`);
  return `# ${name.replace(/\s+/g, " ")} – Theme Studio (${t.scheme}, light + dark)\n` +
    "# in ~/.config/ghostty/config: config-file = theme-studio – die Farben liegen in themes/theme-studio-light und -dark\n" +
    lines.join("\n") + "\n";
}
