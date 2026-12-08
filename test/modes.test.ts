import { describe, expect, it } from "vitest";
import { palette, type ThemeSettings } from "../src/lib/color";
import { exportsFor, parseThemeFile } from "../src/lib/exporters";
import { inMode, modeLabel, modesOf, pairPalettes } from "../src/lib/modes";
import { readShareLink, shareLink } from "../src/lib/share";
import { DEFAULT_FONTS } from "../src/lib/fonts";
import { vscodeSettings, vscodeVsix } from "../src/lib/vscode";
import { strFromU8, unzipSync } from "fflate";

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

describe("Exporte eines Paars", () => {
  const files = exportsFor("Wald", pair, undefined, DEFAULT_FONTS);
  const get = (id: string) => files.find((f) => f.id === id)!;

  it("Windows Terminal: zwei Schemata, colorScheme hell/dunkel", () => {
    const wt = JSON.parse(get("terminal").text);
    expect(wt.schemes.map((x: { name: string }) => x.name)).toEqual(["Wald Light", "Wald Dark"]);
    expect(wt.profiles.defaults.colorScheme).toEqual({ light: "Wald Light", dark: "Wald Dark" });
  });

  it("kitty-Autodateien, Ghostty theme = light:…,dark:…, WezTerm je Hälfte, CSS mit prefers-color-scheme", () => {
    expect(get("kitty-dark").filename).toBe("dark-theme.auto.conf");
    expect(get("kitty-light").text).toContain(`background ${pairPalettes(pair).light.background}`);
    expect(get("ghostty").text).toContain("theme = light:theme-studio-light,dark:theme-studio-dark");
    expect(get("ghostty-dark").text).toContain(`background = ${pairPalettes(pair).dark.background}`);
    expect(files.some((f) => f.id === "wezterm")).toBe(false);
    expect(get("wezterm-auto").text).toContain('"Wald Dark"');
    expect(get("css").text).toContain("@media (prefers-color-scheme: dark)");
    expect(get("css").text).toContain(`--surface: ${pairPalettes(pair).dark.surface}`);
  });

  it("ohne Paar bleibt alles wie bisher", () => {
    const one = exportsFor("Wald", { ...pair, pair: undefined }, undefined, DEFAULT_FONTS);
    expect(one.some((f) => f.id.startsWith("kitty-") || f.id.startsWith("ghostty-"))).toBe(false);
    expect(JSON.parse(one.find((f) => f.id === "terminal")!.text).name).toBe("Wald");
  });

  it("VS Code: Erweiterung mit zwei Themes und automatischem Wechsel", () => {
    const set = vscodeSettings("Wald", DEFAULT_FONTS, pair);
    expect(set["workbench.colorTheme"]).toBe("Wald Light");
    expect(set["window.autoDetectColorScheme"]).toBe(true);
    const zip = unzipSync(vscodeVsix("Wald", pair, palette(pair)).bytes);
    const pkg = JSON.parse(strFromU8(zip["extension/package.json"]));
    expect(pkg.contributes.themes.map((x: { label: string; uiTheme: string }) => `${x.label}|${x.uiTheme}`)).toEqual(["Wald Light|vs", "Wald Dark|vs-dark"]);
    expect(Object.keys(zip)).toContain("extension/themes/theme-dark.json");
  });
});
