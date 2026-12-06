// Linux-Desktop direkt einfärben: GTK 3/4 (libadwaita-Farbnamen), Hyprland, Waybar, fuzzel, mako, dunst, rofi, btop.
// Wie bei den Terminals: Dateien zum Einbinden (@import / source / include), die eigene Konfig bleibt.
import { ansi } from "./ansi";
import type { Palette, ThemeSettings } from "./color";
import type { Fonts } from "./fonts";

const clean = (name: string) => name.replace(/\s+/g, " ").replace(/\*\//g, "* /");
const css = (name: string, t: ThemeSettings, how: string) => `/* ${clean(name)} – Theme Studio (${t.scheme}, ${t.mode})\n * ${how} */\n`;

/** GTK 3 und 4: libadwaita-/adw-gtk3-Farbnamen. Gleiche Datei für ~/.config/gtk-3.0 und ~/.config/gtk-4.0. */
export function gtkCss(name: string, c: Palette, t: ThemeSettings): string {
  const a = ansi(c, t);
  const dark = t.mode === "dark";
  const shade = dark ? "rgba(0, 0, 0, 0.36)" : "rgba(0, 0, 0, 0.07)";
  const colors: [string, string][] = [
    ["accent_color", c.primary], ["accent_bg_color", c.primary], ["accent_fg_color", c.on_primary],
    ["destructive_color", c.error], ["destructive_bg_color", c.error], ["destructive_fg_color", c.on_error],
    ["success_color", a.normal[2]], ["success_bg_color", a.normal[2]], ["success_fg_color", c.surface],
    ["warning_color", a.normal[3]], ["warning_bg_color", a.normal[3]], ["warning_fg_color", c.surface],
    ["error_color", c.error], ["error_bg_color", c.error], ["error_fg_color", c.on_error],
    ["window_bg_color", c.surface], ["window_fg_color", c.on_surface],
    ["view_bg_color", c.surface_container_lowest], ["view_fg_color", c.on_surface],
    ["headerbar_bg_color", c.surface_container], ["headerbar_fg_color", c.on_surface],
    ["headerbar_border_color", c.outline_variant], ["headerbar_backdrop_color", c.surface],
    ["headerbar_shade_color", shade],
    ["sidebar_bg_color", c.surface_container_low], ["sidebar_fg_color", c.on_surface],
    ["sidebar_backdrop_color", c.surface], ["sidebar_shade_color", shade],
    ["card_bg_color", c.surface_container_high], ["card_fg_color", c.on_surface], ["card_shade_color", shade],
    ["dialog_bg_color", c.surface_container_high], ["dialog_fg_color", c.on_surface],
    ["popover_bg_color", c.surface_container_high], ["popover_fg_color", c.on_surface],
    ["thumbnail_bg_color", c.surface_container_high], ["thumbnail_fg_color", c.on_surface],
    ["shade_color", shade], ["scrollbar_outline_color", c.outline_variant],
  ];
  return css(name, t, "in ~/.config/gtk-3.0/gtk.css and ~/.config/gtk-4.0/gtk.css: @import 'theme-studio.css';") +
    colors.map(([k, v]) => `@define-color ${k} ${v};`).join("\n") + "\n";
}

/** Hyprland: `source = ~/.config/hypr/theme-studio.conf` – Variablen für alle Rollen + Fensterrahmen. */
export function hyprlandConf(name: string, c: Palette, t: ThemeSettings): string {
  const rgb = (hex: string) => `rgb(${hex.slice(1)})`;
  const vars = Object.entries(c).map(([k, v]) => `$${k} = ${rgb(v)}`).join("\n");
  return `# ${clean(name)} – Theme Studio (${t.scheme}, ${t.mode})\n# in hyprland.conf: source = ~/.config/hypr/theme-studio.conf\n` +
    `${vars}\n\ngeneral {\n    col.active_border = $primary $tertiary 45deg\n    col.inactive_border = $outline_variant\n}\n\n` +
    `group {\n    col.border_active = $secondary\n    col.border_inactive = $outline_variant\n}\n`;
}

/** Waybar (und alles mit GTK-CSS): `@import "theme-studio.css";` oben in style.css → @primary, @on_surface … */
export function waybarCss(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  let s = css(name, t, 'at the top of ~/.config/waybar/style.css: @import "theme-studio.css";') +
    Object.entries(c).map(([k, v]) => `@define-color ${k} ${v};`).join("\n") + "\n";
  if (f?.ui) s += `\nwindow#waybar {\n  font-family: ${JSON.stringify(f.ui)};\n  font-size: ${Math.round((f.uiSize * 4) / 3)}px;\n}\n`;
  return s;
}

/** fuzzel (Starter): `include=~/.config/fuzzel/theme-studio.ini` in fuzzel.ini – Farben als RRGGBBAA. */
export function fuzzelIni(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const h = (hex: string, alpha = "ff") => hex.slice(1) + alpha;
  let s = `# ${clean(name)} – Theme Studio (${t.scheme}, ${t.mode})\n# in fuzzel.ini: include=~/.config/fuzzel/theme-studio.ini\n`;
  if (f?.ui) s += `\n[main]\nfont=${f.ui}:size=${f.uiSize + 2}\n`;
  s += `\n[colors]\nbackground=${h(c.surface_container, "f2")}\ntext=${h(c.on_surface)}\nprompt=${h(c.primary)}\n` +
    `placeholder=${h(c.outline)}\ninput=${h(c.on_surface)}\nmatch=${h(c.primary)}\n` +
    `selection=${h(c.secondary_container)}\nselection-text=${h(c.on_secondary_container)}\nselection-match=${h(c.primary)}\n` +
    `counter=${h(c.outline)}\nborder=${h(c.primary)}\n`;
  return s;
}

const head = (name: string, t: ThemeSettings, how: string) => `# ${clean(name)} – Theme Studio (${t.scheme}, ${t.mode})\n# ${how}\n`;

/** mako (Benachrichtigungen): `include=~/.config/mako/theme-studio` in der mako-Konfig, dann `makoctl reload`. */
export function makoConf(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  let s = head(name, t, "in ~/.config/mako/config: include=~/.config/mako/theme-studio – then: makoctl reload") + "\n";
  if (f?.ui) s += `font=${f.ui} ${f.uiSize}\n`;
  s += `background-color=${c.surface_container_high}\ntext-color=${c.on_surface}\nborder-color=${c.primary}\n` +
    `progress-color=over ${c.primary_container}\n` +
    `\n[urgency=low]\nborder-color=${c.outline_variant}\n` +
    `\n[urgency=critical]\nbackground-color=${c.error_container}\ntext-color=${c.on_error_container}\nborder-color=${c.error}\n`;
  return s;
}

/** dunst: Drop-in nach ~/.config/dunst/dunstrc.d/ (ab dunst 1.11 automatisch geladen). */
export function dunstConf(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const q = (v: string) => `"${v}"`;
  let s = head(name, t, "to ~/.config/dunst/dunstrc.d/90-theme-studio.conf – then: dunstctl reload") +
    `\n[global]\nframe_color = ${q(c.primary)}\nseparator_color = frame\nhighlight = ${q(c.primary)}\n`;
  if (f?.ui) s += `font = ${q(`${f.ui} ${f.uiSize}`)}\n`;
  const urg = (k: string, bg: string, fg: string, frame: string) =>
    `\n[urgency_${k}]\nbackground = ${q(bg)}\nforeground = ${q(fg)}\nframe_color = ${q(frame)}\n`;
  return s + urg("low", c.surface_container, c.on_surface_variant, c.outline_variant) +
    urg("normal", c.surface_container_high, c.on_surface, c.primary) +
    urg("critical", c.error_container, c.on_error_container, c.error);
}

/** rofi: vollständiges Rasi-Theme nach ~/.config/rofi/themes/, in config.rasi: @theme "theme-studio". */
export function rofiRasi(name: string, c: Palette, t: ThemeSettings, f?: Fonts): string {
  const vars: [string, string][] = [
    ["ts-bg", c.surface_container], ["ts-bg-alt", c.surface_container_high], ["ts-fg", c.on_surface],
    ["ts-fg-dim", c.outline], ["ts-primary", c.primary], ["ts-sel-bg", c.secondary_container],
    ["ts-sel-fg", c.on_secondary_container], ["ts-urgent", c.error], ["ts-active", c.tertiary],
  ];
  const font = f?.ui ? `\n  font: ${JSON.stringify(`${f.ui} ${f.uiSize + 1}`)};` : "";
  return css(name, t, 'to ~/.config/rofi/themes/theme-studio.rasi, in config.rasi: @theme "theme-studio"') +
    `* {\n${vars.map(([k, v]) => `  ${k}: ${v};`).join("\n")}${font}\n  background-color: transparent;\n  text-color: @ts-fg;\n}\n` +
    `window {\n  background-color: @ts-bg;\n  border: 2px;\n  border-color: @ts-primary;\n  border-radius: 10px;\n  padding: 12px;\n  width: 40%;\n}\n` +
    `inputbar {\n  children: [ prompt, entry ];\n  spacing: 8px;\n  padding: 8px 10px;\n  background-color: @ts-bg-alt;\n  border-radius: 6px;\n}\n` +
    `prompt { text-color: @ts-primary; }\nentry { placeholder-color: @ts-fg-dim; }\n` +
    `listview {\n  lines: 8;\n  spacing: 4px;\n  margin: 10px 0 0 0;\n  scrollbar: false;\n}\n` +
    `element {\n  padding: 6px 10px;\n  spacing: 8px;\n  border-radius: 6px;\n}\n` +
    `element selected.normal { background-color: @ts-sel-bg; text-color: @ts-sel-fg; }\n` +
    `element normal.urgent, element selected.urgent { text-color: @ts-urgent; }\n` +
    `element normal.active, element selected.active { text-color: @ts-active; }\n` +
    `element-text, element-icon { background-color: inherit; text-color: inherit; }\n` +
    `message { padding: 8px; background-color: @ts-bg-alt; border-radius: 6px; }\n`;
}

/** btop: Theme nach ~/.config/btop/themes/theme-studio.theme, in btop.conf: color_theme = "theme-studio". */
export function btopTheme(name: string, c: Palette, t: ThemeSettings): string {
  const a = ansi(c, t);
  const [green, yellow, red, blue, magenta, cyan] = [a.normal[2], a.normal[3], a.normal[1], a.normal[4], a.normal[5], a.normal[6]];
  const grad = (k: string, s: string, m: string, e: string): [string, string][] => [[`${k}_start`, s], [`${k}_mid`, m], [`${k}_end`, e]];
  const v: [string, string][] = [
    ["main_bg", c.surface], ["main_fg", c.on_surface], ["title", c.on_surface], ["hi_fg", c.primary],
    ["selected_bg", c.secondary_container], ["selected_fg", c.on_secondary_container], ["inactive_fg", c.outline],
    ["graph_text", c.on_surface_variant], ["meter_bg", c.surface_container_highest], ["proc_misc", c.tertiary],
    ["cpu_box", c.primary], ["mem_box", c.secondary], ["net_box", c.tertiary], ["proc_box", c.outline],
    ["div_line", c.outline_variant],
    ...grad("temp", green, yellow, red), ...grad("cpu", c.primary, c.tertiary, red),
    ...grad("free", c.surface_container_highest, green, green), ...grad("cached", c.surface_container_highest, blue, blue),
    ...grad("available", c.surface_container_highest, cyan, cyan), ...grad("used", c.surface_container_highest, yellow, red),
    ...grad("download", c.surface_container_highest, c.primary, magenta), ...grad("upload", c.surface_container_highest, c.tertiary, red),
    ...grad("process", c.primary, c.tertiary, red),
  ];
  return head(name, t, 'to ~/.config/btop/themes/theme-studio.theme, in btop.conf: color_theme = "theme-studio"') + "\n" +
    v.map(([k, x]) => `theme[${k}]="${x}"`).join("\n") + "\n";
}
