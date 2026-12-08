// Themes per Link teilen: das ganze Theme (Farbe, Variante, Feinjustierung, Überschreibungen, Schrift – ohne Bild)
// steckt kodiert hinter #t= in der Adresse. Die Webseite öffnet es direkt; in der App einfach einfügen (Strg+V).
import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import type { ThemeSettings } from "./color";
import { parseThemeFile } from "./exporters";
import type { Fonts } from "./fonts";
import { isTauri } from "./platform";
import { t as tr } from "./i18n";

export const WEB_URL = "https://a11myt.github.io/theme-studio/";

const toB64Url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64Url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

const linkBase = () => isTauri || typeof location === "undefined" || !location.protocol.startsWith("http")
  ? WEB_URL : location.origin + location.pathname;

export function shareLink(name: string, settings: ThemeSettings, fonts: Fonts): string {
  return `${linkBase()}#t=${toB64Url(JSON.stringify({ v: 1, name, ...settings, fonts }))}`;
}

/** Theme aus einem Link (oder nur dem #t=…-Teil) – geprüft wie eine Theme-Datei. */
export function readShareLink(text: string): ReturnType<typeof parseThemeFile> | null {
  const m = text.match(/#t=([A-Za-z0-9_-]{10,4000})/);
  if (!m) return null;
  return parseThemeFile(fromB64Url(m[1]));
}

// ── Mehrere Themes auf einmal (z. B. hell + dunkel als Paar): komprimiert hinter #ts= bzw. als eine Datei ──

export interface SharedTheme { name: string; settings: ThemeSettings; fonts?: Fonts }

const bytesToB64Url = (b: Uint8Array) => {
  let bin = "";
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const b64UrlToBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** So viele Themes passen in einen Link/eine Datei (Links bleiben so unter ~6000 Zeichen). */
export const MAX_SET = 24;
export const SET_KIND = "theme-studio-themes";

const setJson = (themes: SharedTheme[]) =>
  JSON.stringify({ kind: SET_KIND, v: 1, themes: themes.slice(0, MAX_SET).map((x) => ({ name: x.name, ...x.settings, fonts: x.fonts })) });

export function shareSetLink(themes: SharedTheme[]): string {
  return `${linkBase()}#ts=${bytesToB64Url(deflateSync(strToU8(setJson(themes)), { level: 9 }))}`;
}

function parseSet(text: string): SharedTheme[] {
  const d = JSON.parse(text);
  if (d?.kind !== SET_KIND || !Array.isArray(d.themes) || !d.themes.length) throw new Error(tr("keine Theme-Sammlung"));
  return d.themes.slice(0, MAX_SET).map((x: unknown) => parseThemeFile(JSON.stringify(x)));
}

/** Themes aus einem Sammel-Link (#ts=…) – null, wenn keiner im Text steckt; Fehler, wenn er kaputt ist. */
export function readShareSetLink(text: string): SharedTheme[] | null {
  const m = text.match(/#ts=([A-Za-z0-9_-]{10,40000})/);
  if (!m) return null;
  return parseSet(strFromU8(inflateSync(b64UrlToBytes(m[1]))));
}

/** Eine Datei mit mehreren Themes (endet auf .theme.json, damit Ziehen/Importieren sie erkennt). */
export function themeSetFile(themes: SharedTheme[]): { filename: string; text: string } {
  const n = Math.min(themes.length, MAX_SET);
  return { filename: `theme-studio-${n}-themes.theme.json`, text: JSON.stringify(JSON.parse(setJson(themes)), null, 2) + "\n" };
}

/** Datei mit mehreren Themes? → Liste, sonst null (dann ist es eine einzelne Theme-Datei). */
export function readThemeSetFile(text: string): SharedTheme[] | null {
  try { if (JSON.parse(text)?.kind !== SET_KIND) return null; } catch { return null; }
  return parseSet(text);
}

/** Zum Paar ergänzen: dasselbe Theme im anderen Modus (hell ↔ dunkel). */
export function withOtherMode(x: SharedTheme, label: (mode: "dark" | "light") => string): SharedTheme[] {
  const other = x.settings.mode === "dark" ? "light" : "dark";
  return [x, { ...x, name: `${x.name} (${label(other)})`, settings: { ...x.settings, mode: other } }];
}
