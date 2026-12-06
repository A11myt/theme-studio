import { describe, expect, it } from "vitest";
import { palette } from "../src/lib/color";
import { commands, exportsFor, parseThemeFile, renderTemplate } from "../src/lib/exporters";
import { FONT_PRESETS } from "../src/lib/fonts";

const t = { source: "#db79a9", scheme: "tonal-spot", mode: "dark", contrast: 0 } as const;
const f = FONT_PRESETS.hack;
const byId = (id: string, s = t) => exportsFor("Zug Abend", s, "zug.jpg", f).find((x) => x.id === id)!;

describe("Exporte", () => {
  it("Theme-Datei lässt sich wieder einlesen (inkl. Feinjustierung, Überschreibungen, Schrift)", () => {
    const s = { ...t, tune: { hue: 12, chroma: 1.2 }, overrides: { surface: "#101010" } };
    const back = parseThemeFile(byId("theme", s).text);
    expect(back.name).toBe("Zug Abend");
    expect(back.settings).toEqual(s);
    expect(back.fonts).toEqual(f);
  });
  it("Import lehnt fremde Dateien ab", () => {
    expect(() => parseThemeFile('{"hello":1}')).toThrow();
    expect(() => parseThemeFile('{"source":"#db79a9","scheme":"x","mode":"dark"}')).toThrow();
  });
  it("Windows Terminal: 16 Farben + Hinter-/Vordergrund", () => {
    const s = JSON.parse(byId("terminal").text);
    const keys = ["black", "red", "green", "yellow", "blue", "purple", "cyan", "white"];
    for (const k of [...keys, ...keys.map((k) => "bright" + k[0].toUpperCase() + k.slice(1)), "background", "foreground"]) {
      expect(s[k], k).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(s.background).toBe(palette(t).background);
  });
  it("base16: base00 … base0F", () => {
    const y = byId("base16").text;
    for (const k of ["base00", "base05", "base0A", "base0D", "base0F"]) expect(y).toMatch(new RegExp(`${k}: "#[0-9a-f]{6}"`));
  });
  it("pywal: color0 … color15", () => {
    const w = JSON.parse(byId("pywal").text);
    expect(Object.keys(w.colors)).toHaveLength(16);
  });
  it("Befehle enthalten Farbe, Variante, Schrift und Überschreibungen", () => {
    const c = commands({ ...t, overrides: { primary: "#00ff00" } }, f);
    expect(c.windows).toBe('wintheme --color #db79a9 --scheme tonal-spot --mode dark --font "Hack Nerd Font Mono" --override primary=#00ff00');
    expect(c.linux).toBe("wallthemes --color '#db79a9' --scheme tonal-spot --mode dark --override primary='#00ff00'");
  });
});

describe("Vorlagen (matugen/fontgen-Platzhalter)", () => {
  it("füllt Farben, Formate, Schriften und Modus", () => {
    const out = renderTemplate(
      "{{colors.primary.default.hex}} {{ colors.primary.default.hex_stripped }} {{colors.surface.light.hex}} " +
      "{{colors.primary.default.red}} {{fonts.mono}} {{fonts.mono_px}} {{mode}} {{colors.gibtsnicht.default.hex}}", t, "", f);
    expect(out).toBe(`#feb0d3 feb0d3 ${palette({ ...t, mode: "light" }).surface} 254 Hack Nerd Font Mono 12 dark {{colors.gibtsnicht.default.hex}}`);
  });
});

describe("Linux-Terminals", () => {
  const pal = palette(t);
  const hex = /#[0-9a-f]{6}/g;
  it("kitty: 16 Farben, Hinter-/Vordergrund, Schrift", () => {
    const k = byId("kitty").text;
    for (let i = 0; i < 16; i++) expect(k).toMatch(new RegExp(`^color${i} #[0-9a-f]{6}$`, "m"));
    expect(k).toContain(`background ${pal.background}`);
    expect(k).toContain(`foreground ${pal.on_surface}`);
    expect(k).toContain("font_family Hack Nerd Font Mono\nfont_size 9");
  });
  it("Alacritty: gültige Tabellen, normal/bright je 8 Farben", () => {
    const a = byId("alacritty").text;
    for (const sec of ["[colors.primary]", "[colors.cursor]", "[colors.selection]", "[colors.normal]", "[colors.bright]", "[font]"]) expect(a).toContain(sec);
    const normal = a.split("[colors.normal]")[1].split("[colors.bright]")[0];
    expect(normal.match(hex)).toHaveLength(8);
    expect(a).toContain('normal = { family = "Hack Nerd Font Mono" }');
  });
  it("foot: Farben ohne #, regular0–7 und bright0–7", () => {
    const ft = byId("foot").text;
    const colors = ft.split("[colors]")[1];
    expect(colors).not.toContain("#");
    for (let i = 0; i < 8; i++) { expect(ft).toMatch(new RegExp(`^regular${i}=[0-9a-f]{6}$`, "m")); expect(ft).toMatch(new RegExp(`^bright${i}=[0-9a-f]{6}$`, "m")); }
    expect(ft).toContain("font=Hack Nerd Font Mono:size=9");
  });
  it("Ghostty: palette 0–15", () => {
    const g = byId("ghostty").text;
    for (let i = 0; i < 16; i++) expect(g).toMatch(new RegExp(`^palette = ${i}=#[0-9a-f]{6}$`, "m"));
    expect(g).toContain('font-family = "Hack Nerd Font Mono"');
  });
  it("WezTerm: ansi/brights mit je 8 Farben, Name in den Metadaten", () => {
    const w = byId("wezterm").text;
    expect(w.match(/^ansi = \[(.*)\]$/m)![1].match(hex)).toHaveLength(8);
    expect(w.match(/^brights = \[(.*)\]$/m)![1].match(hex)).toHaveLength(8);
    expect(w).toContain('name = "Zug Abend"');
  });
  it("gleiche ANSI-Farben wie Windows Terminal", () => {
    const wt = JSON.parse(byId("terminal").text);
    expect(byId("kitty").text).toContain(`color1 ${wt.red}`);
    expect(byId("ghostty").text).toContain(`palette = 12=${wt.brightBlue}`);
  });
  it("ohne gewählte Schrift keine Schriftzeilen", () => {
    const none = exportsFor("x", t);
    const get = (id: string) => none.find((x) => x.id === id)!.text;
    expect(get("kitty")).not.toContain("font_family");
    expect(get("alacritty")).not.toContain("[font]");
    expect(get("foot")).not.toContain("[main]");
    expect(get("ghostty")).not.toContain("font-family");
  });
  it("Name mit Zeilenumbruch bricht den Kommentar nicht", () => {
    const k = exportsFor("a\nb", t).find((x) => x.id === "kitty")!.text;
    expect(k.split("\n")[0]).toBe("# a b – Theme Studio (tonal-spot, dark)");
  });
});

describe("Linux-Desktop", () => {
  const pal = palette(t);
  it("GTK: libadwaita-Farbnamen mit Theme-Farben", () => {
    const g = byId("gtk").text;
    expect(g).toContain(`@define-color accent_bg_color ${pal.primary};`);
    expect(g).toContain(`@define-color window_bg_color ${pal.surface};`);
    for (const k of ["accent_fg_color", "view_bg_color", "headerbar_bg_color", "card_bg_color", "popover_bg_color", "destructive_bg_color"]) expect(g).toContain(`@define-color ${k} `);
    // jede Zeile außerhalb des Kommentars ist eine gültige Definition
    for (const l of g.split("\n").filter((x) => x && !x.startsWith("/*") && !x.startsWith(" *"))) expect(l).toMatch(/^@define-color [a-z_]+ (#[0-9a-f]{6}|rgba\([\d., ]+\));$/);
  });
  it("Hyprland: Variablen für alle Rollen und Rahmenfarben", () => {
    const h = byId("hyprland").text;
    expect(h).toContain(`$primary = rgb(${pal.primary.slice(1)})`);
    expect(h).toContain(`$surface_container_high = rgb(${pal.surface_container_high.slice(1)})`);
    expect(h).toMatch(/col\.active_border = \$primary \$tertiary 45deg/);
    expect(h.split("{").length).toBe(h.split("}").length);
  });
  it("Waybar: @define-color für alle Rollen, Schrift für die Leiste", () => {
    const w = byId("waybar").text;
    expect(w.match(/^@define-color /gm)).toHaveLength(Object.keys(pal).length);
    expect(w).toContain(`@define-color on_surface ${pal.on_surface};`);
    expect(w).toContain('font-family: "Hack Nerd Font Propo";');
    expect(exportsFor("x", t).find((x) => x.id === "waybar")!.text).not.toContain("font-family");
  });
  it("fuzzel: RRGGBBAA ohne #", () => {
    const z = byId("fuzzel").text.split("[colors]")[1];
    for (const l of z.trim().split("\n")) expect(l).toMatch(/^[a-z-]+=[0-9a-f]{8}$/);
  });
  it("rofi: Variablen mit Theme-Farben, Klammern ausgeglichen, Schrift im *-Block", () => {
    const r = byId("rofi").text;
    expect(r).toContain(`ts-primary: ${pal.primary};`);
    expect(r).toContain(`ts-sel-bg: ${pal.secondary_container};`);
    expect(r).toContain(`font: "${f.ui} ${f.uiSize + 1}";`);
    expect(r.split("{").length).toBe(r.split("}").length);
    // jede benutzte Variable ist definiert
    const defined = new Set([...r.matchAll(/^\s+(ts-[a-z-]+):/gm)].map((m) => m[1]));
    for (const [, v] of r.matchAll(/@(ts-[a-z-]+)/g)) expect(defined).toContain(v);
    expect(exportsFor("x", t).find((x) => x.id === "rofi")!.text).not.toContain("font:");
  });
  it("mako: Schlüssel=Wert, kritisch in Fehlerfarben", () => {
    const m = byId("mako").text;
    expect(m).toContain(`border-color=${pal.primary}`);
    expect(m).toContain(`[urgency=critical]\nbackground-color=${pal.error_container}`);
    for (const l of m.split("\n").filter((x) => x && !x.startsWith("#") && !x.startsWith("["))) expect(l).toMatch(/^[a-z-]+=.+$/);
  });
  it("dunst: drei Dringlichkeiten mit Farben in Anführungszeichen", () => {
    const d = byId("dunst").text;
    for (const u of ["low", "normal", "critical"]) expect(d).toContain(`[urgency_${u}]`);
    expect(d).toContain(`frame_color = "${pal.primary}"`);
    expect(d).toContain(`font = "${f.ui} ${f.uiSize}"`);
    for (const l of d.split("\n").filter((x) => x && !x.startsWith("#") && !x.startsWith("["))) expect(l).toMatch(/^[a-z_]+ = ("[^"]*"|frame)$/);
  });
  it("btop: alle Schlüssel als theme[…]=\"#rrggbb\"", () => {
    const b = byId("btop").text;
    const lines = b.split("\n").filter((x) => x && !x.startsWith("#"));
    for (const l of lines) expect(l).toMatch(/^theme\[[a-z_]+\]="#[0-9a-f]{6}"$/);
    for (const k of ["main_bg", "main_fg", "hi_fg", "selected_bg", "cpu_box", "temp_start", "process_end"]) expect(b).toContain(`theme[${k}]=`);
    expect(b).toContain(`theme[main_bg]="${pal.surface}"`);
  });
  it("Kommentar-Ende im Namen bricht das CSS nicht", () => {
    const g = exportsFor("a */ b", t).find((x) => x.id === "gtk")!.text;
    expect(g.indexOf("*/")).toBe(g.lastIndexOf("*/"));
  });
});
