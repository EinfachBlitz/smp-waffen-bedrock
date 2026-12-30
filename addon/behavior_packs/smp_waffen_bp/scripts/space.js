// SMP Waffen – Weltraum, Etappe 3: Dimension smpw:space (Erde in der Mitte, Mond kreist) und smpw:moon (Mondlandschaft).
// Beide Dimensionen sind leer ("void"); die Mondlandschaft setzt dieses Script Chunk für Chunk. ship.js fragt route(), wohin ein Schiff wechselt.

import { BlockPermutation, BlockVolume, system, world } from "@minecraft/server";
import { NS, SPACE as C } from "./config.js";
import { debug, grantNoFall, safe } from "./util.js";
import { villageStep } from "./moon_village.js";

const OVERWORLD = "minecraft:overworld";
const dimOf = (id) => safe("Weltraum-Dimension", () => world.getDimension(id));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const inSpace = (dim) => dim?.id === C.space;
export const inMoon = (dim) => dim?.id === C.moon;
/** Immer Sonne: Weltraum und Mond */
export const alwaysSunny = (dim) => inSpace(dim) || inMoon(dim);

// --- Planeten ---------------------------------------------------------------------------------
export function moonCenter(tick = system.currentTick) {
  const a = (tick / C.moonOrbitTicks) * 2 * Math.PI;
  return { x: C.center.x + Math.cos(a) * C.moonDistance, y: C.center.y, z: C.center.z + Math.sin(a) * C.moonDistance };
}

const orbit = (c, d, ticks, tick) => {
  const a = (tick / ticks) * 2 * Math.PI;
  return { x: c.x + Math.cos(a) * d, y: c.y, z: c.z + Math.sin(a) * d };
};
const fixed = (o) => ({ x: C.center.x + o.x, y: C.center.y, z: C.center.z + o.z });
const PLANETS = [
  { id: "earth", name: "Erde", r: C.earthRadius, at: () => C.center,
    go: (home) => ({ dim: OVERWORLD, pos: earthPos(home), text: "§aWillkommen zurück auf der Erde!" }) },
  { id: "moon", name: "Mond", r: C.moonRadius, at: moonCenter,
    go: () => ({ dim: C.moon, pos: { ...C.moonArrival }, text: "§7Der Mond! Schleichen = landen, ganz hoch fliegen = Weltraum" }) },
  { id: "nether", name: "Nether", r: C.netherRadius, at: () => fixed(C.netherOffset),
    go: (home) => {
      const p = earthPos(home);
      return { dim: "minecraft:nether", pos: { x: Math.floor(p.x / 8) + 0.5, y: 70, z: Math.floor(p.z / 8) + 0.5 }, find: true, text: "§cDer Nether! 3 Sekunden Springen halten = zurück in den Weltraum" };
    } },
  { id: "end", name: "End", r: C.endRadius, at: () => fixed(C.endOffset),
    go: () => ({ dim: "minecraft:the_end", pos: { x: 60.5, y: 120, z: 0.5 }, text: "§dDas End! Ganz hoch fliegen = zurück in den Weltraum" }) },
  { id: "creator", name: "Creatorplanet", r: C.creatorRadius, at: (tick) => orbit(C.center, C.creatorDistance, C.moonOrbitTicks, tick ?? system.currentTick),
    go: (home) => ({ ask: true, right: { dim: C.creator, pos: { x: 0.5, y: 140, z: 0.5 }, text: "§6Der Creatorplanet! Ganz hoch fliegen = zurück in den Weltraum" },
      wrong: { dim: OVERWORLD, pos: earthPos(home), text: "§cFalsches Passwort! Du bist wieder auf der Erde." } }) },
];
/**
 * Prüft das Passwort des Creatorplaneten (Groß- und Kleinschreibung egal).
 * Ein Rätsel im Spiel, keine Sicherheitsgrenze: 32 Bit FNV-1a lassen sich schnell durchprobieren. creatorCode 0 = kein Passwort festgelegt.
 */
export function creatorPassword(text) {
  let h = 2166136261;
  for (const c of String(text ?? "").trim().toLowerCase()) h = Math.imul(h ^ (c.codePointAt(0) & 255), 16777619) >>> 0;
  return C.creatorCode !== 0 && h === C.creatorCode;
}
const nearEarth = () => ({ x: C.center.x, y: C.center.y, z: C.center.z + C.earthRadius + 16 });
/** Ankunft im Weltraum neben einem Planeten: außen, beim Mond innen (außen kreist er dicht am Nether- und Endplaneten vorbei) */
export function besidePlanet(id) {
  const pl = PLANETS.find((x) => x.id === id), c = pl.at();
  const l = Math.hypot(c.x - C.center.x, c.z - C.center.z) || 1, k = 1 + ((id === "moon" ? -1 : 1) * (pl.r + 14)) / l;
  return { dim: C.space, pos: { x: C.center.x + (c.x - C.center.x) * k, y: c.y, z: C.center.z + (c.z - C.center.z) * k }, text: "§bZurück im Weltraum!" };
}
/** Muss ein Schiff an diesem Ort die Dimension wechseln? home = [x, z] des letzten Starts in der Oberwelt */
export function route(dim, loc, home) {
  if (dim.id === OVERWORLD && loc.y >= C.enterY)
    return { dim: C.space, pos: nearEarth(), text: "§bDu bist im Weltraum! Flieg in einen Planeten hinein.", home: [Math.floor(loc.x), Math.floor(loc.z)] };
  if (inSpace(dim)) {
    for (const pl of PLANETS) if (dist(loc, pl.at()) < pl.r + 2.5) return pl.go(home);
    if (Math.hypot(loc.x - C.center.x, loc.z - C.center.z) > C.maxDistance) return { dim: C.space, pos: nearEarth(), text: "§eWeiter draußen ist noch nichts." };
  }
  if (inMoon(dim) && loc.y >= C.moonExitY) return besidePlanet("moon");
  if (dim.id === C.creator && loc.y >= C.moonExitY) return besidePlanet("creator");
  if (dim.id === "minecraft:the_end" && loc.y >= C.moonExitY) return besidePlanet("end");
  return undefined;
}
/** Wegweiser im Weltraum: Entfernung und Richtung der Planeten vom Blick des Piloten aus */
export function spaceHint(loc, yaw) {
  const arrows = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
  return PLANETS.map((pl) => {
    const c = pl.at();
    const to = (Math.atan2(-(c.x - loc.x), c.z - loc.z) * 180) / Math.PI;
    return `§f${pl.name} §e${Math.round(dist(loc, c))}${arrows[((Math.round((to - yaw) / 45) % 8) + 8) % 8]}`;
  }).join(" §8| ");
}
function earthPos(home) {
  const w = world.getDefaultSpawnLocation();
  const [x, z] = home ?? [w.x, w.z];
  return { x: x + 0.5, y: 300, z: z + 0.5 };
}
/** Freien Platz für ein Schiff suchen (Nether): Luft in alle Richtungen um den Punkt */
export function findRoom(dim, pos) {
  const free = (x, y, z) => {
    for (let dx = -4; dx <= 4; dx += 2) for (let dy = -2; dy <= 4; dy += 2) for (let dz = -4; dz <= 4; dz += 2)
      if (!safe("frei", () => dim.getBlock({ x: x + dx, y: y + dy, z: z + dz })?.isAir)) return false;
    return true;
  };
  for (let r = 0; r <= 48; r += 8) for (let dx = -r; dx <= r; dx += 8) for (let dz = -r; dz <= r; dz += 8) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    for (let y = 50; y <= 105; y += 5) if (free(pos.x + dx, y, pos.z + dz)) return { x: pos.x + dx, y, z: pos.z + dz };
  }
  return undefined;
}

const planets = new Map(); // Kennung → Wesen
function showPlanet(dim, pl) {
  const c = pl.at(), pos = { x: c.x, y: c.y - pl.r, z: c.z }, typeId = `${NS}:planet_${pl.id}`;
  let e = planets.get(pl.id);
  const loaded = safe("geladen", () => dim.getBlock({ x: pos.x, y: pos.y, z: pos.z }));
  if (!loaded) {
    if (e?.isValid) e.remove(); // sonst bliebe ein kreisender Planet am Rand stehen
    planets.delete(pl.id);
    return;
  }
  if (!e?.isValid) {
    e = dim.spawnEntity(typeId, pos);
    planets.set(pl.id, e);
  }
  if (dist(e.location, pos) > 0.01) e.teleport(pos);
}
system.runInterval(() => {
  safe("Planeten", () => {
    const dim = dimOf(C.space);
    if (!dim?.getPlayers().length) return;
    for (const pl of PLANETS) showPlanet(dim, pl);
  });
}, 1);
// Gespeicherte Planeten von früher weg, sonst stehen sie doppelt da
world.afterEvents.entityLoad.subscribe((ev) =>
  safe("Planetenreste", () => {
    const e = ev.entity;
    if (e.typeId.startsWith(`${NS}:planet_`) && ![...planets.values()].some((x) => x.id === e.id)) e.remove();
  })
);

// --- Mondlandschaft -----------------------------------------------------------------------------
const hash = (x, z, s = 0) => {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** weiches Rauschen −1 bis 1 */
function noise(x, z, size, seed) {
  const gx = Math.floor(x / size), gz = Math.floor(z / size);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x / size - gx), w = f(z / size - gz);
  const a = hash(gx, gz, seed), b = hash(gx + 1, gz, seed), c = hash(gx, gz + 1, seed), d = hash(gx + 1, gz + 1, seed);
  return (a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w) * 2 - 1;
}
const CR = 44; // höchstens ein Krater je Feld
export function moonHeight(x, z) {
  let h = C.moonSurface + noise(x, z, 70, 1) * 7 + noise(x, z, 18, 2) * 2;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const gx = Math.floor(x / CR) + i, gz = Math.floor(z / CR) + j;
      if (hash(gx, gz, 3) > 0.6) continue;
      const r = 5 + hash(gx, gz, 4) * 9;
      const cx = (gx + 0.3 + hash(gx, gz, 5) * 0.4) * CR, cz = (gz + 0.3 + hash(gx, gz, 6) * 0.4) * CR;
      const q = Math.hypot(x - cx, z - cz) / r;
      if (q < 1) h -= (1 - q * q) * r * 0.55;
      else if (q < 1.35) h += (1 - Math.abs(q - 1.12) / 0.24) * 1.5 * (q < 1.36 ? 1 : 0); // Rand
    }
  }
  // Dorfplatz eben, mit weichem Rand
  const v = C.village, d = Math.hypot(x - v.x, z - v.z);
  if (d < v.radius + 14) {
    const k = Math.min(1, Math.max(0, (d - v.radius) / 14));
    h = v.y + (h - v.y) * k;
  }
  return Math.round(h);
}
/** Höhe auf dem Creatorplaneten: Hügel, Seen, Berge */
export function creatorHeight(x, z) {
  const m = Math.max(0, noise(x, z, 160, 11));
  return Math.round(65 + noise(x, z, 90, 12) * 9 + noise(x, z, 24, 13) * 3 + m * m * 45);
}
const inForest = (x, z) => noise(x, z, 90, 7) > 0.25;

const perm = {};
const P = (id, s) => (perms(id, s));
function perms(id, s) {
  return (perm[id + (s ? JSON.stringify(s) : "")] ??= BlockPermutation.resolve(id, s));
}
const done = new Set();
const FLOOR = C.moonFloor;
const SEA = 62;
/** Selbst gebaute Welten: Bodenhöhe, Oberfläche einer Spalte, Schmuck */
const WORLDS = {
  [C.moon]: {
    floor: FLOOR,
    height: moonHeight,
    column(fill, x, z, y, low) {
      const top = noise(x, z, 11, 8) > 0.55 ? "minecraft:gravel" : C.blocks.stone;
      fill(Math.max(low + 1, y - 2), y, top);
      return y - 3;
    },
    *extras(dim, cx, cz) {
      for (let n = 0; n < 3; n++) {
        const [x, z] = spot(cx, cz, n);
        if (inForest(x, z) && Math.hypot(x - C.village.x, z - C.village.z) > C.village.radius + 4) tree(dim, x, moonHeight(x, z) + 1, z, 4 + Math.floor(hash(cx, cz, 40 + n) * 3), C.blocks.log, C.blocks.leaves);
        yield;
      }
    },
  },
  [C.creator]: {
    floor: 8,
    height: creatorHeight,
    column(fill, x, z, y, low) {
      const beach = y <= SEA + 1;
      if (y > 92) fill(y, y, y > 98 ? "minecraft:snow" : "minecraft:stone");
      else fill(y, y, beach ? "minecraft:sand" : "minecraft:grass_block");
      fill(Math.max(low + 1, y - 3), y - 1, y > 92 ? "minecraft:stone" : beach ? "minecraft:sand" : "minecraft:dirt");
      if (y < SEA) fill(y + 1, SEA, "minecraft:water");
      return y - 4;
    },
    *extras(dim, cx, cz) {
      for (let n = 0; n < 5; n++) {
        const [x, z] = spot(cx, cz, n), y = creatorHeight(x, z);
        if (y <= SEA + 1 || y > 88) continue;
        if (noise(x, z, 70, 14) > 0.05) tree(dim, x, y + 1, z, 4 + Math.floor(hash(cx, cz, 40 + n) * 3), "minecraft:oak_log", "minecraft:oak_leaves", { persistent_bit: true });
        else {
          const b = dim.getBlock({ x, y: y + 1, z });
          if (b?.isAir) b.setPermutation(P(["minecraft:short_grass", "minecraft:poppy", "minecraft:dandelion"][n % 3]));
        }
        yield;
      }
      const ORES = [["coal_ore", 20, 60], ["coal_ore", 20, 60], ["iron_ore", 12, 55], ["iron_ore", 12, 55], ["copper_ore", 20, 50], ["gold_ore", 10, 30], ["redstone_ore", 9, 20], ["diamond_ore", 9, 18]];
      for (let i = 0; i < ORES.length; i++) {
        const [id, a, b] = ORES[i];
        const x = cx * 16 + 1 + Math.floor(hash(cx, cz, 60 + i) * 13), z = cz * 16 + 1 + Math.floor(hash(cx, cz, 70 + i) * 13), y = a + Math.floor(hash(cx, cz, 80 + i) * (b - a));
        for (let k = 0; k < 5; k++) {
          const o = dim.getBlock({ x: x + (k & 1), y: y + ((k >> 1) & 1), z: z + (k >> 2) });
          if (o?.typeId === "minecraft:stone") o.setPermutation(P(`minecraft:${id}`));
        }
        yield;
      }
    },
  },
};
const spot = (cx, cz, n) => [cx * 16 + 3 + Math.floor(hash(cx, cz, 20 + n) * 10), cz * 16 + 3 + Math.floor(hash(cx, cz, 30 + n) * 10)];
/** Welt, deren Boden dieses Script baut (Mond, Creatorplanet) */
export const isBuilt = (dim) => !!WORLDS[dim?.id];
const keyOf = (dim, cx, cz) => `${dim.id}|${cx},${cz}`;

function chunkReady(dim, cx, cz) {
  const k = keyOf(dim, cx, cz);
  if (done.has(k)) return true;
  const b = safe("Boden prüfen", () => dim.getBlock({ x: cx * 16, y: WORLDS[dim.id].floor, z: cz * 16 }));
  if (!b) return undefined;
  if (b.typeId === "minecraft:bedrock" && b.permutation.getState("infiniburn_bit") === true) {
    done.add(k);
    return true;
  }
  return false;
}
function* buildChunk(dim, cx, cz) {
  const w = WORLDS[dim.id];
  const x0 = cx * 16, z0 = cz * 16;
  const fill = (a, b, id) => dim.fillBlocks(new BlockVolume(a, b), P(id));
  const h = [];
  for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) h.push(w.height(x0 + x, z0 + z));
  const low = Math.min(...h) - 4;
  fill({ x: x0, y: w.floor, z: z0 }, { x: x0 + 15, y: w.floor, z: z0 + 15 }, "minecraft:bedrock");
  if (low > w.floor) fill({ x: x0, y: w.floor + 1, z: z0 }, { x: x0 + 15, y: low, z: z0 + 15 }, "minecraft:stone");
  yield;
  for (let i = 0; i < 256; i++) {
    const x = x0 + (i >> 4), z = z0 + (i & 15);
    const under = w.column((a, b, id) => a <= b && fill({ x, y: a, z }, { x, y: b, z }, id), x, z, h[i], low);
    if (under > low) fill({ x, y: low + 1, z }, { x, y: under, z }, "minecraft:stone");
    if (i % 4 === 3) yield; // kleine Schritte, damit kein Tick lang wird
  }
  yield* w.extras(dim, cx, cz);
  dim.getBlock({ x: x0, y: w.floor, z: z0 })?.setPermutation(P("minecraft:bedrock", { infiniburn_bit: true })); // zuletzt: fertig
  done.add(keyOf(dim, cx, cz));
}
function tree(dim, x, y, z, height, log, leaves, state) {
  if (!dim.getBlock({ x, y, z })?.isAir) return; // steht schon ein Baum
  const leaf = (dx, dy, dz) => {
    const b = dim.getBlock({ x: x + dx, y: y + dy, z: z + dz });
    if (b?.isAir) b.setPermutation(P(leaves, state));
  };
  for (let dy = 0; dy < height; dy++) dim.getBlock({ x, y: y + dy, z })?.setPermutation(P(log));
  for (let dy = height - 2; dy <= height + 1; dy++) {
    const r = dy < height ? 2 : 1;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.abs(dx) + Math.abs(dz) < r * 2) leaf(dx, dy, dz);
  }
}

const queue = [];
export const buildQueue = () => queue.length;
const queued = new Set();
let job = false;
function* work() {
  try {
    while (queue.length) {
      const [dimId, cx, cz] = queue.shift();
      const dim = dimOf(dimId);
      if (dim && chunkReady(dim, cx, cz) === false) {
        const g = buildChunk(dim, cx, cz);
        while (!(safe("Boden bauen", () => g.next())?.done ?? true)) yield;
      }
      queued.delete(`${dimId}|${cx},${cz}`);
      yield;
    }
  } finally {
    job = false;
  }
}
function around(dim, l) {
  const px = Math.floor(l.x / 16), pz = Math.floor(l.z / 16);
  for (let r = 0; r <= C.genRadiusChunks; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const k = keyOf(dim, px + dx, pz + dz);
        if (queued.has(k) || chunkReady(dim, px + dx, pz + dz) !== false) continue;
        queued.add(k);
        queue.push([dim.id, px + dx, pz + dz]);
      }
    }
  }
  if (queue.length && !job) {
    job = true;
    system.runJob(work());
  }
}

// --- Spieler im Weltraum und auf dem Mond ----------------------------------------------------------
const P_HOME = `${NS}:space_home`;
export function rememberHome(p, home) {
  safe("Startort", () => p.setDynamicProperty(P_HOME, JSON.stringify(home)));
}
const eff = (p, name, amplifier = 0, ticks = 80) => safe(`Effekt ${name}`, () => p.addEffect(name, ticks, { amplifier, showParticles: false }));
system.runInterval(() => {
  const space = dimOf(C.space), moon = dimOf(C.moon);
  for (const p of (space && safe("Spieler Weltraum", () => space.getPlayers())) ?? []) {
    safe("Weltraum", () => {
      grantNoFall(p, 3);
      eff(p, "slow_falling");
      eff(p, "night_vision", 0, 400);
      if (p.location.y > 4) return;
      const raw = p.getDynamicProperty(P_HOME); // aus dem Schiff gefallen → sanft zurück zur Erde
      p.teleport(earthPos(raw ? JSON.parse(raw) : undefined), { dimension: world.getDimension(OVERWORLD), keepVelocity: false });
      grantNoFall(p, 60);
      eff(p, "slow_falling", 0, 1200);
      p.sendMessage("§eDu bist durch den Weltraum zurück zur Erde geschwebt.");
    });
  }
  for (const p of (moon && safe("Spieler Mond", () => moon.getPlayers())) ?? []) {
    safe("Mond", () => {
      around(moon, p.location);
      grantNoFall(p, 3);
      eff(p, "haste");
      eff(p, "jump_boost", 3);
      eff(p, "speed", 4);
      const l = p.location;
      if (l.y < FLOOR - 1) p.teleport({ x: l.x, y: moonHeight(Math.floor(l.x), Math.floor(l.z)) + 3, z: l.z }, { keepVelocity: false });
      villageStep(moon, (cx, cz) => chunkReady(moon, cx, cz));
    });
  }
  const creator = dimOf(C.creator);
  for (const p of (creator && safe("Spieler Creatorplanet", () => creator.getPlayers())) ?? []) {
    safe("Creatorplanet", () => {
      around(creator, p.location);
      const l = p.location;
      if (l.y > 5) return;
      grantNoFall(p, 5);
      p.teleport({ x: l.x, y: creatorHeight(Math.floor(l.x), Math.floor(l.z)) + 3, z: l.z }, { keepVelocity: false });
    });
  }
}, 10);

// Das Biom macht den Himmel schwarz, würde aber auch Endermen bringen
world.afterEvents.entitySpawn.subscribe((ev) =>
  safe("Mond ohne Monster", () => {
    if (ev.cause !== "Spawned" || ev.entity.typeId !== "minecraft:enderman") return;
    if (alwaysSunny(ev.entity.dimension)) ev.entity.remove();
  })
);
debug("Weltraum bereit");
