// Theme-Karte als Bild (PNG) zum Posten: Wallpaper mit Mini-Terminal in den Theme-Farben, daneben Name, Variante,
// Hauptfarben und die 16 Terminalfarben. Wird lokal per Canvas gezeichnet – kein Server, kein Upload.
// Zwei Formate: „wide“ 1200×630 (Link-Vorschau, X, Mastodon) und „square“ 1080×1080 (Instagram, Reddit-Galerie).
import { ansi } from "./ansi";
import { palette, SCHEMES, type Palette, type ThemeSettings } from "./color";
import type { Fonts } from "./fonts";
import { postColors } from "./sharePost";
import { inMode, modeLabel, otherMode } from "./modes";

export type CardFormat = "wide" | "square";
export const CARD_SIZE: Record<CardFormat, { w: number; h: number }> = { wide: { w: 1200, h: 630 }, square: { w: 1080, h: 1080 } };

export interface Rect { x: number; y: number; w: number; h: number }

/** Aufteilung der Karte: Bildfläche (Wallpaper + Terminal) und Textspalte. Rein rechnerisch, damit testbar. */
export function cardLayout(format: CardFormat): { size: { w: number; h: number }; pad: number; shot: Rect; info: Rect; term: Rect } {
  const size = CARD_SIZE[format];
  const pad = format === "wide" ? 40 : 48;
  const shot: Rect = format === "wide"
    ? { x: pad, y: pad, w: 660, h: size.h - 2 * pad }
    : { x: pad, y: pad, w: size.w - 2 * pad, h: 560 };
  const info: Rect = format === "wide"
    ? { x: shot.x + shot.w + pad, y: pad, w: size.w - shot.w - 3 * pad, h: size.h - 2 * pad }
    : { x: pad, y: shot.y + shot.h + pad, w: size.w - 2 * pad, h: size.h - shot.h - 3 * pad };
  const tw = Math.round(shot.w * 0.62), th = Math.round(shot.h * 0.5);
  const term: Rect = { x: shot.x + Math.round((shot.w - tw) / 2), y: shot.y + Math.round((shot.h - th) / 2), w: tw, h: th };
  return { size, pad, shot, info, term };
}

/** Paar: zwei versetzte Terminals – hinten der andere Modus (oben links), vorne der Standard (unten rechts). */
export function pairTerms(shot: Rect): { back: Rect; front: Rect } {
  const w = Math.round(shot.w * 0.56), h = Math.round(shot.h * 0.44);
  return {
    back: { x: shot.x + Math.round(shot.w * 0.08), y: shot.y + Math.round(shot.h * 0.12), w, h },
    front: { x: shot.x + Math.round(shot.w * 0.36), y: shot.y + Math.round(shot.h * 0.44), w, h },
  };
}

/** Name gekürzt mit „…“, bis er in die Breite passt. */
export function fitText(ctx: Pick<CanvasRenderingContext2D, "measureText">, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s.trimEnd() + "…";
}

function rounded(ctx: CanvasRenderingContext2D, r: Rect, radius: number) {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
}

/** Bild wie CSS „object-fit: cover“ in das Rechteck zeichnen. */
function cover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, r: Rect) {
  const scale = Math.max(r.w / img.width, r.h / img.height);
  const sw = r.w / scale, sh = r.h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
}

function drawTerm(ctx: CanvasRenderingContext2D, term: Rect, c: Palette, a: ReturnType<typeof ansi>, mono: string) {
  ctx.save();
  ctx.shadowColor = "#0008";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  rounded(ctx, term, 14);
  ctx.fillStyle = c.surface_container;
  ctx.fill();
  ctx.restore();
  rounded(ctx, term, 14);
  ctx.lineWidth = 3;
  ctx.strokeStyle = c.primary;
  ctx.stroke();
  const fs = Math.round(term.h / 11);
  ctx.font = `${fs}px ${mono}`;
  ctx.textBaseline = "alphabetic";
  const lx = term.x + fs * 1.1;
  let ly = term.y + fs * 2;
  const seg = (parts: [string, string][]) => {
    let x = lx;
    for (const [text, color] of parts) { ctx.fillStyle = color; ctx.fillText(text, x, ly); x += ctx.measureText(text).width; }
    ly += fs * 1.55;
  };
  seg([["~/dotfiles ", c.on_surface_variant], ["main", c.primary]]);
  seg([["$ ", c.tertiary], ["ls", c.on_surface]]);
  seg([["themes/ ", a.normal[4]], ["wall.png ", a.normal[5]], ["run.sh", a.normal[2]]]);
  seg([["$ ", c.tertiary], ["git status", c.on_surface]]);
  seg([["+ ", a.normal[2]], ["2 ", c.on_surface], ["~ ", a.normal[3]], ["1 ", c.on_surface], ["- ", a.normal[1]], ["0", c.on_surface]]);
  // Farbpunkte (ANSI 1–6) am unteren Rand des Terminals
  const dot = Math.max(8, Math.round(fs * 0.45));
  a.normal.slice(1, 7).forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(lx + dot + i * dot * 2.6, term.y + term.h - fs * 1.2, dot, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
}

export interface CardInput { name: string; settings: ThemeSettings; fonts: Fonts; image?: HTMLImageElement | null }

export function drawCard(canvas: HTMLCanvasElement, format: CardFormat, { name, settings, fonts, image }: CardInput) {
  const { size, shot, info, term } = cardLayout(format);
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const c = palette(settings);
  const a = ansi(c, settings);
  const sans = `"IBM Plex Sans", system-ui, sans-serif`;
  const mono = fonts.mono ? `"${fonts.mono}", "IBM Plex Mono", monospace` : `"IBM Plex Mono", monospace`;

  // Hintergrund
  ctx.fillStyle = c.surface;
  ctx.fillRect(0, 0, size.w, size.h);

  // Bildfläche: Wallpaper oder Verlauf aus den Container-Farben
  ctx.save();
  rounded(ctx, shot, 22);
  ctx.clip();
  if (image && image.width) cover(ctx, image, shot);
  else {
    const g = ctx.createLinearGradient(shot.x, shot.y, shot.x + shot.w, shot.y + shot.h);
    g.addColorStop(0, c.primary_container);
    g.addColorStop(0.55, c.secondary_container);
    g.addColorStop(1, c.tertiary_container);
    ctx.fillStyle = g;
    ctx.fillRect(shot.x, shot.y, shot.w, shot.h);
  }
  ctx.restore();

  // Mini-Terminal – bei einem Paar zwei: der andere Modus hinten, der Standard vorne
  if (settings.pair) {
    const { back, front } = pairTerms(shot);
    const os = inMode(settings, otherMode(settings.mode)), o = palette(os);
    drawTerm(ctx, back, o, ansi(o, os), mono);
    drawTerm(ctx, front, c, a, mono);
  } else drawTerm(ctx, term, c, a, mono);

  // Textspalte
  const wide = format === "wide";
  let y = info.y;
  ctx.fillStyle = c.on_surface;
  const titleSize = wide ? 44 : 52;
  ctx.font = `600 ${titleSize}px ${sans}`;
  y += titleSize;
  ctx.fillText(fitText(ctx, name, info.w), info.x, y);
  ctx.font = `400 ${wide ? 22 : 26}px ${sans}`;
  ctx.fillStyle = c.on_surface_variant;
  y += wide ? 38 : 44;
  ctx.fillText(fitText(ctx, `${SCHEMES[settings.scheme].label} · ${modeLabel(settings)}`, info.w), info.x, y);

  // Hauptfarben: 2 Spalten (breit) bzw. 3 Spalten (quadratisch)
  const colors = postColors(settings);
  const cols = wide ? 2 : 3;
  const gap = 14;
  const cw = (info.w - gap * (cols - 1)) / cols;
  const ch = wide ? 64 : 70;
  y += wide ? 30 : 34;
  colors.forEach(([label, hex], i) => {
    const x = info.x + (i % cols) * (cw + gap);
    const top = y + Math.floor(i / cols) * (ch + gap);
    rounded(ctx, { x, y: top, w: cw, h: ch }, 12);
    ctx.fillStyle = c.surface_container_high;
    ctx.fill();
    rounded(ctx, { x: x + 10, y: top + 10, w: ch - 20, h: ch - 20 }, 8);
    ctx.fillStyle = hex;
    ctx.fill();
    ctx.strokeStyle = c.outline_variant;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const tx = x + ch;
    ctx.fillStyle = c.on_surface_variant;
    ctx.font = `400 ${wide ? 16 : 18}px ${sans}`;
    ctx.fillText(fitText(ctx, label, cw - ch - 8), tx, top + ch * 0.42);
    ctx.fillStyle = c.on_surface;
    ctx.font = `500 ${wide ? 18 : 20}px "IBM Plex Mono", monospace`;
    ctx.fillText(hex, tx, top + ch * 0.78);
  });
  y += Math.ceil(colors.length / cols) * (ch + gap) + (wide ? 8 : 10);

  // 16 Terminalfarben als Streifen – bei einem Paar zwei schmalere (Standard oben, anderer Modus darunter)
  const otherSettings = inMode(settings, otherMode(settings.mode));
  const stripes = settings.pair ? [a, ansi(palette(otherSettings), otherSettings)] : [a];
  const sh = settings.pair ? (wide ? 16 : 18) : (wide ? 26 : 30);
  for (const set of stripes) {
    const all = [...set.normal, ...set.bright];
    const sw = info.w / all.length;
    ctx.save();
    rounded(ctx, { x: info.x, y, w: info.w, h: sh }, settings.pair ? 6 : 8);
    ctx.clip();
    all.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(info.x + i * sw, y, sw + 1, sh); });
    ctx.restore();
    y += sh + 4;
  }

  // Fußzeile: Schrift links, Marke rechts
  const foot = info.y + info.h - 4;
  ctx.font = `400 ${wide ? 17 : 20}px ${sans}`;
  ctx.fillStyle = c.on_surface_variant;
  const brand = "Theme Studio";
  const bw = ctx.measureText(brand).width;
  const font = fonts.mono || fonts.ui;
  if (font) ctx.fillText(fitText(ctx, font, info.w - bw - 60), info.x, foot);
  ctx.fillStyle = c.primary;
  ctx.fillRect(info.x + info.w - bw - 26, foot - 15, 16, 16);
  ctx.fillStyle = c.on_surface;
  ctx.fillText(brand, info.x + info.w - bw, foot);
}

/** Bild-URL laden (für das Wallpaper); null, wenn es nicht geht. */
export function loadImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export const cardFilename = (slugName: string, format: CardFormat) => `${slugName}.${format === "wide" ? "card" : "card-square"}.png`;
