// SMP Waffen – Raumschiff, Etappe 4: Laser und Schutzschild.
// Laser: Zielgerät (smpw:laser_remote) benutzen → alle Laser des Schiffs schießen in Blickrichtung. Mit Bordcomputer zielen sie auf andere Schiffe.
// Kaputt gehen nur Blöcke im Weltraum und Blöcke anderer Raumschiffe (Entscheidung EinfachBlitz 26.12.2026). Steuerkern und Pilotensitz bleiben immer heil.

import { MolangVariableMap, system, world } from "@minecraft/server";
import { NS, SHIP, WEAPON as W } from "./config.js";
import { safe } from "./util.js";
import { bar, blockIn, fleet, flights, mayUse, partGone, shipAt, turn } from "./ship.js";
import { LASER_COLORS, hasComputer, laserSize, lasers, shieldRadius } from "./ship_power.js";
import { inSpace } from "./space.js";
import { inSpawnZoneAt } from "./zone.js";
import { inMineblox } from "./plotgrid.js";

const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const parse = (k) => k.split(",").map(Number);

/** Weltort (Blockmitte) eines Schiffsblocks, geparkt oder im Flug */
function placeOf(s, k) {
  const [x, y, z] = parse(k);
  const fl = flights.get(s.id);
  if (!fl) return { x: s.x + x + 0.5, y: s.y + y + 0.5, z: s.z + z + 0.5 };
  if (!fl.carrier?.isValid) return undefined;
  const o = turn([x - fl.seat[0], y - fl.seat[1], z - fl.seat[2]], fl.turns);
  const l = fl.carrier.location;
  return { x: l.x + o[0], y: l.y + o[1] + 0.5, z: l.z + o[2] };
}
const dimId = (s) => flights.get(s.id)?.dim.id ?? s.d;
const around = (s, dim) => dimId(s) === dim.id && (!s.f || flights.has(s.id));

// --- Laser ------------------------------------------------------------------------------------
/** Schiff, das der Spieler gerade steuert, sonst das nächste eigene geparkte Schiff in der Nähe */
function shipOf(p) {
  for (const fl of flights.values()) if (fl.p.id === p.id) return fl.phase === "flug" ? fl.s : undefined;
  let best, near = W.remoteRange;
  for (const s of fleet()) {
    if (s.f || s.d !== p.dimension.id || !mayUse(p, s)) continue;
    const d = len(add(p.location, { x: s.x, y: s.y, z: s.z }, -1));
    if (d < near) [best, near] = [s, d];
  }
  return best;
}
/** Bordcomputer: anderes Schiff nahe der Blickrichtung (bis 12°) → Zielpunkt */
function aim(s, p, dim, eye, dir) {
  if (!hasComputer(s)) return undefined;
  let best, angle = W.aimDegrees;
  for (const t of fleet()) {
    if (t.id === s.id || !around(t, dim)) continue;
    // irgendein Block, der kaputtgehen kann, möglichst nah am Kern
    const k = [...t.blocks.keys()].filter((x) => x !== "0,0,0").sort((a, b) => len3(a) - len3(b))[0];
    const c = k && placeOf(t, k);
    if (!c) continue;
    const v = add(c, eye, -1), d = len(v);
    if (d > W.range || d < 1) continue;
    const a = (Math.acos(Math.min(1, (v.x * dir.x + v.y * dir.y + v.z * dir.z) / d)) * 180) / Math.PI;
    if (a < angle) [best, angle] = [c, a];
  }
  return best;
}
const len3 = (k) => Math.hypot(...parse(k));

/** Strahl verfolgen: { dist, pos, ship, block, shield } */
function trace(s, dim, from, dir) {
  const others = fleet().filter((t) => t.id !== s.id && around(t, dim));
  const shields = others.map((t) => ({ t, r: shieldRadius(t), c: placeOf(t, "0,0,0") }))
    .filter((x) => x.r > 0 && x.c && len(add(from, x.c, -1)) > x.r); // von innen schießt man durch
  const flying = others.filter((t) => flights.has(t.id));
  for (let d = 0.5; d <= W.range; d += 0.5) {
    const pos = add(from, dir, d);
    const sh = shields.find((x) => len(add(pos, x.c, -1)) <= x.r);
    if (sh) return { dist: d, pos, shield: sh.t };
    for (const t of flying) if (blockIn(flights.get(t.id), pos)) return { dist: d, pos, hit: true };
    const cell = { x: Math.floor(pos.x), y: Math.floor(pos.y), z: Math.floor(pos.z) };
    const b = safe("Strahl", () => dim.getBlock(cell));
    if (!b) return { dist: d, pos }; // nicht geladen oder außerhalb der Welt
    if (b.isAir || b.isLiquid || shipAt(dim.id, cell)?.id === s.id) continue;
    return { dist: d, pos, hit: true };
  }
  return { dist: W.range, pos: add(from, dir, W.range) };
}
const KEEP = /bedrock|barrier|command_block|structure_block|_portal$|end_portal/;
/** Kugel mit Durchmesser size zerstören: im Weltraum alles, sonst nur Teile anderer Schiffe */
function blast(s, dim, pos, size) {
  const r = Math.max(0.5, size / 2), n = Math.ceil(r);
  let count = 0;
  const targets = fleet().filter((t) => t.id !== s.id && flights.has(t.id) && around(t, dim));
  for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) {
    if (x * x + y * y + z * z > r * r) continue;
    const at = { x: pos.x + x, y: pos.y + y, z: pos.z + z };
    for (const t of targets) {
      const k = blockIn(flights.get(t.id), at);
      if (k && partGone(t, k)) count++;
    }
    const cell = { x: Math.floor(at.x), y: Math.floor(at.y), z: Math.floor(at.z) };
    const b = safe("Treffer", () => dim.getBlock(cell));
    if (!b || b.isAir || KEEP.test(b.typeId)) continue;
    const owner = shipAt(dim.id, cell);
    if (owner?.id === s.id || (!owner && !inSpace(dim)) || inSpawnZoneAt(dim, cell)) continue;
    if (owner && (b.typeId === SHIP.core || b.typeId === SHIP.seat)) continue;
    // Kisten: Inhalt fällt heraus statt zu verschwinden
    if (safe("Inhalt", () => b.getComponent("minecraft:inventory"))) dim.runCommand(`setblock ${cell.x} ${cell.y} ${cell.z} air destroy`);
    else b.setType("minecraft:air");
    if (owner) partGone(owner, `${cell.x - owner.x},${cell.y - owner.y},${cell.z - owner.z}`);
    count++;
  }
  return count;
}
function beam(dim, from, dir, dist, color, size) {
  const [red, green, blue] = LASER_COLORS[color]?.[1] ?? LASER_COLORS[0][1];
  const vars = new MolangVariableMap();
  vars.setColorRGB("variable.color", { red, green, blue });
  vars.setFloat("variable.size", 0.08 + size * 0.06);
  const stepLen = Math.max(0.5, dist / 60);
  for (let d = 0.5; d <= dist; d += stepLen) safe("Strahl zeigen", () => dim.spawnParticle(`${NS}:laser`, add(from, dir, d), vars));
}

const ready = new Map(); // Schiff → Tick
export function fire(p) {
  const dim = p.dimension;
  if (inMineblox(dim)) return;
  const s = shipOf(p);
  if (!s) return bar(p, "§eDazu musst du im Raumschiff sitzen oder daneben stehen.");
  const guns = lasers(s);
  if (!guns.length) return bar(p, "§eAn deinem Schiff ist kein eingeschalteter Laser.");
  if ((ready.get(s.id) ?? 0) > system.currentTick) return;
  const eye = p.getHeadLocation(), dir = p.getViewDirection();
  const goal = aim(s, p, dim, eye, dir) ?? add(eye, dir, W.range);
  let shot = 0, broken = 0, blocked = false;
  for (const [k, d] of guns) {
    const size = laserSize(s, d);
    const cost = size * W.laserUse;
    if (!size || s.en < cost) continue;
    const from = placeOf(s, k);
    if (!from) continue;
    const v = add(goal, from, -1), l = len(v);
    const n = { x: v.x / l, y: v.y / l, z: v.z / l };
    const start = add(from, n, 0.9);
    s.en -= cost;
    shot++;
    const t = trace(s, dim, start, n);
    beam(dim, start, n, t.dist, d.c ?? 0, size);
    if (t.shield) {
      // Der Schild schluckt den Schuss und verliert dabei Energie
      t.shield.en = Math.max(0, t.shield.en - size * W.shieldHit);
      safe("Schild-Ton", () => dim.playSound("random.anvil_land", t.pos, { pitch: 1.8, volume: 0.6 }));
      blocked = true;
    } else if (t.hit) {
      broken += blast(s, dim, t.pos, size);
      safe("Treffer zeigen", () => dim.spawnParticle("minecraft:large_explosion", t.pos));
      safe("Treffer-Ton", () => dim.playSound("random.explode", t.pos, { volume: 0.6 }));
    }
  }
  if (!shot) return bar(p, "§cZu wenig Energie für die Laser.");
  ready.set(s.id, system.currentTick + W.cooldownTicks);
  safe("Laser-Ton", () => dim.playSound("beacon.power", p.location, { pitch: 2, volume: 0.8 }));
  bar(p, broken ? `§aTreffer! ${broken} Blöcke zerstört` : blocked ? "§eDer Schild hat den Laser aufgehalten!" : "§7Nichts zerstört");
}
world.afterEvents.itemUse.subscribe((ev) => safe("Zielgerät", () => ev.itemStack?.typeId === `${NS}:laser_remote` && fire(ev.source)));

// --- Schutzschild zeigen --------------------------------------------------------------------------
const balls = new Map(); // Schiff-ID → { e, host } (host = Träger im Flug, sonst "park")
function dropBall(id) {
  const b = balls.get(id);
  if (b) safe("Schild weg", () => b.e.isValid && b.e.remove());
  balls.delete(id);
}
function showShield(s) {
  const r = shieldRadius(s);
  const fl = flights.get(s.id);
  if (!r || (s.f && fl?.phase !== "flug")) return dropBall(s.id);
  const host = fl ? fl.carrier.id : "park";
  let b = balls.get(s.id);
  if (b && (!b.e.isValid || b.host !== host)) {
    dropBall(s.id);
    b = undefined;
  }
  if (!b) {
    const dim = fl?.dim ?? world.getDimension(s.d);
    const at = fl ? fl.carrier.location : { x: s.x + 0.5, y: s.y, z: s.z + 0.5 };
    if (!fl && !dim.getBlock({ x: s.x, y: s.y, z: s.z })) return; // nicht geladen
    b = { e: dim.spawnEntity(W.shieldEntity, at), host };
    balls.set(s.id, b);
    if (fl) {
      const o = [-fl.seat[0], -fl.seat[1], -fl.seat[2]]; // Steuerkern vom Sitz aus
      ["dx", "dy", "dz"].forEach((n, i) => b.e.setProperty(`${NS}:${n}`, o[i]));
      if (!fl.ride.addRider(b.e)) return dropBall(s.id);
    }
  }
  if (fl && b.turns !== fl.turns) b.e.setProperty(`${NS}:turn`, (b.turns = fl.turns));
  if (b.r !== r) b.e.setProperty(`${NS}:size`, (b.r = r));
}
system.runInterval(() => safe("Schilde", () => {
  const all = fleet();
  for (const s of all) safe("Schild", () => showShield(s));
  for (const id of [...balls.keys()]) if (!all.some((s) => s.id === id)) dropBall(id);
}), 5);
world.afterEvents.entityLoad.subscribe((ev) =>
  safe("Schildreste", () => {
    if (ev.entity.typeId === W.shieldEntity && ![...balls.values()].some((b) => b.e.id === ev.entity.id)) ev.entity.remove();
  })
);
