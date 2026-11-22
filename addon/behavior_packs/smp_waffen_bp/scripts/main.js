// SMP Waffen – Einstieg des Behavior-Pack-Scripts.
// Nur stabile Script-API (@minecraft/server, siehe manifest.json). Fehler gehen nur per console.warn in die Server-Konsole.

import { system, world } from "@minecraft/server";
import { DEBUG, NS } from "./config.js";
import { arrowRainComponent } from "./arrow_rain.js";
import { elementMaceComponent, forgetCombat } from "./combat.js";
import { forgetExtras, grapplingHookComponent, healingStaffComponent } from "./extras.js";
import { godMaceComponent } from "./god.js";
import { toolComponent } from "./tools.js";
import { forgetPlayer, safe } from "./util.js";

system.beforeEvents.startup.subscribe((ev) => {
  safe("Komponenten registrieren", () => {
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:tool`, toolComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:arrow_rain`, arrowRainComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:element_mace`, elementMaceComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:god_mace`, godMaceComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:healing_staff`, healingStaffComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:grappling_hook`, grapplingHookComponent);
  });
});

world.afterEvents.playerLeave.subscribe((ev) =>
  safe("Spieler verlässt", () => {
    forgetPlayer(ev.playerId);
    forgetCombat(ev.playerId);
    forgetExtras(ev.playerId);
  })
);

// Nur mit DEBUG: Schaden je Treffer eines Spielers ins Log (Gegenstand, Ziel-Typ, Schaden – keine Namen).
if (DEBUG) {
  world.afterEvents.entityHurt.subscribe((ev) => {
    safe("Debug Schaden", () => {
      const src = ev.damageSource.damagingEntity;
      if (src?.typeId !== "minecraft:player") return;
      const item = src.getComponent("minecraft:equippable")?.getEquipment("Mainhand");
      console.log(`[${NS}] Treffer ${item?.typeId ?? "Hand"} → ${ev.hurtEntity.typeId}: ${ev.damage} (${ev.damageSource.cause})`);
    });
  });
}

system.run(() => console.log(`[${NS}] SMP Waffen geladen${DEBUG ? " (DEBUG)" : ""}`));
