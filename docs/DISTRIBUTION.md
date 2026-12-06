# Distribution: winget, Flathub and AUR

Theme Studio ships through GitHub Releases today. This page describes how to get it into **winget** (Windows) and
**Flathub** (Linux). Everything in `packaging/` is prepared and checked by `pnpm test`, but **nothing has been
submitted** – both stores need an account and a pull request under the maintainer's name (see `TODO-Jason.md`, point 3).

| | winget | Flathub |
|---|---|---|
| Files | `packaging/winget/manifests/a/A11myt/ThemeStudio/<version>/` | `packaging/flatpak/` |
| Package ID | `A11myt.ThemeStudio` (proposal) | `io.github.a11myt.ThemeStudio` (proposal) |
| Source | NSIS installer from the release (`Theme.Studio_<v>_x64-setup.exe`) | `.deb` from the release, repackaged |
| State | manifests for 0.5.5, validated against the official 1.9.0 JSON schemas | draft, **not built yet** (no `flatpak-builder` on the build box) |
| Updates | installer updates itself; winget sees new versions once a new manifest is merged | Flathub builds each new version; the in-app updater is AppImage-only |

## winget

The generator writes the three manifest files (version, installer, default locale) for one version:

```bash
# SHA256 from the downloaded installer …
gh release download v0.5.5 -p 'Theme.Studio_0.5.5_x64-setup.exe'
node scripts/winget-manifest.mjs 0.5.5 --file Theme.Studio_0.5.5_x64-setup.exe
# … or pass it directly
node scripts/winget-manifest.mjs 0.5.5 --sha256 89E3E28E…
```

Output: `packaging/winget/manifests/a/A11myt/ThemeStudio/0.5.5/`. To submit (on Windows):

```powershell
winget validate --manifest packaging\winget\manifests\a\A11myt\ThemeStudio\0.5.5
winget install --manifest packaging\winget\manifests\a\A11myt\ThemeStudio\0.5.5   # local test install
```

Then fork `microsoft/winget-pkgs`, copy the folder to the same path there and open a pull request – or let
`wingetcreate submit <folder>` do that. Later versions: `wingetcreate update A11myt.ThemeStudio --version <v>
--urls <installer-url> --submit` (could run in `release.yml` with a token that may push to the fork).

Notes on the manifest:

- `Scope: user` – the Tauri NSIS installer installs per user without admin rights (default `installMode`).
- `Microsoft.EdgeWebView2Runtime` is a dependency; Windows 11 already has it.
- The portable `.exe` is not in winget (winget prefers installers; a `portable` entry would be a second package).
- Unsigned installers are accepted by winget, but SmartScreen still warns when the installer starts
  (`TODO-Jason.md`, point 2).

## Flathub

`packaging/flatpak/` contains:

- `io.github.a11myt.ThemeStudio.metainfo.xml` – AppStream metadata (name, description, screenshots, releases).
  Shown by GNOME Software/KDE Discover as well.
- `io.github.a11myt.ThemeStudio.desktop` – start menu entry with the Flatpak app ID as icon name.
- `io.github.a11myt.ThemeStudio.yml` – Flatpak manifest that unpacks the release `.deb` (binary, icons) into `/app`.

Build and test locally (needs `flatpak-builder` and the GNOME runtime/SDK):

```bash
cd packaging/flatpak
flatpak-builder --user --install --force-clean build io.github.a11myt.ThemeStudio.yml
flatpak run io.github.a11myt.ThemeStudio
flatpak run --command=flatpak-builder-lint org.flatpak.Builder manifest io.github.a11myt.ThemeStudio.yml
flatpak run --command=flatpak-builder-lint org.flatpak.Builder appstream io.github.a11myt.ThemeStudio.metainfo.xml
```

Open points before submitting:

1. **Runtime** – Tauri 2 needs `webkit2gtk-4.1`. Check that the chosen `org.gnome.Platform` version still
   contains it; otherwise WebKitGTK has to be built as an extra module (long build).
2. **Screenshots** – done: PNGs in `docs/screenshots/en/` (`pnpm screenshots`), linked in the metainfo. Note: the URLs point to `main`, so they only resolve once this is merged.
3. **Linux apply** – the built-in way (see the [user guide](USER-GUIDE.md#built-in-no-scripts-needed)) only writes
   into the config folders of the supported programs. The manifest grants exactly those
   (`--filesystem=xdg-config/kitty`, `…/alacritty`, `…/foot`, `…/ghostty`, `…/gtk-3.0`, `…/gtk-4.0`, `…/hypr`,
   `…/waybar`, `…/fuzzel`); backups go to the app's own data folder (`~/.var/app/…`). Not available in the
   Flatpak, on purpose:
   - **own scripts** (`wallthemes`/`fontgen`) – would need `flatpak-spawn --host` plus
     `--talk-name=org.freedesktop.Flatpak`, which Flathub reviewers question. In the sandbox `wallthemes` is not
     found, so the dialog starts with "Built-in".
   - **prompt hooks** in `~/.zshrc`/`~/.bashrc`/fish – would need `--filesystem=home`. The prompt can still be
     exported.
   Still to check on a real Flatpak build: that the found/not-found detection and Undo work through these
   permissions (`TODO-Jason.md`, point 3).
4. **Source build** – Flathub accepts repackaged binaries for some apps but prefers builds from source. A source
   build needs offline sources for Cargo and pnpm (`flatpak-builder-tools`) and is a bigger step.
5. **Verified app ID** – `io.github.a11myt.*` is verified on Flathub through the GitHub account.

## AUR (Arch Linux)

`packaging/aur/` contains `PKGBUILD` and `.SRCINFO` for **`theme-studio-bin`**. The package repackages the release
`.deb` (binary, icons, `.desktop` file) and installs `LICENSE`. Dependencies: `webkit2gtk-4.1`, `gtk3` – the
`.deb`'s `libappindicator3-1` is left out because the tray icon only exists on Windows. In-app updates are
Windows-only anyway, so Arch users update through their AUR helper.

```bash
# generate for a release (SHA256 from the downloaded .deb or passed directly)
gh release download v0.5.5 -p 'Theme.Studio_0.5.5_amd64.deb'
node scripts/aur-pkgbuild.mjs 0.5.5 --file Theme.Studio_0.5.5_amd64.deb

# test on Arch
cd packaging/aur && makepkg -si && namcap PKGBUILD theme-studio-bin-*.pkg.tar.zst
```

Submitting needs an AUR account with an SSH key: clone `ssh://aur@aur.archlinux.org/theme-studio-bin.git`, copy
both files in, commit, push (`TODO-Jason.md`, point 3). `pnpm test` checks that the checked-in files match the
generator, the newest `CHANGELOG.md` version and the `.deb` checksum in the Flatpak manifest.

## Per release

1. Add a `<release version="x.y.z" date="YYYY-MM-DD">` at the top of `<releases>` in the metainfo file
   (`pnpm test` fails until it matches the newest version in `CHANGELOG.md`).
2. After the GitHub release exists: update URL and `sha256` of the `.deb` in the Flatpak manifest, and run
   `node scripts/winget-manifest.mjs <v> --file <setup.exe>` for winget and
   `node scripts/aur-pkgbuild.mjs <v> --file <.deb>` for the AUR.
