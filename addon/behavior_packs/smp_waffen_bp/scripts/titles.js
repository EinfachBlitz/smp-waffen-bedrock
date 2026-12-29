// SMP Waffen – Meistertitel (Wünsche EinfachBlitz). Gezählt wird ab Einspielen des Mods, für immer (Antwort 14b A).
//  Drachenmeister   = meiste Kills (Spieler + Mobs)      Maulwurfmeister = meiste abgebaute Blöcke
//  Ender Man Meister = meiste zurückgelegte Blöcke        Hamstermeister  = meistes Essen
// Gleichstand: wer den Titel schon hat, behält ihn (14c A). Ender Man Meister zählt nur Laufen, Rennen, Schwimmen (14d A).
// Zähler liegen in (unsichtbaren) Scoreboards.

import { GameMode, system, world } from "@minecraft/server";
import { NS, TITLES, TPS } from "./config.js";
import { onExtraMined } from "./dragon.js";
import { stat } from "./stats.js";
import { safe } from "./util.js";

const OBJ = { dragon: `${NS}_m_kills`, mole: `${NS}_m_mine`, ender: `${NS}_m_walk`, hamster: `${NS}_m_food` };
export const TITLE_ORDER = ["dragon", "mole", "ender", "hamster"];

function obj(t) {
  return world.scoreboard.getObjective(OBJ[t]) ?? world.scoreboard.addObjective(OBJ[t], TITLES[t].name);
}
function add(t, player, n = 1) {
  if (n > 0) safe(`Zähler ${t}`, () => obj(t).addScore(player, n));
}

world.afterEvents.entityDie.subscribe((ev) =>
  safe("Zähler Kills", () => {
    const k = ev.damageSource.damagingEntity;
    if (k?.typeId === "minecraft:player" && k.id !== ev.deadEntity?.id) add("dragon", k);
  })
);
world.afterEvents.playerBreakBlock.subscribe((ev) => add("mole", ev.player));
onExtraMined((player, n) => add("mole", player, n));
world.afterEvents.itemCompleteUse.subscribe((ev) =>
  safe("Zähler Essen", () => {
    if (ev.source?.typeId === "minecraft:player" && ev.itemStack?.getComponent("minecraft:food")) add("hamster", ev.source);
  })
);

// Weg: jede Sekunde waagerechte Strecke zu Fuß/schwimmend; Teleports (zu weit) zählen nicht. Reste unter 1 Block werden gesammelt.
// Nicht zu Fuß: Gleiten, Reiten/Boot/Lore, /fly, Kreativ-Flug.
function onFoot(p) {
  if (p.isGliding || p.isFlying) return false;
  if (p.getComponent("minecraft:riding")) return false;
  if ((p.getDynamicProperty(`${NS}:flyUntil`) ?? 0) > Date.now()) return false;
  return p.getGameMode() !== GameMode.Spectator;
}
const last = new Map(); // player.id → { dim, x, z, rest }
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    safe("Zähler Weg", () => {
      const l = p.location;
      const prev = last.get(p.id);
      const cur = { dim: p.dimension.id, x: l.x, z: l.z, rest: prev?.rest ?? 0 };
      if (prev && prev.dim === cur.dim) {
        const d = Math.hypot(l.x - prev.x, l.z - prev.z);
        if (d <= TITLES.walkMaxPerSecond && onFoot(p)) {
          cur.rest += d;
          const whole = Math.floor(cur.rest);
          if (whole > 0) {
            add("ender", p, whole);
            cur.rest -= whole;
          }
        }
      }
      last.set(p.id, cur);
    });
  }
}, TPS);

// Titelträger alle paar Sekunden neu bestimmen: Scoreboard-Identitäten mit dem Höchstwert (> 0)
let holders = {}; // titel → Set(identity.id)
function refresh() {
  const next = {};
  for (const t of TITLE_ORDER) {
    next[t] = new Set();
    safe(`Titel ${t}`, () => {
      const scores = obj(t).getScores();
      const max = scores.reduce((m, s) => Math.max(m, s.score), 0);
      if (max <= 0) return;
      const top = scores.filter((s) => s.score === max).map((s) => s.participant.id);
      const keep = top.filter((id) => holders[t]?.has(id)); // Gleichstand: bisheriger Träger behält den Titel
      for (const id of keep.length ? keep : top) next[t].add(id);
    });
  }
  holders = next;
  logTitles();
}

// Für die Stats-Seite: Titelträger mit Namen ins Log, wenn sich etwas ändert.
// Namen merkt sich die Welt, solange der Spieler online ist (offline liefert das Scoreboard keinen Namen).
const P_NAMES = `${NS}:titleNames`;
let lastLogged = "";
function logTitles() {
  safe("Titel ins Log", () => {
    const names = JSON.parse(world.getDynamicProperty(P_NAMES) ?? "{}");
    let changed = false;
    for (const p of world.getAllPlayers()) {
      const id = p.scoreboardIdentity?.id;
      if (id !== undefined && names[id] !== p.name) {
        names[id] = p.name;
        changed = true;
      }
    }
    if (changed) world.setDynamicProperty(P_NAMES, JSON.stringify(names));
    const t = {};
    for (const k of TITLE_ORDER) t[k] = [...(holders[k] ?? [])].map((id) => names[id]).filter(Boolean).sort();
    const line = JSON.stringify(t);
    if (line === lastLogged) return;
    lastLogged = line;
    stat({ k: "ttl", t });
  });
}
system.run(refresh);
system.runInterval(refresh, Math.max(1, TITLES.everySeconds * TPS));

/** Titel-Schlüssel des Spielers (kann mehrere haben) */
export function titlesOf(player) {
  const id = safe("Identität", () => player.scoreboardIdentity?.id);
  if (id === undefined) return [];
  return TITLE_ORDER.filter((t) => holders[t]?.has(id));
}
export function titleLabel(t) {
  return `${TITLES[t].color}${TITLES[t].name}`;
}

export function forgetTitles(playerId) {
  last.delete(playerId);
}
