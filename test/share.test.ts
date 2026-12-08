import { describe, expect, it } from "vitest";
import { palette } from "../src/lib/color";
import { DEFAULT_FONTS, FONT_PRESETS } from "../src/lib/fonts";
import { postColors, postText, setPostText } from "../src/lib/sharePost";
import { readShareLink, readShareSetLink, readThemeSetFile, shareLink, shareSetLink, themeSetFile, WEB_URL, withOtherMode } from "../src/lib/share";

describe("Theme-Links", () => {
  const s = { source: "#db79a9", scheme: "vibrant", mode: "light", contrast: 0.2, tune: { hue: -8, chroma: 1.1 }, overrides: { primary: "#00ff00" } } as const;
  it("hin und zurück – inkl. Umlauten im Namen", () => {
    const link = shareLink("Zug Abend – Grün", s, FONT_PRESETS.jetbrains);
    expect(link.startsWith(WEB_URL + "#t=")).toBe(true);
    const back = readShareLink(link)!;
    expect(back.name).toBe("Zug Abend – Grün");
    expect(back.settings).toEqual(s);
    expect(back.fonts).toEqual(FONT_PRESETS.jetbrains);
  });
  it("kein Link → null, kaputter Link → Fehler", () => {
    expect(readShareLink("hallo")).toBeNull();
    expect(() => readShareLink(WEB_URL + "#t=bm9wZW5vcGVub3Blbm9wZQ")).toThrow();
  });
});

describe("Text für einen Post", () => {
  const s = { source: "#4b51ae", scheme: "tonal-spot", mode: "dark", contrast: 0 } as const;
  const link = WEB_URL + "#t=abc";
  it("schlicht: Name, Variante, sechs Farben, Schrift, Link", () => {
    const text = postText("text", "Abend", s, FONT_PRESETS.jetbrains, link);
    const lines = text.trim().split("\n");
    expect(lines[0]).toBe("Abend – Tonal Spot · dunkel");
    expect(lines[1].match(/#[0-9a-f]{6}/g)).toHaveLength(6);
    expect(lines[2]).toBe("Schrift: JetBrainsMono Nerd Font Mono");
    expect(lines[3]).toBe(`Theme öffnen: ${link}`);
  });
  it("Markdown: Farbtabelle und Link, ohne Schrift keine Schriftzeile", () => {
    const md = postText("markdown", "Abend", s, DEFAULT_FONTS, link);
    expect(md).toContain("| Rolle | Farbe |");
    expect(md.match(/^\| .+ \| `#[0-9a-f]{6}` \|$/gm)).toHaveLength(6);
    expect(md).not.toContain("Schrift");
    expect(md).toContain(`[Theme öffnen](${link})`);
    expect(postColors(s)[0][1]).toBe(palette(s).primary);
  });
});

describe("Mehrere Themes teilen", () => {
  const a = { name: "Abend", settings: { source: "#4b51ae", scheme: "tonal-spot", mode: "dark", contrast: 0 } as const, fonts: FONT_PRESETS.jetbrains };
  const set = withOtherMode(a, (m) => (m === "dark" ? "dunkel" : "hell"));
  it("Paar: zweites Theme im anderen Modus", () => {
    expect(set.map((x) => [x.name, x.settings.mode])).toEqual([["Abend", "dark"], ["Abend (hell)", "light"]]);
  });
  it("Sammel-Link hin und zurück, kurz dank Kompression; ein einzelner Link ist kein Sammel-Link", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ ...a, name: `Theme ${i}`, settings: { ...a.settings, source: `#${(0x100000 + i * 4099).toString(16)}` } }));
    const link = shareSetLink(many);
    expect(link.startsWith(WEB_URL + "#ts=")).toBe(true);
    expect(link.length).toBeLessThan(2000);
    const back = readShareSetLink(link)!;
    expect(back.map((x) => x.name)).toEqual(many.map((x) => x.name));
    expect(back[3].settings).toEqual(many[3].settings);
    expect(back[0].fonts).toEqual(FONT_PRESETS.jetbrains);
    expect(readShareSetLink(shareLink("x", a.settings, a.fonts))).toBeNull();
    expect(readShareLink(link)).toBeNull();
    expect(() => readShareSetLink(WEB_URL + "#ts=bm9wZW5vcGVub3Blbm9wZQ")).toThrow();
  });
  it("Sammeldatei: endet auf .theme.json, einzelne Theme-Datei ist keine", () => {
    const f = themeSetFile(set);
    expect(f.filename).toBe("theme-studio-2-themes.theme.json");
    expect(readThemeSetFile(f.text)!.map((x) => x.settings.mode)).toEqual(["dark", "light"]);
    expect(readThemeSetFile(JSON.stringify({ name: "x", ...a.settings }))).toBeNull();
    expect(readThemeSetFile("kein json")).toBeNull();
  });
  it("Text für einen Post: eine Zeile je Theme, Tabelle in Markdown", () => {
    const text = setPostText("text", set, "L");
    expect(text.split("\n")).toHaveLength(5);
    expect(text).toContain("• Abend (hell) – Tonal Spot · hell");
    const md = setPostText("markdown", [{ ...a, name: "A|B" }], "L");
    expect(md).toContain("| A\\|B | Tonal Spot · dunkel |");
    expect(md).toContain("](L)");
  });
});
