#!/usr/bin/env bash
# SMP Waffen – Stand bauen: erzeugen, prüfen, exportieren.
# Aufruf aus dem Projektordner:  bash tools/export.sh
# Ergebnis: dist/smp_waffen-<v>.mcaddon und dist/<v>/{smp_waffen_bp,smp_waffen_rp,world_behavior_packs.json,world_resource_packs.json}
# Version vorher mit `node tools/bump.mjs <v>` setzen.
# Optional: MCT=<Pfad zu mct> (Minecraft Creator Tools) für `mct validate`; ohne MCT wird die Prüfung übersprungen.
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/gen.mjs
python3 -B tools/textures.py >/dev/null
for f in addon/behavior_packs/smp_waffen_bp/scripts/*.js tools/*.mjs; do node --check "$f"; done
LOG=$(mktemp); trap 'rm -f "$LOG"' EXIT
if bash tools/smoke/test.sh >"$LOG" 2>&1; then grep -E "^==|Warnungen|^TESTS" "$LOG"; else
  grep -E "^==|FEHLER|Fehler: [1-9]|Warnungen: [1-9]|^WARN|Error" "$LOG" || cat "$LOG"
  echo "Export abgebrochen: Tests fehlgeschlagen" >&2; exit 1
fi
if [ -n "${MCT:-}" ]; then "$MCT" --offline validate -i addon </dev/null | tail -5; else echo "mct validate übersprungen (MCT nicht gesetzt)"; fi
V=$(node -p "require('./addon/behavior_packs/smp_waffen_bp/manifest.json').header.version.join('.')")
OUT="dist/$V"
rm -rf "$OUT" "dist/smp_waffen-$V.mcaddon"
mkdir -p "$OUT"
cp -r addon/behavior_packs/smp_waffen_bp addon/resource_packs/smp_waffen_rp "$OUT/"
python3 -B - "$OUT" "dist/smp_waffen-$V.mcaddon" <<'PY'
import sys, zipfile, pathlib
out, target = pathlib.Path(sys.argv[1]), sys.argv[2]
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
    for pack in ("smp_waffen_bp", "smp_waffen_rp"):
        for f in sorted((out / pack).rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(out).as_posix())
PY
node -e '
const fs = require("fs"); const out = process.argv[1];
const bp = require("./addon/behavior_packs/smp_waffen_bp/manifest.json").header;
const rp = require("./addon/resource_packs/smp_waffen_rp/manifest.json").header;
fs.writeFileSync(out + "/world_behavior_packs.json", JSON.stringify([{ pack_id: bp.uuid, version: bp.version }], null, 2) + "\n");
fs.writeFileSync(out + "/world_resource_packs.json", JSON.stringify([{ pack_id: rp.uuid, version: rp.version }], null, 2) + "\n");
' "$OUT"
grep -q 'export const DEBUG = true' addon/behavior_packs/smp_waffen_bp/scripts/config.js && echo "HINWEIS: DEBUG ist an"
echo "fertig: $OUT"; ls "$OUT"
