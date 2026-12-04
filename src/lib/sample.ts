// Beispiel-Wallpaper für den ersten Start: wird lokal berechnet (kein Download, keine Lizenzfrage)
// – Abendhimmel mit Sonne und zwei Bergketten, damit die Farberkennung mehrere Ausgangsfarben findet.

type RGB = [number, number, number];

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

const SKY: [number, RGB][] = [[0, [24, 32, 84]], [0.45, [118, 72, 150]], [0.75, [236, 120, 96]], [1, [252, 196, 120]]];
const SUN: RGB = [255, 228, 160];
const FAR: RGB = [70, 60, 120];
const NEAR: RGB = [22, 48, 64];

function sky(y: number): RGB {
  for (let i = 1; i < SKY.length; i++) {
    const [p1, c1] = SKY[i];
    const [p0, c0] = SKY[i - 1];
    if (y <= p1) return mix(c0, c1, smooth((y - p0) / (p1 - p0)));
  }
  return SKY[SKY.length - 1][1];
}

/** Horizontlinie der Bergkette (0 = oben, 1 = unten) an Stelle x ∈ [0, 1]. */
const ridge = (x: number, base: number, amp: number, f: number, phase: number) =>
  base - amp * (0.6 * Math.sin(x * f + phase) + 0.3 * Math.sin(x * f * 2.3 + phase * 1.7) + 0.1 * Math.sin(x * f * 5.1));

/** RGBA-Pixel des Beispiel-Wallpapers (für ImageData). */
export function samplePixels(w: number, h: number): Uint8ClampedArray {
  const px = new Uint8ClampedArray(w * h * 4);
  const sunX = 0.68, sunY = 0.6, sunR = 0.09;
  for (let j = 0; j < h; j++) {
    const y = j / (h - 1 || 1);
    const base = sky(y);
    for (let i = 0; i < w; i++) {
      const x = i / (w - 1 || 1);
      let c = base;
      const d = Math.hypot((x - sunX) * (w / h), y - sunY);
      if (d < sunR) c = SUN;
      else c = mix(c, SUN, 0.35 * Math.max(0, 1 - (d - sunR) / 0.25));
      if (y > ridge(x, 0.72, 0.08, 7, 0.4)) c = mix(FAR, base, 0.25);
      if (y > ridge(x, 0.86, 0.07, 4, 2.1)) c = mix(NEAR, [0, 0, 0], smooth((y - 0.86) / 0.14) * 0.5);
      const o = (j * w + i) * 4;
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
    }
  }
  return px;
}

/** Beispiel-Wallpaper als PNG-Datei (nur im Browser – braucht Canvas). */
export async function sampleWallpaper(name: string, w = 960, h = 540): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas nicht verfügbar");
  ctx.putImageData(new ImageData(samplePixels(w, h), w, h), 0, 0);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
  if (!blob) throw new Error("PNG konnte nicht erzeugt werden");
  return new File([blob], name, { type: "image/png" });
}
