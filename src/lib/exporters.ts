// Ausgaben für Linux (matugen/Alacritty) und Windows (wintheme, Windows Terminal, komorebi).
// Zuordnungen wie in dotfiles (matugen-Vorlagen) und dotfiles-windows (wintheme.py).
import { ansi } from "./ansi";
import { t as tr } from "./i18n";
import { effectiveSource, palette, SCHEMES, type Palette, type ThemeSettings } from "./color";
import { DEFAULT_FONTS, hasFonts, fontValues, type Fonts } from "./fonts";
import { btopTheme, dunstConf, fuzzelIni, gtkCss, hyprlandConf, makoConf, rofiRasi, waybarCss } from "./linuxDesktop";
import { alacrittyToml, footIni, ghosttyConf, ghosttyPairConf, kittyConf, weztermToml } from "./linuxTerminals";
import { inMode, modesOf, pairName } from "./modes";

export type ExportGroup = "windows" | "linux" | "allgemein";

export interface ExportFile {
  id: string;
  of?: string;        // gehört zu diesem Format (Ein-/Ausblenden), z. B. kitty-dark → kitty
  group: ExportGroup;
  label: string;
  hint: string;
  vars?: Record<string, string>;   // Platzhalter im Hinweis (Übersetzung)
  filename: string;
  text: string;
}

const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "theme";

/** Rendert eine matugen- oder fontgen-Vorlage: {{colors.<rolle>.<default|dark|light>.<format>}}, {{mode}}, {{image}},
 *  {{fonts.ui|mono|accent|ui_size|mono_size|ui_px|mono_px}}. */
export function renderTemplate(text: string, t: ThemeSettings, imageName = "", fonts: Fonts = DEFAULT_FONTS): string {
  const fv = fontValues(fonts);
  const pals: Record<string, Palette> = {
    default: palette(t),
    dark: palette({ ...t, mode: "dark" }),
    light: palette({ ...t, mode: "light" }),
  };
  const fmt = (hex: string, f: string): string => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    switch (f) {
      case "hex": return hex;
      case "hex_stripped": return hex.slice(1);
      case "rgb": return `rgb(${r}, ${g}, ${b})`;
      case "rgba": return `rgba(${r}, ${g}, ${b}, 1)`;
      case "red": return String(r);
      case "green": return String(g);
      case "blue": return String(b);
      default: return hex;
    }
  };
  return text
    .replace(/\{\{\s*colors\.([a-z_]+)\.(default|dark|light)\.([a-z_]+)\s*\}\}/g, (m, role: string, variant: string, f: string) => {
      const hex = (pals[variant] as Record<string, string>)[role];
      return hex ? fmt(hex, f) : m;
    })
    .replace(/\{\{\s*fonts\.([a-z_]+)\s*\}\}/g, (m, k: string) => fv[k] ?? m)
    .replace(/\{\{\s*mode\s*\}\}/g, t.mode)
    .replace(/\{\{\s*image\s*\}\}/g, imageName);
}

export function terminalScheme(c: Palette, t: ThemeSettings, name: string) {
  const a = ansi(c, t);
  const keys = ["black", "red", "green", "yellow", "blue", "purple", "cyan", "white"];
  const cap = (k: string) => k[0].toUpperCase() + k.slice(1);
  return {
    name,
    background: c.background, foreground: c.on_surface,
    cursorColor: c.on_surface_variant, selectionBackground: c.primary,
    ...Object.fromEntries(keys.map((k, i) => [k, a.normal[i]])),
    ...Object.fromEntries(keys.map((k, i) => [`bright${cap(k)}`, a.bright[i]])),
  };
}

export function base16(c: Palette, dark: boolean) {
  return {
    base_00: c.surface, base_01: c.surface_container_low, base_02: c.surface_container_high,
    base_03: c.outline_variant, base_04: c.outline, base_05: c.on_surface,
    base_06: c.on_surface_variant, base_07: dark ? c.inverse_surface : c.on_surface,
    base_08: c.error, base_09: c.tertiary, base_0a: c.secondary, base_0b: c.primary_fixed_dim,
    base_0c: c.tertiary_fixed_dim, base_0d: c.primary, base_0e: c.secondary_fixed_dim, base_0f: c.outline,
  };
}

/** Befehle, die genau dieses Theme anwenden (gleiche Ausgangsfarbe → identische Palette). */
/** --override-Argumente für wallthemes/wintheme */
const overrideArgs = (t: ThemeSettings) =>
  Object.entries(t.overrides ?? {}).filter(([, v]) => v).map(([k, v]) => ` --override ${k}=${v}`).join("");

export function commands(t: ThemeSettings, f: Fonts = DEFAULT_FONTS) {
  const src = effectiveSource(t);
  return {
    // färbt das aktuelle Windows-Wallpaper mit dieser Ausgangsfarbe, Terminal-Schrift = mono
    windows: `wintheme --color ${src} --scheme ${t.scheme} --mode ${t.mode}` +
      (t.contrast ? ` --contrast ${t.contrast}` : "") + ` --font "${f.mono}"` + overrideArgs(t),
    // färbt das aktuelle Wallpaper über wallthemes (deine matugen-Vorlagen + Hooks), Schrift über fontgen
    linux: `wallthemes --color '${src}' --scheme ${t.scheme} --mode ${t.mode}` +
      (t.contrast ? ` --contrast ${t.contrast}` : "") + overrideArgs(t).replace(/=(#[0-9a-f]+)/g, "='$1'"),
  };
}

/** fontgen-Profil zum Einfügen in ~/.config/fontgen/config.toml (dann: fontgen use <name>). */
export function fontgenProfile(name: string, f: Fonts) {
  return `[profiles.${slug(name)}]\nui        = "${f.ui}"\nmono      = "${f.mono}"\naccent    = "${f.accent}"\nui_size   = ${f.uiSize}\nmono_size = ${f.monoSize}\n`;
}

export function exportsFor(name: string, t: ThemeSettings, imageName?: string, f: Fonts = DEFAULT_FONTS): ExportFile[] {
  const c = palette(t);
  const s = slug(name);
  const vars = (p: Palette, ind = "  ") => Object.entries(p).map(([k, v]) => `${ind}--${k.replace(/_/g, "-")}: ${v};`).join("\n");
  const css = vars(c);
  // Paar: beide Hälften – Standard in :root, die andere per Systemeinstellung; .dark/.light erzwingen eine Hälfte
  const halves = modesOf(t).map((m) => ({ m, t: inMode(t, m), c: m === t.mode ? c : palette(inMode(t, m)) }));
  const all: ExportFile[] = [
    {
      id: "theme", group: "allgemein", label: "Theme-Datei", hint: "alles in einer Datei – zum Aufheben und Teilen",
      filename: `${s}.theme.json`,
      text: json({ name, ...t, effectiveSource: effectiveSource(t), fonts: f, image: imageName ?? null, colors: c, commands: commands(t, f) }),
    },
    {
      id: "terminal", group: "windows", label: "Windows Terminal", hint: "in settings.json unter „schemes“ einfügen",
      filename: `${s}.windows-terminal.json`, text: json(terminalScheme(c, t, name)),
    },
    {
      id: "terminal-font", group: "windows", label: "Windows Terminal: Schrift", hint: "in settings.json unter „profiles“ → „defaults“",
      filename: `${s}.windows-terminal-font.json`, text: json({ font: { face: f.mono, size: f.monoSize + 1 } }),
    },
    {
      id: "fontgen", group: "linux", label: "fontgen-Profil", hint: "in ~/.config/fontgen/config.toml einfügen, dann fontgen use {name}", vars: { name: s },
      filename: `${s}.fontgen.toml`, text: fontgenProfile(name, f),
    },
    {
      id: "komorebi", group: "windows", label: "komorebi", hint: "als „theme“ in komorebi.json / komorebi.bar.json",
      filename: `${s}.komorebi-theme.json`,
      text: json({
        palette: "Custom", colours: base16(c, t.mode === "dark"), single_border: "Base0D", stack_border: "Base0E",
        monocle_border: "Base09", floating_border: "Base0C", unfocused_border: "Base02", bar_accent: "Base0D",
      }),
    },
    {
      id: "kitty", group: "linux", label: "kitty", hint: "nach ~/.config/kitty/theme-studio.conf, in kitty.conf: include theme-studio.conf",
      filename: `${s}.kitty.conf`, text: kittyConf(name, c, t, f),
    },
    {
      id: "alacritty", group: "linux", label: "Alacritty", hint: "nach ~/.config/alacritty/theme-studio.toml, in alacritty.toml unter [general] importieren",
      filename: `${s}.alacritty.toml`, text: alacrittyToml(name, c, t, f),
    },
    {
      id: "foot", group: "linux", label: "foot", hint: "nach ~/.config/foot/theme-studio.ini, in foot.ini: include=~/.config/foot/theme-studio.ini",
      filename: `${s}.foot.ini`, text: footIni(name, c, t, f),
    },
    {
      id: "ghostty", group: "linux", label: "Ghostty", hint: "nach ~/.config/ghostty/theme-studio, in der Ghostty-Konfig: config-file = theme-studio",
      filename: `${s}.ghostty`, text: ghosttyConf(name, c, t, f),
    },
    {
      id: "wezterm", group: "linux", label: "WezTerm", hint: "nach ~/.config/wezterm/colors/, dann in wezterm.lua: config.color_scheme = \"{name}\"", vars: { name },
      filename: `${s}.wezterm.toml`, text: weztermToml(name, c, t),
    },
    {
      id: "gtk", group: "linux", label: "GTK 3/4 (libadwaita)", hint: "nach ~/.config/gtk-3.0/ und gtk-4.0/ als theme-studio.css, in gtk.css: @import 'theme-studio.css';",
      filename: `${s}.gtk.css`, text: gtkCss(name, c, t),
    },
    {
      id: "hyprland", group: "linux", label: "Hyprland", hint: "nach ~/.config/hypr/theme-studio.conf, in hyprland.conf: source = ~/.config/hypr/theme-studio.conf",
      filename: `${s}.hyprland.conf`, text: hyprlandConf(name, c, t),
    },
    {
      id: "waybar", group: "linux", label: "Waybar", hint: "nach ~/.config/waybar/theme-studio.css, oben in style.css: @import \"theme-studio.css\"; – dann @primary usw.",
      filename: `${s}.waybar.css`, text: waybarCss(name, c, t, f),
    },
    {
      id: "fuzzel", group: "linux", label: "fuzzel", hint: "nach ~/.config/fuzzel/theme-studio.ini, in fuzzel.ini: include=~/.config/fuzzel/theme-studio.ini",
      filename: `${s}.fuzzel.ini`, text: fuzzelIni(name, c, t, f),
    },
    {
      id: "rofi", group: "linux", label: "rofi", hint: "nach ~/.config/rofi/themes/theme-studio.rasi, in config.rasi: @theme \"theme-studio\"",
      filename: `${s}.rasi`, text: rofiRasi(name, c, t, f),
    },
    {
      id: "mako", group: "linux", label: "mako", hint: "nach ~/.config/mako/theme-studio, in der mako-Konfig: include=~/.config/mako/theme-studio, dann makoctl reload",
      filename: `${s}.mako`, text: makoConf(name, c, t, f),
    },
    {
      id: "dunst", group: "linux", label: "dunst", hint: "nach ~/.config/dunst/dunstrc.d/90-theme-studio.conf (ab dunst 1.11), dann dunstctl reload",
      filename: `${s}.dunst.conf`, text: dunstConf(name, c, t, f),
    },
    {
      id: "btop", group: "linux", label: "btop", hint: "nach ~/.config/btop/themes/theme-studio.theme, in btop.conf: color_theme = \"theme-studio\"",
      filename: `${s}.btop.theme`, text: btopTheme(name, c, t),
    },
    {
      id: "base16", group: "linux", label: "base16 / tinted-theming", hint: "Stylix, Neovim, tinty, VS-Code-Erweiterungen … verstehen dieses Format",
      filename: `${s}.base16.yaml`, text: base16Yaml(name, t, c),
    },
    {
      id: "pywal", group: "linux", label: "pywal (colors.json)", hint: "für alles, was pywal/wallust liest: ~/.cache/wal/colors.json",
      filename: `${s}.pywal.json`, text: json(pywal(c, t, imageName)),
    },
    {
      id: "xresources", group: "linux", label: "Xresources", hint: "für xterm, urxvt, st, rofi … (xrdb -merge)",
      filename: `${s}.Xresources`, text: xresources(c, t, name),
    },
    {
      id: "css", group: "allgemein", label: "CSS-Variablen", hint: "für Webseiten, Obsidian-Snippets, Firefox userChrome",
      filename: `${s}.css`, text: t.pair
        ? `/* ${name} – ${t.scheme}, light + dark (Standard: ${t.mode}) */\n:root {\n  color-scheme: ${t.mode};\n${css}\n}\n` +
          `@media (prefers-color-scheme: ${halves[1].m}) {\n  :root:not(.${t.mode}) {\n    color-scheme: ${halves[1].m};\n${vars(halves[1].c, "    ")}\n  }\n}\n` +
          halves.map((h) => `:root.${h.m}, .${h.m} {\n  color-scheme: ${h.m};\n${vars(h.c)}\n}\n`).join("")
        : `/* ${name} – ${t.scheme}, ${t.mode} */\n:root {\n${css}\n}\n`,
    },
  ];
  if (t.pair) {
    // Programme, die selbst mit dem System umschalten, bekommen beide Hälften
    const wt = all.find((x) => x.id === "terminal")!;
    wt.label = "Windows Terminal (hell + dunkel)";
    wt.hint = "„schemes“ und „profiles.defaults.colorScheme“ in settings.json übernehmen – wechselt mit dem Windows-Modus";
    wt.text = json({
      theme: "system",
      schemes: halves.map((h) => terminalScheme(h.c, h.t, pairName(name, h.m))),
      profiles: { defaults: { colorScheme: { light: pairName(name, "light"), dark: pairName(name, "dark") } } },
    });
    const at = (id: string) => all.findIndex((x) => x.id === id) + 1;
    all.splice(at("kitty"), 0, ...halves.map((h): ExportFile => ({
      id: `kitty-${h.m}`, of: "kitty", group: "linux", label: h.m === "dark" ? "kitty: dunkel (automatisch)" : "kitty: hell (automatisch)",
      hint: "nach ~/.config/kitty/ – kitty ab 0.38 wechselt damit selbst mit dem System",
      filename: `${h.m}-theme.auto.conf`, text: kittyConf(pairName(name, h.m), h.c, h.t),
    })));
    const gh = all.find((x) => x.id === "ghostty")!;
    gh.hint = "nach ~/.config/ghostty/theme-studio, in der Ghostty-Konfig: config-file = theme-studio – die Farben kommen aus „Ghostty: hell“ und „Ghostty: dunkel“";
    gh.text = ghosttyPairConf(name, t, f);
    all.splice(at("ghostty"), 0, ...halves.map((h): ExportFile => ({
      id: `ghostty-${h.m}`, of: "ghostty", group: "linux", label: h.m === "dark" ? "Ghostty: dunkel" : "Ghostty: hell",
      hint: "nach ~/.config/ghostty/themes/{file}", vars: { file: `theme-studio-${h.m}` },
      filename: `theme-studio-${h.m}`, text: ghosttyConf(pairName(name, h.m), h.c, h.t),
    })));
    const wz = all.find((x) => x.id === "wezterm")!;
    const wzi = all.indexOf(wz);
    all.splice(wzi, 1, ...halves.map((h): ExportFile => ({
      id: `wezterm-${h.m}`, of: "wezterm", group: "linux", label: h.m === "dark" ? "WezTerm: dunkel" : "WezTerm: hell",
      hint: "nach ~/.config/wezterm/colors/", filename: `${s}-${h.m}.wezterm.toml`, text: weztermToml(pairName(name, h.m), h.c, h.t),
    })), {
      id: "wezterm-auto", of: "wezterm", group: "linux", label: "WezTerm: automatisch wechseln", hint: "in wezterm.lua einfügen – wählt das Schema nach dem System",
      filename: `${s}.wezterm.lua`, text: weztermAutoLua(name),
    });
  }
  // ohne gewählte Schrift keine Schrift-Dateien (Standard = Programme behalten ihre Schrift)
  return all.filter((x) => (x.id === "terminal-font" ? !!f.mono : x.id === "fontgen" ? hasFonts(f) : true));
}

/** WezTerm: Schema nach dem System wählen (wezterm.gui.get_appearance()). */
export function weztermAutoLua(name: string): string {
  const q = JSON.stringify;
  return `-- ${name} – Theme Studio: hell + dunkel, folgt dem System\n` +
    `-- in wezterm.lua nach \`local config = wezterm.config_builder()\` einfügen\n` +
    `local function theme_studio_scheme(appearance)\n` +
    `  if appearance:find 'Dark' then return ${q(pairName(name, "dark"))} end\n  return ${q(pairName(name, "light"))}\nend\n` +
    `config.color_scheme = theme_studio_scheme(wezterm.gui and wezterm.gui.get_appearance() or 'Dark')\n`;
}

function base16Yaml(name: string, t: ThemeSettings, c: Palette): string {
  const b = base16(c, t.mode === "dark");
  const lines = Object.entries(b).map(([k, v]) => `  ${k.replace("base_", "base").toUpperCase().replace("BASE", "base")}: "${v}"`);
  return `system: "base16"\nname: "${name}"\nauthor: "Theme Studio (${t.scheme}, ${t.source})"\nvariant: "${t.mode}"\npalette:\n${lines.join("\n")}\n`;
}

function pywal(c: Palette, t: ThemeSettings, image?: string) {
  const a = ansi(c, t);
  const all = [...a.normal, ...a.bright];
  return {
    wallpaper: image ?? "",
    alpha: "100",
    special: { background: c.background, foreground: c.on_surface, cursor: c.on_surface_variant },
    colors: Object.fromEntries(all.map((v, i) => [`color${i}`, v])),
  };
}

function xresources(c: Palette, t: ThemeSettings, name: string): string {
  const a = ansi(c, t);
  const all = [...a.normal, ...a.bright];
  return `! ${name} – Theme Studio (${t.scheme}, ${t.mode})\n*.background: ${c.background}\n*.foreground: ${c.on_surface}\n*.cursorColor: ${c.on_surface_variant}\n` +
    all.map((v, i) => `*.color${i}: ${v}`).join("\n") + "\n";
}

/** Exportierte Theme-Datei (.theme.json) wieder einlesen → Einstellungen, Schrift, Name. */
export function parseThemeFile(text: string): { name: string; settings: ThemeSettings; fonts?: Fonts } {
  const d = JSON.parse(text);
  const hex = /^#[0-9a-f]{6}$/i;
  if (!hex.test(d.source ?? "") || !(d.scheme in SCHEMES) || !["dark", "light"].includes(d.mode)) {
    throw new Error(tr("keine Theme-Studio-Datei (source/scheme/mode fehlen)"));
  }
  const f = d.fonts;
  const fonts = f && typeof f.mono === "string" ? {
    ui: String(f.ui ?? DEFAULT_FONTS.ui), mono: String(f.mono), accent: String(f.accent ?? DEFAULT_FONTS.accent),
    uiSize: Number(f.uiSize) || DEFAULT_FONTS.uiSize, monoSize: Number(f.monoSize) || DEFAULT_FONTS.monoSize,
  } : undefined;
  const contrast = Math.max(-1, Math.min(1, Number(d.contrast) || 0));
  const tune = d.tune && Number.isFinite(d.tune.hue) && Number.isFinite(d.tune.chroma)
    ? { hue: Math.max(-60, Math.min(60, d.tune.hue)), chroma: Math.max(0.4, Math.min(1.6, d.tune.chroma)) } : undefined;
  const overrides = d.overrides && typeof d.overrides === "object"
    ? Object.fromEntries(Object.entries(d.overrides).filter(([k, v]) => /^[a-z_]+$/.test(k) && typeof v === "string" && hex.test(v)))
    : undefined;
  return {
    name: String(d.name ?? "Importiert"),
    settings: { source: d.source.toLowerCase(), scheme: d.scheme, mode: d.mode, ...(d.pair === true ? { pair: true } : {}), contrast, tune, overrides: overrides as Record<string, string> | undefined },
    fonts,
  };
}
