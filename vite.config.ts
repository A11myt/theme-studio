import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// fester Port + clearScreen aus: so kann später „tauri dev“ dieselbe Adresse nutzen.
// wallhaven erlaubt keine Browser-Anfragen von fremden Seiten (CORS) → der lokale Server leitet weiter.
const wallhaven = {
  "/wallhaven/api": { target: "https://wallhaven.cc", changeOrigin: true, rewrite: (p: string) => p.replace(/^\/wallhaven\/api/, "/api/v1") },
  "/wallhaven/full": { target: "https://w.wallhaven.cc", changeOrigin: true, rewrite: (p: string) => p.replace(/^\/wallhaven\/full/, "/full") },
};

// Landingpage (landing/index.html + Screenshots aus docs/screenshots) → dist/about/. Nur für die Web-Version:
// Die Tauri-CLI setzt TAURI_ENV_PLATFORM beim beforeBuildCommand, dann bleibt die App ohne die ~1,5 MB Bilder.
export const LANDING_IMAGES = ["variants.gif", "preview.png", "collection.png"];

/** Dateien unter dist/about/ → Quelldatei im Repo (auch von test/docs.test.ts genutzt). */
export function landingAssets(): Record<string, string> {
  const out: Record<string, string> = { "about/index.html": "landing/index.html" };
  for (const lang of ["en", "de"])
    for (const img of LANDING_IMAGES) out[`about/${lang}/${img}`] = `docs/screenshots/${lang}/${img}`;
  out["about/preview.png"] = "docs/screenshots/en/preview.png";       // Open-Graph-Bild (feste Adresse)
  return out;
}

function landing(): Plugin {
  return {
    name: "landing",
    apply: "build",
    generateBundle() {
      if (process.env.TAURI_ENV_PLATFORM) return;
      for (const [fileName, file] of Object.entries(landingAssets()))
        this.emitFile({ type: "asset", fileName, source: fs.readFileSync(path.resolve(__dirname, file)) });
    },
  };
}

export default defineConfig({
  // GitHub Pages liegt unter /theme-studio/ – sonst (App, lokal) an der Wurzel
  base: process.env.VITE_BASE ?? "/",
  plugins: [react(), landing()],
  clearScreen: false,
  // PORT kommt von Vorschau-Umgebungen (z. B. v0); Tauri nutzt weiterhin 5173
  server: { host: true, port: Number(process.env.PORT) || 5173, strictPort: true, proxy: wallhaven },
  preview: { port: 4173, proxy: wallhaven },
});
