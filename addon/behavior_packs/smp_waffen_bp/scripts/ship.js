// SMP Waffen – Raumschiff, Etappe 1 (Prototyp): Raumrumpfplatte, Steuerkern, Pilotensitz, Fliegen.
// Echte Blöcke können sich nicht bewegen. Beim Start merkt sich das Script alle Schiffsblöcke, entfernt sie und zeigt jeden Block
// als Wesen (smpw:ship_part, Block in der Hand), das auf einem unsichtbaren Träger (smpw:ship_carrier) mitfliegt.
// Beim Landen werden die Blöcke wieder gesetzt (auf 90° gedreht). Zum Schiff gehört nur, was bei „Bearbeitung: an“ gebaut wurde.

import { BlockPermutation, ButtonState, InputButton, InputPermissionCategory, system, world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { NS, POWER, SHIP, SPACE } from "./config.js";
import { debug, grantNoFall, isCreative, safe } from "./util.js";
import { canBuildAt, inMineblox, isOp } from "./plotgrid.js";
import { inSpawnZoneAt } from "./zone.js";
import { besidePlanet, creatorPassword, findRoom, inSpace, isBuilt, rememberHome, route, spaceHint } from "./space.js";
import { isOwner } from "./ranks.js";
import { giveItem, inventory, show } from "./ui.js";
import { KINDS, deviceMenu, driveLevel, flightText, setLamps, setupMenu, step } from "./ship_power.js";
import { screenMenu } from "./ship_screens.js";

const P_META = `${NS}:ship:`; // + id → Kopfdaten
const P_DATA = `${NS}:shipd:`; // + id:nr → Blockliste (Stücke)
const P_LOCK = `${NS}:ship_nodismount`; // Spieler: Absteigen seit 0.12.0 noch gesperrt
const CHUNK = 30000; // Zeichen je Dynamic Property (Grenze 32767)
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const AIR = "minecraft:air";

const kName = (p) => String(p?.name ?? "").toLowerCase();
const rel = (x, y, z) => `${x},${y},${z}`;
const parse = (k) => k.split(",").map(Number);
const at = (dim, x, y, z) => `${dim}|${x},${y},${z}`;
export const bar = (p, t) => safe("Hinweis", () => p.onScreenDisplay.setActionBar(t));
const mod4 = (n) => ((n % 4) + 4) % 4;

/** Vierteldrehungen im Sinn der Blickrichtung (Yaw +90 = von Süden nach Westen, von oben im Uhrzeigersinn) */
export function turn([x, y, z], q) {
  let a = x, b = z;
  for (let i = 0; i < mod4(q); i++) [a, b] = [-b, a];
  return [a === 0 ? 0 : a, y, b === 0 ? 0 : b];
}
export const quarter = (yaw) => mod4(Math.round(yaw / 90));

// --- Speicher ---------------------------------------------------------------------------------
// ship: { id, o Besitzer, d Dimension, x, y, z (Steuerkern), e Bearbeitung, f fliegt, blocks: Map "dx,dy,dz" → [typ, zustände] | 0 }
let ships; // id → ship
let where; // "dim|x,y,z" → id (nur geparkte Schiffe)

function load() {
  if (ships) return;
  ships = new Map();
  where = new Map();
  for (const k of world.getDynamicPropertyIds()) {
    if (!k.startsWith(P_META)) continue;
    safe("Schiff laden", () => {
      const { n, ...s } = JSON.parse(world.getDynamicProperty(k));
      s.id = k.slice(P_META.length);
      let text = "";
      for (let i = 0; i < n; i++) text += world.getDynamicProperty(`${P_DATA}${s.id}:${i}`) ?? "";
      s.blocks = new Map(JSON.parse(text));
      s.dev = new Map(s.dev ?? []); // Geräte, siehe ship_power.js
      ships.set(s.id, s);
      if (!s.f) index(s);
    });
  }
}
function index(s) {
  for (const k of s.blocks.keys()) {
    const [x, y, z] = parse(k);
    where.set(at(s.d, s.x + x, s.y + y, s.z + z), s.id);
  }
}
function unindex(s) {
  for (const [k, id] of where) if (id === s.id) where.delete(k);
}
function saveMeta(s, n = s.parts, extra = {}) {
  s.parts = n;
  const { o, d, x, y, z, e, f, sh, la, h, br } = s; // h = Startort [x, z] in der Oberwelt, br = zerstörte Blöcke
  const en = Math.round((s.en ?? 0) * 10) / 10;
  world.setDynamicProperty(P_META + s.id, JSON.stringify({ o, d, x, y, z, e, f, sh, la, h, br, en, dev: [...s.dev], ...extra, n, parts: n }));
  s.savedEn = en;
}
function save(s) {
  const text = JSON.stringify([...s.blocks]);
  const old = s.parts ?? 0;
  const n = Math.ceil(text.length / CHUNK);
  for (let i = 0; i < n; i++) world.setDynamicProperty(`${P_DATA}${s.id}:${i}`, text.slice(i * CHUNK, (i + 1) * CHUNK));
  saveMeta(s, n);
  for (let i = n; i < old; i++) world.setDynamicProperty(`${P_DATA}${s.id}:${i}`, undefined);
}
function drop(s) {
  unindex(s);
  ships.delete(s.id);
  world.setDynamicProperty(P_META + s.id, undefined);
  for (let i = 0; i < (s.parts ?? 0); i++) world.setDynamicProperty(`${P_DATA}${s.id}:${i}`, undefined);
}
export function shipAt(dimId, l) {
  load();
  return ships.get(where.get(at(dimId, l.x, l.y, l.z)));
}
export const mayUse = (p, s) => s.o === kName(p) || isOwner(p);
const within = (r, n) => r.every((c) => Math.abs(c) <= n);

// --- Bauen ------------------------------------------------------------------------------------
function refund(p, block, typeId, text) {
  block.setType(AIR);
  if (!isCreative(p)) giveItem(p, typeId, 1);
  bar(p, text);
}

function placeCore(p, block) {
  const l = block.location;
  const dimId = block.dimension.id;
  if (inMineblox(block.dimension)) return refund(p, block, SHIP.core, "§cIn der Plotwelt gehen keine Raumschiffe.");
  if (block.dimension.getBlock({ x: l.x, y: l.y - 1, z: l.z })?.typeId !== SHIP.plate)
    return refund(p, block, SHIP.core, "§cDer Steuerkern muss auf einer Raumrumpfplatte stehen.");
  // zusammenhängende Platten suchen
  const blocks = new Map([[rel(0, 0, 0), 0]]);
  const todo = [[0, -1, 0]];
  while (todo.length) {
    const r = todo.pop();
    const k = rel(...r);
    if (blocks.has(k) || !within(r, SHIP.plateReach)) continue;
    const pos = { x: l.x + r[0], y: l.y + r[1], z: l.z + r[2] };
    if (block.dimension.getBlock(pos)?.typeId !== SHIP.plate) continue;
    if (shipAt(dimId, pos)) return refund(p, block, SHIP.core, "§cDiese Platten gehören schon zu einem Raumschiff.");
    blocks.set(k, 0);
    if (blocks.size > SHIP.maxBlocks) return refund(p, block, SHIP.core, `§cDas Schiff darf höchstens ${SHIP.maxBlocks} Blöcke haben.`);
    for (const s of SIDES) todo.push([r[0] + s[0], r[1] + s[1], r[2] + s[2]]);
  }
  const s = { id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, o: kName(p), d: dimId, ...l, e: false, f: false, blocks, dev: new Map(), en: 0 };
  ships.set(s.id, s);
  index(s);
  save(s);
  bar(p, `§aRaumschiff mit ${blocks.size - 1} Platten. Tippe den Steuerkern an.`);
}

world.afterEvents.playerPlaceBlock.subscribe((ev) =>
  safe("Schiff bauen", () => {
    load();
    const { player: p, block } = ev;
    const l = block.location;
    const typeId = block.typeId;
    if (typeId === SHIP.core) return placeCore(p, block);
    if (!ships.size) return;
    const dimId = block.dimension.id;
    for (const [dx, dy, dz] of SIDES) {
      const s = shipAt(dimId, { x: l.x + dx, y: l.y + dy, z: l.z + dz });
      if (!s?.e || !mayUse(p, s)) continue;
      const r = [l.x - s.x, l.y - s.y, l.z - s.z];
      if (typeId === SHIP.plate && !within(r, SHIP.plateReach))
        return refund(p, block, typeId, `§cPlatten gehen höchstens ${SHIP.plateReach} Blöcke weit.`);
      if (!within(r, SHIP.buildReach)) return bar(p, `§cZu weit weg: Dieser Block fliegt nicht mit (höchstens ${SHIP.buildReach}).`);
      if (s.blocks.size >= SHIP.maxBlocks) return bar(p, `§cDas Schiff ist voll (${SHIP.maxBlocks} Blöcke). Dieser Block fliegt nicht mit.`);
      s.blocks.set(rel(...r), 0);
      if (s.br) s.br = s.br.filter((k) => k !== rel(...r)); // repariert
      if (KINDS[typeId]) s.dev.set(rel(...r), { k: KINDS[typeId][0] });
      if (KINDS[typeId]?.[0] === "laser") system.runTimeout(() => safe("Laser einstellen", () => setupMenu(p, s, rel(...r), powerCtx(s))), 5);
      where.set(at(dimId, l.x, l.y, l.z), s.id);
      save(s);
      return bar(p, `§aSchiff: ${s.blocks.size} von ${SHIP.maxBlocks} Blöcken`);
    }
  })
);

world.beforeEvents.playerBreakBlock.subscribe((ev) =>
  safe("Schiff abbauen", () => {
    load();
    if (!ships.size) return;
    const s = shipAt(ev.block.dimension.id, ev.block.location);
    if (!s) return;
    const p = ev.player;
    if (mayUse(p, s) && s.e) return;
    ev.cancel = true;
    const text = mayUse(p, s) ? "§eErst am Steuerkern „Bearbeitung: an“ stellen." : "§cDas Raumschiff gehört jemand anderem.";
    system.run(() => bar(p, text));
  })
);
world.afterEvents.playerBreakBlock.subscribe((ev) =>
  safe("Schiff abgebaut", () => {
    load();
    if (!ships.size) return;
    const l = ev.block.location;
    const dimId = ev.block.dimension.id;
    const s = shipAt(dimId, l);
    if (!s) return;
    if (l.x === s.x && l.y === s.y && l.z === s.z) {
      drop(s);
      return bar(ev.player, "§eSteuerkern weg: Die Blöcke sind jetzt wieder normale Blöcke.");
    }
    s.blocks.delete(rel(l.x - s.x, l.y - s.y, l.z - s.z));
    s.dev.delete(rel(l.x - s.x, l.y - s.y, l.z - s.z));
    where.delete(at(dimId, l.x, l.y, l.z));
    save(s);
  })
);

// --- Steuerkern und Sitz antippen ---------------------------------------------------------------
function coreMenu(p, s) {
  const f = new ActionFormData()
    .title("Steuerkern")
    .body(`Blöcke am Schiff: ${s.blocks.size} von ${SHIP.maxBlocks}\n\nBauen: Bearbeitung an.\nFliegen: Bearbeitung aus, dann in den Pilotensitz.`)
    .button(`Bearbeitung: ${s.e ? "an" : "aus"}`)
    .button("Fertig");
  show(p, f, (r) => {
    if (r.selection !== 0 || s.f || !ships.has(s.id)) return;
    s.e = !s.e;
    saveMeta(s);
    coreMenu(p, s);
  }, "Steuerkern");
}

world.beforeEvents.playerInteractWithBlock.subscribe((ev) =>
  safe("Schiff benutzen", () => {
    const { block, player: p } = ev;
    const id = block.typeId;
    if ((id !== SHIP.core && id !== SHIP.seat && id !== SHIP.screen && !KINDS[id]) || p.isSneaking) return; // Schleichen = dagegen bauen
    // Beim Bauen mit etwas in der Hand: an Geräte anbauen statt Menü öffnen
    if ((KINDS[id] || id === SHIP.screen) && shipAt(block.dimension.id, block.location)?.e && inventory(p)?.getItem(p.selectedSlotIndex)) return;
    ev.cancel = true;
    if (ev.isFirstEvent === false) return;
    const l = block.location;
    const dimId = block.dimension.id;
    system.run(() =>
      safe("Schiff benutzen", () => {
        const s = shipAt(dimId, l);
        if (!s) return bar(p, "§eDas gehört zu keinem Raumschiff. Bau es bei „Bearbeitung: an“ ans Schiff.");
        if (!mayUse(p, s)) return bar(p, "§cDas Raumschiff gehört jemand anderem.");
        if (KINDS[id]) deviceMenu(p, s, rel(l.x - s.x, l.y - s.y, l.z - s.z), powerCtx(s, l));
        else if (id === SHIP.screen) screenMenu(p, s, { ...l, screen: true }, powerCtx(s).ok);
        else if (id === SHIP.core) coreMenu(p, s);
        else takeOff(p, s, l);
      })
    );
  })
);

// --- Energie ----------------------------------------------------------------------------------
const powerCtx = (s, l = s) => ({
  screens: (p) => screenMenu(p, s, { x: l.x, y: l.y, z: l.z }, powerCtx(s).ok),
  ok: () => ships.get(s.id) === s && !s.f,
  changed: () => {
    saveMeta(s);
    setLamps(s, world.getDimension(s.d));
  },
});
let seconds = 0;
system.runInterval(() => safe("Energie", () => {
  load();
  seconds++;
  for (const s of ships.values()) {
    if (s.f || !s.dev.size) continue;
    safe("Energie", () => {
      const dim = world.getDimension(s.d);
      if (!dim.getBlock({ x: s.x, y: s.y, z: s.z })) return; // nicht geladen
      step(s, dim);
      if (seconds % 10 === 0 && Math.round((s.en ?? 0) * 10) / 10 !== s.savedEn) saveMeta(s);
    });
  }
}), 20);
/** Tempo des Trägers an die Antriebe anpassen */
function setSpeed(fl) {
  const level = driveLevel(fl.s);
  if (level === fl.level) return;
  fl.level = level;
  fl.carrier.triggerEvent(`${NS}:speed_${level}`);
  fl.carrier.getComponent("minecraft:movement")?.setCurrentValue(SHIP.speed + level * POWER.speedStep);
}

// --- Start ------------------------------------------------------------------------------------
export const flights = new Map(); // Schiff-ID → Flug
// Blöcke, die an anderen hängen, zuerst entfernen (sonst fallen sie als Gegenstand herunter = Verdopplung)
const LOOSE = /torch|door|button|lever|rail|carpet|sign|ladder|lantern|pressure_plate|redstone_wire|repeater|comparator|flower|sapling|banner|vine|candle|bell|tripwire/;
// Diese Blöcke würden beim Fliegen ihren Inhalt oder ihre zweite Hälfte verlieren
const REFUSE = /_bed$|:bed$|sign$|banner$|skull|_head$|piston|water|lava|portal|bedrock|command_block|beacon|spawner|jukebox|lectern|flower_pot|bookshelf|decorated_pot|campfire|bee_nest|beehive|item_frame|frame$|vault|brushable|suspicious/;

/** Prüft alle Schiffsblöcke und merkt sich Typ und Zustände. Gibt einen Fehlertext zurück oder undefined. */
function scan(s, dim) {
  const gone = [];
  for (const k of [...s.blocks.keys()]) {
    const [x, y, z] = parse(k);
    const b = dim.getBlock({ x: s.x + x, y: s.y + y, z: s.z + z });
    if (!b) return "§cDas Schiff ist zu groß: Ein Teil ist gerade nicht geladen.";
    if (b.isAir) {
      gone.push(k); // z. B. durch eine Explosion zerstört
      continue;
    }
    const name = b.typeId.replace("minecraft:", "");
    const box = safe("Inhalt", () => b.getComponent("minecraft:inventory")?.container);
    if (box && box.emptySlotsCount < box.size) return `§cLeere zuerst alle Kisten und Öfen (${name}).`;
    if (REFUSE.test(b.typeId)) return `§cDieser Block kann noch nicht mitfliegen: ${name}`;
    s.blocks.set(k, [b.typeId, b.permutation.getAllStates()]);
    if (/door$/.test(b.typeId) && !/trapdoor$/.test(b.typeId)) {
      const up = rel(x, y + 1, z); // obere Türhälfte gehört dazu
      const u = dim.getBlock({ x: s.x + x, y: s.y + y + 1, z: s.z + z });
      if (u?.typeId === b.typeId && !s.blocks.has(up)) s.blocks.set(up, [u.typeId, u.permutation.getAllStates()]);
    }
  }
  for (const k of gone) {
    s.blocks.delete(k);
    s.dev.delete(k);
  }
  return s.blocks.has(rel(0, 0, 0)) ? undefined : "§cDer Steuerkern fehlt.";
}

/** Hebt die Absteigesperre aus 0.12.0 wieder auf (gesperrt meldet das Spiel auch kein Schleichen mehr) */
function unlock(p) {
  safe("Absteigen", () => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Dismount, true));
  safe("Absteigen merken", () => p.setDynamicProperty(P_LOCK, undefined));
}

function takeOff(p, s, seatLoc) {
  if (s.f || flights.has(s.id)) return bar(p, "§eDas Schiff startet schon.");
  if (s.e) return bar(p, "§eStell am Steuerkern erst „Bearbeitung: aus“ ein.");
  const dim = p.dimension;
  const problem = scan(s, dim);
  if (problem) return bar(p, problem);
  if (s.blocks.size > SHIP.maxBlocks) return bar(p, `§cDas Schiff darf höchstens ${SHIP.maxBlocks} Blöcke haben.`);
  const seat = [seatLoc.x - s.x, seatLoc.y - s.y, seatLoc.z - s.z];
  const q = quarter(p.getRotation().y);
  const pos = { x: seatLoc.x + 0.5, y: seatLoc.y, z: seatLoc.z + 0.5 };
  const dy = [...s.blocks.keys()].map((k) => parse(k)[1] - seat[1]);
  // q = Viertel der Blickrichtung beim Start, turns = Vierteldrehungen seitdem, top/low = Schiffshöhe über/unter dem Sitz
  const fl = { s, p, dim, parts: [], partAt: new Map(), seat, q, turns: 0, top: Math.max(...dy), low: Math.min(...dy), todo: [...s.blocks], phase: "laden", last: pos, tick: 0 };
  if (!board(fl, pos)) return bar(p, "§cEinsteigen hat nicht geklappt, versuch es noch einmal.");
  flights.set(s.id, fl);
  bar(p, "§eTriebwerke starten …");
}
/** Träger erzeugen und den Piloten hineinsetzen */
function board(fl, pos) {
  const yaw = (fl.q + fl.turns) * 90;
  const carrier = fl.dim.spawnEntity(SHIP.carrier, pos, { initialRotation: yaw });
  safe("Drehung", () => carrier.setRotation({ x: 0, y: yaw }));
  carrier.getComponent("minecraft:movement")?.setCurrentValue(0);
  const ride = carrier.getComponent("minecraft:rideable");
  if (!ride?.addRider(fl.p)) {
    carrier.remove();
    return false;
  }
  Object.assign(fl, { carrier, ride, level: undefined });
  return true;
}

/** Creatorplanet: Passwortmenü. Richtig = hinein, falsch = mit dem Schiff zurück in die Oberwelt, abgebrochen = 10 s Pause */
function askPassword(fl, to) {
  fl.asking = true;
  const still = () => flights.get(fl.s.id) === fl && fl.phase === "flug" && fl.p.isValid;
  new ModalFormData().title("Creatorplanet").textField("Passwort", "Wie heißt das Passwort?").show(fl.p)
    .then((r) => safe("Passwort", () => {
      fl.asking = false;
      fl.askAgain = system.currentTick + (r.cancelationReason === "UserBusy" ? 10 : 200);
      if (r.canceled || !still()) return;
      travel(fl, creatorPassword(r.formValues?.[0]) ? to.right : to.wrong);
    }))
    .catch((e) => {
      fl.asking = false;
      fl.askAgain = system.currentTick + 200;
      console.warn(`[${NS}] Passwort: ${e?.message ?? e}`);
    });
}

// Wechsel der Dimension: Wesen können nicht mit Mitfahrern umziehen. Darum Träger und Teile weg, Pilot teleportieren,
// warten bis dort geladen ist, dann Träger und Teile neu. Das Schiff gilt so lange als fliegend (nach Absturz: recover).
function travel(fl, to) {
  if (to.home) {
    fl.s.h = to.home;
    rememberHome(fl.p, to.home);
  }
  removeEntities(fl);
  Object.assign(fl, { dim: world.getDimension(to.dim), last: to.pos, phase: "reise", parts: [], partAt: new Map(), todo: [...fl.s.blocks], text: to.text, find: to.find, wait: 0, hold: 0, there: 0, tick: 0 });
  savePos(fl);
}
function arrive(fl) {
  const { p } = fl;
  if (!p.isValid) {
    savePos(fl); // recover() setzt das Schiff ab, sobald dort geladen ist
    return flights.delete(fl.s.id);
  }
  grantNoFall(p, 10);
  fl.wait++;
  const loaded = p.dimension.id === fl.dim.id && safe("geladen", () => fl.dim.getBlock(fl.last));
  if (!loaded) fl.there = 0;
  if (fl.wait % 20 === 1) safe("Reise", () => p.teleport(fl.last, { dimension: fl.dim, keepVelocity: false }));
  if (loaded && fl.find && fl.there === 20) {
    const room = findRoom(fl.dim, fl.last);
    fl.find = false;
    if (room) fl.last = room;
    p.teleport(fl.last, { dimension: fl.dim, keepVelocity: false });
  }
  if (loaded && ++fl.there >= 30 && board(fl, fl.last)) {
    fl.phase = "ankunft";
    return;
  }
  if (fl.wait > 1200) {
    savePos(fl);
    flights.delete(fl.s.id);
    bar(p, "§cDie Reise hat nicht geklappt. Dein Schiff wartet am Ziel.");
  }
}

/** Anzeige-Wesen in Portionen erzeugen und aufsitzen lassen; die echten Blöcke stehen so lange noch da */
function loadParts(fl) {
  for (let i = 0; i < SHIP.partsPerTick && fl.todo.length; i++) {
    const [k, [typeId]] = fl.todo.pop();
    const [x, y, z] = parse(k);
    const o = [x - fl.seat[0], y - fl.seat[1], z - fl.seat[2]]; // Lage wie gebaut; gedreht wird nur über smpw:turn
    const e = fl.dim.spawnEntity(SHIP.part, fl.carrier.location);
    fl.parts.push(e);
    fl.partAt.set(k, e);
    e.setProperty(`${NS}:dx`, o[0]);
    e.setProperty(`${NS}:dy`, o[1]);
    e.setProperty(`${NS}:dz`, o[2]);
    if (fl.turns) e.setProperty(`${NS}:turn`, fl.turns);
    // Manche Blöcke gibt es nicht als Gegenstand (z. B. obere Türhälfte) – dann bleibt das Teil im Flug unsichtbar.
    safe("Block zeigen", () => e.runCommand(`replaceitem entity @s slot.weapon.mainhand 0 ${typeId}`));
    if (!fl.ride.addRider(e)) return false;
  }
  return true;
}

function clearBlocks(fl) {
  const { s, dim } = fl;
  const before = new Set(dim.getEntities({ type: "minecraft:item" }).map((e) => e.id));
  const list = [...s.blocks].map(([k, [t]]) => [parse(k), t]).sort((a, b) => LOOSE.test(b[1]) - LOOSE.test(a[1]) || b[0][1] - a[0][1]);
  unindex(s);
  s.f = true;
  save(s); // erst sichern (Typen und Zustände), dann entfernen
  for (const [[x, y, z]] of list) dim.getBlock({ x: s.x + x, y: s.y + y, z: s.z + z })?.setType(AIR);
  const cells = new Set(list.map(([[x, y, z]]) => rel(s.x + x, s.y + y, s.z + z)));
  system.runTimeout(() => safe("Reste", () => {
    for (const e of dim.getEntities({ type: "minecraft:item" })) {
      if (before.has(e.id)) continue;
      const l = e.location;
      const near = [0, -1, 1].some((dy) => cells.has(rel(Math.floor(l.x), Math.floor(l.y) + dy, Math.floor(l.z))));
      if (near) e.remove();
    }
  }), 2);
}

function removeEntities(fl) {
  for (const e of fl.parts) safe("Teil weg", () => e.isValid && e.remove());
  safe("Träger weg", () => fl.carrier?.isValid && fl.carrier.remove());
}
function abort(fl, text) {
  flights.delete(fl.s.id);
  removeEntities(fl);
  if (fl.p.isValid) bar(fl.p, text);
}

// --- Landen -----------------------------------------------------------------------------------
/** Blöcke um q Vierteldrehungen gedreht, neu auf den Steuerkern bezogen */
function rotated(s, q) {
  return [...s.blocks].map(([k, v]) => [turn(parse(k), q), v]);
}
function fits(dim, core, list, p) {
  const { min, max } = dim.heightRange;
  for (const [[x, y, z]] of list) {
    const l = { x: core.x + x, y: core.y + y, z: core.z + z };
    if (l.y < min || l.y >= max || inSpawnZoneAt(dim, l)) return false;
    if (p && !canBuildAt(p, dim, l)) return false;
    const b = dim.getBlock(l);
    if (!b?.isAir) return false;
  }
  return true;
}
function setTurned(dim, l, [typeId, states], q) {
  const perm = safe("Block", () => BlockPermutation.resolve(typeId, states)) ?? BlockPermutation.resolve(typeId);
  if (mod4(q) && Object.keys(states).length) {
    // Das Spiel dreht den Block selbst (Treppen, Türen, Stämme …)
    const id = `${NS}:turn`;
    const done = safe("Block drehen", () => {
      world.structureManager.delete(id);
      const st = world.structureManager.createEmpty(id, { x: 1, y: 1, z: 1 });
      st.setBlockPermutation({ x: 0, y: 0, z: 0 }, perm);
      world.structureManager.place(st, dim, l, { rotation: ["None", "Rotate90", "Rotate180", "Rotate270"][mod4(q)] });
      return true;
    });
    if (done) return;
  }
  dim.getBlock(l).setPermutation(perm);
}
/** Wie weit das Schiff bis zum Boden sinken kann (undefined = kein Boden darunter) */
function dropTo(dim, core, list) {
  const low = new Map(); // je Säule der unterste Schiffsblock
  for (const [[x, y, z]] of list) if (!(low.get(`${x},${z}`) <= y)) low.set(`${x},${z}`, y);
  let gap = Infinity;
  for (const [k, y] of low) {
    const [x, z] = parse(k);
    const from = { x: core.x + x, y: core.y + y, z: core.z + z };
    const b = safe("Boden", () => dim.getBlockBelow(from, { includeLiquidBlocks: true, includePassableBlocks: true }));
    if (b) gap = Math.min(gap, from.y - b.location.y - 1);
  }
  return gap === Infinity ? undefined : Math.max(0, gap);
}
/** Setzt das Schiff auf den Boden unter core (Wunschplatz des Steuerkerns). true, wenn es steht. */
function setDown(s, dim, core, q, p, up = SHIP.landSearchUp) {
  const list = rotated(s, q);
  const ys = list.map(([[, y]]) => y);
  const { min, max } = dim.heightRange;
  core = { ...core, y: Math.max(min - Math.min(...ys), Math.min(core.y, max - 1 - Math.max(...ys))) }; // nie über oder unter der Welt
  const drop = dropTo(dim, core, list);
  if (drop === undefined && p && isBuilt(dim)) return false; // Boden hier noch nicht gebaut
  core.y -= drop ?? 0;
  let place;
  for (let i = 0; i <= up && !place; i++) {
    const c = { x: core.x, y: core.y + i, z: core.z };
    if (fits(dim, c, list, p)) place = c;
  }
  if (!place) return false;
  list.sort((a, b) => LOOSE.test(a[1][0]) - LOOSE.test(b[1][0]) || a[0][1] - b[0][1]);
  for (const [[x, y, z], v] of list) setTurned(dim, { x: place.x + x, y: place.y + y, z: place.z + z }, v, q);
  Object.assign(s, place, { d: dim.id, f: false, blocks: new Map(list.map(([r]) => [rel(...r), 0])), dev: new Map([...s.dev].map(([k, v]) => [rel(...turn(parse(k), q)), v])), br: s.br?.map((k) => rel(...turn(parse(k), q))) });
  index(s);
  save(s);
  return true;
}
function target(fl) {
  const l = fl.carrier?.isValid ? fl.carrier.location : fl.last;
  const q = fl.turns;
  const seat = turn(fl.seat, q);
  return { q, core: { x: Math.floor(l.x) - seat[0], y: Math.round(l.y) - seat[1], z: Math.floor(l.z) - seat[2] } };
}
function land(fl, forced) {
  const { s, p, dim } = fl;
  const { q, core } = target(fl);
  const seat = turn(fl.seat, q);
  if (!setDown(s, dim, core, q, forced ? undefined : p)) {
    if (!forced && fl.ride.addRider(p)) return bar(p, "§cHier ist kein Platz zum Landen. Flieg ein Stück weiter.");
    // Pilot ist weg und es passt nicht: Schiff bleibt gespeichert und wird später abgesetzt (recover)
    savePos(fl);
    debug("Landung verschoben");
  }
  flights.delete(s.id);
  removeEntities(fl);
  if (!s.f && p.isValid && !forced) {
    safe("Aussteigen", () => p.teleport({ x: s.x + seat[0] + 0.5, y: s.y + seat[1] + 1, z: s.z + seat[2] + 0.5 }));
    bar(p, "§aGelandet!");
  }
}

// --- Flug -------------------------------------------------------------------------------------
function savePos(fl) {
  const { q, core } = target(fl);
  // Lage sichern; die Drehung wird gleich eingerechnet, damit nach einem Serverabsturz nichts fehlt
  Object.assign(fl.s, core, { d: fl.dim.id });
  fl.s.r = mod4(q);
  saveMeta(fl.s, fl.s.parts, { f: true, r: fl.s.r });
}

/** Senkrechtes Tempo genau vorgeben. Ohne das treibt der Träger nach jedem Schub weiter (keine Schwerkraft, kaum Bremse). */
function setVertical(carrier, want) {
  const diff = want - carrier.getVelocity().y;
  if (Math.abs(diff) > 0.001) carrier.applyImpulse({ x: 0, y: diff, z: 0 });
}
/** Schiff in Vierteln zur Blickrichtung drehen; erst ab 55°, damit es an der Grenze nicht hin und her springt */
function follow(fl, yaw) {
  const off = ((((yaw - (fl.q + fl.turns) * 90) % 360) + 540) % 360) - 180;
  if (Math.abs(off) <= 55) return;
  fl.turns = mod4(quarter(yaw) - fl.q);
  for (const e of fl.parts) safe("Teil drehen", () => e.setProperty(`${NS}:turn`, fl.turns));
}

function ready(fl, text) {
  fl.carrier.triggerEvent(`${NS}:fly`); // ab jetzt stößt der Träger an Blöcke (vorher steckt er im Sitz)
  setSpeed(fl);
  fl.phase = "flug";
  bar(fl.p, text);
}

function fly(fl) {
  const { p, carrier } = fl;
  if (fl.phase === "reise") return arrive(fl);
  const riding = p.isValid && carrier.isValid && fl.ride.getRiders().some((e) => e.id === p.id);
  if (fl.phase === "ankunft") {
    if (!riding) return land(fl, !p.isValid);
    setVertical(carrier, 0);
    if (!loadParts(fl)) return land(fl, true);
    if (!fl.todo.length) ready(fl, fl.text);
    return;
  }
  if (fl.phase === "laden") {
    if (!riding) return abort(fl, "§eStart abgebrochen.");
    setVertical(carrier, 0);
    if (!loadParts(fl)) return abort(fl, "§cDas Schiff ist zu groß zum Fliegen.");
    if (fl.todo.length) return;
    // Hat seit dem Antippen jemand etwas am Schiff geändert?
    const same = [...fl.s.blocks].every(([k, [t]]) => {
      const [x, y, z] = parse(k);
      return fl.dim.getBlock({ x: fl.s.x + x, y: fl.s.y + y, z: fl.s.z + z })?.typeId === t;
    });
    if (!same) return abort(fl, "§cAm Schiff wurde gebaut, versuch es noch einmal.");
    clearBlocks(fl);
    return ready(fl, "§aAbflug! Springen = hoch, nach unten schauen + vorwärts = runter, Schleichen = landen");
  }
  if (!riding) return land(fl, !p.isValid); // Schleichen = absteigen = landen
  fl.last = { ...carrier.location };
  const to = route(fl.dim, fl.last, fl.s.h);
  if (to?.ask) {
    if (fl.asking || system.currentTick < (fl.askAgain ?? 0)) return setVertical(carrier, 0);
    if (SPACE.creatorCode !== 0) return askPassword(fl, to);
    return travel(fl, isOp(p) || isOwner(p) ? to.right : { ...to.wrong, text: "§eFür den Creatorplaneten ist noch kein Passwort festgelegt. Solange kommen nur Operatoren hin." });
  }
  if (to) return travel(fl, to);
  const look = p.getRotation();
  follow(fl, look.y);
  let v = 0;
  const jump = p.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed;
  // Der Nether hat eine Decke: lange Springen halten bringt zurück in den Weltraum
  fl.hold = jump && fl.dim.id === "minecraft:nether" ? (fl.hold ?? 0) + 1 : 0;
  if (fl.hold >= SPACE.leaveHoldTicks) return travel(fl, besidePlanet("nether"));
  if (jump) v = SHIP.vertical;
  else if (Math.abs(look.x) > SHIP.pitchDead) v = -Math.sin((look.x * Math.PI) / 180) * SHIP.vertical * p.inputInfo.getMovementVector().y;
  // Oben geht es nur dort weiter, wo route() in den Weltraum führt; sonst bleibt das Schiff in der Bauhöhe
  const { min, max } = fl.dim.heightRange;
  const open = ["minecraft:overworld", "minecraft:the_end"].includes(fl.dim.id) || isBuilt(fl.dim);
  if (!open && fl.last.y + fl.top > max - 3) v = Math.min(v, fl.last.y + fl.top > max - 2 ? -0.1 : 0);
  if (fl.last.y + fl.low < min + 2) v = Math.max(v, 0);
  setVertical(carrier, v);
  const mv = p.inputInfo.getMovementVector();
  if (v || mv.x || mv.y) fl.moving = true;
  if (++fl.tick % SHIP.saveTicks === 0) {
    step(fl.s, fl.dim, { moving: fl.moving });
    fl.moving = false;
    setSpeed(fl);
    savePos(fl);
    const text = [inSpace(fl.dim) && spaceHint(fl.last, look.y), flightText(fl.s)].filter(Boolean).join("\n");
    if (text && fl.tick > 100) bar(p, text); // vorher steht dort die Steuerung
  }
}
system.runInterval(() => {
  for (const fl of [...flights.values()]) safe("Flug", () => fly(fl));
}, 1);

/** Schiffe, die beim Stoppen des Servers in der Luft waren: absetzen, sobald ihr Ort geladen ist */
function recover() {
  load();
  for (const s of ships.values()) {
    if (!s.f || flights.has(s.id)) continue;
    safe("Schiff absetzen", () => {
      const dim = world.getDimension(s.d);
      const { min, max } = dim.heightRange;
      if (!safe("geladen", () => dim.getBlock({ x: s.x, y: Math.max(min, Math.min(s.y, max - 1)), z: s.z }))) return;
      if (setDown(s, dim, { x: s.x, y: s.y, z: s.z }, s.r ?? 0, undefined, 300)) debug("Schiff nachträglich abgesetzt");
      else s.x += 16; // z. B. Schutzzone: nächstes Mal daneben versuchen
    });
  }
}
system.runInterval(() => safe("Schiffe prüfen", recover), 100);

const known = (e) => [...flights.values()].some((fl) => fl.carrier.id === e.id || fl.parts.some((x) => x.id === e.id));
world.afterEvents.entityLoad.subscribe((ev) =>
  safe("Schiffsreste", () => {
    const e = ev.entity;
    if ((e.typeId === SHIP.carrier || e.typeId === SHIP.part) && !known(e)) e.remove();
  })
);
world.afterEvents.playerSpawn.subscribe((ev) =>
  safe("Absteigen freigeben", () => {
    if (ev.player.getDynamicProperty(P_LOCK)) unlock(ev.player);
  })
);

// --- für die Waffen (ship_weapons.js) -----------------------------------------------------------
export const fleet = () => (load(), [...ships.values()]);
/** Schlüssel des Schiffsblocks eines fliegenden Schiffs an diesem Weltort oder undefined */
export function blockIn(fl, pos) {
  if (fl.phase !== "flug" || !fl.carrier?.isValid) return undefined;
  const l = fl.carrier.location;
  const o = turn([Math.round(pos.x - l.x), Math.floor(pos.y - l.y), Math.round(pos.z - l.z)], -fl.turns);
  const k = rel(o[0] + fl.seat[0], o[1] + fl.seat[1], o[2] + fl.seat[2]);
  return fl.s.blocks.has(k) ? k : undefined;
}
const dirty = new Set();
/** Ein Schiffsblock wurde zerstört. false bei Steuerkern und Pilotensitz, die bleiben heil. */
export function partGone(s, k) {
  const fl = flights.get(s.id);
  const type = s.blocks.get(k)?.[0];
  if (!s.blocks.has(k) || k === rel(0, 0, 0) || (fl && (type === SHIP.seat || k === rel(...fl.seat)))) return false;
  s.blocks.delete(k);
  s.dev.delete(k);
  s.br = [...(s.br ?? []), k].slice(-100); // rot im Schiffsmodell
  if (fl) {
    const e = fl.partAt.get(k);
    fl.partAt.delete(k);
    fl.parts = fl.parts.filter((x) => x !== e);
    safe("Teil zerstört", () => e?.isValid && e.remove());
  } else {
    const [x, y, z] = parse(k);
    where.delete(at(s.d, s.x + x, s.y + y, s.z + z));
  }
  if (!dirty.size) system.run(() => {
    for (const x of dirty) if (ships.has(x.id)) safe("Schiff sichern", () => (flights.has(x.id) ? saveFlying(x) : save(x)));
    dirty.clear();
  });
  dirty.add(s);
  return true;
}
function saveFlying(s) {
  save(s);
  savePos(flights.get(s.id)); // Lage und Drehung wieder dazu
}

// Nur für Tests
export const __ship = { flights, reset: () => (ships = undefined), all: () => (load(), ships) };
