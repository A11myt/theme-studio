// Sammlung sichern & wiederherstellen: ZIP hin und zurück, Prüfung, Zusammenführen ohne Duplikate.
import { describe, expect, it } from "vitest";
import { strToU8, unzipSync, zipSync } from "fflate";
import { backupFilename, buildBackup, planMerge, readBackup, themeKey, type BackupImage } from "../src/lib/backup";
import type { StoredTheme } from "../src/lib/store";

const theme = (id: string, name: string, source = "#6750a4", extra: Partial<StoredTheme> = {}): StoredTheme => ({
  id, name, created: 1700000000000, settings: { source, scheme: "tonal-spot", mode: "dark", contrast: 0 }, ...extra,
});
const png: BackupImage = { type: "image/png", bytes: new Uint8Array([137, 80, 78, 71, 1, 2, 3]), meta: { id: "img1", name: "wall.png", sources: ["#112233"], added: 5 } };

describe("Sicherung der Sammlung", () => {
  it("Dateiname mit Datum", () => {
    expect(backupFilename(new Date(2026, 11, 8))).toBe("theme-studio-sammlung-2026-12-08.zip");
  });

  it("ZIP hin und zurück: Themes, Favorit, Schrift, Überschreibungen und Bilder bleiben erhalten", () => {
    const a = theme("a", "Nacht", "#123456", {
      favorite: true, imageId: "img1",
      settings: { source: "#123456", scheme: "vibrant", mode: "light", contrast: 0.5, tune: { hue: 10, chroma: 1.2 }, overrides: { primary: "#ff0000" } },
      fonts: { ui: "Inter", mono: "Iosevka", accent: "Inter", uiSize: 14, monoSize: 13 },
    });
    const b = buildBackup([a, theme("b", "Tag")], [png], new Date(2026, 0, 2));
    const files = unzipSync(b.bytes);
    expect(Object.keys(files).sort()).toEqual(["LIESMICH.txt", "images/img1.png", "theme-studio-sammlung.json"]);
    const back = readBackup(b.bytes);
    expect(back.invalid).toBe(0);
    expect(back.themes).toEqual([a, theme("b", "Tag")].map((t) => ({ ...t, favorite: t.favorite || undefined })));
    expect(back.images).toHaveLength(1);
    expect(back.images[0].meta).toEqual(png.meta);
    expect([...back.images[0].bytes]).toEqual([...png.bytes]);
    expect(back.images[0].type).toBe("image/png");
  });

  it("liest auch eine ZIP, die in einen Ordner entpackt und neu gepackt wurde", () => {
    const inner = unzipSync(buildBackup([theme("a", "X")], [png]).bytes);
    const nested = zipSync(Object.fromEntries(Object.entries(inner).map(([k, v]) => [`sicherung/${k}`, v])));
    const back = readBackup(nested);
    expect(back.themes.map((t) => t.name)).toEqual(["X"]);
    expect(back.images).toHaveLength(1);
  });

  it("lehnt fremde Dateien klar ab und zählt kaputte Einträge", () => {
    expect(() => readBackup(new Uint8Array([1, 2, 3]))).toThrow(/ZIP/);
    expect(() => readBackup(zipSync({ "x.txt": strToU8("hi") }))).toThrow(/theme-studio-sammlung\.json/);
    expect(() => readBackup(zipSync({ "theme-studio-sammlung.json": strToU8(JSON.stringify({ kind: "theme-studio-collection", version: 99, themes: [] })) }))).toThrow(/neueren Version/);
    const bad = zipSync({ "theme-studio-sammlung.json": strToU8(JSON.stringify({
      kind: "theme-studio-collection", version: 1,
      themes: [theme("ok", "Gut"), { id: "x", name: "Kaputt", settings: { source: "rot" } }],
      images: [{ id: "fehlt", file: "images/fehlt.png" }],
    })) });
    const r = readBackup(bad);
    expect(r.themes.map((t) => t.name)).toEqual(["Gut"]);
    expect(r.invalid).toBe(2);
  });
});

describe("Zusammenführen", () => {
  it("überspringt gleiche Themes, behält abweichende mit gleicher ID als neues Theme", () => {
    const mine = [theme("a", "Nacht"), theme("b", "Tag")];
    const incoming = { themes: [theme("a", "Nacht"), theme("b", "Tag", "#00ff00"), theme("c", "Neu"), theme("d", "Nacht")], images: [png], invalid: 0 };
    let n = 0;
    const plan = planMerge({ themes: mine, imageIds: [] }, incoming, () => `neu${++n}`);
    expect(plan.duplicates).toBe(2);          // a und d (gleicher Inhalt wie a, andere ID)
    expect(plan.themes.map((t) => [t.id, t.name])).toEqual([["neu1", "Tag"], ["c", "Neu"]]);
    expect(plan.images).toHaveLength(1);
    // zweites Mal: nichts Neues
    const again = planMerge({ themes: [...mine, ...plan.themes], imageIds: ["img1"] }, incoming);
    expect(again.themes).toEqual([]);
    expect(again.sameImages).toBe(1);
  });

  it("Favorit, Datum und Reihenfolge der Überschreibungen machen kein neues Theme", () => {
    const x = theme("a", "N", "#ABCDEF", { settings: { source: "#ABCDEF", scheme: "tonal-spot", mode: "dark", contrast: 0, overrides: { primary: "#111111", secondary: "#222222" } } });
    const y = { ...x, id: "z", favorite: true, created: 1, settings: { ...x.settings, source: "#abcdef", overrides: { secondary: "#222222", primary: "#111111" } } };
    expect(themeKey(x)).toBe(themeKey(y));
  });
});
