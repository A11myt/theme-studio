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
- [ ] **2. Desktop-Exporte**: GTK 3/4 (`@define-color`, libadwaita-Namen), Hyprland (Rahmenfarben als Variablen),
      Waybar (CSS `@define-color`), fuzzel (`[colors]`). Tests.
- [ ] **3. Linux-Anwenden-Kern** (`src/lib/linux/apply.ts`, ohne UI): Ziele erkennen (Konfig vorhanden?),
      Theme-Datei nach `~/.config/<app>/theme-studio.*` schreiben, Einbinde-Zeile markiert in die Hauptkonfig
      setzen (idempotent), Sicherung/Rückgängig über die vorhandene Bridge, Protokoll. Vitest mit Attrappen-FS.
- [ ] **4. Anwenden-Dialog unter Linux**: Weg wählen (eigene Skripte / eingebaut), Erkennung je Ziel
      (gefunden / fehlt + Hinweis), Ziele abwählbar, Ergebnis + Rückgängig. Web bleibt ohne Anwenden.
- [ ] **5. Doku, Screenshots, E2E**: Handbuch (Linux-Abschnitt), README de/en, CHANGELOG, ROADMAP,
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

- **Lauf 1 (2026-12-04)**: Plan geschrieben. Meilenstein 1 erledigt: Exporte für kitty, Alacritty, foot, Ghostty,
  WezTerm (gemeinsamer Baustein `src/lib/linuxTerminals.ts`, nutzt dieselben 16 ANSI-Farben wie Windows Terminal).
  Nächster Schritt: Meilenstein 2 (Desktop-Exporte).
