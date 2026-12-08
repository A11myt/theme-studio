# Theme Studio

[English](README.md) · **Deutsch**

![Theme Studio – alle neun Varianten eines Wallpapers](docs/screenshots/de/variants.gif)

Desktop-Themes aus eigenen Wallpapern bauen. Alle neun Material-You-Varianten nebeneinander auf Mini-Desktops
vergleichen, feinjustieren und per Klick übernehmen – unter **Windows** (Akzentfarbe, Wallpaper, Windows
Terminal, VS Code, PowerShell-Prompt, komorebi) und unter **Linux**. Alles bleibt auf dem Rechner.

| Vorschau mit Apps | Prompt-Assistent | Sammlung |
|---|---|---|
| ![Vorschau](docs/screenshots/de/preview.png) | ![Prompt-Assistent](docs/screenshots/prompt.webp) | ![Sammlung](docs/screenshots/de/collection.png) |

## Holen

- **Windows**: Setup (aktualisiert sich selbst) oder `…-portable.exe` (einfach starten) unter
  [Releases](https://github.com/A11myt/theme-studio/releases)
- **Linux**: AppImage oder `.deb` unter Releases, oder selbst bauen (siehe unten)
- **Übersichtsseite**: https://a11myt.github.io/theme-studio/about/ (Quelle: `landing/index.html`)
- **Im Browser** (ohne Installation): https://a11myt.github.io/theme-studio/ – Gestalten und Exportieren gehen
  dort; Anwenden, Nerd Fonts und wallhaven-Suche brauchen die Desktop-App

Die Oberfläche gibt es auf **Deutsch und Englisch** (folgt der Systemsprache, umschaltbar unter ⚙ Einstellungen).
Beim ersten Start fragt die App, für welches System sie Themes anwenden soll (automatisch erkannt, später änderbar).
Schritt für Schritt: **[Handbuch](docs/USER-GUIDE.de.md)** (Schnellstart, Windows, Linux-Setup, Probleme) ·
[Changelog](CHANGELOG.md)

## Funktionen

- **Bilder**: Wallpaper reinziehen oder auf **wallhaven** suchen (nur jugendfrei, ≥ 1920×1080) – auch nach Farbe,
  passend zum Theme
- **Farben**: Ausgangsfarben des Bildes oder eigene; **9 Varianten** (tonal-spot, vibrant, expressive …) als
  Live-Mini-Desktops; Farbton und Buntheit verschieben oder einzelne Rollen überschreiben; Lesbarkeits-Ampel (WCAG)
- **Hell + dunkel als Paar**: ein Theme für beide Modi – VS Code, Windows Terminal, kitty, Ghostty, WezTerm und
  CSS bekommen beide Fassungen und wechseln mit dem System, alles andere nutzt den Standard
  ([Handbuch](docs/USER-GUIDE.de.md#hell--dunkel-als-paar))
- **Schriften**: Oberfläche, Mono und Akzent mit Größen; **Nerd Fonts** direkt von GitHub (nur 8 Dateien je Schrift)
- **Prompt-Assistent** (wie `p10k configure`): lean / classic / rainbow / pure, Zeilen, Rahmen, Trenner, Symbole,
  Prompt-Zeichen, rechte Seite, zusammenfalten. Erkennt deine Shells – PowerShell 5.1/7, Git Bash, bash, zsh,
  fish – und Frameworks (oh-my-zsh, powerlevel10k, oh-my-bash, oh-my-fish, starship) und bindet den Prompt über
  oh-my-posh ein (zsh: powerlevel10k oder oh-my-posh)
- **Anwenden unter Windows** – ohne Skripte, ohne Python: Wallpaper, Akzentfarbe und Hell/Dunkel, Windows-Terminal-
  Schema + Schrift, VS-Code-Farben + Schrift, PowerShell-Prompt, komorebi-Rahmen und -Leiste. Zeigt vorher, was
  gefunden wurde und was fehlt (mit Installationshinweis), protokolliert jeden Schritt, **Rückgängig** stellt den
  vorherigen Stand her, **Auf Standard zurücksetzen** entfernt alles, was Theme Studio je geändert hat (zurück wie vor Theme Studio, sonst Windows-Standard), **Diagnose kopieren** für Hilfe (Benutzername ersetzt)
- **Im Hintergrund** (Windows): Symbol im Infobereich – gespeicherte Themes mit einem Klick anwenden,
  **automatisch einfärben**, sobald sich das Windows-Wallpaper ändert, auf Wunsch mit Windows starten (installierte Version)
- **Mehr Programme**: Obsidian (CSS-Snippet je Vault) und Firefox (userChrome.css) werden mit eingefärbt
- **Anwenden unter Linux** ohne Zusatzprogramme: kitty, Alacritty, foot, Ghostty, GTK 3/4, Hyprland, Waybar und
  fuzzel bekommen eine `theme-studio.*`-Datei und eine markierte Einbinde-Zeile, mit Sicherung, Rückgängig und
  Zurücksetzen ([Handbuch](docs/USER-GUIDE.de.md#eingebaut-ohne-eigene-skripte)). Oder weiter über deine eigenen
  Skripte `wallthemes` + `fontgen` ([Schnittstelle + matugen-Beispiel](docs/USER-GUIDE.de.md#eigene-skripte-wallthemes--fontgen))
- **Vorschauen** von VS Code, Firefox, Obsidian und Discord; 16 ANSI-Farben passend zum Theme
- **Exporte**: Theme-Datei (wieder einlesbar), VS-Code-Erweiterung (`.vsix`), Windows-Terminal-Schema,
  komorebi-Theme, oh-my-posh- und powerlevel10k-Prompt, kitty, Alacritty, foot, Ghostty, WezTerm, GTK 3/4,
  Hyprland, Waybar, fuzzel, rofi, mako, dunst, btop, base16-YAML, pywal `colors.json`, Xresources,
  CSS-Variablen und eigene Vorlagen (`{{colors.<rolle>.<variante>.<format>}}`, `{{fonts.*}}`, `{{mode}}`)
- **Sammlung** mit Favoriten, Suche und Sortierung; Rückgängig/Wiederholen; Zufall
- **Teilen und mitnehmen**: Link, fertiger Post-Text (schlicht/Markdown), Theme-Karte als PNG und Theme-Datei;
  mehrere Themes als ein Link, ein Theme als Hell-/Dunkel-Paar; geteilte Links kommen mit einer Leiste zum Speichern oder
  Zurückgehen an; die ganze Sammlung als ZIP **sichern & wiederherstellen**, ohne Duplikate zusammengeführt
  ([Handbuch](docs/USER-GUIDE.de.md#teilen-und-mitnehmen))
- **Barrierefrei**: komplett per Tastatur, Fokus in Dialogen, beschriftete Bedienelemente, WCAG-Kontraste,
  Kürzel-Übersicht mit `?`, Einzeltasten-Kürzel abschaltbar

## Datenschutz

Kein Konto, keine Telemetrie. Bilder, Themes und Sammlung bleiben auf deinem Gerät; geteilte Links tragen das Theme
hinter dem `#`, der nie an einen Server geht. Ins Internet geht die App nur für die **wallhaven-Suche**
(wallhaven.cc), **Nerd Fonts** (GitHub) und die **Update-Prüfung** beim Start (GitHub Releases). Schriften und
Skripte sind eingebaut – die Webversion lädt nichts von fremden Servern.

## Entwickeln

```bash
pnpm install
pnpm dev          # Browser → http://localhost:5173 (leitet auch wallhaven weiter)
pnpm test         # vitest
pnpm app          # Desktop-App (Tauri 2, Entwicklungsmodus)
pnpm app:build    # → src-tauri/target/release/theme-studio
```

Linux braucht für die Desktop-App Rust (`rustup`) und `webkit2gtk-4.1 libappindicator-gtk3 librsvg`.
Das WebAssembly-Farbmodul liegt fertig in `src/wasm/`; neu bauen mit `pnpm build:wasm`
(braucht `wasm32-unknown-unknown` und `wasm-bindgen-cli 0.2.130`).

Aufbau: `src/useStudio.ts` (Zustand + Aktionen), `src/panes/` (eine Datei je Bereich), `src/components/`,
`src/lib/` (Farben, Exporte, Prompt, Shells, Links …), `src/lib/windows/` (Anwenden unter Windows),
`color-wasm/` (Ausgangsfarben als WebAssembly), `src-tauri/` (Desktop-App, Windows-Bausteine).

### Releases

`git tag v0.2.0 && git push --tags` baut Windows (Setup + portable exe) und Linux (AppImage, .deb), signiert die
Updates und veröffentlicht ein Release mit `latest.json`, das die installierte App beim Start prüft.
Die Release-Notes kommen aus dem Abschnitt der Version in [CHANGELOG.md](CHANGELOG.md). Mehr für Mitwirkende:
[CONTRIBUTING.md](CONTRIBUTING.md) (Prüfen, Architektur, Release-Schritte). Pakete für winget, Flathub und AUR
(vorbereitet, noch nicht eingereicht): [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md).

## Danksagung

- [material-colors](https://github.com/Aiving/material-colors) (MIT oder Apache-2.0) – Ausgangsfarben aus Bildern,
  als WebAssembly; liegt in `color-wasm/vendor/` mit einer Änderung (keine Zeitmessung unter WebAssembly)
- [Material Color Utilities](https://github.com/material-foundation/material-color-utilities) (Apache-2.0) – Paletten
- [Nerd Fonts](https://github.com/ryanoasis/nerd-fonts), [wallhaven](https://wallhaven.cc),
  [oh-my-posh](https://ohmyposh.dev), [komorebi](https://github.com/LGUG2Z/komorebi)

## Lizenz

MIT – siehe `LICENSE`. `color-wasm/vendor/material-colors` ist MIT oder Apache-2.0 (Lizenzdateien liegen bei).
