#!/usr/bin/env node
// SMP Waffen – erzeugt alle Inhalts-JSON-Dateien aus scripts/config.js (Zahlen) und den Tabellen hier (Namen, Rezepte).
// Aufruf aus dem Projektordner:  node tools/gen.mjs
// Erzeugte Ordner werden vorher geleert: BP items/ recipes/ blocks/, RP attachables/ sowie die Textur-Listen und Sprachdateien.
// Texturen (PNG) erzeugt tools/textures.py.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as C from "../addon/behavior_packs/smp_waffen_bp/scripts/config.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BP = path.join(ROOT, "addon/behavior_packs/smp_waffen_bp");
const RP = path.join(ROOT, "addon/resource_packs/smp_waffen_rp");
const NS = C.NS;

const ITEM_FV = "1.26.60";
const BLOCK_FV = "1.26.60";
const RECIPE_FV = "1.20.10";
const ATTACHABLE_FV = "1.10.0";

// ---------------------------------------------------------------------------
// Namen (Deutsch zuerst)
const NAMES = {
  emerald_sword: ["Smaragd-Schwert", "Emerald Sword"],
  emerald_pickaxe: ["Smaragd-Spitzhacke", "Emerald Pickaxe"],
  emerald_axe: ["Smaragd-Axt", "Emerald Axe"],
  emerald_shovel: ["Smaragd-Schaufel", "Emerald Shovel"],
  emerald_hoe: ["Smaragd-Hacke", "Emerald Hoe"],
  emerald_helmet: ["Smaragd-Helm", "Emerald Helmet"],
  emerald_chestplate: ["Smaragd-Brustpanzer", "Emerald Chestplate"],
  emerald_leggings: ["Smaragd-Hose", "Emerald Leggings"],
  emerald_boots: ["Smaragd-Stiefel", "Emerald Boots"],
  ghost_stone: ["Geist-Stein", "Ghost Stone"],
  ghost_cobblestone: ["Geist-Bruchstein", "Ghost Cobblestone"],
  ghost_dirt: ["Geist-Erde", "Ghost Dirt"],
  ghost_oak_planks: ["Geist-Eichenbretter", "Ghost Oak Planks"],
  ghost_deepslate: ["Geist-Tiefenschiefer", "Ghost Deepslate"],
  ghost_stone_bricks: ["Geist-Steinziegel", "Ghost Stone Bricks"],
  poison_mace: ["Gift-Streitkolben", "Poison Mace"],
  ice_mace: ["Eis-Streitkolben", "Ice Mace"],
  fire_mace: ["Feuer-Streitkolben", "Fire Mace"],
  invisibility_mace: ["Unsichtbarkeits-Streitkolben", "Invisibility Mace"],
  wind_mace: ["Wind-Streitkolben", "Wind Mace"],
  flight_mace: ["Flug-Streitkolben", "Flight Mace"],
  arrow_mace: ["Pfeil-Streitkolben", "Arrow Mace"],
  water_mace: ["Wasser-Streitkolben", "Water Mace"],
  god_mace: ["Gottstreitkolben", "God Mace"],
  healing_staff: ["Heil-Stab", "Healing Staff"],
  grappling_hook: ["Enterhaken", "Grappling Hook"],
};

// Weitere Texte (Actionbar, Tooltip) – %s = Element
const TEXTS = {
  [`${NS}.god.selected`]: ["Gottstreitkolben: %s", "God Mace: %s"],
  [`${NS}.god.lore`]: ["§6Element: %s", "§6Element: %s"],
  [`${NS}.element.poison`]: ["Gift", "Poison"],
  [`${NS}.element.ice`]: ["Eis", "Ice"],
  [`${NS}.element.fire`]: ["Feuer", "Fire"],
  [`${NS}.element.invisibility`]: ["Unsichtbarkeit", "Invisibility"],
  [`${NS}.element.wind`]: ["Wind", "Wind"],
  [`${NS}.element.flight`]: ["Flug", "Flight"],
  [`${NS}.element.arrow`]: ["Pfeil", "Arrow"],
  [`${NS}.element.water`]: ["Wasser", "Water"],
  [`${NS}.zone.blocked`]: ["Schutzzone: hier keine Waffenfähigkeiten", "Safe zone: no weapon abilities here"],
  [`${NS}.heal.done`]: ["Heil-Stab: %s Mitspieler geheilt", "Healing Staff: healed %s players"],
  [`${NS}.hook.notarget`]: ["Enterhaken: kein Block in Reichweite", "Grappling Hook: no block in range"],
};

// Stufe 4: Heil-Stab und Enterhaken (Rezepte nach IDEE.md Abschnitt 5)
const EXTRA_ITEMS = {
  healing_staff: {
    component: "healing_staff",
    cooldown: () => C.HEAL.cooldown,
    category: "heal",
    pattern: ["MGM", " B "],
    key: { M: "minecraft:glistering_melon_slice", G: "minecraft:gold_ingot", B: "minecraft:blaze_rod" },
    unlock: "minecraft:glistering_melon_slice",
  },
  grappling_hook: {
    component: "grappling_hook",
    cooldown: () => C.HOOK.cooldown,
    category: "hook",
    pattern: [" I ", "ICI", "S S"],
    key: { I: "minecraft:iron_ingot", C: "minecraft:iron_chain", S: "minecraft:string" },
    unlock: "minecraft:iron_chain",
  },
};

// Gottstreitkolben: Rezeptbild (IDEE.md Abschnitt 3) – Reihenfolge der Liste im Uhrzeigersinn ab oben links, Mitte siehe config
const GOD_PATTERN = ["PIF", "WNU", "ALB"];
const GOD_KEY = { P: "poison", I: "ice", F: "fire", U: "invisibility", B: "wind", L: "flight", A: "arrow", W: "water" };

// Element-Streitkolben: formloses Rezept = 1 Streitkolben + Zutaten (IDEE.md Abschnitt 2)
const MACE_RECIPES = {
  poison: { "minecraft:spider_eye": 2, "minecraft:poisonous_potato": 1 },
  ice: { "minecraft:blue_ice": 2 },
  fire: { "minecraft:blaze_rod": 1, "minecraft:fire_charge": 1 },
  invisibility: { "minecraft:fermented_spider_eye": 1, "minecraft:golden_carrot": 1 },
  wind: { "minecraft:wind_charge": 4 },
  flight: { "minecraft:phantom_membrane": 2, "minecraft:feather": 2 },
  arrow: { "minecraft:bow": 1, "minecraft:arrow": 4 },
  water: { "minecraft:prismarine_shard": 4, "minecraft:nautilus_shell": 1 },
};

// ---------------------------------------------------------------------------
// Smaragd-Werkzeuge
const TOOL_DEF = {
  sword: {
    group: "minecraft:itemGroup.name.sword",
    enchantSlot: "sword",
    tags: ["minecraft:is_sword", "minecraft:is_tool", "minecraft:diamond_tier"],
    pattern: ["X", "X", "#"],
    digger: [
      { block: "minecraft:web", speed: 15 },
      { block: { tags: "q.any_tag('minecraft:is_sword_item_destructible')" }, speed: 2 },
    ],
  },
  pickaxe: {
    group: "minecraft:itemGroup.name.pickaxe",
    enchantSlot: "pickaxe",
    tags: ["minecraft:is_pickaxe", "minecraft:is_tool", "minecraft:diamond_tier"],
    pattern: ["XXX", " # ", " # "],
    digger: [{ block: { tags: "q.any_tag('minecraft:is_pickaxe_item_destructible')" }, speed: "MINING" }],
  },
  axe: {
    group: "minecraft:itemGroup.name.axe",
    enchantSlot: "axe",
    tags: ["minecraft:is_axe", "minecraft:is_tool", "minecraft:diamond_tier"],
    pattern: ["XX", "X#", " #"],
    digger: [{ block: { tags: "q.any_tag('minecraft:is_axe_item_destructible')" }, speed: "MINING" }],
    custom: { [`${NS}:arrow_rain`]: {} },
  },
  shovel: {
    group: "minecraft:itemGroup.name.shovel",
    enchantSlot: "shovel",
    tags: ["minecraft:is_shovel", "minecraft:is_tool", "minecraft:diamond_tier"],
    pattern: ["X", "#", "#"],
    digger: [{ block: { tags: "q.any_tag('minecraft:is_shovel_item_destructible')" }, speed: "MINING" }],
  },
  hoe: {
    group: "minecraft:itemGroup.name.hoe",
    enchantSlot: "hoe",
    tags: ["minecraft:is_hoe", "minecraft:is_tool", "minecraft:diamond_tier"],
    pattern: ["XX", " #", " #"],
    digger: [{ block: { tags: "q.any_tag('minecraft:is_hoe_item_destructible')" }, speed: "MINING" }],
  },
};

const ARMOR_DEF = {
  helmet: {
    slot: "slot.armor.head",
    group: "minecraft:itemGroup.name.helmet",
    enchantSlot: "armor_head",
    pattern: ["XXX", "X X"],
    geometry: "geometry.humanoid.armor.helmet",
    setup: "variable.helmet_layer_visible = 0.0;",
    layer: 1,
  },
  chestplate: {
    slot: "slot.armor.chest",
    group: "minecraft:itemGroup.name.chestplate",
    enchantSlot: "armor_torso",
    pattern: ["X X", "XXX", "XXX"],
    geometry: "geometry.humanoid.armor.chestplate",
    setup: "variable.chest_layer_visible = 0.0;",
    layer: 1,
  },
  leggings: {
    slot: "slot.armor.legs",
    group: "minecraft:itemGroup.name.leggings",
    enchantSlot: "armor_legs",
    pattern: ["XXX", "X X", "X X"],
    geometry: "geometry.humanoid.armor.leggings",
    setup: "variable.leg_layer_visible = 0.0;",
    layer: 2,
  },
  boots: {
    slot: "slot.armor.feet",
    group: "minecraft:itemGroup.name.boots",
    enchantSlot: "armor_feet",
    pattern: ["X X", "X X"],
    geometry: "geometry.humanoid.armor.boots",
    setup: "variable.boot_layer_visible = 0.0;",
    layer: 1,
  },
};

// Geist-Blöcke: Vanilla-Textur wird nur referenziert (Pfad im Vanilla-Pack), nicht kopiert.
// Abbauen: "hardness" = seconds_to_destroy; das passende Werkzeug über "minecraft:tags" (toolTag).
// item_specific_speeds bräuchte das Experiment "UpcomingFeatures" → nicht genutzt.
const GHOST_DEF = {
  ghost_stone: { base: "minecraft:stone", hardness: 1.5, resistance: 6, sound: "stone", map: "#707070",
    tex: { side: "textures/blocks/stone" }, toolTag: "minecraft:is_pickaxe_item_destructible" },
  ghost_cobblestone: { base: "minecraft:cobblestone", hardness: 2, resistance: 6, sound: "stone", map: "#7a7a7a",
    tex: { side: "textures/blocks/cobblestone" }, toolTag: "minecraft:is_pickaxe_item_destructible" },
  ghost_dirt: { base: "minecraft:dirt", hardness: 0.5, resistance: 0.5, sound: "gravel", map: "#866043",
    tex: { side: "textures/blocks/dirt" }, toolTag: "minecraft:is_shovel_item_destructible" },
  ghost_oak_planks: { base: "minecraft:oak_planks", hardness: 2, resistance: 3, sound: "wood", map: "#a2834f",
    tex: { side: "textures/blocks/planks_oak" }, toolTag: "minecraft:is_axe_item_destructible" },
  ghost_deepslate: { base: "minecraft:deepslate", hardness: 3, resistance: 6, sound: "deepslate", map: "#4d4d50",
    tex: { side: "textures/blocks/deepslate/deepslate", top: "textures/blocks/deepslate/deepslate_top" },
    toolTag: "minecraft:is_pickaxe_item_destructible" },
  ghost_stone_bricks: { base: "minecraft:stone_bricks", hardness: 1.5, resistance: 6, sound: "stone", map: "#7a7a7a",
    tex: { side: "textures/blocks/stonebrick" }, toolTag: "minecraft:is_pickaxe_item_destructible" },
};

// ---------------------------------------------------------------------------
const written = [];
function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + "\n");
  written.push(path.relative(ROOT, file));
}
function clearDir(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true });
}
const nameKey = (kind, id) => `${kind}.${NS}:${id}.name`;
const lang = { de: [], en: [] };
function addName(kind, id) {
  const [de, en] = NAMES[id];
  lang.de.push(`${nameKey(kind, id)}=${de}`);
  lang.en.push(`${nameKey(kind, id)}=${en}`);
}
const itemTextures = {};
const terrainTextures = {};
const blocksJson = { format_version: [1, 1, 0] };

function repairable(id, maxDur) {
  return {
    repair_items: [
      { items: ["minecraft:emerald"], repair_amount: Math.round(maxDur * C.EMERALD.repairAmountPerEmerald) },
      { items: [`${NS}:${id}`], repair_amount: "context.other->q.remaining_durability + 0.05 * context.other->q.max_durability" },
    ],
  };
}

function shapedRecipe(id, pattern, key, resultId, count = 1, unlockItem) {
  return {
    format_version: RECIPE_FV,
    "minecraft:recipe_shaped": {
      description: { identifier: `${NS}:${id}` },
      tags: ["crafting_table"],
      pattern,
      key: Object.fromEntries(Object.entries(key).map(([k, v]) => [k, { item: v }])),
      unlock: [{ item: unlockItem }],
      result: { item: resultId, count },
    },
  };
}

// ---------------------------------------------------------------------------
clearDir(path.join(BP, "items"));
clearDir(path.join(BP, "recipes"));
clearDir(path.join(BP, "blocks"));
clearDir(path.join(RP, "attachables"));

// Werkzeuge
for (const [tool, def] of Object.entries(TOOL_DEF)) {
  const id = `emerald_${tool}`;
  const cfg = C.EMERALD.tools[tool];
  const components = {
    "minecraft:icon": `${NS}_${id}`,
    "minecraft:display_name": { value: nameKey("item", id) },
    "minecraft:max_stack_size": 1,
    "minecraft:hand_equipped": true,
    "minecraft:durability": { max_durability: C.EMERALD.toolDurability },
    "minecraft:damage": { value: cfg.attackDamage - C.EMERALD.itemDamageOffset },
    "minecraft:enchantable": { slot: def.enchantSlot, value: C.EMERALD.enchantValue },
    "minecraft:repairable": repairable(id, C.EMERALD.toolDurability),
    "minecraft:digger": {
      use_efficiency: true,
      destroy_speeds: def.digger.map((d) => ({ ...d, speed: d.speed === "MINING" ? C.EMERALD.miningSpeed : d.speed })),
    },
    "minecraft:tags": { tags: def.tags },
    [`${NS}:tool`]: { kind: tool },
    ...(def.custom ?? {}),
  };
  if (tool === "axe") {
    components["minecraft:cooldown"] = {
      category: `${NS}:arrow_rain`,
      duration: C.ARROW_RAIN.cooldownSeconds,
      type: "use",
    };
  }
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: def.group } },
      components,
    },
  });
  writeJson(
    path.join(BP, "recipes", `${id}.json`),
    shapedRecipe(id, def.pattern, { X: "minecraft:emerald", "#": "minecraft:stick" }, `${NS}:${id}`, 1, "minecraft:emerald")
  );
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}

// Rüstung
for (const [piece, def] of Object.entries(ARMOR_DEF)) {
  const id = `emerald_${piece}`;
  const cfg = C.EMERALD.armor[piece];
  const maxDur = Math.round(cfg.diamondDurability * C.EMERALD.armorDurabilityFactor);
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: def.group } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": 1,
        "minecraft:wearable": { slot: def.slot, protection: cfg.protection },
        "minecraft:durability": { max_durability: maxDur },
        "minecraft:enchantable": { slot: def.enchantSlot, value: C.EMERALD.enchantValue },
        "minecraft:repairable": repairable(id, maxDur),
      },
    },
  });
  writeJson(
    path.join(BP, "recipes", `${id}.json`),
    shapedRecipe(id, def.pattern, { X: "minecraft:emerald" }, `${NS}:${id}`, 1, "minecraft:emerald")
  );
  writeJson(path.join(RP, "attachables", `${id}.json`), {
    format_version: ATTACHABLE_FV,
    "minecraft:attachable": {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: "armor", enchanted: "armor_enchanted" },
        textures: {
          default: `textures/models/armor/emerald_${def.layer}`,
          enchanted: "textures/misc/enchanted_actor_glint",
        },
        geometry: { default: def.geometry },
        scripts: { parent_setup: def.setup },
        render_controllers: ["controller.render.armor"],
      },
    },
  });
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}

// Geist-Blöcke
for (const [id, def] of Object.entries(GHOST_DEF)) {
  const sideKey = `${NS}_${id}`;
  const topKey = def.tex.top ? `${NS}_${id}_top` : sideKey;
  terrainTextures[sideKey] = { textures: def.tex.side };
  if (def.tex.top) terrainTextures[topKey] = { textures: def.tex.top };
  const mat = { texture: sideKey, render_method: "opaque" };
  writeJson(path.join(BP, "blocks", `${id}.json`), {
    format_version: BLOCK_FV,
    "minecraft:block": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "construction" } },
      components: {
        "minecraft:display_name": nameKey("tile", id),
        "minecraft:geometry": { identifier: "minecraft:geometry.full_block" }, // ab 1.21.80 Pflicht zu material_instances
        "minecraft:tags": [def.toolTag], // Werkzeug-Kennzeichnung (Form wie Vanilla-Blöcke; die alte "tag:…"-Form lehnt BDS ab)
        "minecraft:collision_box": false,
        "minecraft:destructible_by_mining": { seconds_to_destroy: def.hardness },
        "minecraft:destructible_by_explosion": { explosion_resistance: def.resistance },
        "minecraft:map_color": def.map,
        "minecraft:material_instances": def.tex.top
          ? { "*": mat, up: { ...mat, texture: topKey }, down: { ...mat, texture: topKey } }
          : { "*": mat },
      },
    },
  });
  writeJson(
    path.join(BP, "recipes", `${id}.json`),
    shapedRecipe(id, ["###", "#P#", "###"], { "#": def.base, P: C.GHOST.centerItem }, `${NS}:${id}`, C.GHOST.recipeCount, C.GHOST.centerItem)
  );
  blocksJson[`${NS}:${id}`] = { sound: def.sound };
  addName("tile", id);
}

// Element-Streitkolben
for (const el of C.ELEMENT_ORDER) {
  const id = `${el}_mace`;
  const cfg = C.ELEMENTS[el];
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: "minecraft:itemGroup.name.sword" } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": 1,
        "minecraft:hand_equipped": true,
        "minecraft:durability": { max_durability: C.MACE.durability },
        "minecraft:damage": { value: C.MACE.attackDamage - C.EMERALD.itemDamageOffset },
        "minecraft:enchantable": { slot: "sword", value: C.MACE.enchantValue },
        "minecraft:repairable": {
          repair_items: [
            { items: [C.MACE.repairItem], repair_amount: Math.round(C.MACE.durability * C.MACE.repairAmountPerItem) },
            { items: [`${NS}:${id}`], repair_amount: "context.other->q.remaining_durability + 0.05 * context.other->q.max_durability" },
          ],
        },
        "minecraft:cooldown": { category: `${NS}:${el}`, duration: cfg.cooldown, type: "use" },
        [`${NS}:element_mace`]: { element: el },
      },
    },
  });
  writeJson(path.join(BP, "recipes", `${id}.json`), {
    format_version: RECIPE_FV,
    "minecraft:recipe_shapeless": {
      description: { identifier: `${NS}:${id}` },
      tags: ["crafting_table"],
      // wie Vanilla: jede Zutat einzeln aufführen (kein "count")
      ingredients: [
        { item: "minecraft:mace" },
        ...Object.entries(MACE_RECIPES[el]).flatMap(([item, count]) => Array.from({ length: count }, () => ({ item }))),
      ],
      unlock: [{ item: "minecraft:mace" }],
      result: { item: `${NS}:${id}` },
    },
  });
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}

// Gottstreitkolben (unzerstörbar = ohne minecraft:durability)
{
  const id = "god_mace";
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: "minecraft:itemGroup.name.sword" } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": 1,
        "minecraft:hand_equipped": true,
        "minecraft:glint": true,
        "minecraft:rarity": "epic",
        "minecraft:fire_resistant": { value: true },
        "minecraft:damage": { value: Math.min(32767, C.GOD.damage - C.EMERALD.itemDamageOffset) },
        "minecraft:cooldown": { category: `${NS}:god`, duration: C.GOD.switchCooldownSeconds, type: "use" },
        [`${NS}:god_mace`]: {},
      },
    },
  });
  const key = Object.fromEntries(Object.entries(GOD_KEY).map(([k, el]) => [k, `${NS}:${el}_mace`]));
  key.N = C.GOD.centerItem;
  const recipe = shapedRecipe(id, GOD_PATTERN, key, `${NS}:${id}`, 1, C.GOD.centerItem);
  recipe["minecraft:recipe_shaped"].unlock = [{ item: C.GOD.centerItem }, ...C.ELEMENT_ORDER.map((el) => ({ item: `${NS}:${el}_mace` }))];
  writeJson(path.join(BP, "recipes", `${id}.json`), recipe);
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}
for (const [id, def] of Object.entries(EXTRA_ITEMS)) {
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: "minecraft:itemGroup.name.tools" } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": 1,
        "minecraft:hand_equipped": true,
        "minecraft:cooldown": { category: `${NS}:${def.category}`, duration: def.cooldown(), type: "use" },
        [`${NS}:${def.component}`]: {},
      },
    },
  });
  writeJson(path.join(BP, "recipes", `${id}.json`), shapedRecipe(id, def.pattern, def.key, `${NS}:${id}`, 1, def.unlock));
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}
for (const [k, [de, en]] of Object.entries(TEXTS)) {
  lang.de.push(`${k}=${de}`);
  lang.en.push(`${k}=${en}`);
}

// Resource-Pack-Listen
writeJson(path.join(RP, "textures/item_texture.json"), {
  resource_pack_name: "smp_waffen_rp",
  texture_name: "atlas.items",
  texture_data: itemTextures,
});
writeJson(path.join(RP, "textures/terrain_texture.json"), {
  resource_pack_name: "smp_waffen_rp",
  texture_name: "atlas.terrain",
  padding: 8,
  num_mip_levels: 4,
  texture_data: terrainTextures,
});
writeJson(path.join(RP, "blocks.json"), blocksJson);

// Sprachdateien (Pack-Namen bleiben im Manifest)
fs.writeFileSync(path.join(RP, "texts/de_DE.lang"), "## SMP Waffen – Deutsch (erzeugt von tools/gen.mjs)\n" + lang.de.join("\n") + "\n");
fs.writeFileSync(path.join(RP, "texts/en_US.lang"), "## SMP Waffen – English (generated by tools/gen.mjs)\n" + lang.en.join("\n") + "\n");
written.push("addon/resource_packs/smp_waffen_rp/texts/de_DE.lang", "addon/resource_packs/smp_waffen_rp/texts/en_US.lang");

console.log(`${written.length} Dateien geschrieben`);
