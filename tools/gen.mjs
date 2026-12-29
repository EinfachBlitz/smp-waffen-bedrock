#!/usr/bin/env node
// SMP Waffen – erzeugt alle Inhalts-JSON-Dateien aus scripts/config.js (Zahlen) und den Tabellen hier (Namen, Rezepte).
// Aufruf aus dem Projektordner:  node tools/gen.mjs
// Erzeugte Ordner werden vorher geleert: BP items/ recipes/ blocks/, RP attachables/ sowie die Textur-Listen und Sprachdateien.
// Texturen (PNG) erzeugt tools/textures.py.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as C from "../addon/behavior_packs/smp_waffen_bp/scripts/config.js";
import * as M from "./models.mjs";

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
  mineblox_portal: ["Mineblox-Portal", "Mineblox Portal"],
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
  dragon_sword: ["Drachen-Schwert", "Dragon Sword"],
  dragon_pickaxe: ["Drachen-Spitzhacke", "Dragon Pickaxe"],
  dragon_axe: ["Drachen-Axt", "Dragon Axe"],
  dragon_helmet: ["Drachen-Helm", "Dragon Helmet"],
  dragon_chestplate: ["Drachen-Brustplatte", "Dragon Chestplate"],
  dragon_leggings: ["Drachen-Hose", "Dragon Leggings"],
  dragon_boots: ["Drachen-Stiefel", "Dragon Boots"],
  dragon_ore: ["Drachenerz", "Dragon Ore"],
  dragon_scale: ["Drachenschuppe", "Dragon Scale"],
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
  [`${NS}.wings.out`]: ["Drachenflügel ausgefahren", "Dragon wings out"],
  [`${NS}.wings.in`]: ["Drachenflügel eingefahren", "Dragon wings in"],
};

// Stufe 4: Heil-Stab und Enterhaken (Rezepte nach)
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

// Gottstreitkolben: Rezeptbild () – Reihenfolge der Liste im Uhrzeigersinn ab oben links, Mitte siehe config
const GOD_PATTERN = ["PIF", "WNU", "ALB"];
const GOD_KEY = { P: "poison", I: "ice", F: "fire", U: "invisibility", B: "wind", L: "flight", A: "arrow", W: "water" };

// Element-Streitkolben: formloses Rezept = 1 Streitkolben + Zutaten ()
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
clearDir(path.join(BP, "features"));
clearDir(path.join(BP, "feature_rules"));
clearDir(path.join(BP, "loot_tables"));
clearDir(path.join(BP, "dimensions"));
clearDir(path.join(BP, "entities"));
clearDir(path.join(RP, "entity"));
clearDir(path.join(RP, "models"));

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

// Drachen-Ausrüstung (Wünsche EinfachBlitz): Rezept formlos = Smaragd-Teil + Drachenatem + Netherit-Barren
function dragonRecipe(id) {
  return {
    format_version: RECIPE_FV,
    "minecraft:recipe_shapeless": {
      description: { identifier: `${NS}:${id}` },
      tags: ["crafting_table"],
      ingredients: [{ item: `${NS}:${id.replace("dragon_", "emerald_")}` }, ...C.DRAGON.recipeExtras.map((item) => ({ item }))],
      unlock: [{ item: C.DRAGON.recipeExtras[0] }],
      result: { item: `${NS}:${id}` },
    },
  };
}
function dragonRepair(id, maxDur) {
  return {
    repair_items: [
      { items: ["minecraft:netherite_ingot"], repair_amount: Math.round(maxDur * 0.25) },
      { items: [`${NS}:${id}`], repair_amount: "context.other->q.remaining_durability + 0.05 * context.other->q.max_durability" },
    ],
  };
}
for (const tool of ["sword", "pickaxe", "axe"]) {
  const id = `dragon_${tool}`;
  const def = TOOL_DEF[tool];
  const components = {
    "minecraft:icon": `${NS}_${id}`,
    "minecraft:display_name": { value: nameKey("item", id) },
    "minecraft:max_stack_size": 1,
    "minecraft:hand_equipped": true,
    "minecraft:fire_resistant": { value: true },
    "minecraft:rarity": "epic",
    "minecraft:durability": { max_durability: C.DRAGON.toolDurability },
    "minecraft:damage": { value: C.DRAGON.tools[tool].attackDamage - C.EMERALD.itemDamageOffset },
    "minecraft:enchantable": { slot: def.enchantSlot, value: C.DRAGON.enchantValue },
    "minecraft:repairable": dragonRepair(id, C.DRAGON.toolDurability),
    "minecraft:digger": {
      use_efficiency: true,
      destroy_speeds: def.digger.map((d) => ({ ...d, speed: d.speed === "MINING" ? C.DRAGON.miningSpeed : d.speed })),
    },
    "minecraft:tags": { tags: def.tags.map((t) => (t === "minecraft:diamond_tier" ? "minecraft:netherite_tier" : t)) },
    [`${NS}:tool`]: { kind: tool },
    [`${NS}:dragon_tool`]: { kind: tool },
  };
  if (tool === "sword") {
    // nur Anzeige der Abklingzeit (Typ "use": Angreifen bleibt immer möglich)
    components["minecraft:cooldown"] = { category: `${NS}:dragon_sword`, duration: C.DRAGON.sword.cooldown, type: "use" };
  }
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: def.group } },
      components,
    },
  });
  writeJson(path.join(BP, "recipes", `${id}.json`), dragonRecipe(id));
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}
for (const [piece, def] of Object.entries(ARMOR_DEF)) {
  const id = `dragon_${piece}`;
  const cfg = C.DRAGON.armor[piece];
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: def.group } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": 1,
        "minecraft:fire_resistant": { value: true },
        "minecraft:rarity": "epic",
        "minecraft:wearable": { slot: def.slot, protection: cfg.protection },
        "minecraft:durability": { max_durability: cfg.durability },
        "minecraft:enchantable": { slot: def.enchantSlot, value: C.DRAGON.enchantValue },
        "minecraft:repairable": dragonRepair(id, cfg.durability),
      },
    },
  });
  writeJson(path.join(BP, "recipes", `${id}.json`), dragonRecipe(id));
  writeJson(path.join(RP, "attachables", `${id}.json`), {
    format_version: ATTACHABLE_FV,
    "minecraft:attachable": {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: "armor", enchanted: "armor_enchanted" },
        textures: {
          default: `textures/models/armor/dragon_${def.layer}`,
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

// Drachenerz (Block, Weltgenerierung, Beute) und Drachenschuppe
{
  const O = C.DRAGON_ORE;
  writeJson(path.join(BP, "blocks", "dragon_ore.json"), {
    format_version: BLOCK_FV,
    "minecraft:block": {
      description: { identifier: `${NS}:dragon_ore`, menu_category: { category: "nature", group: "minecraft:itemGroup.name.ore" } },
      components: {
        "minecraft:display_name": nameKey("tile", "dragon_ore"),
        "minecraft:geometry": { identifier: "minecraft:geometry.full_block" },
        "minecraft:tags": ["minecraft:is_pickaxe_item_destructible", "minecraft:diamond_tier_destructible"],
        "minecraft:destructible_by_mining": { seconds_to_destroy: O.hardness },
        "minecraft:destructible_by_explosion": { explosion_resistance: O.explosionResistance },
        "minecraft:map_color": "#7a1414",
        "minecraft:loot": "loot_tables/blocks/dragon_ore.json",
        "minecraft:material_instances": { "*": { texture: `${NS}_dragon_ore`, render_method: "opaque" } },
      },
    },
  });
  terrainTextures[`${NS}_dragon_ore`] = { textures: "textures/blocks/dragon_ore" };
  blocksJson[`${NS}:dragon_ore`] = { sound: "ancient_debris" };
  addName("tile", "dragon_ore");
  writeJson(path.join(BP, "loot_tables", "blocks", "dragon_ore.json"), {
    pools: [{
      rolls: 1,
      conditions: [{ condition: "match_tool", item_tags_any: ["minecraft:diamond_tier", "minecraft:netherite_tier"] }],
      entries: [{ type: "item", name: `${NS}:dragon_scale`, weight: 1 }],
    }],
  });
  writeJson(path.join(BP, "features", "dragon_ore_feature.json"), {
    format_version: "1.21.0",
    "minecraft:ore_feature": {
      description: { identifier: `${NS}:dragon_ore_feature` },
      count: O.veinSize,
      discard_chance_on_air_exposure: 1.0,
      replace_rules: [{ places_block: `${NS}:dragon_ore`, may_replace: Object.values(O.replace).flat() }],
    },
  });
  for (const [world, [y0, y1]] of Object.entries(O.y)) {
    writeJson(path.join(BP, "feature_rules", `dragon_ore_${world}.json`), {
      format_version: "1.21.0",
      "minecraft:feature_rules": {
        description: { identifier: `${NS}:dragon_ore_${world}`, places_feature: `${NS}:dragon_ore_feature` },
        conditions: {
          placement_pass: "underground_pass",
          "minecraft:biome_filter": [{ test: "has_biome_tag", operator: "==", value: world }],
        },
        distribution: {
          iterations: O.perChunk,
          x: { distribution: "uniform", extent: [0, 16] },
          y: { distribution: "uniform", extent: [y0, y1] },
          z: { distribution: "uniform", extent: [0, 16] },
        },
      },
    });
  }
  writeJson(path.join(BP, "items", "dragon_scale.json"), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:dragon_scale`, menu_category: { category: "items" } },
      components: {
        "minecraft:icon": `${NS}_dragon_scale`,
        "minecraft:display_name": { value: nameKey("item", "dragon_scale") },
        "minecraft:max_stack_size": 64,
        "minecraft:fire_resistant": { value: true },
        "minecraft:rarity": "rare",
      },
    },
  });
  itemTextures[`${NS}_dragon_scale`] = { textures: "textures/items/dragon_scale" };
  addName("item", "dragon_scale");
}

// Mineblox-Welt: eigene Dimension (nur "void" möglich, Boden erzeugt scripts/mineblox.js) und Portalblock
{
  const MB = C.MINEBLOX;
  writeJson(path.join(BP, "dimensions", "mineblox.json"), {
    format_version: "1.26.50",
    "minecraft:dimension": {
      description: { identifier: MB.dimension },
      components: {
        "minecraft:dimension_height": { min_y: MB.bedrockY, height_range: 384 },
        "minecraft:generation": { generator_type: "void" },
        "minecraft:default_biome": { biome: MB.biome },
        "minecraft:clouds": { height: 192 },
      },
    },
  });
  const id = "mineblox_portal";
  writeJson(path.join(BP, "blocks", `${id}.json`), {
    format_version: BLOCK_FV,
    "minecraft:block": {
      description: { identifier: MB.portal.block, menu_category: { category: "none" } },
      components: {
        "minecraft:display_name": nameKey("tile", id),
        "minecraft:geometry": { identifier: "minecraft:geometry.full_block" },
        "minecraft:collision_box": false,
        "minecraft:destructible_by_mining": false, // nur über den Rahmen (Ops) oder im Kreativmodus
        "minecraft:destructible_by_explosion": false,
        "minecraft:light_emission": 11,
        "minecraft:light_dampening": 0,
        "minecraft:map_color": "#6a2fd0",
        "minecraft:material_instances": { "*": { texture: `${NS}_${id}`, render_method: "blend" } },
      },
    },
  });
  terrainTextures[`${NS}_${id}`] = { textures: `textures/blocks/${id}` };
  blocksJson[MB.portal.block] = { sound: "glass" };
  addName("tile", id);
}

// ---------------------------------------------------------------------------------------------
// W3: Schleim- und Axolotl-Rüstung (Fähigkeiten in scripts/armor.js), Krone
const ARMOR_DE = { helmet: "Helm", chestplate: "Brustplatte", leggings: "Hose", boots: "Schuhe" };
const ARMOR_EN = { helmet: "Helmet", chestplate: "Chestplate", leggings: "Leggings", boots: "Boots" };
for (const [set, de, en, cfg] of [["slime", "Schleim", "Slime", C.SLIME], ["axolotl", "Axolotl", "Axolotl", C.AXOLOTL]]) {
  for (const [piece, def] of Object.entries(ARMOR_DEF)) {
    const id = `${set}_${piece}`;
    NAMES[id] = [`${de}-${ARMOR_DE[piece]}`, `${en} ${ARMOR_EN[piece]}`];
    writeJson(path.join(BP, "items", `${id}.json`), {
      format_version: ITEM_FV,
      "minecraft:item": {
        description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: def.group } },
        components: {
          "minecraft:icon": `${NS}_${id}`,
          "minecraft:display_name": { value: nameKey("item", id) },
          "minecraft:max_stack_size": 1,
          "minecraft:rarity": "rare",
          "minecraft:wearable": { slot: def.slot, protection: cfg.protection[piece] },
          "minecraft:durability": { max_durability: cfg.durability[piece] },
          "minecraft:enchantable": { slot: def.enchantSlot, value: 15 },
          "minecraft:repairable": { repair_items: [{ items: [set === "slime" ? "minecraft:slime_ball" : "minecraft:tropical_fish"], repair_amount: Math.round(cfg.durability[piece] * 0.25) }] },
        },
      },
    });
    writeJson(path.join(RP, "attachables", `${id}.json`), {
      format_version: ATTACHABLE_FV,
      "minecraft:attachable": {
        description: {
          identifier: `${NS}:${id}`,
          materials: { default: "armor", enchanted: "armor_enchanted" },
          textures: { default: `textures/models/armor/${set}_${def.layer}`, enchanted: "textures/misc/enchanted_actor_glint" },
          geometry: { default: def.geometry },
          scripts: { parent_setup: def.setup },
          render_controllers: ["controller.render.armor"],
        },
      },
    });
    itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
    addName("item", id);
  }
}

/** Kopf-Gegenstand mit eigenem Modell auf dem Kopf (Krone, Plushie) */
function headAttachable(id, texture, geoId) {
  writeJson(path.join(RP, "attachables", `${id}.json`), {
    format_version: ATTACHABLE_FV,
    "minecraft:attachable": {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: "armor", enchanted: "armor_enchanted" },
        textures: { default: texture, enchanted: "textures/misc/enchanted_actor_glint" },
        geometry: { default: geoId },
        render_controllers: ["controller.render.armor"],
      },
    },
  });
}
{
  const id = "crown";
  NAMES[id] = ["Krone", "Crown"];
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "equipment", group: "minecraft:itemGroup.name.helmet" } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": 1,
        "minecraft:rarity": "epic",
        "minecraft:glint": true,
        "minecraft:wearable": { slot: "slot.armor.head", protection: C.CROWN.protection },
      },
    },
  });
  writeJson(path.join(RP, "models", "entity", "crown.geo.json"), M.geometry("geometry.smpw.crown", M.CROWN_BOXES, { bone: "smpw_crown", pivot: [0, 24, 0], worn: true }));
  headAttachable(id, M.PALETTE_TEXTURE, "geometry.smpw.crown");
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
}

// ---------------------------------------------------------------------------------------------
// W6/W7: Plushies, Möbel, Autos als Wesen (platzieren mit dem Gegenstand, Abbauen per Schlag des Besitzers: scripts/placed.js)
const ENTITY_FV = "1.21.0";
const icons = []; // für tools/textures.py
function placedEntity(id, { family, families = [], size, components = {} }) {
  writeJson(path.join(BP, "entities", `${id}.json`), {
    format_version: ENTITY_FV,
    "minecraft:entity": {
      description: { identifier: `${NS}:${id}`, is_spawnable: false, is_summonable: true },
      components: {
        "minecraft:type_family": { family: ["smpw_placed", family, ...families, "inanimate"] },
        "minecraft:collision_box": { width: size[0], height: size[1] },
        "minecraft:health": { value: 1000, max: 1000 },
        "minecraft:damage_sensor": { triggers: [{ cause: "all", deals_damage: "no" }] },
        "minecraft:physics": {},
        "minecraft:pushable": { is_pushable: false, is_pushable_by_piston: false },
        "minecraft:knockback_resistance": { value: 1 },
        "minecraft:fire_immune": {},
        "minecraft:persistent": {},
        ...components,
      },
    },
  });
}
function clientEntity(id, texture, geoId) {
  writeJson(path.join(RP, "entity", `${id}.entity.json`), {
    format_version: "1.10.0",
    "minecraft:client_entity": {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: "entity_alphatest" },
        textures: { default: texture },
        geometry: { default: geoId },
        render_controllers: ["controller.render.default"],
      },
    },
  });
}
function placerItem(id, { stack = 16, extra = {}, placer = true } = {}) {
  writeJson(path.join(BP, "items", `${id}.json`), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:${id}`, menu_category: { category: "items" } },
      components: {
        "minecraft:icon": `${NS}_${id}`,
        "minecraft:display_name": { value: nameKey("item", id) },
        "minecraft:max_stack_size": stack,
        ...(placer ? { "minecraft:entity_placer": { entity: `${NS}:${id}` } } : {}),
        ...extra,
      },
    },
  });
  itemTextures[`${NS}_${id}`] = { textures: `textures/items/${id}` };
  addName("item", id);
  lang.de.push(`entity.${NS}:${id}.name=${NAMES[id][0]}`);
  lang.en.push(`entity.${NS}:${id}.name=${NAMES[id][1]}`);
}
const interactable = { "minecraft:interact": { interactions: [{ on_interact: { filters: { test: "is_family", subject: "other", value: "player" } }, swing: true }] } };
const seatsOf = (list) => list.map((p) => ({ position: p })); // ohne lock_rider_rotation: 0 hieße „Fahrer darf sich gar nicht drehen“ → Auto lenkt nicht

for (const f of M.FURNITURE) {
  NAMES[f.id] = [f.de, f.de];
  const maxY = Math.max(...f.boxes.map((b) => b.o[1] + b.s[1]));
  const size = [Math.min(1.5, 0.9 + ((f.width ?? 1) - 1) * 0.3), f.flat ? 0.1 : Math.max(0.3, Math.min(2, maxY / 16))];
  const comp = {};
  if (f.kind === "seat") comp["minecraft:rideable"] = { seat_count: f.seats.length, family_types: ["player"], pull_in_entities: false, seats: seatsOf(f.seats) };
  if (f.kind === "storage") comp["minecraft:inventory"] = { container_type: "minecart_chest", inventory_size: C.PLACED.storageSize };
  if (f.kind === "lamp" || f.kind === "bed") Object.assign(comp, interactable);
  placedEntity(f.id, { family: `smpw_${f.kind}`, families: f.light ? ["smpw_tall"] : [], size, components: comp });
  writeJson(path.join(RP, "models", "entity", `${f.id}.geo.json`), M.geometry(`geometry.smpw.${f.id}`, f.boxes));
  clientEntity(f.id, M.PALETTE_TEXTURE, `geometry.smpw.${f.id}`);
  placerItem(f.id);
  icons.push({ name: f.id, boxes: f.boxes });
}
for (const c of M.CARS) {
  NAMES[c.id] = [c.de, c.de];
  placedEntity(c.id, {
    family: "smpw_car",
    size: c.size,
    components: {
      "minecraft:rideable": { seat_count: c.seats.length, controlling_seat: 0, family_types: ["player"], pull_in_entities: false, seats: seatsOf(c.seats) },
      "minecraft:input_ground_controlled": {},
      "minecraft:movement": { value: C.PLACED.carSpeed },
      "minecraft:movement.basic": {},
      "minecraft:jump.static": {},
      "minecraft:variable_max_auto_step": { base_value: 1.0625, controlled_value: 1.0625, jump_prevented_value: 1.0625 },
    },
  });
  writeJson(path.join(RP, "models", "entity", `${c.id}.geo.json`), M.geometry(`geometry.smpw.${c.id}`, c.boxes));
  clientEntity(c.id, M.PALETTE_TEXTURE, `geometry.smpw.${c.id}`);
  placerItem(c.id, { stack: 1 });
  icons.push({ name: c.id, boxes: c.boxes, car: true });
}
for (const pl of M.PLUSHIES) {
  NAMES[pl.id] = [pl.de, pl.de];
  const tex = `textures/entity/plushies/${pl.id}`;
  placedEntity(pl.id, { family: "smpw_plushie", size: [0.5, 0.75] });
  writeJson(path.join(RP, "models", "entity", `${pl.id}.geo.json`), M.plushieGeometry(`geometry.smpw.${pl.id}`));
  writeJson(path.join(RP, "models", "entity", `${pl.id}.head.geo.json`), M.plushieGeometry(`geometry.smpw.${pl.id}.head`, { onHead: true }));
  clientEntity(pl.id, tex, `geometry.smpw.${pl.id}`);
  // Kein entity_placer: der verhindert das Anziehen. Hinstellen per Script (Schleichen + auf den Boden tippen, smpw:plushie)
  placerItem(pl.id, { stack: 1, placer: false, extra: { "minecraft:wearable": { slot: "slot.armor.head", protection: 0 }, "minecraft:rarity": "epic", [`${NS}:plushie`]: {} } });
  headAttachable(pl.id, tex, `geometry.smpw.${pl.id}.head`);
}
// ---------------------------------------------------------------------------------------------
// Raum-Update, Etappe 1 (Prototyp): Schiffsblöcke, unsichtbarer Träger, Anzeige-Wesen (Logik: scripts/ship.js)
clearDir(path.join(RP, "animations"));
{
  const block = (id, de, en, { components = {}, description = {}, permutations, recipe, count = 1, textures, sound = "metal" }) => {
    NAMES[id] = [de, en];
    writeJson(path.join(BP, "blocks", `${id}.json`), {
      format_version: BLOCK_FV,
      "minecraft:block": {
        description: { identifier: `${NS}:${id}`, menu_category: { category: "construction" }, ...description },
        components: {
          "minecraft:display_name": nameKey("tile", id),
          "minecraft:geometry": { identifier: "minecraft:geometry.full_block" },
          "minecraft:tags": ["minecraft:is_pickaxe_item_destructible"],
          "minecraft:destructible_by_mining": { seconds_to_destroy: 2 },
          "minecraft:destructible_by_explosion": { explosion_resistance: 6 },
          "minecraft:map_color": "#8a93a3",
          "minecraft:material_instances": textures,
          ...components,
        },
        ...(permutations ? { permutations } : {}),
      },
    });
    if (recipe) writeJson(path.join(BP, "recipes", `${id}.json`), shapedRecipe(id, recipe[0], recipe[1], `${NS}:${id}`, count, recipe[2] ?? "minecraft:iron_ingot"));
    terrainTextures[`${NS}_${id}`] = { textures: `textures/blocks/${id}` };
    blocksJson[`${NS}:${id}`] = { sound };
    addName("tile", id);
  };
  const tex = (name) => ({ texture: `${NS}_${name}`, render_method: "opaque" });
  block("hull_plate", "Raumrumpfplatte", "Hull Plate", {
    recipe: [["ISI", "SIS", "ISI"], { I: "minecraft:iron_ingot", S: "minecraft:smooth_stone" }], count: 8,
    textures: { "*": tex("hull_plate") },
  });
  block("control_core", "Steuerkern", "Control Core", {
    recipe: [["IRI", "RDR", "IRI"], { I: "minecraft:iron_ingot", R: "minecraft:redstone", D: "minecraft:diamond" }],
    textures: { "*": tex("control_core") },
    components: { "minecraft:light_emission": 7 },
  });
  // Etappe 2: Geräte (scripts/ship_power.js)
  block("energy_cell", "Energiespeicher", "Energy Cell", {
    recipe: [["IRI", "RCR", "IRI"], { I: "minecraft:iron_ingot", R: "minecraft:redstone", C: "minecraft:copper_block" }],
    textures: { "*": tex("energy_cell") },
  });
  block("solar_panel", "Solarzelle", "Solar Panel", {
    recipe: [["GGG", "LLL", "III"], { I: "minecraft:iron_ingot", G: "minecraft:glass", L: "minecraft:lapis_lazuli" }], count: 2,
    textures: { "*": tex("hull_plate"), up: tex("solar_panel") },
  });
  block("thruster", "Antrieb", "Thruster", {
    recipe: [["III", "IFI", "RRR"], { I: "minecraft:iron_ingot", F: "minecraft:furnace", R: "minecraft:redstone" }],
    textures: { "*": tex("thruster") },
  });
  terrainTextures[`${NS}_ship_lamp_on`] = { textures: "textures/blocks/ship_lamp_on" };
  block("ship_lamp", "Schiffslampe", "Ship Lamp", {
    recipe: [["IGI", "GSG", "IRI"], { I: "minecraft:iron_ingot", G: "minecraft:glass", S: "minecraft:glowstone", R: "minecraft:redstone" }], count: 4,
    textures: { "*": tex("ship_lamp") },
    description: { states: { [`${NS}:light`]: [0, 1, 2, 3] } },
    permutations: [1, 2, 3].map((n) => ({
      condition: `q.block_state('${NS}:light') == ${n}`,
      components: { "minecraft:light_emission": n * 5, "minecraft:material_instances": { "*": tex("ship_lamp_on") } },
    })),
  });
  block("ship_computer", "Bordcomputer", "Ship Computer", {
    recipe: [["III", "GDG", "IRI"], { I: "minecraft:iron_ingot", G: "minecraft:gold_ingot", D: "minecraft:diamond", R: "minecraft:redstone" }],
    textures: { "*": tex("ship_computer") },
    components: { "minecraft:light_emission": 4 },
  });
  // Etappe 3: Weltraum und Mond (scripts/space.js)
  for (const [id, height, biome] of [[C.SPACE.space, 384, C.SPACE.biome], [C.SPACE.moon, 256, C.SPACE.biome], [C.SPACE.creator, 256, C.SPACE.creatorBiome]]) {
    writeJson(path.join(BP, "dimensions", `${id.split(":")[1]}.json`), {
      format_version: "1.26.50",
      "minecraft:dimension": {
        description: { identifier: id },
        components: {
          "minecraft:dimension_height": { min_y: 0, height_range: height },
          "minecraft:generation": { generator_type: "void" },
          "minecraft:default_biome": { biome },
        },
      },
    });
  }
  const wood = { "minecraft:tags": ["minecraft:is_axe_item_destructible"], "minecraft:destructible_by_explosion": { explosion_resistance: 2 }, "minecraft:map_color": "#8f86b5" };
  block("moon_stone", "Mondstein", "Moon Stone", { textures: { "*": tex("moon_stone") }, sound: "stone", components: { "minecraft:destructible_by_mining": { seconds_to_destroy: 1.5 }, "minecraft:map_color": "#b9bcc6" } });
  terrainTextures[`${NS}_moon_log_top`] = { textures: "textures/blocks/moon_log_top" };
  block("moon_log", "Mondsteinholz", "Moonwood Log", { textures: { "*": tex("moon_log"), up: tex("moon_log_top"), down: tex("moon_log_top") }, sound: "wood", components: { ...wood, "minecraft:destructible_by_mining": { seconds_to_destroy: 2 } } });
  block("moon_planks", "Mondsteinholzbretter", "Moonwood Planks", { textures: { "*": tex("moon_planks") }, sound: "wood", components: wood,
    recipe: [["L"], { L: `${NS}:moon_log` }, `${NS}:moon_log`], count: 4 });
  block("moon_leaves", "Mondlaub", "Moonwood Leaves", { textures: { "*": { texture: `${NS}_moon_leaves`, render_method: "alpha_test" } }, sound: "grass",
    components: { "minecraft:tags": ["minecraft:is_hoe_item_destructible"], "minecraft:destructible_by_mining": { seconds_to_destroy: 0.3 }, "minecraft:light_dampening": 1, "minecraft:map_color": "#b7a5e8" } });
  block("rainbow_block", "Regenbogenblock", "Rainbow Block", { textures: { "*": tex("rainbow_block") }, sound: "stone", components: { "minecraft:light_emission": 8 } });
  writeJson(path.join(RP, "textures", "flipbook_textures.json"), [
    { flipbook_texture: "textures/blocks/rainbow_block", atlas_tile: `${NS}_rainbow_block`, ticks_per_frame: 10, blend_frames: true },
    { flipbook_texture: "textures/blocks/moon_water", atlas_tile: `${NS}_moon_water`, ticks_per_frame: 6, blend_frames: true },
  ]);
  writeJson(path.join(BP, "recipes", "rainbow_block.json"), {
    format_version: RECIPE_FV,
    "minecraft:recipe_furnace": { description: { identifier: `${NS}:rainbow_block` }, tags: ["furnace"], input: `${NS}:moon_log`, output: `${NS}:rainbow_block` },
  });
  writeJson(path.join(BP, "recipes", "moon_sticks.json"), shapedRecipe("moon_sticks", ["P", "P"], { P: `${NS}:moon_planks` }, "minecraft:stick", 4, `${NS}:moon_planks`));
  writeJson(path.join(BP, "recipes", "moon_table.json"), shapedRecipe("moon_table", ["PP", "PP"], { P: `${NS}:moon_planks` }, "minecraft:crafting_table", 1, `${NS}:moon_planks`));
  // Etappe 5: Mondwasser. Eigene Flüssigkeiten gibt es nicht: durchsichtiger Block, durch den man durchlaufen kann
  block("moon_water", "Mondwasser", "Moon Water", { textures: { "*": { texture: `${NS}_moon_water`, render_method: "blend" } }, sound: "glass",
    components: { "minecraft:collision_box": false, "minecraft:light_dampening": 1, "minecraft:light_emission": 3, "minecraft:destructible_by_mining": { seconds_to_destroy: 0.5 }, "minecraft:map_color": "#a9adb3" } });
  // Etappe 4: Laser und Schutzschild (scripts/ship_weapons.js)
  block("laser", "Laser", "Laser", {
    recipe: [["IRI", "GDG", "III"], { I: "minecraft:iron_ingot", R: "minecraft:redstone_block", G: "minecraft:glass", D: "minecraft:diamond" }],
    textures: { "*": tex("laser") },
  });
  const box = (origin, size, inst) => ({ origin, size, uv: Object.fromEntries(["north", "south", "east", "west", "up", "down"].map((f) => [f, { uv: [0, 0], uv_size: [16, 16], material_instance: f === "up" && inst ? inst : "*" }])) });
  for (const [name, cubes] of [["shield_generator", []], ["shield_generator_on", [box([-3, 8, -3], [6, 3, 6]), box([-1.5, 11, -1.5], [3, 5, 3], "top")]]]) {
    writeJson(path.join(RP, "models", "blocks", `${name}.geo.json`), {
      format_version: "1.21.0",
      "minecraft:geometry": [{
        description: { identifier: `geometry.smpw.${name}`, texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
        bones: [{ name: "gen", pivot: [0, 0, 0], cubes: [box([-8, 0, -8], [16, 8, 16], "top"), ...cubes] }],
      }],
    });
  }
  terrainTextures[`${NS}_shield_top`] = { textures: "textures/blocks/shield_top" };
  block("shield_generator", "Schutzschildgenerator", "Shield Generator", {
    recipe: [["GDG", "OEO"], { G: "minecraft:glass", D: "minecraft:diamond", O: "minecraft:obsidian", E: "minecraft:ender_pearl" }],
    textures: { "*": tex("shield_side"), top: tex("shield_top") },
    description: { states: { [`${NS}:light`]: [0, 1] } },
    components: {
      "minecraft:geometry": { identifier: "geometry.smpw.shield_generator" },
      "minecraft:collision_box": [{ origin: [-8, 0, -8], size: [16, 8, 16] }],
      "minecraft:selection_box": { origin: [-8, 0, -8], size: [16, 8, 16] },
      "minecraft:light_dampening": 0,
    },
    permutations: [{ condition: `q.block_state('${NS}:light') == 1`, components: { "minecraft:geometry": { identifier: "geometry.smpw.shield_generator_on" }, "minecraft:light_emission": 7 } }],
  });
  delete terrainTextures[`${NS}_shield_generator`]; // eigene Bilder für Seite und Oberseite
  terrainTextures[`${NS}_shield_side`] = { textures: "textures/blocks/shield_side" };
  NAMES.laser_remote = ["Zielgerät", "Laser Remote"];
  writeJson(path.join(BP, "items", "laser_remote.json"), {
    format_version: ITEM_FV,
    "minecraft:item": {
      description: { identifier: `${NS}:laser_remote`, menu_category: { category: "equipment" } },
      components: {
        "minecraft:icon": `${NS}_laser_remote`,
        "minecraft:display_name": { value: nameKey("item", "laser_remote") },
        "minecraft:max_stack_size": 1,
      },
    },
  });
  itemTextures[`${NS}_laser_remote`] = { textures: "textures/items/laser_remote" };
  addName("item", "laser_remote");
  writeJson(path.join(BP, "recipes", "laser_remote.json"), shapedRecipe("laser_remote", [" R ", "IGI", " I "], { R: "minecraft:redstone", I: "minecraft:iron_ingot", G: "minecraft:glass" }, `${NS}:laser_remote`, 1, "minecraft:iron_ingot"));
  writeJson(path.join(RP, "particles", "laser.json"), {
    format_version: "1.10.0",
    particle_effect: {
      description: { identifier: `${NS}:laser`, basic_render_parameters: { material: "particles_add", texture: "textures/particle/particles" } },
      components: {
        "minecraft:emitter_rate_instant": { num_particles: 1 },
        "minecraft:emitter_lifetime_once": { active_time: 0.05 },
        "minecraft:emitter_shape_point": {},
        "minecraft:particle_lifetime_expression": { max_lifetime: 0.3 },
        "minecraft:particle_initial_speed": 0,
        "minecraft:particle_motion_dynamic": {},
        "minecraft:particle_appearance_billboard": { size: ["variable.size", "variable.size"], facing_camera_mode: "lookat_xyz", uv: { texture_width: 128, texture_height: 128, uv: [56, 0], uv_size: [8, 8] } },
        "minecraft:particle_appearance_tinting": { color: ["variable.color.r", "variable.color.g", "variable.color.b", 1] },
      },
    },
  });
  const cube = (origin, size) => ({ origin, size, uv: Object.fromEntries(["north", "south", "east", "west", "up", "down"].map((f) => [f, { uv: [0, 0], uv_size: [16, 16] }])) });
  writeJson(path.join(RP, "models", "blocks", "pilot_seat.geo.json"), {
    format_version: "1.12.0",
    "minecraft:geometry": [{
      description: { identifier: "geometry.smpw.pilot_seat", texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
      bones: [{ name: "seat", pivot: [0, 0, 0], cubes: [
        cube([-6, 0, -6], [12, 6, 12]), // Sitzfläche
        cube([-6, 6, 4], [12, 10, 2]), // Lehne
        cube([-7, 6, -4], [1, 3, 8]), cube([6, 6, -4], [1, 3, 8]), // Armlehnen
      ] }],
    }],
  });
  const DIR = "minecraft:cardinal_direction";
  const facing = { // Vorderseite (Modell: Norden) zeigt zum Spieler, der den Block setzt
    description: { traits: { "minecraft:placement_direction": { enabled_states: [DIR], y_rotation_offset: 180 } } },
    permutations: Object.entries({ north: 0, west: 90, south: 180, east: 270 }).map(([d, y]) => ({
      condition: `q.block_state('${DIR}') == '${d}'`, components: { "minecraft:transformation": { rotation: [0, y, 0] } },
    })),
  };
  // Etappe 6: Kamera und Bildschirm (scripts/ship_screens.js)
  const model = (name, cubes) => writeJson(path.join(RP, "models", "blocks", `${name}.geo.json`), {
    format_version: "1.21.0",
    "minecraft:geometry": [{
      description: { identifier: `geometry.smpw.${name}`, texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
      bones: [{ name: "main", pivot: [0, 0, 0], cubes }],
    }],
  });
  const front = (origin, size) => {
    const c = box(origin, size);
    c.uv.north.material_instance = "front";
    return c;
  };
  model("ship_camera", [front([-3, 5, -5], [6, 6, 8]), box([-1.5, 6.5, 3], [3, 3, 3]), box([-3, 5, 6], [6, 6, 2])]);
  model("ship_screen", [front([-8, 0, 6], [16, 16, 2])]);
  terrainTextures[`${NS}_ship_camera_front`] = { textures: "textures/blocks/ship_camera_front" };
  block("ship_camera", "Überwachungskamera", "Security Camera", {
    ...facing,
    recipe: [["III", "GRI", "  I"], { I: "minecraft:iron_ingot", G: "minecraft:glass", R: "minecraft:redstone" }],
    textures: { "*": tex("hull_plate"), front: tex("ship_camera_front") },
    components: {
      "minecraft:geometry": { identifier: "geometry.smpw.ship_camera" },
      "minecraft:collision_box": [{ origin: [-3, 5, -5], size: [6, 6, 13] }],
      "minecraft:selection_box": { origin: [-3, 5, -5], size: [6, 6, 13] },
      "minecraft:light_dampening": 0,
    },
  });
  delete terrainTextures[`${NS}_ship_camera`]; // eigenes Bild nur für die Linse
  block("ship_screen", "Bildschirm", "Ship Screen", {
    ...facing,
    recipe: [["GGG", "GRG", "III"], { I: "minecraft:iron_ingot", G: "minecraft:glass", R: "minecraft:redstone" }], count: 25,
    textures: { "*": tex("shield_side"), front: tex("ship_screen") },
    components: {
      "minecraft:geometry": { identifier: "geometry.smpw.ship_screen" },
      "minecraft:collision_box": [{ origin: [-8, 0, 6], size: [16, 16, 2] }],
      "minecraft:selection_box": { origin: [-8, 0, 6], size: [16, 16, 2] },
      "minecraft:light_dampening": 0,
      "minecraft:light_emission": 5,
    },
  });
  writeJson(path.join(RP, "particles", "holo.json"), {
    format_version: "1.10.0",
    particle_effect: {
      description: { identifier: `${NS}:holo`, basic_render_parameters: { material: "particles_blend", texture: "textures/particle/particles" } },
      components: {
        "minecraft:emitter_rate_instant": { num_particles: 1 },
        "minecraft:emitter_lifetime_once": { active_time: 0.05 },
        "minecraft:emitter_shape_point": {},
        "minecraft:particle_lifetime_expression": { max_lifetime: 1.15 },
        "minecraft:particle_initial_speed": 0,
        "minecraft:particle_motion_dynamic": {},
        "minecraft:particle_appearance_billboard": { size: ["variable.size", "variable.size"], facing_camera_mode: "lookat_xyz", uv: { texture_width: 128, texture_height: 128, uv: [56, 0], uv_size: [8, 8] } },
        "minecraft:particle_appearance_tinting": { color: ["variable.color.r", "variable.color.g", "variable.color.b", 1] },
      },
    },
  });
  block("pilot_seat", "Pilotensitz", "Pilot Seat", {
    recipe: [["L  ", "LIL", "III"], { I: "minecraft:iron_ingot", L: "minecraft:leather" }],
    textures: { "*": { texture: `${NS}_pilot_seat`, render_method: "alpha_test" } },
    description: { traits: { "minecraft:placement_direction": { enabled_states: [DIR], y_rotation_offset: 180 } } },
    components: {
      "minecraft:geometry": { identifier: "geometry.smpw.pilot_seat" },
      "minecraft:collision_box": [{ origin: [-6, 0, -6], size: [12, 6, 12] }], // BDS 1.26.71 verlangt eine Liste (auf dem Testserver geprüft 26.12.)
      "minecraft:selection_box": { origin: [-7, 0, -6], size: [14, 16, 12] },
      "minecraft:light_dampening": 0,
    },
    permutations: Object.entries({ north: 0, west: 90, south: 180, east: 270 }).map(([d, y]) => ({
      condition: `q.block_state('${DIR}') == '${d}'`, components: { "minecraft:transformation": { rotation: [0, y, 0] } },
    })),
  });

  const R = C.SHIP.buildReach * 2 + 1; // Sitz und Block können an entgegengesetzten Enden sein
  const entity = (id, description, components, extra = {}) => writeJson(path.join(BP, "entities", `${id}.json`), {
    format_version: "1.21.90",
    "minecraft:entity": {
      description: { identifier: `${NS}:${id}`, is_spawnable: false, is_summonable: true, ...description },
      components: {
        "minecraft:type_family": { family: [`smpw_${id}`, "inanimate"] },
        "minecraft:health": { value: 1000, max: 1000 },
        "minecraft:damage_sensor": { triggers: [{ cause: "all", deals_damage: "no" }] },
        "minecraft:pushable": { is_pushable: false, is_pushable_by_piston: false },
        "minecraft:knockback_resistance": { value: 1 },
        "minecraft:fire_immune": {},
        "minecraft:persistent": {},
        ...components,
      },
      ...extra,
    },
  });
  // Tempo-Stufen: 0 = ohne Antrieb, sonst je Stufe schneller
  const speeds = Array.from({ length: C.POWER.levels + 1 }, (_, i) => Math.round((C.SHIP.speed + i * C.POWER.speedStep) * 100) / 100);
  const maxSpeed = speeds.at(-1);
  entity("ship_carrier", {}, {
    "minecraft:collision_box": { width: 0.9, height: 0.9 },
    "minecraft:physics": { has_gravity: false, has_collision: false }, // beim Start steckt der Träger im Sitzblock und würde herausgedrückt
    "minecraft:can_fly": {},
    "minecraft:movement": { value: C.SHIP.speed, max: maxSpeed },
    "minecraft:flying_speed": { value: C.SHIP.speed },
    "minecraft:movement.basic": {},
    "minecraft:input_air_controlled": { strafe_speed_modifier: 0.6, backwards_movement_modifier: 0.5 },
    "minecraft:body_rotation_always_follows_head": {},
    "minecraft:rideable": {
      seat_count: C.SHIP.maxBlocks + 2, // Pilot, Blöcke, Schild
      controlling_seat: 0,
      family_types: ["player", "smpw_ship_part"],
      pull_in_entities: false,
      // Sitz 0 = Pilot, danach alle Anzeige-Wesen am selben Punkt (sie verschieben nur ihr Bild)
      seats: [{ position: [0, 0.2, 0] }, ...Array.from({ length: C.SHIP.maxBlocks + 1 }, () => ({ position: [0, 0, 0], lock_rider_rotation: 0 }))],
    },
  }, {
    component_groups: { [`${NS}:flying`]: { "minecraft:physics": { has_gravity: false, has_collision: true } }, ...Object.fromEntries(speeds.map((v, i) => [
      `${NS}:speed_${i}`, { "minecraft:movement": { value: v, max: maxSpeed }, "minecraft:flying_speed": { value: v } }])) },
    events: { [`${NS}:fly`]: { add: { component_groups: [`${NS}:flying`] } }, ...Object.fromEntries(speeds.map((_, i) => [
      `${NS}:speed_${i}`, { remove: { component_groups: speeds.flatMap((_, j) => (j === i ? [] : [`${NS}:speed_${j}`])) }, add: { component_groups: [`${NS}:speed_${i}`] } }])) },
  });
  entity("ship_part", {
    properties: { [`${NS}:turn`]: { type: "int", range: [0, 3], default: 0, client_sync: true }, ...Object.fromEntries(["dx", "dy", "dz"].map((a) => [`${NS}:${a}`, { type: "int", range: [-R, R], default: 0, client_sync: true }])) },
  }, {
    "minecraft:collision_box": { width: 0.01, height: 0.01 },
    "minecraft:physics": { has_gravity: false, has_collision: false },
  });

  // Kugel aus Würfeln, nur Außenflächen; color(x, y, z) = Farbe der Palette (Lage 0–15), d = Durchmesser in Würfeln, u = Pixel je Würfel
  const sphere = (d, u, color, y0 = 0) => {
    const c = (d - 1) / 2, solid = (x, y, z) => (x - c) ** 2 + (y - c) ** 2 + (z - c) ** 2 <= (d / 2) ** 2;
    const cubes = [];
    for (let y = 0; y < d; y++) for (let z = 0; z < d; z++) for (let x = 0; x < d; x++) {
      if (!solid(x, y, z)) continue;
      const open = { north: !solid(x, y, z - 1), south: !solid(x, y, z + 1), up: !solid(x, y + 1, z), down: !solid(x, y - 1, z), east: !solid(x - 1, y, z) || !solid(x + 1, y, z) };
      open.west = open.east; // Seiten x+ und x− immer beide, damit kein Loch entsteht
      const faces = Object.keys(open).filter((f) => open[f]);
      if (faces.length) cubes.push({ origin: [(x - d / 2) * u, y0 + y * u, (z - d / 2) * u], size: [u, u, u], uv: Object.fromEntries(faces.map((f) => [f, M.swatch(color(...[x, y, z].map((n) => (n + 0.5) * (16 / d) - 0.5)))])) });
    }
    return cubes;
  };
  const planet = (id, radius, color) => {
    entity(id, {}, { "minecraft:collision_box": { width: radius * 2, height: radius * 2 }, "minecraft:physics": { has_gravity: false, has_collision: false } });
    writeJson(path.join(RP, "models", "entity", `${id}.geo.json`), {
      format_version: "1.12.0",
      "minecraft:geometry": [{
        description: { identifier: `geometry.smpw.${id}`, texture_width: 64, texture_height: 64, visible_bounds_width: radius * 2 + 2, visible_bounds_height: radius * 2 + 2, visible_bounds_offset: [0, radius, 0] },
        bones: [{ name: "ball", pivot: [0, radius * 16, 0], cubes: sphere(10, radius * 3.2, color) /* grob: 5 Planeten zugleich bremsen sonst das Gerät */ }],
      }],
    });
    clientEntity(id, M.PALETTE_TEXTURE, `geometry.smpw.${id}`);
  };
  // Schutzschild: Kugel mit Radius 2 Blöcke im Modell, vergrößert über smpw:size (Radius in Blöcken)
  entity("ship_shield", { properties: {
    [`${NS}:turn`]: { type: "int", range: [0, 3], default: 0, client_sync: true },
    [`${NS}:size`]: { type: "int", range: [0, 64], default: 0, client_sync: true },
    ...Object.fromEntries(["dx", "dy", "dz"].map((a) => [`${NS}:${a}`, { type: "int", range: [-R, R], default: 0, client_sync: true }])),
  } }, {
    "minecraft:type_family": { family: ["smpw_ship_part", "inanimate"] },
    "minecraft:collision_box": { width: 0.01, height: 0.01 },
    "minecraft:physics": { has_gravity: false, has_collision: false },
  });
  writeJson(path.join(RP, "models", "entity", "ship_shield.geo.json"), {
    format_version: "1.12.0",
    "minecraft:geometry": [{
      description: { identifier: "geometry.smpw.ship_shield", texture_width: 64, texture_height: 64, visible_bounds_width: 128, visible_bounds_height: 128, visible_bounds_offset: [0, 0, 0] },
      bones: [{ name: "base", pivot: [0, 0, 0] }, { name: "offset", parent: "base", pivot: [0, 0, 0] }, { name: "ball", parent: "offset", pivot: [0, 8, 0], cubes: sphere(10, 6.4, () => "white", 8 - 32) }],
    }],
  });
  writeJson(path.join(RP, "entity", "ship_shield.entity.json"), {
    format_version: "1.10.0",
    "minecraft:client_entity": {
      description: {
        identifier: `${NS}:ship_shield`,
        materials: { default: "entity_alphablend" },
        textures: { default: "textures/entity/ship_shield" },
        geometry: { default: "geometry.smpw.ship_shield" },
        animations: { place: `animation.${NS}.ship_shield.place` },
        scripts: { animate: ["place"] },
        render_controllers: ["controller.render.default"],
      },
    },
  });
  const wave = (x, y, z, s) => Math.sin(x * 0.55 + s) + Math.sin(z * 0.6 - s * 2) + Math.sin(y * 0.7 + x * 0.3 + s);
  planet("planet_earth", C.SPACE.earthRadius, (x, y, z) => (y < 2 || y > 13 ? "white" : wave(x, y, z, 1) > 0.55 ? (wave(z, x, y, 4) > 0.9 ? "beige" : "green") : "blue"));
  planet("planet_moon", C.SPACE.moonRadius, (x, y, z) => (wave(x * 1.6, y * 1.6, z * 1.6, 2) > 1.1 ? "grey" : "grey_light"));
  planet("planet_nether", C.SPACE.netherRadius, (x, y, z) => (wave(x, y, z, 5) > 0.9 ? "orange" : wave(z, y, x, 3) > 0.7 ? "red" : "dark_red"));
  planet("planet_end", C.SPACE.endRadius, (x, y, z) => (wave(x, y, z, 6) > 0.9 ? "purple" : "cream"));
  planet("planet_creator", C.SPACE.creatorRadius, (x, y, z) => (y > 6.5 && y < 8.5 ? "gold" : wave(x, y, z, 7) > 0.4 ? "teal" : "light_blue"));
  // Alien-Dorfbewohner im Mond-Dorf (scripts/moon_village.js)
  const alienBox = (origin, size, c, f = {}) => ({ origin, size, uv: Object.fromEntries(["north", "south", "east", "west", "up", "down"].map((s) => [s, M.swatch(f[s] ?? c)])) });
  entity("alien", { is_spawnable: true }, {
    "minecraft:type_family": { family: ["smpw_alien", "mob"] },
    "minecraft:collision_box": { width: 0.6, height: 1.9 },
    "minecraft:physics": {},
    "minecraft:pushable": { is_pushable: true, is_pushable_by_piston: true },
    "minecraft:movement": { value: 0.25 },
    "minecraft:movement.basic": {},
    "minecraft:jump.static": {},
    "minecraft:navigation.walk": { can_path_over_water: true, can_pass_doors: true, avoid_water: true },
    "minecraft:home": { restriction_radius: 24, restriction_type: "random_movement" },
    "minecraft:economy_trade_table": { display_name: `entity.${NS}:alien.name`, table: "trading/smpw_alien.json", new_screen: true, persist_trades: true },
    "minecraft:behavior.float": { priority: 0 },
    "minecraft:behavior.trade_with_player": { priority: 1 },
    "minecraft:behavior.look_at_trading_player": { priority: 2 },
    "minecraft:behavior.random_stroll": { priority: 6, speed_multiplier: 0.6 },
    "minecraft:behavior.look_at_player": { priority: 7, look_distance: 8, probability: 0.02 },
    "minecraft:behavior.random_look_around": { priority: 8 },
  });
  clearDir(path.join(BP, "trading"));
  const trade = (want, n, give, m) => ({ wants: [{ item: want, quantity: n }], gives: [{ item: give, quantity: m }], max_uses: 1000, reward_exp: false, trader_exp: 0 });
  const E = "minecraft:emerald";
  writeJson(path.join(BP, "trading", "smpw_alien.json"), { tiers: [{ trades: [
    trade(`${NS}:moon_stone`, 32, E, 1), trade(`${NS}:moon_log`, 16, E, 1),
    trade(E, 2, `${NS}:rainbow_block`, 4), trade(E, 3, `${NS}:solar_panel`, 2), trade(E, 6, `${NS}:energy_cell`, 1), trade(E, 12, `${NS}:laser`, 1),
  ] }] });
  writeJson(path.join(RP, "models", "entity", "alien.geo.json"), {
    format_version: "1.12.0",
    "minecraft:geometry": [{
      description: { identifier: "geometry.smpw.alien", texture_width: 64, texture_height: 64, visible_bounds_width: 2, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] },
      bones: [
        { name: "body", pivot: [0, 0, 0], cubes: [alienBox([-4, 9, -2.5], [8, 11, 5], "purple"), alienBox([-4, 3, -2.6], [8, 6, 5.2], "purple"), alienBox([-4.1, 11, -2.7], [8.2, 1.5, 5.4], "gold")] },
        { name: "arms", parent: "body", pivot: [0, 18, 0], cubes: [alienBox([-6.5, 13, -4], [2.5, 6, 5], "purple"), alienBox([4, 13, -4], [2.5, 6, 5], "purple"), alienBox([-6.5, 12.5, -6.5], [13, 3, 3], "lime")] },
        { name: "head", pivot: [0, 20, 0], cubes: [
          alienBox([-5, 20, -4.5], [10, 9, 9], "lime"),
          alienBox([-4, 23, -4.8], [3, 3.5, 0.4], "black"), alienBox([1, 23, -4.8], [3, 3.5, 0.4], "black"),
          alienBox([-1, 20.5, -6], [2, 3.5, 1.5], "green"),
          alienBox([-3.5, 29, -0.5], [1, 3, 1], "green"), alienBox([2.5, 29, -0.5], [1, 3, 1], "green"),
          alienBox([-4, 32, -1], [2, 2, 2], "yellow"), alienBox([2, 32, -1], [2, 2, 2], "yellow"),
        ] },
        { name: "leg0", pivot: [-2, 6, 0], cubes: [alienBox([-3.5, 0, -1.5], [3, 6, 3], "green")] },
        { name: "leg1", pivot: [2, 6, 0], cubes: [alienBox([0.5, 0, -1.5], [3, 6, 3], "green")] },
      ],
    }],
  });
  writeJson(path.join(RP, "animations", "alien.animation.json"), {
    format_version: "1.8.0",
    animations: { [`animation.${NS}.alien.move`]: { loop: true, bones: {
      head: { rotation: ["q.target_x_rotation", "q.target_y_rotation", 0] },
      leg0: { rotation: ["math.cos(q.modified_distance_moved * 60) * 40 * q.modified_move_speed", 0, 0] },
      leg1: { rotation: ["-math.cos(q.modified_distance_moved * 60) * 40 * q.modified_move_speed", 0, 0] },
    } } },
  });
  writeJson(path.join(RP, "entity", "alien.entity.json"), {
    format_version: "1.10.0",
    "minecraft:client_entity": {
      description: {
        identifier: `${NS}:alien`,
        materials: { default: "entity_alphatest" },
        textures: { default: M.PALETTE_TEXTURE },
        geometry: { default: "geometry.smpw.alien" },
        animations: { move: `animation.${NS}.alien.move` },
        scripts: { animate: ["move"] },
        render_controllers: ["controller.render.default"],
        spawn_egg: { base_color: "#8fd14a", overlay_color: "#7a3ec8" },
      },
    },
  });
  lang.de.push(`entity.${NS}:alien.name=Alien-Dorfbewohner`, `item.spawn_egg.entity.${NS}:alien.name=Alien-Dorfbewohner`);
  lang.en.push(`entity.${NS}:alien.name=Alien Villager`, `item.spawn_egg.entity.${NS}:alien.name=Alien Villager`);
  const empty = (id, bones) => writeJson(path.join(RP, "models", "entity", `${id}.geo.json`), {
    format_version: "1.12.0",
    "minecraft:geometry": [{
      description: { identifier: `geometry.smpw.${id}`, texture_width: 16, texture_height: 16, visible_bounds_width: R * 2, visible_bounds_height: R * 2, visible_bounds_offset: [0, 0, 0] },
      bones,
    }],
  });
  empty("ship_carrier", [{ name: "root", pivot: [0, 0, 0] }]);
  empty("ship_part", [{ name: "base", pivot: [0, 0, 0] }, { name: "offset", parent: "base", pivot: [0, 0, 0] }, { name: "rightItem", parent: "offset", pivot: [0, 0, 0] }]);
  clientEntity("ship_carrier", M.PALETTE_TEXTURE, "geometry.smpw.ship_carrier");
  writeJson(path.join(RP, "entity", "ship_part.entity.json"), {
    format_version: "1.10.0",
    "minecraft:client_entity": {
      description: {
        identifier: `${NS}:ship_part`,
        materials: { default: "entity_alphatest" },
        textures: { default: M.PALETTE_TEXTURE },
        geometry: { default: "geometry.smpw.ship_part" },
        animations: { place: `animation.${NS}.ship_part.place` },
        scripts: { animate: ["place"] },
        render_controllers: ["controller.render.default"],
      },
    },
  });
  // base hebt die Körperdrehung des Wesens auf und dreht nur in Vierteln (smpw:turn): So liegen alle Teile immer im selben Raster.
  // Modell-x läuft wie Welt-x (rechter Arm = −x), Modell-z umgekehrt.
  // SHIP_ITEM hebt auf, wie das Spiel einen Block in der Hand zeichnet: T(0,3/16,−5/16)·Rx(200)·Ry(225)·S(3/8) (Client 1.26.51 vermessen:
  // gist AlexProgrammerDE 6a08ba61…), Ziel: 1 Block groß, gerade, Mitte 8 Pixel über dem Wesen. Nur gerechnet, im Spiel zu prüfen.
  const SHIP_ITEM = (() => {
    const rad = Math.PI / 180, k = 8 / 3, [ax, ay] = [-20 * rad, 225 * rad], [ty, tz] = [3 / 16, -5 / 16];
    const y = ty * Math.cos(ax) - tz * Math.sin(ax), z = ty * Math.sin(ax) + tz * Math.cos(ax);
    const r = (n) => Math.round(n * 1000) / 1000;
    return { scale: r(k), rotation: [-20, 225, 0], position: [r(-k * z * Math.sin(ay) * 16), r((0.5 + k * y) * 16), r(-k * z * Math.cos(ay) * 16)] };
  })();
  writeJson(path.join(RP, "animations", "ship.animation.json"), {
    format_version: "1.8.0",
    animations: {
      [`animation.${NS}.ship_part.place`]: {
        loop: true,
        bones: {
          base: { rotation: [0, `q.property('${NS}:turn') * 90 - q.body_y_rotation`, 0] },
          offset: { position: [`q.property('${NS}:dx') * 16`, `q.property('${NS}:dy') * 16`, `-q.property('${NS}:dz') * 16`] },
          rightItem: SHIP_ITEM,
        },
      },
      [`animation.${NS}.ship_shield.place`]: {
        loop: true,
        bones: {
          base: { rotation: [0, `q.property('${NS}:turn') * 90 - q.body_y_rotation`, 0] },
          offset: { position: [`q.property('${NS}:dx') * 16`, `q.property('${NS}:dy') * 16`, `-q.property('${NS}:dz') * 16`] },
          ball: { scale: `q.property('${NS}:size') / 2` },
        },
      },
    },
  });
}
fs.mkdirSync(path.join(ROOT, "tools", "build"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "tools", "build", "icons.json"),
  JSON.stringify({ palette: M.PALETTE, icons, plushies: M.PLUSHIES.map((p) => p.id) }));

// Texte für Menüs/Meldungen der neuen Teile stehen direkt im Script (Deutsch).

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
