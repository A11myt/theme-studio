// „Anwenden“ unter Linux ohne eigene Skripte: Theme-Dateien nach ~/.config/<programm>/theme-studio.* schreiben
// und in der Hauptkonfig eine markierte Einbinde-Zeile setzen (include / import / source / @import).
// Die eigene Konfig bleibt sonst unberührt; jede geänderte Datei landet vorher in einer Sicherung (Rückgängig).
// Nutzt dieselben Bausteine wie Windows (src-tauri/src/winapply.rs: fs_*, backup_*, log_*) – die laufen auch unter Linux.
import { palette, type Palette, type ThemeSettings } from "../color";
import type { Fonts } from "../fonts";
import { fuzzelIni, gtkCss, hyprlandConf, waybarCss } from "../linuxDesktop";
import { alacrittyToml, footIni, ghosttyConf, ghosttyPairConf, kittyConf } from "../linuxTerminals";
import { inMode, MODES, pairName } from "../modes";
import type { Bridge, WinEnv } from "../windows/bridge";

export type LinuxTargetId = "kitty" | "alacritty" | "foot" | "ghostty" | "gtk3" | "gtk4" | "hyprland" | "waybar" | "fuzzel";
export type LinuxStatus = "ok" | "warn" | "skipped" | "error";
export type LinuxBridge = Pick<Bridge, "env" | "exists" | "read" | "backupBegin" | "write" | "remove" | "log">;

type Style = "hash" | "css";
interface Target {
  id: LinuxTargetId;
  label: string;
  dir: string;                 // Ordner unter ~/.config
  main: string[];              // mögliche Hauptkonfig-Dateien (erste vorhandene gewinnt; sonst die erste)
  createMain?: boolean;        // Hauptkonfig anlegen, wenn nur der Ordner da ist (GTK)
  file: string;                // Theme-Datei im Ordner
  style: Style;
  at: "top" | "bottom";        // wohin die Einbinde-Zeile gehört
  include: (themePath: string, file: string) => string;
  text: (name: string, c: Palette, t: ThemeSettings, f?: Fonts) => string;
  reload: string;              // was der Nutzer danach tun muss
  extras?: (name: string, t: ThemeSettings) => Extra[];   // weitere Dateien im Ordner (hell + dunkel als Paar)
}

/** Zusatzdatei relativ zum Programmordner; text = null → eine frühere Fassung von uns entfernen (Theme ohne Paar). */
export interface Extra { file: string; text: string | null }
/** Nur Dateien entfernen, die von Theme Studio stammen (Kopfzeile) – eigene Dateien gleichen Namens bleiben. */
export const OURS = "– Theme Studio (";

/** Je Modus eine Datei (Farben ohne Schrift); ohne Paar: alte Dateien wegräumen, sonst würden sie weiter umschalten. */
const pairFiles = (file: (m: "dark" | "light") => string, text: (n: string, c: Palette, t: ThemeSettings) => string) =>
  (name: string, t: ThemeSettings): Extra[] => MODES.map((m) => ({
    file: file(m), text: t.pair ? text(pairName(name, m), palette(inMode(t, m)), inMode(t, m)) : null,
  }));

export const LINUX_TARGETS: Target[] = [
  { id: "kitty", label: "kitty", dir: "kitty", main: ["kitty.conf"], file: "theme-studio.conf", style: "hash", at: "bottom",
    include: (_p, f) => `include ${f}`, text: kittyConf, reload: "neu laden: Strg+Umschalt+F5",
    extras: pairFiles((m) => `${m}-theme.auto.conf`, (n, c, t) => kittyConf(n, c, t)) },
  { id: "alacritty", label: "Alacritty", dir: "alacritty", main: ["alacritty.toml"], file: "theme-studio.toml", style: "hash", at: "bottom",
    include: (p) => `import = [${JSON.stringify(p)}]`, text: alacrittyToml, reload: "lädt selbst nach" },
  { id: "foot", label: "foot", dir: "foot", main: ["foot.ini"], file: "theme-studio.ini", style: "hash", at: "top",
    include: (p) => `include=${p}`, text: footIni, reload: "wirkt in neuen Fenstern" },
  { id: "ghostty", label: "Ghostty", dir: "ghostty", main: ["config.ghostty", "config"], file: "theme-studio", style: "hash", at: "bottom",
    include: (_p, f) => `config-file = ${f}`, reload: "neu laden: Strg+Umschalt+,",
    text: (n, c, t, f) => (t.pair ? ghosttyPairConf(n, t, f) : ghosttyConf(n, c, t, f)),
    extras: pairFiles((m) => `themes/theme-studio-${m}`, (n, c, t) => ghosttyConf(n, c, t)) },
  { id: "gtk3", label: "GTK 3", dir: "gtk-3.0", main: ["gtk.css"], createMain: true, file: "theme-studio.css", style: "css", at: "top",
    include: (_p, f) => `@import '${f}';`, text: (n, c, t) => gtkCss(n, c, t), reload: "wirkt in neu gestarteten Programmen" },
  { id: "gtk4", label: "GTK 4 / libadwaita", dir: "gtk-4.0", main: ["gtk.css"], createMain: true, file: "theme-studio.css", style: "css", at: "top",
    include: (_p, f) => `@import '${f}';`, text: (n, c, t) => gtkCss(n, c, t), reload: "wirkt in neu gestarteten Programmen" },
  { id: "hyprland", label: "Hyprland", dir: "hypr", main: ["hyprland.conf"], file: "theme-studio.conf", style: "hash", at: "bottom",
    include: (p) => `source = ${p}`, text: (n, c, t) => hyprlandConf(n, c, t), reload: "lädt selbst nach" },
  { id: "waybar", label: "Waybar", dir: "waybar", main: ["style.css"], file: "theme-studio.css", style: "css", at: "top",
    include: (_p, f) => `@import "${f}";`, text: waybarCss, reload: "Farben als @primary, @surface … in deiner style.css nutzen; Waybar neu starten" },
  { id: "fuzzel", label: "fuzzel", dir: "fuzzel", main: ["fuzzel.ini"], file: "theme-studio.ini", style: "hash", at: "top",
    include: (p) => `include=${p}`, text: fuzzelIni, reload: "wirkt beim nächsten Öffnen" },
];

export const MARK: Record<Style, [string, string]> = {
  hash: ["# >>> theme-studio (wird beim Anwenden ersetzt)", "# <<< theme-studio"],
  css: ["/* >>> theme-studio (wird beim Anwenden ersetzt) */", "/* <<< theme-studio */"],
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Markierten Block setzen (oben oder unten), ersetzen oder mit body = null entfernen. Idempotent. */
export function placeMarked(text: string | null, style: Style, body: string | null, at: "top" | "bottom"): string {
  const [begin, end] = MARK[style];
  const re = new RegExp(`(?:^|\\n)${esc(begin)}[\\s\\S]*?${esc(end)}\\n?`);
  let t = (text ?? "").replace(/\r\n/g, "\n").replace(re, (m, at: number) => (m.startsWith("\n") ? "\n" : at === 0 ? "\u0000" : ""))
    .replace(/^\u0000\n?/, "");   // Block stand oben: auch die Leerzeile dahinter gehört zu uns
  t = t.replace(/\n+$/, "");
  if (body !== null) {
    const block = [begin, body, end].join("\n");
    t = at === "top" ? block + (t ? "\n\n" + t.replace(/^\n+/, "") : "") : (t ? t + "\n\n" : "") + block;
  }
  return t ? t + "\n" : "";
}

/** Alacritty: `import` gehört unter [general]. Gibt es [general] schon, kommt die Zeile direkt unter die Überschrift;
 *  hat der Nutzer schon ein eigenes `import`, fassen wir es nicht an (null = von Hand eintragen). */
export function alacrittyInclude(text: string | null, line: string | null): string | null {
  const [begin, end] = MARK.hash;
  const own = (text ?? "").replace(/\r\n/g, "\n").replace(new RegExp(`\\n?${esc(begin)}[\\s\\S]*?${esc(end)}\\n?`, "g"), "\n");
  const clean = own.replace(/\n{3,}/g, "\n\n").replace(/\n+$/, "");
  if (line === null) return clean ? clean + "\n" : "";
  if (/^\s*import\s*=/m.test(clean)) return null;
  const block = [begin, line, end].join("\n");
  const m = clean.match(/^\[general\][ \t]*(#.*)?$/m);
  if (m && m.index !== undefined) {
    const at = m.index + m[0].length;
    return clean.slice(0, at) + "\n" + block + clean.slice(at) + "\n";
  }
  return (clean ? clean + "\n\n" : "") + "[general]\n" + block + "\n";
}

export interface LinuxDetection {
  id: LinuxTargetId;
  label: string;
  found: boolean;
  main: string;        // Hauptkonfig (vorhanden oder wird angelegt)
  themeFile: string;
  dir: string;
  hint?: string;       // wenn nicht gefunden
}

const cfgDir = (e: WinEnv) => `${e.home.replace(/\/+$/, "")}/.config`;

/** Welche Programme sind eingerichtet? Gefunden = Hauptkonfig vorhanden (GTK: Ordner reicht). */
export async function detectLinux(b: LinuxBridge, e?: WinEnv): Promise<LinuxDetection[]> {
  const env = e ?? await b.env();
  const base = cfgDir(env);
  const out: LinuxDetection[] = [];
  for (const t of LINUX_TARGETS) {
    const dir = `${base}/${t.dir}`;
    let main = `${dir}/${t.main[0]}`;
    let found = false;
    for (const m of t.main) if (await b.exists(`${dir}/${m}`)) { main = `${dir}/${m}`; found = true; break; }
    if (!found && t.createMain && await b.exists(dir)) found = true;
    out.push({
      id: t.id, label: t.label, found, main, themeFile: `${dir}/${t.file}`, dir,
      hint: found ? undefined : t.createMain ? `Ordner ~/.config/${t.dir} fehlt` : `keine ~/.config/${t.dir}/${t.main[0]} gefunden`,
    });
  }
  return out;
}

export interface LinuxApplyOptions {
  name: string;
  settings: ThemeSettings;
  fonts?: Fonts;               // nur wenn „Schrift mit anwenden“
  only?: LinuxTargetId[];      // Auswahl im Dialog; ohne = alle gefundenen
}

export interface LinuxResult {
  id: LinuxTargetId;
  label: string;
  status: LinuxStatus;
  message: string;
  files: string[];
}

/** Theme in alle gefundenen (bzw. gewählten) Programme schreiben. Gibt Ergebnis je Ziel und die Sicherung zurück. */
export async function applyLinux(b: LinuxBridge, o: LinuxApplyOptions): Promise<{ session: string; results: LinuxResult[] }> {
  const env = await b.env();
  const found = await detectLinux(b, env);
  const c = palette(o.settings);
  const session = await b.backupBegin(`Linux: ${o.name}`);
  const results: LinuxResult[] = [];
  for (const t of LINUX_TARGETS) {
    const d = found.find((x) => x.id === t.id)!;
    if (o.only ? !o.only.includes(t.id) : !d.found) {
      results.push({ id: t.id, label: t.label, status: "skipped", message: o.only ? "nicht gewählt" : d.hint ?? "", files: [] });
      continue;
    }
    try {
      await b.write(session, d.themeFile, t.text(o.name, c, o.settings, o.fonts));
      const extra = await writeExtras(b, session, d.dir, t.extras?.(o.name, o.settings) ?? []);
      const line = t.include(d.themeFile.replace(env.home.replace(/\/+$/, ""), "~"), t.file);
      const old = await b.read(d.main);
      const next = t.id === "alacritty" ? alacrittyInclude(old, line) : placeMarked(old, t.style, line, t.at);
      if (next === null) {
        results.push({ id: t.id, label: t.label, status: "warn", files: [d.themeFile],
          message: `${d.themeFile} geschrieben – du hast schon ein eigenes „import“: dort "${d.themeFile}" ergänzen` });
        continue;
      }
      if (next !== old) await b.write(session, d.main, next);
      results.push({ id: t.id, label: t.label, status: "ok", message: t.reload, files: [d.themeFile, ...extra, d.main] });
    } catch (e) {
      results.push({ id: t.id, label: t.label, status: "error", message: String((e as Error)?.message ?? e), files: [] });
    }
  }
  const sym = { ok: "✓", warn: "⚠", skipped: "–", error: "✗" };
  await b.log([`=== Linux eingebaut: ${o.name} (Sicherung ${session})`,
    ...results.map((r) => `  ${sym[r.status]} ${r.label}: ${r.message}`)]).catch(() => undefined);
  return { session, results };
}

async function removeOurs(b: LinuxBridge, session: string, path: string): Promise<boolean> {
  const old = await b.read(path);
  return old !== null && old.includes(OURS) && await b.remove(session, path);
}

/** Zusatzdateien schreiben bzw. eigene alte entfernen → geschriebene Pfade. */
async function writeExtras(b: LinuxBridge, session: string, dir: string, extras: Extra[]): Promise<string[]> {
  const out: string[] = [];
  for (const x of extras) {
    const path = `${dir}/${x.file}`;
    if (x.text === null) await removeOurs(b, session, path);
    else { await b.write(session, path, x.text); out.push(path); }
  }
  return out;
}

/** Alles entfernen, was der eingebaute Weg je geschrieben hat: Einbinde-Blöcke raus, Theme-Dateien weg (mit Sicherung). */
export async function resetLinux(b: LinuxBridge): Promise<string[]> {
  const env = await b.env();
  const found = await detectLinux(b, env);
  const session = await b.backupBegin("Linux: zurücksetzen");
  const done: string[] = [];
  for (const t of LINUX_TARGETS) {
    const d = found.find((x) => x.id === t.id)!;
    const old = await b.read(d.main);
    if (old !== null && old.includes(MARK[t.style][0])) {
      const next = t.id === "alacritty" ? alacrittyInclude(old, null)! : placeMarked(old, t.style, null, t.at);
      await b.write(session, d.main, next);
      done.push(`${t.label}: Einbindung entfernt`);
    }
    if (await b.remove(session, d.themeFile)) done.push(`${t.label}: ${t.file} entfernt`);
    // Paar-Dateien: immer wegräumen (auch wenn das aktuelle Theme kein Paar ist)
    for (const x of t.extras?.("", { source: "#000000", scheme: "tonal-spot", mode: "dark", contrast: 0 }) ?? [])
      if (await removeOurs(b, session, `${d.dir}/${x.file}`)) done.push(`${t.label}: ${x.file} entfernt`);
  }
  await b.log([`=== Linux zurückgesetzt (Sicherung ${session})`, ...done.map((l) => `  ${l}`)]).catch(() => undefined);
  return done;
}
