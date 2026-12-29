// SMP Waffen – Mond-Dorf (Etappe 5): Häuser und Schmiede in Mondkapseln, Kirche, Feld unter Glaskuppeln, Teich mit Mondwasser, Alien-Dorfbewohner.
// space.js baut die Landschaft; ist sie rund um die Dorfmitte fertig, setzt dieses Script das Dorf einmal (Welt-Eigenschaft P_DONE).

import { BlockPermutation, system, world } from "@minecraft/server";
import { NS, SPACE as C } from "./config.js";
import { debug, safe } from "./util.js";

const V = C.village;
const P_DONE = `${NS}:moon_village`;
const P = (id, s) => BlockPermutation.resolve(id, s);
const AIR = "minecraft:air", GLASS = "minecraft:glass", PLANKS = `${NS}:moon_planks`, LOG = `${NS}:moon_log`, LAMP = "minecraft:sea_lantern";
const R = V.radius;

/** Halbkugel aus Glas auf einem Ring aus Holz, Eingang zur Dorfmitte. inside(set) richtet ein. */
function* dome(set, cx, cz, r, floor, shell, inside) {
  const y0 = V.y;
  for (let x = -r; x <= r; x++) {
    for (let z = -r; z <= r; z++) {
      const flat = Math.hypot(x, z);
      if (flat > r + 0.4) continue;
      set(cx + x, y0, cz + z, flat > r - 0.6 ? LOG : floor);
      for (let y = 1; y <= r; y++) {
        const d = Math.hypot(x, y, z);
        if (d <= r + 0.4 && d > r - 0.6) set(cx + x, y0 + y, cz + z, y === 1 ? LOG : shell);
      }
    }
    yield;
  }
  // Eingang: 1 breit, 2 hoch, dort wo die Dorfmitte liegt
  const alongX = Math.abs(cx - V.x) >= Math.abs(cz - V.z);
  const dir = Math.sign(alongX ? V.x - cx : V.z - cz) || 1;
  for (let k = r - 2; k <= r + 1; k++) for (let y = 1; y <= 2; y++) set(cx + (alongX ? dir * k : 0), y0 + y, cz + (alongX ? 0 : dir * k), AIR);
  inside((dx, dy, dz, id, s) => set(cx + dx, y0 + dy, cz + dz, id, s));
  yield;
}

function* build(dim) {
  const set = (x, y, z, id, s) => dim.getBlock({ x, y, z })?.setPermutation(P(id, s));
  // Platz ebnen und Wege
  for (let x = -R; x <= R; x++) {
    for (let z = -R; z <= R; z++) {
      if (Math.hypot(x, z) > R) continue;
      const path = Math.abs(x) <= 1 || Math.abs(z) <= 1;
      for (let y = V.y - 3; y <= V.y + 14; y++) {
        const b = dim.getBlock({ x: V.x + x, y, z: V.z + z });
        if (y > V.y ? !b?.isAir : true) b?.setPermutation(P(y > V.y ? AIR : y === V.y && path ? "minecraft:gravel" : `${NS}:moon_stone`));
      }
      if (z % 4 === 0) yield; // kleine Schritte, damit kein Tick lang wird
    }
  }
  const house = (s) => {
    s(0, 0, 0, LAMP);
    s(-2, 1, 1, "minecraft:chest");
    s(-2, 1, -1, "minecraft:crafting_table");
    s(2, 1, 2, "minecraft:bookshelf");
    s(2, 1, -2, "minecraft:flower_pot");
  };
  for (const [dx, dz] of [[14, 9], [14, -9], [-14, 9], [9, 20]]) yield* dome(set, V.x + dx, V.z + dz, 4, PLANKS, GLASS, house);
  // Schmiede
  yield* dome(set, V.x - 14, V.z - 9, 5, "minecraft:stone_bricks", GLASS, (s) => {
    s(0, 0, 0, LAMP);
    s(-3, 1, 0, "minecraft:blast_furnace");
    s(-3, 1, 1, "minecraft:furnace");
    s(-3, 1, -1, "minecraft:smithing_table");
    s(0, 1, -3, "minecraft:anvil");
    s(0, 1, 3, "minecraft:grindstone");
  });
  // Kirche mit Turm
  yield* dome(set, V.x - 9, V.z + 20, 6, "minecraft:polished_andesite", "minecraft:purple_stained_glass", (s) => {
    s(0, 0, 0, LAMP);
    s(0, 1, 3, "minecraft:gold_block");
    s(0, 2, 3, "minecraft:lantern");
    for (const x of [-2, 2]) for (const z of [-2, 0]) s(x, 1, z, PLANKS);
    for (let y = 6; y <= 11; y++) s(0, y, 0, y === 11 ? "minecraft:gold_block" : LOG);
    s(0, 12, 0, LAMP);
  });
  // Feld unter Glas
  yield* dome(set, V.x + 9, V.z - 20, 6, "minecraft:dirt", GLASS, (s) => {
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
      if (Math.hypot(x, z) > 4.6) continue;
      if (x === 0 && z === 0) s(0, 0, 0, "minecraft:water");
      else {
        s(x, 0, z, "minecraft:farmland", { moisturized_amount: 7 });
        s(x, 1, z, "minecraft:wheat", { growth: 7 });
      }
    }
    s(0, 1, 0, AIR);
  });
  // Teich mit Mondwasser
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x, z);
    if (d > 5.3) continue;
    set(V.x - 9 + x, V.y, V.z - 20 + z, d > 4.4 ? "minecraft:gravel" : `${NS}:moon_water`);
  }
  yield;
  // Lampen am Weg, Regenbogen-Mitte
  for (const k of [-24, -16, -8, 8, 16, 24]) for (const [x, z] of [[k, 2], [2, k]]) {
    set(V.x + x, V.y + 1, V.z + z, LOG);
    set(V.x + x, V.y + 2, V.z + z, LAMP);
  }
  set(V.x, V.y, V.z, `${NS}:rainbow_block`);
  for (let i = 0; i < V.aliens; i++) spawnAlien(dim, i);
  world.setDynamicProperty(P_DONE, V.version);
  debug("Mond-Dorf gebaut");
}
function spawnAlien(dim, i) {
  const a = (i / V.aliens) * 2 * Math.PI;
  safe("Alien", () => dim.spawnEntity(`${NS}:alien`, { x: V.x + 0.5 + Math.cos(a) * 5, y: V.y + 1, z: V.z + 0.5 + Math.sin(a) * 5 }));
}

let job = false;
/** Alle 0,5 s vom Mond aus aufgerufen. ready(cx, cz) = Chunk ist fertig erzeugt */
export function villageStep(dim, ready) {
  if (job || world.getDynamicProperty(P_DONE) === V.version) return;
  for (let cx = Math.floor((V.x - R) / 16); cx <= Math.floor((V.x + R) / 16); cx++)
    for (let cz = Math.floor((V.z - R) / 16); cz <= Math.floor((V.z + R) / 16); cz++) if (ready(cx, cz) !== true) return;
  job = true;
  system.runJob((function* () {
    const g = build(dim);
    let r;
    while ((r = safe("Dorf bauen", () => g.next())) && !r.done) yield;
    if (r) job = false; // nach einem Fehler erst beim nächsten Serverstart wieder versuchen, nicht endlos
  })());
}
// Sind fast alle Aliens weg, kommt alle 5 Minuten einer nach
system.runInterval(() => safe("Aliens", () => {
  const dim = world.getDimension(C.moon);
  if (world.getDynamicProperty(P_DONE) !== V.version || !dim.getPlayers({ location: V, maxDistance: 40 }).length) return;
  if (dim.getEntities({ type: `${NS}:alien`, location: V, maxDistance: 48 }).length < V.aliens / 2) spawnAlien(dim, 0);
}), 6000);
