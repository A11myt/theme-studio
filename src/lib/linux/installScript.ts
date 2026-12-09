// install.sh fürs Theme-Paket: macht ohne Desktop-App dasselbe wie „Anwenden → Eingebaut“ (./apply.ts) –
// Theme-Datei nach ~/.config/<programm>/theme-studio.*, markierte Einbinde-Zeile in die Hauptkonfig, nur für
// Programme, die schon eingerichtet sind. Jede geänderte Datei landet vorher in einer Sicherung; --undo stellt sie her.
// Reines bash + awk (überall vorhanden), beachtet XDG_CONFIG_HOME. Getestet in test/installScript.test.ts.
import { palette, type ThemeSettings } from "../color";
import type { Fonts } from "../fonts";
import { t as tr } from "../i18n";
import { LINUX_TARGETS, MARK, OURS } from "./apply";

/** Für bash in einfache Anführungszeichen setzen. */
export const sq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const PATH = "__THEME_PATH__";

export function installScript(name: string, settings: ThemeSettings, fonts?: Fonts): string {
  const c = palette(settings);
  const targets = LINUX_TARGETS.map((t, i) => {
    const [begin, end] = MARK[t.style];
    const eof = `THEME_STUDIO_EOF_${i}`;
    return [
      `# ${t.label}`,
      `target ${sq(t.id)} ${sq(t.label)} ${sq(t.dir)} ${sq(t.file)} ${sq(t.at)} ${t.createMain ? 1 : 0} ${sq(begin)} ${sq(end)} ${sq(t.include(PATH, t.file))} ${sq(tr(t.reload))} ${t.main.map(sq).join(" ")} <<'${eof}'`,
      t.text(name, c, settings, fonts).replace(/\n$/, ""),
      eof,
      // Zusatzdateien (hell + dunkel als Paar); ohne Inhalt = eigene alte Fassung entfernen
      ...(t.extras?.(name, settings) ?? []).map((x, j) => x.text === null
        ? `extra ${sq(t.id)} ${sq(t.dir)} ${sq(x.file)} < /dev/null`
        : [`extra ${sq(t.id)} ${sq(t.dir)} ${sq(x.file)} <<'${eof}_${j}'`, x.text.replace(/\n$/, ""), `${eof}_${j}`].join("\n")),
    ].join("\n");
  }).join("\n\n");

  return `#!/usr/bin/env bash
# Theme Studio – ${name.replace(/\n/g, " ")}
# ${tr("Installiert das Theme in die Linux-Programme, die schon eingerichtet sind:")}
#   ${LINUX_TARGETS.map((t) => t.label).join(", ")}
# ${tr("Je Programm: Theme-Datei theme-studio.* plus eine markierte Einbinde-Zeile in der Hauptkonfig – sonst bleibt deine Konfig unberührt.")}
# ${tr("Geänderte Dateien werden vorher gesichert (~/.config/theme-studio/install-backup/).")}
#
#   bash install.sh            ${tr("zeigt, was passiert, und fragt nach")}
#   bash install.sh --yes      ${tr("ohne Nachfrage")}
#   bash install.sh --dry-run  ${tr("nur anzeigen, nichts schreiben")}
#   bash install.sh --undo     ${tr("letzte Installation rückgängig machen")}
set -euo pipefail

CFG="\${XDG_CONFIG_HOME:-$HOME/.config}"
CFG="\${CFG%/}"
ROOT="$CFG/theme-studio/install-backup"
mode=ask
for a in "$@"; do
  case "$a" in
    -y|--yes) mode=yes ;;
    -n|--dry-run) mode=dry ;;
    --undo) mode=undo ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) printf '%s %s\\n' ${sq(tr("Unbekannte Option:"))} "$a" >&2; exit 2 ;;
  esac
done

short() { case "$1" in "$HOME"/*) printf '~/%s' "\${1#"$HOME"/}" ;; *) printf '%s' "$1" ;; esac; }

if [ "$mode" = undo ]; then
  last=""
  if [ -d "$ROOT" ]; then last=$(find "$ROOT" -mindepth 1 -maxdepth 1 -type d | sort | tail -n 1); fi
  if [ -z "$last" ]; then echo ${sq(tr("Keine Sicherung gefunden – nichts rückgängig zu machen."))}; exit 0; fi
  if [ -d "$last/files" ]; then
    (cd "$last/files" && find . -type f) | while IFS= read -r rel; do
      rel="\${rel#./}"; mkdir -p "$(dirname "$CFG/$rel")"; cp -p "$last/files/$rel" "$CFG/$rel"; echo "↺ $(short "$CFG/$rel")"
    done
  fi
  if [ -f "$last/created.txt" ]; then
    while IFS= read -r rel; do [ -n "$rel" ] && rm -f "$CFG/$rel" && echo "✗ $(short "$CFG/$rel")"; done < "$last/created.txt"
  fi
  rm -rf "$last"
  echo ${sq(tr("Rückgängig gemacht."))}
  exit 0
fi

# --- Bausteine -------------------------------------------------------------------------------------------
BK=""
backup() {   # Datei vor dem ersten Schreiben sichern (oder als neu merken)
  local f="$1" rel="\${1#"$CFG"/}"
  if [ -z "$BK" ]; then
    BK="$ROOT/$(date +%Y%m%d-%H%M%S)"; [ -e "$BK" ] && BK="$BK-$$"
    mkdir -p "$BK/files"; : > "$BK/created.txt"
  fi
  if [ -e "$BK/files/$rel" ] || grep -qxF -- "$rel" "$BK/created.txt"; then return; fi
  if [ -e "$f" ]; then mkdir -p "$(dirname "$BK/files/$rel")"; cp -p "$f" "$BK/files/$rel"
  else printf '%s\\n' "$rel" >> "$BK/created.txt"; fi
}
put() {      # put <datei> <neuer-inhalt-datei>: nur schreiben, wenn sich etwas ändert
  if [ -f "$1" ] && cmp -s "$1" "$2"; then return; fi
  backup "$1"; mkdir -p "$(dirname "$1")"; cat "$2" > "$1"
}
strip() {    # eigene Konfig ohne unseren Block, ohne Leerzeilen am Anfang/Ende
  [ -f "$1" ] || return 0
  tr -d '\\r' < "$1" | awk -v b="$2" -v e="$3" 'index($0,b)==1{s=1;next} s{if(index($0,e)==1)s=0;next} {print}' \\
    | awk 'NF{f=1} f{l[++n]=$0} END{while(n>0 && l[n] ~ /^[ \\t]*$/) n--; for(i=1;i<=n;i++) print l[i]}'
}
place() {    # place <datei> <top|bottom> <begin> <end> <zeile> → neuer Inhalt auf stdout
  local body block; body=$(strip "$1" "$3" "$4"); block="$3"$'\\n'"$5"$'\\n'"$4"
  if [ "$2" = top ]; then printf '%s\\n' "$block"; [ -n "$body" ] && printf '\\n%s\\n' "$body"
  else [ -n "$body" ] && printf '%s\\n\\n' "$body"; printf '%s\\n' "$block"; fi
  return 0
}
alacritty() { # import gehört unter [general]; eigenes import → nicht anfassen (Rückgabe 3)
  local body block; body=$(strip "$1" "$2" "$3"); block="$2"$'\\n'"$4"$'\\n'"$3"
  if printf '%s\\n' "$body" | grep -Eq '^[[:space:]]*import[[:space:]]*='; then return 3; fi
  if printf '%s\\n' "$body" | grep -Eq '^\\[general\\][[:space:]]*(#.*)?$'; then
    printf '%s\\n' "$body" | awk -v blk="$block" '{print} !d && $0 ~ /^\\[general\\][ \\t]*(#.*)?$/ {print blk; d=1}'
  else
    [ -n "$body" ] && printf '%s\\n\\n' "$body"; printf '[general]\\n%s\\n' "$block"
  fi
}

ids=(); labels=(); found=(); mains=(); themes=(); texts=(); ats=(); begins=(); ends=(); lines=(); reloads=()
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
target() {   # target <id> <label> <ordner> <datei> <at> <createMain> <begin> <end> <zeile> <reload> <haupt…>  (Inhalt auf stdin)
  local id="$1" label="$2" dir="$CFG/$3" file="$4" at="$5" create="$6" begin="$7" end="$8" line="$9" reload="\${10}"
  shift 10
  local main="$dir/$1" ok=0 m
  for m in "$@"; do if [ -f "$dir/$m" ]; then main="$dir/$m"; ok=1; break; fi; done
  if [ $ok = 0 ] && [ "$create" = 1 ] && [ -d "$dir" ]; then ok=1; fi
  cat > "$TMP/$id"
  ids+=("$id"); labels+=("$label"); found+=("$ok"); mains+=("$main"); themes+=("$dir/$file"); texts+=("$TMP/$id")
  ats+=("$at"); begins+=("$begin"); ends+=("$end"); lines+=("\${line//${PATH}/$dir/$file}"); reloads+=("$reload")
}

xids=(); xpaths=(); xtexts=()
extra() {    # extra <id> <ordner> <datei>  (Inhalt auf stdin; leer = von Theme Studio angelegte Fassung entfernen)
  local n=\${#xids[@]}
  cat > "$TMP/x$n"; xids+=("$1"); xpaths+=("$CFG/$2/$3"); xtexts+=("$TMP/x$n")
}

# --- Ziele (aus Theme Studio erzeugt) ----------------------------------------------------------------------
${targets}

# --- Ablauf ------------------------------------------------------------------------------------------------
any=0
echo ${sq(tr("Theme Studio – „{name}“", { name: name.replace(/\n/g, " ") }))}
for i in "\${!ids[@]}"; do
  if [ "\${found[$i]}" = 1 ]; then any=1; echo "  ✓ \${labels[$i]}  → $(short "\${themes[$i]}")"
  else echo "  – \${labels[$i]}  ($(short "\${mains[$i]}") ${tr("fehlt")})"; fi
done
if [ $any = 0 ]; then echo ${sq(tr("Keines der Programme ist eingerichtet – nichts zu tun. Die einzelnen Dateien liegen daneben im Ordner linux/."))}; exit 0; fi
if [ "$mode" = dry ]; then echo ${sq(tr("Probelauf – nichts geschrieben."))}; exit 0; fi
if [ "$mode" = ask ]; then
  read -r -p ${sq(tr("Jetzt anwenden? [j/N] "))} ans || ans=""
  case "$ans" in j|J|y|Y|ja|Ja|yes|Yes) ;; *) echo ${sq(tr("Abgebrochen – nichts geändert."))}; exit 0 ;; esac
fi

for i in "\${!ids[@]}"; do
  [ "\${found[$i]}" = 1 ] || continue
  put "\${themes[$i]}" "\${texts[$i]}"
  for j in "\${!xids[@]}"; do
    [ "\${xids[$j]}" = "\${ids[$i]}" ] || continue
    if [ -s "\${xtexts[$j]}" ]; then put "\${xpaths[$j]}" "\${xtexts[$j]}"
    elif [ -f "\${xpaths[$j]}" ] && grep -qF -- ${sq(OURS)} "\${xpaths[$j]}"; then backup "\${xpaths[$j]}"; rm -f "\${xpaths[$j]}"; fi
  done
  out="$TMP/\${ids[$i]}.main"; rc=0
  if [ "\${ids[$i]}" = alacritty ]; then alacritty "\${mains[$i]}" "\${begins[$i]}" "\${ends[$i]}" "\${lines[$i]}" > "$out" || rc=$?
  else place "\${mains[$i]}" "\${ats[$i]}" "\${begins[$i]}" "\${ends[$i]}" "\${lines[$i]}" > "$out"; fi
  if [ $rc = 3 ]; then
    echo "  ⚠ \${labels[$i]}: ${tr("eigenes „import“ gefunden – dort ergänzen:")} \${themes[$i]}"
    continue
  fi
  put "\${mains[$i]}" "$out"
  echo "  ✓ \${labels[$i]}: \${reloads[$i]}"
done
if [ -n "$BK" ]; then echo ${sq(tr("Gesichert in"))} "$(short "$BK")"; echo ${sq(tr("Rückgängig: bash install.sh --undo"))}
else echo ${sq(tr("War schon aktuell – nichts geändert."))}; fi
`;
}
