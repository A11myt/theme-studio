import { test as base, expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { unzipSync } from "fflate";

// Kernabläufe der Web-Version (ohne Tauri): laden, Bild wählen, Farbthema, Vorschau, Export.
// Jeder Test sammelt Konsolenfehler und scheitert, wenn welche auftreten.

const here = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.join(here, "..", "test", "fixtures", "sample.png");
const SHOTS = path.join(here, "screenshots");

const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    await use(errors);
    expect(errors, "Konsolenfehler").toEqual([]);
  },
});

/** Ganzseitiger Screenshot nach e2e/screenshots/<projekt>/<name>.png – plus Prüfung auf horizontales Überlaufen. */
async function shot(page: Page, name: string) {
  const dir = path.join(SHOTS, test.info().project.name);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true, animations: "disabled" });
  const width = test.info().project.use.viewport!.width;
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect.soft(scrollWidth, `${name}: Seite breiter als das Fenster (horizontales Scrollen)`).toBeLessThanOrEqual(width);
  expect.soft(await clippedDesks(page), `${name}: Desktop-Vorschau abgeschnitten`).toEqual([]);
}

/**
 * Große Mini-Desktops (Live-Vorschau, Vorschau › Desktop) müssen ganz zu sehen sein: nicht von einem
 * Elternelement mit overflow abgeschnitten, und Leiste/Fenster ragen nicht über den Desktop hinaus.
 */
async function clippedDesks(page: Page) {
  return page.locator(".desk-large").evaluateAll((desks) => {
    const problems: string[] = [];
    const tol = 1;
    for (const desk of desks as HTMLElement[]) {
      const r = desk.getBoundingClientRect();
      if (!r.width || !r.height) continue;                       // versteckte Ansicht
      const label = desk.getAttribute("aria-label") ?? "desk";
      for (let el = desk.parentElement; el && el !== document.body; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
        const p = el.getBoundingClientRect();
        if (r.left < p.left - tol || r.right > p.right + tol || r.top < p.top - tol || r.bottom > p.bottom + tol)
          problems.push(`${label}: von .${el.className.split(" ")[0]} abgeschnitten (${Math.round(r.width)}×${Math.round(r.height)} in ${Math.round(p.width)}×${Math.round(p.height)})`);
      }
      for (const part of desk.querySelectorAll<HTMLElement>(".bar > .pill, .tiles > .win")) {
        const q = part.getBoundingClientRect();
        if (q.width && q.right > r.right + tol) problems.push(`${label}: „${part.textContent?.trim().slice(0, 20)}“ ragt ${Math.round(q.right - r.right)} px rechts heraus`);
      }
    }
    return problems;
  });
}

/** Beispielbild laden – über „Bild wählen …“ (breit) bzw. die Bildbibliothek (schmal, dort standardmäßig offen). */
async function loadSample(page: Page) {
  const accentBefore = await accent(page);
  const notice = page.locator(".stage-notice");
  if (await notice.isVisible()) {
    await expect(notice).toContainText("Noch kein Wallpaper");
    await notice.locator("input[type=file]").setInputFiles(SAMPLE);
    await expect(notice).toBeHidden();
  } else {
    await expect(page.locator(".library")).toContainText("Noch keine Bilder");
    await page.locator(".library input[type=file]").setInputFiles(SAMPLE);
  }
  await expect(page.getByRole("textbox", { name: "Name des Themes" })).toHaveValue("sample");
  await expect.poll(() => accent(page)).not.toBe(accentBefore);
}

const accent = (page: Page) => page.locator(".app").evaluate((el) => getComputedStyle(el).getPropertyValue("--accent").trim());

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("tablist", { name: "Bereiche" })).toBeVisible();
});

test("App lädt ohne Konsolenfehler, ohne Tauri-Teile", async ({ page, errors }) => {
  await expect(page.getByRole("tab", { name: /Farbe/ })).toHaveAttribute("aria-selected", "true");
  // „Anwenden“ (System ändern) gibt es nur in der Desktop-App
  await expect(page.locator("header").getByRole("button", { name: "Anwenden" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Speichern" })).toBeVisible();
  await shot(page, "01-start");
  void errors;
});

test("Leerer Start zeigt die Anleitung, das Beispielbild erzeugt ein Thema", async ({ page, errors }) => {
  const guide = page.getByRole("region", { name: "So entsteht dein Theme" });
  await expect(guide).toBeVisible();
  await expect(guide.getByRole("listitem")).toHaveCount(3);
  await guide.scrollIntoViewIfNeeded();
  await shot(page, "01b-anleitung");
  const accentBefore = await accent(page);
  await guide.getByRole("button", { name: "Mit Beispielbild ausprobieren" }).click();
  await expect(page.getByRole("textbox", { name: "Name des Themes" })).toHaveValue("beispiel");
  await expect.poll(() => accent(page)).not.toBe(accentBefore);
  await expect(guide).toBeHidden();
  await expect(page.getByRole("button", { name: /^Ausgangsfarbe 1/ })).toBeVisible();
  await shot(page, "01c-beispielbild");
  void errors;
});

test("Beispielbild erzeugt ein Farbthema", async ({ page, errors }) => {
  await loadSample(page);
  // Bild taucht in der Bibliothek auf (auf schmalen Breiten ist sie standardmäßig offen)
  const lib = page.getByRole("button", { name: "Bildbibliothek" });
  if ((await lib.getAttribute("aria-pressed")) !== "true") await lib.click();
  await expect(page.getByRole("button", { name: "Bild sample.png auswählen" })).toHaveAttribute("aria-pressed", "true");
  await shot(page, "02-farbe-mit-bild");

  // Variante wechseln ändert das Thema (schmal: erst auf „Live-Vorschau“ umschalten)
  const live = page.getByRole("button", { name: "Live-Vorschau" }).or(page.getByRole("tab", { name: "Live-Vorschau" }));
  if (await live.isVisible()) {
    await live.click();
    await shot(page, "02b-farbe-live-vorschau");
  }
  const variants = page.getByRole("radiogroup", { name: /Varianten/ }).getByRole("radio");
  await expect(variants).toHaveCount(9);
  const before = await accent(page);
  const target = (await variants.nth(0).getAttribute("aria-checked")) === "true" ? variants.nth(5) : variants.nth(0);
  await target.click();
  await expect(target).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => accent(page)).not.toBe(before);
  void errors;
});

test("Niedriger Kontrast warnt direkt am Regler", async ({ page, errors }) => {
  const slider = page.getByRole("slider", { name: "Kontrast" });
  const warn = page.locator("#contrast-warn");
  await expect(warn).toHaveCount(0);
  await slider.fill("-1");
  await expect(warn).toContainText("schlecht lesbar");
  await expect(warn).toContainText("Kommentare / Linien");
  await expect(slider).toHaveAttribute("aria-describedby", "contrast-warn");
  await warn.scrollIntoViewIfNeeded();
  await shot(page, "02c-kontrast-warnung");
  await slider.fill("0");
  await expect(warn).toHaveCount(0);
  void errors;
});

test("Hell + dunkel als Paar: beide Hälften im Bereich Farbe, Vorschau nebeneinander, Bezeichnung überall", async ({ page, errors }) => {
  await loadSample(page);
  const pair = page.getByRole("checkbox", { name: /Hell \+ dunkel als Paar/ });
  await pair.check();
  const peek = page.locator(".pair-peek .pair-half");
  await expect(peek).toHaveCount(2);
  await expect(page.getByRole("button", { name: /Dunkel.*Standard/ })).toHaveAttribute("aria-pressed", "true");
  await peek.first().scrollIntoViewIfNeeded();
  await shot(page, "02d-farbe-paar");
  await page.getByRole("tab", { name: /Vorschau/ }).click();
  const tabs = page.getByRole("tablist", { name: "Ansicht" });
  if (await tabs.isVisible()) await tabs.getByRole("tab", { name: "Desktop" }).click();
  await expect(page.getByRole("checkbox", { name: "Hell und dunkel nebeneinander" })).toBeChecked();
  await expect(page.locator(".stage-title")).toContainText("hell + dunkel");

  // Export: Hinweis + Dateien mit Umschaltung (kitty-Autodateien, Windows Terminal mit beiden Schemata)
  await page.getByRole("tab", { name: /Export/ }).click();
  await expect(page.locator(".pair-note")).toContainText("wechseln mit dem System");
  await expect(page.locator(".export-pane .summary")).toContainText("hell + dunkel");
  const files = page.locator(".files > li");
  await expect(files.filter({ hasText: "Windows Terminal (hell + dunkel)" })).toBeVisible();
  await page.getByRole("group", { name: "Dateien filtern" }).getByRole("button", { name: "Linux" }).click();
  await expect(files.filter({ hasText: "kitty: dunkel (automatisch)" })).toBeVisible();
  const dl = page.waitForEvent("download");
  await files.filter({ hasText: "kitty: hell (automatisch)" }).getByRole("button", { name: "Speichern" }).click();
  expect((await dl).suggestedFilename()).toBe("light-theme.auto.conf");
  await shot(page, "08e-export-paar");
  // Sammlung: Karte diagonal geteilt (beide Hälften) und zwei Farbstreifen
  await page.locator("header").getByRole("button", { name: "Speichern" }).click();
  await page.getByRole("tab", { name: /Sammlung/ }).click();
  const card = page.locator(".theme-card").filter({ hasText: "sample" });
  await expect(card.locator(".tc-pair .desk")).toHaveCount(2);
  await expect(card.locator(".tc-strips .strip")).toHaveCount(2);
  await expect(card).toContainText("hell + dunkel");
  await shot(page, "10b-sammlung-paar");
  void errors;
});

test("Vorschau und Export sind sichtbar", async ({ page, errors }) => {
  await loadSample(page);

  for (const [tab, file] of [["Schrift", "03-schrift"], ["Terminal", "04-terminal"]] as const) {
    await page.getByRole("tab", { name: new RegExp(tab) }).click();
    await expect(page.getByRole("tab", { name: new RegExp(tab) })).toHaveAttribute("aria-selected", "true");
    await shot(page, file);
  }

  await page.getByRole("tab", { name: /Vorschau/ }).click();
  const views = page.locator(".vorschau-pane").getByRole("tablist", { name: "Ansicht" });
  for (const [view, file] of [["Desktop", "05-vorschau-desktop"], ["Programme", "06-vorschau-programme"], ["Palette & Lesbarkeit", "07-vorschau-palette"]] as const) {
    await views.getByRole("tab", { name: view }).click();
    await expect(views.getByRole("tab", { name: view })).toHaveAttribute("aria-selected", "true");
    await shot(page, file);
    if (view === "Desktop") {
      // Hell und dunkel nebeneinander: zwei große Desktops, beide ganz sichtbar
      const both = page.getByRole("checkbox", { name: "Hell und dunkel nebeneinander" });
      await both.check();
      await expect(page.locator(".vorschau-pane .desk-large")).toHaveCount(2);
      await shot(page, "05b-vorschau-hell-dunkel");
      await both.uncheck();
    }
  }
  // Ansicht-Tabs bleiben auch schmal in einer Zeile
  const tabHeights = await views.getByRole("tab").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
  expect(new Set(tabHeights).size, "Ansicht-Tabs gleich hoch (kein Umbruch)").toBe(1);
  expect(tabHeights[0], "Ansicht-Tab einzeilig").toBeLessThan(40);

  await page.getByRole("tab", { name: /Export/ }).click();
  await expect(page.locator(".export-pane .summary")).toContainText("sample");
  await expect(page.getByRole("heading", { name: /Dateien/ })).toBeVisible();
  const files = page.locator(".files > li");
  expect(await files.count()).toBeGreaterThan(3);
  await shot(page, "08-export");

  // Speichern im Browser = Download
  const download = page.waitForEvent("download");
  await files.first().getByRole("button", { name: "Speichern" }).click();
  expect((await download).suggestedFilename()).toBeTruthy();

  // Linux-Terminals direkt: kitty und Alacritty in der kompakten Auswahl
  await page.getByRole("group", { name: "Dateien filtern" }).getByRole("button", { name: "Linux" }).click();
  const kitty = files.filter({ has: page.locator("b", { hasText: /^kitty$/ }) });
  await expect(kitty).toBeVisible();
  await expect(files.filter({ has: page.locator("b", { hasText: /^Alacritty$/ }) })).toBeVisible();
  const kittyDl = page.waitForEvent("download");
  await kitty.getByRole("button", { name: "Speichern" }).click();
  expect((await kittyDl).suggestedFilename()).toMatch(/\.kitty\.conf$/);
  // Inhalt vor dem Speichern ansehen: aufklappen, Farbfelder an den Hexwerten, wieder zuklappen
  const peek = kitty.getByRole("button", { name: /kitty\.conf: Inhalt ansehen/ });
  await peek.click();
  const region = page.getByRole("region", { name: /Inhalt von .*kitty\.conf/ });
  await expect(region).toBeVisible();
  await expect(region).toContainText("background");
  expect(await region.locator(".hex i").count()).toBeGreaterThan(10);
  await region.scrollIntoViewIfNeeded();
  await shot(page, "08d-export-ansehen");
  await kitty.getByRole("button", { name: /Inhalt ausblenden/ }).click();
  await expect(region).toHaveCount(0);
  // Alles als ZIP: Linux-Auswahl inkl. ausgeblendeter Formate, nach Ordnern, mit README
  const zipDl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Alles als ZIP" }).click();
  const zipFile = await zipDl;
  expect(zipFile.suggestedFilename()).toBe("sample-theme.zip");
  const zip = unzipSync(fs.readFileSync((await zipFile.path())!));
  const zipNames = Object.keys(zip);
  expect(zipNames).toContain("sample-theme/README.md");
  expect(zipNames).toContain("sample-theme/linux/sample.kitty.conf");
  expect(zipNames).toContain("sample-theme/linux/sample.rasi");   // ausgeblendet, aber im Paket
  expect(zipNames.some((n) => n.startsWith("sample-theme/windows/")), "Linux-Auswahl ohne Windows-Dateien").toBe(false);
  expect(zipNames.some((n) => n.endsWith(".vsix"))).toBe(true);
  expect(new TextDecoder().decode(zip["sample-theme/linux/install.sh"])).toMatch(/^#!\/usr\/bin\/env bash/);
  // Ausgeblendete Formate sind unter der Liste genannt und mit einem Klick da
  const more = page.locator(".files-card .more-formats");
  await expect(more).toContainText(/weitere Formate ausgeblendet: .*foot/);
  await shot(page, "08b-export-linux");
  await more.getByRole("button", { name: "Einblenden" }).click();
  await expect(more).toHaveCount(0);
  await expect(files.filter({ has: page.locator("b", { hasText: /^foot$/ }) })).toBeVisible();
  // „Kompakte Auswahl“ stellt den Ausgangszustand wieder her
  await page.getByRole("button", { name: "Ansicht anpassen" }).click();
  await page.locator(".visibility-card").getByRole("button", { name: "Kompakte Auswahl" }).click();
  await page.getByRole("button", { name: "Ansicht anpassen" }).click();
  await expect(more).toBeVisible();

  // Linux-Desktop-Formate (GTK, Hyprland, Waybar, fuzzel, rofi, mako, dunst, btop) sind über „Ansicht anpassen“ zuschaltbar
  await page.getByRole("button", { name: "Ansicht anpassen" }).click();
  const vis = page.locator(".visibility-card");
  for (const label of ["GTK 3/4", "Hyprland", "Waybar", "fuzzel", "rofi", "mako", "dunst", "btop"]) {
    const box = vis.getByRole("checkbox", { name: label, exact: true });
    if (!(await box.isChecked())) await box.check();
  }
  await page.getByRole("button", { name: "Ansicht anpassen" }).click();
  for (const label of ["Hyprland", "Waybar", "fuzzel", "rofi", "mako", "dunst", "btop"]) {
    await expect(files.filter({ has: page.locator("b", { hasText: new RegExp(`^${label}$`) }) })).toBeVisible();
  }
  const gtk = files.filter({ has: page.locator("b", { hasText: /^GTK 3\/4/ }) });
  const gtkDl = page.waitForEvent("download");
  await gtk.getByRole("button", { name: "Speichern" }).click();
  const gtkFile = await gtkDl;
  expect(gtkFile.suggestedFilename()).toMatch(/\.gtk\.css$/);
  const css = fs.readFileSync((await gtkFile.path())!, "utf8");
  expect(css).toMatch(/@define-color accent_bg_color #[0-9a-f]{6};/i);
  await shot(page, "08c-export-linux-desktop");
  void errors;
});

test("Leere Sammlung bietet „Neues Theme bauen“ und den Import an", async ({ page, errors }) => {
  await page.getByRole("tab", { name: /Sammlung/ }).click();
  const empty = page.locator(".empty-state");
  await expect(empty).toContainText("Noch keine Themes gespeichert");
  await expect(empty).toContainText("Geteilten Link bekommen?");
  await shot(page, "08b-sammlung-leer");
  // Import öffnet die Dateiauswahl
  const chooser = page.waitForEvent("filechooser");
  await empty.getByRole("button", { name: "Theme-Datei importieren …" }).click();
  await chooser;
  await empty.getByRole("button", { name: "Neues Theme bauen" }).click();
  await expect(page.getByRole("tab", { name: /Farbe/ })).toHaveAttribute("aria-selected", "true");
  void errors;
});

test("Theme speichern landet in der Sammlung", async ({ page, errors }) => {
  await loadSample(page);
  await page.locator("header").getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("tab", { name: /Sammlung/ })).toContainText("1");
  await page.getByRole("tab", { name: /Sammlung/ }).click();
  await expect(page.locator(".main")).toContainText("sample");
  // wenige Themes: Tipp-Karte füllt die leere Fläche, „Neues Theme bauen“ führt zum Bereich Farbe
  const tip = page.locator(".collection-tip");
  await expect(tip).toContainText("Teilen …");
  await expect(tip.getByRole("button", { name: "Theme-Datei importieren …" })).toBeVisible();
  // kurze Seite: die Kopfleiste darf nicht auf die Fensterhöhe gestreckt werden (Grid verteilte früher den Rest)
  const topHeight = (await page.locator("header.top").boundingBox())!.height;
  expect.soft(topHeight, "Kopfleiste gestreckt").toBeLessThanOrEqual(140);
  if (test.info().project.use.viewport!.width <= 900) {
    // Bibliothek unter dem Inhalt: Vorschaubilder klein in Spalten, nicht ein Bild in halber Seitenbreite
    const thumb = (await page.locator(".library .thumb").first().boundingBox())!;
    expect.soft(thumb.width, "Vorschaubild in der Bibliothek zu breit").toBeLessThanOrEqual(220);
  }
  await shot(page, "09-sammlung");
  await tip.getByRole("button", { name: "Neues Theme bauen" }).click();
  await expect(page.getByRole("tab", { name: /Farbe/ })).toHaveAttribute("aria-selected", "true");
  void errors;
});

test("Sammlung sichern und wiederherstellen: ZIP mit Themes und Wallpaper, Zusammenführen ohne Duplikate", async ({ page, errors }) => {
  await loadSample(page);
  await page.locator("header").getByRole("button", { name: "Speichern" }).click();
  await page.getByRole("tab", { name: /Sammlung/ }).click();
  await page.getByRole("button", { name: "Weitere Aktionen für die Sammlung" }).click();
  await page.getByRole("menuitem", { name: "Sichern & wiederherstellen …" }).click();
  const dlg = page.getByRole("dialog", { name: "Sammlung sichern & wiederherstellen" });
  await expect(dlg.getByTestId("backup-summary")).toHaveText("1 Theme · 1 Bild in der Bibliothek");
  await expect(dlg.getByRole("checkbox", { name: /Wallpaper mitsichern/ })).toBeChecked();
  await shot(page, "16-sammlung-sichern");

  const dl = page.waitForEvent("download");
  await dlg.getByRole("button", { name: "Sicherung herunterladen" }).click();
  const file = await (await dl).path();
  expect((await dl).suggestedFilename()).toMatch(/^theme-studio-sammlung-\d{4}-\d{2}-\d{2}\.zip$/);
  const zip = unzipSync(fs.readFileSync(file));
  const index = JSON.parse(Buffer.from(zip["theme-studio-sammlung.json"]).toString());
  expect(index.themes.map((t: { name: string }) => t.name)).toEqual(["sample"]);
  expect(Object.keys(zip).filter((f) => f.startsWith("images/"))).toHaveLength(1);

  // dieselbe Sicherung noch einmal: nichts doppelt
  await dlg.locator("input[type=file]").setInputFiles({ name: "sicherung.zip", mimeType: "application/zip", buffer: fs.readFileSync(file) });
  await expect(dlg.getByRole("status")).toHaveText("0 Themes übernommen · 1 schon vorhanden");
  await dlg.getByRole("button", { name: "Schließen" }).last().click();

  // Theme und Bild löschen → leere Sammlung → aus der Sicherung zurück
  await page.getByRole("button", { name: "Weitere Aktionen für sample" }).click();
  await page.getByRole("menuitem", { name: "Löschen …" }).click();
  await page.locator(".theme-card").getByRole("button", { name: "Löschen" }).click();
  await expect(page.locator(".empty-state")).toBeVisible();
  await page.locator(".empty-state").getByRole("button", { name: "Sicherung wiederherstellen …" }).click();
  await dlg.locator("input[type=file]").setInputFiles({ name: "sicherung.zip", mimeType: "application/zip", buffer: fs.readFileSync(file) });
  await expect(dlg.getByRole("status")).toHaveText("1 Theme übernommen");
  await dlg.getByRole("button", { name: "Schließen" }).last().click();
  await expect(page.locator(".theme-card .tc-name")).toHaveText(/sample/);
  await expect(page.getByRole("tab", { name: /Sammlung/ })).toContainText("1");

  // Einstieg auch über die Einstellungen; eine fremde Datei wird verständlich abgelehnt
  await page.getByRole("button", { name: "Einstellungen" }).first().click();
  await page.getByRole("button", { name: "Sichern & wiederherstellen …" }).click();
  await dlg.locator("input[type=file]").setInputFiles({ name: "x.zip", mimeType: "application/zip", buffer: Buffer.from("kein zip") });
  await expect(dlg.getByRole("status")).toContainText("Wiederherstellen fehlgeschlagen: keine ZIP-Datei");
  void errors;
});

test("Teilen: Link, Text für einen Post und Theme-Datei; der Link öffnet das Theme wieder", async ({ page, context, errors }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await loadSample(page);
  await page.locator("header").getByRole("button", { name: /Weitere Aktionen|Mehr/ }).click();
  await page.getByRole("menuitem", { name: "Teilen …" }).click();
  const dialog = page.getByRole("dialog", { name: "Theme teilen" });
  await expect(dialog).toContainText("sample");
  const link = await dialog.getByRole("textbox", { name: "Theme-Link" }).inputValue();
  expect(link).toMatch(/#t=[A-Za-z0-9_-]+$/);
  await dialog.getByRole("button", { name: "Link kopieren" }).click();
  await expect(page.locator(".toast")).toContainText("Link kopiert");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  // Text für einen Post: schlicht und als Markdown mit Farbtabelle, beide enden mit dem Link
  const post = dialog.getByRole("textbox", { name: "Text für einen Post" });
  await expect(post).toHaveValue(/^sample – Tonal Spot · dunkel\nPrimär #[0-9a-f]{6}/);
  await expect(post).toHaveValue(new RegExp(`Theme öffnen: ${link.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  await dialog.getByRole("button", { name: "Markdown" }).click();
  await expect(post).toHaveValue(/\| Primär \| `#[0-9a-f]{6}` \|/);
  await shot(page, "13-teilen");
  await dialog.getByRole("button", { name: "Text kopieren" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("[Theme öffnen](");
  // Theme-Karte als Bild: quer 1200×630, quadratisch 1080×1080 (PNG-Kopf: Breite/Höhe ab Byte 16)
  const card = dialog.getByRole("img", { name: "Vorschau der Theme-Karte" });
  await expect(card).toHaveAttribute("data-ready", "true");
  await card.scrollIntoViewIfNeeded();
  await shot(page, "13b-teilen-bild");
  const pngSize = async (d: import("@playwright/test").Download) => {
    const b = fs.readFileSync((await d.path())!);
    await d.saveAs(path.join(SHOTS, test.info().project.name, `14-karte-${d.suggestedFilename()}`));   // zum Ansehen
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
  };
  let pngDl = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Bild herunterladen" }).click();
  expect((await pngDl).suggestedFilename()).toBe("sample.card.png");
  expect(await pngSize(await pngDl)).toEqual([1200, 630]);
  await dialog.getByRole("button", { name: /Quadrat/ }).click();
  await expect(card).toHaveAttribute("data-ready", "true");
  pngDl = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Bild herunterladen" }).click();
  expect(await pngSize(await pngDl)).toEqual([1080, 1080]);
  await dialog.getByRole("button", { name: "Bild kopieren" }).click();
  await expect(page.locator(".toast")).toContainText("Bild kopiert");
  // Theme-Datei
  const dl = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Theme-Datei herunterladen" }).click();
  expect((await dl).suggestedFilename()).toBe("sample.theme.json");
  // Als Paar teilen: Link, Text und Bild tragen beide Modi (ein Theme statt zweier)
  await dialog.getByRole("checkbox", { name: /Als Paar teilen/ }).check();
  await expect(post).toHaveValue(/Tonal Spot · hell \+ dunkel/);
  await expect(dialog.getByRole("textbox", { name: "Theme-Link" })).not.toHaveValue(link);
  await dialog.getByRole("button", { name: /Quer/ }).click();
  await expect(card).toHaveAttribute("data-ready", "true");
  pngDl = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Bild herunterladen" }).click();
  expect(await pngSize(await pngDl)).toEqual([1200, 630]);   // liegt als 14-karte-sample.card.png zum Ansehen
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  // Link in einem frischen Tab öffnen → gleiches Theme
  const before = await accent(page);
  const fresh = await context.newPage();
  await fresh.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  const banner = fresh.getByRole("status", { name: "Geteiltes Theme" });
  await expect(banner).toContainText("Geteiltes Theme „sample“ geöffnet.");
  await expect.poll(() => accent(fresh)).toBe(before);
  // frisch geöffnet: kein „Zurück“ (es gab vorher nichts), speichern führt in die Sammlung
  await expect(banner.getByRole("button", { name: "Zurück zu meinem Theme" })).toHaveCount(0);
  await shot(fresh, "15-geteilt-angekommen");
  await banner.getByRole("button", { name: "In Sammlung speichern" }).click();
  await expect(banner).toContainText("schon in deiner Sammlung");
  await expect(fresh.getByRole("tab", { name: /Sammlung/ })).toContainText("1");
  await banner.getByRole("button", { name: "Hinweis schließen" }).click();
  await expect(banner).toBeHidden();
  await fresh.close();
  // Link einfügen, während ein anderes Theme offen ist → „Zurück zu meinem Theme“ stellt es wieder her
  await page.getByRole("button", { name: "Hell", exact: true }).click();
  const mine = await accent(page);
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data }));
  }, link);
  const pasted = page.getByRole("status", { name: "Geteiltes Theme" });
  await expect(pasted).toBeVisible();
  await expect.poll(() => accent(page)).toBe(before);
  await pasted.getByRole("button", { name: "Zurück zu meinem Theme" }).click();
  await expect(pasted).toBeHidden();
  await expect.poll(() => accent(page)).toBe(mine);
  void errors;
});

test("Mehrere Themes teilen: Auswahl in der Sammlung, ein Link für alle, Ankunft mit Wechseln und „Alle speichern“", async ({ page, errors }) => {
  await loadSample(page);
  const header = page.locator("header");
  await header.getByRole("button", { name: "Speichern" }).click();
  await page.getByRole("button", { name: "Hell", exact: true }).click();
  await page.getByRole("textbox", { name: "Name des Themes" }).fill("sample hell");
  await header.getByRole("button", { name: "Speichern" }).click();
  await page.getByRole("tab", { name: /Sammlung/ }).click();
  await page.getByRole("button", { name: "Weitere Aktionen für die Sammlung" }).click();
  await page.getByRole("menuitem", { name: "Mehrere teilen …" }).click();
  const bar = page.getByRole("region", { name: "Auswahl zum Teilen" });
  await expect(bar.getByRole("button", { name: "Teilen …" })).toBeDisabled();
  await page.getByRole("checkbox", { name: "sample auswählen" }).check();
  await page.getByRole("checkbox", { name: "sample hell auswählen" }).check();
  await expect(bar.getByTestId("pick-count")).toHaveText("2 Themes ausgewählt");
  await shot(page, "17-sammlung-auswahl");
  await bar.getByRole("button", { name: "Teilen …" }).click();
  const dlg = page.getByRole("dialog", { name: "Mehrere Themes teilen" });
  await expect(dlg.getByRole("heading", { level: 2 })).toHaveText("2 Themes teilen");
  await expect(dlg.getByRole("textbox", { name: "Text für einen Post" })).toHaveValue(/• sample hell – .* · hell/);
  await shot(page, "17b-mehrere-teilen");
  const link = await dlg.getByRole("textbox", { name: "Link für alle Themes" }).inputValue();
  expect(link).toContain("#ts=");
  const dl = page.waitForEvent("download");
  await dlg.getByRole("button", { name: "Datei herunterladen" }).click();
  expect((await dl).suggestedFilename()).toBe("theme-studio-2-themes.theme.json");
  const setFile = fs.readFileSync(await (await dl).path());
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await expect(bar).toBeHidden();

  // Ein Theme löschen, dann den Link einfügen → Leiste mit beiden, „Alle speichern (1)“
  await page.getByRole("button", { name: "Weitere Aktionen für sample hell" }).click();
  await page.getByRole("menuitem", { name: "Löschen …" }).click();
  await page.locator(".theme-card").getByRole("button", { name: "Löschen" }).click();
  await expect(page.getByRole("tab", { name: /Sammlung/ })).toContainText("1");
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data }));
  }, link);
  const banner = page.getByRole("status", { name: "Geteilte Themes" });
  await expect(banner).toContainText("2 geteilte Themes geöffnet.");
  // Reihenfolge wie in der Sammlung (neueste zuerst): offen ist „sample hell“, Wechsel zu „sample“
  await expect(banner.getByRole("button", { name: "sample hell" })).toHaveAttribute("aria-pressed", "true");
  const first = await accent(page);
  await banner.getByRole("button", { name: "sample", exact: true }).click();
  await expect(banner.getByRole("button", { name: "sample", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => accent(page)).not.toBe(first);
  await shot(page, "17c-mehrere-angekommen");
  await banner.getByRole("button", { name: "Alle speichern (1)" }).click();
  await expect(page.getByRole("status").filter({ hasText: "1 Theme gespeichert · 1 schon vorhanden" })).toBeVisible();
  await expect(banner).toContainText("Alle sind schon in deiner Sammlung.");
  await expect(page.getByRole("tab", { name: /Sammlung/ })).toContainText("2");
  await banner.getByRole("button", { name: "Hinweis schließen" }).click();

  // Die Datei öffnet sich genauso; im Teilen-Dialog lässt sich ein Theme als Hell/Dunkel-Paar teilen
  await page.locator("header input[type=file]").setInputFiles({ name: "set.theme.json", mimeType: "application/json", buffer: setFile });
  await expect(banner).toContainText("2 geteilte Themes geöffnet.");
  await banner.getByRole("button", { name: "sample", exact: true }).click();
  await header.getByRole("button", { name: /Weitere Aktionen|Mehr/ }).click();
  await page.getByRole("menuitem", { name: "Teilen …" }).click();
  await expect(page.getByRole("checkbox", { name: /Als Paar teilen/ })).toBeVisible();
  void errors;
});

test("Tastenkürzel-Übersicht öffnet mit ? und über ⋯ Mehr", async ({ page, errors }) => {
  await page.locator("body").press("?");
  const dialog = page.getByRole("dialog", { name: "Tastenkürzel" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Variante wählen");
  await expect(dialog.locator("kbd", { hasText: "Strg" }).first()).toBeVisible();
  await shot(page, "12-tastenkuerzel");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  // gleiche Übersicht über das ⋯-Menü (dort auch erreichbar, wenn Einzeltasten aus sind)
  await page.locator("header").getByRole("button", { name: /Weitere Aktionen|Mehr/ }).click();
  await page.getByRole("menuitem", { name: "Tastenkürzel" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(dialog).toBeHidden();
  void errors;
});

test("Tastenkürzel auf dem Mac: ⌘ statt Strg, Option+Zahl wechselt den Bereich", async ({ page, errors }) => {
  // Mac-Browser vortäuschen (Plattform wird beim Laden gelesen) und neu laden
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "platform", { get: () => "MacIntel" });
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => ({ platform: "macOS" }) });
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Rückgängig" })).toHaveAttribute("title", "Rückgängig (⌘Z)");
  await expect(page.getByRole("button", { name: "Wiederholen" })).toHaveAttribute("title", "Wiederholen (⇧⌘Z)");
  await expect(page.getByRole("tab", { name: /Schrift/ })).toHaveAttribute("title", "Schrift (⌥2)");
  // Option+2 liefert auf dem Mac „™“ als key – maßgeblich ist die physische Taste (code Digit2)
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "™", code: "Digit2", altKey: true, bubbles: true })));
  await expect(page.getByRole("tab", { name: /Schrift/ })).toHaveAttribute("aria-selected", "true");
  await page.locator("body").press("?");
  const dialog = page.getByRole("dialog", { name: "Tastenkürzel" });
  await expect(dialog.locator("kbd", { hasText: "⌘" }).first()).toBeVisible();
  await expect(dialog.locator("kbd", { hasText: "Strg" })).toHaveCount(0);
  await expect(dialog).toContainText("Außer ⌘S greifen");
  void errors;
});

test("Ohne Einzeltasten zeigen Knöpfe und Menü keine Einzeltasten-Kürzel", async ({ page, errors }) => {
  await page.evaluate(() => localStorage.setItem("theme-studio-single-keys", "0"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Rückgängig" })).toHaveAttribute("title", "Rückgängig (Strg+Z)");
  await expect(page.getByRole("button", { name: "Bildbibliothek" })).toHaveAttribute("title", "Bildbibliothek");
  // Variantenleiste (breit sichtbar): Titel ohne „(1)“, keine 1–9-Taste im Kopf
  const chips = page.getByRole("radiogroup", { name: "Varianten" }).getByRole("radio");
  if (await chips.count()) await expect(chips.first()).not.toHaveAttribute("title", /\(1\)$/);
  await expect(page.locator(".field-head kbd", { hasText: "1–9" })).toHaveCount(0);
  await page.locator("header").getByRole("button", { name: /Weitere Aktionen|Mehr/ }).click();
  await expect(page.getByRole("menu").locator("kbd")).toHaveCount(0);
  await page.keyboard.press("Escape");
  void errors;
});

test("Einstellungen zeigen den Datenschutz-Hinweis, die Seite lädt nichts von fremden Servern", async ({ page, errors }) => {
  // neu laden und dabei alle Anfragen mitschneiden – Schriften usw. müssen aus der App selbst kommen
  const foreign: string[] = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.hostname !== "localhost" && u.hostname !== "127.0.0.1") foreign.push(r.url()); });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("tablist", { name: "Bereiche" })).toBeVisible();
  expect(foreign, "Anfragen an fremde Server beim Start").toEqual([]);
  const plex = await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, "") === "IBM Plex Sans" && f.status === "loaded"));
  expect(plex, "IBM Plex Sans aus der App geladen").toBe(true);

  await page.getByRole("button", { name: "Einstellungen" }).click();
  const dialog = page.getByRole("dialog", { name: "Einstellungen" });
  await expect(dialog.getByTestId("privacy-note")).toContainText("Kein Konto, keine Nutzungsdaten");
  await expect(dialog.getByTestId("privacy-note")).toContainText("GitHub Pages");
  await shot(page, "05-einstellungen");
  void errors;
});
