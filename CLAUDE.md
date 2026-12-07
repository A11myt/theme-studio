# theme-studio – Hinweise für Claude

Aufbau, Befehle und Features: siehe `README.md` (bzw. `README.de.md`).

## Verify (Linux/claude-box)

Vor jedem PR ausführen:

```bash
pnpm install
pnpm verify        # = pnpm build (tsc + vite) && pnpm test (vitest) && pnpm e2e (Playwright)
```

`pnpm e2e` startet selbst `vite preview` auf Port 4173 (baut **nicht** – nach Code-Änderungen erst `pnpm build`)
und prüft die Web-Version in Chromium in vier Breiten: `desktop-1440`, `laptop-1280`, `tablet-768` (Touch, aber Desktop-Scrollbalken), `narrow-390`.

- Tests: `e2e/studio.spec.ts` – App lädt ohne Konsolenfehler, Beispielbild (`test/fixtures/sample.png`) laden,
  Farbthema/Varianten, Schrift/Terminal/Vorschau/Export, Download, Speichern in die Sammlung.
  Jeder Konsolenfehler und jedes horizontale Überlaufen (Seite breiter als das Fenster) lässt den Test scheitern.
  Ebenso eine abgeschnittene große Desktop-Vorschau (`.desk-large` von einem Elternelement geclippt oder Leiste/
  Fenster ragen rechts heraus) – siehe `clippedDesks()` in `e2e/studio.spec.ts`.
- `e2e/landing.spec.ts` prüft die Landingpage `/about/` (`landing/index.html`, per Plugin in `vite.config.ts` nur im
  Web-Build; bei gesetztem `TAURI_ENV_PLATFORM` fehlt sie): Sprache de/en, alle Bilder geladen, kein Überlaufen.
- `test/docs.test.ts` (vitest) prüft relative Links/#Anker in README, CONTRIBUTING, CHANGELOG, `docs/` und alle
  Ziele der Landingpage (Bilder, `../`, Open-Graph-Adresse, Handbuch-Links auf github.com/…/blob/main/…, auch die
  deutschen aus dem Sprach-Skript). Neue Landing-Dateien in `landingAssets()` in `vite.config.ts` eintragen.
- Tauri-Teile („Anwenden“, Nerd Fonts, Shell-Erkennung) sind in der Web-Version per `isTauri` aus – der Test
  prüft nur, dass sie dort nicht erscheinen. Desktop-App selbst wird nicht getestet.
- **Screenshots ansehen:** `e2e/screenshots/<breite>/NN-<ansicht>.png` (nicht im Repo). Nach UI-Änderungen
  mit dem Read-Tool durchsehen: Clipping, Überlappungen, abgeschnittener Text, Umbrüche mitten im Wort.
  - Breit (≥ 901 px) hat die App ein festes Layout mit inneren Scrollbereichen → Screenshot = Fensterhöhe.
  - Schmal ist es eine lange Seite; die feste untere Tab-Leiste erscheint im Ganzseiten-Screenshot mitten im
    Bild – das ist ein Artefakt des Screenshots, kein Layout-Fehler.
- Einzelne Breite/Test: `pnpm e2e --project narrow-390 -g Export`. Bei Fehlern: Trace unter `e2e/.results/`.
- Playwright ist auf `1.65.2` gepinnt (passt zum Chromium in `~/.cache/ms-playwright`); bei einem Update
  `npx playwright install chromium` nötig.
