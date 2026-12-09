# Roadmap

Ideen und Prioritäten für Theme Studio – Stand 2026-12-07 (Version 0.5.5). Keine Zusagen; Jason entscheidet.
Ausrichtung laut Dashboard: **Design/UX, Doku und Vertrieb** sollen wachsen, Produktumfang, Qualität und Pipeline
eher halten. Punkte mit Entscheidungsbedarf stehen zusätzlich in [`TODO-Jason.md`](../TODO-Jason.md).

## Jetzt (nächste 1–2 Releases)

| # | Punkt | Achse | Warum | Status |
|---|---|---|---|---|
| 1 | **winget einreichen** | Vertrieb | Windows-Nutzer installieren per `winget install`; Updates macht die App selbst | Manifeste fertig (`packaging/winget`), wartet auf Jasons OK + Account |
| 2 | **Release-Notes aus CHANGELOG** in `release.yml` | Pipeline | Doku verspricht es schon | Patch in TODO-Jason Punkt 0 (Token ohne `workflow`-Scope) |
| 3 | **Linux-Anwenden ohne eigene Skripte** – Entscheidung (a/b/c) | Produkt | „Linux“ steht im Pitch, setzte bisher Jasons Dotfiles voraus | umgesetzt als (c) „Eingebaut“ im Urlaubs-PR #7 (9 Ziele, ohne Wallpaper/Neuladen); wartet auf Jasons Bestätigung (TODO-Jason Punkt 4) und einen Test auf echtem Linux |
| 4 | **PNG-Screenshots + GIF der Variantenansicht** | Design/Vertrieb | braucht Flathub, Landingpage und README | erledigt: `pnpm screenshots` (PNG + GIF, de/en), in README und Flathub-Metainfo |
| 5 | **Leere Zustände/Onboarding** feinschleifen (erster Start ohne Bild) | Design/UX | erster Eindruck; Start-Screenshot zeigt viel Fläche ohne Erklärung | erledigt: 3-Schritte-Anleitung + Beispielbild (lokal erzeugt) |
| 6 | **Handbuch auf Deutsch** | Doku | README und Landingpage gibt es zweisprachig, das Handbuch war nur englisch | erledigt (2026-12-06): `docs/USER-GUIDE.de.md`, verlinkt aus README.de und der deutschen Landingpage |
| 7 | **Ausgeblendete Export-Formate auffindbar** | Design/UX | 16 Formate (u. a. rofi, mako, dunst, btop) waren nur über „Ansicht anpassen“ zu finden | erledigt (2026-12-06): Hinweis unter der Dateiliste + „Einblenden“ |
| 8 | **Leere Sammlung mit Aktionen** | Design/UX | Erster Besuch der Sammlung zeigte nur Text | erledigt (2026-12-07): „Neues Theme bauen“, „Theme-Datei importieren …“, Hinweis aufs Einfügen geteilter Links |
| 9 | **Doku-Links geprüft** | Doku | Anker im Handbuch (de/en) gingen nach Übersetzungen leicht kaputt | erledigt (2026-12-07): `test/docs.test.ts` prüft relative Links und #Anker (GitHub-Slugs) in README, CONTRIBUTING, CHANGELOG und `docs/` |
| 11 | **Themes teilen und mitnehmen** | Design/UX, Vertrieb | Teilen war ein unsichtbares „Link kopieren“, die Sammlung lag nur in IndexedDB | erledigt (2026-12-08, PR #21): Teilen-Dialog, Theme-Karte als PNG, Ankunftsleiste, mehrere Themes als ein Link, Sammlung sichern/wiederherstellen |
| 10 | **Echtes Icon im Web** | Design/Vertrieb | Landingpage zeigte das Logo der v0-Vorlage, die Web-App hatte kein Favicon | erledigt (2026-12-07): `public/icon.svg` nach dem App-Icon, Platzhalter entfernt; `test/docs.test.ts` prüft auch alle Links/Bilder der Landingpage |
| 12 | **Hell + dunkel als Paar** | Design/UX | Wer abends auf dunkel umschaltet, hatte ein falsches Terminal/VS Code oder musste zwei Themes pflegen | erledigt (2026-12-08, PR #22): Paar-Modell, Exporte mit Umschaltung (VS Code, Windows Terminal, Ghostty, kitty, WezTerm, CSS), Anwenden Windows/Linux, Sammlung/Teilen; Test auf echten Systemen offen |

## Danach

- **Flathub**: Entwurf in `packaging/flatpak` bauen und testen, Runtime mit webkit2gtk-4.1 klären, dann Antrag
  (der eingebaute Linux-Weg braucht nur `--filesystem=xdg-config/<programm>`-Rechte, keine Fremdskripte). Details: [DISTRIBUTION.md](DISTRIBUTION.md).
- **AUR-Paket** `theme-studio-bin` (aus dem `.deb`) – Entwurf liegt in `packaging/aur/` (Generator + Tests), wartet auf einen `makepkg`-Test auf Arch und Jasons AUR-Account.
- **Landingpage** auf GitHub Pages: erledigt (2026-12-06) – `landing/index.html` → `/theme-studio/about/`, de/en, Varianten-GIF,
  Download-Links, Open-Graph-Bild. Offen: winget-/AUR-Befehl ergänzen, sobald eingereicht; ggf. Startseite `/` auf die
  Landingpage legen und die App nach `/app/` (Produktentscheidung, TODO-Jason).
- **Code-Signing** für Windows (SmartScreen) – TODO-Jason Punkt 2.
- **CI**: `pnpm e2e` auf Pull Requests, Screenshots als Artefakt; `cargo test`/`clippy` für `src-tauri` und
  `color-wasm` (braucht `workflow`-Scope oder Jason).

## Ideen (unpriorisiert)

- Linux eingebaut, nächste Schritte: Wallpaper setzen (swww/hyprpaper/gsettings) und Programme neu laden
  (kitty `SIGUSR1`, `hyprctl reload`, Waybar `SIGUSR2`) – braucht Rust; `XDG_CONFIG_HOME` beachten; weitere Ziele
  für „Eingebaut“: mako, dunst, rofi, btop (als Export seit 2026-12-06 vorhanden), Qt/Kvantum.
- Thema als Link teilen → Vorschaubild (Open Graph) für die Webversion.
- Barrierefreiheit: erledigt – Warnung direkt am Kontrast-Regler. Messung (Test in `test/misc.test.ts`): alle 9 Varianten sind ab Kontrast 0 lesbar (Text ≥ AA), erst unter ca. −0,5 fallen Kommentare/Linien unter 3 : 1 – in allen Varianten gleich, darum keine Warnung an den Varianten-Chips.
- Synergie mit **kalas** (Farbbibliothek): Paletten aus Theme Studio als kalas-Bibliothek exportieren und umgekehrt.

## Bewusst nicht

- Konto, Cloud-Sync, Tracking – widerspricht „alles bleibt auf deinem Gerät“.
- Bezahlschranken vor einer Entscheidung zum Preismodell (TODO-Jason Punkt 1).
