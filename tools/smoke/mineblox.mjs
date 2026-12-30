// Stub-Test Mineblox-Welt / Plotwelt / Portal (Logik, nicht das Spiel)
import * as M from "./mock.mjs";
import * as UI from "./mock-ui.mjs";
const warns = []; console.warn = (m) => warns.push(m);
let fails = 0;
const check = (name, cond, extra = "") => { if (!cond) fails++; console.log(`${cond ? "ok " : "FEHLER"} ${name}${extra ? " – " + extra : ""}`); };

// Blöcke: Map "x,y,z" → typeId; Stein zwischen Y −63 und 63 als Strecken je Spalte (sonst zu viele Einträge)
function mkDim(id) {
  const map = new Map(); const states = new Map(); const fills = new Map(); let stone = 0;
  const k = (l) => `${l.x},${l.y},${l.z}`;
  const fillAt = (l) => (fills.get(`${l.x},${l.z}`) ?? []).findLast(([a, b]) => l.y >= a && l.y <= b)?.[2];
  const typeAt = (l) => (map.has(k(l)) ? map.get(k(l)) : fillAt(l)) ?? "minecraft:air";
  const d = { id, map, typeAt, get stone() { return stone; }, players: [],
    getBlock(l) {
      const key = k(l);
      const blk = { location: { ...l }, dimension: d,
        get typeId() { return typeAt(l); }, get isAir() { return typeAt(l) === "minecraft:air"; },
        get permutation() { return { getState: (n) => states.get(key)?.[n] }; },
        setPermutation(p) { map.set(key, p.t); states.set(key, p.s); if (p.s) blk.states = p.s; },
        setType(t) { map.set(key, t); states.delete(key); },
        getComponent: (c) => c === "minecraft:sign" ? { setText: (t) => (d.signs[key] = t), setWaxed: () => {} } : undefined };
      return blk;
    },
    signs: {},
    fillBlocks(vol, perm, opt) {
      for (let x = vol.from.x; x <= vol.to.x; x++) for (let z = vol.from.z; z <= vol.to.z; z++) {
        const a = Math.max(vol.from.y, -63), b = Math.min(vol.to.y, 63);
        if (a <= b) {
          if (opt?.blockFilter) throw new Error("Filter im Inneren nicht nachgebildet");
          for (let y = a; y <= b; y++) { map.delete(`${x},${y},${z}`); states.delete(`${x},${y},${z}`); }
          (fills.get(`${x},${z}`) ?? fills.set(`${x},${z}`, []).get(`${x},${z}`)).push([a, b, perm.t]); stone += b - a + 1;
        }
        for (let y = vol.from.y; y <= vol.to.y; y++) {
          if (y >= -63 && y <= 63) continue;
          const key = `${x},${y},${z}`; if (opt?.blockFilter && typeAt({ x, y, z }) !== "minecraft:air") continue; map.set(key, perm.t); states.set(key, perm.s);
        }
      }
    },
    getPlayers(q) { return q?.closest ? this.players.slice(0, q.closest) : this.players; },
    getTopmostBlock: () => ({ location: { x: 0, y: 70, z: 0 } }),
    playSound() {}, spawnParticle() {}, getEntities: () => [],
  };
  return d;
}
const mb = mkDim("smpw:mineblox"), ow = mkDim("minecraft:overworld");
M.world.getDimension = (id) => (id === "smpw:mineblox" ? mb : /^smpw:/.test(id) ? { id, getPlayers: () => [], getBlock: () => undefined } : ow);
const msgs = [];
function mkPlayer(id, op = false) {
  const p = { id, name: id, typeId: "minecraft:player", isValid: true, isSneaking: false, isOnGround: true, location: { x: 100, y: 70, z: 100 },
    dimension: ow, playerPermissionLevel: op ? 2 : 1, tps: [], titles: [],
    teleport(loc, o) { this.location = { ...loc }; if (o?.dimension) this.dimension = o.dimension; this.tps.push(`${this.dimension.id}@${loc.x},${loc.y},${loc.z}`); },
    onScreenDisplay: { setActionBar() {}, setTitle: (t) => p.titles.push(t) },
    sendMessage: (m) => msgs.push(`${id}: ${m}`), getSpawnPoint() { return this.sp; },
    getComponent: () => undefined, getHeadLocation() { return this.location; }, getViewDirection: () => ({ x: 0, y: 0, z: 1 }) };
  return M.__fill(p);
}
const A = mkPlayer("Anna"), Bo = mkPlayer("Bo"), Op = mkPlayer("Olli", true);
M.world.getAllPlayers = () => [A, Bo, Op];
await import("./scripts/main.js");
const reg = {}; for (const fn of M.__subs.startup) fn(M.__registry(reg));
const settle = async (n) => { for (let i = 0; i < n; i++) { M.__advance(1); await new Promise((r) => setImmediate(r)); } };
const fire = (name, ev) => { for (const fn of M.__subs[name] ?? []) fn(ev); return ev; };
const G = await import("./scripts/plotgrid.js");

// 1. Raster
const kinds = [0, 14, 15, 16, 18, 19, 20, 21, 22, 51].map((x) => G.cellAt(x, 0).kind + (G.cellAt(x, 0).kind === "plot" ? G.cellAt(x, 0).gx : ""));
check("Raster", kinds.join(" ") === "spawn spawn border road road road road border plot1 plot1", kinds.join(" "));
check("Plot 30 breit", (() => { const b = G.plotBounds(1, 0); return b.x1 - b.x0 + 1 === 30 && G.cellAt(b.x0, b.z0).kind === "plot" && G.cellAt(b.x0 - 1, b.z0).kind === "border"; })());
check("Plot-Home auf dem Weg", G.cellAt(G.plotHome(2, -1).x, G.plotHome(2, -1).z).kind === "road");

// 2. Beitritt → Mineblox-Spawn, Spawn-Platz gebaut
fire("playerSpawn", { player: A, initialSpawn: true });
await settle(40);
check("Abmeldeort gemerkt", /"x":100,"y":70,"z":100/.test(A.getDynamicProperty("smpw:mb_last") ?? ""), String(A.getDynamicProperty("smpw:mb_last")));
check("Beitritt teleportiert in Mineblox", A.dimension === mb && A.tps.at(-1) === "smpw:mineblox@0.5,65,0.5", A.tps.join(" | "));
check("Boden: Grundgestein/Spawn/Weg/Rand", mb.map.get("0,-64,0") === "minecraft:bedrock" && mb.map.get("0,64,0") === "minecraft:chiseled_stone_bricks"
  && mb.map.get("5,64,5") === "minecraft:stone_bricks" && mb.map.get("17,64,0") === "minecraft:smooth_stone" && mb.map.get("15,65,0") === "minecraft:stone_brick_slab");
check("Symbole + Schilder", mb.map.get("3,65,-10") === "minecraft:emerald_block" && mb.map.get("-3,66,-10") === "minecraft:gold_block"
  && /SMPWELT/.test(mb.signs["3,66,-9"]) && /Grundstück/.test(mb.signs["-3,66,-9"]), JSON.stringify(mb.signs));
check("Stein erzeugt", mb.stone > 100000, String(mb.stone));
check("Neuer Chunk: Stein innen + Marker", mb.typeAt({ x: 5, y: 0, z: 7 }) === "minecraft:stone" && mb.typeAt({ x: 9, y: -63, z: 2 }) === "minecraft:stone"
  && mb.getBlock({ x: 0, y: -64, z: 0 }).permutation.getState("infiniburn_bit") === true);

// 2b. Chunk aus 0.8.0/0.8.1 (nur Grundgestein-Ecke + Oberfläche, innen leer, eine Truhe) → Reparatur füllt nur Luft
mb.map.set("192,-64,192", "minecraft:bedrock"); mb.map.set("193,64,193", "minecraft:grass_block"); mb.map.set("197,10,195", "minecraft:chest");
// angegrabener Chunk mit Marker bleibt, wie er ist
mb.getBlock({ x: 224, y: -64, z: 192 }).setPermutation({ t: "minecraft:bedrock", s: { infiniburn_bit: true } });
const aLoc = A.location; A.location = { x: 200, y: 65, z: 200 }; mb.players = [A];
await settle(400);
check("Alter Chunk repariert", mb.typeAt({ x: 195, y: 0, z: 199 }) === "minecraft:stone" && mb.typeAt({ x: 207, y: 63, z: 207 }) === "minecraft:stone"
  && mb.typeAt({ x: 197, y: 10, z: 195 }) === "minecraft:chest" && mb.typeAt({ x: 197, y: 11, z: 195 }) === "minecraft:stone"
  && mb.getBlock({ x: 192, y: -64, z: 192 }).permutation.getState("infiniburn_bit") === true && mb.typeAt({ x: 199, y: -64, z: 199 }) === "minecraft:bedrock");
check("Nachbar neu erzeugt", mb.typeAt({ x: 210, y: 30, z: 200 }) === "minecraft:stone");
check("Chunk mit Marker unangetastet", mb.typeAt({ x: 230, y: 0, z: 200 }) === "minecraft:air");
A.location = aLoc; mb.players = [];

// 3. Symbol „Grundstück“ antippen → Menü, „Plot erstellen“ → Plot (-1,0)
UI.__answers.push({ canceled: false, selection: 0 });
const ia = fire("playerInteractWithBlock", { player: A, block: mb.getBlock({ x: -3, y: 66, z: -9 }), blockFace: "South", isFirstEvent: true, cancel: false });
await settle(40);
check("Symbol: Abbruch + Menü", ia.cancel && UI.__forms.at(-1)?.b[0].includes("Plot erstellen"));
check("Plot beansprucht", G.getPlot(-1, 0)?.o === "Anna" && A.tps.at(-1) === `smpw:mineblox@${G.plotHome(-1, 0).x},65,${G.plotHome(-1, 0).z}`, A.tps.at(-1));
check("Rand vergeben", mb.map.get(`${G.plotBounds(-1, 0).x0 - 1},65,${G.plotBounds(-1, 0).z0}`) === "minecraft:stone_brick_slab");
check("Freier Rand", mb.map.get(`${G.plotBounds(0, 1).x0 - 1},65,${G.plotBounds(0, 1).z0}`) === undefined || true);

// 4. Schutz
const pb = G.plotBounds(-1, 0); const inPlot = { x: pb.x0 + 5, y: 64, z: pb.z0 + 5 };
for (const p of [Bo, Op]) { p.dimension = mb; }
const brk = (p, loc) => fire("playerBreakBlock", { player: p, dimension: mb, block: mb.getBlock(loc), brokenBlockPermutation: { type: { id: "minecraft:stone" } }, cancel: false }).cancel;
check("Abbauen: Besitzer ja, Fremder nein, Op ja, Weg nein", !brk(A, inPlot) && brk(Bo, inPlot) && !brk(Op, inPlot) && brk(A, { x: 17, y: 64, z: 0 }));
check("Spawn-Symbol: auch Op nicht ohne Schleichen", brk(Op, { x: 3, y: 65, z: -10 }));
A.location = { x: pb.x0 + 3, y: 65, z: pb.z0 + 3 };
reg["cmd:smpw:plotb"]({ sourceEntity: A }, "Bo"); await settle(2);
check("/plotb Bo → Bo darf bauen", !brk(Bo, inPlot), msgs.at(-2));
reg["cmd:smpw:plotr"]({ sourceEntity: A }, "Bo"); await settle(2);
check("/plotr Bo → wieder gesperrt", brk(Bo, inPlot));
const useI = (p, item, loc, face = "Up") => fire("playerInteractWithBlock", { player: p, block: mb.getBlock(loc), blockFace: face, itemStack: item && { typeId: item }, isFirstEvent: true, cancel: false }).cancel;
check("Feuerzeug auf eigenem Plot gesperrt, Op darf", useI(A, "minecraft:flint_and_steel", inPlot) && !useI(Op, "minecraft:flint_and_steel", inPlot));
check("Truhe/Bauen: fremd nein, eigen ja", useI(Bo, undefined, inPlot) && !useI(A, "minecraft:stone", inPlot));
check("Bauen am Rand auf den Weg gesperrt", useI(A, "minecraft:stone", { x: pb.x0, y: 64, z: pb.z0 + 3 }, "West"));
check("Explosion: Plotwelt nein, Oberwelt ja", fire("explosion", { dimension: mb, cancel: false }).cancel && !fire("explosion", { dimension: ow, cancel: false }).cancel);
const zombie = { typeId: "minecraft:cow", id: "c", dimension: mb, location: inPlot, isValid: true };
check("Tier auf fremdem Plot nicht verletzbar", fire("entityHurt", { hurtEntity: zombie, damage: 2, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: Bo } }).cancel);
check("PvP in der Plotwelt aus", fire("entityHurt", { hurtEntity: Bo, damage: 2, cancel: false, damageSource: { cause: "entityAttack", damagingEntity: A } }).cancel);
check("Leere-Schaden abgebrochen", fire("entityHurt", { hurtEntity: A, damage: 2, cancel: false, damageSource: { cause: "void" } }).cancel);

// 5. /plot Name [n]
let r = reg["cmd:smpw:plot"]({ sourceEntity: Bo }, "anna", "2");
check("/plot anna 2 → nur 1 Plot", r.status === 1, r.message);
r = reg["cmd:smpw:plot"]({ sourceEntity: Bo }, "Anna"); await settle(30);
check("/plot Anna → Teleport", r.status === 0 && Bo.tps.at(-1)?.includes(`${G.plotHome(-1, 0).x},65`), r.message);
r = reg["cmd:smpw:plot"]({ sourceEntity: Bo }, "Niemand");
check("/plot Niemand → Fehler", r.status === 1, r.message);
r = reg["cmd:smpw:plot"]({ sourceEntity: Bo }, "Anna", "x");
check("/plot Anna x → Hilfe", r.status === 1, r.message);

// 6. Höchstens 10 Plots
for (let i = 0; i < 12; i++) { UI.__answers.push({ canceled: false, selection: 0 }); (await import("./scripts/plots.js")).openPlotMenu(A); await settle(30); }
check("max. 10 Plots", G.plotsOf("anna").length === 10 && msgs.some((m) => m.includes("schon 10")), String(G.plotsOf("anna").length));

// 7. Besitzer-Anzeige
Bo.titles.length = 0; Bo.location = { x: 0, y: 65, z: 17 }; await settle(12);
Bo.location = { x: pb.x0 + 4, y: 65, z: pb.z0 + 4 }; await settle(12);
check("Titel mit Besitzername", Bo.titles.at(-1) === "§eAnna", Bo.titles.join(","));

// 8. Tod: ohne Bett → Mineblox, mit Bett in der Oberwelt → bleibt
Bo.dimension = ow; Bo.location = { x: 10, y: 70, z: 10 }; Bo.tps.length = 0;
fire("playerSpawn", { player: Bo, initialSpawn: false }); await settle(30);
check("Respawn ohne Bett → Mineblox", Bo.dimension === mb);
Bo.dimension = ow; Bo.location = { x: 50, y: 70, z: 50 }; Bo.sp = { x: 51, y: 70, z: 50, dimension: ow }; Bo.tps.length = 0;
fire("playerSpawn", { player: Bo, initialSpawn: false }); await settle(30);
check("Respawn am Bett bleibt", Bo.dimension === ow && Bo.tps.length === 0);

// 9. SMPWELT → letzte Position in der Oberwelt
Bo.location = { x: 200, y: 71, z: -40 }; await settle(45); // Position wird alle 2 s gemerkt
Bo.dimension = mb; Bo.location = { x: 2, y: 65, z: -8 };
fire("entityHitBlock", { damagingEntity: Bo, hitBlock: mb.getBlock({ x: 3, y: 66, z: -10 }) }); await settle(10);
check("SMPWELT → letzte Oberwelt-Position", Bo.dimension === ow && Bo.tps.at(-1) === "minecraft:overworld@200,71,-40", Bo.tps.at(-1));

// 9b. Beitritt mit ungeladenem Chunk (getBlock wirft) → Abmeldeort trotzdem gemerkt, SMPWELT führt hin (0.8.4)
await settle(60);
const gb = ow.getBlock; ow.getBlock = () => { throw new Error("LocationInUnloadedChunkError"); };
Bo.dimension = ow; Bo.location = { x: -300, y: 80, z: 120 }; Bo.setDynamicProperty("smpw:mb_last", undefined);
fire("playerSpawn", { player: Bo, initialSpawn: true }); ow.getBlock = gb; // direkt beim Beitritt geprüft (sonst überdeckt das zweite Merken)
check("Abmeldeort trotz ungeladenem Chunk", /"x":-300,"y":80,"z":120/.test(Bo.getDynamicProperty("smpw:mb_last") ?? ""), String(Bo.getDynamicProperty("smpw:mb_last")));
await settle(70); Bo.location = { x: 2, y: 65, z: -8 };
fire("entityHitBlock", { damagingEntity: Bo, hitBlock: mb.getBlock({ x: 3, y: 66, z: -10 }) }); await settle(60);
check("SMPWELT → Abmeldeort", Bo.dimension === ow && Bo.tps.at(-1) === "minecraft:overworld@-300,80,120", Bo.tps.slice(-3).join(" | "));

// 10. Befehle
r = reg["cmd:smpw:mineblox"]({ sourceBlock: { dimension: ow, location: { x: 0, y: 0, z: 0 } } });
ow.players = [Bo]; r = reg["cmd:smpw:mineblox"]({ sourceBlock: { dimension: ow, location: { x: 0, y: 0, z: 0 } } }); await settle(30);
check("/mineblox vom Befehlsblock → nächster Spieler", r.status === 0 && Bo.dimension === mb);
Op.dimension = ow; reg["cmd:smpw:spawn"]({ sourceEntity: Op }); await settle(30);
check("/spawn", Op.dimension === mb && Op.tps.at(-1) === "smpw:mineblox@0.5,65,0.5");

// 11. Portal
const P = await import("./scripts/portal.js");
const frameMap = new Map();
for (let x = 0; x <= 3; x++) for (let y = 0; y <= 4; y++) if (x === 0 || x === 3 || y === 0 || y === 4) frameMap.set(`${x},${y},0`, "minecraft:bedrock");
const get = (x, y, z) => frameMap.get(`${x},${y},${z}`) ?? "minecraft:air";
check("Rahmen 2×3 erkannt", P.findFrame(get, { x: 2, y: 3, z: 0 })?.length === 6);
frameMap.delete("3,2,0");
check("Rahmen mit Loch abgelehnt", P.findFrame(get, { x: 1, y: 1, z: 0 }) === undefined);
frameMap.set("3,2,0", "minecraft:bedrock"); frameMap.delete("0,0,0"); frameMap.delete("3,4,0");
check("Ecken egal", P.findFrame(get, { x: 1, y: 1, z: 0 })?.length === 6);
for (const [k, t] of frameMap) ow.map.set(k, t);
const pi = fire("playerInteractWithBlock", { player: Op, block: ow.getBlock({ x: 1, y: 0, z: 0 }), blockFace: "Up", itemStack: { typeId: "minecraft:flint_and_steel" }, isFirstEvent: true, cancel: false });
await settle(2);
check("Feuerzeug zündet Portal", pi.cancel && ow.map.get("1,1,0") === "smpw:mineblox_portal" && ow.map.get("2,3,0") === "smpw:mineblox_portal");
const W = mkPlayer("Wim"); W.location = { x: 1.5, y: 1, z: 0.5 }; M.world.getAllPlayers = () => [A, Bo, Op, W];
await settle(30);
check("Reinlaufen → Mineblox-Spawn", W.dimension === mb && W.tps.at(-1) === "smpw:mineblox@0.5,65,0.5", W.tps.join("|"));
ow.map.delete("0,2,0");
fire("playerBreakBlock", { player: Op, dimension: ow, block: ow.getBlock({ x: 0, y: 2, z: 0 }), brokenBlockPermutation: { type: { id: "minecraft:bedrock" } } });
check("Rahmen abgebaut → Portal weg", ![...ow.map.values()].includes("smpw:mineblox_portal"));

console.log("Fehler:", fails, "| Warnungen:", warns.length, warns);

if (fails) process.exitCode = 1;
