import * as M from "./mock.mjs";
const warns = []; const ow = console.warn; console.warn = (m) => warns.push(m);
const calls = [];
const rec = (n) => (...a) => { calls.push(n); return undefined; };
function mkEntity(id, type, loc) {
  return {
    id, typeId: type, location: loc, isValid: true, isOnGround: true, isInWater: false, isGliding: false, isSneaking: false,
    getComponent: (c) => c === "minecraft:health" ? {} : c === "minecraft:projectile" ? { shoot: rec("shoot"), owner: undefined } : c === "minecraft:equippable" ? { getEquipment: () => ({ typeId: "smpw:wind_mace", getComponent: () => undefined }), setEquipment: rec("setEquip") } : undefined,
    addEffect: rec("addEffect:" + id), applyKnockback: rec("knockback:" + id), applyDamage: rec("damage:" + id), setOnFire: rec("fire:" + id),
    extinguishFire: rec("ext:" + id), getEffect: () => ({}), remove: rec("remove"),
  };
}
const other = mkEntity("z1", "minecraft:zombie", { x: 3, y: 64, z: 1 });
const water = { typeId: "minecraft:water", isAir: false, isLiquid: true, permutation: { getState: () => 0 }, above: () => ({ isAir: true }), setPermutation: rec("frost") };
const air = { typeId: "minecraft:air", isAir: true, isLiquid: false };
const dim = {
  getEntities: () => [other], spawnParticle: rec("particle"), playSound: rec("sound"),
  spawnEntity: (t, l) => mkEntity("a" + calls.length, t, l),
  getBlock: (p) => (p.y < 63 ? water : air), heightRange: { max: 320 },
};
const player = mkEntity("p1", "minecraft:player", { x: 0, y: 64, z: 0 });
Object.assign(player, { dimension: dim, getViewDirection: () => ({ x: 1, y: 0, z: 0 }), getHeadLocation: () => ({ x: 0, y: 65.6, z: 0 }),
  getRotation: () => ({ x: 0, y: -90 }), startItemCooldown: rec("cooldown"), getGameMode: () => "Survival",
  getBlockFromViewDirection: () => undefined, getEntitiesFromViewDirection: () => [] });
other.dimension = dim;
await import("./scripts/main.js");
const reg = {};
for (const fn of M.__subs.startup) fn({ itemComponentRegistry: { registerCustomComponent: (n, c) => (reg[n] = c) } });
const em = reg["smpw:element_mace"];
for (const el of ["poison", "ice", "fire", "invisibility", "wind", "flight", "arrow", "water"]) {
  em.onUse({ source: player, itemStack: { getComponent: () => undefined } }, { params: { element: el } });
  em.onHitEntity({ attackingEntity: player, hitEntity: other }, { params: { element: el } });
}
// Abklingzeit: zweiter Einsatz sofort → blockiert
const before = calls.length;
em.onUse({ source: player, itemStack: { getComponent: () => undefined } }, { params: { element: "poison" } });
console.log("zweiter Einsatz blockiert:", calls.length === before);
reg["smpw:arrow_rain"].onUse({ source: player, itemStack: { typeId: "smpw:emerald_axe", getComponent: () => undefined } });
M.__advance(200);
// Schmetterangriff: Spieler fällt 5 Blöcke
M.world.getAllPlayers = () => [player];
player.isOnGround = false; player.location = { x: 0, y: 70, z: 0 }; M.__advance(1);
player.location = { x: 0, y: 65, z: 0 }; M.__advance(1);
const hurt = { hurtEntity: other, damage: 6, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: player } };
for (const fn of M.__subs.entityHurt) fn(hurt);
console.log("Schaden mit Schmetterangriff (6 + 5 Blöcke):", hurt.damage);
const fall = { hurtEntity: player, damage: 4, cancel: false, damageSource: { cause: "fall" } };
for (const fn of M.__subs.entityHurt) fn(fall);
console.log("Fallschaden danach gesperrt:", fall.cancel);
const counts = {}; for (const c of calls) { const k = c.split(":")[0]; counts[k] = (counts[k] ?? 0) + 1; }
console.log("Aufrufe:", JSON.stringify(counts));
console.warn = ow; console.log("Warnungen:", warns.length); for (const w of warns.slice(0, 15)) console.log("  ", w);
