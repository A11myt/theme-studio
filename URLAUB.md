# Urlaub 2026-12-04 … 2026-12-07: Linux ohne eigene Skripte

Branch `claude/urlaub-20261204`, ein Draft-PR für alles. Spätere Läufe machen hier weiter.

## Ziel

Theme Studio färbt unter Linux die verbreiteten Programme **direkt** ein – Terminals (kitty, Alacritty, foot,
Ghostty, WezTerm), GTK 3/4, Hyprland, Waybar, fuzzel – ohne dass der Nutzer eigene Skripte (`wallthemes`,
`fontgen`) braucht. Wer diese Skripte hat, behält seinen Weg.

## Warum

- „Linux“ steht im Pitch, setzt heute aber Jasons Dotfiles voraus (TODO-Jason Punkt 4, Dashboard-Todos 0394c3/0b944c).
- Die Exporte allein helfen schon jedem, auch in der Webversion (Roadmap-Idee „direkte Export-Ziele für Linux-Terminals“).
- Flathub (Vertrieb 2→4) hängt daran: Dateien in `~/.config` schreiben geht in der Sandbox mit
  `--filesystem=xdg-config/…`; fremde Skripte per `flatpak-spawn --host` starten sehen Reviewer kritisch.
- Die Windows-Seite hat schon alles Nötige: Schreiben mit Sicherung, Rückgängig, Protokoll – die Bausteine in
  `src-tauri/src/winapply.rs` (`fs_write`, `backup_*`, `log_*`) laufen auch unter Linux. Das neue Anwenden kann
  daher komplett in TypeScript entstehen und mit einem nachgebauten Dateisystem getestet werden.

## Annahme (leicht änderbar)

TODO-Jason Punkt 4 ist offen. Umgesetzt wird **(c) eingebautes Anwenden** als *zusätzlicher* Weg: Sind
`wallthemes`/`fontgen` da, bleibt alles wie bisher (Standard); sonst nimmt die App den eingebauten Weg.
Umschaltbar im Anwenden-Dialog. Nichts Bestehendes fällt weg.

## Meilensteine

- [x] **1. Terminal-Exporte**: kitty, Alacritty, foot, Ghostty, WezTerm (Farben + Schrift), Gruppe Linux,
      in „Ansicht anpassen“, Tests, englische Texte.
- [x] **2. Desktop-Exporte**: GTK 3/4 (`@define-color`, libadwaita-Namen), Hyprland (Rahmenfarben als Variablen),
      Waybar (CSS `@define-color`), fuzzel (`[colors]`). Tests.
- [x] **3. Linux-Anwenden-Kern** (`src/lib/linux/apply.ts`, ohne UI): Ziele erkennen (Konfig vorhanden?),
      Theme-Datei nach `~/.config/<app>/theme-studio.*` schreiben, Einbinde-Zeile markiert in die Hauptkonfig
      setzen (idempotent), Sicherung/Rückgängig über die vorhandene Bridge, Protokoll. Vitest mit Attrappen-FS.
- [x] **4. Anwenden-Dialog unter Linux**: Weg wählen (eigene Skripte / eingebaut), Erkennung je Ziel
      (gefunden / fehlt + Hinweis), Ziele abwählbar, Ergebnis + Rückgängig. Web bleibt ohne Anwenden.
- [x] **5. Doku, Screenshots, E2E**: Handbuch (Linux-Abschnitt), README de/en, CHANGELOG, ROADMAP,
      DISTRIBUTION (Flatpak-Rechte), E2E prüft die neuen Exporte, Screenshots durchsehen.

## Risiken

- **Kein Rust auf der Box** (kein `cargo`, kein webkit2gtk): Rust-Änderungen wären ungetestet → bewusst keine.
  Folge: Wallpaper setzen und Programme neu laden (kitty `SIGUSR1`, `hyprctl reload`, `gsettings`) gehen im
  eingebauten Weg vorerst **nicht**. Viele Ziele laden selbst nach (Alacritty, Hyprland, Ghostty teils);
  der Dialog sagt ehrlich, was einen Neustart braucht.
- Desktop-App unter Linux wird nicht E2E-getestet (nur Logik per Vitest, UI in der Webversion).
- Einbinde-Zeilen in fremde Konfig-Dateien: nur markierte Blöcke, vorher Sicherung, Rückgängig stellt her.

## Fragen an Jason

1. **TODO-Jason Punkt 4**: passt (c) als Zusatzweg mit Vorrang für deine Skripte? Oder soll der eingebaute Weg Standard sein?
2. Wallpaper unter Linux: soll die App es selbst setzen (swww / hyprpaper / gsettings – braucht Rust-Code, den die
   Box nicht bauen kann) oder bleibt das beim Nutzer?
3. Welche Ziele fehlen dir? (Kandidaten: mako, dunst, rofi, Qt/Kvantum, Neovim, btop.)

## Stand

- **Lauf 1 (2026-12-04)**: Plan geschrieben, Meilensteine 1–4 erledigt.
  - M1 Terminal-Exporte (`src/lib/linuxTerminals.ts`, gleiche 16 ANSI-Farben wie Windows Terminal; kitty +
    Alacritty in der kompakten Auswahl, der Rest unter „Ansicht anpassen“).
  - M2 Desktop-Exporte (`src/lib/linuxDesktop.ts`: GTK 3/4, Hyprland, Waybar, fuzzel).
  - M3 Kern `src/lib/linux/apply.ts` (+ `test/linux.test.ts`, Attrappen-`~/.config`): Einbinde-Zeile je nach
    Format oben (foot/fuzzel `include=` gehört in [main], CSS-`@import` vor alle Regeln) oder unten (kitty,
    Ghostty, Hyprland → Theme gewinnt); Alacritty unter `[general]`, eigenes `import` wird nicht angefasst (Hinweis).
  - M4 `src/components/LinuxApply.tsx`: Weg „Eingebaut / Eigene Skripte“ (Standard: Skripte, wenn
    `wallthemes` in ~/.local/bin, /usr/local/bin oder /usr/bin liegt; Wahl gemerkt), Erkennung, Auswahl
    (abgewählte bleiben abgewählt), Ergebnis je Ziel, Rückgängig, Zurücksetzen. Prompt (p10k + Shells) wie beim
    Skript-Weg. Neuer E2E-Test `e2e/linux-apply.spec.ts` stellt `__TAURI_INTERNALS__` mit Attrappen-FS nach und
    klickt den Dialog durch (alle drei Breiten).
  - Nebenbei: „Abbrechen/Schließen“ im Anwenden-Dialog war abgeschnitten (Klasse `icon`), Fußleiste bricht schmal
    jetzt um – betrifft auch den Windows-Dialog.
- **Lauf 2 (2026-12-05)**: Meilenstein 5 erledigt – Vorhaben damit komplett.
  - Verify für den frisch gemergten `origin/main` grün (vor allen Änderungen).
  - Handbuch: „Apply on Linux“ neu gegliedert (Built-in mit Tabelle Datei/Einbindung/Wirkung, Markierung,
    Reihenfolge, Alacritty-Sonderfall, Waybar/Hyprland-Variablen, Schriften, Sicherung, Grenzen; „Own scripts“
    unverändert darunter), zwei neue Problemlösungen. README de/en (Funktionen + Exportliste), CHANGELOG,
    ROADMAP (Punkt 3 + Ideen), DISTRIBUTION Punkt 3, TODO-Jason Punkt 3.
  - Flatpak-Manifest: `--filesystem=xdg-config/<programm>` für die 9 Ziele (kein `home`, kein `flatpak-spawn`;
    Prompt-Einbindung in ~/.zshrc bleibt im Flatpak bewusst aus).
  - E2E: GTK/Hyprland/Waybar/fuzzel über „Ansicht anpassen“ einschalten, GTK-Download auf `@define-color` prüfen
    (Screenshot `08c-export-linux-desktop`). Dabei echten Layout-Fehler gefunden und behoben: „Ansicht anpassen“
    wurde breit (> 1100 px) auf eine Zeile Höhe gequetscht und von den Export-Karten überdeckt.
- **Danach (optional, außerhalb dieses Vorhabens)**: Wallpaper + Neuladen in Rust (Frage 2), Test auf echtem
  Linux (kitty/foot/Hyprland …), `XDG_CONFIG_HOME`.
- **Alt – Nächster Lauf nach Lauf 1**: Meilenstein 5 (Handbuch-Abschnitt „Apply on Linux“ neu schreiben, README de/en,
  ROADMAP Punkt 3, DISTRIBUTION/Flatpak: `--filesystem=xdg-config/kitty` usw. statt `flatpak-spawn`,
  Screenshots für Doku). Danach optional: Wallpaper unter Linux (braucht Rust → Frage 2).
- **Stolpersteine**: kein `cargo` auf der Box → Rust unverändert gelassen. `XDG_CONFIG_HOME` wird nicht
  beachtet (immer `~/.config`), weil `win_env` es nicht liefert – bräuchte eine Rust-Änderung. Die Prompt-Shells
  (`applyLinuxShells`) legen eine eigene Sicherung an; „Rückgängig“ im Dialog nimmt nur die Programm-Dateien
  und p10k zurück.
