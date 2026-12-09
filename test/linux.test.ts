// „Anwenden“ unter Linux ohne eigene Skripte – mit nachgebautem ~/.config.
import { describe, expect, it } from "vitest";
import { alacrittyInclude, applyLinux, detectLinux, placeMarked, resetLinux, type LinuxBridge } from "../src/lib/linux/apply";
import type { WinEnv } from "../src/lib/windows/bridge";
import { FONT_PRESETS } from "../src/lib/fonts";
import { palette } from "../src/lib/color";

const HOME = "/home/jason";
const C = `${HOME}/.config`;
const ENV: WinEnv = { os: "linux", home: HOME, appdata: "", localappdata: "", documents: "", komorebiConfigHome: "", tools: {}, logFile: "log", windowsBuild: "", shell: "/bin/zsh" };
const SETTINGS = { source: "#944365", scheme: "tonal-spot", mode: "dark", contrast: 0 } as const;

function fakeLinux(files: Record<string, string>, dirs: string[] = []) {
  const fs = new Map(Object.entries(files));
  const ds = new Set(dirs);
  for (const f of fs.keys()) for (let i = f.lastIndexOf("/"); i > 0; i = f.lastIndexOf("/", i - 1)) ds.add(f.slice(0, i));
  const log: string[] = [];
  const writes: string[] = [];
  const b: LinuxBridge = {
    env: async () => ENV,
    exists: async (p) => fs.has(p) || ds.has(p),
    read: async (p) => fs.get(p) ?? null,
    backupBegin: async () => "1700000000000",
    write: async (_s, p, text) => { writes.push(p); fs.set(p, text); },
    remove: async (_s, p) => fs.delete(p),
    log: async (lines) => { log.push(...lines); return "apply.log"; },
  };
  return { b, fs, log, writes };
}

const KITTY = "font_size 11\n# meine Farben\nforeground #ffffff\n";
const ALACRITTY = '[window]\nopacity = 0.9\n\n[general]\nlive_config_reload = true\n\n[font]\nsize = 10\n';
const FOOT = "font=monospace:size=10\n\n[colors]\nalpha=0.9\n";
const HYPR = "monitor=,preferred,auto,1\ngeneral {\n    gaps_in = 4\n}\n";
const WAYBAR = "* { border: none; }\nwindow#waybar { background: @surface; }\n";

describe("Linux eingebaut: Erkennung", () => {
  it("findet eingerichtete Programme, GTK schon am Ordner, Ghostty mit beiden Dateinamen", async () => {
    const { b } = fakeLinux({ [`${C}/kitty/kitty.conf`]: KITTY, [`${C}/ghostty/config`]: "font-size = 11\n" }, [`${C}/gtk-3.0`]);
    const d = await detectLinux(b);
    const by = (id: string) => d.find((x) => x.id === id)!;
    expect(by("kitty").found).toBe(true);
    expect(by("ghostty")).toMatchObject({ found: true, main: `${C}/ghostty/config` });
    expect(by("gtk3")).toMatchObject({ found: true, main: `${C}/gtk-3.0/gtk.css` });
    expect(by("gtk4").found).toBe(false);
    expect(by("alacritty")).toMatchObject({ found: false, hint: "keine ~/.config/alacritty/alacritty.toml gefunden" });
  });
  it("Ghostty: neuer Dateiname config.ghostty hat Vorrang", async () => {
    const { b } = fakeLinux({ [`${C}/ghostty/config.ghostty`]: "", [`${C}/ghostty/config`]: "" });
    expect((await detectLinux(b)).find((x) => x.id === "ghostty")!.main).toBe(`${C}/ghostty/config.ghostty`);
  });
});

describe("Linux eingebaut: Anwenden", () => {
  const files = {
    [`${C}/kitty/kitty.conf`]: KITTY, [`${C}/alacritty/alacritty.toml`]: ALACRITTY, [`${C}/foot/foot.ini`]: FOOT,
    [`${C}/hypr/hyprland.conf`]: HYPR, [`${C}/waybar/style.css`]: WAYBAR,
  };
  it("schreibt Theme-Dateien und setzt Einbinde-Zeilen an die richtige Stelle", async () => {
    const { b, fs } = fakeLinux(files, [`${C}/gtk-4.0`]);
    const { results } = await applyLinux(b, { name: "Dusk", settings: SETTINGS, fonts: FONT_PRESETS.iosevka });
    const st = Object.fromEntries(results.map((r) => [r.id, r.status]));
    expect(st).toMatchObject({ kitty: "ok", alacritty: "ok", foot: "ok", hyprland: "ok", waybar: "ok", gtk4: "ok", gtk3: "skipped", ghostty: "skipped", fuzzel: "skipped" });

    const kitty = fs.get(`${C}/kitty/kitty.conf`)!;
    expect(kitty.startsWith(KITTY)).toBe(true);                       // eigene Zeilen bleiben, Theme kommt danach
    expect(kitty).toMatch(/include theme-studio\.conf\n# <<< theme-studio\n$/);
    expect(fs.get(`${C}/kitty/theme-studio.conf`)).toContain(`background ${palette(SETTINGS).background}`);
    expect(fs.get(`${C}/kitty/theme-studio.conf`)).toContain("font_family Iosevka Nerd Font Mono");

    const foot = fs.get(`${C}/foot/foot.ini`)!;                        // include muss in [main] stehen → ganz oben
    expect(foot.startsWith("# >>> theme-studio")).toBe(true);
    expect(foot).toContain("include=~/.config/foot/theme-studio.ini");
    expect(foot.indexOf("include=")).toBeLessThan(foot.indexOf("[colors]"));

    const waybar = fs.get(`${C}/waybar/style.css`)!;                   // @import vor allen Regeln
    expect(waybar.startsWith('/* >>> theme-studio (wird beim Anwenden ersetzt) */\n@import "theme-studio.css";')).toBe(true);
    expect(waybar.endsWith(WAYBAR)).toBe(true);

    expect(fs.get(`${C}/hypr/hyprland.conf`)).toContain("source = ~/.config/hypr/theme-studio.conf");
    expect(fs.get(`${C}/gtk-4.0/gtk.css`)).toBe("/* >>> theme-studio (wird beim Anwenden ersetzt) */\n@import 'theme-studio.css';\n/* <<< theme-studio */\n");

    const ala = fs.get(`${C}/alacritty/alacritty.toml`)!;              // unter das vorhandene [general]
    expect(ala).toContain('[general]\n# >>> theme-studio (wird beim Anwenden ersetzt)\nimport = ["~/.config/alacritty/theme-studio.toml"]\n# <<< theme-studio\nlive_config_reload = true');
    expect(ala.match(/\[general\]/g)).toHaveLength(1);
  });
  it("zweimal anwenden ändert die Hauptkonfig nicht noch einmal (idempotent)", async () => {
    const { b, fs } = fakeLinux(files, [`${C}/gtk-4.0`]);
    await applyLinux(b, { name: "Dusk", settings: SETTINGS });
    const first = new Map(fs);
    await applyLinux(b, { name: "Dusk", settings: { ...SETTINGS, mode: "light" } });
    for (const p of Object.keys(files)) expect(fs.get(p), p).toBe(first.get(p));
    expect(fs.get(`${C}/kitty/theme-studio.conf`)).not.toBe(first.get(`${C}/kitty/theme-studio.conf`));
  });
  it("nur gewählte Ziele; ohne Schrift keine Schriftzeilen", async () => {
    const { b, fs } = fakeLinux(files);
    const { results } = await applyLinux(b, { name: "Dusk", settings: SETTINGS, only: ["kitty"] });
    expect(results.filter((r) => r.status === "ok").map((r) => r.id)).toEqual(["kitty"]);
    expect(fs.get(`${C}/foot/foot.ini`)).toBe(FOOT);
    expect(fs.get(`${C}/kitty/theme-studio.conf`)).not.toContain("font_family");
  });
  it("Alacritty mit eigenem import: Datei schreiben, Konfig nicht anfassen, Hinweis", async () => {
    const own = '[general]\nimport = ["~/.config/alacritty/mine.toml"]\n';
    const { b, fs } = fakeLinux({ [`${C}/alacritty/alacritty.toml`]: own });
    const { results } = await applyLinux(b, { name: "Dusk", settings: SETTINGS });
    expect(results.find((r) => r.id === "alacritty")!.status).toBe("warn");
    expect(fs.get(`${C}/alacritty/alacritty.toml`)).toBe(own);
    expect(fs.has(`${C}/alacritty/theme-studio.toml`)).toBe(true);
  });
  it("ein Fehler bei einem Ziel hält die anderen nicht auf", async () => {
    const { b, fs } = fakeLinux(files);
    const write = b.write;
    b.write = async (s, p, t) => { if (p.includes("/foot/")) throw new Error("schreibgeschützt"); return write(s, p, t); };
    const { results } = await applyLinux(b, { name: "Dusk", settings: SETTINGS });
    expect(results.find((r) => r.id === "foot")).toMatchObject({ status: "error", message: "schreibgeschützt" });
    expect(results.find((r) => r.id === "kitty")!.status).toBe("ok");
    expect(fs.get(`${C}/foot/foot.ini`)).toBe(FOOT);
  });
  it("Protokoll nennt Sicherung und jedes Ziel", async () => {
    const { b, log } = fakeLinux(files);
    await applyLinux(b, { name: "Dusk", settings: SETTINGS });
    expect(log[0]).toBe("=== Linux eingebaut: Dusk (Sicherung 1700000000000)");
    expect(log.some((l) => l.includes("✓ kitty"))).toBe(true);
  });
});

describe("Linux eingebaut: Zurücksetzen", () => {
  it("stellt die Hauptkonfig wie vorher her und entfernt die Theme-Dateien", async () => {
    const files = { [`${C}/kitty/kitty.conf`]: KITTY, [`${C}/alacritty/alacritty.toml`]: ALACRITTY, [`${C}/foot/foot.ini`]: FOOT, [`${C}/waybar/style.css`]: WAYBAR };
    const { b, fs } = fakeLinux(files);
    await applyLinux(b, { name: "Dusk", settings: SETTINGS });
    const done = await resetLinux(b);
    expect(done).toContain("kitty: Einbindung entfernt");
    for (const [p, t] of Object.entries(files)) expect(fs.get(p), p).toBe(t);
    expect([...fs.keys()].filter((p) => p.includes("theme-studio"))).toEqual([]);
  });
  it("fasst Dateien ohne Block nicht an", async () => {
    const { b, writes } = fakeLinux({ [`${C}/kitty/kitty.conf`]: KITTY });
    expect(await resetLinux(b)).toEqual([]);
    expect(writes).toEqual([]);
  });
});

describe("Linux eingebaut: Bausteine", () => {
  it("placeMarked: oben/unten, ersetzen, entfernen, CRLF", () => {
    const once = placeMarked("a\r\nb\r\n", "hash", "x", "top");
    expect(once).toBe("# >>> theme-studio (wird beim Anwenden ersetzt)\nx\n# <<< theme-studio\n\na\nb\n");
    expect(placeMarked(once, "hash", "y", "top")).toBe(once.replace("\nx\n", "\ny\n"));
    expect(placeMarked(once, "hash", null, "top")).toBe("a\nb\n");
    expect(placeMarked(null, "css", null, "top")).toBe("");
    expect(placeMarked("a", "hash", "x", "bottom")).toBe("a\n\n# >>> theme-studio (wird beim Anwenden ersetzt)\nx\n# <<< theme-studio\n");
  });
  it("alacrittyInclude: ohne [general] wird eine Tabelle am Ende angelegt (gültiges TOML)", () => {
    const out = alacrittyInclude("[font]\nsize = 10\n", 'import = ["x"]')!;
    expect(out).toBe('[font]\nsize = 10\n\n[general]\n# >>> theme-studio (wird beim Anwenden ersetzt)\nimport = ["x"]\n# <<< theme-studio\n');
    expect(alacrittyInclude(out, 'import = ["x"]')).toBe(out);
  });
});

describe("Linux eingebaut: hell + dunkel als Paar", () => {
  const PAIR = { ...SETTINGS, pair: true };
  it("kitty bekommt Autodateien, Ghostty theme = light:…,dark:… mit Dateien in themes/", async () => {
    const { b, fs } = fakeLinux({ [`${C}/kitty/kitty.conf`]: KITTY, [`${C}/ghostty/config`]: "font-size = 11\n" });
    await applyLinux(b, { name: "Paar", settings: PAIR });
    expect(fs.get(`${C}/kitty/dark-theme.auto.conf`)).toContain(`background ${palette(SETTINGS).background}`);
    expect(fs.get(`${C}/kitty/light-theme.auto.conf`)).toContain(`background ${palette({ ...SETTINGS, mode: "light" }).background}`);
    expect(fs.get(`${C}/ghostty/theme-studio`)).toContain("theme = light:theme-studio-light,dark:theme-studio-dark");
    expect(fs.has(`${C}/ghostty/themes/theme-studio-dark`)).toBe(true);
  });

  it("ohne Paar verschwinden eigene Autodateien wieder, fremde bleiben; Zurücksetzen räumt alles weg", async () => {
    const { b, fs } = fakeLinux({ [`${C}/kitty/kitty.conf`]: KITTY, [`${C}/ghostty/config`]: "", [`${C}/ghostty/themes/theme-studio-light`]: "background = #ffffff\n" });
    await applyLinux(b, { name: "Paar", settings: PAIR });
    await applyLinux(b, { name: "Einzeln", settings: SETTINGS });
    expect(fs.has(`${C}/kitty/dark-theme.auto.conf`)).toBe(false);
    expect(fs.has(`${C}/ghostty/themes/theme-studio-dark`)).toBe(false);
    await applyLinux(b, { name: "Paar", settings: PAIR });
    await resetLinux(b);
    expect([...fs.keys()].filter((p) => p.includes(".auto.conf") || p.includes("/themes/theme-studio-dark"))).toEqual([]);
  });

  it("eigene Autodateien des Nutzers bleiben bei einem Theme ohne Paar unberührt", async () => {
    const mine = "# mein helles Theme\nbackground #ffffff\n";
    const { b, fs } = fakeLinux({ [`${C}/kitty/kitty.conf`]: KITTY, [`${C}/kitty/light-theme.auto.conf`]: mine });
    await applyLinux(b, { name: "Einzeln", settings: SETTINGS });
    await resetLinux(b);
    expect(fs.get(`${C}/kitty/light-theme.auto.conf`)).toBe(mine);
  });
});
