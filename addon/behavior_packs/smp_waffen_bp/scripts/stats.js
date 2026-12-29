// SMP Waffen – Protokoll für die Stats-Seite (Kills/Tode, Blöcke, Drops, Essen, Spielmodus-Wechsel).
// Nur stabile API. Ausgabe gebündelt in die Server-Konsole: „[SMPSTAT] [{…},…]“. Kein Speichern in der Welt.

import { PlayerPermissionLevel, system, world } from "@minecraft/server";
import { STATS } from "./config.js";
import { safe } from "./util.js";

const DIM = { "minecraft:overworld": "o", "minecraft:nether": "n", "minecraft:the_end": "e" };
const queue = [];

const strip = (id) => (typeof id === "string" ? id.replace(/^minecraft:/, "") : id);
const pos = (loc, dim) => ({ x: Math.floor(loc.x), y: Math.floor(loc.y), z: Math.floor(loc.z), d: DIM[dim?.id] ?? strip(dim?.id) });
const isOp = (p) => {
  try {
    return p.playerPermissionLevel >= PlayerPermissionLevel.Operator;
  } catch {
    return false;
  }
};
const held = (e) => {
  try {
    return strip(e.getComponent("minecraft:equippable")?.getEquipment("Mainhand")?.typeId);
  } catch {
    return undefined;
  }
};
function who(e) {
  if (!e?.isValid) return undefined;
  return e.typeId === "minecraft:player" ? { n: e.name, pl: 1 } : { n: strip(e.typeId) };
}

export function stat(ev) {
  if (STATS.enabled && queue.length < 5000) queue.push(ev);
}

if (STATS.enabled) {
  system.runInterval(() => {
    while (queue.length) {
      const part = queue.splice(0, STATS.maxPerLine);
      console.log(`[SMPSTAT] ${JSON.stringify(part)}`);
      if (queue.length > STATS.maxPerLine * 5) continue; // Stau abbauen
      break;
    }
  }, STATS.flushTicks);

  world.afterEvents.entityDie.subscribe((ev) =>
    safe("Stat Tod", () => {
      const dead = ev.deadEntity;
      const src = ev.damageSource;
      const killer = src.damagingEntity;
      const deadIsPlayer = dead?.typeId === "minecraft:player";
      const killerIsPlayer = killer?.typeId === "minecraft:player";
      if (!deadIsPlayer && !(killerIsPlayer && STATS.mobKills)) return;
      const v = who(dead);
      if (!v) return;
      const a = who(killer);
      stat({
        k: "die",
        v: v.n,
        vp: v.pl,
        a: a?.n,
        ap: a?.pl,
        c: src.cause,
        w: src.damagingProjectile ? strip(src.damagingProjectile.typeId) : killerIsPlayer ? held(killer) : undefined,
        ...pos(dead.location, dead.dimension),
      });
    })
  );

  world.afterEvents.playerBreakBlock.subscribe((ev) =>
    safe("Stat Abbau", () => {
      const p = ev.player;
      stat({ k: "brk", p: p.name, b: strip(ev.brokenBlockPermutation.type.id), t: strip(ev.itemStackBeforeBreak?.typeId), op: isOp(p) ? 1 : undefined, ...pos(ev.block.location, ev.dimension) });
    })
  );

  world.afterEvents.playerPlaceBlock.subscribe((ev) =>
    safe("Stat Platzieren", () => {
      const p = ev.player;
      stat({ k: "plc", p: p.name, b: strip(ev.block.typeId), op: isOp(p) ? 1 : undefined, ...pos(ev.block.location, ev.dimension) });
    })
  );

  world.afterEvents.entityItemDrop.subscribe((ev) =>
    safe("Stat Drop", () => {
      const p = ev.entity;
      if (p?.typeId !== "minecraft:player") return;
      for (const it of ev.items) {
        const st = it.getComponent("minecraft:item")?.itemStack;
        if (st) stat({ k: "drp", p: p.name, i: strip(st.typeId), n: st.amount, ...pos(p.location, p.dimension) });
      }
    })
  );

  world.afterEvents.itemCompleteUse.subscribe((ev) =>
    safe("Stat Essen", () => {
      const st = ev.itemStack;
      if (!st?.getComponent("minecraft:food")) return;
      stat({ k: "eat", p: ev.source.name, i: strip(st.typeId) });
    })
  );

  world.afterEvents.playerGameModeChange.subscribe((ev) =>
    safe("Stat Spielmodus", () => {
      const p = ev.player;
      stat({ k: "gm", p: p.name, f: String(ev.fromGameMode).toLowerCase(), g: String(ev.toGameMode).toLowerCase(), op: isOp(p) ? 1 : undefined, ...pos(p.location, p.dimension) });
    })
  );

  world.afterEvents.playerJoin.subscribe((ev) => safe("Stat Beitritt", () => stat({ k: "join", p: ev.playerName })));
  world.afterEvents.playerLeave.subscribe((ev) => safe("Stat Verlassen", () => stat({ k: "left", p: ev.playerName })));

  // Selbsttest von der Server-Konsole: scriptevent smpw:stattest
  system.afterEvents.scriptEventReceive.subscribe((ev) => {
    if (ev.id === "smpw:stattest") stat({ k: "test" });
  });
}
