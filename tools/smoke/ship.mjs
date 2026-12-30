// Stub-Test Raum-Update Etappe 1: bauen, starten, fliegen, landen (gedreht), abbrechen, Absturz des Servers. Prüft nur die Logik.
import { readFileSync, readdirSync } from "node:fs";
import * as M from "./mock.mjs";
import * as UI from "./mock-ui.mjs";
const warns = []; console.warn = (m) => warns.push(m);
let fails = 0;
const check = (name, cond, extra = "") => { if (!cond) fails++; console.log(`${cond ? "ok " : "FEHLER"} ${name}${extra !== "" ? " – " + extra : ""}`); };
const blocks = new Map(); // "x,y,z" → { t, s }
const inv = new Map(); // Kisteninhalt
let ents = []; let nid = 0; let turned = 0; let rideOk = true;
const K = (l) => `${Math.floor(l.x)},${Math.floor(l.y)},${Math.floor(l.z)}`;
const makeDim = (id, blocks, heightRange) => { const dim = {
  id, heightRange, playSound() {}, spawnParticle() {}, getPlayers: () => players.filter((p) => p.isValid && p.dimension === dim),
  fillBlocks(v, p) { for (let x = v.from.x; x <= v.to.x; x++) for (let y = v.from.y; y <= v.to.y; y++) for (let z = v.from.z; z <= v.to.z; z++) blocks.set(K({ x, y, z }), { t: p.t, s: p.s ?? {} }); },
  spawnItem(it, l) { const e = mkEnt("minecraft:item", l, dim); ents.push(e); },
  getEntities: (o) => ents.filter((e) => e.isValid && e.dimension === dim && (!o?.type || e.typeId === o.type)),
  getBlock(l) {
    const k = K(l); const b = blocks.get(k); const t = b?.t ?? "minecraft:air";
    return { typeId: t, isAir: t === "minecraft:air", location: { x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) }, dimension: dim,
      permutation: { t, s: b?.s ?? {}, getAllStates: () => b?.s ?? {}, getState: (n) => b?.s?.[n] ?? 0, withState: (n, v) => ({ t, s: { ...b?.s, [n]: v } }) },
      setType: (x) => (x === "minecraft:air" ? blocks.delete(k) : blocks.set(k, { t: x, s: {} })),
      setPermutation: (p) => blocks.set(k, { t: p.t, s: p.s ?? {} }),
      getComponent: (c) => (c === "minecraft:inventory" && t === "minecraft:chest" ? { container: { size: 27, emptySlotsCount: 27 - (inv.get(k) ?? 0) } } : undefined) };
  },
  getTopmostBlock(l) { for (let y = 319; y >= -64; y--) if (blocks.has(K({ ...l, y }))) return this.getBlock({ ...l, y }); },
  getBlockBelow(l) { for (let y = l.y - 1; y >= -64; y--) if (blocks.has(K({ ...l, y }))) return this.getBlock({ ...l, y }); },
  spawnEntity(id, l) { const e = mkEnt(id, l, dim); ents.push(e); return e; },
}; return dim; };
const players = [];
const dim = makeDim("minecraft:overworld", blocks, { min: -64, max: 320 });
const spaceBlocks = new Map(), moonBlocks = new Map();
const space = makeDim("smpw:space", spaceBlocks, { min: 0, max: 384 }), moon = makeDim("smpw:moon", moonBlocks, { min: 0, max: 256 });
const more = Object.fromEntries([["smpw:creator", 256, 0], ["minecraft:nether", 128, 0], ["minecraft:the_end", 256, 0]].map(([id, max, min]) => { const map = new Map(); return [id, Object.assign(makeDim(id, map, { min, max }), { map })]; }));
M.world.getDimension = (id) => ({ "smpw:space": space, "smpw:moon": moon, ...more })[id] ?? dim;
function mkEnt(typeId, l, dim) {
  const riders = []; let yaw = 0;
  return { id: `e${++nid}`, typeId, location: { ...l }, dimension: dim, isValid: true, props: {}, impulses: [], riders, speed: undefined,
    setProperty(k, v) { this.props[k] = v; }, runCommand(c) { this.cmd = c; }, setRotation(r) { yaw = r.y; }, getRotation: () => ({ x: 0, y: yaw }),
    vy: 0, getVelocity() { return { x: 0, y: this.vy, z: 0 }; }, teleport(l) { this.location = { ...l }; }, applyImpulse(v) { this.impulses.push(v); this.vy += v.y; }, events: [], triggerEvent(n) { this.event = n; this.events.push(n); }, remove() { this.isValid = false; },
    getComponent(c) {
      if (c === "minecraft:movement") return { setCurrentValue: (v) => (this.speed = v) };
      if (c === "minecraft:rideable") return { addRider: (e) => (rideOk || e.typeId === "minecraft:player" ? (riders.push(e), true) : false), getRiders: () => riders };
    } };
}
M.world.structureManager = { delete() {}, createEmpty: () => ({ setBlockPermutation(_, p) { this.p = p; } }),
  place(st, d, l, o) { turned++; d.getBlock(l).setPermutation({ t: st.p.t, s: { ...st.p.s, rot: o.rotation } }); } };
M.world.__overworld = dim;
const btn = { Jump: "Released", fwd: 0 }; const locks = []; const bars = [];
const mk = (id) => M.__fill({ id, name: id, typeId: "minecraft:player", isValid: true, isSneaking: false, pitch: 0, playerPermissionLevel: 1, location: { x: 100, y: 71, z: 100 }, dimension: dim, yaw: 0,
  getRotation() { return { x: this.pitch, y: this.yaw }; }, teleport(l, o) { this.location = { ...l }; if (o?.dimension) this.dimension = o.dimension; }, getHeadLocation() { return { ...this.location, y: this.location.y + 1.6 }; }, getViewDirection() { return this.view; }, onScreenDisplay: { setActionBar: (t) => bars.push(t) },
  inputInfo: { getButtonState: (b) => btn[b], getMovementVector: () => ({ x: 0, y: btn.fwd }) }, inputPermissions: { setPermissionCategory: (c, v) => locks.push(v) },
  getComponent: () => undefined });
const A = mk("Anna"), B = mk("Bo"); players.push(A, B);
M.world.getDefaultSpawnLocation = () => ({ x: 10000, y: 70, z: 10000 });
const { __ship, turn, quarter } = await import("./scripts/ship.js");
const fire = (kind, name, ev) => { for (const fn of M.__subs[name]) fn(ev); return ev; };
const put = (p, t, x, y, z, s = {}) => { blocks.set(`${x},${y},${z}`, { t, s }); fire("a", "playerPlaceBlock", { player: p, block: dim.getBlock({ x, y, z }) }); };
const tap = (p, x, y, z) => { const e = fire("b", "playerInteractWithBlock", { player: p, block: dim.getBlock({ x, y, z }), isFirstEvent: true, cancel: false }); M.__advance(1); return e; };
// mock.mjs legt before/after gleichnamiger Ereignisse zusammen → hier nach dem Namen im Handler trennen
const only = (name, label, ev) => { for (const fn of M.__subs[name]) if (fn.toString().includes(`"${label}"`)) fn(ev); return ev; };
const dig = (p, x, y, z) => { const e = only("playerBreakBlock", "Schiff abbauen", { player: p, block: dim.getBlock({ x, y, z }), cancel: false }); if (!e.cancel) { blocks.delete(`${x},${y},${z}`); only("playerBreakBlock", "Schiff abgebaut", { player: p, block: dim.getBlock({ x, y, z }) }); } M.__advance(1); return e; };
const wait = async (n) => { M.__advance(n); await new Promise((r) => setTimeout(r, 0)); };
const count = (t) => [...blocks.values()].filter((b) => b.t === t).length;
const one = () => [...__ship.all().values()][0];

check("Drehen", String(turn([0, 0, 1], 1)) === "-1,0,0" && String(turn([3, 2, 1], 4)) === "3,2,1" && String(turn(turn([5, 1, -2], 1), -1)) === "5,1,-2" && quarter(-90) === 3);
// Boden, Platten 3×3, Kern
for (let x = 95; x < 106; x++) for (let z = 95; z < 106; z++) blocks.set(`${x},69,${z}`, { t: "minecraft:stone", s: {} });
put(A, "smpw:control_core", 100, 70, 100);
check("Kern ohne Platte abgelehnt", __ship.all().size === 0 && !blocks.has("100,70,100"));
for (let x = 99; x < 102; x++) for (let z = 99; z < 102; z++) put(A, "smpw:hull_plate", x, 70, z);
put(A, "smpw:control_core", 100, 71, 100);
check("Schiff angelegt", one()?.blocks.size === 10, one()?.blocks.size);
put(A, "minecraft:dirt", 102, 70, 100);
check("Bearbeitung aus: Block gehört nicht dazu", one().blocks.size === 10); blocks.delete("102,70,100");
check("Bearbeitung aus: Abbau gesperrt", dig(A, 99, 70, 99).cancel === true && blocks.has("99,70,99"));
UI.__answers.push({ selection: 0 });
const tapped = tap(A, 100, 71, 100); await wait(1);
check("Menü schaltet um", tapped.cancel && one().e === true && UI.__forms.at(-1).b[0] === "Bearbeitung: an", UI.__forms.at(-1).b[0]);
put(A, "smpw:pilot_seat", 100, 71, 101, { "minecraft:cardinal_direction": "south" });
put(A, "minecraft:oak_stairs", 99, 71, 101, { weirdo_direction: 1 });
put(A, "minecraft:torch", 99, 71, 100, {});
check("Aufbau zählt", one().blocks.size === 13);
put(B, "minecraft:dirt", 101, 71, 100);
check("Fremder baut nicht mit", one().blocks.size === 13); blocks.delete("101,71,100");
check("Fremder darf nicht abbauen", dig(B, 99, 70, 99).cancel === true);
for (let x = 102; x < 112; x++) put(A, "smpw:hull_plate", x, 70, 100);
check("Platten höchstens 10 weit", blocks.has("110,70,100") && !blocks.has("111,70,100") && one().blocks.size === 22, one().blocks.size);
for (let x = 102; x < 111; x++) dig(A, x, 70, 100);
check("Abbauen bei Bearbeitung an", one().blocks.size === 13);
put(A, "minecraft:chest", 101, 71, 100); inv.set("101,71,100", 1);
tap(A, 100, 71, 101);
check("Start bei Bearbeitung an gesperrt", __ship.flights.size === 0 && /aus/.test(bars.at(-1)));
UI.__answers.push({ selection: 0 }); tap(A, 100, 71, 100); await wait(1);
tap(A, 100, 71, 101);
check("Volle Kiste: kein Start", __ship.flights.size === 0 && /Kisten/.test(bars.at(-1)));
inv.clear();
tap(B, 100, 71, 101); check("Fremder darf nicht starten", __ship.flights.size === 0);
// Speicher neu laden
__ship.reset(); check("Neu geladen", one().blocks.size === 14 && one().e === false);
// Abbruch: zu viele Mitfahrer
const before = blocks.size;
rideOk = false; tap(A, 100, 71, 101); M.__advance(3); rideOk = true;
check("Abbruch lässt alles stehen", __ship.flights.size === 0 && blocks.size === before && ents.every((e) => !e.isValid || !e.typeId.startsWith("smpw:ship_")) && !locks.length);
// Start
ents = []; A.yaw = 0; tap(A, 100, 71, 101); M.__advance(2);
let fl = [...__ship.flights.values()][0];
check("Fliegt, Blöcke weg", fl?.phase === "flug" && blocks.size === before - 14 && fl.parts.length === 14, `${blocks.size}/${before}`);
check("Teile zeigen Blöcke", fl.parts.some((e) => /minecraft:oak_stairs$/.test(e.cmd)) && fl.carrier.speed > 0);
// Träger bewegt sich im Test nach seinem Tempo
const drive = (n) => { for (let i = 0; i < n; i++) { M.__advance(1); fl.carrier.location.y += fl.carrier.vy; } };
check("Kein Schub ohne Eingabe, Träger stößt ab jetzt an", fl.carrier.vy === 0 && fl.carrier.events.includes("smpw:fly"));
const y0 = fl.carrier.location.y;
btn.Jump = "Pressed"; drive(10); btn.Jump = "Released"; drive(1); const y1 = fl.carrier.location.y; drive(40);
check("Springen = hoch, loslassen = bleibt stehen", y1 - y0 > 3 && y1 - y0 < 5 && fl.carrier.location.y === y1, `${y0}→${y1}→${fl.carrier.location.y}`);
A.pitch = 60; drive(5); check("Nur schauen: sinkt nicht", fl.carrier.vy === 0);
btn.fwd = 1; drive(5); check("Nach unten schauen + vorwärts = runter", fl.carrier.location.y < y1 - 1); btn.fwd = 0; A.pitch = 0;
fl.carrier.location.y = 310; btn.Jump = "Pressed"; drive(60); btn.Jump = "Released"; drive(1);
check("Oberwelt: fliegt über die Bauhöhe hinaus", fl.carrier.location.y > 325, fl.carrier.location.y.toFixed(1));
A.yaw = 50; drive(1); check("Bis 55° keine Drehung", fl.turns === 0);
A.yaw = 93; drive(1); check("Alle Teile drehen zusammen", fl.turns === 1 && fl.parts.every((e) => e.props["smpw:turn"] === 1));
A.yaw = 40; drive(1); check("Kein Hin und Her an der Grenze", fl.turns === 1); A.yaw = 93;
// Landen 30 Blöcke weiter, um 90° gedreht: Absteigen setzt das Schiff auf den Boden darunter
const off = () => { fl.carrier.riders.splice(fl.carrier.riders.indexOf(A), 1); M.__advance(1); };
for (let x = 125; x < 136; x++) for (let z = 95; z < 106; z++) blocks.set(`${x},69,${z}`, { t: "minecraft:stone", s: {} });
const total = blocks.size + 14;
fl.carrier.location = { x: 130.5, y: 95.2, z: 100.5 }; M.__advance(20); off();
check("Gelandet, nichts verloren", __ship.flights.size === 0 && blocks.size === total && one().f === false && ents.every((e) => !e.isValid), `${blocks.size}/${total}`);
check("Steht auf dem Boden, Kern gedreht daneben", blocks.get("130,71,100")?.t === "smpw:pilot_seat" && blocks.get("131,71,100")?.t === "smpw:control_core");
check("Blöcke mit Richtung vom Spiel gedreht", turned === 2, turned);
check("Pilot steht am Sitz, wurde nie gesperrt", A.location.x === 130.5 && A.location.y === 72 && !locks.length);
// Kein Platz: Pilot sitzt wieder und fliegt weiter
A.yaw = 0; tap(A, 130, 71, 100); M.__advance(2); fl = [...__ship.flights.values()][0];
dim.getBlock = ((f) => function (l) { const r = f.call(this, l); if (dim.full) r.isAir = false; return r; })(dim.getBlock);
dim.full = true; off(); dim.full = false;
check("Kein Platz: fliegt weiter", __ship.flights.size === 1 && fl.carrier.riders.includes(A) && /kein Platz/.test(bars.at(-1)));
// Server stürzt im Flug ab: Schiff wird später abgesetzt
for (let x = 140; x < 161; x++) for (let z = 90; z < 111; z++) blocks.set(`${x},69,${z}`, { t: "minecraft:stone", s: {} });
fl.carrier.location = { x: 150.5, y: 390, z: 100.5 }; M.__advance(20);
__ship.flights.clear(); __ship.reset(); const air = blocks.size;
M.__advance(100);
check("Nach Absturz abgesetzt (auch aus Höhe 390)", one().f === false && blocks.size === air + 14 && count("smpw:control_core") === 1);
// Pilot fliegt raus → Notlandung
const sx = [...blocks].find(([, b]) => b.t === "smpw:pilot_seat")[0].split(",").map(Number);
tap(A, ...sx); M.__advance(2); fl = [...__ship.flights.values()][0]; A.isValid = false; M.__advance(1); A.isValid = true;
check("Verbindung weg: Notlandung", __ship.flights.size === 0 && one().f === false && count("smpw:control_core") === 1);
// --- Etappe 2: Energie ---
const P = await import("./scripts/ship_power.js");
let time = 6000; M.world.getTimeOfDay = () => time;
const s = one();
A.isValid = true; A.yaw = 0;
const [cx, cy, cz] = [s.x, s.y, s.z];
UI.__answers.push({ selection: 0 }); tap(A, cx, cy, cz); await wait(1); check("E: Bearbeitung an", s.e === true);
// Geräte auf eine Säule über dem Kern
const kinds = ["ship_computer", "energy_cell", "thruster", "thruster", "ship_lamp", "solar_panel"];
kinds.forEach((k, n) => put(A, `smpw:${k}`, cx, cy + 1 + n, cz));
check("Geräte erkannt", s.dev.size === 6 && P.capacity(s) === 1000, s.dev.size);
UI.__answers.push({ selection: 0 }); tap(A, cx, cy, cz); await wait(1);
const lampAt = (y) => blocks.get(`${cx},${y},${cz}`)?.s["smpw:light"] ?? 0;
time = 18000; M.__advance(100); check("Nachts ohne Energie: Lampe aus", s.en === 0 && lampAt(cy + 5) === 0 && P.driveLevel(s) === 0);
time = 6000; M.__advance(200); check("Tag lädt, Lampe leuchtet", s.en > 15 && s.en < 21 && lampAt(cy + 5) === 3, s.en);
blocks.set(`${cx},${cy + 9},${cz}`, { t: "minecraft:stone", s: {} }); const e0 = s.en; M.__advance(100);
check("Dach über der Solarzelle: lädt nicht", s.en < e0); blocks.delete(`${cx},${cy + 9},${cz}`);
s.en = 500;
// Bordcomputer: Lampen aus, 75 % Antrieb, Speicher umbenennen
UI.__answers.push({ selection: 0 }); tap(A, cx, cy + 1, cz); await wait(1); await wait(1);
check("Bordcomputer: Lampen aus", s.la === 1 && lampAt(cy + 5) === 0 && UI.__forms.at(-1).t === "Bordcomputer");
UI.__answers.push({ selection: 1 }, { selection: 1 }); tap(A, cx, cy + 1, cz); await wait(1); await wait(1); await wait(1);
check("Energie aufteilen", s.sh === 75 && P.driveLevel(s) === 3, `${s.sh}/${P.driveLevel(s)}`);
UI.__answers.push({ selection: 0 }, { formValues: ["§cLager"] }); tap(A, cx, cy + 2, cz); await wait(1); await wait(1); await wait(1);
check("Speicher heißt Lager", [...s.dev.values()].some((d) => d.k === "cell" && d.n === "Lager") && UI.__forms.at(-1).t === "Lager (Energiespeicher)", UI.__forms.at(-1).t);
__ship.reset(); const s2 = one(); check("Geräte gespeichert", s2.dev.size === 6 && s2.sh === 75 && s2.la === 1 && s2.en > 400, s2.en);
// Fliegen: schneller, Verbrauch nur bei Bewegung, nach dem Drehen sitzen die Geräte richtig
time = 18000; const seat = [...blocks].find(([, b]) => b.t === "smpw:pilot_seat")[0].split(",").map(Number);
tap(A, ...seat); M.__advance(3); fl = [...__ship.flights.values()][0];
check("Tempo aus Antrieb", fl?.phase === "flug" && Math.abs(fl.carrier.speed - 0.55) < 1e-9 && fl.carrier.event === "smpw:speed_3", fl?.carrier.speed);
M.__advance(40); const e1 = s2.en; M.__advance(100); check("Schweben kostet nichts", s2.en === e1);
btn.fwd = 1; M.__advance(100); btn.fwd = 0; check("Fliegen kostet Energie", s2.en < e1 - 20, `${e1}→${s2.en}`);
check("Anzeige im Flug", /Energie \d+ %/.test(bars.at(-1)), bars.at(-1));
s2.en = 1; btn.fwd = 1; M.__advance(60); btn.fwd = 0; check("Leer: Grundtempo", fl.carrier.speed === 0.25 && fl.carrier.event === "smpw:speed_0");
A.yaw = 90; M.__advance(1); off();
const key = ([x, y, z]) => `${s2.x + x},${s2.y + y},${s2.z + z}`;
const TYPE = { cell: "energy_cell", solar: "solar_panel", drive: "thruster", lamp: "ship_lamp", pc: "ship_computer" };
check("Geräte nach gedrehter Landung am Platz", !s2.f && s2.dev.size === 6 && [...s2.dev].every(([k, d]) => blocks.get(key(k.split(",").map(Number)))?.t === `smpw:${TYPE[d.k]}`));
// --- Etappe 3: Weltraum ---
const { moonCenter, moonHeight } = await import("./scripts/space.js");
const W = await import("./scripts/ship_weapons.js");
const flying = () => [...__ship.flights.values()].find((f) => f.p === A);
const seatOf = (map) => [...map].find(([, b]) => b.t === "smpw:pilot_seat")[0].split(",").map(Number);
s2.en = 900; s2.la = 0; s2.sh = 50; A.yaw = 0; const n0 = s2.blocks.size, inWorld = blocks.size;
tap(A, ...seatOf(blocks)); M.__advance(3); fl = flying();
fl.carrier.location.y = 401; M.__advance(1);
check("Höhe 400: Reise beginnt, Träger weg", fl.phase === "reise" && !fl.carrier.isValid && blocks.size === inWorld - n0);
M.__advance(60);
check("Im Weltraum, Schiff vollständig", fl.phase === "flug" && A.dimension === space && fl.carrier.dimension === space && fl.parts.length === n0 && fl.parts.every((e) => e.isValid), `${fl.phase}/${fl.parts.length}`);
check("Erde und Mond da", ents.filter((e) => e.isValid && /planet_/.test(e.typeId)).length === 5);
fl.carrier.location = { x: 60.5, y: 192, z: 60.5 }; M.__advance(1); off();
check("Im Weltraum parken: bleibt stehen", one().f === false && one().d === "smpw:space" && spaceBlocks.size === n0 && one().y >= 188, one().y);
time = 18000; const e2 = one().en; M.__advance(40); check("Weltraum: immer Sonne", one().en > e2 - 3); time = 6000;
A.location = { x: 60, y: 194, z: 60 };

const tapIn = (p, d, x, y, z) => { fire("b", "playerInteractWithBlock", { player: p, block: d.getBlock({ x, y, z }), isFirstEvent: true, cancel: false }); M.__advance(1); };
tapIn(A, space, ...seatOf(spaceBlocks)); M.__advance(3); fl = flying();
fl.carrier.location = { ...moonCenter() }; M.__advance(1); check("In den Mond geflogen", fl.phase === "reise" && fl.dim === moon);
M.__advance(80); fl.carrier.location = { x: 0.5, y: 140, z: 0.5 }; M.__advance(40);
check("Mondboden: Grundgestein, Stein, Mondstein", moonBlocks.get("5,40,5")?.t === "minecraft:bedrock" && moonBlocks.get(`5,${moonHeight(5, 5)},5`) !== undefined && [...moonBlocks.values()].some((b) => b.t === "smpw:moon_stone"));
off(); check("Auf dem Mond gelandet", one().f === false && one().d === "smpw:moon" && one().y < 100, one().y);
tapIn(A, moon, ...seatOf(moonBlocks)); M.__advance(3); fl = flying(); fl.carrier.location.y = 221; M.__advance(60);
check("Vom Mond zurück in den Weltraum", fl.phase === "flug" && fl.dim === space);
fl.carrier.location = { x: 0.5, y: 192, z: 0.5 }; M.__advance(60);
check("In die Erde: Oberwelt am Startort", fl.phase === "flug" && fl.dim === dim && Math.abs(fl.carrier.location.x - (one().h[0] + 0.5)) < 1 && fl.carrier.location.y > 290);
// Pilot weg während der Reise
fl.carrier.location.y = 401; M.__advance(2); A.isValid = false; M.__advance(200); A.isValid = true;
check("Verbindung weg auf der Reise: Schiff steht im Weltraum", __ship.flights.size === 0 && one().f === false && one().d === "smpw:space");
// --- Etappe 4: Laser und Schild ---
const mine = one();
A.dimension = space; A.location = { x: mine.x, y: mine.y, z: mine.z };
const putIn = (p, d, map, t, x, y, z) => { map.set(`${x},${y},${z}`, { t, s: {} }); fire("a", "playerPlaceBlock", { player: p, block: d.getBlock({ x, y, z }) }); };
mine.e = true;
const gun = [mine.x, mine.y, mine.z + 1]; let gy = 0; while (spaceBlocks.has(`${gun[0]},${gun[1] + gy},${gun[2]}`)) gy++;
putIn(A, space, spaceBlocks, "smpw:laser", gun[0], gun[1] + gy, gun[2]); UI.__answers.push({ formValues: [3, 2] }); M.__advance(6); await wait(1); await wait(1);
const lz = [...mine.dev.values()].find((d) => d.k === "laser");
check("Laser: Menü beim Platzieren (Größe 4, Blau)", lz?.z === 4 && lz.c === 2, JSON.stringify(lz));
mine.e = false; mine.en = 1000; mine.sh = 50;
const G = { x: gun[0], y: gun[1] + gy, z: gun[2] };
const shoot = (v) => { A.view = v; for (const fn of M.__subs.itemUse) fn({ source: A, itemStack: { typeId: "smpw:laser_remote" } }); M.__advance(25); };
for (let x = 38; x < 43; x++) for (let y = -4; y < 5; y++) for (let z = -4; z < 5; z++) spaceBlocks.set(`${G.x + x},${G.y + y},${G.z + z}`, { t: "minecraft:stone", s: {} });
const stones = () => [...spaceBlocks.values()].filter((b) => b.t === "minecraft:stone").length;
const st0 = stones(); shoot({ x: 1, y: 0, z: 0 });
check("Laser zerstört Blöcke im Weltraum", stones() < st0 && mine.en < 1000 && [...mine.blocks].length === n0 + 1, `${st0}→${stones()}, Energie ${mine.en}`);
// Schiff von Bo, geparkt, mit Schild
for (const k of [...spaceBlocks.keys()]) if (spaceBlocks.get(k).t === "minecraft:stone") spaceBlocks.delete(k);
const T = { x: G.x + 30, y: G.y, z: G.z }; B.dimension = space;
for (let z = -2; z < 3; z++) putIn(B, space, spaceBlocks, "smpw:hull_plate", T.x, T.y - 1, T.z + z);
putIn(B, space, spaceBlocks, "smpw:control_core", T.x, T.y, T.z);
const other = [...__ship.all().values()].find((x) => x.o === "bo"); other.e = true;
putIn(B, space, spaceBlocks, "smpw:shield_generator", T.x, T.y + 1, T.z); putIn(B, space, spaceBlocks, "smpw:energy_cell", T.x, T.y + 2, T.z); other.e = false;
other.en = 500; M.__advance(20);
const ball = () => ents.find((e) => e.isValid && e.typeId === "smpw:ship_shield");
check("Schild sichtbar, Radius 5, Kanone ausgefahren", ball()?.props["smpw:size"] === 5 && spaceBlocks.get(`${T.x},${T.y + 1},${T.z}`).s["smpw:light"] === 1, ball()?.props["smpw:size"]);
const b0 = other.blocks.size, oe = other.en; mine.en = 1000; shoot({ x: 1, y: 0, z: 0 });
check("Schild hält den Laser auf", other.blocks.size === b0 && other.en < oe - 70 && /Schild/.test(bars.at(-1)), `${oe}→${other.en}`);
other.en = 0; [...other.dev.values()].find((d) => d.k === "shield").x = 1; M.__advance(10); check("Schild aus", !ball());
mine.en = 1000; shoot({ x: 1, y: 0, z: 0.05 });
check("Ohne Schild: Schiff verliert Blöcke, Kern bleibt", other.blocks.size < b0 && other.blocks.has("0,0,0") && spaceBlocks.has(`${T.x},${T.y},${T.z}`), `${b0}→${other.blocks.size}`);
mine.en = 5; const b1 = other.blocks.size; shoot({ x: 1, y: 0, z: 0 }); check("Zu wenig Energie", /Energie/.test(bars.at(-1)) && other.blocks.size === b1);
// Oberwelt: normale Blöcke bleiben heil; fliegendes Schiff wird getroffen
mine.en = 1000; tapIn(A, space, ...seatOf(spaceBlocks)); M.__advance(3); fl = flying(); fl.carrier.location = { x: 0.5, y: 192, z: 0.5 }; M.__advance(60);
check("Flug mit Laser in die Oberwelt", fl.dim === dim && fl.phase === "flug");
for (let y = 280; y < 325; y++) for (let z = -30; z < 30; z++) blocks.set(`${Math.floor(fl.carrier.location.x) + 20},${y},${Math.floor(fl.carrier.location.z) + z}`, { t: "minecraft:glass", s: {} });
const g0 = count("minecraft:glass"); A.location = { ...fl.carrier.location }; mine.en = 1000; shoot({ x: 1, y: 0, z: 0 });
check("Oberwelt: Welt bleibt heil", count("minecraft:glass") === g0 && /Nichts/.test(bars.at(-1)), bars.at(-1));
B.location = { ...A.location }; const np = fl.parts.length, key1 = [...fl.partAt.keys()].find((k) => k !== "0,0,0" && fl.s.blocks.get(k)[0] === "smpw:hull_plate");
check("Fliegendes Schiff: Teil geht kaputt, Sitz nicht", (await import("./scripts/ship.js")).partGone(fl.s, key1) === true && fl.parts.length === np - 1 && (await import("./scripts/ship.js")).partGone(fl.s, fl.seat.join(",")) === false); M.__advance(2);
__ship.reset(); check("Nach Treffer im Flug richtig gespeichert", [...__ship.all().values()].find((x) => x.o === "anna")?.f === true);
// --- Etappe 5: Dorf, Nether, End, Creatorplanet ---
{ const { SPACE: C0 } = await import("./scripts/config.js"); // ab Werk kein Passwort
  check("Ab Werk: kein Passwort gilt", C0.creatorCode === 0 && !(await import("./scripts/space.js")).creatorPassword("mondstein"));
  C0.creatorCode = 603408820; } // nur für die folgenden Tests
const PW = "mondstein"; // Beispiel-Passwort
const { creatorPassword, creatorHeight, besidePlanet } = await import("./scripts/space.js");
const V = { x: 48, y: 74, z: 48 }, mb = (x, y, z) => moonBlocks.get(`${V.x + x},${V.y + y},${V.z + z}`)?.t;
const inMoonNow = [...moonBlocks.values()];
check("Dorf: Mitte, Wege, Teich, Feld, Kuppeln", mb(0, 0, 0) === "smpw:rainbow_block" && mb(20, 0, 0) === "minecraft:gravel" && mb(-9, 0, -20) === "smpw:moon_water" && inMoonNow.filter((b) => b.t === "minecraft:wheat").length > 40 && mb(14, 4, 9) === "minecraft:glass");
check("Dorf: Eingänge offen (2 hoch)", [[10, 9], [10, -9], [-10, 9], [9, 16], [-9, -9], [-9, 14], [9, -14]].every(([x, z]) => mb(x, 1, z) === undefined || mb(x, 1, z) === "minecraft:air") );
check("Dorf: 10 Aliens, nur einmal gebaut", ents.filter((e) => e.isValid && e.typeId === "smpw:alien").length === 10 && M.__wprops["smpw:moon_village"] === 1);
check("Dorf ohne Bäume darin", ![...moonBlocks].some(([k, b]) => b.t === "smpw:moon_leaves" && Math.hypot(k.split(",")[0] - V.x, k.split(",")[2] - V.z) < 30));
check("Passwort: Groß/klein egal, falsch bleibt falsch", creatorPassword(` ${PW.toUpperCase()} `) && creatorPassword(PW) && !creatorPassword("Gustaf") && !creatorPassword(undefined));
for (const f of __ship.flights.values()) for (const e of [f.carrier, ...f.parts]) e.remove();
__ship.flights.clear(); M.__advance(400); // wie nach einem Neustart
let S1 = [...__ship.all().values()].find((x) => x.o === "anna");
check("Schiff vor Etappe 5 geparkt", S1.f === false, S1.d);
const mapOf = { "minecraft:overworld": blocks, "smpw:space": spaceBlocks, "smpw:moon": moonBlocks, ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, v.map])) };
const goto = () => { // einsteigen und in den Weltraum
  const D = M.world.getDimension(S1.d), key = [...S1.blocks.keys()].find((k) => { const [x, y, z] = k.split(",").map(Number); return mapOf[S1.d].get(`${S1.x + x},${S1.y + y},${S1.z + z}`)?.t === "smpw:pilot_seat"; });
  const [x, y, z] = key.split(",").map(Number); A.dimension = D; A.location = { x: S1.x, y: S1.y, z: S1.z }; A.isSneaking = false;
  tapIn(A, D, S1.x + x, S1.y + y, S1.z + z); M.__advance(4); return flying();
};
fl = goto(); check("Wieder in der Luft", fl?.phase === "flug", bars.at(-1));
fl.carrier.location.y = 401; M.__advance(60); check("Wieder im Weltraum", fl.dim === space && fl.phase === "flug");
M.__advance(100); check("Wegweiser im Weltraum", /Nether/.test(bars.at(-1)) && /Creatorplanet/.test(bars.at(-1)), bars.at(-1).split("\n")[0]);
fl.carrier.location = { x: -64.5, y: 192, z: 0.5 }; M.__advance(80);
check("Netherplanet → Nether", fl.dim.id === "minecraft:nether" && fl.phase === "flug" && fl.carrier.location.y < 110);
btn.Jump = "Pressed"; M.__advance(130); btn.Jump = "Released"; M.__advance(60);
check("Nether: lange springen → Weltraum", fl.dim === space && fl.phase === "flug" && Math.abs(Math.hypot(fl.carrier.location.x + 65, fl.carrier.location.z) - 21) < 2, JSON.stringify(fl.carrier.location));
fl.carrier.location = { x: 0.5, y: 192, z: -64.5 }; M.__advance(80); check("Endplanet → End", fl.dim.id === "minecraft:the_end" && fl.phase === "flug");
fl.carrier.location.y = 221; M.__advance(60); check("End: ganz hoch → Weltraum", fl.dim === space && fl.phase === "flug");
const toCreator = () => { const e = ents.find((x) => x.isValid && x.typeId === "smpw:planet_creator"); const b = besidePlanet("creator").pos, k = besidePlanet("end").pos; void k; const c = e?.location ?? b; fl.carrier.location = { x: c.x, y: 192, z: c.z }; };
UI.__answers.push({ canceled: true, cancelationReason: "UserClosed" }); toCreator(); M.__advance(2); await wait(1);
check("Creatorplanet: Menü zu = Schiff wartet", fl.phase === "flug" && fl.dim === space);
UI.__answers.push({ formValues: ["Quatsch"] }); M.__advance(205); toCreator(); M.__advance(2); await wait(1); M.__advance(60);
check("Falsches Passwort → Oberwelt", fl.dim === dim && fl.phase === "flug");
fl.carrier.location.y = 401; M.__advance(300); check("Und wieder hoch", fl.dim === space);
{ // kein Passwort festgelegt (Standard der öffentlichen Fassung): keine Frage, nur Operatoren und Owner kommen hin
  const { SPACE: C } = await import("./scripts/config.js"), code = C.creatorCode, op = A.playerPermissionLevel; C.creatorCode = 0;
  M.__advance(205); toCreator(); M.__advance(2); await wait(1); M.__advance(60);
  check("Ohne festgelegtes Passwort: Spieler → Oberwelt", fl.dim === dim && fl.phase === "flug");
  fl.carrier.location.y = 401; M.__advance(300);
  A.playerPermissionLevel = 2; toCreator(); M.__advance(2); await wait(1); M.__advance(80);
  check("Ohne festgelegtes Passwort: Operator → Creatorplanet", fl.dim.id === "smpw:creator" && fl.phase === "flug");
  A.playerPermissionLevel = op; C.creatorCode = code;
  fl.carrier.location.y = 221; M.__advance(60); fl.carrier.location.y = 192; M.__advance(205);
  check("Und zurück in den Weltraum", fl.dim === space);
}
UI.__answers.push({ formValues: [PW] }); toCreator(); M.__advance(2); await wait(1); M.__advance(80);
check("Richtiges Passwort → Creatorplanet", fl.dim.id === "smpw:creator" && fl.phase === "flug");
for (let i = 0; i < 12; i++) M.__advance(50);
const cm = more["smpw:creator"].map, cs = new Set([...cm.values()].map((b) => b.t));
check("Creatorplanet: Gras, Wasser oder Sand, Bäume, Erze, keine Lücke", cs.has("minecraft:grass_block") && cs.has("minecraft:oak_log") && cs.has("minecraft:coal_ore") && cm.has(`5,${creatorHeight(5, 5)},5`) && cm.has(`5,${creatorHeight(5, 5) - 6},5`), [...cs].join(" ").replaceAll("minecraft:", ""));
fl.carrier.location = { x: 0.5, y: 140, z: 0.5 }; M.__advance(2); off(); M.__advance(2);
check("Auf dem Creatorplaneten gelandet", S1.f === false && S1.d === "smpw:creator", `${S1.d} ${S1.y}`);
{ // Abstände (EinfachBlitz): Oberfläche zu Oberfläche 50, und nirgends stoßen Planeten oder Ankunftsorte zusammen
  const { SPACE: C } = await import("./scripts/config.js"); let gap = Infinity, arr = Infinity;
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const ps = (t) => { const a = (t / C.moonOrbitTicks) * 2 * Math.PI; const o = (d) => ({ x: C.center.x + Math.cos(a) * d, z: C.center.z + Math.sin(a) * d }); const f = (q) => ({ x: C.center.x + q.x, z: C.center.z + q.z });
    return { earth: [C.center, C.earthRadius], moon: [o(C.moonDistance), C.moonRadius], nether: [f(C.netherOffset), C.netherRadius], end: [f(C.endOffset), C.endRadius], creator: [o(C.creatorDistance), C.creatorRadius] }; };
  const g = (p, a, b) => far(p[a][0], p[b][0]) - p[a][1] - p[b][1];
  const p0 = ps(777); check("Abstände 50", [["earth", "nether"], ["earth", "end"], ["moon", "creator"]].every(([a, b]) => Math.abs(g(p0, a, b) - 50) < 0.01));
  for (let i = 0; i < 240; i++) { M.__advance(50); const p = ps(M.system.currentTick), n = Object.keys(p);
    for (const a of n) for (const b of n) if (a < b) gap = Math.min(gap, g(p, a, b));
    for (const id of ["moon", "nether", "end", "creator"]) { const l = besidePlanet(id).pos; for (const b of n) arr = Math.min(arr, far(l, p[b][0]) - p[b][1] - 2.5); } }
  check("Planeten und Ankunftsorte kommen sich nie zu nah", gap > 5 && arr > 3, `${gap.toFixed(1)} / ${arr.toFixed(1)}`);
}
// --- Etappe 6: Kamera und Bildschirm ---
const cw = more["smpw:creator"], cam = { x: S1.x, y: S1.y, z: S1.z }; let up = 1; while (cm.has(`${cam.x},${cam.y + up},${cam.z}`)) up++;
S1.e = true; const cams = []; A.camera = { setCamera: (n, o) => cams.push([n, o]), clear: () => cams.push("clear") };
const pc = [...S1.dev].find(([, d]) => d.k === "pc")?.[0]; check("Bordcomputer noch an Bord", !!pc);
putIn(A, cw, cm, "smpw:ship_camera", cam.x, cam.y + up, cam.z); cm.set(`${cam.x},${cam.y + up},${cam.z}`, { t: "smpw:ship_camera", s: { "minecraft:cardinal_direction": "west" } });
putIn(A, cw, cm, "smpw:ship_screen", cam.x, cam.y + up + 1, cam.z); S1.e = false; A.dimension = cw;
[...S1.dev.values()].find((d) => d.k === "cam").n = "Flur";
UI.__answers.push({ selection: 0 }, { selection: 0 }); tapIn(A, cw, cam.x, cam.y + up + 1, cam.z); await wait(1); await wait(1); await wait(1); M.__advance(6);
check("Kamera live, Blick nach Westen", cams[0]?.[0] === "minecraft:free" && cams[0][1].rotation.y === 90 && cams[0][1].location.x < cam.x + 0.01 && /Flur/.test(bars.at(-1)), JSON.stringify(cams));
A.isSneaking = true; M.__advance(6); A.isSneaking = false; check("Schleichen beendet die Kamera", cams.at(-1) === "clear"); M.__advance(20); check("nur einmal beendet", cams.filter((x) => x === "clear").length === 1);
const dots = []; cw.spawnParticle = (n, l) => dots.push([n, l]);
UI.__answers.push({ selection: 2 }); tapIn(A, cw, cam.x, cam.y + up + 1, cam.z); await wait(1); await wait(1);
check("Hologramm: ein Punkt je Block und zerstörtem Block", dots.length === S1.blocks.size + (S1.br?.length ?? 0) && S1.br?.length > 0 && dots.every(([n, l]) => n === "smpw:holo" && Math.abs(l.x - cam.x) < 6 && Number.isFinite(l.y)), `${dots.length}, zerstört ${S1.br?.length}`);
M.__advance(600); const nd = dots.length; M.__advance(60); check("Hologramm endet", dots.length === nd && nd <= 20 * (S1.blocks.size + S1.br.length));
UI.__answers.push({ selection: 1 }); tapIn(A, cw, cam.x, cam.y + up + 1, cam.z); await wait(1);
const oldBr = S1.br.length; __ship.reset(); S1 = [...__ship.all().values()].find((x) => x.o === "anna"); check("Zerstörte Blöcke gespeichert", S1.br?.length === oldBr);
console.log(`Fehler: ${fails} | Warnungen: ${warns.length}`, warns);

if (fails) process.exitCode = 1;
