// SMP Waffen – Kampf: Schmetterangriff (nachgebildet), kein Fallschaden nach Boost/Flug, Effekte "in der Hand",
// Custom Component smpw:element_mace.

import { EquipmentSlot, system, world } from "@minecraft/server";
import { ELEMENTS, MACE, NS, TPS } from "./config.js";
import { applyHit, useAbility } from "./elements.js";
import { debug, isNoFall, noFallUntilTick, safe, tryCooldown } from "./util.js";
import { blockedBySpawnZone } from "./zone.js";

// --- welche Gegenstände zählen als Streitkolben dieses Add-ons ---------------------
const maceElement = new Map(); // typeId → Element (Element-Kolben)
for (const el of Object.keys(ELEMENTS)) maceElement.set(`${NS}:${el}_mace`, el);
const extraMaces = new Set(); // weitere (z. B. Gottstreitkolben), per registerMace()
const holdProviders = []; // Funktionen (player, typeId) → [{effect, amplifier, onlyInWater}]

export function registerMace(typeId) {
  extraMaces.add(typeId);
}
export function registerHoldEffects(fn) {
  holdProviders.push(fn);
}
function isOurMace(typeId) {
  return maceElement.has(typeId) || extraMaces.has(typeId);
}
function mainhand(player) {
  return safe("Haupthand", () => player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand));
}

// --- Fallhöhe merken (für den Schmetterangriff) ---------------------------------------
const peakY = new Map(); // player.id → höchster Punkt seit der letzten Bodenberührung

system.runInterval(() => {
  if (!MACE.smash.enabled) return;
  for (const p of world.getAllPlayers()) {
    safe("Fallhöhe", () => {
      if (p.isOnGround || p.isInWater || p.isGliding) {
        peakY.delete(p.id);
        return;
      }
      const y = p.location.y;
      const prev = peakY.get(p.id);
      if (prev === undefined || y > prev) peakY.set(p.id, y);
    });
  }
}, 1);

function smashBonus(fall) {
  let bonus = 0;
  const s = MACE.smash;
  const blocks = Math.floor(fall);
  for (let i = 0; i < blocks; i++) bonus += i < s.perBlock.length ? s.perBlock[i] : s.perBlockAfter;
  return bonus;
}

// Vor dem Schaden: Fallschaden-Sperre und Schmetterangriff (nur Schaden ändern, keine Weltänderung hier)
world.beforeEvents.entityHurt.subscribe((ev) => {
  safe("Schaden vorher", () => {
    const target = ev.hurtEntity;
    const cause = ev.damageSource.cause;
    if (cause === "fall" && target.typeId === "minecraft:player" && isNoFall(target.id)) {
      ev.cancel = true;
      return;
    }
    if (!MACE.smash.enabled || cause !== "entityAttack") return;
    const attacker = ev.damageSource.damagingEntity;
    if (attacker?.typeId !== "minecraft:player" || attacker.isOnGround) return;
    const item = mainhand(attacker);
    if (!item || !isOurMace(item.typeId)) return;
    const top = peakY.get(attacker.id);
    if (top === undefined) return;
    const fall = top - attacker.location.y;
    if (fall < MACE.smash.minFall) return;
    const bonus = smashBonus(fall);
    ev.damage += bonus;
    peakY.delete(attacker.id);
    noFallUntilTick(attacker.id, system.currentTick + Math.round(MACE.smash.noFallSeconds * TPS));
    debug(`Schmetterangriff Fall=${fall.toFixed(1)} Bonus=${bonus}`);
    system.run(() => safe("Schmetter-Ton", () => attacker.dimension.playSound("mace.heavy_smash_ground", target.location)));
  });
});

// --- Effekte, solange der Gegenstand in der Hand ist --------------------------------
function holdEffectsFor(player, typeId) {
  const list = [];
  const el = maceElement.get(typeId);
  if (el && ELEMENTS[el].hold) list.push(...ELEMENTS[el].hold);
  for (const fn of holdProviders) list.push(...(fn(player, typeId) ?? []));
  return list;
}

system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    safe("Hand-Effekte", () => {
      const item = mainhand(p);
      if (!item) return;
      for (const h of holdEffectsFor(p, item.typeId)) {
        if (h.onlyInWater && !p.isInWater) continue;
        p.addEffect(h.effect, Math.round(MACE.holdEffectSeconds * TPS), { amplifier: h.amplifier ?? 0, showParticles: false });
      }
    });
  }
}, TPS);

export function forgetCombat(playerId) {
  peakY.delete(playerId);
}

// --- Custom Component smpw:element_mace (Parameter { element }) ----------------------
export const elementMaceComponent = {
  onHitEntity(ev, p) {
    safe("Element-Treffer", () => {
      const el = p?.params?.element;
      if (ev.attackingEntity?.typeId !== "minecraft:player") return;
      applyHit(el, ev.attackingEntity, ev.hitEntity);
    });
  },
  onUse(ev, p) {
    safe("Element-Fähigkeit", () => {
      const el = p?.params?.element;
      const cfg = ELEMENTS[el];
      if (!cfg || !ev.source?.isValid) return;
      if (blockedBySpawnZone(ev.source)) return;
      if (!tryCooldown(ev.source, `${NS}:${el}`, cfg.cooldown, ev.itemStack)) return;
      useAbility(el, ev.source);
    });
  },
};
