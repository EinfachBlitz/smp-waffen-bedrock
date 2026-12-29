// SMP Waffen – Raumschiff, Etappe 6: Überwachungskameras und Bildschirme.
// Bilder auf Blöcken gehen in Bedrock nicht. Darum schaut der Spieler live durch die Kamera, und das Schiffsmodell
// steht als kleines Hologramm aus Lichtpunkten vor dem Bildschirm. Beides braucht einen Bordcomputer im Schiff.

import { MolangVariableMap, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { NS, SCREEN, SHIP } from "./config.js";
import { safe } from "./util.js";
import { show } from "./ui.js";
import { capacity, hasComputer } from "./ship_power.js";

const DIR = "minecraft:cardinal_direction";
const LOOK = { north: [0, -1, 180], south: [0, 1, 0], west: [-1, 0, 90], east: [1, 0, -90] };
const lookOf = (block) => LOOK[safe("Richtung", () => block?.permutation.getState(DIR))] ?? LOOK.south;
const xyz = (k) => k.split(",").map(Number);
const bar = (p, t) => safe("Hinweis", () => p.onScreenDisplay.setActionBar(t));

// --- Menü ---------------------------------------------------------------------------------------
/** at = angetippter Block (Bildschirm oder Bordcomputer), ok = Schiff steht noch */
export function screenMenu(p, s, at, ok) {
  if (!hasComputer(s)) return bar(p, "§eDer Bildschirm braucht einen Bordcomputer im Schiff.");
  const f = new ActionFormData().title("Bildschirm").body("Was soll der Bildschirm zeigen?")
    .button("Kameras").button("Energie").button("Schiffsmodell").button("Fertig");
  show(p, f, (r) => {
    if (!ok()) return;
    if (r.selection === 0) cameraMenu(p, s, at, ok);
    else if (r.selection === 1) energyMenu(p, s, at, ok);
    else if (r.selection === 2) hologram(p, s, at, ok);
  }, "Bildschirm");
}
function cameraMenu(p, s, at, ok) {
  const cams = [...s.dev].filter(([, d]) => d.k === "cam" && !d.x);
  if (!cams.length) return bar(p, "§eIm Schiff ist keine Kamera an.");
  const f = new ActionFormData().title("Kameras").body("Durch welche Kamera willst du schauen?\nZurück: Schleichen");
  cams.forEach(([, d], i) => f.button(d.n ?? `Kamera ${i + 1}`));
  f.button("Zurück");
  show(p, f, (r) => {
    if (!ok()) return;
    const cam = cams[r.selection];
    if (cam) watch(p, s, cam[0], cam[1].n ?? `Kamera ${r.selection + 1}`, ok);
    else screenMenu(p, s, at, ok);
  }, "Kameras");
}
function energyMenu(p, s, at, ok) {
  const cells = [...s.dev.values()].filter((d) => d.k === "cell");
  const pct = capacity(s) ? Math.round(((s.en ?? 0) / capacity(s)) * 100) : 0;
  const n = Math.round(pct / 10);
  const lines = cells.map((d, i) => `${d.n ?? `Speicher ${i + 1}`}: ${d.x ? "§7aus§r" : `§a${"|".repeat(n)}§8${"|".repeat(10 - n)}§r ${pct} %`}`);
  const f = new ActionFormData().title("Energie").body(lines.join("\n") || "Kein Energiespeicher im Schiff.").button("Zurück");
  show(p, f, () => ok() && screenMenu(p, s, at, ok), "Energie");
}

// --- Kamera ---------------------------------------------------------------------------------------
const watching = new Map(); // Spieler-ID → { p, until, valid }
function watch(p, s, key, name, ok) {
  const [x, y, z] = xyz(key);
  const l = { x: s.x + x, y: s.y + y, z: s.z + z };
  const block = safe("Kamera", () => p.dimension.id === s.d && p.dimension.getBlock(l));
  if (block?.typeId !== SHIP.camera) return bar(p, "§cDie Kamera antwortet nicht.");
  const [dx, dz, yaw] = lookOf(block);
  p.camera.setCamera("minecraft:free", {
    location: { x: l.x + 0.5 + dx * 0.55, y: l.y + 0.5, z: l.z + 0.5 + dz * 0.55 },
    rotation: { x: SCREEN.cameraTilt, y: yaw },
  });
  const valid = () => ok() && s.dev.get(key)?.k === "cam" && !s.dev.get(key).x && p.dimension.id === s.d;
  watching.set(p.id, { p, name, until: system.currentTick + SCREEN.cameraTicks, valid });
}
system.runInterval(() => {
  for (const [id, w] of watching) {
    safe("Kamera", () => {
      if (!w.p.isValid) return watching.delete(id); // nach dem Wiederkommen ist die Sicht von selbst normal
      if (w.p.isSneaking || system.currentTick >= w.until || !w.valid()) {
        watching.delete(id);
        w.p.camera.clear();
        return bar(w.p, "§7Kamera aus");
      }
      bar(w.p, `§c● §f${w.name}  §7| Schleichen = zurück`);
    });
  }
}, 5);

// --- Hologramm ------------------------------------------------------------------------------------
const COLOR = { hull: [0.75, 0.82, 0.95], gone: [1, 0.1, 0.1], weak: [1, 0.85, 0.1], shield: [0.2, 1, 0.35], laser: [0.2, 0.45, 1] };
const holos = new Map(); // Schiff-ID → Lauf-Nummer
function colorOf(s, k) {
  const kind = s.dev.get(k)?.k;
  if (kind === "shield") return COLOR.shield;
  if (kind === "laser") return COLOR.laser;
  if (k === "0,0,0" || kind === "cell" || kind === "pc") return COLOR.weak; // ohne diese Teile fällt das Schiff aus
  return COLOR.hull;
}
function hologram(p, s, at, ok) {
  const dim = p.dimension;
  const [dx, dz] = at.screen ? lookOf(dim.getBlock(at)) : [0, 0];
  const points = [...s.blocks.keys()].map((k) => [xyz(k), colorOf(s, k)]).concat((s.br ?? []).map((k) => [xyz(k), COLOR.gone]));
  const lo = [0, 1, 2].map((i) => Math.min(...points.map(([r]) => r[i]))), hi = [0, 1, 2].map((i) => Math.max(...points.map(([r]) => r[i])));
  const step = Math.min(0.25, SCREEN.holoSize / (Math.max(...hi.map((h, i) => h - lo[i])) + 1));
  const mid = { x: at.x + 0.5 + dx * 2.2, y: at.y + (at.screen ? 0.8 : 2.4), z: at.z + 0.5 + dz * 2.2 };
  const vars = new Map();
  const varsOf = (c) => {
    if (!vars.has(c)) {
      const v = new MolangVariableMap();
      v.setColorRGB("variable.color", { red: c[0], green: c[1], blue: c[2] });
      v.setFloat("variable.size", step * 0.55);
      vars.set(c, v);
    }
    return vars.get(c);
  };
  const run = system.currentTick;
  holos.set(s.id, run);
  bar(p, "§fHülle  §eSchwachstellen  §cZerstört  §aSchild  §9Laser");
  let left = SCREEN.holoRounds;
  const draw = () => safe("Hologramm", () => {
    if (left-- <= 0 || holos.get(s.id) !== run || !ok()) {
      if (holos.get(s.id) === run) holos.delete(s.id);
      return;
    }
    for (const [r, c] of points) {
      const [x, y, z] = r.map((n, i) => (n - (lo[i] + hi[i]) / 2) * step);
      dim.spawnParticle(`${NS}:holo`, { x: mid.x + x, y: mid.y + y, z: mid.z + z }, varsOf(c));
    }
    system.runTimeout(draw, 20);
  });
  draw();
}
