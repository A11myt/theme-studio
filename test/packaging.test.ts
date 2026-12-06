// Distribution (winget, Flatpak/Flathub): Generator und eingecheckte Dateien müssen zueinander und zum Release passen.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error – Hilfsskript ohne Typen
import { changelogVersions } from "../scripts/changelog.mjs";
// @ts-expect-error – Hilfsskript ohne Typen
import { aurFiles, debUrl, LICENSE_SHA256, PKGNAME } from "../scripts/aur-pkgbuild.mjs";
// @ts-expect-error – Hilfsskript ohne Typen
import { installerUrl, manifestDir, normalizeVersion, PACKAGE_ID, wingetManifests } from "../scripts/winget-manifest.mjs";

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const SHA = "a".repeat(64);
const APP_ID = "io.github.a11myt.ThemeStudio";

describe("winget-Manifeste", () => {
  it("prüft Version und SHA256", () => {
    expect(normalizeVersion("v1.2.3")).toBe("1.2.3");
    expect(() => normalizeVersion("1.2")).toThrow();
    expect(() => wingetManifests("1.2.3", "abc")).toThrow();
    expect(() => wingetManifests("1.2.3", undefined)).toThrow();
  });

  it("zeigt auf den NSIS-Installer des Releases (Leerzeichen → Punkt wie bei GitHub)", () => {
    expect(installerUrl("v1.2.3")).toBe(
      "https://github.com/A11myt/theme-studio/releases/download/v1.2.3/Theme.Studio_1.2.3_x64-setup.exe",
    );
    expect(manifestDir("1.2.3")).toBe("manifests/a/A11myt/ThemeStudio/1.2.3");
  });

  it("erzeugt version-, installer- und locale-Manifest mit gleicher ID und Version", () => {
    const files = wingetManifests("1.2.3", SHA) as Record<string, string>;
    expect(Object.keys(files).sort()).toEqual(
      [`${PACKAGE_ID}.installer.yaml`, `${PACKAGE_ID}.locale.en-US.yaml`, `${PACKAGE_ID}.yaml`].sort(),
    );
    for (const content of Object.values(files)) {
      expect(content).toContain(`PackageIdentifier: ${PACKAGE_ID}\n`);
      expect(content).toContain("PackageVersion: 1.2.3\n");
      expect(content).toContain("ManifestVersion: 1.9.0\n");
    }
    expect(files[`${PACKAGE_ID}.yaml`]).toContain("DefaultLocale: en-US");
    expect(files[`${PACKAGE_ID}.installer.yaml`]).toContain(`InstallerSha256: ${SHA.toUpperCase()}`);
  });

  it("eingecheckte Manifeste entsprechen dem Generator", () => {
    const base = path.join(root, "packaging/winget");
    const dir = path.join(base, path.dirname(manifestDir("0.0.0")));
    const versions = fs.readdirSync(dir);
    expect(versions.length).toBeGreaterThan(0);
    for (const v of versions) {
      const installer = fs.readFileSync(path.join(dir, v, `${PACKAGE_ID}.installer.yaml`), "utf8");
      const sha = installer.match(/InstallerSha256: (\w+)/)![1];
      for (const [name, content] of Object.entries(wingetManifests(v, sha) as Record<string, string>)) {
        expect(fs.readFileSync(path.join(dir, v, name), "utf8"), `${v}/${name}`).toBe(content);
      }
    }
  });
});

describe("Flatpak / AppStream", () => {
  const metainfo = read(`packaging/flatpak/${APP_ID}.metainfo.xml`);
  const desktop = read(`packaging/flatpak/${APP_ID}.desktop`);
  const manifest = read(`packaging/flatpak/${APP_ID}.yml`);
  const newestRelease = metainfo.match(/<release version="([^"]+)" date="(\d{4}-\d{2}-\d{2})"/)!;

  it("App-ID ist überall gleich", () => {
    expect(metainfo).toContain(`<id>${APP_ID}</id>`);
    expect(metainfo).toContain(`<launchable type="desktop-id">${APP_ID}.desktop</launchable>`);
    expect(desktop).toContain(`Icon=${APP_ID}\n`);
    expect(manifest).toContain(`id: ${APP_ID}\n`);
    expect(manifest).toContain(`/app/share/metainfo/${APP_ID}.metainfo.xml`);
  });

  it("neuester <release> entspricht der neuesten Version in CHANGELOG.md", () => {
    const newest = changelogVersions(read("CHANGELOG.md"))[0];
    expect(newestRelease[1], "Neuen <release> oben in der metainfo.xml ergänzen").toBe(newest);
  });

  it("Flatpak-Manifest lädt das .deb genau dieser Version", () => {
    const v = newestRelease[1];
    expect(manifest).toContain(`/releases/download/v${v}/Theme.Studio_${v}_amd64.deb`);
    expect(manifest).toMatch(/sha256: [0-9a-f]{64}\n/);
  });

  it("Desktop-Datei hat die Pflichtfelder", () => {
    for (const key of ["[Desktop Entry]", "Type=Application", "Name=Theme Studio", "Exec=theme-studio", "Categories="]) {
      expect(desktop).toContain(key);
    }
  });
});

describe("AUR (theme-studio-bin)", () => {
  const pkgbuild = read("packaging/aur/PKGBUILD");
  const srcinfo = read("packaging/aur/.SRCINFO");
  const pkgver = pkgbuild.match(/^pkgver=(.+)$/m)![1];
  const debSha = pkgbuild.match(/^sha256sums=\('([0-9a-f]{64})'/m)![1];

  it("prüft Version und SHA256", () => {
    expect(() => aurFiles("1.2", SHA)).toThrow();
    expect(() => aurFiles("1.2.3", "abc")).toThrow();
    expect(debUrl("v1.2.3")).toBe("https://github.com/A11myt/theme-studio/releases/download/v1.2.3/Theme.Studio_1.2.3_amd64.deb");
  });

  it("eingechecktes PKGBUILD und .SRCINFO entsprechen dem Generator", () => {
    const files = aurFiles(pkgver, debSha) as Record<string, string>;
    expect(pkgbuild).toBe(files.PKGBUILD);
    expect(srcinfo, "Nach Änderungen am PKGBUILD: node scripts/aur-pkgbuild.mjs <v> --sha256 <HEX>").toBe(files[".SRCINFO"]);
    expect(srcinfo).toContain(`pkgname = ${PKGNAME}\n`);
    expect(srcinfo).toContain(`source = ${PKGNAME}-${pkgver}.deb::${debUrl(pkgver)}`);
  });

  it("packt dasselbe .deb wie Flatpak und die neueste CHANGELOG-Version", () => {
    expect(pkgver).toBe(changelogVersions(read("CHANGELOG.md"))[0]);
    const flatpak = read(`packaging/flatpak/${APP_ID}.yml`);
    expect(flatpak).toContain(`sha256: ${debSha}\n`);
  });

  it("Lizenz-Prüfsumme passt zu LICENSE", () => {
    const sha = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "LICENSE"))).digest("hex");
    expect(LICENSE_SHA256, "LICENSE geändert → LICENSE_SHA256 in scripts/aur-pkgbuild.mjs anpassen").toBe(sha);
  });
});
