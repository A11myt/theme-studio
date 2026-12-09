# Theme Studio – User guide

*Deutsche Fassung: [USER-GUIDE.de.md](USER-GUIDE.de.md)*

This guide covers the first theme in five minutes, applying it on Windows and Linux, and what to do when
something does not work. Feature overview: [README](../README.md).

- [Quick start](#quick-start)
- [Apply on Windows](#apply-on-windows)
- [Apply on Linux](#apply-on-linux)
  - [Built-in (no scripts needed)](#built-in-no-scripts-needed)
  - [Own scripts (wallthemes + fontgen)](#own-scripts-wallthemes--fontgen)
- [Light + dark as a pair](#light--dark-as-a-pair)
- [Exports without applying](#exports-without-applying)
- [Share and take along](#share-and-take-along)
- [Privacy and offline use](#privacy-and-offline-use)
- [Troubleshooting](#troubleshooting)

## Quick start

1. **Install** – Windows: the installer (`…_x64-setup.exe`, updates itself) or `…-portable.exe` (just run it).
   Linux: AppImage or `.deb`. All from [Releases](https://github.com/A11myt/theme-studio/releases).
   No install at all: the [web version](https://a11myt.github.io/theme-studio/) can design and export, but not apply.
2. **First start** – the app asks which system it should apply themes to (Windows or Linux, detected
   automatically). You can change this later in ⚙ Settings → General → System.
3. **Add a wallpaper** – drag images into the window, click “Choose image …”, or search **wallhaven** from the
   sidebar (desktop app only). No wallpaper at hand? **Try with a sample image** in the Color section loads a
   built-in evening-sky picture (generated locally, nothing is downloaded).
4. **Pick a variant** – the **Color** tab shows all nine Material You variants as mini desktops. Click one
   (or press `1`–`9`), switch dark/light with `D`/`H`. Fine-tune hue and chroma or override single colors;
   the readability check warns about low contrast.
5. **Fonts and terminal** (optional) – choose UI, mono and accent fonts in **Fonts**; install Nerd Fonts with
   one click. **Terminal** has the prompt wizard (like `p10k configure`).
6. **Save** – give the theme a name and press **Save**. It lands in the **Collection**, where you can favorite,
   search, share it as a link, or apply it again later.
7. **Apply** (desktop app) – the **Apply** button in the header. See below for what happens on each system.

Keyboard: everything is reachable with Tab/arrow keys. Single-key shortcuts (`1`–`9`, `D`, `H`, `Z` random,
`B` sidebar) can be turned off in Settings if you use voice input or a screen reader. Press `?` (or ⋯ More →
Keyboard shortcuts) for an overview of all shortcuts. On a Mac, use ⌘ instead of Ctrl and ⌥ (Option) instead of
Alt – the overview and the tooltips show the Mac keys automatically.

## Apply on Windows

Nothing else to install – the app does it natively:

- wallpaper, accent color, light/dark mode
- Windows Terminal color scheme and font, VS Code colors and font
- PowerShell prompt (via oh-my-posh), komorebi borders and bar, Obsidian and Firefox (if found)

Before applying, the dialog shows which apps were found and what is missing (with install hints). Every step is
logged. **Undo** restores the previous state; **Reset to default** removes everything Theme Studio ever changed.
Backups live in `%APPDATA%\theme-studio\backups\`.

In ⚙ Settings → *Autostart & services* the app can run in the notification area, recolor automatically when the
wallpaper changes, and start with Windows (installed version only).

## Apply on Linux

There are two ways, chosen at the top of the Apply dialog (the choice is remembered):

- **Built-in** – Theme Studio writes theme files for common programs itself. Nothing to install.
- **Own scripts** – Theme Studio calls `wallthemes` and `fontgen`, which you provide. This is the default when
  `wallthemes` is found in `~/.local/bin`, `/usr/local/bin` or `/usr/bin`.

### Built-in (no scripts needed)

The dialog lists every supported program and whether its config was found. Uncheck what you do not want; your
choice is kept for the next time.

| Program | Theme file | Hooked into | Takes effect |
|---|---|---|---|
| kitty | `~/.config/kitty/theme-studio.conf` | `kitty.conf` (end): `include theme-studio.conf` | reload with Ctrl+Shift+F5 |
| Alacritty | `~/.config/alacritty/theme-studio.toml` | `alacritty.toml`, `[general]`: `import = [...]` | immediately |
| foot | `~/.config/foot/theme-studio.ini` | `foot.ini` (top): `include=...` | new windows |
| Ghostty | `~/.config/ghostty/theme-studio` | `config.ghostty` or `config` (end): `config-file = ...` | reload with Ctrl+Shift+, |
| GTK 3 | `~/.config/gtk-3.0/theme-studio.css` | `gtk.css` (top, created if missing): `@import` | newly started apps |
| GTK 4 / libadwaita | `~/.config/gtk-4.0/theme-studio.css` | `gtk.css` (top, created if missing): `@import` | newly started apps |
| Hyprland | `~/.config/hypr/theme-studio.conf` | `hyprland.conf` (end): `source = ...` | immediately |
| Waybar | `~/.config/waybar/theme-studio.css` | `style.css` (top): `@import` | restart Waybar |
| fuzzel | `~/.config/fuzzel/theme-studio.ini` | `fuzzel.ini` (top): `include=...` | next time it opens |

- A program counts as found when its main config exists (GTK: when the `gtk-3.0`/`gtk-4.0` folder exists).
- The include line sits in a block between `# >>> theme-studio …` and `# <<< theme-studio` (CSS: the same as
  `/* … */` comments). Applying again only rewrites the theme file; the block is never added twice. Everything outside
  the block stays untouched.
- Theme lines go **after** your own settings where the format allows (kitty, Ghostty, Hyprland), so the theme wins.
  foot, fuzzel and CSS need includes at the top – there your own later settings win.
- Alacritty: if your `alacritty.toml` already has its own `import = [...]`, Theme Studio does not edit it and
  tells you which line to add yourself.
- **Waybar** only gets color definitions (`@define-color primary …`, one per color role). Use them in your
  `style.css`, e.g. `background: @surface; color: @on_surface;`.
- **Hyprland** gets variables for every color role (`$primary`, `$surface` …) and sets the active/inactive window
  border colors.
- **Fonts**: with *Apply fonts too* the terminals get the mono font, Waybar and fuzzel the UI font.
- **Prompt**: the prompt from the wizard is applied the same way as with scripts (see below).
- Every changed file is backed up first (`~/.local/share/theme-studio/backups/`). **Undo** restores the last
  apply; **Reset to default** removes the theme files and include blocks again.
- **Not yet built-in**: setting the wallpaper and reloading programs automatically (e.g. kitty, Waybar).
  The result list says per program what to do. `XDG_CONFIG_HOME` is not read yet – files always go to `~/.config`.

### Own scripts (wallthemes + fontgen)

Linux desktops differ a lot (Hyprland, Sway, GNOME, KDE, Quickshell …). If you already have a setup, Theme Studio
can call two small programs that **you** provide and that know your setup:

| Program | Called as | Job |
|---|---|---|
| `wallthemes` | `wallthemes [IMAGE] --color '#rrggbb' --scheme SCHEME --mode dark\|light --contrast N [--override ROLE=#rrggbb …]` | set the wallpaper, generate colors (e.g. with matugen templates), reload bar/terminal/GTK … |
| `fontgen` | `fontgen use PROFILE` or `fontgen define studio UI MONO ACCENT UI_SIZE MONO_SIZE` | switch fonts system-wide |

- The app looks in `~/.local/bin` first (desktop launchers often lack it in `PATH`), then in `PATH`.
- `SCHEME` is one of `tonal-spot vibrant expressive fidelity content fruit-salad rainbow neutral monochrome`,
  `N` is between `-1` and `1`. All values are validated before the call; programs run without a shell.
- Exit code `0` = success. Everything the programs print appears in the apply log.
- The font step is optional (checkbox in the apply dialog). Without `fontgen`, leave it unchecked.
- The prompt from the wizard is written to `~/.config/theme-studio/` and hooked into your shells
  (zsh via powerlevel10k or oh-my-posh; bash/fish via oh-my-posh).

#### Minimal `wallthemes` with matugen

If you do not have your own script yet, this is a starting point. It uses
[matugen](https://github.com/InioX/matugen) – which produces exactly the colors Theme Studio shows – and your
matugen templates (`~/.config/matugen/config.toml`) do the rest. Save as `~/.local/bin/wallthemes` and
`chmod +x` it. *Example – adapt to your setup; overrides (`--override`) are ignored here.*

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

A matching `fontgen` only needs to understand `use <profile>` and `define studio …` and write the font names into
your configs (e.g. GTK `font-name`, terminal config, editor settings). The **Export** tab also offers a
*fontgen profile* (TOML) if your script reads profiles from `~/.config/fontgen/config.toml`.

## Light + dark as a pair

One theme can be **light and dark at the same time**. Tick **Light + dark as a pair – follows the system** in the
**Color** section. Both halves are shown next to each other; the mode you picked (`D`/`H`) is the *default*.

- **Apps that can switch by themselves get both versions** and follow your system's light/dark setting:
  VS Code (the extension contains “<Name> Light” and “<Name> Dark”, plus `window.autoDetectColorScheme`),
  Windows Terminal (two schemes, `colorScheme: {light, dark}`), Ghostty (`theme = light:…,dark:…`), kitty 0.38+
  (`light-theme.auto.conf` / `dark-theme.auto.conf`), WezTerm (a Lua snippet that picks the scheme) and CSS
  variables (`prefers-color-scheme` plus `.dark`/`.light` classes).
- **All other formats** (GTK, Hyprland, Waybar, rofi …) use the default mode. The Export section says so above
  the file list.
- **Individually changed colors** (overrides) belong to the default mode only – a dark surface color would not
  fit the light half.
- **Apply on Windows**: Windows Terminal and VS Code follow the system; Theme Studio leaves the Windows light/dark
  switch alone, so whatever you set in Windows decides. The background service remembers the pair, too.
- **Apply on Linux** (built-in and `install.sh`): kitty and Ghostty get the files for both modes. Without a pair,
  or on reset, only files written by Theme Studio are removed.
- **Preview**: Preview › Desktop shows light and dark side by side automatically.
- **Collection and sharing**: pair cards are split diagonally and show two color strips; the theme card image
  shows two terminals. In the share dialog, **Share as a pair – light + dark, follows the system** turns a
  single theme into a pair for the link, post text, image and file – without changing your saved theme.

## Exports without applying

The **Export** tab writes files you can use anywhere: theme file (re-importable), VS Code extension (`.vsix`),
Windows Terminal scheme, komorebi theme, oh-my-posh / powerlevel10k prompt, Linux terminals (kitty, Alacritty,
foot, Ghostty, WezTerm), GTK 3/4, Hyprland, Waybar, fuzzel, rofi, mako, dunst, btop, base16 YAML,
pywal `colors.json`, Xresources, CSS variables, and your own templates with placeholders such as
`{{colors.primary.default.hex}}`, `{{fonts.mono}}` and `{{mode}}`. A compact selection is visible by default;
below the file list the app names the hidden formats – **Show** reveals them in one click, **Customize view**
chooses in detail. The desktop app saves into the export folder (⚙ Settings), the browser into Downloads.

The **eye** button next to a file shows its contents before you copy or save it – with a small color swatch next
to every hex value, so you can see at a glance which color ends up where.

**All as ZIP** saves every file of the current selection (All / Windows / Linux / General) in one theme package –
formats hidden from the list are included too, plus the VS Code extension, `settings.json`, your prompt and your
own templates. The files are sorted into `windows/`, `linux/`, `vscode/` and `general/`; a `README.md` in the
package says where each one belongs. Handy in the browser version and for passing a theme on.

On Linux the package also contains **`linux/install.sh`** – the built-in apply without the desktop app. It does the
same as [Built-in](#built-in-no-scripts-needed): for every program that is already set up (kitty, Alacritty, foot,
Ghostty, GTK 3/4, Hyprland, Waybar, fuzzel) it writes a `theme-studio.*` file and one marked include line, and
backs up every changed file to `~/.config/theme-studio/install-backup/` first. Needs only bash and awk and
respects `XDG_CONFIG_HOME`.

```bash
bash install.sh            # shows what will happen and asks
bash install.sh --dry-run  # only show
bash install.sh --yes      # without asking
bash install.sh --undo     # restore the state before the last run
```

## Share and take along

**⋯ More › Share …** (or ⋯ on a card in the Collection) opens the share dialog for one theme:

- **Link** – the whole theme (colors, variant, fine-tuning, overrides, fonts; no image) sits in the link after
  `#`. Nothing is uploaded. Whoever opens it sees the theme right away; in the app pasting it (`Ctrl+V`) is enough.
- **Text for a post** – name, variant, main colors and the link, as plain text or as Markdown with a color table
  (Reddit, GitHub, Discord).
- **Image** – a theme card as PNG, landscape 1200×630 or square 1080×1080: wallpaper, mini terminal, main colors
  and the 16 terminal colors. Copy it or download it – for places where links show no preview.
- **File** – the theme file (`.theme.json`), importable anywhere, also offline.
- **Share as a pair – light + dark, follows the system** – shares the theme as a [pair](#light--dark-as-a-pair)
  that switches with the system (one theme, not two).

**Several themes at once:** Collection › ⋯ › **Share several …**, tick the themes, **Share …**. You get one link,
one post text (one line per theme) and one file (`theme-studio-N-themes.theme.json`) for all of them – up to 24.

**When a shared link arrives** (opened or pasted), a bar at the top says what was opened and offers the next
steps: **Save to collection**, **Find a matching wallpaper** (desktop app) and – when you pasted it while working
on your own theme – **Back to my theme**, which restores what you had open including its image. With several
themes you click through them in the bar and **Save all** in one go; themes you already have are skipped.

**Back up the collection:** Collection › ⋯ › **Back up & restore …** (also in ⚙ Settings). **Download backup**
saves one ZIP with all saved themes – favorites, fonts and overrides included – and optionally the wallpapers from
the image library. **Open backup …** on another computer (or after clearing the browser data) merges it: your
existing themes stay, ones you already have are skipped, nothing is overwritten. Dropping the ZIP on the image
library works too.

## Privacy and offline use

Theme Studio has no account and sends no usage data. Images, themes and the collection stay on your device.
A shared theme link carries the theme in the part after `#`, which browsers do not send to the server.
Backups of the collection are ZIP files on your disk – they go wherever you take them, nowhere else.

The app only goes online when:

| What | Where to | When |
|---|---|---|
| wallhaven search and download | `wallhaven.cc` | when you search |
| Nerd Fonts list and install | `api.github.com`, `github.com` | when you open the Nerd Font list / install |
| Update check | GitHub Releases (`latest.json`) | on start of the installed app |

Everything else – color extraction, variants, previews, exports, applying – works offline. The web version is
hosted on GitHub Pages; it loads no fonts or scripts from other servers.

## Troubleshooting

- **“Apply” is missing** – you are in the web version; applying needs the desktop app.
- **Linux: `✗ … (installiert?)` in the log** – `wallthemes` or `fontgen` was not found. Put them in
  `~/.local/bin` or `PATH` (see above), or uncheck the font step.
- **Linux (built-in): a program shows as “not found”** – its main config file does not exist yet. Create it
  (an empty file is enough, e.g. `touch ~/.config/kitty/kitty.conf`) and open the dialog again.
- **Linux (built-in): colors do not change** – see the *Takes effect* column above; most programs need a reload
  or a restart. Waybar only defines colors – your `style.css` has to use them.
- **Windows: a program shows as missing** – the apply dialog lists install hints; the rest is still applied.
- **Something looks wrong after applying (Windows, Linux built-in)** – press **Undo** in the apply dialog, or
  **Reset to default** to remove all changes.
- **Need help** – open a [GitHub issue](https://github.com/A11myt/theme-studio/issues) with the apply log.
  On Windows the apply dialog has **Copy diagnostics** (user name redacted).
