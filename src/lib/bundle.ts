// Theme-Paket: alle Export-Dateien eines Themes in einer ZIP – nach System in Ordnern sortiert, dazu eine
// README.md mit „wohin gehört welche Datei“. Gedacht vor allem für die Webversion (kein „Anwenden“) und zum Weitergeben.
import { strToU8, zipSync, type Zippable } from "fflate";
import { slug, type ExportGroup } from "./exporters";
import { t as tr } from "./i18n";
import { WEB_URL } from "./share";

export type BundleGroup = ExportGroup | "vscode";

export interface BundleEntry {
  group: BundleGroup;
  label: string;      // schon übersetzt
  hint: string;       // schon übersetzt
  filename: string;
  data: string | Uint8Array;
  exec?: boolean;     // ausführbar (install.sh)
}

const FOLDER: Record<BundleGroup, string> = { windows: "windows", linux: "linux", vscode: "vscode", allgemein: "general" };
const ORDER: BundleGroup[] = ["windows", "linux", "vscode", "allgemein"];
const TITLE: Record<BundleGroup, string> = { windows: "Windows", linux: "Linux", vscode: "VS Code", allgemein: "Allgemein" };

/** Pfade im Paket: <slug>-theme/<ordner>/<datei>; doppelte Dateinamen bekommen -2, -3 … */
export function bundlePaths(name: string, entries: BundleEntry[]): string[] {
  const root = `${slug(name)}-theme`;
  const seen = new Set<string>();
  return entries.map((e) => {
    let p = `${root}/${FOLDER[e.group]}/${e.filename.replace(/[\\/]/g, "_")}`;
    for (let i = 2; seen.has(p); i++) p = `${root}/${FOLDER[e.group]}/${e.filename.replace(/(\.[^.]*)?$/, `-${i}$1`)}`;
    seen.add(p);
    return p;
  });
}

/** README.md des Pakets in der aktuellen Sprache. */
export function bundleReadme(name: string, summary: string, entries: BundleEntry[], paths: string[]): string {
  const root = `${slug(name)}-theme/`;
  const out = [`# ${name}`, "", summary, "", tr("Erstellt mit Theme Studio – {url}", { url: WEB_URL }), "",
    tr("Jede Datei steht unten mit dem Ort, an den sie gehört. Die Theme-Datei (*.theme.json) lässt sich in Theme Studio wieder öffnen."), ""];
  for (const g of ORDER) {
    const idx = entries.map((e, i) => (e.group === g ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) continue;
    out.push(`## ${tr(TITLE[g])}`, "");
    for (const i of idx) out.push(`- **${entries[i].label}** – \`${paths[i].slice(root.length)}\`  `, `  ${entries[i].hint}`);
    out.push("");
  }
  return out.join("\n");
}

/** ZIP bauen → Dateiname + Bytes (+ Pfade, für Tests und die Anzeige). */
export function themeBundle(name: string, summary: string, entries: BundleEntry[]): { filename: string; bytes: Uint8Array; paths: string[] } {
  const paths = bundlePaths(name, entries);
  const root = `${slug(name)}-theme`;
  const files: Zippable = { [`${root}/README.md`]: strToU8(bundleReadme(name, summary, entries, paths)) };
  entries.forEach((e, i) => {
    const data = typeof e.data === "string" ? strToU8(e.data) : e.data;
    files[paths[i]] = e.exec ? [data, { os: 3, attrs: 0o100755 * 65536 }] : data;   // Unix-Rechte rwxr-xr-x
  });
  // feste Zeit, damit gleiche Themes gleiche ZIPs ergeben
  return { filename: `${root}.zip`, bytes: zipSync(files, { mtime: new Date(2020, 0, 1) }), paths };
}
