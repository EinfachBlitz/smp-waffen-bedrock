// SMP Waffen – /fly (EnderDrache und Owner, Antwort EinfachBlitz 4A): gesteuertes Fliegen für 10 Minuten, danach 5 Minuten Pause.
// Springen = hoch, Schleichen = runter, Laufen (WASD/Stick) = in Blickrichtung. Am Boden ohne Springen: normales Laufen.
// Nochmal /fly beendet den Flug vorzeitig. Zeiten als Uhrzeit (ms) am Spieler gespeichert → überstehen Neu-Einloggen.

import { ButtonState, InputButton, system, world } from "@minecraft/server";
import { FLY, NS, TPS } from "./config.js";
import { addHudLine } from "./hud.js";
import { canFly, setFlyHandler } from "./ranks.js";
import { grantNoFall, safe } from "./util.js";

const P_UNTIL = `${NS}:flyUntil`;
const P_READY = `${NS}:flyReady`;

const num = (p, prop) => (safe("Flug-Zeit", () => p.getDynamicProperty(prop)) ?? 0);
const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function stop(p) {
  p.setDynamicProperty(P_UNTIL, undefined);
  p.setDynamicProperty(P_READY, Date.now() + FLY.cooldownSeconds * 1000);
  safe("Sanfter Fall", () => p.addEffect("slow_falling", FLY.noFallSeconds * TPS, { amplifier: 0, showParticles: false }));
  grantNoFall(p, FLY.noFallSeconds);
}

setFlyHandler((p) => {
  const now = Date.now();
  if (num(p, P_UNTIL) > now) {
    stop(p);
    p.sendMessage("§dFlug beendet.");
    return;
  }
  const ready = num(p, P_READY);
  if (ready > now) {
    p.sendMessage(`§7Du kannst in ${mmss(ready - now)} wieder fliegen.`);
    return;
  }
  p.setDynamicProperty(P_UNTIL, now + FLY.seconds * 1000);
  p.sendMessage("§dDu kannst jetzt fliegen: Springen = hoch, Schleichen = runter. Nochmal /fly = landen.");
  safe("Ton", () => p.dimension.playSound("mob.enderdragon.flap", p.location));
});

system.runInterval(() => {
  const now = Date.now();
  for (const p of world.getAllPlayers()) {
    safe("Fliegen", () => {
      const until = num(p, P_UNTIL);
      if (!until) return;
      if (until <= now || !canFly(p)) {
        stop(p);
        p.sendMessage("§dDie Flugzeit ist um.");
        return;
      }
      grantNoFall(p, 2);
      const up = p.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed;
      const down = p.isSneaking;
      if (p.isOnGround && !up) return; // am Boden normal laufen
      if (p.isGliding || p.isInWater) return;
      const mv = p.inputInfo.getMovementVector(); // x = seitwärts, y = vorwärts
      const yaw = (p.getRotation().y * Math.PI) / 180;
      const fwd = { x: -Math.sin(yaw), z: Math.cos(yaw) };
      const left = { x: Math.cos(yaw), z: Math.sin(yaw) };
      const sx = (fwd.x * mv.y + left.x * mv.x) * FLY.speed;
      const sz = (fwd.z * mv.y + left.z * mv.x) * FLY.speed;
      const vy = up ? FLY.climb : down ? -FLY.climb : 0.08 * 0.98; // ohne Eingabe schweben (Schwerkraft ausgleichen)
      p.applyKnockback({ x: sx, z: sz }, vy);
    });
  }
}, 1);

// Restzeit bzw. Pause über der Schnellleiste
addHudLine((p) => {
  const now = Date.now();
  const until = num(p, P_UNTIL);
  if (until > now) return `§d✈ Fliegen: ${mmss(until - now)}`;
  const ready = num(p, P_READY);
  if (ready > now && canFly(p) && ready - now > (FLY.cooldownSeconds - 10) * 1000) return `§7✈ Pause: ${mmss(ready - now)}`;
  return undefined;
});
