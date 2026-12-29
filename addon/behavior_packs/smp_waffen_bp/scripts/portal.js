// SMP Waffen – Mineblox-Portal: Rahmen aus Grundgestein wie ein Netherportal, Feuerzeug zündet,
// Reinlaufen bringt einen zum Mineblox-Spawn. Rahmen oder Portal abgebaut → das ganze Portal verschwindet.

import { BlockPermutation, system, world } from "@minecraft/server";
import { MINEBLOX as M } from "./config.js";
import { DIM } from "./plotgrid.js";
import { sendToSpawn, ticksSinceTeleport } from "./mineblox.js";
import { debug, safe } from "./util.js";

const PT = M.portal;
const FACE = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], East: [1, 0, 0], West: [-1, 0, 0] };

/**
 * Sucht um `t` (Luftblock) ein Portal-Innenfeld mit vollständigem Rahmen (Ecken egal), in der x- oder z-Ebene.
 * getType(x, y, z) → typeId | undefined. Gibt die Innenblöcke zurück oder undefined.
 */
export function findFrame(getType, t) {
  const air = (x, y, z) => getType(x, y, z) === "minecraft:air";
  const frame = (x, y, z) => getType(x, y, z) === PT.frame;
  for (const ax of ["x", "z"]) {
    const at = (a, y) => (ax === "x" ? [a, y, t.z] : [t.x, y, a]);
    const a0 = ax === "x" ? t.x : t.z;
    if (!air(...at(a0, t.y))) return undefined;
    let y0 = t.y;
    for (let i = 0; i < PT.maxSize && air(...at(a0, y0 - 1)); i++) y0--;
    if (!frame(...at(a0, y0 - 1))) continue;
    let left = a0;
    for (let i = 0; i < PT.maxSize && air(...at(left - 1, y0)); i++) left--;
    if (!frame(...at(left - 1, y0))) continue;
    let w = 0;
    while (w <= PT.maxSize && air(...at(left + w, y0))) w++;
    if (w < PT.minWidth || w > PT.maxSize || !frame(...at(left + w, y0))) continue;
    let h = 0;
    let good = true;
    while (h <= PT.maxSize) {
      let rowAir = true;
      for (let i = 0; i < w && rowAir; i++) rowAir = air(...at(left + i, y0 + h));
      if (!rowAir) break;
      if (!frame(...at(left - 1, y0 + h)) || !frame(...at(left + w, y0 + h))) {
        good = false;
        break;
      }
      h++;
    }
    if (!good || h < PT.minHeight || h > PT.maxSize) continue;
    for (let i = 0; i < w && good; i++) good = frame(...at(left + i, y0 + h)) && frame(...at(left + i, y0 - 1));
    if (!good) continue;
    const cells = [];
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const [x, y, z] = at(left + i, y0 + j);
      cells.push({ x, y, z });
    }
    return cells;
  }
  return undefined;
}

const typeAt = (dim) => (x, y, z) => safe("Portal prüfen", () => dim.getBlock({ x, y, z })?.typeId);

// Feuerzeug auf Grundgestein: Rahmen gefunden → Portal statt Feuer
world.beforeEvents.playerInteractWithBlock.subscribe((ev) =>
  safe("Portal zünden", () => {
    if (ev.itemStack?.typeId !== "minecraft:flint_and_steel" || ev.block.typeId !== PT.frame) return;
    const dim = ev.block.dimension;
    if (dim.id === DIM) return;
    const d = FACE[ev.blockFace] ?? [0, 0, 0];
    const l = ev.block.location;
    const cells = findFrame(typeAt(dim), { x: l.x + d[0], y: l.y + d[1], z: l.z + d[2] });
    if (!cells) return;
    ev.cancel = true;
    if (!ev.isFirstEvent) return;
    system.run(() =>
      safe("Portal setzen", () => {
        const perm = BlockPermutation.resolve(PT.block);
        for (const c of cells) {
          const b = dim.getBlock(c);
          if (b?.isAir) b.setPermutation(perm);
        }
        dim.playSound("fire.ignite", cells[0]);
        debug(`Mineblox-Portal gezündet (${cells.length} Blöcke)`);
      })
    );
  })
);

// Rahmen oder Portalblock abgebaut → alle verbundenen Portalblöcke entfernen
function removePortalNear(dim, loc) {
  const seen = new Set();
  const todo = [];
  for (const d of Object.values(FACE)) todo.push({ x: loc.x + d[0], y: loc.y + d[1], z: loc.z + d[2] });
  let n = 0;
  while (todo.length && n < 600) {
    const c = todo.pop();
    const k = `${c.x},${c.y},${c.z}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const b = dim.getBlock(c);
    if (b?.typeId !== PT.block) continue;
    b.setType("minecraft:air");
    n++;
    for (const d of Object.values(FACE)) todo.push({ x: c.x + d[0], y: c.y + d[1], z: c.z + d[2] });
  }
  if (n) debug(`Mineblox-Portal entfernt (${n} Blöcke)`);
}

world.afterEvents.playerBreakBlock.subscribe((ev) =>
  safe("Portal abbauen", () => {
    const id = ev.brokenBlockPermutation.type.id;
    if (id === PT.frame || id === PT.block) removePortalNear(ev.dimension, ev.block.location);
  })
);

// Im Portal stehen → Mineblox-Spawn
const inside = new Map(); // player.id → Ticks im Portal
const STEP = 4;
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    safe("Portal betreten", () => {
      if (p.dimension.id === DIM) return void inside.delete(p.id);
      const l = p.location;
      const hr = p.dimension.heightRange ?? { min: -64, max: 320 };
      if (l.y < hr.min || l.y + 1 >= hr.max) return void inside.delete(p.id); // über/unter der Welt (Fliegen): kein Block lesbar
      const feet = p.dimension.getBlock({ x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) });
      const head = p.dimension.getBlock({ x: Math.floor(l.x), y: Math.floor(l.y) + 1, z: Math.floor(l.z) });
      if (feet?.typeId !== PT.block && head?.typeId !== PT.block) return void inside.delete(p.id);
      const t = (inside.get(p.id) ?? 0) + STEP;
      inside.set(p.id, t);
      if (t < PT.enterTicks || ticksSinceTeleport(p) < PT.cooldownSeconds * 20) return;
      inside.delete(p.id);
      sendToSpawn(p).catch(() => {});
    });
  }
}, STEP);

export function forgetPortal(playerId) {
  inside.delete(playerId);
}

