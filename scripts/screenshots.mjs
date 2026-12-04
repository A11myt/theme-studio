// Einheitliche Store-/README-Screenshots (PNG) und ein GIF der Variantenansicht – immer mit dem lokal
// berechneten Beispiel-Wallpaper, damit alle Bilder gleich aussehen und keine fremden Bildrechte berühren.
//
//   pnpm build && pnpm screenshots            # englisch (README.md, Flathub/AppStream)
//   pnpm screenshots -- --lang de             # deutsch (README.de.md)
//
// Startet selbst `vite preview` (Port 4174, damit es nicht mit `pnpm e2e` kollidiert).
// Ergebnis: docs/screenshots/<lang>/{color,preview,export,collection}.png + variants.gif
// Das GIF braucht ImageMagick (`convert`); fehlt es, bleiben nur die Einzelbilder.
import { chromium } from "@playwright/test";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const lang = process.argv.includes("--lang") ? process.argv[process.argv.indexOf("--lang") + 1] : "en";
if (!["de", "en"].includes(lang)) throw new Error(`--lang de|en, nicht „${lang}“`);
const PORT = 4174;
const BASE = `http://localhost:${PORT}`;
const OUT = join("docs", "screenshots", lang);
const VIEWPORT = { width: 1440, height: 900 };

const server = spawn("pnpm", ["exec", "vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore", detached: true });
const stopServer = () => { try { process.kill(-server.pid); } catch { /* schon weg */ } };

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* startet noch */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`vite preview auf ${BASE} startet nicht – vorher \`pnpm build\` ausgeführt?`);
}

/** Wartet, bis Übergänge (Farbwechsel) durch sind, damit kein Bild ein Zwischenstadium zeigt. */
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 350))));

try {
  await waitForServer();
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: VIEWPORT, locale: lang === "de" ? "de-DE" : "en-US", colorScheme: "dark" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  await page.goto(BASE);
  await page.locator(".onboarding button.ghost").click();          // „Mit Beispielbild ausprobieren“
  await page.locator(".onboarding").waitFor({ state: "detached" });
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  await page.screenshot({ path: join(OUT, "color.png") });

  // GIF: alle neun Varianten (Tasten 1–9), dann andere Ausgangsfarben aus dem Bild und der helle Modus –
  // nur der Vorschau-Bereich
  const frames = mkdtempSync(join(tmpdir(), "ts-frames-"));
  const stage = page.locator(".stage").first();
  const sources = page.locator(".sources button.source");
  const frame = async () => { await settle(page); await stage.screenshot({ path: join(frames, `f${String(++n).padStart(2, "0")}.png`) }); };
  let n = 0;
  for (let i = 1; i <= 9; i++) { await page.locator("body").press(String(i)); await frame(); }
  await page.locator("body").press("2");                            // Vibrant
  for (let i = 1; i < await sources.count(); i++) { await sources.nth(i).click(); await frame(); }
  await page.locator("body").press("h"); await frame();             // hell
  await page.locator("body").press("d"); await sources.first().click(); await page.locator("body").press("1");

  for (const [tab, file] of [["vorschau", "preview"], ["export", "export"]]) {
    await page.locator(`#tab-${tab}`).click();
    await settle(page);
    await page.screenshot({ path: join(OUT, `${file}.png`) });
  }
  // Sammlung mit ein paar Themes aus demselben Bild füllen (das letzte bestimmt die Akzentfarbe der App)
  await page.locator("#tab-farbe").click();
  for (const [key, src, mode, name] of [["9", 0, "d", "Ink"], ["3", 1, "d", "Ember"], ["6", 2, "d", "Tide"], ["2", 3, "h", "Dune"], ["1", 0, "d", "Dusk"]]) {
    await sources.nth(src).click();
    await page.locator("body").press(key);
    await page.locator("body").press(mode);
    await page.locator("header input.name").fill(name);
    await page.locator("body").press("Control+s");
  }
  await page.locator("#tab-sammlung").click();
  await page.locator(".toast.show").waitFor({ state: "detached", timeout: 10_000 }).catch(() => {});
  await settle(page);
  await page.screenshot({ path: join(OUT, "collection.png") });
  await browser.close();

  const gif = join(OUT, "variants.gif");
  const im = spawnSync("convert", ["-delay", "110", "-loop", "0", join(frames, "f*.png"),
    "-resize", "960x", "-layers", "Optimize", "-colors", "128", gif], { stdio: "inherit" });
  if (im.error || im.status !== 0) console.warn("ImageMagick (convert) fehlt oder scheitert – variants.gif nicht erzeugt.");
  rmSync(frames, { recursive: true, force: true });

  if (errors.length) { console.error("Konsolenfehler:\n" + errors.join("\n")); process.exitCode = 1; }
  console.log(`Screenshots in ${OUT}/`);
} finally {
  stopServer();
}
