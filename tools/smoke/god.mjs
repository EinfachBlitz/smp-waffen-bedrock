import * as M from "./mock.mjs";
const warns = []; console.warn = (m) => warns.push(m);
const log = [];
const item = { typeId: "smpw:god_mace", props: {}, lore: null,
  getDynamicProperty(k) { return this.props[k]; }, setDynamicProperty(k, v) { this.props[k] = v; }, setLore(l) { this.lore = l; },
  getComponent: () => undefined };
const dim = { getEntities: () => [], spawnParticle() {}, playSound() {}, spawnEntity: () => ({ id: "x", getComponent: () => undefined }), getBlock: () => ({ isAir: true }) };
const player = { id: "p1", typeId: "minecraft:player", isValid: true, isSneaking: true, isOnGround: true, location: { x: 0, y: 64, z: 0 }, dimension: dim,
  getComponent: (c) => c === "minecraft:equippable" ? { getEquipment: () => item, setEquipment: () => log.push("setEquip") } : undefined,
  onScreenDisplay: { setActionBar: (m) => log.push("bar:" + m.rawtext[0].with.rawtext[0].translate) },
  playSound() {}, startItemCooldown: (c, t) => log.push(`cd:${c}:${t}`), addEffect: (e) => log.push("eff:" + e),
  getViewDirection: () => ({ x: 1, y: 0, z: 0 }), getHeadLocation: () => ({ x: 0, y: 65.6, z: 0 }), applyKnockback: () => log.push("knock"), extinguishFire() {} };
M.world.getAllPlayers = () => [player];
await import("./scripts/main.js");
const reg = {};
for (const fn of M.__subs.startup) fn({ itemComponentRegistry: { registerCustomComponent: (n, c) => (reg[n] = c) } });
const g = reg["smpw:god_mace"];
const seq = [];
for (let i = 0; i < 9; i++) { g.onUse({ source: player, itemStack: item }); seq.push(item.props["smpw:element"]); M.__advance(11); }
console.log("Wechsel:", seq.join(" → "));
player.isSneaking = false; item.props["smpw:element"] = "wind"; log.length = 0;
g.onUse({ source: player, itemStack: item });
console.log("Wind-Fähigkeit:", log.filter(l => l.startsWith("cd:") || l === "knock" || l.startsWith("bar")).join(", "));
g.onUse({ source: player, itemStack: item }); console.log("sofort nochmal blockiert:", !log.slice(3).includes("knock"));
const hurt = { hurtEntity: { typeId: "minecraft:player", id: "p2" }, damage: 6, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: player } };
for (const fn of M.__subs.entityHurt) fn(hurt);
console.log("Schaden (erwartet 6 wie Element-Kolben, mit DEBUG ggf. Log):", hurt.damage);
log.length = 0; M.__advance(25); console.log("Hand-Effekte:", log.filter(l => l.startsWith("eff")).join(", "), "| Anzeige:", log.filter(l => l.startsWith("bar")).length > 0);
console.log("Lore gesetzt:", JSON.stringify(item.lore).slice(0, 120));
console.log("Warnungen:", warns.length, warns.slice(0, 5));
