import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { bundlePaths, themeBundle, type BundleEntry } from "../src/lib/bundle";
import { exportsFor } from "../src/lib/exporters";

const t = { source: "#db79a9", scheme: "tonal-spot", mode: "dark", contrast: 0 } as const;
const entries = (): BundleEntry[] => [
  ...exportsFor("Mein Theme", t).map((f) => ({ group: f.group, label: f.label, hint: f.hint, filename: f.filename, data: f.text })),
  { group: "vscode", label: "Erweiterung (.vsix)", hint: "installieren", filename: "x.vsix", data: new Uint8Array([1, 2, 3]) },
];

describe("Theme-Paket (ZIP)", () => {
  it("sortiert nach System in Ordner und legt eine README dazu", () => {
    const e = entries();
    const b = themeBundle("Mein Theme", "Tonal Spot · dunkel", e);
    expect(b.filename).toBe("mein-theme-theme.zip");
    const zip = unzipSync(b.bytes);
    const names = Object.keys(zip);
    expect(names).toContain("mein-theme-theme/README.md");
    expect(names).toContain("mein-theme-theme/linux/mein-theme.kitty.conf");
    expect(names).toContain("mein-theme-theme/windows/mein-theme.windows-terminal.json");
    expect(names).toContain("mein-theme-theme/general/mein-theme.theme.json");
    expect([...zip["mein-theme-theme/vscode/x.vsix"]]).toEqual([1, 2, 3]);
    expect(names).toHaveLength(e.length + 1);
    const readme = strFromU8(zip["mein-theme-theme/README.md"]);
    expect(readme).toMatch(/^# Mein Theme\n\nTonal Spot · dunkel/);
    for (const p of b.paths) expect(readme).toContain("`" + p.replace("mein-theme-theme/", "") + "`");
    expect(strFromU8(zip["mein-theme-theme/linux/mein-theme.kitty.conf"])).toBe(e.find((x) => x.filename.endsWith(".kitty.conf"))!.data);
  });

  it("gleiche Eingabe → gleiche Bytes (feste Zeitstempel)", () => {
    expect(themeBundle("A", "", entries()).bytes).toEqual(themeBundle("A", "", entries()).bytes);
  });

  it("doppelte Dateinamen und Schrägstriche überschreiben nichts", () => {
    const d = (filename: string): BundleEntry => ({ group: "linux", label: "x", hint: "", filename, data: "" });
    expect(bundlePaths("t", [d("a.conf"), d("a.conf"), d("../b"), d("noext"), d("noext")]))
      .toEqual(["t-theme/linux/a.conf", "t-theme/linux/a-2.conf", "t-theme/linux/.._b", "t-theme/linux/noext", "t-theme/linux/noext-2"]);
  });
});
