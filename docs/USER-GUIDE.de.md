# Theme Studio – Handbuch

*English version: [USER-GUIDE.md](USER-GUIDE.md)*

Dieses Handbuch zeigt das erste Theme in fünf Minuten, das Anwenden unter Windows und Linux und was hilft, wenn
etwas nicht klappt. Funktionsüberblick: [README](../README.de.md).

- [Schnellstart](#schnellstart)
- [Anwenden unter Windows](#anwenden-unter-windows)
- [Anwenden unter Linux](#anwenden-unter-linux)
  - [Eingebaut (ohne eigene Skripte)](#eingebaut-ohne-eigene-skripte)
  - [Eigene Skripte (wallthemes + fontgen)](#eigene-skripte-wallthemes--fontgen)
- [Hell + dunkel als Paar](#hell--dunkel-als-paar)
- [Exportieren ohne Anwenden](#exportieren-ohne-anwenden)
- [Teilen und mitnehmen](#teilen-und-mitnehmen)
- [Datenschutz und offline](#datenschutz-und-offline)
- [Probleme lösen](#probleme-lösen)

## Schnellstart

1. **Installieren** – Windows: der Installer (`…_x64-setup.exe`, aktualisiert sich selbst) oder `…-portable.exe`
   (einfach starten). Linux: AppImage oder `.deb`. Alles unter [Releases](https://github.com/A11myt/theme-studio/releases).
   Ganz ohne Installation: Die [Webversion](https://a11myt.github.io/theme-studio/) kann gestalten und exportieren,
   aber nicht anwenden.
2. **Erster Start** – die App fragt, für welches System sie Themes anwenden soll (Windows oder Linux, wird
   automatisch erkannt). Später änderbar unter ⚙ Einstellungen → Allgemein → System.
3. **Wallpaper hinzufügen** – Bilder ins Fenster ziehen, auf „Bild wählen …“ klicken oder in der Seitenleiste auf
   **wallhaven** suchen (nur Desktop-App). Kein Wallpaper zur Hand? **Mit Beispielbild ausprobieren** im Bereich
   Farbe lädt ein eingebautes Abendhimmel-Bild (lokal erzeugt, nichts wird heruntergeladen).
4. **Variante wählen** – der Bereich **Farbe** zeigt alle neun Material-You-Varianten als Mini-Desktops. Eine
   anklicken (oder `1`–`9` drücken), mit `D`/`H` zwischen dunkel und hell wechseln. Farbton und Buntheit
   feinjustieren oder einzelne Farben überschreiben; die Lesbarkeitsprüfung warnt bei zu wenig Kontrast.
5. **Schrift und Terminal** (optional) – UI-, Mono- und Akzentschrift unter **Schrift** wählen; Nerd Fonts mit
   einem Klick installieren. Unter **Terminal** gibt es den Prompt-Assistenten (wie `p10k configure`).
6. **Speichern** – dem Theme einen Namen geben und **Speichern** drücken. Es landet in der **Sammlung**; dort
   lässt es sich als Favorit markieren, suchen, als Link teilen oder später erneut anwenden.
7. **Anwenden** (Desktop-App) – der Knopf **Anwenden** oben. Was dabei passiert, steht unten je System.

Tastatur: Alles ist mit Tab/Pfeiltasten erreichbar. Einzeltasten-Kürzel (`1`–`9`, `D`, `H`, `Z` Zufall,
`B` Seitenleiste) lassen sich in den Einstellungen abschalten, etwa für Spracheingabe oder Screenreader. `?`
(oder ⋯ Mehr → Tastenkürzel) zeigt alle Kürzel. Auf dem Mac gilt ⌘ statt Strg und ⌥ (Option) statt Alt – die
Übersicht und die Tooltips zeigen die Mac-Tasten automatisch.

## Anwenden unter Windows

Nichts weiter zu installieren – die App erledigt es selbst:

- Wallpaper, Akzentfarbe, Hell/Dunkel
- Farbschema und Schrift für Windows Terminal, Farben und Schrift für VS Code
- PowerShell-Prompt (über oh-my-posh), komorebi-Rahmen und -Leiste, Obsidian und Firefox (falls gefunden)

Vor dem Anwenden zeigt der Dialog, welche Programme gefunden wurden und was fehlt (mit Installationshinweisen).
Jeder Schritt wird protokolliert. **Rückgängig** stellt den vorigen Zustand wieder her; **Auf Standard
zurücksetzen** entfernt alles, was Theme Studio je geändert hat. Sicherungen liegen in
`%APPDATA%\theme-studio\backups\`.

Unter ⚙ Einstellungen → *Autostart & Dienste* kann die App im Infobereich laufen, bei Wallpaper-Wechsel
automatisch neu einfärben und mit Windows starten (nur die installierte Version).

## Anwenden unter Linux

Es gibt zwei Wege, wählbar oben im Anwenden-Dialog (die Wahl wird gemerkt):

- **Eingebaut** – Theme Studio schreibt selbst Theme-Dateien für verbreitete Programme. Nichts zu installieren.
- **Eigene Skripte** – Theme Studio ruft `wallthemes` und `fontgen` auf, die du selbst bereitstellst. Das ist der
  Standard, wenn `wallthemes` in `~/.local/bin`, `/usr/local/bin` oder `/usr/bin` gefunden wird.

### Eingebaut (ohne eigene Skripte)

Der Dialog listet jedes unterstützte Programm und ob seine Konfiguration gefunden wurde. Was du nicht willst,
hakst du ab; die Auswahl bleibt fürs nächste Mal.

| Programm | Theme-Datei | Eingebunden in | Wirkt |
|---|---|---|---|
| kitty | `~/.config/kitty/theme-studio.conf` | `kitty.conf` (Ende): `include theme-studio.conf` | neu laden mit Strg+Umschalt+F5 |
| Alacritty | `~/.config/alacritty/theme-studio.toml` | `alacritty.toml`, `[general]`: `import = [...]` | sofort |
| foot | `~/.config/foot/theme-studio.ini` | `foot.ini` (oben): `include=...` | neue Fenster |
| Ghostty | `~/.config/ghostty/theme-studio` | `config.ghostty` oder `config` (Ende): `config-file = ...` | neu laden mit Strg+Umschalt+, |
| GTK 3 | `~/.config/gtk-3.0/theme-studio.css` | `gtk.css` (oben, wird bei Bedarf angelegt): `@import` | neu gestartete Programme |
| GTK 4 / libadwaita | `~/.config/gtk-4.0/theme-studio.css` | `gtk.css` (oben, wird bei Bedarf angelegt): `@import` | neu gestartete Programme |
| Hyprland | `~/.config/hypr/theme-studio.conf` | `hyprland.conf` (Ende): `source = ...` | sofort |
| Waybar | `~/.config/waybar/theme-studio.css` | `style.css` (oben): `@import` | Waybar neu starten |
| fuzzel | `~/.config/fuzzel/theme-studio.ini` | `fuzzel.ini` (oben): `include=...` | beim nächsten Öffnen |

- Ein Programm gilt als gefunden, wenn seine Hauptkonfiguration existiert (GTK: wenn der Ordner `gtk-3.0`/`gtk-4.0`
  existiert).
- Die Einbindungszeile steht in einem Block zwischen `# >>> theme-studio …` und `# <<< theme-studio` (CSS: dasselbe
  als `/* … */`-Kommentar). Erneutes Anwenden schreibt nur die Theme-Datei neu; der Block kommt nie doppelt.
  Alles außerhalb des Blocks bleibt unangetastet.
- Theme-Zeilen kommen **nach** deine eigenen Einstellungen, wo das Format es erlaubt (kitty, Ghostty, Hyprland) –
  dann gewinnt das Theme. foot, fuzzel und CSS brauchen Einbindungen oben – dort gewinnen deine späteren Einstellungen.
- Alacritty: Hat deine `alacritty.toml` schon ein eigenes `import = [...]`, ändert Theme Studio sie nicht und sagt
  dir, welche Zeile du selbst ergänzen musst.
- **Waybar** bekommt nur Farbdefinitionen (`@define-color primary …`, eine je Farbrolle). Nutze sie in deiner
  `style.css`, z. B. `background: @surface; color: @on_surface;`.
- **Hyprland** bekommt Variablen für jede Farbrolle (`$primary`, `$surface` …) und setzt die Rahmenfarben aktiver
  und inaktiver Fenster.
- **Schriften**: Mit *Schrift mit anwenden* bekommen die Terminals die Mono-Schrift, Waybar und fuzzel die UI-Schrift.
- **Prompt**: Der Prompt aus dem Assistenten wird genauso angewendet wie mit Skripten (siehe unten).
- Jede geänderte Datei wird vorher gesichert (`~/.local/share/theme-studio/backups/`). **Rückgängig** stellt das
  letzte Anwenden wieder her; **Auf Standard zurücksetzen** entfernt Theme-Dateien und Einbindungsblöcke wieder.
- **Noch nicht eingebaut**: Wallpaper setzen und Programme automatisch neu laden (z. B. kitty, Waybar). Die
  Ergebnisliste sagt je Programm, was zu tun ist. `XDG_CONFIG_HOME` wird noch nicht gelesen – Dateien landen immer
  in `~/.config`.

### Eigene Skripte (wallthemes + fontgen)

Linux-Desktops unterscheiden sich stark (Hyprland, Sway, GNOME, KDE, Quickshell …). Hast du schon ein Setup, kann
Theme Studio zwei kleine Programme aufrufen, die **du** bereitstellst und die dein Setup kennen:

| Programm | Aufruf | Aufgabe |
|---|---|---|
| `wallthemes` | `wallthemes [BILD] --color '#rrggbb' --scheme SCHEMA --mode dark\|light --contrast N [--override ROLLE=#rrggbb …]` | Wallpaper setzen, Farben erzeugen (z. B. mit matugen-Vorlagen), Leiste/Terminal/GTK … neu laden |
| `fontgen` | `fontgen use PROFIL` oder `fontgen define studio UI MONO AKZENT UI_GRÖSSE MONO_GRÖSSE` | Schriften systemweit umstellen |

- Die App sucht zuerst in `~/.local/bin` (Desktop-Starter haben das oft nicht im `PATH`), dann im `PATH`.
- `SCHEMA` ist eines von `tonal-spot vibrant expressive fidelity content fruit-salad rainbow neutral monochrome`,
  `N` liegt zwischen `-1` und `1`. Alle Werte werden vor dem Aufruf geprüft; die Programme laufen ohne Shell.
- Exit-Code `0` = Erfolg. Alles, was die Programme ausgeben, erscheint im Anwenden-Protokoll.
- Der Schrift-Schritt ist optional (Häkchen im Anwenden-Dialog). Ohne `fontgen` einfach weglassen.
- Der Prompt aus dem Assistenten wird nach `~/.config/theme-studio/` geschrieben und in deine Shells eingebunden
  (zsh über powerlevel10k oder oh-my-posh; bash/fish über oh-my-posh).

#### Minimales `wallthemes` mit matugen

Wenn du noch kein eigenes Skript hast, ist das ein Anfang. Es nutzt
[matugen](https://github.com/InioX/matugen) – das genau die Farben erzeugt, die Theme Studio zeigt – und deine
matugen-Vorlagen (`~/.config/matugen/config.toml`) erledigen den Rest. Als `~/.local/bin/wallthemes` speichern und
`chmod +x` ausführen. *Beispiel – an dein Setup anpassen; Überschreibungen (`--override`) werden hier ignoriert.*

```bash
#!/usr/bin/env bash
set -euo pipefail
image="" color="" scheme="tonal-spot" mode="dark" contrast="0"
while [ $# -gt 0 ]; do
  case "$1" in
    --color) color="$2"; shift 2 ;;
    --scheme) scheme="$2"; shift 2 ;;
    --mode) mode="$2"; shift 2 ;;
    --contrast) contrast="$2"; shift 2 ;;
    --override) shift 2 ;;                       # not supported in this example
    *) image="$1"; shift ;;
  esac
done
# wallpaper (replace with your tool: swww, hyprpaper, feh, gsettings …)
[ -n "$image" ] && command -v swww >/dev/null && swww img "$image"
# colors from the exact source color the app picked
matugen color hex "$color" --type "scheme-$scheme" --mode "$mode" --contrast "$contrast"
```

Ein passendes `fontgen` muss nur `use <profil>` und `define studio …` verstehen und die Schriftnamen in deine
Konfigurationen schreiben (z. B. GTK `font-name`, Terminal-Konfig, Editor-Einstellungen). Der Bereich **Export**
bietet außerdem ein *fontgen-Profil* (TOML), falls dein Skript Profile aus `~/.config/fontgen/config.toml` liest.

## Hell + dunkel als Paar

Ein Theme kann **hell und dunkel zugleich** sein. Im Bereich **Farbe** **Hell + dunkel als Paar – folgt dem System**
ankreuzen. Beide Hälften stehen nebeneinander; der gewählte Modus (`D`/`H`) ist der *Standard*.

- **Programme, die selbst umschalten können, bekommen beide Fassungen** und folgen der Hell/Dunkel-Einstellung
  des Systems: VS Code (die Erweiterung enthält „<Name> Light“ und „<Name> Dark“, dazu
  `window.autoDetectColorScheme`), Windows Terminal (zwei Schemata, `colorScheme: {light, dark}`), Ghostty
  (`theme = light:…,dark:…`), kitty ab 0.38 (`light-theme.auto.conf` / `dark-theme.auto.conf`), WezTerm
  (Lua-Schnipsel, der das Schema wählt) und CSS-Variablen (`prefers-color-scheme` plus Klassen `.dark`/`.light`).
- **Alle anderen Formate** (GTK, Hyprland, Waybar, rofi …) nutzen den Standard-Modus. Der Bereich Export sagt das
  über der Dateiliste.
- **Einzeln angepasste Farben** (Überschreibungen) gehören nur zum Standard-Modus – eine dunkle Fläche passt nicht
  in die helle Hälfte.
- **Anwenden unter Windows**: Windows Terminal und VS Code folgen dem System; den Hell/Dunkel-Schalter von Windows
  lässt Theme Studio in Ruhe – es gilt, was du in Windows eingestellt hast. Auch der Hintergrunddienst merkt sich
  das Paar.
- **Anwenden unter Linux** (eingebaut und `install.sh`): kitty und Ghostty bekommen die Dateien für beide Modi.
  Ohne Paar oder beim Zurücksetzen werden nur Dateien entfernt, die Theme Studio selbst geschrieben hat.
- **Vorschau**: Vorschau › Desktop zeigt hell und dunkel automatisch nebeneinander.
- **Sammlung und Teilen**: Paar-Karten sind diagonal geteilt und haben zwei Farbstreifen, die Theme-Karte als Bild
  zeigt zwei Terminals. Im Teilen-Dialog macht **Als Paar teilen – hell + dunkel, folgt dem System** aus einem
  einzelnen Theme ein Paar für Link, Post-Text, Bild und Datei – dein gespeichertes Theme bleibt, wie es ist.

## Exportieren ohne Anwenden

Der Bereich **Export** schreibt Dateien, die du überall nutzen kannst: Theme-Datei (wieder importierbar),
VS-Code-Erweiterung (`.vsix`), Windows-Terminal-Schema, komorebi-Theme, oh-my-posh-/powerlevel10k-Prompt,
Linux-Terminals (kitty, Alacritty, foot, Ghostty, WezTerm), GTK 3/4, Hyprland, Waybar, fuzzel, rofi, mako, dunst,
btop, base16-YAML, pywal-`colors.json`, Xresources, CSS-Variablen und eigene Vorlagen mit Platzhaltern wie
`{{colors.primary.default.hex}}`, `{{fonts.mono}}` und `{{mode}}`.

Standardmäßig ist eine kompakte Auswahl sichtbar. Unter der Dateiliste steht, welche Formate gerade ausgeblendet
sind – **Einblenden** zeigt sie mit einem Klick; genauer wählst du über **Ansicht anpassen**. Die Desktop-App
speichert in den Exportordner (⚙ Einstellungen), der Browser in die Downloads.

Der **Augen**-Knopf neben einer Datei zeigt ihren Inhalt, bevor du sie kopierst oder speicherst – mit einem kleinen
Farbfeld neben jedem Hexwert, damit du auf einen Blick siehst, welche Farbe wo landet.

**Alles als ZIP** speichert alle Dateien der aktuellen Auswahl (Alle / Windows / Linux / Allgemein) in einem
Theme-Paket – auch die in der Liste ausgeblendeten Formate, dazu VS-Code-Erweiterung, `settings.json`, Prompt und
eigene Vorlagen. Die Dateien liegen sortiert in `windows/`, `linux/`, `vscode/` und `general/`; eine `README.md` im
Paket sagt, wohin jede gehört. Praktisch in der Webversion und zum Weitergeben.

Unter Linux liegt im Paket außerdem **`linux/install.sh`** – das eingebaute Anwenden ohne Desktop-App. Es macht
dasselbe wie [Eingebaut](#eingebaut-ohne-eigene-skripte): Für jedes schon eingerichtete Programm (kitty, Alacritty,
foot, Ghostty, GTK 3/4, Hyprland, Waybar, fuzzel) schreibt es eine `theme-studio.*`-Datei und eine markierte
Einbinde-Zeile und sichert vorher jede geänderte Datei nach `~/.config/theme-studio/install-backup/`. Braucht nur
bash und awk und beachtet `XDG_CONFIG_HOME`.

```bash
bash install.sh            # zeigt, was passiert, und fragt nach
bash install.sh --dry-run  # nur anzeigen
bash install.sh --yes      # ohne Nachfrage
bash install.sh --undo     # Stand vor dem letzten Lauf wiederherstellen
```

## Teilen und mitnehmen

**⋯ Mehr › Teilen …** (oder ⋯ an einer Karte der Sammlung) öffnet den Teilen-Dialog für ein Theme:

- **Link** – das ganze Theme (Farben, Variante, Feinjustierung, Überschreibungen, Schriften; ohne Bild) steckt im
  Link nach `#`. Nichts wird hochgeladen. Wer ihn öffnet, sieht das Theme sofort; in der App genügt Einfügen (`Strg+V`).
- **Text für einen Post** – Name, Variante, Hauptfarben und Link, schlicht oder als Markdown mit Farbtabelle
  (Reddit, GitHub, Discord).
- **Bild** – eine Theme-Karte als PNG, quer 1200×630 oder quadratisch 1080×1080: Wallpaper, Mini-Terminal,
  Hauptfarben und die 16 Terminalfarben. Kopieren oder herunterladen – für Orte, an denen Links keine Vorschau zeigen.
- **Datei** – die Theme-Datei (`.theme.json`), überall importierbar, auch offline.
- **Als Paar teilen – hell + dunkel, folgt dem System** – teilt das Theme als [Paar](#hell--dunkel-als-paar),
  das mit dem System umschaltet (ein Theme statt zweier).

**Mehrere Themes auf einmal:** Sammlung › ⋯ › **Mehrere teilen …**, Themes ankreuzen, **Teilen …**. Es gibt einen
Link, einen Post-Text (eine Zeile je Theme) und eine Datei (`theme-studio-N-themes.theme.json`) für alle – bis zu 24.

**Kommt ein geteilter Link an** (geöffnet oder eingefügt), sagt oben eine Leiste, was geöffnet wurde, und bietet
die nächsten Schritte an: **In Sammlung speichern**, **Passendes Wallpaper suchen** (Desktop-App) und – wenn du ihn
eingefügt hast, während dein eigenes Theme offen war – **Zurück zu meinem Theme**, das dein vorheriges Theme samt Bild
wiederherstellt. Bei mehreren Themes klickst du in der Leiste durch und speicherst mit **Alle speichern** auf
einmal; was du schon hast, wird übersprungen.

**Sammlung sichern:** Sammlung › ⋯ › **Sichern & wiederherstellen …** (auch unter ⚙ Einstellungen).
**Sicherung herunterladen** speichert eine ZIP mit allen gespeicherten Themes – samt Favoriten, Schriften und
Überschreibungen – und auf Wunsch den Wallpapern aus der Bildbibliothek. **Sicherung öffnen …** auf einem anderen
Rechner (oder nach dem Löschen der Browserdaten) führt zusammen: Deine Themes bleiben, schon vorhandene werden
übersprungen, nichts wird überschrieben. Die ZIP einfach auf die Bildbibliothek zu ziehen geht auch.

## Datenschutz und offline

Theme Studio hat kein Konto und sendet keine Nutzungsdaten. Bilder, Themes und die Sammlung bleiben auf deinem Gerät.
Ein geteilter Theme-Link trägt das Theme im Teil nach `#` – den schicken Browser nicht an den Server.
Sicherungen der Sammlung sind ZIP-Dateien auf deiner Festplatte – sie landen nur dort, wohin du sie bringst.

Ins Internet geht die App nur hier:

| Was | Wohin | Wann |
|---|---|---|
| wallhaven-Suche und -Download | `wallhaven.cc` | wenn du suchst |
| Nerd-Fonts-Liste und -Installation | `api.github.com`, `github.com` | wenn du die Nerd-Font-Liste öffnest / installierst |
| Update-Prüfung | GitHub Releases (`latest.json`) | beim Start der installierten App |

Alles andere – Farben aus dem Bild, Varianten, Vorschauen, Exporte, Anwenden – geht offline. Die Webversion liegt
auf GitHub Pages; sie lädt keine Schriften oder Skripte von anderen Servern.

## Probleme lösen

- **„Anwenden“ fehlt** – du bist in der Webversion; Anwenden braucht die Desktop-App.
- **Linux: `✗ … (installiert?)` im Protokoll** – `wallthemes` oder `fontgen` wurde nicht gefunden. In
  `~/.local/bin` oder den `PATH` legen (siehe oben) oder den Schrift-Schritt abhaken.
- **Linux (eingebaut): ein Programm steht auf „nicht gefunden“** – seine Hauptkonfiguration gibt es noch nicht.
  Anlegen (eine leere Datei reicht, z. B. `touch ~/.config/kitty/kitty.conf`) und den Dialog neu öffnen.
- **Linux (eingebaut): Farben ändern sich nicht** – siehe Spalte *Wirkt* oben; die meisten Programme brauchen ein
  Neuladen oder einen Neustart. Waybar definiert nur Farben – deine `style.css` muss sie verwenden.
- **Windows: ein Programm fehlt** – der Anwenden-Dialog zeigt Installationshinweise; der Rest wird trotzdem angewendet.
- **Nach dem Anwenden sieht etwas falsch aus (Windows, Linux eingebaut)** – im Anwenden-Dialog **Rückgängig**
  drücken oder mit **Auf Standard zurücksetzen** alle Änderungen entfernen.
- **Hilfe nötig** – ein [GitHub-Issue](https://github.com/A11myt/theme-studio/issues) mit dem Anwenden-Protokoll
  öffnen. Unter Windows hat der Anwenden-Dialog **Diagnose kopieren** (Benutzername geschwärzt).
