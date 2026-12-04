// winget-Manifeste (Schema 1.9.0) für eine Version erzeugen – zum Einreichen bei microsoft/winget-pkgs.
//   node scripts/winget-manifest.mjs 0.5.5 --sha256 <HEX>            → packaging/winget/manifests/…/0.5.5/
//   node scripts/winget-manifest.mjs 0.5.5 --file "Theme.Studio_0.5.5_x64-setup.exe"   (SHA256 wird berechnet)
//   Option --out <ordner> statt packaging/winget/manifests
// Reicht nichts ein und lädt nichts herunter. Anleitung: docs/DISTRIBUTION.md. Geprüft in test/packaging.test.ts.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_ID = "A11myt.ThemeStudio"; // Vorschlag – Jason entscheidet (TODO-Jason.md, Punkt 3)
export const REPO = "A11myt/theme-studio";
const SCHEMA = "1.9.0";

/** Download-Adresse des NSIS-Installers (GitHub ersetzt das Leerzeichen in „Theme Studio“ durch einen Punkt). */
export function installerUrl(version) {
  const v = normalizeVersion(version);
  return `https://github.com/${REPO}/releases/download/v${v}/Theme.Studio_${v}_x64-setup.exe`;
}

export function normalizeVersion(version) {
  const v = String(version).replace(/^v/, "");
  if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error(`Ungültige Version „${version}“ (erwartet x.y.z)`);
  return v;
}

/** Ordner im winget-pkgs-Repository: manifests/a/A11myt/ThemeStudio/<version> */
export function manifestDir(version) {
  const [publisher, name] = PACKAGE_ID.split(".");
  return path.posix.join("manifests", publisher[0].toLowerCase(), publisher, name, normalizeVersion(version));
}

/** Die drei Manifest-Dateien als { Dateiname: Inhalt }. */
export function wingetManifests(version, sha256) {
  const v = normalizeVersion(version);
  if (!/^[0-9a-fA-F]{64}$/.test(sha256 ?? "")) throw new Error("SHA256 fehlt oder hat nicht 64 Hex-Zeichen");
  const head = (type) =>
    `# yaml-language-server: $schema=https://aka.ms/winget-manifest.${type}.${SCHEMA}.schema.json\n` +
    `# Erzeugt mit scripts/winget-manifest.mjs\n\n` +
    `PackageIdentifier: ${PACKAGE_ID}\nPackageVersion: ${v}\n`;
  const tail = (type) => `ManifestType: ${type}\nManifestVersion: ${SCHEMA}\n`;

  return {
    [`${PACKAGE_ID}.yaml`]: head("version") + "DefaultLocale: en-US\n" + tail("version"),
    [`${PACKAGE_ID}.installer.yaml`]:
      head("installer") +
      "InstallerType: nullsoft\n" +
      "Scope: user\n" + // Tauri-NSIS installiert standardmäßig pro Benutzer (ohne Admin)
      "UpgradeBehavior: install\n" +
      "Dependencies:\n  PackageDependencies:\n    - PackageIdentifier: Microsoft.EdgeWebView2Runtime\n" +
      "Installers:\n" +
      "  - Architecture: x64\n" +
      `    InstallerUrl: ${installerUrl(v)}\n` +
      `    InstallerSha256: ${sha256.toUpperCase()}\n` +
      tail("installer"),
    [`${PACKAGE_ID}.locale.en-US.yaml`]:
      head("defaultLocale") +
      "PackageLocale: en-US\n" +
      "Publisher: A11myt\n" +
      `PublisherUrl: https://github.com/A11myt\n` +
      `PublisherSupportUrl: https://github.com/${REPO}/issues\n` +
      "PackageName: Theme Studio\n" +
      `PackageUrl: https://github.com/${REPO}\n` +
      "License: MIT\n" +
      `LicenseUrl: https://github.com/${REPO}/blob/main/LICENSE\n` +
      "ShortDescription: Build color themes from your own wallpapers and apply them to Windows and Linux.\n" +
      "Description: |-\n" +
      "  Theme Studio builds desktop themes from your own wallpapers. Compare all nine Material You variants\n" +
      "  side by side, tweak them, and apply the result with one click: accent color, wallpaper, Windows Terminal,\n" +
      "  VS Code, PowerShell prompt and komorebi. Everything stays on your machine - no account needed.\n" +
      "Moniker: theme-studio\n" +
      "Tags:\n" +
      ["theme", "wallpaper", "material-you", "color-scheme", "windows-terminal", "customization"]
        .map((t) => `  - ${t}\n`).join("") +
      `ReleaseNotesUrl: https://github.com/${REPO}/releases/tag/v${v}\n` +
      tail("defaultLocale"),
  };
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const version = args[0];
  const file = arg(args, "--file");
  let sha = arg(args, "--sha256");
  if (!version || (!file && !sha)) {
    console.error("Aufruf: node scripts/winget-manifest.mjs <version> (--sha256 <HEX> | --file <setup.exe>) [--out <ordner>]");
    process.exit(2);
  }
  try {
    if (file) sha = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    const out = path.join(arg(args, "--out") ?? fileURLToPath(new URL("../packaging/winget", import.meta.url)), manifestDir(version));
    fs.mkdirSync(out, { recursive: true });
    for (const [name, content] of Object.entries(wingetManifests(version, sha))) fs.writeFileSync(path.join(out, name), content);
    console.log(out);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
