// Stub-Test W3–W7: Rüstungen, Krone, /r, Codes, Plushies, Markt, Möbel/Autos (Platzieren, Abbauen, Lampe, Bett)
import * as M from "./mock.mjs";
import * as UI from "./mock-ui.mjs";
const warns = []; console.warn = (m) => warns.push(m);
let fails = 0;
const check = (name, cond, extra = "") => { if (!cond) fails++; console.log(`${cond ? "ok " : "FEHLER"} ${name}${extra ? " – " + extra : ""}`); };
const msgs = [];
const blocks = {}; // "x,y,z" → typeId
const spawned = [];
const dim = { id: "minecraft:overworld", dropped: [], getEntities: () => [], spawnParticle() {}, playSound() {},
  spawnItem(it) { this.dropped.push(it); },
  getBlock(l) {
    const k = `${Math.floor(l.x)},${Math.floor(l.y)},${Math.floor(l.z)}`;
    const t = blocks[k] ?? "minecraft:air";
    return { typeId: t, isAir: t === "minecraft:air", isLiquid: false, setPermutation: (p) => (blocks[k] = p.t), setType: (x) => (blocks[k] = x) };
  },
  getPlayers: () => [],
  spawnEntity(id, loc) { const e = mkEnt(id, loc); spawned.push(e); return e; },
};
function mkEnt(typeId, loc, fams = []) {
  const props = {};
  const box = typeId.includes("schrank") ? { size: 27, items: { 3: new M.ItemStack("minecraft:dirt", 5) } } : undefined;
  return { typeId, location: loc, dimension: dim, isValid: true, removed: false, props, rot: undefined,
    getDynamicProperty: (k) => props[k], setDynamicProperty: (k, v) => (props[k] = v),
    teleport(l, o) { this.location = l; this.rot = o?.rotation; }, setRotation(r) { this.rot = r; }, remove() { this.removed = true; this.isValid = false; },
    getComponent(c) {
      if (c === "minecraft:type_family") return { hasTypeFamily: (f) => fams.includes(f) };
      if (c === "minecraft:rideable") return { getRiders: () => [] };
      if (c === "minecraft:inventory" && box) return { container: { size: box.size, getItem: (i) => box.items[i], clearAll: () => (box.items = {}) } };
    } };
}
function mk(id, x = 0) {
  const effects = {}; const slots = new Array(36).fill(undefined); const log = []; const eq = {};
  const p = M.__fill({ id, name: id, typeId: "minecraft:player", isValid: true, playerPermissionLevel: 1, isSneaking: false, isInWater: false, isOnGround: false,
    location: { x, y: 70, z: 0 }, dimension: dim, effects, slots, log, eq, vel: { x: 0, y: 0, z: 0 },
    sendMessage: (m) => msgs.push(`${id}:${m}`),
    getVelocity() { return this.vel; }, getViewDirection: () => ({ x: 0, y: 0, z: 1 }),
    getEffect: (e) => effects[e], addEffect: (e, d, o) => (effects[e] = { duration: d, amplifier: o?.amplifier ?? 0 }), removeEffect: (e) => delete effects[e],
    applyKnockback: (h, v) => log.push(`kb${Math.round(Math.hypot(h.x, h.z) * 10) / 10}/${Math.round(v * 100) / 100}`),
    setSpawnPoint(l) { this.spawn = l; }, camera: { fade() {} },
    getComponent(c) {
      if (c === "minecraft:equippable") return { getEquipment: (s) => (typeof eq[s] === "string" ? { typeId: eq[s] } : eq[s]), setEquipment: (s, it) => (eq[s] = it) };
      if (c === "minecraft:inventory") return { container: { size: 36, get emptySlotsCount() { return slots.filter((s) => !s).length; },
        getItem: (i) => slots[i], setItem: (i, it) => (slots[i] = it),
        addItem(it) { const i = slots.findIndex((s) => !s); if (i < 0) return it; slots[i] = it; return undefined; } } };
    } });
  return p;
}
const has = (p, id) => p.slots.filter((s) => s?.typeId === id).reduce((n, s) => n + s.amount, 0);
const A = mk("Anna"), B = mk("Bo", 3), O = mk("Olli");
M.world.getAllPlayers = () => [A, B, O];
M.world.__overworld = { ...dim, getPlayers: () => [A, B, O], setWeather() {} };
let time = 0; M.world.getTimeOfDay = () => time; M.world.setTimeOfDay = (t) => (time = t);
M.world.setDynamicProperty("smpw:owners", JSON.stringify(["olli"]));
M.__itemTypes.push("minecraft:diamond", "minecraft:diamond_sword", "minecraft:iron_helmet", "minecraft:command_block", "minecraft:pig_spawn_egg",
  "minecraft:oak_planks", "minecraft:dirt", "smpw:f_stuhl_holz", "smpw:car_kart", "smpw:plushie_ukri", "smpw:god_mace");
let now = Date.UTC(2026, 11, 13, 12, 0); Date.now = () => now;
const E = await import("./scripts/economy.js");
const R = await import("./scripts/ranks.js");
const AR = await import("./scripts/armor.js");
const RW = await import("./scripts/rewards.js");
const MK = await import("./scripts/market.js");
const PR = await import("./scripts/prices.js");
const PL = await import("./scripts/placed.js");
const reg = {}; const r0 = M.__registry(reg).customCommandRegistry;
E.registerEconomyCommands(r0); R.registerRankCommands(r0); AR.registerArmorCommands(r0); RW.registerRewardCommands(r0); MK.registerMarketCommands(r0);
const fire = (name, ev) => { for (const fn of M.__subs[name] ?? []) fn(ev); };
const settle = async (n = 3) => { for (let i = 0; i < n; i++) { M.__advance(1); await new Promise((r) => setImmediate(r)); } };
for (const p of [A, B, O]) fire("playerSpawn", { player: p, initialSpawn: true });

// --- Codes ---
const CFG = await import("./scripts/config.js");
check("Ab Werk: keine Codes aktiv, Beispiele nicht einlösbar, Stats-Protokoll aus", Object.keys(CFG.CODES).length === 0 && !CFG.STATS.enabled);
reg["cmd:smpw:code"]({ sourceEntity: A }, "demofeuer"); await settle();
check("Beispiel-Code ab Werk abgelehnt", E.account("Anna").m === 1000 && /gibt es nicht/.test(msgs.at(-1)));
Object.assign(CFG.CODES, CFG.CODE_EXAMPLES); // nur für die folgenden Tests
reg["cmd:smpw:code"]({ sourceEntity: A }, "demofeuer"); await settle();
check("/code demofeuer: 50.000 Mine, Plattenspieler, Plushie", E.account("Anna").m === 51000 && has(A, "minecraft:jukebox") === 3 && has(A, "smpw:plushie_minifire") === 1
  && has(A, "minecraft:iron_hoe") === 1, `${E.account("Anna").m}`);
reg["cmd:smpw:code"]({ sourceEntity: A }, "demofeuer"); await settle();
check("/code demofeuer nur einmal", E.account("Anna").m === 51000 && /schon eingelöst/.test(msgs.at(-1)), msgs.at(-1));
UI.__answers.push({ selection: 2 });
reg["cmd:smpw:code"]({ sourceEntity: A }, "demodrache"); await settle(4);
check("/code demodrache: Auswahl → Drachen-Axt", has(A, "smpw:dragon_axe") === 1 && RW.usedCode(A, "demodrache"));
reg["cmd:smpw:code"]({ sourceEntity: B }, "demoaxolotl"); await settle(4); // Menü abgebrochen
check("/code demoaxolotl abgebrochen → nicht verbraucht", !RW.usedCode(B, "demoaxolotl"));
reg["cmd:smpw:code"]({ sourceEntity: B }, "demoamethyst"); await settle();
check("/code demoamethyst: 5000 Amethysten", E.account("Bo").a === 5000);
reg["cmd:smpw:code"]({ sourceEntity: B }, "gibtsnicht"); await settle();
check("Unbekannter Code", /gibt es nicht/.test(msgs.at(-1)));
// Inventar voll → Plushie als Wesen vor dem Spieler, Besitzer gesetzt
for (let i = 0; i < 36; i++) B.slots[i] ??= new M.ItemStack("minecraft:dirt", 64);
reg["cmd:smpw:code"]({ sourceEntity: B }, "demohai"); await settle();
const pl = spawned.at(-1);
check("Inventar voll: Plushie sitzt vor dem Spieler, gehört ihm", pl?.typeId === "smpw:plushie_einfachgustaf" && pl.props["smpw:owner"] === "bo");
// Plushie aufheben: fremd nein, Besitzer ja (nach Platz im Inventar)
fire("entityHitEntity", { damagingEntity: A, hitEntity: pl });
check("Fremder kann das Plushie nicht aufheben", !pl.removed);
B.slots[0] = undefined;
fire("entityHitEntity", { damagingEntity: B, hitEntity: pl });
check("Besitzer hebt es auf", pl.removed && has(B, "smpw:plushie_einfachgustaf") === 1);

// Plushie hinstellen: nur beim Schleichen auf die Oberseite
const n0 = spawned.length;
PL.plushieComponent.onUseOn({ source: A, blockFace: "Up", block: { location: { x: 5, y: 69, z: 5 } }, itemStack: { typeId: "smpw:plushie_minifire" } }); await settle();
check("Ohne Schleichen: nicht hinstellen (anziehen)", spawned.length === n0);
A.isSneaking = true;
PL.plushieComponent.onUseOn({ source: A, blockFace: "Up", block: { location: { x: 5, y: 69, z: 5 } }, itemStack: { typeId: "smpw:plushie_minifire" } }); await settle();
A.isSneaking = false;
const st = spawned.at(-1);
check("Schleichen + Boden: Plushie steht, gehört dem Spieler", spawned.length === n0 + 1 && st.typeId === "smpw:plushie_minifire" && st.location.y === 70 && st.props["smpw:owner"] === "anna");

// Stapel in der Hand: genau eins weniger (3 → 2 → 1 → leer)
A.isSneaking = true;
A.eq.Mainhand = new M.ItemStack("smpw:plushie_minifire", 3);
const left = [];
for (let i = 0; i < 3; i++) {
  PL.plushieComponent.onUseOn({ source: A, blockFace: "Up", block: { location: { x: 5, y: 69, z: 5 } }, itemStack: { typeId: "smpw:plushie_minifire" } }); await settle();
  left.push(A.eq.Mainhand?.amount ?? 0);
}
A.isSneaking = false;
check("Hinstellen nimmt genau ein Plushie vom Stapel", left.join() === "2,1,0", left.join());

// --- Plushie-Befehle, /r, Krone ---
let r = reg["cmd:smpw:platinumdot"]({ sourceEntity: A });
check("/platinumdot ohne Platin abgelehnt", r.status === 1);
reg["cmd:smpw:rang"]({ sourceEntity: O }, "Anna", "platin"); reg["cmd:smpw:rang"]({ sourceEntity: O }, "Anna", "schleim"); await settle();
reg["cmd:smpw:platinumdot"]({ sourceEntity: A }); await settle();
reg["cmd:smpw:platinumdot"]({ sourceEntity: A }); await settle();
check("/platinumdot einmal", has(A, "smpw:plushie_platinumdot") === 1 && /schon abgeholt/.test(msgs.at(-1)));
reg["cmd:smpw:schleimi"]({ sourceEntity: A }); await settle();
check("/schleimi = Gamingguides", has(A, "smpw:plushie_gamingguides") === 1);
reg["cmd:smpw:r"]({ sourceEntity: A }, "schleim"); await settle();
reg["cmd:smpw:r"]({ sourceEntity: A }, "schleim"); await settle();
check("/r schleim: vier Teile, einmal am Tag", ["helmet", "chestplate", "leggings", "boots"].every((x) => has(A, `smpw:slime_${x}`) === 1) && /Heute schon/.test(msgs.at(-1)));
check("/r krone ohne MineBlox abgelehnt", reg["cmd:smpw:r"]({ sourceEntity: A }, "krone").status === 1);
E.change("Olli", 0, 100000);
R.buyRank(O, "mineblox");
check("MineBlox kaufen gibt die Krone", R.hasRank(O, "mineblox") && has(O, "smpw:crown") === 1);

// --- Markt ---
check("Fremde Add-on-Gegenstände nicht im Markt", !PR.priceOf("other:diamond_sword"));
const moneyBeforeBlockedSale = E.account("Anna").m;
A.slots[34] = new M.ItemStack("smpw:god_mace", 1);
check("Gottstreitkolben nicht verkäuflich", !MK.sell(A, "smpw:god_mace", 1) && E.account("Anna").m === moneyBeforeBlockedSale && A.slots[34]?.typeId === "smpw:god_mace");
A.slots[34] = undefined;
check("Nicht verkäuflich: alles, was sich mit Gewinn herstellen lässt; Drachenschuppe und -erz schon", ["fire_mace", "dragon_sword", "dragon_boots", "ghost_stone", "healing_staff", "grappling_hook"].every((x) => !MK.sell(A, `smpw:${x}`, 1) && /kauft der Markt nicht an/.test(msgs.at(-1)))
  && !MK.sell(A, "smpw:dragon_scale", 1) && /nichts im Inventar/.test(msgs.at(-1)));

check("Preise: Diamant 100, Befehlsblock/Spawn-Ei nicht im Markt", PR.priceOf("minecraft:diamond") === 100 && !PR.priceOf("minecraft:command_block") && !PR.priceOf("minecraft:pig_spawn_egg"));
check("Preise: Eisenhelm aus Material, Möbel/Auto, Plushie nicht", PR.priceOf("minecraft:iron_helmet") === 76 && PR.priceOf("smpw:f_stuhl_holz") === 80
  && PR.priceOf("smpw:car_kart") === 2500 && !PR.priceOf("smpw:plushie_ukri"), `${PR.priceOf("minecraft:iron_helmet")}`);
check("Marktliste ohne Ausschlüsse", MK.marketItems().length === 8, MK.marketItems().map((i) => i.id).join());
check("Suche deutsch: diamantschwert, eisenhelm, möbel", MK.search("diamantschwert").map((i) => i.id).join() === "minecraft:diamond_sword"
  && MK.search("Eisenhelm").map((i) => i.id).join() === "minecraft:iron_helmet" && MK.search("möbel").map((i) => i.id).join() === "smpw:f_stuhl_holz");
check("Suche englisch: diamond", MK.search("diamond").length === 2);
B.slots.fill(undefined);
const before = E.account("Bo").m;
MK.buy(B, "minecraft:diamond", 3);
check("Kaufen: 3 Diamanten = 300 Mine", E.account("Bo").m === before - 300 && has(B, "minecraft:diamond") === 3);
MK.sell(B, "minecraft:diamond", 5);
check("Verkaufen: nur was da ist (3), voller Preis", E.account("Bo").m === before && has(B, "minecraft:diamond") === 0);
{ // Verkauf nur, wenn das Geld auch ankommt
  const eco = "smpw:eco:bo", saved = M.world.getDynamicProperty(eco), full = 2_000_000_000 - 50;
  MK.buy(B, "minecraft:diamond", 2);
  const acc = JSON.parse(M.world.getDynamicProperty(eco));
  M.world.setDynamicProperty(eco, JSON.stringify({ ...acc, m: full }));
  check("Verkaufen: Konto voll → Gegenstände bleiben", !MK.sell(B, "minecraft:diamond", 2) && has(B, "minecraft:diamond") === 2 && E.account("Bo").m === full);
  M.world.setDynamicProperty(eco, undefined);
  check("Verkaufen: kein Konto → Gegenstände bleiben", !MK.sell(B, "minecraft:diamond", 2) && has(B, "minecraft:diamond") === 2);
  M.world.setDynamicProperty(eco, JSON.stringify(acc));
  const set = M.world.setDynamicProperty; M.world.setDynamicProperty = () => { throw new Error("Test"); };
  const w0 = warns.length, sold = MK.sell(B, "minecraft:diamond", 2);
  M.world.setDynamicProperty = set; warns.length = w0;
  check("Verkaufen: Speichern scheitert → Gegenstände zurück", !sold && has(B, "minecraft:diamond") === 2 && E.account("Bo").m === acc.m);
  B.slots.fill(undefined); M.world.setDynamicProperty(eco, saved);
}
check("Zu teuer: kein Kauf", !MK.buy(B, "smpw:god_mace", 1) && has(B, "smpw:god_mace") === 0);
UI.__answers.push({ selection: 0 }, { formValues: ["holz"] });
reg["cmd:smpw:markt"]({ sourceEntity: B }); await settle(6);
const lst = UI.__forms.at(-1);
check("/markt: Suchen → Trefferliste", Array.isArray(lst.b) && lst.b.length === 1, JSON.stringify(lst.b?.[0]));

// --- Möbel: Platzieren, Abbauen, Lampe, Bett ---
dim.getPlayers = () => [A];
const chair = mkEnt("smpw:f_stuhl_holz", { x: 4.3, y: 70, z: 7.8 }, ["smpw_seat"]);
fire("entitySpawn", { entity: chair, cause: "Spawned" });
check("Platziert: Besitzer, mittig, zum Spieler gedreht", chair.props["smpw:owner"] === "anna" && chair.location.x === 4.5 && chair.rot?.y === 180);
const loaded = mkEnt("smpw:f_stuhl_holz", { x: 1, y: 70, z: 1 });
fire("entitySpawn", { entity: loaded, cause: "Loaded" });
check("Geladene Wesen bleiben unverändert", !loaded.props["smpw:owner"]);
fire("entityHitEntity", { damagingEntity: B, hitEntity: chair });
check("Fremder baut nicht ab", !chair.removed);
fire("entityHitEntity", { damagingEntity: O, hitEntity: chair });
check("Owner darf abbauen", chair.removed && has(O, "smpw:f_stuhl_holz") === 1);
const cab = mkEnt("smpw:f_kleiderschrank_weiss", { x: 0.5, y: 70, z: 0.5 }, ["smpw_storage"]);
fire("entitySpawn", { entity: cab, cause: "Spawned" });
A.slots[35] = undefined;
fire("entityHitEntity", { damagingEntity: A, hitEntity: cab });
check("Schrank abbauen: Inhalt fällt raus", cab.removed && dim.dropped.some((i) => i.typeId === "minecraft:dirt" && i.amount === 5));
const lamp = mkEnt("smpw:f_stehlampe", { x: 2.5, y: 70, z: 2.5 }, ["smpw_lamp", "smpw_tall"]);
fire("playerInteractWithEntity", { player: A, target: lamp });
check("Lampe an: Lichtblock einen Block höher", blocks["2,71,2"] === "minecraft:light_block_15", JSON.stringify(blocks));
fire("playerInteractWithEntity", { player: A, target: lamp });
check("Lampe aus: Lichtblock weg", blocks["2,71,2"] === "minecraft:air");
const bed = mkEnt("smpw:f_bett_weiss", { x: 9.5, y: 70, z: 9.5 }, ["smpw_bed"]);
time = 6000;
fire("playerInteractWithEntity", { player: A, target: bed });
check("Bett am Tag: nur Spawnpunkt", A.spawn?.x === 9.5 && time === 6000);
time = 15000;
fire("playerInteractWithEntity", { player: A, target: bed });
fire("playerInteractWithEntity", { player: B, target: bed });
await settle(5);
check("Nacht: erst wenn alle schlafen", time === 15000);
fire("playerInteractWithEntity", { player: O, target: bed });
await settle(45);
check("Alle im Bett → Morgen", time === 0);

// --- Rüstungen ---
for (const [s, piece] of [["Head", "helmet"], ["Chest", "chestplate"], ["Legs", "leggings"], ["Feet", "boots"]]) A.eq[s] = `smpw:slime_${piece}`;
A.vel = { x: 0.1, y: -0.9, z: 0 }; await settle(2);
A.isOnGround = true; A.vel = { x: 0.1, y: 0, z: 0 }; await settle(2);
check("Schleim: Aufkommen federt zurück", A.log.some((l) => l === "kb0.1/0.72"), A.log.join());
await settle(20);
check("Schleim: Sprungkraft III", A.effects.jump_boost?.amplifier === 2);
for (const s of ["Head", "Chest", "Legs", "Feet"]) A.eq[s] = undefined;
B.eq.Head = "smpw:axolotl_helmet"; B.eq.Feet = "smpw:axolotl_boots"; B.eq.Chest = "smpw:axolotl_chestplate"; B.eq.Legs = "smpw:axolotl_leggings";
await settle(20);
check("Axolotl-Schuhe an Land: leicht langsamer", B.effects.slowness?.amplifier === 0 && !B.effects.conduit_power);
B.isInWater = true; B.isSneaking = true; B.inputInfo = { getButtonState: () => "Pressed", getMovementVector: () => ({ x: 0, y: 1 }) };
await settle(20);
check("Axolotl unter Wasser: Meereskraft, Delfinsgnade, Schwimmstoß", !!B.effects.conduit_power && !!B.effects.dolphins_grace && B.log.some((l) => l.startsWith("kb1.1")));
fire("entityHurt", { hurtEntity: B, damage: 3 });
check("Axolotl-Hose: Regeneration nach Schaden", B.effects.regeneration?.amplifier === 1);

check("keine Warnungen", warns.length === 0, warns.join(" | "));
console.log(fails ? `${fails} FEHLER` : "alles ok");
console.log(`Warnungen: ${warns.length}`);

if (fails) process.exitCode = 1;
