// SMP Waffen – Verhalten der Smaragd-Werkzeuge wie bei Vanilla:
// Haltbarkeit beim Abbauen, Axt entrindet, Schaufel macht Pfade, Hacke pflügt.
// Doppel-Schutz: Hat das Spiel den Block schon selbst umgewandelt, passiert hier nichts.

import { BlockPermutation } from "@minecraft/server";
import { damageMainhand, debug, safe } from "./util.js";
import { farMine } from "./dragon.js";
import { canBuildAt } from "./plotgrid.js";

const STRIP = {};
for (const w of ["oak", "spruce", "birch", "jungle", "acacia", "dark_oak", "mangrove", "cherry", "pale_oak"]) {
  STRIP[`minecraft:${w}_log`] = `minecraft:stripped_${w}_log`;
  STRIP[`minecraft:${w}_wood`] = `minecraft:stripped_${w}_wood`;
}
for (const w of ["crimson", "warped"]) {
  STRIP[`minecraft:${w}_stem`] = `minecraft:stripped_${w}_stem`;
  STRIP[`minecraft:${w}_hyphae`] = `minecraft:stripped_${w}_hyphae`;
}
STRIP["minecraft:bamboo_block"] = "minecraft:stripped_bamboo_block";

const PATH = new Set(["minecraft:grass_block", "minecraft:dirt", "minecraft:coarse_dirt", "minecraft:podzol", "minecraft:mycelium", "minecraft:dirt_with_roots"]);
const TILL = { "minecraft:grass_block": "minecraft:farmland", "minecraft:dirt": "minecraft:farmland", "minecraft:grass_path": "minecraft:farmland", "minecraft:coarse_dirt": "minecraft:dirt" };

export function isStrippable(typeId) {
  return typeId in STRIP;
}

function convert(block, newType, keepStates) {
  const states = {};
  for (const s of keepStates) {
    const val = safe("Blockzustand", () => block.permutation.getState(s));
    if (val !== undefined) states[s] = val;
  }
  block.setPermutation(BlockPermutation.resolve(newType, states));
}

function airAbove(block) {
  return safe("Block darüber", () => block.above()?.isAir) ?? false;
}

/** Custom Component smpw:tool – Parameter { kind: "sword"|"pickaxe"|"axe"|"shovel"|"hoe" } */
export const toolComponent = {
  // Spitzhacke + Drachenhelm: Tippen/Rechtsklick auf einen fernen Block baut ihn ab (Rest prüft farMine)
  onUse(ev, params) {
    if (params?.params?.kind !== "pickaxe" || ev.source?.typeId !== "minecraft:player") return;
    farMine(ev.source, ev.itemStack, "Benutzen");
  },

  onMineBlock(ev, params) {
    safe("Werkzeug abbauen", () => {
      if (ev.source?.typeId !== "minecraft:player" || !ev.itemStack) return;
      const kind = params?.params?.kind;
      // Schwerter verlieren beim Abbauen 2 (wie Vanilla), Werkzeuge 1
      const cost = kind === "sword" ? 2 : 1;
      const dur = ev.itemStack.getComponent("minecraft:durability");
      debug(`abbauen ${ev.itemStack.typeId} Block=${ev.minedBlockPermutation.type.id} Haltbarkeit vorher=${dur?.damage}`);
      damageMainhand(ev.source, cost, ev.itemStack.typeId);
    });
  },

  onUseOn(ev, params) {
    safe("Werkzeug benutzen", () => {
      const player = ev.source;
      if (player?.typeId !== "minecraft:player") return;
      const kind = params?.params?.kind;
      const block = ev.block;
      const before = ev.usedOnBlockPermutation?.type.id;
      const now = block.typeId;
      if (before !== now) return; // schon vom Spiel umgewandelt
      if (!canBuildAt(player, block.dimension, block.location)) return; // Plotwelt: fremdes Plot
      if (kind === "axe" && STRIP[now]) {
        convert(block, STRIP[now], ["pillar_axis"]);
        block.dimension.playSound("use.wood", block.center());
        damageMainhand(player, 1, ev.itemStack?.typeId);
      } else if (kind === "shovel" && PATH.has(now) && airAbove(block) && ev.blockFace === "Up") {
        convert(block, "minecraft:grass_path", []);
        block.dimension.playSound("use.grass", block.center());
        damageMainhand(player, 1, ev.itemStack?.typeId);
      } else if (kind === "hoe" && TILL[now] && airAbove(block) && ev.blockFace !== "Down") {
        convert(block, TILL[now], []);
        block.dimension.playSound("use.gravel", block.center());
        damageMainhand(player, 1, ev.itemStack?.typeId);
      }
    });
  },
};
