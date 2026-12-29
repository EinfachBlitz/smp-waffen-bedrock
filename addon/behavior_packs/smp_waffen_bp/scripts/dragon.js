// SMP Waffen – Drachen-Ausrüstung (Wünsche EinfachBlitz):
//  Helm: Nachtsicht, mit Spitzhacke in der Hand Blöcke bis 20 weit abbauen (nur Naturblöcke)
//  Brustplatte: Schleichen + Springen fährt Drachenflügel aus/ein (echte Elytra, schneller, ohne Raketen)
//  Hose: Sprungkraft V, kein Fallschaden          Stiefel: Schnelligkeit (5×)
//  Spitzhacke: 5×5×5 (nur Naturblöcke)            Axt: ganzer Baum          Schwert: roter Drache, 100 Schaden
// Überall: nicht in der Schutzzone am Spawn; Schleichen = normal abbauen.

import { ButtonState, EnchantmentTypes, EntityDamageCause, EquipmentSlot, InputButton, ItemStack, system, world } from "@minecraft/server";
import { DRAGON, NS, TPS } from "./config.js";
import { flash } from "./hud.js";
import { damageMainhand, debug, isCreative, safe, tryCooldown, v } from "./util.js";
import { inSpawnZone, inSpawnZoneAt, pvpAllowed } from "./zone.js";
import { canBuildAt } from "./plotgrid.js";

export const DRAGON_ID = (piece) => `${NS}:dragon_${piece}`;
const WINGS_PROP = `${NS}:wings`;
const mined = []; // Zähler-Callbacks (Meistertitel): (player, anzahl)

/** Für titles.js: wird bei Blöcken aufgerufen, die die Drachen-Werkzeuge zusätzlich abbauen */
export function onExtraMined(fn) {
  mined.push(fn);
}
function countMined(player, n) {
  if (n > 0) for (const fn of mined) safe("Zähler Abbau", () => fn(player, n));
}

function equip(player) {
  return player.getComponent("minecraft:equippable");
}
function wearing(player, slot, piece) {
  return safe("Ausrüstung", () => equip(player)?.getEquipment(slot)?.typeId === DRAGON_ID(piece)) ?? false;
}

// --- Naturblöcke ---------------------------------------------------------------------
const NATURAL = new Set(DRAGON.naturalBlocks.map((b) => `minecraft:${b}`));
export function isNatural(typeId) {
  if (!typeId?.startsWith("minecraft:")) return false;
  if (NATURAL.has(typeId)) return true;
  return DRAGON.naturalSuffixes.some((s) => typeId.endsWith(s));
}

// Block zerstören wie von Hand abgebaut (ohne Glück/Behutsamkeit): Drops nur außerhalb von Kreativ
function breakBlock(player, dim, loc) {
  if (!canBuildAt(player, dim, loc)) return false; // Plotwelt: nur eigenes/freigegebenes Plot
  const mode = isCreative(player) ? "replace" : "destroy";
  return safe("Block zerstören", () => dim.runCommand(`setblock ${loc.x} ${loc.y} ${loc.z} air ${mode}`).successCount > 0) ?? false;
}

// Abbau-Aufträge über mehrere Ticks verteilen
function breakQueued(player, dim, locs, perTick, durabilityPerBlocks, itemTypeId) {
  let i = 0;
  let broken = 0;
  const id = system.runInterval(() => {
    for (let n = 0; n < perTick && i < locs.length; n++, i++) if (breakBlock(player, dim, locs[i])) broken++;
    if (i >= locs.length) {
      system.clearRun(id);
      if (player.isValid) {
        safe("Haltbarkeit", () => damageMainhand(player, Math.ceil(broken / Math.max(1, durabilityPerBlocks)), itemTypeId));
        countMined(player, broken);
      }
    }
  }, 1);
}

// --- Spitzhacke 5×5×5 und Axt ---------------------------------------------------------
function areaMine(player, block) {
  const dim = block.dimension;
  const c = block.location;
  const r = DRAGON.pickaxe.radius;
  const locs = [];
  for (let dy = r; dy >= -r; dy--) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (!dx && !dy && !dz) continue;
        const loc = { x: c.x + dx, y: c.y + dy, z: c.z + dz };
        if (inSpawnZoneAt(dim, loc)) continue;
        const b = safe("Block lesen", () => dim.getBlock(loc));
        if (b && isNatural(b.typeId)) locs.push(loc);
      }
    }
  }
  if (locs.length) breakQueued(player, dim, locs, DRAGON.pickaxe.blocksPerTick, DRAGON.pickaxe.durabilityPerBlocks, DRAGON_ID("pickaxe"));
}

const isLog = (t) => /^minecraft:(?!stripped_).*(_log|_stem)$/.test(t ?? "");
function isNaturalLeaf(b) {
  const t = b?.typeId ?? "";
  if (t === "minecraft:nether_wart_block" || t === "minecraft:warped_wart_block" || t === "minecraft:shroomlight") return true;
  if (!t.endsWith("_leaves")) return false;
  return safe("Laub", () => b.permutation.getState("persistent_bit")) !== true; // selbst gesetztes Laub zählt nicht
}

function fellTree(player, block, logType) {
  const dim = block.dimension;
  const start = block.location;
  const key = (l) => `${l.x},${l.y},${l.z}`;
  const seen = new Set([key(start)]);
  const queue = [start];
  const logs = [];
  let leaves = false;
  while (queue.length && logs.length < DRAGON.axe.maxLogs) {
    const p = queue.shift();
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const loc = { x: p.x + dx, y: p.y + dy, z: p.z + dz };
          const k = key(loc);
          if (seen.has(k)) continue;
          seen.add(k);
          const b = safe("Block lesen", () => dim.getBlock(loc));
          if (!b) continue;
          if (!leaves && isNaturalLeaf(b)) leaves = true;
          if (b.typeId === logType && !inSpawnZoneAt(dim, loc) && logs.length < DRAGON.axe.maxLogs) {
            logs.push(loc);
            queue.push(loc);
          }
        }
      }
    }
  }
  if (!logs.length || (DRAGON.axe.needsLeaves && !leaves)) return; // kein Baum (z. B. Haus aus Stämmen)
  logs.sort((a, b) => a.y - b.y);
  breakQueued(player, dim, logs, DRAGON.axe.blocksPerTick, DRAGON.axe.durabilityPerBlocks, DRAGON_ID("axe"));
}

// --- Schwert: roter Drache vom Himmel ----------------------------------------------------
// Umriss (u = entlang des Körpers, Kopf vorne bei u < 0; w = seitlich)
const SHAPE = [];
for (let u = -1; u <= 4; u += 0.35) SHAPE.push([u, 0, false]); // Körper
for (let u = 4; u <= 7.5; u += 0.5) SHAPE.push([u, Math.sin(u * 1.5) * 0.4, false]); // Schwanz
for (const w of [-0.4, 0.4]) SHAPE.push([-1.4, w, false]); // Hörner
for (const side of [-1, 1]) {
  for (let w = 0.4; w <= 4.5; w += 0.45) {
    SHAPE.push([1 + w * 0.25, side * w, true]); // Flügel-Vorderkante
    SHAPE.push([2.6 + w * 0.15 - (w > 3 ? (w - 3) * 0.4 : 0), side * w, true]); // Hinterkante
  }
}

function dragonStrike(player, target) {
  const dim = target.dimension;
  const goal = v.add(target.location, { x: 0, y: 1, z: 0 });
  const back = v.flatDir(player);
  const start = v.add(goal, { x: -back.x * 6, y: DRAGON.sword.height, z: -back.z * 6 });
  const ticks = Math.max(4, DRAGON.sword.fallTicks);
  safe("Brüllen", () => dim.playSound("mob.enderdragon.growl", goal, { volume: 4 }));
  let t = 0;
  const id = system.runInterval(() => {
    safe("Drache", () => {
      t++;
      const pos = v.add(start, v.mul(v.sub(goal, start), t / ticks));
      const f = v.norm(v.sub(goal, start)); // Flugrichtung
      const s = v.norm({ x: -f.z, y: 0, z: f.x }); // seitlich
      const up = { x: f.y * s.z - f.z * s.y, y: f.z * s.x - f.x * s.z, z: f.x * s.y - f.y * s.x };
      const flap = Math.sin(t * 0.9) * 0.9;
      for (const [u, w, wing] of SHAPE) {
        const lift = wing ? flap * (Math.abs(w) / 4.5) : 0;
        const p = v.add(v.add(v.sub(pos, v.mul(f, u)), v.mul(s, w)), v.mul(up, lift));
        safe("Partikel", () => dim.spawnParticle(`${NS}:dragon_spark`, p));
      }
      if (t >= ticks) {
        system.clearRun(id);
        safe("Einschlag", () => dim.spawnParticle("minecraft:huge_explosion_emitter", goal));
        safe("Einschlag-Ton", () => dim.playSound("random.explode", goal));
        if (target.isValid && player.isValid && pvpAllowed(player, target)) {
          safe("Drachenschaden", () =>
            target.applyDamage(DRAGON.sword.damage, { cause: EntityDamageCause.entityAttack, damagingEntity: player })
          );
        }
      }
    });
  }, 1);
}

/** Custom Component smpw:dragon_tool – Parameter { kind: "sword"|"pickaxe"|"axe" } */
export const dragonToolComponent = {
  onMineBlock(ev, params) {
    safe("Drachen-Werkzeug", () => {
      const player = ev.source;
      if (player?.typeId !== "minecraft:player" || player.isSneaking) return;
      if (inSpawnZone(player)) return;
      const kind = params?.params?.kind;
      const type = ev.minedBlockPermutation?.type.id;
      if (kind === "pickaxe" && isNatural(type)) areaMine(player, ev.block);
      else if (kind === "axe" && isLog(type)) fellTree(player, ev.block, type);
    });
  },
  onHitEntity(ev, params) {
    safe("Drachen-Schwert", () => {
      if (params?.params?.kind !== "sword") return;
      const player = ev.attackingEntity;
      const target = ev.hitEntity;
      if (player?.typeId !== "minecraft:player" || !target?.isValid) return;
      if (inSpawnZone(player) || !pvpAllowed(player, target)) return;
      if (!tryCooldown(player, `${NS}:dragon_sword`, DRAGON.sword.cooldown, ev.itemStack)) return;
      dragonStrike(player, target);
    });
  },
};

// --- Helm: aus der Ferne abbauen -----------------------------------------------------------
const lastFarMine = new Map(); // player.id → Tick
const NO_FAR = new Set(["Build", "Interact", "UseItem", "DropItem", "ThrowItem", "Event"]);

/**
 * Fernabbau mit Drachenhelm und Spitzhacke in der Hand. Auslöser: Schwung (PC) und Benutzen
 * (Tippen/Rechtsklick, über smpw:tool in tools.js) – am iPad kommt beim Antippen eines fernen Blocks vermutlich kein Schwung an.
 */
export function farMine(player, item, source = "") {
  safe("Helm Fernabbau", () => {
    if (!item || !wearing(player, EquipmentSlot.Head, "helmet")) return;
    const tagged = safe("Item-Tag", () => item.hasTag("minecraft:is_pickaxe")) ?? false;
    debug(`Fernabbau Auslöser ${source} ${item.typeId} hasTag=${tagged} tags=${safe("Tags", () => item.getTags().join(","))}`);
    // Fehlerbericht: mit Vanilla-Spitzhacke ging es, mit Smaragd/Drache nicht → Tag allein nicht verlassen
    if (!tagged && !item.typeId.endsWith("_pickaxe")) return;
    const now = system.currentTick;
    if ((lastFarMine.get(player.id) ?? -99) + DRAGON.helmet.farMineTicks > now) return;
    const hit = player.getBlockFromViewDirection({ maxDistance: DRAGON.helmet.farMineRange, includeLiquidBlocks: false });
    if (!hit) return;
    const b = hit.block;
    const dist = v.len(v.sub(b.center(), player.getHeadLocation()));
    debug(`Fernabbau Ziel ${b.typeId} Abstand ${dist.toFixed(1)} natur=${isNatural(b.typeId)}`);
    if (dist < DRAGON.helmet.farMineMinDistance) return; // in Reichweite: normal abbauen
    if (!isNatural(b.typeId) || inSpawnZone(player) || inSpawnZoneAt(b.dimension, b.location)) return;
    lastFarMine.set(player.id, now);
    const loc = b.location;
    const type = item.typeId;
    system.run(() =>
      safe("Fernabbau", () => {
        if (breakBlock(player, b.dimension, loc)) {
          damageMainhand(player, 1, type);
          countMined(player, 1);
        }
      })
    );
  });
}

world.afterEvents.playerSwingStart.subscribe((ev) => {
  if (NO_FAR.has(ev.swingSource)) return;
  farMine(ev.player, ev.heldItemStack, `Schwung/${ev.swingSource}`);
});

// --- Brustplatte ↔ Drachenflügel ----------------------------------------------------------
function isWings(item) {
  return item?.typeId === "minecraft:elytra" && safe("Flügel?", () => item.getDynamicProperty(WINGS_PROP)) !== undefined;
}

function toWings(chestplate) {
  const data = {
    d: chestplate.getComponent("minecraft:durability")?.damage ?? 0,
    e: (safe("Verzauberungen", () => chestplate.getComponent("minecraft:enchantable")?.getEnchantments()) ?? []).map((x) => [x.type.id, x.level]),
    n: chestplate.nameTag ?? "",
  };
  const wings = new ItemStack("minecraft:elytra", 1);
  wings.nameTag = "§cDrachenflügel";
  wings.setLore(["§7Schleichen + Springen: einfahren"]);
  wings.setDynamicProperty(WINGS_PROP, JSON.stringify(data));
  return wings;
}

function toChestplate(wings) {
  const data = safe("Flügel-Daten", () => JSON.parse(wings.getDynamicProperty(WINGS_PROP))) ?? {};
  const chest = new ItemStack(DRAGON_ID("chestplate"), 1);
  safe("Haltbarkeit", () => {
    const dur = chest.getComponent("minecraft:durability");
    if (dur) dur.damage = Math.min(dur.maxDurability - 1, Math.max(0, data.d | 0));
  });
  safe("Verzauberungen", () => {
    const ench = chest.getComponent("minecraft:enchantable");
    for (const [id, level] of data.e ?? []) {
      const type = EnchantmentTypes.get(id);
      if (type) safe("Verzauberung", () => ench?.addEnchantment({ type, level }));
    }
  });
  if (data.n) chest.nameTag = data.n;
  return chest;
}

world.afterEvents.playerButtonInput.subscribe(
  (ev) => {
    safe("Drachenflügel", () => {
      const p = ev.player;
      if (!p.isSneaking) return;
      const eq = equip(p);
      const chest = eq?.getEquipment(EquipmentSlot.Chest);
      if (chest?.typeId === DRAGON_ID("chestplate")) {
        eq.setEquipment(EquipmentSlot.Chest, toWings(chest));
        safe("Ton", () => p.dimension.playSound("mob.enderdragon.flap", p.location));
        flash(p, { rawtext: [{ translate: `${NS}.wings.out` }] });
      } else if (isWings(chest)) {
        eq.setEquipment(EquipmentSlot.Chest, toChestplate(chest));
        safe("Ton", () => p.dimension.playSound("armor.equip_netherite", p.location));
        flash(p, { rawtext: [{ translate: `${NS}.wings.in` }] });
      }
    });
  },
  { buttons: [InputButton.Jump], state: ButtonState.Pressed }
);

// Gleiten mit Drachenflügeln: schneller, ohne Raketen
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    if (!p.isGliding) continue;
    safe("Drachenflug", () => {
      if (!isWings(equip(p)?.getEquipment(EquipmentSlot.Chest))) return;
      const d = v.norm(p.getViewDirection());
      const s = DRAGON.wings.glideSpeed;
      p.applyKnockback({ x: d.x * s, z: d.z * s }, d.y * s);
    });
  }
}, 1);

// --- jede Sekunde: Effekte der Rüstung, Flügel pflegen, verirrte Flügel zurückverwandeln ---------
let tick = 0;
system.runInterval(() => {
  tick++;
  for (const p of world.getAllPlayers()) {
    safe("Drachen-Rüstung", () => {
      const eq = equip(p);
      if (!eq) return;
      const eff = (name, amp, seconds = 2) => safe(`Effekt ${name}`, () => p.addEffect(name, Math.round(seconds * TPS), { amplifier: amp, showParticles: false }));
      if (eq.getEquipment(EquipmentSlot.Head)?.typeId === DRAGON_ID("helmet")) eff("night_vision", 0, DRAGON.helmet.nightVisionSeconds);
      if (eq.getEquipment(EquipmentSlot.Legs)?.typeId === DRAGON_ID("leggings")) eff("jump_boost", DRAGON.leggings.jumpAmplifier);
      if (eq.getEquipment(EquipmentSlot.Feet)?.typeId === DRAGON_ID("boots")) eff("speed", DRAGON.boots.speedAmplifier);
      const chest = eq.getEquipment(EquipmentSlot.Chest);
      if (isWings(chest)) {
        eff("resistance", DRAGON.wings.resistanceAmplifier);
        // am Boden: Elytra-Haltbarkeit zurücksetzen (Drachenflügel zerbrechen nicht)
        if (!p.isGliding && tick % DRAGON.wings.repairEverySeconds === 0) {
          const dur = chest.getComponent("minecraft:durability");
          if (dur && dur.damage > 0) {
            dur.damage = 0;
            eq.setEquipment(EquipmentSlot.Chest, chest);
          }
        }
      }
      // Flügel im Inventar (abgelegt statt eingefahren) → wieder Brustplatte, damit keine Gratis-Elytra entsteht
      const inv = p.getComponent("minecraft:inventory")?.container;
      if (inv) {
        for (let i = 0; i < inv.size; i++) {
          const it = inv.getItem(i);
          if (isWings(it)) inv.setItem(i, toChestplate(it));
        }
      }
    });
  }
}, TPS);

// Hose: kein Fallschaden
world.beforeEvents.entityHurt.subscribe((ev) => {
  safe("Drachen-Hose", () => {
    if (!DRAGON.leggings.noFallDamage || ev.damageSource.cause !== "fall") return;
    const t = ev.hurtEntity;
    if (t.typeId === "minecraft:player" && wearing(t, EquipmentSlot.Legs, "leggings")) ev.cancel = true;
  });
});

export function forgetDragon(playerId) {
  lastFarMine.delete(playerId);
}
