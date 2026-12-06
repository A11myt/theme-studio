// Tastenkürzel an einer Stelle: wie sie heißen (Strg+S bzw. ⌘S auf dem Mac) und wie Tooltips sie anhängen.
// Die Auswertung der Tasten steckt in useStudio.ts, die Übersicht für Nutzer in components/ShortcutsDialog.tsx.
import { t } from "./i18n";

/** macOS/iPadOS im Browser: Cmd statt Strg, Option statt Alt. (Die Desktop-App gibt es nur für Windows/Linux.) */
export const isMac = typeof navigator !== "undefined" &&
  /mac|iphone|ipad|ipod/i.test((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || navigator.userAgent);

export interface Combo { mod?: boolean; alt?: boolean; shift?: boolean; key: string }

/** Die festen Kürzel (gelten immer, auch wenn Einzeltasten aus sind). */
export const shortcuts = (mac = isMac) => ({
  save: { mod: true, key: "S" },
  undo: { mod: true, key: "Z" },
  // Mac-Gewohnheit ist ⇧⌘Z; Strg+Y bzw. ⌘Y gehen trotzdem überall
  redo: mac ? { mod: true, shift: true, key: "Z" } : { mod: true, key: "Y" },
  tab: (n: number | string) => ({ alt: true, key: String(n) }),
}) satisfies Record<string, Combo | ((n: number | string) => Combo)>;

/** Einzelne Tasten für <kbd>: Mac ["⇧", "⌘", "Z"], sonst ["Strg", "Umschalt", "Z"]. */
export function comboKeys(c: Combo, mac = isMac): string[] {
  const k: string[] = [];
  if (mac) {
    // Apple-Reihenfolge: ⌥ ⇧ ⌘
    if (c.alt) k.push("⌥");
    if (c.shift) k.push("⇧");
    if (c.mod) k.push("⌘");
  } else {
    if (c.mod) k.push(t("Strg"));
    if (c.alt) k.push("Alt");
    if (c.shift) k.push(t("Umschalt"));
  }
  k.push(c.key);
  return k;
}

/** Als Text: „⇧⌘Z“ auf dem Mac (ohne Plus, wie in Mac-Menüs), sonst „Strg+Y“. */
export const comboText = (c: Combo, mac = isMac) => comboKeys(c, mac).join(mac ? "" : "+");

/** Tooltip mit Kürzel: hint("Rückgängig", undo) → „Rückgängig (Strg+Z)“; ohne Kürzel nur der Text. */
export function hint(label: string, c?: Combo | string, mac = isMac): string {
  if (!c) return label;
  return `${label} (${typeof c === "string" ? c : comboText(c, mac)})`;
}
