import { describe, expect, it } from "vitest";
import { palette } from "../src/lib/color";
import { DEFAULT_FONTS, FONT_PRESETS } from "../src/lib/fonts";
import { postColors, postText } from "../src/lib/sharePost";
import { readShareLink, shareLink, WEB_URL } from "../src/lib/share";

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
