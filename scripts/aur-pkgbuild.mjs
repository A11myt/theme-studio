// AUR-Paket „theme-studio-bin“ (PKGBUILD + .SRCINFO) für eine Version erzeugen – packt das Release-.deb um.
//   node scripts/aur-pkgbuild.mjs 0.5.5 --sha256 <HEX>                         → packaging/aur/
//   node scripts/aur-pkgbuild.mjs 0.5.5 --file Theme.Studio_0.5.5_amd64.deb    (SHA256 wird berechnet)
//   Option --out <ordner> statt packaging/aur
// Reicht nichts ein und lädt nichts herunter. Anleitung: docs/DISTRIBUTION.md. Geprüft in test/packaging.test.ts.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeVersion, REPO } from "./winget-manifest.mjs";

export const PKGNAME = "theme-studio-bin";
// SHA256 von LICENSE (unverändert seit 0.1) – bei einer Lizenzänderung hier anpassen, der Test vergleicht mit der Datei.
export const LICENSE_SHA256 = "7ada0e2afd0205e918fa7de0dd871876f71c921488d2464c06f1c69c968a0ac7";
const DESC = "Build Material You color themes from your own wallpapers and apply them to Windows and Linux";
// Arch-Namen der Abhängigkeiten aus dem .deb (libwebkit2gtk-4.1-0, libgtk-3-0). libappindicator3-1 fehlt bewusst:
// das Infobereich-Symbol gibt es nur unter Windows (src-tauri/src/background.rs), und Arch hat das Paket nur im AUR.
export const DEPENDS = ["webkit2gtk-4.1", "gtk3"];

/** Download-Adresse des .deb im Release (GitHub ersetzt das Leerzeichen in „Theme Studio“ durch einen Punkt). */
export function debUrl(version) {
  const v = normalizeVersion(version);
  return `https://github.com/${REPO}/releases/download/v${v}/Theme.Studio_${v}_amd64.deb`;
}

const checkSha = (sha) => {
  if (!/^[0-9a-fA-F]{64}$/.test(sha ?? "")) throw new Error("SHA256 fehlt oder hat nicht 64 Hex-Zeichen");
  return sha.toLowerCase();
};

/** PKGBUILD und .SRCINFO als { Dateiname: Inhalt }. */
export function aurFiles(version, debSha256, pkgrel = 1) {
  const v = normalizeVersion(version);
  const sha = checkSha(debSha256);
  const deb = `${PKGNAME}-${v}.deb`;
  const license = `LICENSE-${v}`;
  const licenseUrl = `https://raw.githubusercontent.com/${REPO}/v${v}/LICENSE`;
  const q = (s) => `'${s}'`;

  const pkgbuild = `# Erzeugt mit scripts/aur-pkgbuild.mjs – nicht von Hand ändern, sondern neu erzeugen.
# Maintainer: A11myt <https://github.com/A11myt>
pkgname=${PKGNAME}
_pkgname=theme-studio
pkgver=${v}
pkgrel=${pkgrel}
pkgdesc=${q(DESC)}
arch=('x86_64')
url=${q(`https://github.com/${REPO}`)}
license=('MIT')
depends=(${DEPENDS.map(q).join(" ")})
provides=("$_pkgname")
conflicts=("$_pkgname")
options=('!strip' '!debug')
source=("$pkgname-$pkgver.deb::https://github.com/${REPO}/releases/download/v$pkgver/Theme.Studio_\${pkgver}_amd64.deb"
        "LICENSE-$pkgver::https://raw.githubusercontent.com/${REPO}/v$pkgver/LICENSE")
sha256sums=(${q(sha)}
            ${q(LICENSE_SHA256)})

package() {
  bsdtar -xf data.tar.gz -C "$pkgdir"
  # In-App-Updates gibt es nur unter Windows – neue Versionen kommen hier über das AUR.
  install -Dm644 "LICENSE-$pkgver" "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
}
`;

  const srcinfo = `pkgbase = ${PKGNAME}
\tpkgdesc = ${DESC}
\tpkgver = ${v}
\tpkgrel = ${pkgrel}
\turl = https://github.com/${REPO}
\tarch = x86_64
\tlicense = MIT
${DEPENDS.map((d) => `\tdepends = ${d}\n`).join("")}\tprovides = theme-studio
\tconflicts = theme-studio
\toptions = !strip
\toptions = !debug
\tsource = ${deb}::${debUrl(v)}
\tsource = ${license}::${licenseUrl}
\tsha256sums = ${sha}
\tsha256sums = ${LICENSE_SHA256}

pkgname = ${PKGNAME}
`;
  return { PKGBUILD: pkgbuild, ".SRCINFO": srcinfo };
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
    console.error("Aufruf: node scripts/aur-pkgbuild.mjs <version> (--sha256 <HEX> | --file <.deb>) [--out <ordner>]");
    process.exit(2);
  }
  try {
    if (file) sha = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    const out = arg(args, "--out") ?? fileURLToPath(new URL("../packaging/aur", import.meta.url));
    fs.mkdirSync(out, { recursive: true });
    for (const [name, content] of Object.entries(aurFiles(version, sha))) fs.writeFileSync(path.join(out, name), content);
    console.log(out);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
