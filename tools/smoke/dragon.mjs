// Stub-Test Drachen-Mod: Ausrüstung, Flügel, Befehle, Bann, /fly, Titel, Namensanzeige.
import * as M from "./mock.mjs";
const warns = []; console.warn = (m) => warns.push(m);
const logs = []; const ol = console.log; console.log = (m) => (String(m).startsWith("[SMPSTAT]") || String(m).startsWith("[smpw]") ? logs.push(String(m)) : ol(m));
const cmds = [];
const blocks = new Map(); // "x,y,z" → typeId
const k = (l) => `${l.x},${l.y},${l.z}`;
const mkBlock = (loc) => ({ location: loc, dimension: dim, get typeId() { return blocks.get(k(loc)) ?? "minecraft:air"; },
  permutation: { getState: () => false }, center: () => ({ x: loc.x + 0.5, y: loc.y + 0.5, z: loc.z + 0.5 }) });
const dim = {
  id: "minecraft:overworld",
  getBlock: (l) => mkBlock({ x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) }),
  runCommand: (c) => { cmds.push(c); const m = /^setblock (-?\d+) (-?\d+) (-?\d+) air (destroy|replace)$/.exec(c); if (m) blocks.delete(`${m[1]},${m[2]},${m[3]}`); return { successCount: 1 }; },
  spawnParticle() {}, playSound() {}, getEntities: () => [], getPlayers: () => [],
};
M.world.__overworld = dim;
M.world.getDefaultSpawnLocation = () => ({ x: 10000, y: 64, z: 10000 }); // Schutzzone weit weg
const effects = []; const knocks = []; const msgs = []; const damage = [];
function mkPlayer(id, name, x) {
  const eq = { Mainhand: undefined, Head: undefined, Chest: undefined, Legs: undefined, Feet: undefined };
  const inv = Array(36).fill(undefined);
  return M.__fill({
    id, name, typeId: "minecraft:player", isValid: true, isSneaking: false, isOnGround: true, isGliding: false, isInWater: false,
    location: { x, y: 64, z: 0 }, dimension: dim, playerPermissionLevel: 1, eq,
    getComponent: (c) => c === "minecraft:equippable" ? { getEquipment: (s) => eq[s], setEquipment: (s, it) => (eq[s] = it) }
      : c === "minecraft:inventory" ? { container: { size: 36, getItem: (i) => inv[i], setItem: (i, it) => (inv[i] = it) } }
      : c === "minecraft:health" ? {} : undefined,
    addEffect: (e, t, o) => effects.push(`${id}:${e}:${o?.amplifier}`), applyKnockback: (h, v) => knocks.push({ id, h, v }),
    sendMessage: (m) => msgs.push(`${id}:${m}`), startItemCooldown() {}, getGameMode: () => "Survival",
    getViewDirection: () => ({ x: 1, y: 0, z: 0 }), getHeadLocation() { return { x: this.location.x, y: 65.6, z: 0 }; },
    applyDamage: (n, o) => damage.push(`${id}:${n}`), getBlockFromViewDirection: () => undefined,
  });
}
const A = mkPlayer("a", "Alpha", 0), B = mkPlayer("b", "Beta", 3), C = mkPlayer("c", "Gamma", 100);
dim.getPlayers = (o) => [A, B, C].filter((p) => Math.abs(p.location.x - o.location.x) <= (o.maxDistance ?? 1e9));
M.world.getAllPlayers = () => [A, B, C];
await import("./scripts/main.js");
const reg = {}; for (const fn of M.__subs.startup) fn(M.__registry(reg));
console.log("Befehle: " + Object.keys(reg).filter((x) => x.startsWith("cmd:")).join(", ") + " | Ränge: " + reg["enum:smpw:rang"].join(","));
const se = (msg, src) => { for (const fn of M.__subs.scriptEventReceive) fn({ id: "smpw:owner", message: msg, sourceType: src }); };
se("add Alpha", "Entity"); se("add Alpha", "Server");
console.log("Owner aus Spiel ignoriert, aus Konsole gespeichert: " + M.__wprops["smpw:owners"]);
const run = (name, src, ...args) => { const r = reg["cmd:smpw:" + name]({ sourceEntity: src }, ...args); M.__advance(1); return r; };
console.log("/rang von Nicht-Owner: " + run("rang", B, "Gamma", "diamant").status + " | von Owner: " + JSON.stringify(run("rang", A, "Beta", "enderdrache")));
console.log("Ränge: " + M.__wprops["smpw:ranks"]);
C.playerPermissionLevel = 2;
console.log("Op ist automatisch Owner (/rang): " + run("rang", C, "Beta", "enderdrache").status);
C.playerPermissionLevel = 1;
console.log("/bann Owner: " + run("bann", B, "Alpha", "2h").message + " | falsche Zeit: " + run("bann", A, "Gamma", "zwei").message);
cmds.length = 0;
console.log("/bann Gamma 2h Spam: " + run("bann", A, "Gamma", "2h", "Spam").message.replace(/\d\d\.\d\d\. \d\d:\d\d/, "TT.MM. hh:mm") + " | Kick: " + cmds.some((c) => c.startsWith('kick "Gamma" Gebannt bis')));
cmds.length = 0; for (const fn of M.__subs.playerSpawn) fn({ player: C, initialSpawn: true });
console.log("Gebannt beim Beitritt gekickt: " + (cmds.length === 1) + " | /entbann: " + run("entbann", A, "Gamma").message);

// /fly: Beta ist EnderDrache, Gamma nicht
console.log("/fly ohne Rang: " + run("fly", C).status + " | mit Rang: " + run("fly", B).status);
B.isOnGround = false; knocks.length = 0; M.__advance(5);
console.log("Fliegt (Schübe in 5 Ticks): " + knocks.filter((x) => x.id === "b").length + " | Anzeige: " + (B.props["smpw:flyUntil"] > Date.now()));
run("fly", B); B.isOnGround = true;
console.log("Nochmal /fly = Landen, Pause gesetzt: " + (B.props["smpw:flyUntil"] === undefined && B.props["smpw:flyReady"] > Date.now()));

// Rüstung
Object.assign(A.eq, { Head: new M.ItemStack("smpw:dragon_helmet"), Legs: new M.ItemStack("smpw:dragon_leggings"), Feet: new M.ItemStack("smpw:dragon_boots") });
effects.length = 0; M.__advance(20);
console.log("Rüstungseffekte: " + effects.filter((e) => e.startsWith("a:")).join(", "));
const fall = { hurtEntity: A, damage: 10, cancel: false, damageSource: { cause: "fall" } };
for (const fn of M.__subs.entityHurt) fn(fall);
console.log("Fallschaden mit Hose gesperrt: " + fall.cancel);

// Flügel
const chest = new M.ItemStack("smpw:dragon_chestplate"); chest.dur.damage = 42; chest.ench.push({ type: { id: "protection" }, level: 4 });
A.eq.Chest = chest; A.isSneaking = true;
for (const fn of M.__subs.playerButtonInput) fn({ player: A, button: "Jump", newButtonState: "Pressed" });
console.log("Flügel aus: " + A.eq.Chest.typeId + " „" + A.eq.Chest.nameTag + "“");
A.isGliding = true; knocks.length = 0; M.__advance(3); A.isGliding = false;
console.log("Gleit-Schub je Tick: " + knocks.filter((x) => x.id === "a").length + " × " + knocks[0]?.h.x);
for (const fn of M.__subs.playerButtonInput) fn({ player: A, button: "Jump", newButtonState: "Pressed" });
console.log("Flügel ein: " + A.eq.Chest.typeId + ", Haltbarkeit " + A.eq.Chest.dur.damage + ", Verzauberung " + JSON.stringify(A.eq.Chest.ench));
A.isSneaking = false;

// Spitzhacke 5×5×5 (alles Stein bis auf eine Kiste)
for (let x = -2; x <= 2; x++) for (let y = 62; y <= 66; y++) for (let z = 8; z <= 12; z++) blocks.set(`${x},${y},${z}`, "minecraft:stone");
blocks.set("1,64,10", "minecraft:chest"); blocks.delete("0,64,10");
A.eq.Mainhand = new M.ItemStack("smpw:dragon_pickaxe");
cmds.length = 0;
reg["smpw:dragon_tool"].onMineBlock({ source: A, block: mkBlock({ x: 0, y: 64, z: 10 }), minedBlockPermutation: { type: { id: "minecraft:stone" } } }, { params: { kind: "pickaxe" } });
M.__advance(10);
console.log("Spitzhacke: " + cmds.length + " Blöcke (erwartet 123: 125 − Mitte − Kiste), Kiste steht: " + (blocks.get("1,64,10") === "minecraft:chest"));
A.isSneaking = true; cmds.length = 0;
reg["smpw:dragon_tool"].onMineBlock({ source: A, block: mkBlock({ x: 0, y: 64, z: 10 }), minedBlockPermutation: { type: { id: "minecraft:stone" } } }, { params: { kind: "pickaxe" } });
M.__advance(5); console.log("Schleichen = normal: " + (cmds.length === 0)); A.isSneaking = false;

// Kreativ: Spitzhacke baut ohne Drops ab (setblock … replace statt destroy)
for (let x = -2; x <= 2; x++) for (let y = 62; y <= 66; y++) for (let z = 18; z <= 22; z++) blocks.set(`${x},${y},${z}`, "minecraft:stone");
A.getGameMode = () => "Creative"; cmds.length = 0;
reg["smpw:dragon_tool"].onMineBlock({ source: A, block: mkBlock({ x: 0, y: 64, z: 20 }), minedBlockPermutation: { type: { id: "minecraft:stone" } } }, { params: { kind: "pickaxe" } });
M.__advance(10);
console.log("Kreativ: " + cmds.length + " Blöcke, alle ohne Drops: " + cmds.every((c) => c.endsWith(" air replace")));
A.getGameMode = () => "Survival";

// Fernabbau (Helm): Tippen/Rechtsklick mit Smaragd-Spitzhacke auf Stein 15 weit, ohne Helm nichts, nah dran nichts
blocks.set("15,65,0", "minecraft:stone"); blocks.set("3,65,0", "minecraft:stone");
const far = (x) => { A.getBlockFromViewDirection = () => ({ block: mkBlock({ x, y: 65, z: 0 }) }); };
const pick = new M.ItemStack("smpw:emerald_pickaxe"); // hasTag liefert im Mock false → Rückfall über die ID
A.eq.Mainhand = pick;
const use = () => { reg["smpw:tool"].onUse({ source: A, itemStack: pick }, { params: { kind: "pickaxe" } }); M.__advance(5); };
const helm = A.eq.Head; A.eq.Head = undefined; far(15); cmds.length = 0; use();
const noHelm = cmds.length; A.eq.Head = helm; use();
const withHelm = cmds.filter((c) => c.startsWith("setblock 15 65 0")).length; far(3); cmds.length = 0; use();
console.log("Fernabbau per Tippen: ohne Helm " + noHelm + ", mit Helm " + withHelm + " (erwartet 1), nah dran " + cmds.length + " (erwartet 0)");
A.getBlockFromViewDirection = () => undefined;

// Axt: Baum mit Laub vs. Säule ohne Laub
for (let y = 70; y <= 75; y++) blocks.set(`50,${y},0`, "minecraft:oak_log");
blocks.set("51,75,0", "minecraft:oak_leaves");
for (let y = 70; y <= 75; y++) blocks.set(`60,${y},0`, "minecraft:oak_log");
cmds.length = 0;
const axe = (x) => reg["smpw:dragon_tool"].onMineBlock({ source: A, block: mkBlock({ x, y: 69, z: 0 }), minedBlockPermutation: { type: { id: "minecraft:oak_log" } } }, { params: { kind: "axe" } });
axe(50); M.__advance(5); const tree = cmds.length; cmds.length = 0; axe(60); M.__advance(5);
console.log("Axt: Baum " + tree + " Stämme gefällt, Säule ohne Laub: " + cmds.length);

// Schwert
const zombie = { id: "z", typeId: "minecraft:zombie", isValid: true, location: { x: 2, y: 64, z: 0 }, dimension: dim, applyDamage: (n) => damage.push("z:" + n) };
const sw = (n) => reg["smpw:dragon_tool"].onHitEntity({ attackingEntity: A, hitEntity: zombie, itemStack: new M.ItemStack("smpw:dragon_sword") }, { params: { kind: "sword" } });
sw(); sw(); M.__advance(20);
console.log("Schwert: Schaden " + damage.filter((d) => d.startsWith("z:")).join(", ") + " (zweiter Schlag in Abklingzeit)");

// Titel und Namensanzeige
for (let i = 0; i < 3; i++) for (const fn of M.__subs.entityDie) fn({ deadEntity: { id: "m" + i, typeId: "minecraft:zombie" }, damageSource: { damagingEntity: A } });
M.__advance(200);
const bars = []; A.onScreenDisplay = { setActionBar: (m) => bars.push(m.rawtext.map((r) => r.text ?? "").join("")) };
M.__advance(10);
console.log("Anzeige bei Alpha: " + JSON.stringify(bars.at(-1)?.replace(/§./g, "")));
console.log("Namensschilder aus: " + [A, B, C].every((p) => p.nameTag === ""));
console.log("Titel im Log: " + logs.filter((l) => l.includes('"ttl"')).map((l) => l.match(/"ttl","t":(\{.*?\})/)?.[1]).at(-1));
console.log = ol;
console.log("Warnungen: " + warns.length + " " + JSON.stringify(warns.slice(0, 5)));
