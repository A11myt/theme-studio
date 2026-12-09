import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { palette } from "../src/lib/color";
import { alacrittyInclude, LINUX_TARGETS, placeMarked } from "../src/lib/linux/apply";
import { installScript } from "../src/lib/linux/installScript";

// Das erzeugte install.sh wirklich mit bash gegen ein Wegwerf-HOME laufen lassen.
const t = { source: "#db79a9", scheme: "tonal-spot", mode: "dark", contrast: 0 } as const;
const script = installScript("Zug 'Abend'", t);
const c = palette(t);
const target = (id: string) => LINUX_TARGETS.find((x) => x.id === id)!;

function home(files: Record<string, string>, dirs: string[] = []) {
  const h = mkdtempSync(join(tmpdir(), "ts-install-"));
  for (const d of dirs) mkdirSync(join(h, ".config", d), { recursive: true });
  for (const [p, text] of Object.entries(files)) { mkdirSync(join(h, ".config", p, ".."), { recursive: true }); writeFileSync(join(h, ".config", p), text); }
  writeFileSync(join(h, "install.sh"), script);
  return h;
}
const run = (h: string, ...args: string[]) =>
  execFileSync("bash", [join(h, "install.sh"), ...args], { env: { HOME: h, PATH: process.env.PATH ?? "/usr/bin:/bin" }, encoding: "utf8", input: "" });
const read = (h: string, p: string) => readFileSync(join(h, ".config", p), "utf8");
const has = (h: string, p: string) => existsSync(join(h, ".config", p));

describe("install.sh im Theme-Paket", () => {
  it("ist gültiges bash", () => {
    const h = home({});
    execFileSync("bash", ["-n", join(h, "install.sh")]);
  });

  it("schreibt nur in eingerichtete Programme – gleiches Ergebnis wie „Anwenden → Eingebaut“", () => {
    const kitty = "font_size 11\n";
    const foot = "[main]\nfont=Hack:size=10\n";
    const ala = "[general]\nlive_config_reload = true\n\n[window]\nopacity = 0.9\n";
    const h = home({ "kitty/kitty.conf": kitty, "foot/foot.ini": foot, "alacritty/alacritty.toml": ala }, ["gtk-3.0"]);
    const out = run(h, "--yes");
    expect(out).toMatch(/✓ kitty: /);
    const cfg = join(h, ".config");
    expect(read(h, "kitty/theme-studio.conf")).toBe(target("kitty").text("Zug 'Abend'", c, t));
    expect(read(h, "kitty/kitty.conf")).toBe(placeMarked(kitty, "hash", "include theme-studio.conf", "bottom"));
    expect(read(h, "foot/foot.ini")).toBe(placeMarked(foot, "hash", `include=${cfg}/foot/theme-studio.ini`, "top"));
    expect(read(h, "alacritty/alacritty.toml")).toBe(alacrittyInclude(ala, `import = ["${cfg}/alacritty/theme-studio.toml"]`));
    expect(read(h, "gtk-3.0/gtk.css")).toBe(placeMarked(null, "css", "@import 'theme-studio.css';", "top"));
    expect(has(h, "gtk-4.0"), "nicht eingerichtet → nicht angelegt").toBe(false);
    expect(has(h, "hypr")).toBe(false);

    // zweiter Lauf ändert nichts (idempotent)
    expect(run(h, "--yes")).toMatch(/nichts geändert/);
    expect(read(h, "kitty/kitty.conf")).toBe(placeMarked(kitty, "hash", "include theme-studio.conf", "bottom"));

    // --undo stellt den Stand vor der Installation her
    run(h, "--undo");
    expect(read(h, "kitty/kitty.conf")).toBe(kitty);
    expect(read(h, "foot/foot.ini")).toBe(foot);
    expect(read(h, "alacritty/alacritty.toml")).toBe(ala);
    expect(has(h, "kitty/theme-studio.conf")).toBe(false);
    expect(has(h, "gtk-3.0/gtk.css")).toBe(false);
    expect(run(h, "--undo")).toMatch(/Keine Sicherung/);
  });

  it("ersetzt einen alten Block statt einen zweiten anzuhängen", () => {
    const old = "# >>> theme-studio (wird beim Anwenden ersetzt)\ninclude alt.conf\n# <<< theme-studio\n\nfont_size 11\n";
    const h = home({ "kitty/kitty.conf": old });
    run(h, "--yes");
    expect(read(h, "kitty/kitty.conf")).toBe(placeMarked(old, "hash", "include theme-studio.conf", "bottom"));
    expect(read(h, "kitty/kitty.conf").match(/>>> theme-studio/g)).toHaveLength(1);
  });

  it("Alacritty mit eigenem import: Theme-Datei ja, Hauptkonfig bleibt", () => {
    const ala = 'import = ["~/x.toml"]\n';
    const h = home({ "alacritty/alacritty.toml": ala });
    expect(run(h, "--yes")).toMatch(/⚠ Alacritty/);
    expect(read(h, "alacritty/alacritty.toml")).toBe(ala);
    expect(has(h, "alacritty/theme-studio.toml")).toBe(true);
  });

  it("--dry-run und Nachfrage ohne Ja schreiben nichts; XDG_CONFIG_HOME wird beachtet", () => {
    const h = home({ "kitty/kitty.conf": "x\n" });
    expect(run(h, "--dry-run")).toMatch(/Probelauf/);
    expect(run(h)).toMatch(/Abgebrochen/);
    expect(read(h, "kitty/kitty.conf")).toBe("x\n");
    const x = join(h, "xdg");
    mkdirSync(join(x, "kitty"), { recursive: true });
    writeFileSync(join(x, "kitty", "kitty.conf"), "y\n");
    execFileSync("bash", [join(h, "install.sh"), "-y"], { env: { HOME: h, XDG_CONFIG_HOME: x, PATH: process.env.PATH ?? "/usr/bin:/bin" } });
    expect(readFileSync(join(x, "kitty", "kitty.conf"), "utf8")).toContain("include theme-studio.conf");
    expect(read(h, "kitty/kitty.conf")).toBe("x\n");
  });

  it("ohne eingerichtete Programme passiert nichts", () => {
    const h = home({});
    expect(run(h, "--yes")).toMatch(/Keines der Programme/);
    expect(has(h, "theme-studio")).toBe(false);
  });
});

describe("install.sh: hell + dunkel als Paar", () => {
  const pair = { ...t, pair: true };
  const withScript = (h: string, s: string) => { writeFileSync(join(h, "install.sh"), s); return h; };
  it("legt kitty-Autodateien und Ghostty-Themes an, --undo entfernt sie; ohne Paar verschwinden nur eigene", () => {
    const h = withScript(home({ "kitty/kitty.conf": "", "ghostty/config": "" }), installScript("Paar", pair));
    run(h, "--yes");
    expect(read(h, "kitty/dark-theme.auto.conf")).toContain(`background ${c.background}`);
    expect(read(h, "ghostty/theme-studio")).toContain("theme = light:theme-studio-light,dark:theme-studio-dark");
    expect(has(h, "ghostty/themes/theme-studio-light")).toBe(true);
    run(h, "--undo");
    expect(has(h, "kitty/dark-theme.auto.conf")).toBe(false);
    expect(has(h, "ghostty/themes/theme-studio-light")).toBe(false);

    run(h, "--yes");
    writeFileSync(join(h, ".config/kitty/light-theme.auto.conf"), "# mein eigenes\n");
    withScript(h, installScript("Einzeln", t));
    run(h, "--yes");
    expect(has(h, "kitty/dark-theme.auto.conf")).toBe(false);
    expect(read(h, "kitty/light-theme.auto.conf")).toBe("# mein eigenes\n");
    run(h, "--undo");
    expect(read(h, "kitty/dark-theme.auto.conf")).toContain(`background ${c.background}`);
  });
});
