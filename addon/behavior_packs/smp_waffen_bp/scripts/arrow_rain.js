// SMP Waffen – Smaragd-Axt: Pfeilregen (Rechtsklick in die Luft).
// Pfeile gehören dem Anwender (Kills zählen für ihn), fallen in einem Kreis um den Zielpunkt
// und verschwinden beim Aufschlag bzw. spätestens nach arrowLifetimeSeconds → nicht aufsammelbar.

import { system, world } from "@minecraft/server";
import { ARROW_RAIN as A, NS, TPS } from "./config.js";
import { isStrippable } from "./tools.js";
import { damageMainhand, debug, safe, tryCooldown, v } from "./util.js";
import { blockedBySpawnZone } from "./zone.js";

const CATEGORY = `${NS}:arrow_rain`;
const rainArrows = new Set(); // Entity-IDs der Pfeile aus Fähigkeiten

/** Pfeil als "Fähigkeits-Pfeil" merken: verschwindet beim Aufschlag, spätestens nach Ablauf. */
export function trackAbilityArrow(arrow) {
  rainArrows.add(arrow.id);
  system.runTimeout(() => {
    rainArrows.delete(arrow.id);
    safe("Pfeil entfernen", () => {
      if (arrow.isValid) arrow.remove();
    });
  }, Math.round(A.arrowLifetimeSeconds * TPS));
}

world.afterEvents.projectileHitBlock.subscribe((ev) => {
  safe("Pfeil Aufschlag", () => {
    const p = ev.projectile;
    if (!p || !rainArrows.has(p.id)) return;
    rainArrows.delete(p.id);
    system.run(() => safe("Pfeil entfernen", () => p.isValid && p.remove()));
  });
});

world.afterEvents.projectileHitEntity.subscribe((ev) => {
  safe("Pfeil Treffer", () => {
    const p = ev.projectile;
    if (!p || !rainArrows.has(p.id)) return;
    rainArrows.delete(p.id);
    system.run(() => safe("Pfeil entfernen", () => p.isValid && p.remove()));
  });
});

function targetPoint(player) {
  const head = player.getHeadLocation();
  let best;
  const bh = safe("Blick Block", () => player.getBlockFromViewDirection({ maxDistance: A.maxDistance }));
  if (bh) {
    const p = v.add(bh.block.location, bh.faceLocation);
    best = { p, d: v.len(v.sub(p, head)) };
  }
  const eh = safe("Blick Wesen", () => player.getEntitiesFromViewDirection({ maxDistance: A.maxDistance })) ?? [];
  for (const hit of eh) {
    if (hit.entity.id === player.id) continue;
    if (!best || hit.distance < best.d) best = { p: hit.entity.location, d: hit.distance };
    break;
  }
  let center = best ? best.p : v.add(head, v.mul(player.getViewDirection(), A.fallbackDistance));
  // Nie über dem Anwender: Mittelpunkt waagerecht mindestens minDistanceFromUser entfernt
  const flat = { x: center.x - player.location.x, y: 0, z: center.z - player.location.z };
  const flatLen = Math.hypot(flat.x, flat.z);
  if (flatLen < A.minDistanceFromUser) {
    const dir = v.flatDir(player);
    center = { x: player.location.x + dir.x * A.minDistanceFromUser, y: center.y, z: player.location.z + dir.z * A.minDistanceFromUser };
  }
  return center;
}

function spawnWave(player, dim, center) {
  const maxY = safe("Höhe", () => dim.heightRange.max) ?? 319;
  for (let i = 0; i < A.arrowsPerWave; i++) {
    safe("Pfeil erzeugen", () => {
      const ang = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * A.radius;
      const loc = { x: center.x + Math.cos(ang) * r, y: Math.min(center.y + A.height, maxY - 1), z: center.z + Math.sin(ang) * r };
      const arrow = dim.spawnEntity("minecraft:arrow", loc);
      trackAbilityArrow(arrow);
      const proj = arrow.getComponent("minecraft:projectile");
      if (proj) {
        if (player.isValid) proj.owner = player;
        proj.shoot({ x: 0, y: -A.arrowSpeed, z: 0 }, { uncertainty: 1 });
      } else {
        arrow.applyImpulse({ x: 0, y: -A.arrowSpeed, z: 0 });
      }
    });
  }
}

/** Custom Component smpw:arrow_rain */
export const arrowRainComponent = {
  onUse(ev) {
    safe("Pfeilregen", () => {
      const player = ev.source;
      if (!player?.isValid) return;
      // Blick auf einen nahen Baumstamm: das ist Entrinden, kein Pfeilregen
      const near = safe("Blick nah", () => player.getBlockFromViewDirection({ maxDistance: A.logCheckDistance }));
      if (near && isStrippable(near.block.typeId)) return;
      if (blockedBySpawnZone(player)) return;
      if (!tryCooldown(player, CATEGORY, A.cooldownSeconds, ev.itemStack)) return;

      const dim = player.dimension;
      const center = targetPoint(player);
      debug(`Pfeilregen bei ${Math.round(center.x)} ${Math.round(center.y)} ${Math.round(center.z)}`);
      const interval = Math.max(1, Math.round((A.durationSeconds * TPS) / A.waves));
      for (let w = 0; w < A.waves; w++) {
        system.runTimeout(() => safe("Pfeilwelle", () => spawnWave(player, dim, center)), w * interval);
      }
      safe("Ton", () => dim.playSound("random.bow", player.location));
      damageMainhand(player, A.durabilityCost, ev.itemStack?.typeId);
    });
  },
};
