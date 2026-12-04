import { describe, expect, it } from "vitest";
import { samplePixels } from "../src/lib/sample";

describe("Beispiel-Wallpaper", () => {
  it("liefert ein volles, deckendes RGBA-Bild", () => {
    const px = samplePixels(64, 36);
    expect(px.length).toBe(64 * 36 * 4);
    for (let i = 3; i < px.length; i += 4) expect(px[i]).toBe(255);
  });

  it("enthält mehrere klar verschiedene Farben (Himmel, Sonne, Berge)", () => {
    const px = samplePixels(96, 54);
    const buckets = new Set<string>();
    for (let i = 0; i < px.length; i += 4) buckets.add(`${px[i] >> 5}-${px[i + 1] >> 5}-${px[i + 2] >> 5}`);
    expect(buckets.size).toBeGreaterThanOrEqual(8);
  });

  it("ist deterministisch", () => {
    expect(samplePixels(20, 10)).toEqual(samplePixels(20, 10));
  });
});
