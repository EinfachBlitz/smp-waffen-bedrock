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
import "./stats.js";
import { dragonToolComponent, forgetDragon } from "./dragon.js";
import { forgetHud } from "./hud.js";
import { registerRankCommands } from "./ranks.js";
import "./fly.js";
import { forgetTitles } from "./titles.js";
import "./names.js";
import { forgetMineblox, registerMinebloxCommands } from "./mineblox.js";
import { forgetPlots, registerPlotCommands } from "./plots.js";
import { forgetPortal } from "./portal.js";
import { registerEconomyCommands } from "./economy.js";
import { registerPerkCommands } from "./perks.js";
import { forgetArmor, registerArmorCommands } from "./armor.js";
import { forgetPlaced, plushieComponent } from "./placed.js";
import { registerRewardCommands } from "./rewards.js";
import { registerMarketCommands } from "./market.js";
import "./space.js";
import "./ship.js";
import "./ship_weapons.js";
import "./ticktime.js";

system.beforeEvents.startup.subscribe((ev) => {
  safe("Komponenten registrieren", () => {
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:tool`, toolComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:arrow_rain`, arrowRainComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:element_mace`, elementMaceComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:god_mace`, godMaceComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:healing_staff`, healingStaffComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:grappling_hook`, grapplingHookComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:dragon_tool`, dragonToolComponent);
    ev.itemComponentRegistry.registerCustomComponent(`${NS}:plushie`, plushieComponent);
  });
  safe("Befehle registrieren", () => registerRankCommands(ev.customCommandRegistry));
  safe("Mineblox-Befehle registrieren", () => registerMinebloxCommands(ev.customCommandRegistry));
  safe("Plot-Befehle registrieren", () => registerPlotCommands(ev.customCommandRegistry));
  safe("Wirtschafts-Befehle registrieren", () => registerEconomyCommands(ev.customCommandRegistry));
  safe("Rang-Befehle (Vorteile) registrieren", () => registerPerkCommands(ev.customCommandRegistry));
  safe("Rüstungs-Befehle registrieren", () => registerArmorCommands(ev.customCommandRegistry));
  safe("Code-/Plushie-Befehle registrieren", () => registerRewardCommands(ev.customCommandRegistry));
  safe("Markt registrieren", () => registerMarketCommands(ev.customCommandRegistry));
});

world.afterEvents.playerLeave.subscribe((ev) =>
  safe("Spieler verlässt", () => {
    forgetPlayer(ev.playerId);
    forgetCombat(ev.playerId);
    forgetExtras(ev.playerId);
    forgetDragon(ev.playerId);
    forgetHud(ev.playerId);
    forgetTitles(ev.playerId);
    forgetMineblox(ev.playerId);
    forgetPlots(ev.playerId);
    forgetPortal(ev.playerId);
    forgetArmor(ev.playerId);
    forgetPlaced(ev.playerId);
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
