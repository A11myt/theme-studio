// Hell + Dunkel als Paar: ein Theme, das beide Modi trägt. `mode` bleibt der Standard (Vorschau, Programme ohne
// Umschaltung); Exporte, die es können (VS Code, Windows Terminal, Ghostty, kitty, CSS …), folgen dem System.
import { palette, type Mode, type Palette, type ThemeSettings } from "./color";
import { t as tr } from "./i18n";

export const MODES: Mode[] = ["dark", "light"];

export const otherMode = (m: Mode): Mode => (m === "dark" ? "light" : "dark");

/** „dunkel“, „hell“ oder „hell + dunkel“ (übersetzt) – für Zusammenfassungen, Karten und Dialoge. */
export function modeLabel(s: Pick<ThemeSettings, "mode" | "pair">): string {
  if (s.pair) return tr("hell + dunkel");
  return s.mode === "dark" ? tr("dunkel") : tr("hell");
}

/** Dasselbe Theme in einem bestimmten Modus (für Paare: beide Hälften einzeln berechnen).
 *  Einzeln überschriebene Farben gehören zum Standard-Modus – eine dunkle Fläche passt nicht ins helle Theme. */
export const inMode = (s: ThemeSettings, mode: Mode): ThemeSettings =>
  mode === s.mode ? s : { ...s, mode, overrides: undefined };

/** Beide Paletten eines Themes – unabhängig davon, ob es als Paar markiert ist. */
export function pairPalettes(s: ThemeSettings): Record<Mode, Palette> {
  return { dark: palette(inMode(s, "dark")), light: palette(inMode(s, "light")) };
}

/** Modi, für die ein Export Dateien braucht: nur der gewählte – oder beide, Standard zuerst. */
export const modesOf = (s: Pick<ThemeSettings, "mode" | "pair">): Mode[] => (s.pair ? [s.mode, otherMode(s.mode)] : [s.mode]);

/** Name einer Hälfte in Programmen (VS Code, Windows Terminal, WezTerm …) – bewusst nicht übersetzt,
 *  damit Einstellungen auf jedem Rechner gleich heißen. */
export const pairName = (name: string, m: Mode): string => `${name} ${m === "dark" ? "Dark" : "Light"}`;
