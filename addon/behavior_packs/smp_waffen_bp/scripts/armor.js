// SMP Waffen – Schleim- und Axolotl-Rüstung, Krone, /r (Wunsch EinfachBlitz 13.12.2026).
// Schleim (alle vier Teile): beim Aufkommen zurückfedern (kein Fallschaden), Sprungkraft III (≈ 3 Blöcke), an Wänden hochklettern.
// Axolotl je Teil: Helm = Unterwasseratmung und klare Sicht (Meereskraft), Brustplatte = Schleichen + Springen unter Wasser schnell
// schwimmen, Hose = Regeneration nach Schaden, Schuhe = an Land ganz leicht langsamer, unter Wasser schneller (Delfinsgnade).

import {
  ButtonState, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, EquipmentSlot, InputButton, system, world,
} from "@minecraft/server";
import { AXOLOTL, NS, RANKS, SLIME, TPS } from "./config.js";
import { debug, noFallUntilTick, safe, v } from "./util.js";
import { hasRank } from "./ranks.js";
import { dayKey } from "./economy.js";
import { giveItem } from "./ui.js";

const SLOTS = { head: EquipmentSlot.Head, chest: EquipmentSlot.Chest, legs: EquipmentSlot.Legs, feet: EquipmentSlot.Feet };
const PIECES = { head: "helmet", chest: "chestplate", legs: "leggings", feet: "boots" };

export function worn(p) {
  const eq = p.getComponent?.("minecraft:equippable");
  const out = {};
  for (const [k, slot] of Object.entries(SLOTS)) out[k] = safe("Ausrüstung", () => eq?.getEquipment(slot)?.typeId) ?? "";
  return out;
}
const fullSet = (w, set) => Object.entries(PIECES).every(([slot, piece]) => w[slot] === `${NS}:${set}_${piece}`);
const effect = (p, id, ticks, amplifier = 0) => safe(`Effekt ${id}`, () => p.addEffect(id, ticks, { amplifier, showParticles: false }));

// --- Schleim ---------------------------------------------------------------------------------
const lastVy = new Map(); // player.id → senkrechte Geschwindigkeit beim letzten Durchlauf

function slimeTick(p) {
  noFallUntilTick(p.id, system.currentTick + 10);
  const vel = p.getVelocity();
  const prev = lastVy.get(p.id) ?? 0;
  lastVy.set(p.id, vel.y);
  if (p.isOnGround && prev < -SLIME.bounceMinSpeed && !p.isSneaking) {
    p.applyKnockback({ x: vel.x, z: vel.z }, -prev * SLIME.bounceFactor);
    safe("Schleim-Ton", () => p.dimension.playSound("mob.slime.big", p.location));
    lastVy.set(p.id, 0);
    return;
  }
  // Klettern: vorwärts gegen eine Wand
  const mv = safe("Eingabe", () => p.inputInfo.getMovementVector());
  if (!mv || mv.y <= 0.3) return;
  const d = v.flatDir(p);
  const l = p.location;
  for (const dy of [0.5, 1.5]) {
    const b = safe("Wand", () => p.dimension.getBlock({ x: l.x + d.x * 0.7, y: l.y + dy, z: l.z + d.z * 0.7 }));
    if (b && !b.isAir && !b.isLiquid) {
      p.applyKnockback({ x: 0, z: 0 }, SLIME.climbSpeed);
      return;
    }
  }
}

// --- Axolotl ---------------------------------------------------------------------------------
function axolotlDash(p) {
  if (!p.isInWater || !p.isSneaking) return;
  if (safe("Springen", () => p.inputInfo.getButtonState(InputButton.Jump)) !== ButtonState.Pressed) return;
  const d = p.getViewDirection();
  const s = AXOLOTL.swimDash;
  p.applyKnockback({ x: d.x * s, z: d.z * s }, d.y * s);
}

world.afterEvents.entityHurt.subscribe((ev) =>
  safe("Axolotl-Hose", () => {
    const p = ev.hurtEntity;
    if (p?.typeId !== "minecraft:player" || ev.damage <= 0) return;
    if (worn(p).legs !== `${NS}:axolotl_leggings`) return;
    effect(p, "regeneration", AXOLOTL.regenSeconds * TPS, AXOLOTL.regenAmplifier);
  })
);

// --- Schleife: Bewegung alle 2 Ticks, Effekte jede Sekunde ------------------------------------
let n = 0;
system.runInterval(() => {
  const second = n++ % 10 === 0;
  for (const p of world.getAllPlayers()) {
    safe("Rüstung", () => {
      const w = worn(p);
      const slime = fullSet(w, "slime");
      if (slime) slimeTick(p);
      else lastVy.delete(p.id);
      if (w.chest === `${NS}:axolotl_chestplate`) axolotlDash(p);
      if (!second) return;
      if (slime) effect(p, "jump_boost", 30, SLIME.jumpAmplifier);
      if (w.head === `${NS}:axolotl_helmet` && p.isInWater) effect(p, "conduit_power", 200);
      if (w.feet === `${NS}:axolotl_boots`) {
        if (p.isInWater) effect(p, "dolphins_grace", 30);
        else effect(p, "slowness", 30, AXOLOTL.bootsSlownessAmplifier);
      }
    });
  }
}, 2);

export function forgetArmor(playerId) {
  lastVy.delete(playerId);
}

// --- /r schleim, /r krone ---------------------------------------------------------------------
const R_ITEMS = {
  schleim: { rank: "schleim", items: Object.values(PIECES).map((piece) => `${NS}:slime_${piece}`), text: "Schleim-Rüstung" },
  krone: { rank: "mineblox", items: [RANKS.mineblox.item], text: "Krone" },
};
const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });

export function registerArmorCommands(registry) {
  registry.registerEnum(`${NS}:r_art`, Object.keys(R_ITEMS));
  registry.registerCommand(
    {
      name: `${NS}:r`,
      description: "Rang-Gegenstand holen: /r schleim (Schleim), /r krone (MineBlox) – einmal am Tag",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      mandatoryParameters: [{ name: `${NS}:r_art`, type: CustomCommandParamType.Enum }],
    },
    (origin, what) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      const R = R_ITEMS[what];
      if (!R) return fail("Unbekannt.");
      if (!hasRank(p, R.rank)) return fail(`Das geht nur mit dem Rang ${RANKS[R.rank].name} (/rang).`);
      system.run(() =>
        safe("/r", () => {
          const prop = `${NS}:r_${what}`;
          if (SLIME.rCommandOncePerDay && p.getDynamicProperty(prop) === dayKey()) return p.sendMessage("§cHeute schon abgeholt. Morgen wieder!");
          p.setDynamicProperty(prop, dayKey());
          for (const id of R.items) giveItem(p, id, 1);
          p.sendMessage(`§a${R.text} bekommen!`);
          debug(`/r ${what}`);
        })
      );
      return ok();
    }
  );
}
