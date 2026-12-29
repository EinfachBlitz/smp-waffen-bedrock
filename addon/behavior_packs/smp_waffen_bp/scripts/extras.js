// SMP Waffen – Stufe 4: Kills/Tode in der Seitenleiste, Heil-Stab, Enterhaken.

import { DisplaySlotId, system, world } from "@minecraft/server";
import { HEAL, HOOK, NS, SCOREBOARD, TPS } from "./config.js";
import { grantNoFall, safe, tryCooldown, v } from "./util.js";
import { flash } from "./hud.js";

// --- Kills und Tode ---------------------------------------------------------------
const OBJ = {
  kills: [`${NS}_kills`, "Kills"],
  deaths: [`${NS}_deaths`, "Tode"],
  mine: [`${NS}_mine`, "Mine"],
  amethyst: [`${NS}_amethyst`, "Amethysten"],
};

function objective(key) {
  const [id, name] = OBJ[key];
  return world.scoreboard.getObjective(id) ?? world.scoreboard.addObjective(id, name);
}
/** Punktestand-Liste (auch für economy.js) */
export const scoreObjective = (key) => safe("Punkteliste", () => objective(key));

if (SCOREBOARD.enabled) {
  let i = 0;
  const show = () =>
    safe("Seitenleiste", () => {
      const list = SCOREBOARD.cycle.filter((k) => OBJ[k]);
      world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: objective(list[i % list.length]) });
      i++;
    });
  system.run(show);
  system.runInterval(show, Math.max(1, Math.round(SCOREBOARD.switchSeconds * TPS)));

  world.afterEvents.entityDie.subscribe((ev) => {
    safe("Kills/Tode", () => {
      const dead = ev.deadEntity;
      const killer = ev.damageSource.damagingEntity;
      const deadIsPlayer = dead?.typeId === "minecraft:player";
      if (deadIsPlayer) objective("deaths").addScore(dead, 1);
      if (killer?.typeId === "minecraft:player" && killer.id !== dead?.id && (deadIsPlayer || SCOREBOARD.countMobKills)) {
        objective("kills").addScore(killer, 1);
      }
    });
  });
}

// --- Heil-Stab ---------------------------------------------------------------------
export const healingStaffComponent = {
  onUse(ev) {
    safe("Heil-Stab", () => {
      const player = ev.source;
      if (!player?.isValid) return;
      if (!tryCooldown(player, `${NS}:heal`, HEAL.cooldown, ev.itemStack)) return;
      const dim = player.dimension;
      let healed = 0;
      for (const other of dim.getPlayers({ location: player.location, maxDistance: HEAL.radius })) {
        if (other.id === player.id) continue;
        safe("Heilen", () => {
          const h = other.getComponent("minecraft:health");
          if (!h) return;
          h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + HEAL.amount));
          healed++;
          for (let i = 0; i < 4; i++) dim.spawnParticle("minecraft:villager_happy", v.add(other.location, { x: Math.random() - 0.5, y: 1 + Math.random(), z: Math.random() - 0.5 }));
        });
      }
      safe("Ton", () => dim.playSound("random.levelup", player.location));
      safe("Anzeige", () =>
        flash(player, { rawtext: [{ translate: `${NS}.heal.done`, with: [String(healed)] }] })
      );
    });
  },
};

// --- Enterhaken -------------------------------------------------------------------
const pulling = new Map(); // player.id → { player, target, until }

export const grapplingHookComponent = {
  onUse(ev) {
    safe("Enterhaken", () => {
      const player = ev.source;
      if (!player?.isValid) return;
      const hit = safe("Ziel", () => player.getBlockFromViewDirection({ maxDistance: HOOK.range }));
      if (!hit) {
        safe("Anzeige", () => flash(player, { rawtext: [{ translate: `${NS}.hook.notarget` }] }));
        return;
      }
      if (!tryCooldown(player, `${NS}:hook`, HOOK.cooldown, ev.itemStack)) return;
      const target = v.add(hit.block.location, hit.faceLocation);
      pulling.set(player.id, { player, target, until: system.currentTick + Math.round(HOOK.maxSeconds * TPS) });
      grantNoFall(player, HOOK.maxSeconds + HOOK.noFallSeconds);
      safe("Ton", () => player.dimension.playSound("random.bow", player.location));
    });
  },
};

system.runInterval(() => {
  if (pulling.size === 0) return;
  const now = system.currentTick;
  for (const [id, e] of pulling) {
    safe("Enterhaken ziehen", () => {
      const p = e.player;
      if (!p.isValid || now >= e.until) return pulling.delete(id);
      const to = v.sub(e.target, v.add(p.location, { x: 0, y: 0.5, z: 0 }));
      const dist = v.len(to);
      if (dist < HOOK.arriveDistance) return pulling.delete(id);
      const d = v.mul(to, 1 / dist);
      const sp = Math.min(HOOK.speed, dist / 2);
      p.applyKnockback({ x: d.x * sp, z: d.z * sp }, d.y * sp + 0.08);
      if (now % 2 === 0) {
        for (let s = 1; s < Math.min(dist, 12); s += 2) {
          safe("Seil", () => p.dimension.spawnParticle("minecraft:white_smoke_particle", v.add(p.getHeadLocation(), v.mul(d, s))));
        }
      }
    });
  }
}, 1);

export function forgetExtras(playerId) {
  pulling.delete(playerId);
}
