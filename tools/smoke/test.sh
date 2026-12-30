#!/usr/bin/env bash
# SMP Waffen – Stub-Tests: lädt die Scripts mit einem nachgebauten @minecraft/server (mock.mjs) und spielt die Fähigkeiten durch.
# Prüft nur die Logik, nicht das Spiel. Aufruf aus dem Projektordner:  bash tools/smoke/test.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
cp tools/smoke/*.mjs "$D"/
mkdir "$D/scripts" && cp addon/behavior_packs/smp_waffen_bp/scripts/*.js "$D/scripts/"
sed -i -e 's#"@minecraft/server"#"../mock.mjs"#' -e 's#"@minecraft/server-ui"#"../mock-ui.mjs"#' "$D"/scripts/*.js
cd "$D"
# Alle Tests gleichzeitig, danach auswerten: Absturz, „FEHLER …“, „Fehler: n“ oder „Warnungen: n“ (n > 0) → Exit 1
TESTS="abilities god extras stats dragon mineblox economy ranks rewards ship"
for t in $TESTS; do (rc=0; node "$t.mjs" >"$t.log" 2>&1 || rc=$?; echo "$rc" >"$t.rc") & done
wait
bad=""
for t in $TESTS; do
  echo "== $t"
  grep -v "SMP Waffen geladen" "$t.log" || true
  if [ "$(cat "$t.rc")" != 0 ] || ! grep -q . "$t.log" || grep -qE "FEHLER|Fehler: [1-9]|Warnungen: [1-9]|^WARN" "$t.log"; then bad="$bad $t"; fi
done
if [ -n "$bad" ]; then echo "TESTS FEHLGESCHLAGEN:$bad" >&2; exit 1; fi
echo "TESTS OK"
