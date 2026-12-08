import { describe, expect, it } from "vitest";
import { cardFilename, cardLayout, fitText, type Rect } from "../src/lib/shareCard";

const inside = (r: Rect, w: number, h: number) => r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h;
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("Theme-Karte", () => {
  it.each(["wide", "square"] as const)("%s: Bild und Text liegen in der Karte und überlappen nicht", (f) => {
    const { size, shot, info, term } = cardLayout(f);
    expect(inside(shot, size.w, size.h)).toBe(true);
    expect(inside(info, size.w, size.h)).toBe(true);
    expect(overlap(shot, info)).toBe(false);
    // Terminal sitzt im Bild
    expect(term.x >= shot.x && term.y >= shot.y && term.x + term.w <= shot.x + shot.w && term.y + term.h <= shot.y + shot.h).toBe(true);
    expect(info.h).toBeGreaterThanOrEqual(f === "wide" ? 500 : 340);   // Platz für Name, Farben, Streifen, Fußzeile
  });
  it("Formate und Dateinamen", () => {
    expect(cardLayout("wide").size).toEqual({ w: 1200, h: 630 });
    expect(cardLayout("square").size).toEqual({ w: 1080, h: 1080 });
    expect(cardFilename("abend", "wide")).toBe("abend.card.png");
    expect(cardFilename("abend", "square")).toBe("abend.card-square.png");
  });
  it("langer Name wird mit … gekürzt", () => {
    const ctx = { measureText: (s: string) => ({ width: s.length * 10 }) as TextMetrics };
    expect(fitText(ctx, "kurz", 100)).toBe("kurz");
    const long = fitText(ctx, "ein sehr langer Theme-Name", 100);
    expect(long.endsWith("…")).toBe(true);
    expect(long.length * 10).toBeLessThanOrEqual(100);
  });
});
