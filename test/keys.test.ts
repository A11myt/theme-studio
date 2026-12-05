// Tastenkürzel-Anzeige: Mac zeigt ⌘/⌥/⇧ ohne Plus, sonst Strg/Alt mit Plus.
import { describe, expect, it } from "vitest";
import { comboKeys, comboText, hint, shortcuts } from "../src/lib/keys";

describe("Tastenkürzel", () => {
  it("Windows/Linux: Strg+…", () => {
    const k = shortcuts(false);
    expect(comboText(k.save, false)).toBe("Strg+S");
    expect(comboText(k.redo, false)).toBe("Strg+Y");
    expect(comboText(k.tab(3), false)).toBe("Alt+3");
    expect(comboKeys({ mod: true, shift: true, key: "Z" }, false)).toEqual(["Strg", "Umschalt", "Z"]);
  });
  it("Mac: ⌘, ⇧⌘Z für Wiederholen, ⌥ statt Alt", () => {
    const k = shortcuts(true);
    expect(comboText(k.save, true)).toBe("⌘S");
    expect(comboText(k.redo, true)).toBe("⇧⌘Z");
    expect(comboKeys(k.tab("1–6"), true)).toEqual(["⌥", "1–6"]);
  });
  it("Tooltip hängt das Kürzel in Klammern an – oder nichts", () => {
    expect(hint("Rückgängig", shortcuts(false).undo, false)).toBe("Rückgängig (Strg+Z)");
    expect(hint("Rückgängig", shortcuts(true).undo, true)).toBe("Rückgängig (⌘Z)");
    expect(hint("Bildbibliothek", "B")).toBe("Bildbibliothek (B)");
    expect(hint("Bildbibliothek", undefined)).toBe("Bildbibliothek");
  });
});
