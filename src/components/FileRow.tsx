// Eine Zeile in der Export-Dateiliste: Name, Hinweis, Kopieren/Speichern – und „Ansehen“ klappt den Inhalt auf,
// damit man vor dem Speichern sieht, was in der Datei steht (Farbwerte mit kleinem Farbfeld).
import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { t } from "../lib/i18n";

const HEX = /(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)(?![0-9a-zA-Z])/g;

/** Text in Stücke teilen; Hex-Farben (#rrggbb, #rrggbbaa) bekommen ein Farbfeld davor. */
export function highlightHex(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(HEX)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    out.push(<span key={i} className="hex"><i aria-hidden="true" style={{ background: m[1] }} />{m[1]}</span>);
    last = i + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function FileRow({ label, hint, filename, text, copy, save }: {
  label: ReactNode;
  hint: string;
  filename: string;
  text: () => string;          // erst beim Aufklappen/Kopieren erzeugen
  copy: (text: string) => void;
  save?: (filename: string, text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const body = open ? text() : "";
  const lines = body ? body.replace(/\n$/, "").split("\n").length : 0;
  return (
    <li className={open ? "open" : undefined}>
      <span><b>{label}</b><small>{hint}</small></span>
      <button type="button" className="ghost icon-btn peek-btn" aria-expanded={open} aria-controls={id}
        aria-label={t(open ? "{name}: Inhalt ausblenden" : "{name}: Inhalt ansehen", { name: filename })}
        title={t(open ? "Inhalt ausblenden" : "Inhalt ansehen")} onClick={() => setOpen((v) => !v)}>
        {open ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
      </button>
      <button type="button" className="ghost" onClick={() => copy(text())}>{t("Kopieren")}</button>
      {save && <button type="button" className="ghost" onClick={() => save(filename, text())}>{t("Speichern")}</button>}
      {open && <div className="file-peek" id={id} role="region" aria-label={t("Inhalt von {name}", { name: filename })}>
        <div className="peek-head"><code>{filename}</code><small>{t(lines === 1 ? "1 Zeile" : "{n} Zeilen", { n: lines })}</small></div>
        <pre tabIndex={0}><code>{highlightHex(body)}</code></pre>
      </div>}
    </li>
  );
}
