// SMP Waffen – Vorteile der kaufbaren Ränge (Wunsch EinfachBlitz 13.12.2026):
// Extra-Herzen und Dauer-Effekte, Jukebox-Schallwelle (Schleichen + Springen), /dot (Platin), /diamant (Diamant), /dirt (Smaragd).
// Plushie-Befehle (/platinumdot, /ukri, /schleimi) und /r schleim kommen mit den Plushies bzw. der Schleim-Rüstung.

import {
  BlockTypes, ButtonState, CommandPermissionLevel, CustomCommandStatus, EntityDamageCause, EquipmentSlot, InputButton, ItemStack, system, world,
} from "@minecraft/server";
import { NS, PERKS, RANKS, TPS } from "./config.js";
import { debug, safe, tryCooldown } from "./util.js";
import { hasRank, ranksOf } from "./ranks.js";
import { blockedBySpawnZone, pvpAllowed } from "./zone.js";
import { dayKey } from "./economy.js";

const LONG = 20_000_000; // Ticks (≈ 11 Tage) – so lange Effekte gelten als „von uns“ und werden ohne Rang wieder entfernt
const P_DIA = `${NS}:perkDiamant`;
const P_DIRT = `${NS}:perkDirt`;

/** Kalenderwoche (Mo–So) nach deutschem Datum, z. B. 2026-W50 */
export function weekKey(ms = Date.now()) {
  const d = new Date(`${dayKey(ms)}T00:00:00Z`);
  const wd = (d.getUTCDay() + 6) % 7; // Mo = 0
  d.setUTCDate(d.getUTCDate() - wd + 3); // Donnerstag dieser Woche
  const y = d.getUTCFullYear();
  const thu1 = new Date(Date.UTC(y, 0, 4));
  thu1.setUTCDate(thu1.getUTCDate() - ((thu1.getUTCDay() + 6) % 7) + 3); // Donnerstag der 1. Woche
  const week = 1 + Math.round((d - thu1) / (7 * 864e5));
  return `${y}-W${String(week).padStart(2, "0")}`;
}
export const monthKey = (ms = Date.now()) => dayKey(ms).slice(0, 7);

// --- Herzen und Effekte (alle 2 s) ---------------------------------------------------------
/** Gewünschte Dauer-Effekte aus allen Rängen: id → Stärke (amplifier). Herzen: Gesundheitsschub = 2 Herzen je Stufe. */
export function wantedEffects(ranks) {
  const want = {};
  const hearts = ranks.reduce((n, r) => n + (RANKS[r].hearts ?? 0), 0);
  if (hearts > 0) want.health_boost = Math.ceil(hearts / 2) - 1; // +5 Herzen → 6 (nur ganze Stufen)
  for (const r of ranks) for (const [id, amp] of RANKS[r].effects ?? []) want[id] = Math.max(want[id] ?? 0, amp);
  return want;
}
const MANAGED = ["health_boost", ...new Set(Object.values(RANKS).flatMap((R) => (R.effects ?? []).map(([id]) => id)))];

system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    safe("Rang-Effekte", () => {
      const want = wantedEffects(ranksOf(p));
      for (const id of MANAGED) {
        const has = p.getEffect(id);
        if (want[id] !== undefined) {
          if (!has || has.amplifier !== want[id]) p.addEffect(id, LONG, { amplifier: want[id], showParticles: false });
        } else if (has && has.duration > LONG / 2) p.removeEffect(id); // Rang weg → unseren Effekt entfernen
      }
    });
  }
}, 2 * TPS);

// --- Jukebox: Schallwelle bei Schleichen + Springen -----------------------------------------
function wave(p) {
  const W = PERKS.wave;
  if (blockedBySpawnZone(p)) return;
  if (!tryCooldown(p, `${NS}:wave`, W.cooldownSeconds)) return;
  const dim = p.dimension;
  const c = p.location;
  let hit = 0;
  for (const e of dim.getEntities({ location: c, maxDistance: W.radius })) {
    if (e.id === p.id || !e.getComponent("minecraft:health") || !pvpAllowed(p, e)) continue;
    safe("Schallwelle", () => {
      e.applyDamage(W.damage, { cause: EntityDamageCause.entityAttack, damagingEntity: p });
      const dx = e.location.x - c.x;
      const dz = e.location.z - c.z;
      const len = Math.hypot(dx, dz) || 1;
      e.applyKnockback({ x: (dx / len) * W.push, z: (dz / len) * W.push }, W.lift);
      hit++;
    });
  }
  safe("Schallwelle Effekt", () => {
    dim.spawnParticle("minecraft:sonic_explosion", { x: c.x, y: c.y + 1, z: c.z });
    dim.playSound("mob.warden.sonic_boom", c);
  });
  debug(`Schallwelle: ${hit} getroffen`);
}

world.afterEvents.playerButtonInput.subscribe(
  (ev) =>
    safe("Jukebox", () => {
      const p = ev.player;
      if (!p.isSneaking || p.isInWater || !hasRank(p, "jukebox")) return;
      // Drachen-Brustplatte nutzt Schleichen + Springen schon für die Flügel
      const chest = safe("Brust", () => p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Chest)?.typeId) ?? "";
      if (chest.startsWith(`${NS}:dragon_`)) return;
      wave(p);
    }),
  { buttons: [InputButton.Jump], state: ButtonState.Pressed }
);

// --- Befehle ---------------------------------------------------------------------------------
const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });
const inv = (p) => p.getComponent("minecraft:inventory")?.container;

/** Gibt Gegenstände; was nicht passt, fällt vor die Füße */
function give(p, typeId, amount) {
  const c = inv(p);
  let left = c ? c.addItem(new ItemStack(typeId, amount)) : new ItemStack(typeId, amount);
  if (left) p.dimension.spawnItem(left, p.location);
}

/** /dot: Blöcke im Inventar reihum zu grünem Glas, Kaktus, grünem Beton (eigene Gegenstände und Behälter bleiben) */
export function dot(p) {
  const c = inv(p);
  if (!c) return 0;
  let n = 0;
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i);
    if (!it || it.typeId.startsWith(`${NS}:`) || /shulker_box|bundle|chest|barrel/.test(it.typeId)) continue;
    if (!safe("Blocktyp", () => BlockTypes.get(it.typeId))) continue;
    if (PERKS.dotBlocks.includes(it.typeId)) continue;
    c.setItem(i, new ItemStack(PERKS.dotBlocks[n % PERKS.dotBlocks.length], Math.min(it.amount, 64)));
    n++;
  }
  return n;
}

/** /dirt: alle freien Felder mit Erde */
export function dirt(p) {
  const c = inv(p);
  if (!c) return 0;
  let n = 0;
  for (let i = 0; i < c.size; i++) {
    if (c.getItem(i)) continue;
    c.setItem(i, new ItemStack("minecraft:dirt", PERKS.dirtPerSlot));
    n++;
  }
  return n;
}

function perkCommand(registry, name, description, rank, run) {
  registry.registerCommand(
    { name: `${NS}:${name}`, description, permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    (origin) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      if (!hasRank(p, rank)) return fail(`Das geht nur mit dem Rang ${RANKS[rank].name} (/rang).`);
      system.run(() => safe(`/${name}`, () => run(p)));
      return ok();
    }
  );
}

export function registerPerkCommands(registry) {
  perkCommand(registry, "dot", "Platin: Blöcke im Inventar werden grün", "platin", (p) => {
    const n = dot(p);
    p.sendMessage(n ? `§a${n} Stapel sind jetzt grün.` : "§7Keine Blöcke im Inventar.");
  });
  perkCommand(registry, "diamant", "Diamant: 5 Stacks Diamanten, einmal im Monat", "diamant", (p) => {
    const m = monthKey();
    if (p.getDynamicProperty(P_DIA) === m) return p.sendMessage("§cDiesen Monat schon abgeholt. Nächsten Monat wieder!");
    p.setDynamicProperty(P_DIA, m);
    for (let i = 0; i < PERKS.diamondStacks; i++) give(p, "minecraft:diamond", 64);
    p.sendMessage(`§b${PERKS.diamondStacks} Stacks Diamanten!`);
  });
  perkCommand(registry, "dirt", "Smaragd: freie Inventarfelder mit Erde füllen, einmal in der Woche", "smaragd", (p) => {
    const w = weekKey();
    if (p.getDynamicProperty(P_DIRT) === w) return p.sendMessage("§cDiese Woche schon abgeholt. Nächste Woche wieder!");
    const n = dirt(p);
    if (!n) return p.sendMessage("§7Kein freies Feld im Inventar – mach erst Platz.");
    p.setDynamicProperty(P_DIRT, w);
    p.sendMessage(`§a${n} × 64 Erde.`);
  });
}
