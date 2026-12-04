# TODO für Jason

Punkte, die Geld, Accounts, Veröffentlichung, Rechtliches oder Produktentscheidungen betreffen.
Claude legt hier nur Vorschläge ab – entscheiden und erledigen tust du.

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

- [ ] **winget**: Manifest per `wingetcreate new <Installer-URL>` erzeugen und als PR an
      `microsoft/winget-pkgs` schicken (Paket-ID z. B. `A11myt.ThemeStudio`). Danach könnte ein CI-Schritt
      neue Versionen automatisch einreichen (`wingetcreate update … --submit`, braucht ein GitHub-Token mit
      Rechten auf deinen Fork) – Claude kann das vorbereiten, wenn du es willst.
- [ ] **Flathub**: braucht eine App-ID (z. B. `io.github.a11myt.ThemeStudio`), AppStream-Metadaten mit
      Screenshots und einen Antrag bei Flathub. Achtung: „Anwenden unter Linux“ ruft `wallthemes`/`fontgen`
      im Benutzer-`PATH` auf – in der Flatpak-Sandbox geht das nur mit `flatpak-spawn --host` und
      `--talk-name=org.freedesktop.Flatpak`, was Flathub-Reviewer kritisch sehen. Erst entscheiden, ob
      Linux-Anwenden im Flatpak überhaupt gehen soll (siehe 4.).
- [ ] Alternativ/zusätzlich: AUR-Paket (`theme-studio-bin`) – braucht einen AUR-Account.

## 4. Produktentscheidung: Linux-Anwenden

Linux-Anwenden setzt eigene Skripte `wallthemes` + `fontgen` voraus (Schnittstelle jetzt in
`docs/USER-GUIDE.md` dokumentiert, mit matugen-Beispiel). Für Nutzer ohne deine Dotfiles ist das eine Hürde.

- [ ] Entscheiden: (a) so lassen und nur dokumentieren, (b) Beispielskripte im Repo mitliefern und in der App
      anbieten, sie nach `~/.local/bin` zu legen, oder (c) eingebautes Anwenden für verbreitete Ziele
      (GTK/gsettings, kitty/alacritty/foot, Hyprland/swww) ohne Fremdskripte

## 5. Rechtliches (zum Prüfen, keine Rechtsberatung)

- [ ] Webversion auf GitHub Pages: braucht sie ein Impressum/eine Datenschutzerklärung? (GitHub sieht IP-Adressen.)
      Google Fonts wird seit diesem PR nicht mehr geladen – das war in der EU der heikelste Punkt.
- [ ] wallhaven-Nutzung: API-Bedingungen von wallhaven.cc einmal lesen (Bilder werden nur auf Nutzerwunsch geladen).
