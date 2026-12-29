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
for t in abilities god extras stats dragon mineblox economy ranks rewards ship; do echo "== $t"; node "$t.mjs" 2>&1 | grep -v "SMP Waffen geladen"; done
