// Doku-Links: relative Links in README/docs zeigen auf vorhandene Dateien, #Anker auf vorhandene Überschriften
// (Slugs wie auf GitHub: klein, Satzzeichen weg, Leerzeichen → „-“, Umlaute bleiben, doppelte bekommen -1, -2 …).
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const FILES = [
  "README.md", "README.de.md", "CONTRIBUTING.md", "CHANGELOG.md", "TODO-Jason.md",
  ...readdirSync(path.join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`),
  ...readdirSync(path.join(root, "docs", "marketing")).filter((f) => f.endsWith(".md")).map((f) => `docs/marketing/${f}`),
].filter((f) => existsSync(path.join(root, f)));

/** GitHub-Slug einer Überschrift (vereinfachte github-slugger-Regel). */
export function slug(heading: string): string {
  return heading
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")      // Links/Bilder → Text
    .replace(/<[^>]+>/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** Alle Anker einer Markdown-Datei (Überschriften außerhalb von Codeblöcken, plus <a id/name>). */
function anchors(md: string): Set<string> {
  const out = new Set<string>();
  const seen = new Map<string, number>();
  let fence = false;
  for (const line of md.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const h = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) {
      const base = slug(h[1]);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      out.add(n ? `${base}-${n}` : base);
    }
    for (const m of line.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) out.add(m[1]);
  }
  return out;
}

/** Markdown-Links [text](ziel) außerhalb von Codeblöcken und Inline-Code. */
function links(md: string): string[] {
  const out: string[] = [];
  let fence = false;
  for (const line of md.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    for (const m of line.replace(/`[^`]*`/g, "").matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) out.push(m[1]);
  }
  return out;
}

describe("Doku-Links", () => {
  it("Slugs wie auf GitHub", () => {
    expect(slug("Probleme lösen")).toBe("probleme-lösen");
    expect(slug("Eigene Skripte (wallthemes / fontgen)")).toBe("eigene-skripte-wallthemes--fontgen");
    expect(slug("Datenschutz & offline")).toBe("datenschutz--offline");
    expect(slug("`pnpm verify` – alles prüfen")).toBe("pnpm-verify--alles-prüfen");
  });

  it.each(FILES)("%s: relative Links und Anker zeigen auf etwas Vorhandenes", (file) => {
    const md = readFileSync(path.join(root, file), "utf8");
    const broken: string[] = [];
    for (const href of links(md)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(href)) continue;          // http:, mailto: …
      const [target, hash] = href.split("#") as [string, string | undefined];
      const abs = target ? path.resolve(path.dirname(path.join(root, file)), decodeURI(target)) : path.join(root, file);
      if (!existsSync(abs)) { broken.push(`${href} (Datei fehlt)`); continue; }
      if (hash && abs.endsWith(".md") && !anchors(readFileSync(abs, "utf8")).has(decodeURIComponent(hash).toLowerCase()))
        broken.push(`${href} (Anker fehlt)`);
    }
    expect(broken).toEqual([]);
  });
});
