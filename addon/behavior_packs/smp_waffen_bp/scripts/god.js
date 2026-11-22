// SMP Waffen – Gottstreitkolben (smpw:god_mace).
// Alle acht Element-Kolben in einem: Schaden wie ein Element-Kolben + Treffer-Effekt des gewählten Elements,
// Rechtsklick = Fähigkeit des gewählten Elements, Schleichen + Rechtsklick = nächstes Element,
// Anzeige in der Actionbar und im Tooltip, halbe Abklingzeiten (eine gemeinsame, sichtbar am Kolben), unzerstörbar.

import { EquipmentSlot, system, world } from "@minecraft/server";
import { ELEMENTS, ELEMENT_ORDER, GOD, NS, TPS } from "./config.js";
import { registerHoldEffects, registerMace } from "./combat.js";
import { applyHit, useAbility } from "./elements.js";
import { debug, safe, tryCooldown } from "./util.js";
import { blockedBySpawnZone } from "./zone.js";

export const GOD_ID = `${NS}:god_mace`;
const PROP = `${NS}:element`;
const CATEGORY = `${NS}:god`;

registerMace(GOD_ID);
registerHoldEffects((player, typeId) => (typeId === GOD_ID ? GOD.hold : []));

function elementOf(item) {
  const el = safe("Element lesen", () => item?.getDynamicProperty(PROP));
  return ELEMENT_ORDER.includes(el) ? el : ELEMENT_ORDER[0];
}

function showElement(player, el) {
  safe("Actionbar", () =>
    player.onScreenDisplay.setActionBar({
      rawtext: [{ translate: `${NS}.god.selected`, with: { rawtext: [{ translate: `${NS}.element.${el}` }] } }],
    })
  );
}

function setElement(player, item, el) {
  item.setDynamicProperty(PROP, el);
  item.setLore([{ rawtext: [{ translate: `${NS}.god.lore`, with: { rawtext: [{ translate: `${NS}.element.${el}` }] } }] }]);
  player.getComponent("minecraft:equippable")?.setEquipment(EquipmentSlot.Mainhand, item);
}

/** Custom Component smpw:god_mace */
export const godMaceComponent = {
  onUse(ev) {
    safe("Gottstreitkolben", () => {
      const player = ev.source;
      const item = safe("Haupthand", () => player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand));
      if (!player?.isValid || item?.typeId !== GOD_ID) return;
      const current = elementOf(item);
      if (player.isSneaking) {
        // Elementwechsel (nur kurze Sperre gegen doppeltes Auslösen)
        if (!tryCooldown(player, `${CATEGORY}_switch`, GOD.switchCooldownSeconds)) return;
        const next = ELEMENT_ORDER[(ELEMENT_ORDER.indexOf(current) + 1) % ELEMENT_ORDER.length];
        setElement(player, item, next);
        showElement(player, next);
        safe("Ton", () => player.playSound("random.orb"));
        debug(`Gottstreitkolben → ${next}`);
        return;
      }
      if (blockedBySpawnZone(player)) return;
      const seconds = ELEMENTS[current].cooldown * GOD.cooldownFactor;
      if (!tryCooldown(player, CATEGORY, seconds, item)) return;
      useAbility(current, player);
      showElement(player, current);
    });
  },
  onHitEntity(ev) {
    safe("Gottstreitkolben Treffer", () => {
      if (ev.attackingEntity?.typeId !== "minecraft:player") return;
      applyHit(elementOf(ev.itemStack), ev.attackingEntity, ev.hitEntity);
    });
  },
};

// Anzeige, solange der Gottstreitkolben in der Hand ist
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    safe("Gottstreitkolben Anzeige", () => {
      const item = p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand);
      if (item?.typeId === GOD_ID) showElement(p, elementOf(item));
    });
  }
}, Math.max(1, Math.round(GOD.actionbarSeconds * TPS)));
