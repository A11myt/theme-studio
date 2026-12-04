// CHANGELOG.md liefert die Release-Notes – Abschnitte müssen auffindbar sein und zur Version passen.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error – Hilfsskript ohne Typen
import { changelogSection, changelogVersions } from "../scripts/changelog.mjs";
import pkg from "../package.json";
import tauri from "../src-tauri/tauri.conf.json";

const text = fs.readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");

describe("CHANGELOG.md", () => {
  it("schneidet genau einen Abschnitt heraus", () => {
    const s = changelogSection("# C\n\n## [Unreleased]\n- neu\n\n## [1.2.0] – 2026-01-01\n\n- a\n- b\n\n## [1.1.0] – x\n- alt\n", "v1.2.0");
    expect(s).toBe("- a\n- b");
    expect(changelogSection("## [1.1.0]\n- alt", "1.1.0")).toBe("- alt");
    expect(changelogSection("## [1.1.0]\n- alt", "1.1")).toBeNull();
    expect(changelogSection("## [1.10.0]\n- x", "1.1.0")).toBeNull();
  });

  it("hat einen Abschnitt für die aktuelle Version (sonst ist das Release ohne Notizen)", () => {
    expect(pkg.version).toBe(tauri.version);
    expect(changelogVersions(text)[0]).toBe(pkg.version);
    expect(changelogSection(text, pkg.version)).toBeTruthy();
  });

  it("Versionen stehen absteigend und ohne Doppelte", () => {
    const vs: string[] = changelogVersions(text);
    const key = (v: string) => v.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0);
    expect(vs.map(key)).toEqual([...vs.map(key)].sort((a, b) => b - a));
    expect(new Set(vs).size).toBe(vs.length);
  });
});
