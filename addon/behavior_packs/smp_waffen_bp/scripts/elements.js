// SMP Waffen – die acht Elemente: Treffer-Effekt und Rechtsklick-Fähigkeit.
// Wird von den Element-Streitkolben (smpw:element_mace) und vom Gottstreitkolben genutzt.
// Regeln (FUNKTIONEN.md): Fähigkeiten treffen nie den Anwender (außer Boost/Flug/Unsichtbarkeit), zerstören/zünden keine Blöcke;
// einzige Blockänderung: Eis macht Wasser zu Frosteis (schmilzt von selbst).

import { BlockPermutation, EntityDamageCause, system } from "@minecraft/server";
import { ELEMENTS, NS, TPS } from "./config.js";
import { trackAbilityArrow } from "./arrow_rain.js";
import { debug, grantNoFall, safe, v } from "./util.js";
import { pvpAllowed } from "./zone.js";

const NOT_TARGETS = new Set(["minecraft:item", "minecraft:xp_orb", "minecraft:arrow", "minecraft:thrown_trident",
  "minecraft:snowball", "minecraft:egg", "minecraft:ender_pearl", "minecraft:fireball", "minecraft:small_fireball",
  "minecraft:wind_charge_projectile", "minecraft:breeze_wind_charge_projectile", "minecraft:armor_stand",
  "minecraft:painting", "minecraft:leash_knot", "minecraft:falling_block", "minecraft:tnt", "minecraft:xp_bottle",
  "minecraft:fishing_hook", "minecraft:area_effect_cloud", "minecraft:lightning_bolt", "minecraft:minecart",
  "minecraft:boat", "minecraft:chest_boat", "minecraft:chest_minecart", "minecraft:hopper_minecart", "minecraft:tnt_minecart"]);

/** Lebewesen in der Nähe, ohne den Anwender */
function othersAround(player, center, radius) {
  return (safe("Wesen suchen", () => player.dimension.getEntities({ location: center, maxDistance: radius })) ?? []).filter(
    (e) => e.id !== player.id && e.isValid && !NOT_TARGETS.has(e.typeId) && e.getComponent("minecraft:health") && pvpAllowed(player, e)
  );
}

function particle(dim, id, loc) {
  safe("Partikel", () => dim.spawnParticle(id, loc));
}

function sound(dim, id, loc) {
  safe("Ton", () => dim.playSound(id, loc));
}

function effect(entity, name, seconds, amplifier = 0) {
  safe(`Effekt ${name}`, () => entity.addEffect(name, Math.round(seconds * TPS), { amplifier, showParticles: true }));
}

function pushAway(from, target, horizontal, vertical) {
  safe("Rückstoß", () => {
    let d = { x: target.location.x - from.x, y: 0, z: target.location.z - from.z };
    const l = Math.hypot(d.x, d.z);
    d = l > 0.01 ? { x: d.x / l, z: d.z / l } : { x: 0, z: 0 };
    target.applyKnockback({ x: d.x * horizontal, z: d.z * horizontal }, vertical);
  });
}

// --- Fähigkeiten -------------------------------------------------------------
const ABILITY = {
  poison(player, c) {
    const dim = player.dimension;
    for (const e of othersAround(player, player.location, c.radius)) effect(e, c.effect, c.seconds, c.amplifier);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      particle(dim, "minecraft:witchspell_emitter", v.add(player.location, { x: Math.cos(a) * c.radius * 0.7, y: 0.5, z: Math.sin(a) * c.radius * 0.7 }));
    }
    sound(dim, "mob.witch.throw", player.location);
  },

  ice(player, c) {
    const dim = player.dimension;
    for (const e of othersAround(player, player.location, c.radius)) effect(e, c.effect, c.seconds, c.amplifier);
    if (c.freezeWater) freezeWater(player, c);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      particle(dim, "minecraft:snowflake_particle", v.add(player.location, { x: Math.cos(a) * c.radius, y: 0.6, z: Math.sin(a) * c.radius }));
    }
    sound(dim, "random.glass", player.location);
  },

  fire(player, c) {
    shootFireball(player, c);
  },

  invisibility(player, c) {
    safe("Unsichtbarkeit", () => player.addEffect(c.effect, Math.round(c.seconds * TPS), { amplifier: 0, showParticles: false }));
    particle(player.dimension, "minecraft:white_smoke_particle", player.location);
  },

  wind(player, c) {
    const d = player.getViewDirection();
    safe("Boost", () => player.applyKnockback({ x: d.x * c.horizontal, z: d.z * c.horizontal }, Math.max(0.2, d.y * c.horizontal * 0.6 + c.vertical)));
    grantNoFall(player, c.noFallSeconds);
    particle(player.dimension, "minecraft:wind_explosion_emitter", player.location);
    sound(player.dimension, "wind_charge.burst", player.location);
  },

  flight(player, c) {
    startFlight(player, c);
  },

  arrow(player, c) {
    const dim = player.dimension;
    const d = player.getViewDirection();
    const head = player.getHeadLocation();
    for (let i = 0; i < c.count; i++) {
      safe("Pfeilfächer", () => {
        const ang = c.count > 1 ? ((i / (c.count - 1)) - 0.5) * (c.spreadDegrees * Math.PI) / 180 : 0;
        const dir = { x: d.x * Math.cos(ang) - d.z * Math.sin(ang), y: d.y, z: d.x * Math.sin(ang) + d.z * Math.cos(ang) };
        const arrow = dim.spawnEntity("minecraft:arrow", v.add(head, v.mul(v.norm(dir), 1.3)));
        trackAbilityArrow(arrow);
        const proj = arrow.getComponent("minecraft:projectile");
        if (proj) {
          proj.owner = player;
          proj.shoot(v.mul(v.norm(dir), c.speed), { uncertainty: 0 });
        }
      });
    }
    sound(dim, "random.bow", player.location);
  },

  water(player, c) {
    const dim = player.dimension;
    const look = v.norm(player.getViewDirection());
    const cosMax = Math.cos((c.halfAngleDegrees * Math.PI) / 180);
    const eye = player.getHeadLocation();
    for (const e of othersAround(player, player.location, c.range)) {
      const to = v.sub(v.add(e.location, { x: 0, y: 0.9, z: 0 }), eye);
      if (v.len(to) < 0.5 || (to.x * look.x + to.y * look.y + to.z * look.z) / v.len(to) >= cosMax) {
        pushAway(player.location, e, c.horizontal, c.vertical);
        safe("Löschen", () => e.extinguishFire(true));
      }
    }
    safe("Selbst löschen", () => player.extinguishFire(true));
    for (let s = 1; s <= c.range; s++) particle(dim, "minecraft:water_splash_particle_manual", v.add(eye, v.mul(look, s)));
    sound(dim, "bucket.empty_water", player.location);
  },
};

// --- Treffer-Effekte -----------------------------------------------------------
const HIT = {
  poison: (a, t, c) => effect(t, c.effect, c.seconds, c.amplifier),
  ice: (a, t, c) => effect(t, c.effect, c.seconds, c.amplifier),
  fire: (a, t, c) => safe("Anzünden", () => t.setOnFire(c.fireSeconds, true)),
  invisibility: (a, t, c) => {
    if (safe("Unsichtbar?", () => a.getEffect("invisibility"))) effect(t, c.effect, c.seconds, c.amplifier);
  },
  // Rückstoß einen Tick später, damit der normale Treffer-Rückstoß ihn nicht überschreibt
  wind: (a, t, c) => {
    const from = a.location;
    system.runTimeout(() => t.isValid && pushAway(from, t, c.horizontal, c.vertical), 1);
    particle(t.dimension, "minecraft:wind_explosion_emitter", t.location);
  },
  flight: (a, t, c) => effect(t, c.effect, c.seconds, c.amplifier),
  arrow: () => {},
  water: (a, t, c) => {
    const from = a.location;
    safe("Löschen", () => t.extinguishFire(true));
    system.runTimeout(() => t.isValid && pushAway(from, t, c.horizontal, c.vertical), 1);
  },
};

/** Treffer-Effekt des Elements auf das Ziel anwenden */
export function applyHit(element, attacker, target) {
  const cfg = ELEMENTS[element];
  if (!cfg || !HIT[element] || !target?.isValid || target.id === attacker.id || !pvpAllowed(attacker, target)) return;
  safe(`Treffer ${element}`, () => HIT[element](attacker, target, cfg.hit));
}

/** Fähigkeit des Elements auslösen (Abklingzeit prüft der Aufrufer) */
export function useAbility(element, player) {
  const cfg = ELEMENTS[element];
  if (!cfg || !ABILITY[element]) return;
  debug(`Fähigkeit ${element}`);
  safe(`Fähigkeit ${element}`, () => ABILITY[element](player, cfg.ability));
}

// --- Eis: Wasser → Frosteis ---------------------------------------------------------
function freezeWater(player, c) {
  const dim = player.dimension;
  const base = { x: Math.floor(player.location.x), y: Math.floor(player.location.y), z: Math.floor(player.location.z) };
  const frosted = BlockPermutation.resolve("minecraft:frosted_ice");
  let n = 0;
  const r = Math.floor(c.radius);
  for (let dx = -r; dx <= r; dx++) {
    for (let dz = -r; dz <= r; dz++) {
      if (dx * dx + dz * dz > c.radius * c.radius) continue;
      for (let dy = -2; dy <= 0; dy++) {
        if (n >= c.maxFrozenBlocks) return;
        safe("Frosteis", () => {
          const b = dim.getBlock({ x: base.x + dx, y: base.y + dy, z: base.z + dz });
          if (!b || b.typeId !== "minecraft:water") return;
          if (b.permutation.getState("liquid_depth") !== 0) return; // nur Quellblöcke
          if (!b.above()?.isAir) return; // nur die Oberfläche
          b.setPermutation(frosted);
          n++;
        });
      }
    }
  }
}

// --- Feuer: gescripteter Feuerball (zündet keine Blöcke an) --------------------------
function shootFireball(player, c) {
  const dim = player.dimension;
  const dir = v.norm(player.getViewDirection());
  let pos = v.add(player.getHeadLocation(), v.mul(dir, 1));
  let travelled = 0;
  const sub = 3; // Teilschritte pro Tick, damit nichts übersprungen wird
  sound(dim, "mob.blaze.shoot", player.location);
  let finished = false;
  const id = system.runInterval(() => {
    if (finished) return;
    const done = safe("Feuerball", () => {
      for (let s = 0; s < sub; s++) {
        pos = v.add(pos, v.mul(dir, c.speed / sub));
        travelled += c.speed / sub;
        if (travelled > c.range) return true;
        const block = dim.getBlock(pos);
        if (!block) return true; // nicht geladen
        if (!block.isAir && !block.isLiquid && block.typeId !== "minecraft:short_grass" && block.typeId !== "minecraft:tall_grass") {
          particle(dim, "minecraft:basic_flame_particle", pos);
          return true; // trifft einen Block: verpufft, ohne ihn zu verändern
        }
        const hit = (safe("Ziel", () => dim.getEntities({ location: pos, maxDistance: c.hitRadius })) ?? []).find(
          (e) => e.id !== player.id && e.isValid && !NOT_TARGETS.has(e.typeId) && e.getComponent("minecraft:health") && pvpAllowed(player, e)
        );
        if (hit) {
          safe("Feuerball Schaden", () => hit.applyDamage(c.damage, { cause: EntityDamageCause.entityAttack, damagingEntity: player.isValid ? player : undefined }));
          safe("Feuerball Brand", () => hit.setOnFire(c.fireSeconds, true));
          particle(dim, "minecraft:explosion_manual", pos);
          sound(dim, "mob.ghast.fireball", pos);
          return true;
        }
        particle(dim, "minecraft:basic_flame_particle", pos);
      }
      return false;
    });
    if (done !== false) {
      finished = true;
      system.clearRun(id);
    }
  }, 1);
}

// --- Flug ---------------------------------------------------------------------------
const flying = new Map(); // player.id → { player, until, cfg }

function startFlight(player, c) {
  flying.set(player.id, { player, until: system.currentTick + Math.round(c.seconds * TPS), cfg: c, started: system.currentTick });
  grantNoFall(player, c.seconds + c.noFallSeconds);
  sound(player.dimension, "mob.phantom.flap", player.location);
}

function endFlight(id, entry) {
  flying.delete(id);
  const p = entry.player;
  if (!p.isValid) return;
  safe("Sanfter Fall", () => p.addEffect("slow_falling", Math.round(entry.cfg.slowFallSeconds * TPS), { amplifier: 0, showParticles: false }));
  grantNoFall(p, entry.cfg.noFallSeconds);
}

system.runInterval(() => {
  if (flying.size === 0) return;
  const now = system.currentTick;
  for (const [id, entry] of flying) {
    safe("Flug", () => {
      const p = entry.player;
      // Schleichen beendet den Flug (frühestens nach 0,5 s, damit Schleichen beim Auslösen nicht sofort stoppt)
      if (!p.isValid || now >= entry.until || (p.isSneaking && now - entry.started > 10)) return endFlight(id, entry);
      const d = v.norm(p.getViewDirection());
      const c = entry.cfg;
      p.applyKnockback({ x: d.x * c.speed, z: d.z * c.speed }, d.y * c.speed + c.lift);
      if ((now - entry.started) % 4 === 0) particle(p.dimension, "minecraft:white_smoke_particle", p.location);
    });
  }
}, 1);

export function isFlying(playerId) {
  return flying.has(playerId);
}

export const ELEMENT_ITEM = (el) => `${NS}:${el}_mace`;
