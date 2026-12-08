import { useEffect, type CSSProperties } from "react";
import { Archive, Download, Images, Monitor, Palette, Redo2, Settings, SquareTerminal, Type, Undo2 } from "lucide-react";
import { LinuxApply } from "./components/LinuxApply";
import { WindowsApply } from "./components/WindowsApply";
import { Library } from "./components/Library";
import { PromptWizard } from "./components/PromptWizard";
import { UpdateBanner } from "./components/UpdateBanner";
import { SharedBanner } from "./components/SharedBanner";
import { SettingsDialog } from "./components/SettingsDialog";
import { MoreMenu } from "./components/MoreMenu";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { ShareDialog } from "./components/ShareDialog";
import { BackupDialog } from "./components/BackupDialog";
import { ShareSetDialog } from "./components/ShareSetDialog";
import { withOtherMode } from "./lib/share";
import { FirstRun } from "./components/FirstRun";
import { Wallhaven } from "./components/Wallhaven";
import { hasWallhaven, isTauri } from "./lib/platform";
import { storeSettings } from "./lib/settings";
import { SammlungPane } from "./panes/SammlungPane";
import { FarbePane } from "./panes/FarbePane";
import { SchriftPane } from "./panes/SchriftPane";
import { TerminalPane } from "./panes/TerminalPane";
import { VorschauPane } from "./panes/VorschauPane";
import { ExportPane } from "./panes/ExportPane";
import { useStudio } from "./useStudio";
import { t, useLang } from "./lib/i18n";
import { hint, shortcuts } from "./lib/keys";
import { useBackground } from "./lib/background";

const areaIcons = { farbe: Palette, schrift: Type, terminal: SquareTerminal, vorschau: Monitor, export: Download, sammlung: Archive };

export function App() {
  const lang = useLang();          // Sprachwechsel → alles neu zeichnen
  const s = useStudio();
  const { images, themes, imageId, settings, name, setName, busy, toast, wallhaven, setWallhaven, showApply, setShowApply, fonts, app, setApp, showSettings, setShowSettings, showKeys, setShowKeys, prompt, setPrompt, showWizard, setShowWizard, tab, setTab, canUndo, canRedo, undo, redo, urls, image, pal, flash, selectImage, addImages, deleteImage, saveTheme, importTheme, surprise, addTemplates, effSource, importInput, TABS, singleKeys, setSingleKeys, themeName, shareTheme, share, setShare, copyWith, saveFile, saveBinary, arrival, setArrival, backFromShared, libOpen, setLibOpen, showBackup, setShowBackup, shareSet, setShareSet, showSharedAt, saveSharedSet, backupCollection, restoreCollection, systemChoice, setSystemChoice, detected, system } = s;
  const keys = shortcuts();

  useBackground({ themes, lang, windows: system === "windows", fonts, prompt, flash });
  useEffect(() => {
    if (window.matchMedia('(max-width: 900px)').matches) window.scrollTo(0, 0);
  }, [tab]);

  return (
    <div className={`app ${libOpen ? "" : "lib-closed"}`} style={{ "--accent": pal.primary, "--on-accent": pal.on_primary } as CSSProperties}>
      <a className="skip" href="#bereich">{t("Zum Inhalt springen")}</a>
      <header className="top">
        <h1 aria-label="Theme Studio" />{/* kompakte Marke: nur das Farb-Quadrat (::before); Name steht im Fenstertitel */}
        <nav className="tabs-nav" role="tablist" aria-label={t("Bereiche")}
          onKeyDown={(e) => {
            // Pfeiltasten/Pos1/Ende wechseln den Bereich (WAI-ARIA Tabs)
            const i = TABS.findIndex(([id]) => id === tab);
            const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
            if (n === undefined) return;
            e.preventDefault();
            const id = TABS[(n + TABS.length) % TABS.length][0];
            setTab(id);
            requestAnimationFrame(() => document.getElementById(`tab-${id}`)?.focus());
          }}>
          {TABS.map(([id, label], i) => {
            const Icon = areaIcons[id];
            return <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="bereich"
              className={id === "sammlung" ? "tab-lib" : ""}
              tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)} title={hint(t(label), keys.tab(i + 1))}>
              <Icon className="area-icon" size={18} aria-hidden="true" />
              {t(label)}
              {id === "sammlung" && themes.length > 0 && <span className="count" aria-label={t("{n} gespeichert", { n: themes.length })}>{themes.length}</span>}</button>
          })}
        </nav>
        <span className="grow" />
        <div className="tools">
          <button type="button" className="ghost tool library-trigger" aria-pressed={libOpen} aria-label={t('Bildbibliothek')} title={hint(t("Bildbibliothek"), singleKeys ? "B" : undefined)} onClick={() => setLibOpen(!libOpen)}><Images size={17} aria-hidden="true" /><span className="btn-label">{t("Bibliothek")}</span></button>
          <button type="button" className="ghost icon" onClick={undo} disabled={!canUndo} title={hint(t("Rückgängig"), keys.undo)} aria-label={t("Rückgängig")}><Undo2 size={16} aria-hidden="true" /></button>
          <button type="button" className="ghost icon" onClick={redo} disabled={!canRedo} title={hint(t("Wiederholen"), keys.redo)} aria-label={t("Wiederholen")}><Redo2 size={16} aria-hidden="true" /></button>
          <MoreMenu text={t("Mehr")} items={[
            { label: t("Zufälliges Theme"), hint: singleKeys ? "Z" : undefined, onSelect: surprise },
            { label: t("Theme-Datei importieren …"), onSelect: () => importInput.current?.click() },
            { label: t("Teilen …"), onSelect: () => shareTheme(themeName, settings, fonts, image ? urls[image.id] : undefined) },
            { label: t("Tastenkürzel"), hint: singleKeys ? "?" : undefined, onSelect: () => setShowKeys(true) },
          ]} />
          <input ref={importInput} type="file" accept=".json,application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importTheme(f); e.target.value = ""; }} />
          <button type="button" className="ghost tool" onClick={() => setShowSettings(true)} aria-label={t("Einstellungen")} title={t("Einstellungen")}><Settings size={16} aria-hidden="true" /><span className="btn-label">{t("Einstellungen")}</span></button>
        </div>
        <span className="top-sep" aria-hidden="true" />
        <div className="project-actions"><span className="theme-swatch" style={{ background: pal.primary }} aria-hidden="true" />
        <input className="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Name des Themes")} aria-label={t("Name des Themes")} />
        <button type="button" className={isTauri ? "ghost" : "primary"} onClick={saveTheme} title={hint(t("Im Studio speichern"), keys.save)}>{t("Speichern")}</button>
        {isTauri && <button type="button" className="primary" onClick={() => setShowApply(true)} title={t("Auf diesem Rechner anwenden ({sys})", { sys: system === "windows" ? "Windows" : "Linux" })}>{t("Anwenden")}</button>}
        </div>
      </header>

      {libOpen && <Library images={images} urls={urls} selectedImage={imageId} busy={busy}
        onAddImages={addImages} onWallhaven={() => setWallhaven({})} onSelectImage={(id) => { const i = images.find((x) => x.id === id); if (i) selectImage(i); }}
        onDeleteImage={deleteImage} onAddTemplates={addTemplates} />}

      <main className="main" id="bereich" tabIndex={-1} role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <UpdateBanner />
        {arrival && <SharedBanner arrival={arrival} settings={settings} themes={themes} onSave={() => void saveTheme()} onSaveAll={() => void saveSharedSet()} onShow={showSharedAt}
          onWallpaper={hasWallhaven ? () => setWallhaven({ color: effSource }) : undefined}
          onBack={backFromShared} onClose={() => setArrival(null)} />}
        {tab === "sammlung" && <SammlungPane s={s} />}
        {tab === "farbe" && <FarbePane s={s} />}
        {tab === "schrift" && <SchriftPane s={s} />}
        {tab === "terminal" && <TerminalPane s={s} />}
        {tab === "vorschau" && <VorschauPane s={s} />}
        {tab === "export" && <ExportPane s={s} />}
      </main>

      {wallhaven && <Wallhaven wallpaperDir={app.wallpaperDir} initialColor={wallhaven.color}
        themeColors={[effSource, ...(image?.sources ?? [])]} onClose={() => setWallhaven(false)} onPick={(f) => addImages([f])} />}
      {showWizard && <PromptWizard value={prompt} c={pal} fonts={fonts} start={typeof showWizard === "string" ? showWizard : undefined} onClose={() => setShowWizard(false)}
        onDone={(o) => { setPrompt(o); flash(t("Prompt übernommen")); }} />}
      {showApply && (system === "windows"
        ? <WindowsApply name={themeName} settings={settings} fonts={fonts} image={image} prompt={prompt} wallpaperDir={app.wallpaperDir} onClose={() => setShowApply(false)} />
        : <LinuxApply name={themeName} settings={settings} fonts={fonts} image={image} prompt={prompt} wallpaperDir={app.wallpaperDir} onClose={() => setShowApply(false)} />)}
      {shareSet && <ShareSetDialog themes={shareSet} onClose={() => setShareSet(null)} onCopy={(text, msg) => void copyWith(text, msg)} onDownload={saveFile} />}
      {share && <ShareDialog {...share} onClose={() => setShare(null)}
        onSharePair={() => { setShare(null); setShareSet(withOtherMode(share, (m) => (m === "dark" ? t("dunkel") : t("hell")))); }} onCopy={(text, msg) => void copyWith(text, msg)} onDownload={saveFile} onDownloadBytes={saveBinary} onFlash={flash} />}
      {showBackup && <BackupDialog themes={themes} images={images} onBackup={backupCollection} onRestore={restoreCollection} onClose={() => setShowBackup(false)} />}
      {showKeys && <ShortcutsDialog singleKeys={singleKeys} onClose={() => setShowKeys(false)} />}
      {showSettings && <SettingsDialog value={app} singleKeys={singleKeys} onSingleKeys={setSingleKeys}
        system={systemChoice ?? "auto"} detected={detected} onSystem={setSystemChoice} onClose={() => setShowSettings(false)}
        onBackup={() => { setShowSettings(false); setShowBackup(true); }}
        onSave={(s) => { setApp(s); storeSettings(s); flash(t("Einstellungen gespeichert")); }} />}
      {isTauri && systemChoice === null && <FirstRun detected={detected} onChoose={setSystemChoice} />}
      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}

