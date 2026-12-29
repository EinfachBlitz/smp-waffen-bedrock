import * as M from "./mock.mjs";
const warns = []; console.warn = (m) => warns.push(m);
const log = [];
function mkPlayer(id, x) {
  return { id, typeId: "minecraft:player", isValid: true, isSneaking: false, isOnGround: true, location: { x, y: 64, z: 0 },
    getComponent: (c) => c === "minecraft:health" ? { currentValue: 10, effectiveMax: 20, setCurrentValue(v) { log.push(`heal:${id}:${v}`); } } :
      c === "minecraft:equippable" ? { getEquipment: () => ({ typeId: "smpw:fire_mace", getComponent: () => undefined }) } : undefined,
    onScreenDisplay: { setActionBar: (m) => log.push(`bar:${id}:${JSON.stringify(m).match(/smpw\.[a-z.]+/)?.[0]}`) },
    startItemCooldown: () => {}, addEffect: (e) => log.push(`eff:${id}:${e}`), applyKnockback: () => log.push(`knock:${id}`), setOnFire: () => log.push(`fire:${id}`),
    getViewDirection: () => ({ x: 1, y: 0, z: 0 }), getHeadLocation() { return { x: this.location.x, y: 65.6, z: 0 }; },
    getBlockFromViewDirection: () => ({ block: { location: { x: 20, y: 70, z: 0 } }, faceLocation: { x: 0.5, y: 1, z: 0.5 } }) };
}
const near = mkPlayer("near", 5), far = mkPlayer("far", 100), far2 = mkPlayer("far2", 102);
const dim = { id: "minecraft:overworld", getEntities: () => [near, far, far2], getPlayers: () => [far, far2], spawnParticle() {}, playSound() {}, getBlock: () => ({ isAir: true }) };
for (const p of [near, far, far2]) p.dimension = dim;
for (const x of [near, far, far2]) M.__fill(x);
M.world.getAllPlayers = () => [near, far, far2];
await import("./scripts/main.js");
const reg = {}; for (const fn of M.__subs.startup) fn(M.__registry(reg));
M.__advance(2);
// Schutzzone: Fähigkeit am Spawn gesperrt, außerhalb erlaubt
reg["smpw:element_mace"].onUse({ source: near, itemStack: { getComponent: () => undefined } }, { params: { element: "poison" } });
reg["smpw:element_mace"].onUse({ source: far, itemStack: { getComponent: () => undefined } }, { params: { element: "poison" } });
console.log("Zone:", log.filter(l => l.startsWith("bar:near") || l.startsWith("eff")).join(", "));
const h1 = { hurtEntity: near, damage: 5, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: far } };
const h2 = { hurtEntity: far2, damage: 5, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: far } };
const h3 = { hurtEntity: { typeId: "minecraft:zombie", id: "z" }, damage: 5, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: near } };
for (const h of [h1, h2, h3]) for (const fn of M.__subs.entityHurt) fn(h);
console.log("PvP in Zone abgebrochen:", h1.cancel, "| PvP außen:", h2.cancel, "| Mob in Zone:", h3.cancel);
log.length = 0;
reg["smpw:healing_staff"].onUse({ source: far, itemStack: { getComponent: () => undefined } });
console.log("Heilen:", log.join(", "));
log.length = 0;
reg["smpw:grappling_hook"].onUse({ source: far, itemStack: { getComponent: () => undefined } });
M.__advance(5); console.log("Enterhaken zieht:", log.filter(l => l.startsWith("knock")).length, "Ticks");
for (const fn of M.__subs.entityDie) fn({ deadEntity: far2, damageSource: { damagingEntity: far } });
for (const fn of M.__subs.entityDie) fn({ deadEntity: { typeId: "minecraft:zombie", id: "z" }, damageSource: { damagingEntity: far } });
console.log("Scores:", JSON.stringify(Object.fromEntries(Object.entries(M.__objs).map(([k, o]) => [k, o.scores]))));
M.__advance(310); console.log("Seitenleiste:", M.__sidebar.join(" → "));
console.log("Warnungen:", warns.length, warns.slice(0, 5));
