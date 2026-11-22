// SMP Waffen – Hilfsfunktionen (Abklingzeit serverseitig, Haltbarkeit, Vektoren, sichere Ausführung).

import { EquipmentSlot, GameMode, system } from "@minecraft/server";
import { DEBUG, NS, TPS } from "./config.js";

// --- sichere Ausführung -----------------------------------------------------
// Fehler nie nach oben durchreichen: nur in die Server-Konsole schreiben.
export function safe(label, fn) {
  try {
    return fn();
  } catch (e) {
    console.warn(`[${NS}] Fehler in ${label}: ${e?.message ?? e}`);
    return undefined;
  }
}

export function debug(msg) {
  if (DEBUG) console.log(`[${NS}] ${msg}`);
}

// --- Abklingzeit (serverseitig, zusätzlich zu "minecraft:cooldown") --------
// Schlüssel: Spieler-ID + Kategorie → Tick, ab dem wieder erlaubt.
const readyAt = new Map();

/** true, wenn die Fähigkeit jetzt erlaubt ist; startet dann die Abklingzeit (Server + Anzeige). */
export function tryCooldown(player, category, seconds, itemStack) {
  const key = `${player.id}|${category}`;
  const now = system.currentTick;
  if ((readyAt.get(key) ?? 0) > now) return false;
  readyAt.set(key, now + Math.round(seconds * TPS));
  // Sichtbarer Balken: über die Item-Komponente, sonst direkt über die Kategorie.
  safe("Abklingzeit-Anzeige", () => {
    const cd = itemStack?.getComponent("minecraft:cooldown");
    if (cd && cd.isCooldownCategory(category) && cd.cooldownTicks === Math.round(seconds * TPS)) cd.startCooldown(player);
    else player.startItemCooldown(category, Math.round(seconds * TPS));
  });
  return true;
}

// --- kein Fallschaden (Boost, Flug, Schmetterangriff) ------------------------
const noFallUntil = new Map(); // player.id → Tick

export function noFallUntilTick(playerId, tick) {
  noFallUntil.set(playerId, Math.max(noFallUntil.get(playerId) ?? 0, tick));
}
export function grantNoFall(player, seconds) {
  noFallUntilTick(player.id, system.currentTick + Math.round(seconds * TPS));
}
export function isNoFall(playerId) {
  return (noFallUntil.get(playerId) ?? 0) > system.currentTick;
}

export function forgetPlayer(playerId) {
  for (const key of readyAt.keys()) if (key.startsWith(`${playerId}|`)) readyAt.delete(key);
  noFallUntil.delete(playerId);
}

// --- Haltbarkeit -------------------------------------------------------------
export function isCreative(player) {
  return safe("Spielmodus", () => player.getGameMode() === GameMode.Creative) ?? false;
}

/**
 * Zieht dem Gegenstand in der Haupthand `points` Haltbarkeit ab (Haltbarkeit-Verzauberung wird beachtet).
 * expectedTypeId: nur wenn der Gegenstand noch derselbe ist. Gibt false zurück, wenn er dabei zerbricht.
 */
export function damageMainhand(player, points, expectedTypeId) {
  if (points <= 0 || isCreative(player)) return true;
  const equip = player.getComponent("minecraft:equippable");
  if (!equip) return true;
  const item = equip.getEquipment(EquipmentSlot.Mainhand);
  if (!item || (expectedTypeId && item.typeId !== expectedTypeId)) return true;
  const dur = item.getComponent("minecraft:durability");
  if (!dur || dur.unbreakable) return true;
  const level = safe("Verzauberung", () => item.getComponent("minecraft:enchantable")?.getEnchantment("unbreaking")?.level) ?? 0;
  const chance = dur.getDamageChance(level); // Prozent
  let applied = 0;
  for (let i = 0; i < points; i++) if (Math.random() * 100 < chance) applied++;
  if (applied === 0) return true;
  if (dur.damage + applied >= dur.maxDurability) {
    equip.setEquipment(EquipmentSlot.Mainhand, undefined);
    safe("Zerbrechen-Ton", () => player.dimension.playSound("random.break", player.location));
    return false;
  }
  dur.damage += applied;
  equip.setEquipment(EquipmentSlot.Mainhand, item);
  return true;
}

// --- Vektoren ---------------------------------------------------------------
export const v = {
  add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }),
  sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }),
  mul: (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s }),
  len: (a) => Math.hypot(a.x, a.y, a.z),
  norm(a) {
    const l = Math.hypot(a.x, a.y, a.z);
    return l > 1e-6 ? { x: a.x / l, y: a.y / l, z: a.z / l } : { x: 0, y: 0, z: 0 };
  },
  /** Waagerechte Blickrichtung (y = 0, Länge 1); bei Blick senkrecht aus der Drehung des Spielers. */
  flatDir(entity) {
    const d = entity.getViewDirection();
    const l = Math.hypot(d.x, d.z);
    if (l > 0.05) return { x: d.x / l, y: 0, z: d.z / l };
    const yaw = (entity.getRotation().y * Math.PI) / 180;
    return { x: -Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  },
};
