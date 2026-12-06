# TODO für Jason

Punkte, die Geld, Accounts, Veröffentlichung, Rechtliches oder Produktentscheidungen betreffen.
Claude legt hier nur Vorschläge ab – entscheiden und erledigen tust du.

## 0. Release-Notes aus CHANGELOG.md in release.yml einbauen (5 Minuten)

Claudes Token darf keine Workflow-Dateien pushen. README/CONTRIBUTING beschreiben schon, dass die Release-Notes
aus `CHANGELOG.md` kommen – das stimmt erst mit dieser Änderung an `.github/workflows/release.yml`
(Patch speichern und `git apply` ausführen, oder von Hand übernehmen):

```diff
diff --git a/.github/workflows/release.yml b/.github/workflows/release.yml
index df23a9b..b64cac4 100644
--- a/.github/workflows/release.yml
+++ b/.github/workflows/release.yml
@@ -2,6 +2,7 @@
 # baut Windows (NSIS) und Linux (AppImage/deb), signiert die Updates und veröffentlicht ein Release
 # mit latest.json – daraus holt die installierte App ihre Updates.
 # Braucht das Repository-Geheimnis TAURI_SIGNING_PRIVATE_KEY (privater Schlüssel aus ~/.tauri/theme-studio.key).
+# Release-Notes kommen aus CHANGELOG.md (Abschnitt „## [x.y.z]“) – vor dem Taggen dort eintragen.
 name: release
 
 on:
@@ -41,6 +42,16 @@ jobs:
         with:
           workspaces: src-tauri
       - run: pnpm install --frozen-lockfile
+      # Release-Notes = Abschnitt dieser Version aus CHANGELOG.md (bricht ab, wenn er fehlt)
+      - name: Release-Notes aus CHANGELOG.md
+        id: notes
+        shell: bash
+        run: |
+          {
+            echo "body<<CHANGELOG_EOF"
+            node scripts/changelog.mjs "$GITHUB_REF_NAME"
+            echo "CHANGELOG_EOF"
+          } >> "$GITHUB_OUTPUT"
       - uses: tauri-apps/tauri-action@v0
         env:
           GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
@@ -50,6 +61,9 @@ jobs:
           tagName: ${{ github.ref_name }}
           releaseName: Theme Studio ${{ github.ref_name }}
           releaseBody: |
+            ${{ steps.notes.outputs.body }}
+
+            ---
             Windows: `Theme Studio_*_x64-setup.exe` (aktualisiert sich selbst) oder `…-portable.exe` (ohne Installation).
             Im Browser: https://a11myt.github.io/theme-studio/
             Linux: AppImage (aktualisiert sich selbst) oder .deb.
```

- [ ] Patch übernehmen und committen
- [ ] Optional: Claudes Token den `workflow`-Scope geben, dann geht so etwas künftig direkt im PR

## 1. Preismodell entscheiden

Heute: MIT-Lizenz, alles kostenlos, kein Konto. Optionen:

| Option | Aufwand | Passt zu … | Haken |
|---|---|---|---|
| **A. Kostenlos, Open Source** (wie jetzt) | keiner | Reichweite, r/unixporn, Dotfiles-Szene | kein Einkommen |
| **B. Kostenlos + Spenden** (GitHub Sponsors, Ko-fi) | gering: Account, `FUNDING.yml`, Link in „Über“ | Szene erwartet das, keine Funktionssperren | wenig Ertrag; Sponsors braucht Steuer-/Bankdaten |
| **C. Bezahlversion im Store** (z. B. Microsoft Store, Quellcode bleibt MIT) | mittel: Store-Account, Listing, Support | Komfort-Käufer unter Windows (Store-Updates, signiert) | MIT erlaubt jedem, kostenlose Builds zu verteilen |
| **D. Open Core** (Basis frei, z. B. Hintergrunddienst/Auto-Einfärben bezahlt) | hoch: Lizenzprüfung, zweite Lizenz | – | widerspricht „kein Konto, alles lokal“ |

**Vorschlag von Claude:** B jetzt (kostet nichts, passt zur Positionierung), C später prüfen, wenn
winget-/Download-Zahlen zeigen, dass es Windows-Nutzer außerhalb der Dotfiles-Szene gibt. Keine Preise festgelegt.

- [ ] Entscheidung A / B / C / D
- [ ] Bei B: GitHub Sponsors oder Ko-fi einrichten → dann kann Claude `.github/FUNDING.yml` und einen Link in der App ergänzen

## 2. Windows-Code-Signing / SmartScreen

Heute ist der Installer unsigniert → Windows SmartScreen zeigt „Der Computer wurde durch Windows geschützt“,
Nutzer müssen „Weitere Informationen → Trotzdem ausführen“ klicken. (Die Tauri-Update-Signatur ist etwas anderes –
die gibt es schon.) Optionen:

| Option | Kosten (grob, selbst prüfen) | Anmerkung |
|---|---|---|
| Nichts tun | 0 | Hinweis in README/Release-Notes; schreckt Gelegenheitsnutzer ab |
| **Azure Trusted Signing** | Monatsabo | günstigste Variante mit sofortiger SmartScreen-Reputation; Identitätsprüfung nötig, Verfügbarkeit für Einzelpersonen in DE prüfen |
| OV-Zertifikat (Hardware-Token/Cloud-HSM) | jährlich | Reputation baut sich erst mit Downloads auf |
| EV-Zertifikat | jährlich, teurer | sofortige Reputation; meist nur für Firmen |
| **SignPath Foundation** (kostenlos für Open Source) | 0 | Antrag nötig, Signatur im CI über deren Dienst |
| Microsoft Store | Store-Account | Store signiert selbst – umgeht das Problem für Store-Nutzer |

**Vorschlag:** zuerst SignPath Foundation beantragen (kostenlos, OSS); falls abgelehnt Azure Trusted Signing.
Sobald entschieden, kann Claude den Signier-Schritt in `release.yml` einbauen.

- [ ] Weg wählen und Account/Zertifikat beantragen
- [ ] Secrets im Repo hinterlegen (Claude baut dann den CI-Schritt)

## 3. Distribution: winget und Flathub

Beides braucht Accounts bzw. einen Pull Request in fremde Repos unter deinem Namen.

**Vorbereitet (dieser PR):** Manifeste und Anleitung liegen im Repo – siehe `docs/DISTRIBUTION.md`.
Eingereicht ist nichts; dafür brauchst du deinen Account.

- [ ] **Paket-IDs bestätigen**: winget `A11myt.ThemeStudio`, Flathub `io.github.a11myt.ThemeStudio`
      (stehen so in `packaging/` – bei Änderung sag Claude Bescheid, die Tests prüfen die ID überall).
- [ ] **winget**: Manifeste für 0.5.5 liegen fertig unter `packaging/winget/manifests/a/A11myt/ThemeStudio/0.5.5/`
      (gegen das offizielle Schema geprüft, SHA256 vom echten Release-Installer). Auf Windows
      `winget validate --manifest …` und `winget install --manifest …` testen, dann per `wingetcreate submit <ordner>`
      als PR an `microsoft/winget-pkgs`. Danach könnte ein CI-Schritt neue Versionen automatisch einreichen
      (`wingetcreate update … --submit`, braucht ein GitHub-Token mit Rechten auf deinen Fork).
- [ ] **Flathub**: Entwurf in `packaging/flatpak/` (metainfo, .desktop, Manifest, packt das .deb neu) ist **ungebaut** –
      auf einem Rechner mit `flatpak-builder` einmal bauen und starten (Befehle in `docs/DISTRIBUTION.md`).
      Offen vor dem Antrag: Runtime mit webkit2gtk-4.1, evtl. Bau aus Quellcode. Linux-Anwenden in der Sandbox:
      der eingebaute Weg (Urlaubs-PR #7) braucht nur `--filesystem=xdg-config/<programm>` (steht schon im Manifest),
      kein `flatpak-spawn`; beim Testbau prüfen, ob Erkennung und Rückgängig damit gehen.
- [ ] **AUR** (`theme-studio-bin`): `PKGBUILD` und `.SRCINFO` für 0.5.5 liegen unter `packaging/aur/` (packt das
      Release-`.deb` um, SHA256 vom echten Release; `package()` auf der claude-box simuliert, `makepkg` gibt es
      hier nicht). Auf Arch einmal `cd packaging/aur && makepkg -si` und `namcap PKGBUILD *.pkg.tar.zst`, dann mit
      AUR-Account + SSH-Schlüssel `git clone ssh://aur@aur.archlinux.org/theme-studio-bin.git`, beide Dateien
      hineinkopieren und pushen. Paketname bestätigen (Tests prüfen ihn).

## 4. Produktentscheidung: Linux-Anwenden

Linux-Anwenden setzt eigene Skripte `wallthemes` + `fontgen` voraus (Schnittstelle jetzt in
`docs/USER-GUIDE.md` dokumentiert, mit matugen-Beispiel). Für Nutzer ohne deine Dotfiles ist das eine Hürde.

- [ ] Entscheiden: (a) so lassen und nur dokumentieren, (b) Beispielskripte im Repo mitliefern und in der App
      anbieten, sie nach `~/.local/bin` zu legen, oder (c) eingebautes Anwenden für verbreitete Ziele
      (GTK/gsettings, kitty/alacritty/foot, Hyprland/swww) ohne Fremdskripte
- [ ] **Stand (Urlaubs-PR `claude/urlaub-20261204`)**: Claude hat (c) als *zusätzlichen* Weg „Eingebaut“ umgesetzt
      (kitty, Alacritty, foot, Ghostty, GTK 3/4, Hyprland, Waybar, fuzzel; ohne Wallpaper). Deine Skripte bleiben
      Standard, wenn `wallthemes` da ist. Bitte bestätigen oder anders entscheiden – Fragen dazu in `URLAUB.md`.

## 5. Rechtliches (zum Prüfen, keine Rechtsberatung)

- [ ] Webversion auf GitHub Pages: braucht sie ein Impressum/eine Datenschutzerklärung? (GitHub sieht IP-Adressen.)
      Google Fonts wird seit diesem PR nicht mehr geladen – das war in der EU der heikelste Punkt.
- [ ] wallhaven-Nutzung: API-Bedingungen von wallhaven.cc einmal lesen (Bilder werden nur auf Nutzerwunsch geladen).
- [ ] Die neue Landingpage `/theme-studio/about/` gilt als öffentliche Webseite – gleiche Impressums-Frage wie oben.

## 6. Landingpage und Instagram (Entwurf, nichts veröffentlicht)

Die Landingpage geht mit dem nächsten Merge auf `main` automatisch live (Pages-Workflow baut `dist/` inkl.
`dist/about/`). Wenn du das noch nicht willst: PR erst später mergen.

- [ ] Texte auf `landing/index.html` durchsehen (Positionierung „Desktop-Themes aus deinen eigenen Wallpapern“)
- [ ] Entscheiden: soll `https://a11myt.github.io/theme-studio/` selbst die Landingpage zeigen (App dann unter
      `/app/`)? Das bricht bestehende geteilte Theme-Links, darum bisher nur `/about/`.
- [ ] Instagram: ob/welcher Account – Plan als Entwurf in `docs/marketing/instagram-2-wochen.md`; die mit 🎥
      markierten Aufnahmen echter Desktops kann nur jemand mit Windows/Hyprland machen.
