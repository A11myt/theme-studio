import { test as base, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Anwenden unter Linux, eingebaut – in der Web-Version mit nachgebauter Tauri-Schnittstelle:
// window.__TAURI_INTERNALS__.invoke beantwortet die Befehle aus src-tauri/src/winapply.rs mit einem
// Attrappen-Dateisystem (~/.config mit kitty und foot). Prüft Erkennung, Anwenden, Rückgängig im echten Dialog.
// Die Rust-Seite selbst ist damit NICHT getestet (die läuft nur in der Desktop-App).

const here = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.join(here, "screenshots");
const SAMPLE = path.join(here, "..", "test", "fixtures", "sample.png");

const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    await use(errors);
    expect(errors, "Konsolenfehler").toEqual([]);
  },
});

function fakeTauri() {
  const HOME = "/home/test";
  const fs = new Map<string, string>([
    [`${HOME}/.config/kitty/kitty.conf`, "font_size 11\n"],
    [`${HOME}/.config/foot/foot.ini`, "[colors]\nalpha=0.9\n"],
  ]);
  const backups = new Map<string, Map<string, string | null>>();
  const dirs = () => { const d = new Set<string>(); for (const f of fs.keys()) for (let i = f.lastIndexOf("/"); i > 0; i = f.lastIndexOf("/", i - 1)) d.add(f.slice(0, i)); return d; };
  let n = 0;
  const backup = (s: string, p: string) => { const b = backups.get(s)!; if (!b.has(p)) b.set(p, fs.get(p) ?? null); };
  const cmds: Record<string, (a: Record<string, unknown>) => unknown> = {
    host_system: () => ["linux", "Arch Linux"],
    default_dirs: () => [`${HOME}/Pictures`, `${HOME}/Documents`],
    list_fonts: () => [],
    win_env: () => ({ os: "linux", home: HOME, appdata: "", localappdata: "", documents: "", komorebiConfigHome: "", tools: {}, logFile: `${HOME}/.local/share/theme-studio/logs/apply.log`, windowsBuild: "", shell: "/bin/bash", zdotdir: "" }),
    fs_exists: (a) => fs.has(a.path as string) || dirs().has(a.path as string),
    fs_read: (a) => fs.get(a.path as string) ?? null,
    backup_begin: () => { const id = String(1700000000000 + ++n); backups.set(id, new Map()); return id; },
    fs_write: (a) => { backup(a.session as string, a.path as string); fs.set(a.path as string, a.text as string); return null; },
    fs_remove: (a) => { if (!fs.has(a.path as string)) return false; backup(a.session as string, a.path as string); fs.delete(a.path as string); return true; },
    backup_restore: (a) => {
      const out: string[] = [];
      for (const [p, old] of backups.get(a.session as string) ?? []) { if (old === null) fs.delete(p); else fs.set(p, old); out.push(p); }
      return out;
    },
    log_append: () => "apply.log",
    is_installed: () => false,
    autostart_get: () => false,
  };
  const w = window as unknown as Record<string, unknown>;
  w.__fakeFs = fs;
  let cb = 0;
  w.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: "main" }, currentWebview: { windowLabel: "main", label: "main" } },
    transformCallback: () => ++cb,
    unregisterCallback: () => undefined,
    convertFileSrc: (p: string) => p,
    invoke: async (cmd: string, args: Record<string, unknown> = {}) => {
      if (cmd in cmds) return cmds[cmd](args);
      if (cmd === "plugin:dialog|ask" || cmd === "plugin:dialog|message") return true;
      if (cmd.startsWith("plugin:")) return null;   // Updater, Events … → nichts
      return null;
    },
  };
  // Erster Start: System schon gewählt (Linux)
  localStorage.setItem("theme-studio-linux-way", JSON.stringify("builtin"));
}

test("Linux eingebaut: erkennt Programme, wendet an, macht rückgängig", async ({ page, errors }) => {
  await page.addInitScript(fakeTauri);
  await page.goto("/");
  const welcome = page.getByRole("dialog", { name: "Willkommen" });
  if (await welcome.isVisible().catch(() => false)) await welcome.getByRole("button", { name: /Linux/ }).click();
  await expect(page.getByRole("tablist", { name: "Bereiche" })).toBeVisible();

  // Bild laden, damit es ein Theme gibt
  const notice = page.locator(".stage-notice");
  if (await notice.isVisible()) await notice.locator("input[type=file]").setInputFiles(SAMPLE);
  else await page.locator(".library input[type=file]").setInputFiles(SAMPLE);
  await expect(page.getByRole("textbox", { name: "Name des Themes" })).toHaveValue("sample");

  await page.getByRole("button", { name: "Anwenden" }).first().click();
  const dlg = page.getByRole("dialog", { name: "Auf diesem Rechner anwenden" });
  await expect(dlg.getByRole("button", { name: "Eingebaut" })).toHaveAttribute("aria-pressed", "true");
  const list = dlg.getByRole("list", { name: "Programme" });
  await expect(list.getByRole("checkbox", { name: /kitty/ })).toBeChecked();
  await expect(list.getByRole("checkbox", { name: /foot/ })).toBeChecked();
  await expect(list.getByRole("checkbox", { name: /Alacritty/ })).toBeDisabled();
  await expect(list).toContainText("nicht gefunden: ~/.config/alacritty/alacritty.toml");
  await page.screenshot({ path: path.join(SHOTS, test.info().project.name, "10-linux-anwenden.png"), animations: "disabled" });

  await dlg.getByRole("button", { name: "Anwenden", exact: true }).click();
  await expect(dlg.locator(".win-results li.ok")).toHaveCount(2);
  await expect(dlg.locator(".win-results")).toContainText("neu laden: Strg+Umschalt+F5");
  await page.screenshot({ path: path.join(SHOTS, test.info().project.name, "11-linux-ergebnis.png"), animations: "disabled" });

  const kitty = () => page.evaluate(() => (window as unknown as { __fakeFs: Map<string, string> }).__fakeFs.get("/home/test/.config/kitty/kitty.conf"));
  expect(await kitty()).toContain("include theme-studio.conf");
  const theme = await page.evaluate(() => (window as unknown as { __fakeFs: Map<string, string> }).__fakeFs.get("/home/test/.config/kitty/theme-studio.conf"));
  expect(theme).toMatch(/^color15 #[0-9a-f]{6}$/m);

  await dlg.getByRole("button", { name: "Rückgängig" }).click();
  await expect(dlg.getByRole("status")).toContainText("Rückgängig gemacht");
  expect(await kitty()).toBe("font_size 11\n");
  void errors;
});
