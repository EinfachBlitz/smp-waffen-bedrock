// SMP Waffen – Schutzzone am Weltspawn: kein Schaden zwischen Spielern, keine Waffenfähigkeiten.

import { system, world } from "@minecraft/server";
import { MINEBLOX, NS, SPAWN_ZONE } from "./config.js";
import { safe } from "./util.js";
import { flash } from "./hud.js";

let spawn; // waagerechter Weltspawn, alle 5 s neu gelesen (kann per /setworldspawn geändert werden)
function refreshSpawn() {
  spawn = safe("Weltspawn", () => world.getDefaultSpawnLocation());
}
system.run(refreshSpawn);
system.runInterval(refreshSpawn, 100);

/** true, wenn der Ort (Dimension + Koordinaten) in der Schutzzone liegt */
export function inSpawnZoneAt(dimension, loc) {
  if (!SPAWN_ZONE.enabled || !spawn || dimension?.id !== "minecraft:overworld") return false;
  const dx = loc.x - spawn.x;
  const dz = loc.z - spawn.z;
  return dx * dx + dz * dz <= SPAWN_ZONE.radius * SPAWN_ZONE.radius;
}

/** true, wenn das Wesen in der Schutzzone steht */
export function inSpawnZone(entity) {
  if (!entity?.isValid) return false;
  if (MINEBLOX.safeZone && safe("Plotwelt", () => entity.dimension.id) === MINEBLOX.dimension) return true; // Plotwelt
  if (!SPAWN_ZONE.enabled || !spawn) return false;
  return (
    safe("Schutzzone", () => {
      if (entity.dimension.id !== "minecraft:overworld") return false;
      const dx = entity.location.x - spawn.x;
      const dz = entity.location.z - spawn.z;
      return dx * dx + dz * dz <= SPAWN_ZONE.radius * SPAWN_ZONE.radius;
    }) ?? false
  );
}

/** Für Waffenfähigkeiten: in der Schutzzone gesperrt (mit Hinweis in der Actionbar) */
export function blockedBySpawnZone(player) {
  if (!inSpawnZone(player)) return false;
  safe("Hinweis Schutzzone", () => flash(player, { rawtext: [{ translate: `${NS}.zone.blocked` }] }));
  return true;
}

/** Darf ein Spieler-Angriff/eine Fähigkeit von `attacker` dieses Ziel treffen? (PvP in der Zone verboten) */
export function pvpAllowed(attacker, target) {
  if (attacker?.typeId !== "minecraft:player" || target?.typeId !== "minecraft:player") return true;
  if (attacker.id === target.id) return true;
  return !(inSpawnZone(attacker) || inSpawnZone(target));
}

world.beforeEvents.entityHurt.subscribe((ev) => {
  safe("Schutzzone Schaden", () => {
    const target = ev.hurtEntity;
    const attacker = ev.damageSource.damagingEntity;
    if (!pvpAllowed(attacker, target)) ev.cancel = true;
  });
});
