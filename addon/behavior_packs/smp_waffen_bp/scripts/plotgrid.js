// SMP Waffen – Plotwelt: Raster, Plot-Daten (Weltdaten) und Rechteprüfung.
// Keine Ereignisse hier, nur Rechnen und Speichern (wird von mineblox.js, plots.js, dragon.js, tools.js benutzt).

import { PlayerPermissionLevel, world } from "@minecraft/server";
import { MINEBLOX as M } from "./config.js";
import { safe } from "./util.js";

export const DIM = M.dimension;
export const CELL = M.plotSize + 2 + M.road; // 37
const LEFT = 2; // Wegblöcke vor dem Rand je Zelle (Rest des Wegs liegt am Ende der Zelle)
const OFF = LEFT + 1 + Math.floor(M.plotSize / 2); // 18: Zelle gx liegt um x = gx * CELL

export const isOp = (p) => (safe("Op-Prüfung", () => p?.playerPermissionLevel) ?? 0) >= PlayerPermissionLevel.Operator;
export const nameKey = (name) => String(name ?? "").trim().toLowerCase();
export const inMineblox = (dimOrEntity) => (dimOrEntity?.dimension?.id ?? dimOrEntity?.id) === DIM;

/** Zelle und Lage innerhalb der Zelle für eine Achse: kind = "road" | "border" | "plot" */
export function axis(v) {
  const b = Math.floor(v);
  const g = Math.floor((b + OFF) / CELL);
  const m = b + OFF - g * CELL;
  const kind = m < LEFT || m > LEFT + 1 + M.plotSize ? "road" : m === LEFT || m === LEFT + 1 + M.plotSize ? "border" : "plot";
  return { g, m, kind };
}

/** Was liegt an (x, z)? { kind: "road"|"border"|"plot"|"spawn", gx, gz } (spawn = Plotfläche der Zelle 0,0) */
export function cellAt(x, z) {
  const ax = axis(x);
  const az = axis(z);
  let kind;
  if (ax.kind === "plot" && az.kind === "plot") kind = "plot";
  else if (ax.kind === "road" || az.kind === "road") kind = "road";
  else kind = "border";
  if (kind === "plot" && ax.g === 0 && az.g === 0) kind = "spawn";
  return { kind, gx: ax.g, gz: az.g };
}

/** Plotfläche der Zelle: kleinste/größte x und z (Blockkoordinaten) */
export function plotBounds(gx, gz) {
  const x0 = gx * CELL - OFF + LEFT + 1;
  const z0 = gz * CELL - OFF + LEFT + 1;
  return { x0, z0, x1: x0 + M.plotSize - 1, z1: z0 + M.plotSize - 1 };
}

/** Teleport-Ziel eines Plots: Weg südlich vor dem Plot, Blick nach Norden auf das Plot */
export function plotHome(gx, gz) {
  const b = plotBounds(gx, gz);
  return { x: Math.floor((b.x0 + b.x1) / 2) + 0.5, y: M.surfaceY + 1, z: b.z1 + 3 + 0.5, yaw: 180 };
}

export const insideBorder = (gx, gz) => Math.abs(gx) <= M.borderCells && Math.abs(gz) <= M.borderCells;

// --- Plot-Daten ------------------------------------------------------------------------
// Je Plot eine Welt-Eigenschaft "smpw:plot:<gx>,<gz>" = { o: Anzeigename, k: Schlüssel, t: [Namen mit Rechten], s: laufende Nummer }
const PREFIX = "smpw:plot:";
let plots; // Map "gx,gz" → Daten
let seq = 0;

function load() {
  if (plots) return plots;
  plots = new Map();
  safe("Plots laden", () => {
    for (const id of world.getDynamicPropertyIds()) {
      if (!id.startsWith(PREFIX)) continue;
      const raw = world.getDynamicProperty(id);
      if (typeof raw !== "string") continue;
      const d = safe("Plot lesen", () => JSON.parse(raw));
      if (!d?.k) continue;
      d.t ??= [];
      plots.set(id.slice(PREFIX.length), d);
      seq = Math.max(seq, d.s ?? 0);
    }
  });
  return plots;
}

const save = (key, d) => safe("Plot speichern", () => world.setDynamicProperty(PREFIX + key, d ? JSON.stringify(d) : undefined));
export const plotKey = (gx, gz) => `${gx},${gz}`;

export function getPlot(gx, gz) {
  return load().get(plotKey(gx, gz));
}

/** Plots eines Spielers in Reihenfolge des Beanspruchens: [{ gx, gz, d }] */
export function plotsOf(name) {
  const k = nameKey(name);
  const out = [];
  for (const [key, d] of load()) {
    if (d.k !== k) continue;
    const [gx, gz] = key.split(",").map(Number);
    out.push({ gx, gz, d });
  }
  return out.sort((a, b) => (a.d.s ?? 0) - (b.d.s ?? 0));
}

/** Fremde Plots, auf denen der Spieler Rechte hat */
export function trustedPlotsOf(name) {
  const k = nameKey(name);
  const out = [];
  for (const [key, d] of load()) {
    if (d.k === k || !d.t.some((t) => nameKey(t) === k)) continue;
    const [gx, gz] = key.split(",").map(Number);
    out.push({ gx, gz, d });
  }
  return out.sort((a, b) => a.d.k.localeCompare(b.d.k) || (a.d.s ?? 0) - (b.d.s ?? 0));
}

/** Nächstes freies Plot: Ring um Ring um den Spawn, im Ring zuerst die nächsten */
export function nextFreePlot() {
  const all = load();
  for (let r = 1; r <= M.borderCells; r++) {
    const ring = [];
    for (let gx = -r; gx <= r; gx++)
      for (let gz = -r; gz <= r; gz++) if (Math.max(Math.abs(gx), Math.abs(gz)) === r) ring.push({ gx, gz });
    ring.sort((a, b) => a.gx * a.gx + a.gz * a.gz - (b.gx * b.gx + b.gz * b.gz) || Math.atan2(a.gx, -a.gz) - Math.atan2(b.gx, -b.gz));
    const free = ring.find((c) => !all.has(plotKey(c.gx, c.gz)));
    if (free) return free;
  }
  return undefined;
}

export function claimPlot(gx, gz, ownerName) {
  const d = { o: String(ownerName), k: nameKey(ownerName), t: [], s: ++seq };
  load().set(plotKey(gx, gz), d);
  save(plotKey(gx, gz), d);
  return d;
}

/** Rechte geben (add = true) oder entziehen; true, wenn sich etwas geändert hat */
export function setTrust(gx, gz, name, add) {
  const d = getPlot(gx, gz);
  if (!d) return false;
  const k = nameKey(name);
  const has = d.t.some((t) => nameKey(t) === k);
  if (add === has) return false;
  d.t = add ? [...d.t, String(name)] : d.t.filter((t) => nameKey(t) !== k);
  save(plotKey(gx, gz), d);
  return true;
}

/** Darf der Spieler an diesem Ort bauen, abbauen und Blöcke benutzen? (außerhalb der Plotwelt immer ja) */
export function canBuildAt(player, dimension, loc) {
  if (dimension?.id !== DIM) return true;
  if (isOp(player)) return true;
  const c = cellAt(loc.x, loc.z);
  if (c.kind !== "plot") return false;
  const d = getPlot(c.gx, c.gz);
  if (!d) return false;
  const k = nameKey(player.name);
  return d.k === k || d.t.some((t) => nameKey(t) === k);
}

// Nur für Tests
export function __resetPlots() {
  plots = undefined;
  seq = 0;
}
