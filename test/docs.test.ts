// Doku-Links: relative Links in README/docs zeigen auf vorhandene Dateien, #Anker auf vorhandene Überschriften
// (Slugs wie auf GitHub: klein, Satzzeichen weg, Leerzeichen → „-“, Umlaute bleiben, doppelte bekommen -1, -2 …).
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { landingAssets } from "../vite.config";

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

// Landingpage (landing/index.html → dist/about/): relative Bilder/Seiten, Open-Graph-Adressen und Handbuch-Links
// (github.com/…/blob/main/…) zeigen auf Dateien, die im Web-Build wirklich landen bzw. im Repo liegen.
const SITE = "https://a11myt.github.io/theme-studio/";
const REPO = "https://github.com/A11myt/theme-studio/blob/main/";

/** Pfad im Web-Build (ohne Base, z. B. „about/en/preview.png“) → Quelldatei im Repo, sonst undefined. */
function siteSource(sitePath: string): string | undefined {
  const assets = landingAssets();
  if (sitePath === "" || sitePath === "index.html") return "index.html";
  if (sitePath.endsWith("/")) sitePath += "index.html";
  if (assets[sitePath]) return assets[sitePath];
  const pub = path.join("public", sitePath);
  return existsSync(path.join(root, pub)) ? pub : undefined;
}

/** Alle Ziele der Landingpage: Attribute plus die Adressen, die das Sprach-Skript zusammensetzt (en und de). */
function landingTargets(html: string): string[] {
  const out = [...html.matchAll(/\s(?:href|src|content)="([^"]*)"/g)].map((m) => m[1])
    .filter((v) => !/^[a-z]+:/i.test(v) || /^https?:\/\//.test(v))
    .filter((v) => /^(https?:\/\/|\.{0,2}\/|[\w-]+\/|[\w-]+\.\w+$)/.test(v));
  const script = html.slice(html.lastIndexOf("<script"));
  const langs = ["en", "de"];
  // [["hero", "variants.gif"], …] → `${lang}/${file}`
  for (const m of script.matchAll(/\[\s*"[\w-]+"\s*,\s*"([^"]+)"\s*\]/g)) for (const l of langs) out.push(`${l}/${m[1]}`);
  // `…${lang === "de" ? ".de" : ""}…` → beide Varianten
  for (const m of script.matchAll(/`([^`]*\$\{lang === "de" \? "[^"]*" : "[^"]*"\}[^`]*)`/g))
    for (const l of langs) out.push(m[1].replace(/\$\{lang === "de" \? "([^"]*)" : "([^"]*)"\}/g, (_, de, en) => (l === "de" ? de : en)));
  return out;
}

describe("Landingpage-Links", () => {
  const html = readFileSync(path.join(root, "landing", "index.html"), "utf8");

  it("findet Bilder, Seiten und Handbuch-Links (auch die deutschen aus dem Skript)", () => {
    const t = landingTargets(html);
    expect(t).toEqual(expect.arrayContaining(["../icon.svg", "../", "de/variants.gif", "de/collection.png",
      `${REPO}docs/USER-GUIDE.md`, `${REPO}docs/USER-GUIDE.de.md`, `${SITE}about/preview.png`]));
  });

  it("alle Ziele existieren im Web-Build bzw. im Repo", () => {
    const broken: string[] = [];
    for (const href of landingTargets(html)) {
      const [target, hash] = href.split("#") as [string, string | undefined];
      if (target.startsWith(REPO)) {
        const file = path.join(root, decodeURI(target.slice(REPO.length)));
        if (!existsSync(file)) broken.push(`${href} (Datei fehlt im Repo)`);
        else if (hash && file.endsWith(".md") && !anchors(readFileSync(file, "utf8")).has(decodeURIComponent(hash).toLowerCase()))
          broken.push(`${href} (Anker fehlt)`);
        continue;
      }
      if (/^https?:/.test(target) && !target.startsWith(SITE)) continue;   // Releases, GitHub-Startseite …
      const sitePath = new URL(target, `${SITE}about/`).pathname.slice(new URL(SITE).pathname.length);
      const src = siteSource(decodeURI(sitePath));
      if (!src || !existsSync(path.join(root, src))) broken.push(`${href} (→ ${sitePath} fehlt im Build)`);
    }
    expect(broken).toEqual([]);
  });

  it("jede Quelldatei der Landingpage liegt im Repo", () => {
    expect(Object.values(landingAssets()).filter((f) => !existsSync(path.join(root, f)))).toEqual([]);
  });
});
