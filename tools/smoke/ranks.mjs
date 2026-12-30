// Stub-Test Ränge (W2): Shop, mehrere Ränge, Team-Rang, Owner, Vorteile
import * as M from "./mock.mjs";
import * as UI from "./mock-ui.mjs";
const warns = []; console.warn = (m) => warns.push(m);
let fails = 0;
const check = (name, cond, extra = "") => { if (!cond) fails++; console.log(`${cond ? "ok " : "FEHLER"} ${name}${extra ? " – " + extra : ""}`); };
const msgs = [];
const dim = { id: "minecraft:overworld", ents: [], getEntities() { return this.ents; }, getPlayers: () => [], spawnParticle() {}, playSound() {},
  dropped: [], spawnItem(it) { this.dropped.push(it); }, getBlock: () => undefined };
function mk(id, op = false, x = 1000) {
  const effects = {}; const slots = new Array(36).fill(undefined); const log = [];
  const p = M.__fill({ id, name: id, typeId: "minecraft:player", isValid: true, playerPermissionLevel: op ? 2 : 1, isSneaking: false, isInWater: false,
    location: { x, y: 70, z: 0 }, dimension: dim, effects, slots, log, chest: undefined,
    sendMessage: (m) => msgs.push(`${id}:${m}`),
    getEffect: (e) => effects[e], addEffect: (e, d, o) => (effects[e] = { duration: d, amplifier: o.amplifier }), removeEffect: (e) => delete effects[e],
    applyDamage: (n) => log.push(`dmg${n}`), applyKnockback: (h, v) => log.push(`kb${Math.round(Math.hypot(h.x, h.z) * 10) / 10}`),
    startItemCooldown() {},
    getComponent(c) {
      if (c === "minecraft:health") return { currentValue: 20 };
      if (c === "minecraft:equippable") return { getEquipment: () => (p.chest ? { typeId: p.chest } : undefined) };
      if (c === "minecraft:inventory") return { container: { size: 36, getItem: (i) => slots[i], setItem: (i, it) => (slots[i] = it),
        addItem(it) { const i = slots.findIndex((s) => !s); if (i < 0) return it; slots[i] = it; return undefined; } } };
    } });
  return p;
}
const A = mk("Anna"), B = mk("Bo", false, 1003), O = mk("Olli", true), Z = mk("Zoe", true);
dim.ents = [A, B];
M.world.getAllPlayers = () => [A, B, O, Z];
M.world.setDynamicProperty("smpw:owners", JSON.stringify(["olli"]));
// Alter Stand: ein Rang als Text
M.world.setDynamicProperty("smpw:ranks", JSON.stringify({ bo: "enderdrache" }));
let now = Date.UTC(2026, 11, 13, 12, 0); Date.now = () => now;
const E = await import("./scripts/economy.js");
const R = await import("./scripts/ranks.js");
const P = await import("./scripts/perks.js");
const reg = {}; const r0 = M.__registry(reg).customCommandRegistry;
E.registerEconomyCommands(r0); R.registerRankCommands(r0); P.registerPerkCommands(r0);
const fire = (name, ev) => { for (const fn of M.__subs[name] ?? []) fn(ev); };
const settle = async (n = 3) => { for (let i = 0; i < n; i++) { M.__advance(1); await new Promise((r) => setImmediate(r)); } };
for (const p of [A, B, O, Z]) fire("playerSpawn", { player: p, initialSpawn: true });

// Owner und alte Daten
check("Op ist nicht mehr automatisch Owner", !R.isOwner(Z) && R.isOwner(O));
check("Alter Rang (Text) wird gelesen", R.ranksOf(B).join() === "enderdrache" && R.canFly(B));
check("Kalenderwoche", P.weekKey(Date.UTC(2026, 11, 13, 12)) === "2026-W50" && P.weekKey(Date.UTC(2027, 0, 1, 12)) === "2026-W53" && P.weekKey(Date.UTC(2026, 0, 1, 12)) === "2026-W01",
  [P.weekKey(Date.UTC(2026, 11, 13, 12)), P.weekKey(Date.UTC(2027, 0, 1, 12)), P.weekKey(Date.UTC(2026, 0, 1, 12))].join());

// Shop: /rang → Menü, Smaragd kaufen (1 Amethyst)
E.change("Anna", 0, 5);
UI.__answers.push({ selection: 7 }, { selection: 0 });
let r = reg["cmd:smpw:rang"]({ sourceEntity: A }); await settle(5);
check("/rang öffnet Shop, Smaragd gekauft", r.status === 0 && R.hasRank(A, "smaragd") && E.account("Anna").a === 4, msgs.at(-1));
const shop = UI.__forms.at(-2);
check("Shop sortiert, Preis sichtbar", /Jukebox/.test(shop.b[0]) && /Smaragd/.test(shop.b[7]) && /1\.000\.000/.test(shop.b[0]), shop.b[0]);
UI.__answers.push({ selection: 5 }, { selection: 0 });
reg["cmd:smpw:rang"]({ sourceEntity: A }); await settle(5);
check("Zu teuer: Diamant nicht gekauft", !R.hasRank(A, "diamant") && /brauchst/.test(msgs.at(-1)), msgs.at(-1));
UI.__answers.push({ selection: 0 });
r = reg["cmd:smpw:rang"]({ sourceEntity: A }, "list"); await settle(3);
check("/rang list zeigt Übersicht", /Jukebox.*1\.000\.000/s.test(UI.__forms.at(-1).bd) && /Team-Ränge/.test(UI.__forms.at(-1).bd));

// Jukebox kaufen: Preis an die Ops (Olli, Zoe) gleichmäßig
E.change("Anna", 0, 1_000_000);
check("Jukebox kaufen", R.buyRank(A, "jukebox") && E.account("Anna").a === 4);
check("Preis an Ops verteilt", E.account("Olli").a === 500_000 && E.account("Zoe").a === 500_000 && E.account("Bo").a === 0,
  `${E.account("Olli").a}/${E.account("Zoe").a}`);
check("Mehrere Ränge, Anzeige = bester", R.ranksOf(A).join() === "jukebox,smaragd" && R.rankOf(A) === "jukebox" && R.canFly(A));

// Owner vergibt Ränge, Team-Rang ersetzt, rangweg, keiner
r = reg["cmd:smpw:rang"]({ sourceEntity: A }, "Bo", "mineblox");
check("Nicht-Owner darf nicht vergeben", r.status === 1);
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Bo", "mineblox"); await settle();
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Bo", "mod"); await settle();
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Bo", "admin"); await settle();
check("Owner vergibt Rang + Team-Rang (ersetzt)", R.ranksOf(B).join() === "enderdrache,mineblox" && R.teamRankOf(B) === "admin" && R.rankOf(B) === "admin");
reg["cmd:smpw:rangweg"]({ sourceEntity: O }, "Bo", "enderdrache"); await settle();
check("/rangweg nimmt einen", R.ranksOf(B).join() === "mineblox" && !R.canFly(B));

// Effekte: MineBlox +10 Herzen, OP Stärke III/Nachtsicht, beides → +15 → 8 Stufen
M.__advance(41);
check("MineBlox: Gesundheitsschub Stufe 5 (+10 Herzen)", B.effects.health_boost?.amplifier === 4, JSON.stringify(B.effects));
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Bo", "op"); await settle(); M.__advance(41);
check("MineBlox + OP: +16 Herzen, Stärke III, Nachtsicht", B.effects.health_boost?.amplifier === 7 && B.effects.strength?.amplifier === 2 && B.effects.night_vision?.amplifier === 1,
  JSON.stringify(B.effects));
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Bo", "keiner"); await settle(); M.__advance(41);
check("keiner: alle Ränge und Effekte weg", !R.ranksOf(B).length && !R.teamRankOf(B) && !B.effects.health_boost && !B.effects.strength);
B.effects.strength = { duration: 3600, amplifier: 0 }; M.__advance(41);
check("Fremder Trank-Effekt bleibt", B.effects.strength?.duration === 3600);

// Jukebox-Schallwelle
A.isSneaking = true;
fire("playerButtonInput", { player: A, button: "Jump", newButtonState: "Pressed" });
check("Schallwelle: Bo 7 Schaden + weggestoßen, Anna selbst nicht", B.log.join() === "dmg7,kb2.5" && !A.log.length, B.log.join());
fire("playerButtonInput", { player: A, button: "Jump", newButtonState: "Pressed" });
check("Schallwelle: Abklingzeit", B.log.length === 2);
A.chest = "smpw:dragon_chestplate"; M.__advance(10 * 20 + 1);
fire("playerButtonInput", { player: A, button: "Jump", newButtonState: "Pressed" });
check("Schallwelle nicht mit Drachen-Brustplatte", B.log.length === 2);
A.chest = undefined; A.isSneaking = false;
fire("playerButtonInput", { player: B, button: "Jump", newButtonState: "Pressed" });
check("Ohne Rang keine Schallwelle", !A.log.length);

// /dirt (Smaragd, Woche), /dot (Platin), /diamant (Diamant, Monat)
A.slots[0] = new M.ItemStack("minecraft:oak_planks", 20); A.slots[1] = new M.ItemStack("smpw:emerald_sword"); A.slots[2] = new M.ItemStack("minecraft:stone", 64);
A.slots[3] = new M.ItemStack("minecraft:red_shulker_box"); A.slots[4] = new M.ItemStack("minecraft:apple", 3);
r = reg["cmd:smpw:dot"]({ sourceEntity: A });
check("/dot ohne Platin: nein", r.status === 1);
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Anna", "platin"); await settle();
reg["cmd:smpw:dot"]({ sourceEntity: A }); await settle();
check("/dot: Blöcke grün, Waffe/Shulker/Apfel bleiben", A.slots[0].typeId === "minecraft:green_stained_glass" && A.slots[0].amount === 20 && A.slots[2].typeId === "minecraft:cactus"
  && A.slots[1].typeId === "smpw:emerald_sword" && A.slots[3].typeId === "minecraft:red_shulker_box" && A.slots[4].typeId === "minecraft:apple",
  A.slots.slice(0, 5).map((s) => s?.typeId).join());
reg["cmd:smpw:dirt"]({ sourceEntity: A }); await settle();
check("/dirt: 31 freie Felder mit 64 Erde", A.slots.filter((s) => s?.typeId === "minecraft:dirt" && s.amount === 64).length === 31, msgs.at(-1));
for (let i = 5; i < 36; i++) A.slots[i] = undefined;
reg["cmd:smpw:dirt"]({ sourceEntity: A }); await settle();
check("/dirt zweimal in der Woche: nein", A.slots.filter(Boolean).length === 5 && /Woche/.test(msgs.at(-1)));
now += 7 * 86400e3; reg["cmd:smpw:dirt"]({ sourceEntity: A }); await settle();
check("/dirt nächste Woche wieder", A.slots.filter(Boolean).length === 36);
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Anna", "diamant"); await settle();
reg["cmd:smpw:diamant"]({ sourceEntity: A }); await settle();
check("/diamant bei vollem Inventar: 5 Stacks auf den Boden", dim.dropped.filter((d) => d.typeId === "minecraft:diamond" && d.amount === 64).length === 5);
reg["cmd:smpw:diamant"]({ sourceEntity: A }); await settle();
check("/diamant zweimal im Monat: nein", dim.dropped.length === 5 && /Monat/.test(msgs.at(-1)));

console.log(`Fehler: ${fails} | Warnungen: ${warns.length}`, warns.slice(0, 5));

if (fails) process.exitCode = 1;
