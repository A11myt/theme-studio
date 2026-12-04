// Release-Notes aus CHANGELOG.md: gibt den Abschnitt „## [x.y.z] …“ einer Version aus.
//   node scripts/changelog.mjs 0.5.5   (auch „v0.5.5“)  → Text des Abschnitts auf stdout
// Genutzt von .github/workflows/release.yml; geprüft in test/changelog.test.ts.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

/** Abschnitt einer Version (ohne Überschrift), oder null, wenn es ihn nicht gibt. */
export function changelogSection(text, version) {
  const v = version.replace(/^v/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^## \\[${v}\\]`).test(l));
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^## /.test(l));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}

/** Alle Versionen mit eigenem Abschnitt, neueste zuerst (ohne „Unreleased“). */
export function changelogVersions(text) {
  return [...text.matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)].map((m) => m[1]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const version = process.argv[2];
  if (!version) { console.error("Aufruf: node scripts/changelog.mjs <version>"); process.exit(2); }
  const file = new URL("../CHANGELOG.md", import.meta.url);
  const section = changelogSection(fs.readFileSync(file, "utf8"), version);
  if (!section) { console.error(`CHANGELOG.md hat keinen Abschnitt „## [${version.replace(/^v/, "")}]“`); process.exit(1); }
  console.log(section);
}
