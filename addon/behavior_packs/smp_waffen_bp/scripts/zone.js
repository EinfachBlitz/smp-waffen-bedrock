// SMP Waffen – Schutzzone am Weltspawn: kein Schaden zwischen Spielern, keine Waffenfähigkeiten.

import { system, world } from "@minecraft/server";
import { NS, SPAWN_ZONE } from "./config.js";
import { safe } from "./util.js";

let spawn; // waagerechter Weltspawn, alle 5 s neu gelesen (kann per /setworldspawn geändert werden)
function refreshSpawn() {
  spawn = safe("Weltspawn", () => world.getDefaultSpawnLocation());
}
system.run(refreshSpawn);
system.runInterval(refreshSpawn, 100);

/** true, wenn das Wesen in der Schutzzone steht */
export function inSpawnZone(entity) {
  if (!SPAWN_ZONE.enabled || !spawn || !entity?.isValid) return false;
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
  safe("Hinweis Schutzzone", () => player.onScreenDisplay.setActionBar({ rawtext: [{ translate: `${NS}.zone.blocked` }] }));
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
    if (!SPAWN_ZONE.enabled) return;
    const target = ev.hurtEntity;
    const attacker = ev.damageSource.damagingEntity;
    if (!pvpAllowed(attacker, target)) ev.cancel = true;
  });
});
