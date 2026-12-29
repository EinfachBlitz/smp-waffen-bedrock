// SMP Waffen – Mineblox-Welt: eigene Dimension (dimensions/mineblox.json, "void"), deren Boden hier Chunk für Chunk entsteht:
// Grundgestein (Y −64), Stein bis Y 63, oben Gras/Wege/Plot-Rand (Y 64), Stufen auf dem Rand (Y 65).
// Dazu: Spawn-Platz mit zwei Symbolen, Teleports (immer erst Chunks laden und erzeugen), Beitritt/Tod → Mineblox-Spawn,
// Befehle /mineblox und /spawn.

import { BlockPermutation, BlockVolume, CommandPermissionLevel, CustomCommandStatus, system, world } from "@minecraft/server";
import { DEBUG, MINEBLOX as M, NS, TPS } from "./config.js";
import { CELL, DIM, cellAt, getPlot, inMineblox, plotBounds, plotHome } from "./plotgrid.js";
import { debug, grantNoFall, safe } from "./util.js";
import { flash } from "./hud.js";

const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });
const sleep = (ticks) => new Promise((r) => system.runTimeout(r, Math.max(1, ticks)));

const perms = {};
const P = (id, states) => (perms[id + (states ? JSON.stringify(states) : "")] ??= BlockPermutation.resolve(id, states));
const B = M.blocks;
const SPAWN_BLOCK = { x: Math.floor(M.spawn.x), y: M.spawn.y, z: Math.floor(M.spawn.z) };
const LIMIT = M.borderCells * CELL + Math.floor(CELL / 2); // äußerste Blockkoordinate der Plotwelt
const GEN_LIMIT = LIMIT + 16; // ein Chunk mehr, damit am Rand kein Loch zu sehen ist

export const mbDimension = () => safe("Mineblox-Dimension", () => world.getDimension(DIM));

// --- Chunk-Erzeugung ----------------------------------------------------------------
// Fertig-Marker: Grundgestein mit infiniburn_bit an der Chunk-Ecke (sieht aus wie normales Grundgestein, wird zuletzt gesetzt).
// Neuer Chunk (Ecke ist Luft): Grundgestein und Stein ohne Filter füllen, danach Stichproben prüfen.
// Chunk aus 0.8.0/0.8.1 (Ecke ist normales Grundgestein) oder Prüfung fehlgeschlagen: Reparatur Spalte für Spalte,
// nur Luft wird zu Stein (Gebautes bleibt). Grund: fillBlocks mit Luft-Filter ließ unter der Oberfläche fast alles leer.
const done = new Set();
const ckey = (cx, cz) => `${cx},${cz}`;
const MARK = () => P(B.bedrock, { infiniburn_bit: true });

/** true = fertig, false = leer oder zu reparieren, undefined = Chunk nicht geladen */
function chunkState(dim, cx, cz) {
  const k = ckey(cx, cz);
  if (done.has(k)) return true;
  const b = safe("Chunk prüfen", () => dim.getBlock({ x: cx * 16, y: M.bedrockY, z: cz * 16 }));
  if (!b) return undefined;
  if (b.typeId === B.bedrock && safe("Marker lesen", () => b.permutation.getState("infiniburn_bit")) === true) {
    done.add(k);
    return true;
  }
  return false;
}

const inGenRange = (cx, cz) => Math.abs(cx * 16 + 8) <= GEN_LIMIT + 8 && Math.abs(cz * 16 + 8) <= GEN_LIMIT + 8;

function surfaceFor(x, z) {
  const c = cellAt(x, z);
  if (c.kind === "plot") return { top: B.grass };
  if (c.kind === "spawn") return { top: x === SPAWN_BLOCK.x && z === SPAWN_BLOCK.z ? B.spawnCenter : B.spawnFloor };
  if (c.kind === "road") return { top: B.road };
  const claimed = (c.gx === 0 && c.gz === 0) || !!getPlot(c.gx, c.gz);
  return { top: B.border, slab: claimed ? B.slabClaimed : B.slabFree };
}

/** Oberfläche einer Spalte setzen, nur wo Luft ist */
function surfaceColumn(dim, x, z) {
  const s = surfaceFor(x, z);
  const top = dim.getBlock({ x, y: M.surfaceY, z });
  if (top?.isAir) top.setPermutation(P(s.top));
  if (s.slab) {
    const above = dim.getBlock({ x, y: M.surfaceY + 1, z });
    if (above?.isAir) above.setPermutation(P(s.slab));
  }
}

// Stichproben nach dem Füllen (relativ zur Chunk-Ecke)
const SAMPLES = [[7, -40, 7], [0, 0, 15], [15, 40, 0], [8, 63, 8], [3, -63, 12], [12, 20, 3]];
const PROBE = [[0, 64, 0], [15, 64, 15], [8, 64, 8], [0, -63, 0]];

let generated = 0;
let repaired = 0;
/** Einen Chunk erzeugen (muss geladen sein); true, wenn fertig oder Reparatur läuft */
export function genChunk(dim, cx, cz) {
  if (!inGenRange(cx, cz)) return false;
  return (
    safe("Chunk erzeugen", () => {
      const x0 = cx * 16;
      const z0 = cz * 16;
      const corner = dim.getBlock({ x: x0, y: M.bedrockY, z: z0 });
      if (!corner) return false;
      // ganz leer = neu (Leere-Dimension); sonst alter, angefangener oder angegrabener Chunk → nur Luft füllen
      const fresh = corner.isAir && [...SAMPLES, ...PROBE].every(([dx, y, dz]) => dim.getBlock({ x: x0 + dx, y, z: z0 + dz })?.isAir);
      if (!fresh) return queueRepair(cx, cz);
      const vol = (y0, y1) => new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x0 + 15, y: y1, z: z0 + 15 });
      dim.fillBlocks(vol(M.bedrockY, M.bedrockY), P(B.bedrock));
      // Stein in zwei Teilen (je < 32768 Blöcke)
      const mid = Math.floor((M.bedrockY + 1 + M.stoneTopY) / 2);
      dim.fillBlocks(vol(M.bedrockY + 1, mid), P(B.stone));
      dim.fillBlocks(vol(mid + 1, M.stoneTopY), P(B.stone));
      for (let x = x0; x < x0 + 16; x++) for (let z = z0; z < z0 + 16; z++) surfaceColumn(dim, x, z);
      const hole = SAMPLES.find(([dx, y, dz]) => dim.getBlock({ x: x0 + dx, y, z: z0 + dz })?.typeId !== B.stone);
      if (hole) {
        debug(`Mineblox: Chunk ${cx},${cz} nach dem Füllen lückenhaft (${hole.join(",")}) → Reparatur`);
        return queueRepair(cx, cz);
      }
      dim.getBlock({ x: x0, y: M.bedrockY, z: z0 })?.setPermutation(MARK()); // zuletzt: Marker
      done.add(ckey(cx, cz));
      generated++;
      return true;
    }) ?? false
  );
}

// Reparatur: eine Spalte je Job-Schritt, Luftstrecken werden mit Stein gefüllt; nur ein Job zur Zeit
const repairQueue = [];
const repairing = new Set();
let repairJob = false;
function queueRepair(cx, cz) {
  const k = ckey(cx, cz);
  if (!repairing.has(k)) {
    repairing.add(k);
    repairQueue.push([cx, cz]);
  }
  if (!repairJob) {
    repairJob = true;
    system.runJob(repairAll());
  }
  return true;
}

function fillRun(dim, x, z, y0, y1) {
  dim.fillBlocks(new BlockVolume({ x, y: y0, z }, { x, y: y1, z }), P(B.stone));
  if (!dim.getBlock({ x, y: y0, z })?.isAir) return;
  for (let y = y0; y <= y1; y++) dim.getBlock({ x, y, z })?.setPermutation(P(B.stone)); // Rückfall, falls fillBlocks nicht greift
}

/** Eine Spalte reparieren; false, wenn der Chunk nicht mehr geladen ist */
function repairColumn(dim, x, z) {
  const bed = dim.getBlock({ x, y: M.bedrockY, z });
  if (!bed) return false;
  if (bed.isAir) bed.setPermutation(P(B.bedrock));
  let run = undefined;
  for (let y = M.bedrockY + 1; y <= M.stoneTopY; y++) {
    const b = dim.getBlock({ x, y, z });
    if (!b) return false;
    if (b.isAir) run ??= y;
    else if (run !== undefined) {
      fillRun(dim, x, z, run, y - 1);
      run = undefined;
    }
  }
  if (run !== undefined) fillRun(dim, x, z, run, M.stoneTopY);
  surfaceColumn(dim, x, z);
  return true;
}

function* repairAll() {
  try {
    while (repairQueue.length) {
      const [cx, cz] = repairQueue.shift();
      const k = ckey(cx, cz);
      const dim = mbDimension();
      let complete = !!dim;
      for (let i = 0; complete && i < 256; i++) {
        complete = !!safe("Chunk reparieren", () => repairColumn(dim, cx * 16 + (i >> 4), cz * 16 + (i & 15)));
        yield;
      }
      if (complete && safe("Marker setzen", () => (dim.getBlock({ x: cx * 16, y: M.bedrockY, z: cz * 16 })?.setPermutation(MARK()), true))) {
        done.add(k);
        repaired++;
      }
      repairing.delete(k); // nicht fertig → beim nächsten Laden wieder in die Warteschlange
    }
  } finally {
    repairJob = false;
  }
}

// Beim Laufen: Chunks um jeden Spieler in der Plotwelt, nächste zuerst
const queue = [];
const queued = new Set();
function enqueueAround(dim, loc) {
  const pcx = Math.floor(loc.x / 16);
  const pcz = Math.floor(loc.z / 16);
  for (let r = 0; r <= M.genRadiusChunks; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const cx = pcx + dx;
        const cz = pcz + dz;
        const k = ckey(cx, cz);
        if (done.has(k) || queued.has(k) || !inGenRange(cx, cz)) continue;
        if (chunkState(dim, cx, cz) === false) {
          queue.push([cx, cz]);
          queued.add(k);
        }
      }
    }
  }
}

system.runInterval(() => {
  if (!queue.length) return;
  const dim = mbDimension();
  if (!dim) return;
  for (let n = 0; n < M.genChunksPerTick && queue.length; n++) {
    const [cx, cz] = queue.shift();
    queued.delete(ckey(cx, cz));
    if (chunkState(dim, cx, cz) === false) genChunk(dim, cx, cz);
  }
}, 1);

// --- Laden vor dem Teleport ---------------------------------------------------------
let taSeq = 0;
/** Ticking-Area um `center` anlegen und warten, bis die Chunks geladen sind; gibt die ID zurück (oder undefined) */
async function preload(dim, center, r) {
  const from = { x: Math.floor(center.x) - r, y: 0, z: Math.floor(center.z) - r };
  const to = { x: Math.floor(center.x) + r, y: 0, z: Math.floor(center.z) + r };
  const tam = world.tickingAreaManager;
  const id = `${NS}_mb_${++taSeq}`;
  for (let i = 0; i < 10; i++) {
    if (safe("Ticking-Area Platz", () => tam.hasCapacity({ dimension: dim, from, to }))) {
      try {
        await tam.createTickingArea(id, { dimension: dim, from, to });
        return id;
      } catch (e) {
        console.warn(`[${NS}] Ticking-Area: ${e?.message ?? e}`);
        return undefined;
      }
    }
    await sleep(TPS);
  }
  console.warn(`[${NS}] Ticking-Area: kein Platz`);
  return undefined;
}

function release(id) {
  if (id) system.runTimeout(() => safe("Ticking-Area entfernen", () => world.tickingAreaManager.removeTickingArea(id)), 5 * TPS);
}

/** Chunks um `center` in der Plotwelt erzeugen (je Tick höchstens zwei) */
async function generateAround(dim, center, r) {
  let n = 0;
  for (let cx = Math.floor((center.x - r) / 16); cx <= Math.floor((center.x + r) / 16); cx++) {
    for (let cz = Math.floor((center.z - r) / 16); cz <= Math.floor((center.z + r) / 16); cz++) {
      if (chunkState(dim, cx, cz) !== false) continue;
      if (genChunk(dim, cx, cz) && ++n % 2 === 0) await sleep(1);
    }
  }
}

// --- Spawn-Platz mit Symbolen --------------------------------------------------------
const P_SPAWN = `${NS}:mb_spawn`;
const signPos = (s) => ({ x: SPAWN_BLOCK.x + s.dx, y: M.surfaceY + 2, z: SPAWN_BLOCK.z + s.dz + 1 });

/** Welches Symbol steht an diesem Block (Säule oder Schild)? "smpwelt" | "plot" | undefined */
export function symbolAt(loc) {
  for (const [name, s] of Object.entries(M.symbols)) {
    const x = SPAWN_BLOCK.x + s.dx;
    const z = SPAWN_BLOCK.z + s.dz;
    if (loc.x !== x || loc.y < M.surfaceY + 1 || loc.y > M.surfaceY + 2) continue;
    if (loc.z === z || (loc.z === z + 1 && loc.y === M.surfaceY + 2)) return name;
  }
  return undefined;
}

function ensureSpawn(dim) {
  if (world.getDynamicProperty(P_SPAWN) === M.spawnVersion) return;
  let all = true;
  for (const s of Object.values(M.symbols)) {
    const x = SPAWN_BLOCK.x + s.dx;
    const z = SPAWN_BLOCK.z + s.dz;
    const okBlocks = safe("Symbol bauen", () => {
      dim.getBlock({ x, y: M.surfaceY + 1, z }).setPermutation(P(s.block));
      dim.getBlock({ x, y: M.surfaceY + 2, z }).setPermutation(P(s.block));
      const sign = dim.getBlock(signPos(s));
      sign.setPermutation(P("minecraft:wall_sign", { facing_direction: 3 })); // Schild zeigt nach Süden (zum Spawn)
      const c = sign.getComponent("minecraft:sign");
      c.setText(`${s.text}\n\n${s.hint}`);
      c.setWaxed(true);
      return true;
    });
    if (!okBlocks) all = false;
  }
  if (all) {
    world.setDynamicProperty(P_SPAWN, M.spawnVersion);
    debug("Mineblox-Spawn gebaut");
  }
}

// --- Teleports ----------------------------------------------------------------------
const busy = new Set();
const lastTp = new Map(); // player.id → Tick
export const ticksSinceTeleport = (player) => system.currentTick - (lastTp.get(player.id) ?? -1e9);

/** In die Plotwelt an `loc` (mit yaw); `after` läuft nach dem Teleport */
export async function sendToMineblox(player, loc, after) {
  if (!player?.isValid || busy.has(player.id)) return;
  busy.add(player.id);
  try {
    const dim = mbDimension();
    if (!dim) return;
    const id = await preload(dim, loc, M.teleportPreloadBlocks);
    await generateAround(dim, loc, M.teleportPreloadBlocks);
    if (Math.abs(loc.x - M.spawn.x) < 40 && Math.abs(loc.z - M.spawn.z) < 40) ensureSpawn(dim);
    if (!player.isValid) return release(id);
    const okTp = safe("Teleport Mineblox", () => {
      player.teleport({ x: loc.x, y: loc.y, z: loc.z }, { dimension: dim, rotation: { x: 0, y: loc.yaw ?? 0 }, keepVelocity: false });
      return true;
    });
    if (!okTp) player.sendMessage("§cTeleport ging nicht (sitzt du auf einem Tier oder Boot? Erst absteigen).");
    else {
      lastTp.set(player.id, system.currentTick);
      grantNoFall(player, 5);
      if (after) system.runTimeout(() => safe("Nach Teleport", after), 10);
    }
    release(id);
  } catch (e) {
    console.warn(`[${NS}] Teleport: ${e?.message ?? e}`);
  } finally {
    busy.delete(player.id);
  }
}

export const sendToSpawn = (player) => sendToMineblox(player, M.spawn);
export const sendToPlot = (player, gx, gz, after) => sendToMineblox(player, plotHome(gx, gz), after);

// Letzte eigene Position in der Oberwelt (für SMPWELT)
const P_LAST = `${NS}:mb_last`;
const NO_STORE = new Set([M.portal.block, "minecraft:portal"]);
/** Position merken, wenn der Spieler in der Oberwelt ist (beim Beitritt auch ohne Boden: dort hat er sich abgemeldet) */
function storeLast(p, needGround = true, why) {
  if (!M.returnToLastPosition) return;
  safe("Letzte Position", () => {
    if (p.dimension.id !== "minecraft:overworld" || (needGround && !p.isOnGround)) {
      if (why) debug(`Abmeldeort (${why}): nicht gemerkt, Dimension ${p.dimension.id}`);
      return;
    }
    const l = p.location;
    // Chunk beim Beitritt evtl. noch nicht geladen: getBlock wirft dann – trotzdem merken (0.8.3 brach hier ab)
    let feet;
    try {
      feet = p.dimension.getBlock({ x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) });
    } catch {}
    if (feet && NO_STORE.has(feet.typeId)) return;
    const v = JSON.stringify({ x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10, z: Math.round(l.z * 10) / 10 });
    p.setDynamicProperty(P_LAST, v);
    if (why) debug(`Abmeldeort (${why}): ${v}`);
  });
}
system.runInterval(() => {
  for (const p of world.getAllPlayers()) storeLast(p);
}, 2 * TPS);

/** SMPWELT: zurück in die Oberwelt (letzte Position, sonst Weltspawn) */
export async function returnToOverworld(player) {
  if (!player?.isValid || busy.has(player.id)) return;
  busy.add(player.id);
  try {
    const ow = world.getDimension("overworld");
    let pos = M.returnToLastPosition ? safe("Letzte Position lesen", () => JSON.parse(player.getDynamicProperty(P_LAST) ?? "null")) : undefined;
    let id;
    debug(`SMPWELT: Ziel ${pos ? `letzte Position ${JSON.stringify(pos)}` : "Weltspawn (keine letzte Position)"}`);
    if (pos) id = await preload(ow, pos, 8); // 0.8.3 teleportierte ohne geladene Chunks
    else {
      const s = world.getDefaultSpawnLocation();
      id = await preload(ow, s, 8);
      const top = safe("Weltspawn Höhe", () => ow.getTopmostBlock({ x: s.x, z: s.z }));
      pos = { x: s.x + 0.5, y: top ? top.location.y + 1 : s.y < 30000 ? s.y : 100, z: s.z + 0.5 };
    }
    if (!player.isValid) return release(id);
    const tp = () =>
      safe("Teleport Oberwelt", () => {
        player.teleport(pos, { dimension: ow, keepVelocity: false });
        return true;
      });
    let okTp = tp();
    if (!okTp) {
      await sleep(TPS); // ein zweiter Versuch, wenn die Chunks erst jetzt da sind
      okTp = player.isValid && tp();
    }
    if (okTp) {
      lastTp.set(player.id, system.currentTick);
      grantNoFall(player, 5);
      // Prüfen, ob er wirklich dort angekommen ist (nicht am Weltspawn o. Ä.), sonst einmal nachsetzen
      await sleep(TPS);
      const l = player.isValid ? player.location : undefined;
      const off = l && (player.dimension.id !== "minecraft:overworld" || Math.hypot(l.x - pos.x, l.z - pos.z) > 8);
      debug(`SMPWELT: angekommen ${player.dimension.id} ${l ? `${Math.round(l.x)},${Math.round(l.y)},${Math.round(l.z)}` : "?"}${off ? " – falsch, nachsetzen" : ""}`);
      if (off) {
        console.warn(`[${NS}] SMPWELT: Spieler nicht am Ziel angekommen, zweiter Teleport`);
        tp();
        grantNoFall(player, 5);
      }
    } else player.sendMessage("§cTeleport ging nicht (sitzt du auf einem Tier oder Boot? Erst absteigen).");
    release(id);
  } catch (e) {
    console.warn(`[${NS}] Rückkehr Oberwelt: ${e?.message ?? e}`);
  } finally {
    busy.delete(player.id);
  }
}

/** Nach dem Beanspruchen: Stufen auf dem Plot-Rand umfärben (wiederholt, bis alle Chunks geladen waren) */
export function markPlotClaimed(gx, gz, tries = 10) {
  const dim = mbDimension();
  if (!dim) return;
  const b = plotBounds(gx, gz);
  const y = M.surfaceY + 1;
  let missing = 0;
  const set = (x, z) => {
    const blk = safe("Rand", () => dim.getBlock({ x, y, z }));
    if (!blk) return void missing++;
    if (blk.typeId === B.slabFree) safe("Rand setzen", () => blk.setPermutation(P(B.slabClaimed)));
  };
  for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
    set(x, b.z0 - 1);
    set(x, b.z1 + 1);
  }
  for (let z = b.z0; z <= b.z1; z++) {
    set(b.x0 - 1, z);
    set(b.x1 + 1, z);
  }
  if (missing && tries > 0) system.runTimeout(() => markPlotClaimed(gx, gz, tries - 1), TPS);
}

// --- Beitritt und Wiederbelebung -----------------------------------------------------
world.afterEvents.playerSpawn.subscribe((ev) =>
  safe("Mineblox Spawn", () => {
    const p = ev.player;
    if (ev.initialSpawn) {
      storeLast(p, false, "Beitritt"); // Abmeldeort, damit SMPWELT dorthin zurückführt (auch beim ersten Beitritt nach dem Update)
      system.runTimeout(() => {
        if (!p.isValid) return;
        storeLast(p, false, "vor Teleport"); // nochmal, falls die Position beim Beitritt noch nicht stimmte
        sendToSpawn(p).catch(() => {});
      }, 10);
      return;
    }
    // Nach dem Tod: Oberwelt-Bett behalten, sonst Mineblox-Spawn
    const sp = safe("Spawnpunkt", () => p.getSpawnPoint());
    if (sp && sp.dimension?.id === "minecraft:overworld" && p.dimension.id === "minecraft:overworld") {
      const dx = p.location.x - sp.x;
      const dz = p.location.z - sp.z;
      if (dx * dx + dz * dz < 25 && Math.abs(p.location.y - sp.y) < 5) return; // am Bett aufgewacht
    }
    system.runTimeout(() => sendToSpawn(p).catch(() => {}), 2);
  })
);

// Kein Sturz ins Leere: Leere-Schaden in der Plotwelt abbrechen (der Spieler kommt zum Spawn)
world.beforeEvents.entityHurt.subscribe((ev) =>
  safe("Mineblox Leere", () => {
    if (ev.damageSource.cause === "void" && ev.hurtEntity?.typeId === "minecraft:player" && inMineblox(ev.hurtEntity)) ev.cancel = true;
  })
);

// Alle 0,5 s: Chunks um Spieler einplanen, Rand und Leere prüfen
system.runInterval(() => {
  const dim = mbDimension();
  if (!dim) return;
  for (const p of safe("Spieler Mineblox", () => dim.getPlayers()) ?? []) {
    safe("Mineblox Spieler", () => {
      const l = p.location;
      if (l.y < M.bedrockY - 1) {
        if (!busy.has(p.id)) sendToSpawn(p).catch(() => {});
        return;
      }
      if (Math.abs(l.x) > LIMIT || Math.abs(l.z) > LIMIT) {
        const clamp = (v) => Math.max(-LIMIT + 3, Math.min(LIMIT - 3, v));
        p.teleport({ x: clamp(l.x), y: Math.max(l.y, M.surfaceY + 1), z: clamp(l.z) }, { dimension: dim });
        flash(p, "§eHier endet die Plotwelt", 3);
      }
      enqueueAround(dim, l);
    });
  }
}, 10);

if (DEBUG) system.runInterval(() => (generated || repaired) && debug(`Mineblox: ${generated} Chunks erzeugt, ${repaired} repariert, ${repairQueue.length} warten`), 60 * TPS);

// --- Befehle -------------------------------------------------------------------------
export function registerMinebloxCommands(registry) {
  registry.registerCommand(
    {
      name: `${NS}:mineblox`,
      description: "In die Mineblox-Welt (Befehlsblock: nächster Spieler)",
      permissionLevel: CommandPermissionLevel.GameDirectors,
      cheatsRequired: false,
    },
    (origin) => {
      let target = origin.sourceEntity?.typeId === "minecraft:player" ? origin.sourceEntity : undefined;
      const src = origin.sourceBlock ?? origin.sourceEntity;
      if (!target && src) {
        target = safe("Nächster Spieler", () => src.dimension.getPlayers({ location: src.location, closest: 1 })[0]);
      }
      if (!target) return fail("Kein Spieler in der Nähe.");
      system.run(() => sendToSpawn(target).catch(() => {}));
      return ok();
    }
  );
  registry.registerCommand(
    { name: `${NS}:spawn`, description: "Zum Spawn der Mineblox-Welt", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    (origin) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      system.run(() => sendToSpawn(p).catch(() => {}));
      return ok();
    }
  );
}

export function forgetMineblox(playerId) {
  busy.delete(playerId);
  lastTp.delete(playerId);
}
