import { test, expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Landingpage /about/ (landing/index.html, per Vite-Plugin nur im Web-Build): lädt ohne Fehler,
// alle Bilder da, Sprache umschaltbar, kein horizontales Überlaufen, „Im Browser ausprobieren“ öffnet die App.

const SHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "screenshots");

async function check(page: Page, name: string) {
  // lazy-Bilder laden erst beim Scrollen → für die Prüfung alle sofort anfordern
  await page.locator("img[loading=lazy]").evaluateAll((imgs) => imgs.forEach((i) => ((i as HTMLImageElement).loading = "eager")));
  await expect.poll(() => page.locator("img").evaluateAll((imgs) =>
    (imgs as HTMLImageElement[]).filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src))).toEqual([]);
  const width = test.info().project.use.viewport!.width;
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), `${name}: horizontales Überlaufen`).toBeLessThanOrEqual(width);
  await page.screenshot({ path: path.join(SHOTS, test.info().project.name, `${name}.png`), fullPage: true, animations: "disabled" });
}

test("Landingpage: zweisprachig, Bilder geladen, führt zur App", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto("/about/");
  // Browsersprache de-DE (playwright.config) → Deutsch
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Desktop-Themes aus deinen eigenen Wallpapern");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await expect(page.locator("#hero")).toHaveAttribute("src", "de/variants.gif");
  await expect(page.getByRole("link", { name: "Handbuch" })).toHaveAttribute("href", /USER-GUIDE\.de\.md$/);
  await check(page, "20-landing-de");

  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Desktop themes from your own wallpapers");
  await expect(page.locator("#hero")).toHaveAttribute("src", "en/variants.gif");
  await expect(page.getByRole("link", { name: "User guide" })).toHaveAttribute("href", /USER-GUIDE\.md$/);
  await check(page, "21-landing-en");

  // Wahl bleibt nach Neuladen erhalten
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.getByRole("link", { name: "Try it in the browser" }).click();
  await expect(page.getByRole("tablist", { name: "Bereiche" })).toBeVisible();
  expect(errors, "Konsolenfehler").toEqual([]);
});
