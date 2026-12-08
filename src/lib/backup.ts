// Sammlung sichern & wiederherstellen: alle gespeicherten Themes (optional mit den Wallpapern der Bildbibliothek)
// als eine ZIP – zum Aufheben oder für den Umzug auf einen anderen Rechner. Beim Wiederherstellen wird
// zusammengeführt: Vorhandenes bleibt, Doppeltes wird übersprungen, nichts wird überschrieben.
import { strToU8, strFromU8, unzipSync, zipSync, type Zippable } from "fflate";
import { parseThemeFile } from "./exporters";
import { t as tr } from "./i18n";
import type { StoredImage, StoredTheme } from "./store";

export const BACKUP_KIND = "theme-studio-collection";
export const BACKUP_VERSION = 1;
const INDEX = "theme-studio-sammlung.json";

/** Bild der Bibliothek ohne Blob (der steckt als eigene Datei in der ZIP). */
export type ImageMeta = Omit<StoredImage, "blob"> & { file: string; type: string };
export interface BackupImage { meta: Omit<StoredImage, "blob">; bytes: Uint8Array; type: string }

interface BackupIndex {
  kind: typeof BACKUP_KIND;
  version: number;
  created: string;
  themes: StoredTheme[];
  images: ImageMeta[];
}

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif", "image/bmp": "bmp" };
const MIME = Object.fromEntries(Object.entries(EXT).map(([m, e]) => [e, m]));
const ext = (type: string, name: string) => EXT[type] ?? name.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() ?? "bin";

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const backupFilename = (d = new Date()) => `theme-studio-sammlung-${day(d)}.zip`;

/** Bilder für die Sicherung lesen (Blob → Bytes). */
export async function imagesForBackup(images: StoredImage[]): Promise<BackupImage[]> {
  return Promise.all(images.map(async ({ blob, ...meta }) => ({ meta, type: blob.type, bytes: new Uint8Array(await blob.arrayBuffer()) })));
}

/** ZIP bauen: Index-JSON mit allen Themes (+ Bild-Angaben), Bilder unter images/, dazu eine kurze Anleitung. */
export function buildBackup(themes: StoredTheme[], images: BackupImage[] = [], now = new Date()): { filename: string; bytes: Uint8Array } {
  const metas: ImageMeta[] = images.map((i) => ({ ...i.meta, type: i.type, file: `images/${i.meta.id}.${ext(i.type, i.meta.name)}` }));
  const index: BackupIndex = { kind: BACKUP_KIND, version: BACKUP_VERSION, created: now.toISOString(), themes, images: metas };
  const files: Zippable = {
    [INDEX]: strToU8(JSON.stringify(index, null, 2)),
    "LIESMICH.txt": strToU8(readme(themes.length, images.length)),
  };
  // Bilder sind schon komprimiert – nur ablegen (level 0) spart Zeit
  images.forEach((i, n) => { files[metas[n].file] = [i.bytes, { level: 0 }]; });
  return { filename: backupFilename(now), bytes: zipSync(files, { mtime: now }) };
}

const readme = (themes: number, images: number) => [
  "Theme Studio – Sicherung der Sammlung / collection backup",
  "",
  `${themes} Theme(s), ${images} Bild(er) / image(s).`,
  "",
  "Wiederherstellen: Theme Studio › Sammlung › ⋯ › „Sichern & wiederherstellen …“ › „Sicherung öffnen …“.",
  "Restore: Theme Studio › Collection › ⋯ › “Back up & restore …” › “Open backup …”.",
  "",
  "Vorhandene Themes bleiben erhalten, doppelte werden übersprungen.",
  "Existing themes are kept, duplicates are skipped.",
  "",
].join("\n");

export interface ReadBackup { themes: StoredTheme[]; images: BackupImage[]; invalid: number }

/** ZIP lesen und prüfen. Ungültige Einträge werden gezählt und ausgelassen, statt alles abzulehnen. */
export function readBackup(bytes: Uint8Array): ReadBackup {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes); } catch { throw new Error(tr("keine ZIP-Datei")); }
  const indexName = Object.keys(files).find((f) => f === INDEX || f.endsWith(`/${INDEX}`));
  if (!indexName) throw new Error(tr("keine Sicherung von Theme Studio (theme-studio-sammlung.json fehlt)"));
  const root = indexName.slice(0, -INDEX.length);
  let index: Partial<BackupIndex>;
  try { index = JSON.parse(strFromU8(files[indexName])); } catch { throw new Error(tr("Sicherung beschädigt")); }
  if (index.kind !== BACKUP_KIND || !Array.isArray(index.themes)) throw new Error(tr("keine Sicherung von Theme Studio"));
  if ((index.version ?? 0) > BACKUP_VERSION) throw new Error(tr("Sicherung aus einer neueren Version – bitte Theme Studio aktualisieren"));

  let invalid = 0;
  const themes: StoredTheme[] = [];
  for (const raw of index.themes) {
    try {
      const p = parseThemeFile(JSON.stringify({ ...raw?.settings, name: raw?.name, fonts: raw?.fonts }));
      themes.push({
        id: typeof raw.id === "string" && raw.id ? raw.id : crypto.randomUUID(),
        name: p.name,
        imageId: typeof raw.imageId === "string" ? raw.imageId : undefined,
        settings: p.settings,
        fonts: p.fonts,
        favorite: raw.favorite === true || undefined,
        created: Number.isFinite(raw.created) ? raw.created : Date.now(),
      });
    } catch { invalid++; }
  }
  const images: BackupImage[] = [];
  for (const m of Array.isArray(index.images) ? index.images : []) {
    const data = m && typeof m.file === "string" ? files[root + m.file] : undefined;
    if (!data || typeof m.id !== "string") { invalid++; continue; }
    const type = typeof m.type === "string" && m.type.startsWith("image/") ? m.type : MIME[ext("", m.file)] ?? "image/png";
    images.push({
      type, bytes: data,
      meta: {
        id: m.id, name: String(m.name ?? m.file), engine: m.engine === "matugen" || m.engine === "browser" ? m.engine : undefined,
        sources: Array.isArray(m.sources) ? m.sources.filter((s: unknown): s is string => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s)) : [],
        added: Number.isFinite(m.added) ? m.added : Date.now(),
      },
    });
  }
  return { themes, images, invalid };
}

/** Inhalt eines Themes ohne ID/Datum/Favorit – gleich = Duplikat. */
export const themeKey = (t: Pick<StoredTheme, "name" | "settings" | "fonts">) => {
  const s = t.settings;
  const sorted = (o?: Partial<Record<string, string>>) => o && Object.keys(o).length ? Object.entries(o).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b)) : undefined;
  return JSON.stringify([t.name, s.source.toLowerCase(), s.scheme, s.mode, s.contrast || 0, s.tune ?? null, sorted(s.overrides) ?? null, t.fonts ?? null]);
};

export interface MergePlan {
  themes: StoredTheme[];      // neu anzulegen
  images: BackupImage[];      // neu anzulegen
  duplicates: number;         // übersprungene Themes (schon vorhanden)
  sameImages: number;         // übersprungene Bilder
}

/**
 * Zusammenführen: Themes mit gleichem Inhalt (Name, Farben, Schrift) wie ein vorhandenes werden übersprungen.
 * Gleiche ID, aber anderer Inhalt (auf beiden Rechnern weiterbearbeitet) → als zusätzliches Theme mit neuer ID.
 * Bilder: gleiche ID = schon da.
 */
export function planMerge(existing: { themes: StoredTheme[]; imageIds: string[] }, incoming: ReadBackup, newId: () => string = () => crypto.randomUUID()): MergePlan {
  const keys = new Set(existing.themes.map(themeKey));
  const ids = new Set(existing.themes.map((t) => t.id));
  const themes: StoredTheme[] = [];
  let duplicates = 0;
  for (const t of incoming.themes) {
    const k = themeKey(t);
    if (keys.has(k)) { duplicates++; continue; }
    keys.add(k);
    const id = ids.has(t.id) ? newId() : t.id;
    ids.add(id);
    themes.push({ ...t, id });
  }
  const have = new Set(existing.imageIds);
  const images = incoming.images.filter((i) => !have.has(i.meta.id) && (have.add(i.meta.id), true));
  return { themes, images, duplicates, sameImages: incoming.images.length - images.length };
}

/** Bilder, auf die gespeicherte Themes verweisen (für die Größenangabe „nur benutzte Wallpaper“). */
export const usedImageIds = (themes: StoredTheme[]) => new Set(themes.map((t) => t.imageId).filter((x): x is string => !!x));
