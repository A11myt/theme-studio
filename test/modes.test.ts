import { describe, expect, it } from "vitest";
import { palette, type ThemeSettings } from "../src/lib/color";
import { exportsFor, parseThemeFile } from "../src/lib/exporters";
import { inMode, modeLabel, modesOf, pairPalettes } from "../src/lib/modes";
import { readShareLink, shareLink } from "../src/lib/share";
import { DEFAULT_FONTS } from "../src/lib/fonts";

const pair: ThemeSettings = { source: "#4a7c59", scheme: "vibrant", mode: "light", pair: true, contrast: 0, overrides: { surface: "#ffffff" } };

describe("Hell + dunkel als Paar", () => {
  it("übersteht Theme-Datei und Link", () => {
    const file = exportsFor("Wald", pair, undefined, DEFAULT_FONTS).find((f) => f.id === "theme")!;
    expect(parseThemeFile(file.text).settings.pair).toBe(true);
    expect(readShareLink(shareLink("Wald", pair, DEFAULT_FONTS))?.settings.pair).toBe(true);
    // ohne Paar bleibt das Feld weg (ältere Dateien/Links unverändert)
    expect("pair" in parseThemeFile(JSON.stringify({ source: "#4a7c59", scheme: "vibrant", mode: "dark" })).settings).toBe(false);
  });

  it("Standard zuerst, Überschreibungen nur im Standard-Modus", () => {
    expect(modesOf(pair)).toEqual(["light", "dark"]);
    expect(modesOf({ ...pair, pair: undefined })).toEqual(["light"]);
    const p = pairPalettes(pair);
    expect(p.light.surface).toBe("#ffffff");
    expect(p.dark.surface).toBe(palette({ ...pair, mode: "dark", overrides: undefined }).surface);
    expect(inMode(pair, "light")).toBe(pair);
  });

  it("Bezeichnung", () => {
    expect(modeLabel(pair)).toBe("hell + dunkel");
    expect(modeLabel({ mode: "dark" })).toBe("dunkel");
  });
});
