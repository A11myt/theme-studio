// Anwenden unter Linux: zwei Wege.
// „Eingebaut“ (ohne eigene Skripte): Theme-Dateien für kitty, Alacritty, foot, Ghostty, GTK, Hyprland, Waybar, fuzzel
// schreiben und in deren Konfig einbinden – mit Erkennung, Auswahl, Ergebnis je Ziel, Rückgängig, Zurücksetzen.
// „Eigene Skripte“: der bisherige Weg über wallthemes + fontgen (ApplyDialog).
// Standard: eigene Skripte, wenn wallthemes da ist, sonst eingebaut; die Wahl wird gemerkt.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { effectiveSource, SCHEMES, type ThemeSettings } from "../lib/color";
import { hasFonts, type Fonts } from "../lib/fonts";
import { t } from "../lib/i18n";
import { applyLinux, detectLinux, LINUX_TARGETS, resetLinux, type LinuxDetection, type LinuxResult, type LinuxTargetId } from "../lib/linux/apply";
import { applyLinuxShells } from "../lib/linuxShells";
import { errText } from "../lib/platform";
import { p10kOverlay, type PromptOptions } from "../lib/prompt";
import type { StoredImage } from "../lib/store";
import { useDialog } from "../lib/useDialog";
import { tauriBridge, type Bridge } from "../lib/windows/bridge";
import { ApplyDialog } from "./ApplyDialog";
import { modeLabel } from "../lib/modes";

export type LinuxWay = "builtin" | "scripts";
const WAY_KEY = "theme-studio-linux-way";
const OFF_KEY = "theme-studio-linux-off";
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const store = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } };

/** Liegt wallthemes an einer der üblichen Stellen? (Desktop-Starter haben ~/.local/bin oft nicht im PATH.) */
export async function hasScripts(b: Pick<Bridge, "exists">, home: string): Promise<boolean> {
  for (const p of [`${home}/.local/bin/wallthemes`, "/usr/local/bin/wallthemes", "/usr/bin/wallthemes"]) if (await b.exists(p)) return true;
  return false;
}

interface Props {
  name: string;
  settings: ThemeSettings;
  fonts: Fonts;
  prompt: PromptOptions;
  image?: StoredImage;
  wallpaperDir: string;
  onClose: () => void;
}

const ICON = { ok: "✓", warn: "⚠", skipped: "–", error: "✗" } as const;
const RELOAD = Object.fromEntries(LINUX_TARGETS.map((x) => [x.id, x.reload])) as Record<LinuxTargetId, string>;

export function LinuxApply(props: Props) {
  const [way, setWayState] = useState<LinuxWay | null>(() => load<LinuxWay | null>(WAY_KEY, null));
  const [scripts, setScripts] = useState<boolean>();
  useEffect(() => {
    void (async () => {
      try {
        const b = await tauriBridge();
        const found = await hasScripts(b, (await b.env()).home);
        setScripts(found);
        setWayState((w) => w ?? (found ? "scripts" : "builtin"));
      } catch { setWayState((w) => w ?? "builtin"); }
    })();
  }, []);
  const setWay = (w: LinuxWay) => { store(WAY_KEY, w); setWayState(w); };
  const toggle = (
    <div className="linux-way">
      <div className="seg" role="group" aria-label={t("Weg")}>
        <button type="button" aria-pressed={way === "builtin"} onClick={() => setWay("builtin")}>{t("Eingebaut")}</button>
        <button type="button" aria-pressed={way === "scripts"} onClick={() => setWay("scripts")}>{t("Eigene Skripte")}</button>
      </div>
      <small>{way === "scripts"
        ? (scripts === false ? t("wallthemes wurde nicht gefunden (~/.local/bin, /usr/bin) – „Eingebaut“ braucht keine Skripte.") : t("über deine Skripte wallthemes + fontgen"))
        : t("schreibt Theme-Dateien für deine Programme und bindet sie ein – ohne eigene Skripte")}</small>
    </div>
  );
  if (way === "scripts") return <ApplyDialog {...props} top={toggle} />;
  return <BuiltinApply {...props} top={toggle} ready={way !== null} />;
}

function BuiltinApply({ name, settings, fonts, prompt, onClose, top, ready }: Props & { top: ReactNode; ready: boolean }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef);
  const [bridge, setBridge] = useState<Bridge>();
  const [home, setHome] = useState("");
  const [dets, setDets] = useState<LinuxDetection[]>([]);
  const [chosen, setChosen] = useState<Set<LinuxTargetId>>(new Set());
  const [withFonts, setWithFonts] = useState(true);
  const [state, setState] = useState<"detecting" | "ready" | "running" | "done">("detecting");
  const [results, setResults] = useState<LinuxResult[]>([]);
  const [extra, setExtra] = useState<string[]>([]);
  const [session, setSession] = useState<string>();
  const [note, setNote] = useState("");
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    void (async () => {
      try {
        const b = await tauriBridge();
        const env = await b.env();
        const d = await detectLinux(b, env);
        const off = load<LinuxTargetId[]>(OFF_KEY, []);
        setBridge(b);
        setHome(env.home);
        setDets(d);
        setChosen(new Set(d.filter((x) => x.found && !off.includes(x.id)).map((x) => x.id)));
      } catch (e) {
        setNote(t("Erkennung fehlgeschlagen: {e}", { e: errText(e) }));
      }
      setState("ready");
    })();
  }, []);

  const tilde = (p: string) => (home && p.startsWith(home) ? "~" + p.slice(home.length) : p);
  const fontsOn = withFonts && hasFonts(fonts);

  const run = async () => {
    if (!bridge) return;
    setState("running");
    setNote("");
    setExtra([]);
    try {
      const r = await applyLinux(bridge, { name, settings, fonts: fontsOn ? fonts : undefined, only: [...chosen] });
      // Prompt: p10k-Ergänzung wie beim Skript-Weg, dann bash/fish/zsh einbinden (eigene Sicherung)
      const lines: string[] = [];
      const p10k = `${home}/.config/theme-studio/p10k.zsh`;
      try {
        if (prompt.enabled) await bridge.write(r.session, p10k, p10kOverlay(prompt));
        else await bridge.remove(r.session, p10k);
      } catch (e) { lines.push(`✗ p10k: ${errText(e)}`); }
      lines.push(...await applyLinuxShells(settings, prompt).catch((e) => [`✗ Shells: ${errText(e)}`]));
      setResults(r.results);
      setExtra(lines);
      setSession(r.session);
    } catch (e) {
      setNote(t("Anwenden abgebrochen: {e}", { e: errText(e) }));
    }
    setState("done");
  };

  const undo = async () => {
    if (!bridge || !session) return;
    try {
      const steps = await bridge.restore(session);
      await bridge.log([`=== Rückgängig ${session}`, ...steps.map((s) => `           ${s}`)]);
      setNote(t("Rückgängig gemacht ({n} Änderungen zurückgesetzt).", { n: steps.length }));
      setSession(undefined);
    } catch (e) {
      setNote(t("Rückgängig fehlgeschlagen: {e}", { e: errText(e) }));
    }
  };

  const reset = async () => {
    if (!bridge) return;
    const { ask } = await import("@tauri-apps/plugin-dialog");
    if (!(await ask(t("Entfernt die Theme-Studio-Dateien (theme-studio.*) und die Einbinde-Zeilen aus deinen Konfig-Dateien. Deine eigenen Einstellungen bleiben. Fortfahren?"),
      { title: t("Auf Standard zurücksetzen"), kind: "warning" }))) return;
    setState("running");
    try {
      const done = await resetLinux(bridge);
      setResults([]);
      setExtra(done);
      setNote(done.length ? t("Zurückgesetzt.") : t("Nichts zu tun – Theme Studio hatte nichts eingebunden."));
    } catch (e) {
      setNote(t("Zurücksetzen fehlgeschlagen: {e}", { e: errText(e) }));
    }
    setState("done");
  };

  const toggle = (id: LinuxTargetId) => {
    const n = new Set(chosen);
    const off = new Set(load<LinuxTargetId[]>(OFF_KEY, []));
    if (n.has(id)) { n.delete(id); off.add(id); } else { n.add(id); off.delete(id); }
    store(OFF_KEY, [...off]);
    setChosen(n);
  };
  const message = (r: LinuxResult) => {
    const d = dets.find((x) => x.id === r.id);
    switch (r.status) {
      case "ok": return t(RELOAD[r.id]);
      case "warn": return t("Datei geschrieben – du hast schon ein eigenes „import“: trag {file} dort ein", { file: tilde(d?.themeFile ?? "") });
      case "skipped": return d?.found ? t("nicht gewählt") : t("nicht gefunden");
      default: return r.message;
    }
  };
  const counts = results.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {} as Record<string, number>);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t("Auf diesem Rechner anwenden")} onClick={() => state !== "running" && onClose()}>
      <div ref={sheetRef} tabIndex={-1} className="sheet settings win-apply" onClick={(e) => e.stopPropagation()}>
        <div className="wh-head">
          <h2>{t("Auf diesem Rechner anwenden")}</h2>
          <span className="grow" />
          <button type="button" className="ghost icon" onClick={onClose} disabled={state === "running"} aria-label={t("Schließen")}><X size={16} aria-hidden="true" /></button>
        </div>
        <div className="pad form">
          {top}
          <p className="win-summary"><i className="sw inline" style={{ background: effectiveSource(settings) }} /> <b>{name}</b> · {SCHEMES[settings.scheme].label} · {modeLabel(settings)}</p>

          {(state === "detecting" || !ready) && <p className="empty">{t("Suche installierte Programme …")}</p>}

          {(state === "ready" || state === "running") && ready && (
            <>
              <ul className="win-targets" aria-label={t("Programme")}>
                {dets.map((d) => (
                  <li key={d.id} className={d.found ? "" : "missing"}>
                    <label className="check">
                      <input type="checkbox" disabled={!d.found || state === "running"} checked={chosen.has(d.id)} onChange={() => toggle(d.id)} />
                      <span><b>{t(d.label)}</b>
                        <small>{d.found ? `${tilde(d.themeFile)} → ${tilde(d.main)}` : t("nicht gefunden: {file}", { file: tilde(d.main) })}</small>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <label className="check"><input type="checkbox" checked={fontsOn} disabled={!hasFonts(fonts)} onChange={(e) => setWithFonts(e.target.checked)} />
                <span>{hasFonts(fonts) ? t("Schrift mit anwenden (Terminals, Waybar, fuzzel)") : t("Keine Schrift gewählt – Schriften bleiben, wie sie sind")}</span></label>
              <p className="empty small">{t("Wallpaper setzt der eingebaute Weg (noch) nicht – das macht weiter dein Wallpaper-Programm.")}</p>
            </>
          )}

          {state === "done" && (
            <>
              {results.length > 0 && <ul className="win-results" aria-live="polite">
                {results.filter((r) => r.status !== "skipped" || dets.find((d) => d.id === r.id)?.found).map((r) => (
                  <li key={r.id} className={r.status}>
                    <span className="st" aria-hidden="true">{ICON[r.status]}</span>
                    <span><b>{t(r.label)}</b><small>{message(r)}</small></span>
                  </li>
                ))}
              </ul>}
              {results.length > 0 && <p className="empty">{t("{ok} erledigt · {warn} mit Hinweis · {skipped} übersprungen · {error} Fehler",
                { ok: counts.ok ?? 0, warn: counts.warn ?? 0, skipped: counts.skipped ?? 0, error: counts.error ?? 0 })}</p>}
              {extra.length > 0 && <pre className="apply-log done">{extra.join("\n")}</pre>}
            </>
          )}
          {note && <p className="win-note" role="status">{note}</p>}
        </div>
        <div className="wh-foot">
          <button type="button" className="ghost danger" onClick={reset} disabled={!bridge || state === "running" || state === "detecting"}
            title={t("Theme-Studio-Dateien und Einbinde-Zeilen entfernen")}>{t("Auf Standard zurücksetzen")}</button>
          {session && state !== "running" && <button type="button" className="ghost" onClick={undo}>{t("Rückgängig")}</button>}
          <span className="grow" />
          <button type="button" className="ghost" onClick={onClose} disabled={state === "running"}>{state === "done" ? t("Schließen") : t("Abbrechen")}</button>
          {state !== "done" && <button type="button" className="primary" onClick={run} disabled={state !== "ready" || !chosen.size}>
            {state === "running" ? t("Wird angewendet …") : t("Anwenden")}</button>}
          {state === "done" && <button type="button" className="primary" onClick={() => { setResults([]); setExtra([]); setState("ready"); }}>{t("Nochmal")}</button>}
        </div>
      </div>
    </div>
  );
}
