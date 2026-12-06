# Contributing to Theme Studio

Thanks for helping! Bug reports, ideas and pull requests are welcome – please open an
[issue](https://github.com/A11myt/theme-studio/issues) first for bigger changes so we can agree on the direction.

## Setup

```bash
pnpm install
pnpm dev          # web version → http://localhost:5173 (proxies wallhaven)
pnpm app          # desktop app (Tauri 2, needs Rust; on Linux webkit2gtk-4.1, libappindicator-gtk3, librsvg)
```

## Before you open a pull request

```bash
pnpm verify       # = pnpm build (tsc + vite) && pnpm test (vitest) && pnpm e2e (Playwright)
```

- `pnpm e2e` serves the **built** app (`vite preview`) and checks it in four widths (1440, 1280, 768, 390 px).
  It fails on any console error and on horizontal overflow. Screenshots land in `e2e/screenshots/<width>/` –
  look at them after UI changes. First run: `npx playwright install chromium`.
- Rust parts (desktop app): `cd src-tauri && cargo test`.
- README/store images: `pnpm build && pnpm screenshots` (English) and `pnpm screenshots -- --lang de` write
  `docs/screenshots/<lang>/{color,preview,export,collection}.png` and `variants.gif` (the landing page
  `landing/index.html` reuses `variants.gif`, `preview.png` and `collection.png`; web builds copy it to `dist/about/`), always with the locally
  generated sample wallpaper. Regenerate them after visible UI changes; the GIF needs ImageMagick (`convert`).
- Add a line to `CHANGELOG.md` under `## [Unreleased]` for anything users notice.
- Visible text goes through `t("…")`. **The German text is the key**; add the English translation to
  `src/lib/i18n.en.ts` – `test/i18n.test.ts` fails if one is missing.

## Architecture

```
src/
  main.tsx, App.tsx      entry, header, tab layout
  useStudio.ts           all state and actions (images, themes, fonts, prompt, undo/redo, settings)
  panes/                 one file per tab: Farbe (color), Schrift (fonts), Terminal, Vorschau (preview),
                         Export, Sammlung (collection)
  components/            dialogs and building blocks (ApplyDialog, PromptWizard, Desktop mini preview …)
  lib/
    color.ts             palettes from a source color (Material Color Utilities), 9 variants, overrides
    contrast.ts          WCAG readability check
    ansi.ts              16 terminal colors harmonized to the theme
    exporters.ts         all export formats + custom templates ({{colors.<role>.<variant>.<format>}})
    prompt.ts            prompt wizard → oh-my-posh / powerlevel10k
    shells.ts, linuxShells.ts   shell + framework detection and hooking in the prompt
    share.ts             theme links (#t=… in the URL, never sent to a server)
    store.ts             IndexedDB: images, saved themes, templates – all local
    platform.ts          browser vs. Tauri (isTauri), network, files, updater
    i18n.ts, i18n.en.ts  translation (German key → English)
    windows/             native Windows apply: registry/files via the Tauri bridge, undo, reset, services
  wasm/                  prebuilt color module (do not edit – generated from color-wasm/)
color-wasm/              source colors from images, exactly like matugen (Rust → WebAssembly);
                         vendored material-colors in vendor/ (one change: no timing calls under wasm)
src-tauri/src/
  lib.rs                 Tauri setup and command registration
  apply.rs               Linux apply: calls wallthemes + fontgen (validated args, no shell)
  winapply.rs            Windows building blocks (backups in %APPDATA%\theme-studio\backups)
  background.rs          tray icon, recolor on wallpaper change (Windows), autostart
  nerdfonts.rs, files.rs Nerd Font download/install, wallhaven download
e2e/                     Playwright UI tests (web version)
test/                    vitest unit tests (colors match matugen, exporters, prompt, i18n, changelog …)
```

### Principles

- **Local first.** Nothing leaves the machine unless the user triggers it (wallhaven, Nerd Fonts) or it is the
  update check. No third-party fonts, scripts or analytics – the e2e test checks the web version loads nothing
  from other servers.
- **Web and desktop from one codebase.** Desktop-only features are gated with `isTauri`; the web version must
  still work and must not show them.
- **Apply is reversible.** Windows changes are backed up before they happen; undo and reset must keep working.
- **Accessible.** Keyboard reachable, labelled controls, focus handling in dialogs, WCAG contrast.

## Releases (maintainer)

1. Bump the version in `package.json` **and** `src-tauri/tauri.conf.json`.
2. Rename `## [Unreleased]` in `CHANGELOG.md` to `## [x.y.z] – YYYY-MM-DD` and add the same version as a
   `<release>` to `packaging/flatpak/io.github.a11myt.ThemeStudio.metainfo.xml` (`pnpm test` checks both).
3. `git tag vx.y.z && git push --tags` – `release.yml` builds, signs and publishes; the release notes come from
   the changelog section (`scripts/changelog.mjs`).
4. Optional, once winget/Flathub are live: new manifests per [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md#per-release).
