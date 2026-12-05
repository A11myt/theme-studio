// Linux-Desktop direkt einfärben: GTK 3/4 (libadwaita-Farbnamen), Hyprland, Waybar, fuzzel.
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
