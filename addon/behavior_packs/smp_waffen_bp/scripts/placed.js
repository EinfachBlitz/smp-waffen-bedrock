// SMP Waffen – Möbel, Autos und Plushies als Wesen (Wunsch EinfachBlitz 13.12.2026, Modelle: tools/models.mjs).
// Platzieren: mit dem Gegenstand auf den Boden (minecraft:entity_placer); das Wesen merkt sich den Besitzer (nächster Spieler)
// und dreht sich zu ihm. Abbauen: Schlag des Besitzers (oder eines Owners) → Gegenstand zurück ins Inventar.
// Sitzen (Stühle, Sofas) und Fahren (Autos) regelt das Wesen selbst (rideable); Schränke = Kiste (inventory);
// Lampen an/aus (Lichtblock), Betten: Spawnpunkt und Nacht überspringen.

import { BlockPermutation, BlockTypes, EntityInitializationCause, EquipmentSlot, ItemStack, system, WeatherType, world } from "@minecraft/server";
import { NS, PLACED, TPS } from "./config.js";
import { debug, isCreative, safe, v } from "./util.js";
import { isOwner } from "./ranks.js";
import { inventory } from "./ui.js";

const P_OWNER = `${NS}:owner`; // Name klein
const P_ON = `${NS}:on`;
const PREFIXES = [`${NS}:f_`, `${NS}:car_`, `${NS}:plushie_`];
export const isPlaced = (e) => PREFIXES.some((p) => e?.typeId?.startsWith(p));
const fam = (e, f) => safe("Familie", () => e.getComponent("minecraft:type_family")?.hasTypeFamily(f)) ?? false;
const key = (name) => String(name ?? "").toLowerCase();

// --- Platzieren --------------------------------------------------------------------------
world.afterEvents.entitySpawn.subscribe((ev) =>
  safe("Platzieren", () => {
    const e = ev.entity;
    if (ev.cause !== EntityInitializationCause.Spawned || !e?.isValid || !isPlaced(e)) return;
    if (e.getDynamicProperty(P_OWNER)) return; // vom Script erzeugt (Besitzer schon gesetzt)
    const [p] = e.dimension.getPlayers({ location: e.location, maxDistance: 8, closest: 1 });
    if (!p) return;
    e.setDynamicProperty(P_OWNER, key(p.name));
    const car = e.typeId.startsWith(`${NS}:car_`);
    const yaw = p.getRotation().y + 180; // Vorderseite zum Spieler
    const l = e.location;
    e.teleport(car ? l : { x: Math.floor(l.x) + 0.5, y: l.y, z: Math.floor(l.z) + 0.5 }, {
      rotation: { x: 0, y: car ? p.getRotation().y : Math.round(yaw / 90) * 90 },
    });
    debug(`Platziert: ${e.typeId}`);
  })
);

/** Plushie (oder anderes) geben; Inventar voll → als Wesen vor den Spieler, nur er kann es aufheben */
export function givePlaced(p, id) {
  const typeId = id.includes(":") ? id : `${NS}:${id}`;
  const c = inventory(p);
  if (c && c.emptySlotsCount > 0) {
    c.addItem(new ItemStack(typeId, 1));
    return true;
  }
  const d = v.flatDir(p);
  const e = p.dimension.spawnEntity(typeId, { x: p.location.x + d.x * 1.5, y: p.location.y, z: p.location.z + d.z * 1.5 });
  e.setDynamicProperty(P_OWNER, key(p.name));
  e.setRotation({ x: 0, y: p.getRotation().y + 180 });
  p.sendMessage("§eDein Inventar ist voll – das Plushie sitzt vor dir. Nur du kannst es aufheben (draufschlagen).");
  return false;
}

/** Plushie-Gegenstand: Schleichen + auf die Oberseite eines Blocks tippen = hinstellen (sonst anziehen wie ein Helm) */
export const plushieComponent = {
  onUseOn(ev) {
    safe("Plushie hinstellen", () => {
      const p = ev.source;
      if (p?.typeId !== "minecraft:player" || !p.isSneaking || ev.blockFace !== "Up") return;
      const b = ev.block;
      const typeId = ev.itemStack.typeId;
      system.run(() =>
        safe("Plushie hinstellen", () => {
          const e = p.dimension.spawnEntity(typeId, { x: b.location.x + 0.5, y: b.location.y + 1, z: b.location.z + 0.5 });
          e.setDynamicProperty(P_OWNER, key(p.name));
          e.setRotation({ x: 0, y: Math.round((p.getRotation().y + 180) / 90) * 90 });
          if (!isCreative(p)) {
            const eq = p.getComponent("minecraft:equippable");
            const it = eq?.getEquipment(EquipmentSlot.Mainhand);
            if (it?.typeId === typeId) {
              const rest = it.amount - 1;
              if (rest > 0) it.amount = rest;
              eq.setEquipment(EquipmentSlot.Mainhand, rest > 0 ? it : undefined);
            }
          }
          debug(`Plushie hingestellt: ${typeId}`);
        })
      );
    });
  },
};

// --- Abbauen per Schlag ---------------------------------------------------------------------
world.afterEvents.entityHitEntity.subscribe((ev) =>
  safe("Abbauen", () => {
    const p = ev.damagingEntity;
    const e = ev.hitEntity;
    if (p?.typeId !== "minecraft:player" || !e?.isValid || !isPlaced(e)) return;
    const owner = e.getDynamicProperty(P_OWNER);
    if (owner && owner !== key(p.name) && !isOwner(p)) {
      p.onScreenDisplay.setActionBar("§cDas gehört jemand anderem.");
      return;
    }
    if (e.getComponent("minecraft:rideable")?.getRiders().length) {
      p.onScreenDisplay.setActionBar("§cErst aussteigen lassen.");
      return;
    }
    const c = inventory(p);
    if (!c || c.addItem(new ItemStack(e.typeId, 1))) {
      p.onScreenDisplay.setActionBar("§cDein Inventar ist voll.");
      return;
    }
    const box = e.getComponent("minecraft:inventory")?.container;
    if (box) {
      for (let i = 0; i < box.size; i++) {
        const it = box.getItem(i);
        if (it) e.dimension.spawnItem(it, e.location);
      }
      box.clearAll();
    }
    lampLight(e, false);
    debug(`Abgebaut: ${e.typeId}`);
    e.remove();
  })
);

// --- Lampen ---------------------------------------------------------------------------------
function lightPermutation() {
  const id = `minecraft:light_block_${PLACED.lampLight}`;
  if (BlockTypes.get(id)) return BlockPermutation.resolve(id);
  return safe("Lichtblock", () => BlockPermutation.resolve("minecraft:light_block", { block_light_level: PLACED.lampLight }));
}
function lampLight(e, on) {
  if (!fam(e, "smpw_lamp")) return;
  const tall = fam(e, "smpw_tall") ? 1 : 0; // Stehlampen: Licht einen Block höher
  const at = { x: Math.floor(e.location.x), y: Math.floor(e.location.y) + tall, z: Math.floor(e.location.z) };
  safe("Lampe", () => {
    const b = e.dimension.getBlock(at);
    if (!b) return;
    if (on && b.isAir) {
      const perm = lightPermutation();
      if (perm) b.setPermutation(perm);
    } else if (!on && b.typeId.startsWith("minecraft:light_block")) b.setType("minecraft:air");
  });
}

// --- Betten ---------------------------------------------------------------------------------
const usedBed = new Map(); // player.id → Tick
function useBed(p, e) {
  if (p.dimension.id !== "minecraft:overworld") return p.onScreenDisplay.setActionBar("§cSchlafen geht nur in der Oberwelt.");
  safe("Spawnpunkt", () => p.setSpawnPoint({ ...e.location, dimension: p.dimension }));
  const t = world.getTimeOfDay();
  const [a, b] = PLACED.bedNight;
  if (t < a || t > b) return p.onScreenDisplay.setActionBar("§eSpawnpunkt gesetzt. Schlafen kannst du nur nachts.");
  usedBed.set(p.id, system.currentTick);
  safe("Abblenden", () => p.camera.fade({ fadeTime: { fadeInTime: 0.5, holdTime: 1.5, fadeOutTime: 0.5 }, fadeColor: { red: 0, green: 0, blue: 0 } }));
  const all = world.getDimension("overworld").getPlayers();
  const ready = all.filter((o) => o.isSleeping || system.currentTick - (usedBed.get(o.id) ?? -1e9) <= PLACED.bedAllSeconds * TPS);
  if (ready.length < all.length) {
    p.onScreenDisplay.setActionBar(`§eGute Nacht! ${ready.length} von ${all.length} schlafen.`);
    return;
  }
  system.runTimeout(() =>
    safe("Morgen", () => {
      world.setTimeOfDay(0);
      world.getDimension("overworld").setWeather(WeatherType.Clear);
      usedBed.clear();
      for (const o of all) if (o.isValid) o.onScreenDisplay.setActionBar("§eGuten Morgen!");
      debug("Bett: Nacht übersprungen");
    }), 2 * TPS);
}

world.afterEvents.playerInteractWithEntity.subscribe((ev) =>
  safe("Möbel benutzen", () => {
    const e = ev.target;
    const p = ev.player;
    if (!isPlaced(e)) return;
    if (fam(e, "smpw_lamp")) {
      const on = !e.getDynamicProperty(P_ON);
      e.setDynamicProperty(P_ON, on);
      lampLight(e, on);
      safe("Klick", () => e.dimension.playSound("random.click", e.location));
    } else if (fam(e, "smpw_bed")) useBed(p, e);
  })
);

export function forgetPlaced(playerId) {
  usedBed.delete(playerId);
}
