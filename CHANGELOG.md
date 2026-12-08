# Changelog

All notable changes to Theme Studio. The newest version is at the top.
Format: one `## [x.y.z] – YYYY-MM-DD` section per release; the release workflow copies that section into the
GitHub release notes (`scripts/changelog.mjs`). Put upcoming changes under `## [Unreleased]` and rename it when
you bump the version.

## [Unreleased]

### Added
- Share dialog (⋯ More › Share …, and ⋯ on every Collection card) instead of a silent “copy link”: the link,
  a ready-made post text (plain or Markdown with a color table) and the theme file.
- Theme card as an image in the share dialog: PNG 1200×630 or 1080×1080 with wallpaper, mini terminal, main colors
  and the 16 terminal colors – copy or download. Drawn locally, nothing is uploaded.
- Shared links now arrive with a bar: *Save to collection*, *Find a matching wallpaper* and – when pasted over
  your own theme – *Back to my theme*, which restores what you had open.
- Light + dark as a pair (Color › *Light + dark as a pair – follows the system*): one theme carries both modes.
  VS Code (two themes in the `.vsix` + `window.autoDetectColorScheme`), Windows Terminal (`colorScheme: {light,
  dark}`), Ghostty (`theme = light:…,dark:…`), kitty 0.38+ (`light-/dark-theme.auto.conf`), WezTerm (Lua snippet)
  and CSS variables (`prefers-color-scheme`, `.dark/.light`) switch with the system; other formats use the default
  mode. Apply on Windows leaves the Windows light/dark switch alone; built-in Linux apply and `install.sh` write the
  kitty/Ghostty files for both modes. Preview shows both halves side by side, Collection cards are split
  diagonally, the theme card image shows two terminals, and the share dialog can share any theme as a pair.
  Overrides apply to the default mode only.
- Share several themes at once: Collection › ⋯ › Share several …. One link (compressed, `#ts=`), one post text
  and one file for all; on arrival you click through them and *Save all* (duplicates skipped).
- Back up & restore the collection (Collection › ⋯, or Settings): one ZIP with all themes and optionally the
  wallpapers; restoring merges – existing themes stay, duplicates are skipped, nothing is overwritten.
- Export: **All as ZIP** saves every file of the current selection (hidden formats too, plus the VS Code
  extension, prompt and own templates) as one theme package, sorted into `windows/`, `linux/`, `vscode/` and
  `general/`, with a `README.md` saying where each file goes.
- Theme package: `linux/install.sh` applies the theme like the app's built-in Linux apply – without the desktop
  app, e.g. from the browser version. Only touches programs that are already set up, backs up first, `--undo`,
  `--dry-run`, respects `XDG_CONFIG_HOME`.
- Export: the eye button next to each file shows its contents before copying or saving, with a color swatch next
  to every hex value (also for VS Code settings, prompts and your own templates).
- Collection: the empty Collection (no saved themes yet) now offers “Build a new theme” and “Import theme
  file …” buttons and mentions that a received theme link can simply be pasted.
- Collection: with only 1–3 saved themes a tip card fills the empty space – how to share a theme by link,
  paste a received link and reopen theme files, plus buttons for importing a file and building a new theme.
  Importing a theme file from the Collection now switches to Color so you see what was opened.
- German user guide (`docs/USER-GUIDE.de.md`); README.de and the German landing page link to it.
- Export: below the file list the app now names the formats hidden by the compact selection ("11 more formats
  hidden: foot, Ghostty, WezTerm …") and shows them with one click – rofi, mako, dunst & co. no longer need a
  detour through Customize view.
- Landing page for the web version at `/theme-studio/about/` (English/German, follows the browser language):
  one-line pitch, the variants GIF, features, download links and a social preview image. Only web builds
  include it – the desktop app stays without the extra images.
- Four more Linux exports under Customize view: **rofi** (complete `.rasi` theme), **mako** and **dunst**
  (notifications, critical ones in the error colors) and **btop** (color theme incl. gradients). Each file
  says where it goes; mako, dunst and rofi also take the UI font.
- Low contrast warns right at the slider: below about −0.5, comments and lines drop under 3 : 1 and the Color
  section now says so ("hard to read · Comments / lines (2.4 : 1)") instead of only in Preview › Readability.
- AUR packaging draft (`packaging/aur/`, `theme-studio-bin`) that repackages the release `.deb`, plus
  `scripts/aur-pkgbuild.mjs` to generate it for each release. Not submitted yet.
- Keyboard shortcut overview: press `?` (or ⋯ More → Keyboard shortcuts) to see every shortcut; single-key
  shortcuts are shown dimmed when they are turned off in the settings.
- Shortcuts on a Mac (web version): the overview and all button tooltips show ⌘S, ⌘Z, ⇧⌘Z and ⌥1–6 instead of
  Ctrl/Alt. Tooltips everywhere use one format ("Undo (Ctrl+Z)") and only mention single-key shortcuts while
  they are turned on.
- First start without a wallpaper: a short three-step guide in the Color section and a "Try with a sample image"
  button. The sample wallpaper (an evening sky) is generated locally in the app – no download.
- Export for Linux terminals: kitty, Alacritty, foot, Ghostty and WezTerm (colors and, if chosen, the mono font),
  meant to be included from your own config. kitty and Alacritty are in the compact selection, the rest under
  "Customize view".
- Export for the Linux desktop: GTK 3/4 (libadwaita color names, also read by adw-gtk3), Hyprland (variables for
  every color role plus window borders), Waybar (`@define-color` for every role) and fuzzel.
- Apply on Linux without your own scripts ("Built-in"): the desktop app detects kitty, Alacritty, foot, Ghostty,
  GTK 3/4, Hyprland, Waybar and fuzzel, writes `theme-studio.*` next to their config and adds one marked include
  line. Every change is backed up; "Undo" and "Reset to default" remove it again. If `wallthemes` is installed,
  your scripts stay the default – switch at the top of the Apply dialog. The built-in way does not set the
  wallpaper yet.

- User guide: new section "Apply on Linux → Built-in" (which file goes where, when it takes effect, Undo/Reset,
  troubleshooting); README lists the Linux exports and both apply ways.
- Flatpak draft: grants write access only to the config folders of the supported programs
  (`--filesystem=xdg-config/kitty` …), so the built-in way works in the sandbox without `flatpak-spawn`.

### Fixed
- A new notification could disappear too early because the previous one's timer cleared it.
- Web version and landing page show the real Theme Studio icon (four color dots) as favicon and logo. The
  landing page used to show a leftover logo from the project template; the web app had no favicon at all.
  Unused template placeholder images are gone.
- Option+1–6 on a Mac now switches sections (the browser reports `¡`, `™` … instead of the digit). Single-key
  shortcuts also work with Caps Lock on.
- Tablet and phone width: the image library below the content shows thumbnails in several columns (instead of one
  image at half the page width), the drop zone and the wallhaven button sit side by side on tablets, and short pages
  (e.g. a collection with one theme) no longer stretch the header bar – the library fills the remaining space.
- Windows mini desktop: the workspace pill shows plain numbers ("1 2 3") with the active one highlighted instead
  of "1 ▣▣" symbol glyphs with an underline, which looked busy at small sizes.
- Narrow windows (phones, ~390 px): the desktop preview in Color › Live preview scales down instead of being cut off
  on the right, and Preview › Desktop shows both desktops in full, one below the other (it was squeezed into a thin
  strip). The end-to-end test now fails if a desktop preview is clipped.
- Phones: the Preview view tabs stay on one line ("Palette & readability" is shortened to "Palette"), and the mini
  desktops in Preview › Desktop and Color › Live preview are a bit taller (4:3) with a readable minimum text size
  (~10 px instead of ~7 px).
- Apply dialogs: the Cancel/Close button was clipped, and on narrow windows the footer pushed the dialog sideways.
- Export → "Customize view" on wide windows: the options were squeezed to a sliver and covered by the export
  cards. They now get their own row and scroll inside it.

### Privacy
- The interface fonts (IBM Plex Sans/Mono) are now bundled with the app instead of being loaded from Google Fonts
  on every start – the app and the website no longer contact third-party servers when they open.
- Settings → General shows what stays on your device and what goes online (wallhaven search, Nerd Fonts from
  GitHub, update check).

### Changed
- Without a wallpaper, the bar above the preview is now just a hint on wide windows – the "Choose wallpaper"
  button already sits in the guide next to it. On narrow windows the bar keeps its button.

### Fixed
- Collection cards no longer end with a stray "·" when a theme has no monospace font set.
- No horizontal overflow on narrow windows; long variant names hyphenate instead of breaking mid-word.

### Development
- `pnpm verify` runs build, unit tests and Playwright UI tests in three window widths, with screenshots.
- `pnpm screenshots` creates consistent PNG screenshots and a GIF of all variants (English and German) from the
  sample wallpaper; README and the Flathub metainfo now use them (Flathub needs PNG/JPEG).
- `CHANGELOG.md`, a user guide (`docs/USER-GUIDE.md`) and `CONTRIBUTING.md`.
- Packaging for winget and Flathub prepared (not submitted yet): manifest generator
  `scripts/winget-manifest.mjs`, AppStream metadata and a Flatpak manifest draft – see `docs/DISTRIBUTION.md`.

## [0.5.5] – 2026-11-21

- Compact logo; the header no longer clips on smaller windows.

## [0.5.4] – 2026-11-21

- The step framing around the work areas is gone – each area stands on its own.

## [0.5.3] – 2026-11-21

- Decluttered interface: clearer labels, tidier menus, prompt chips, choose which exports are visible.

## [0.5.2] – 2026-11-20

- Improved theme editor on the desktop, export controls and settings.
- Shell and app detection runs in parallel (faster start of the apply dialog).

## [0.5.1] – 2026-11-13

- Control background services from the app; Linux options are hidden on Windows (0.5.0).
- Old `wintheme` leftovers are removed completely; blocked PowerShell installations are skipped.
- Prompt shows the full path instead of one-letter folders.
- Apply dialog: the footer with “Apply” stays visible.

## [0.4.1] – 2026-11-09

- No more page scrolling: every area fits the window (0.4.0).
- Fonts: pick with direct installation, empty by default, terminal-only preview.
- Every element moved to its place.

## [0.3.3] – 2026-11-09

- Sidebar shows images only, templates moved to Export, exports shown as cards.

## [0.3.2] – 2026-11-09

- Palette under the image, terminal shown as a window, calmer collection cards.

## [0.3.1] – 2026-11-09

- Design v2: calmer, tidier, consistent.

## [0.3.0] – 2026-11-09

- Runs in the background (Windows): tray icon, apply saved themes with one click.
- Recolor automatically when the Windows wallpaper changes.
- Obsidian (CSS snippet per vault) and Firefox (userChrome.css) are themed too.

## [0.2.2] – 2026-11-09

- ⋯ menu for rare actions, collapsible sidebar.
- Guided flow, empty state, preview toggle in the right place, narrow windows.

## [0.2.1] – 2026-11-09

- Windows: “Reset to default” removes everything Theme Studio ever changed (also for the dotfiles-windows setup).

## [0.2.0] – 2026-11-04

First public release.

- Themes from your own wallpapers: source colors exactly like matugen (compiled to WebAssembly), nine Material You
  variants side by side, fine-tuning, readability check, random theme, undo/redo.
- Desktop app (Tauri 2) for Windows and Linux with automatic updates, portable Windows `.exe`, web version.
- Apply on Windows natively from the app (no Python, no scripts): wallpaper, accent color, Windows Terminal,
  VS Code, PowerShell prompt, komorebi. Target system chosen on first start.
- Fonts and Nerd Fonts, prompt wizard (like `p10k configure`) with shell detection: PowerShell, Git Bash, bash,
  zsh, fish.
- Collection, app previews, share themes as links, many export formats.
- Interface in English and German; keyboard and screen reader support.
