#!/usr/bin/env node
// SMP Waffen – setzt die Pack-Version in beiden manifest.json (Header, Module, Abhängigkeit BP → RP).
// Aufruf:  node tools/bump.mjs 0.2.0
// Die world_*_packs.json auf dem Server müssen dieselbe Version bekommen (Teil 5/6).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ver = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(ver ?? "")) {
  console.error("Aufruf: node tools/bump.mjs <x.y.z>");
  process.exit(2);
}
const arr = ver.split(".").map(Number);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bpFile = path.join(ROOT, "addon/behavior_packs/smp_waffen_bp/manifest.json");
const rpFile = path.join(ROOT, "addon/resource_packs/smp_waffen_rp/manifest.json");
const bp = JSON.parse(fs.readFileSync(bpFile, "utf8"));
const rp = JSON.parse(fs.readFileSync(rpFile, "utf8"));
for (const m of [bp, rp]) {
  m.header.version = arr;
  for (const mod of m.modules) mod.version = arr;
}
for (const d of bp.dependencies) if (d.uuid === rp.header.uuid) d.version = arr;
fs.writeFileSync(bpFile, JSON.stringify(bp, null, 2) + "\n");
fs.writeFileSync(rpFile, JSON.stringify(rp, null, 2) + "\n");
console.log(`Version ${ver}: BP ${bp.header.uuid}, RP ${rp.header.uuid}`);
