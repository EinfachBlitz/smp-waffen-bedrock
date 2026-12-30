// SMP Waffen – Marktpreise in Mine (Wunsch EinfachBlitz 13.12.2026: „alle Items mit realistisch geschätztem Preis“).
// Kaufen und Verkaufen zum selben (vollen) Preis. Schätzung: Rohstoffwert (Erz/Barren) × Menge im Rezept,
// sonst Regeln nach Namensteilen, sonst Standard (Block 3, Gegenstand 10). Einzelpreise unten überschreiben alles.
// Nicht im Markt: Admin-/Technik-Blöcke, Spawn-Eier, Einzelstücke und Belohnungen (Plushies, Krone, Rang-/Code-Rüstungen).

export const EXCLUDE = [
  /command_block/, /structure_(block|void)/, /jigsaw/, /barrier/, /light_block/, /border_block/, /^minecraft:(allow|deny)$/,
  /bedrock/, /spawn_egg/, /debug/, /reinforced_deepslate/, /end_portal/, /end_gateway/, /^minecraft:portal$/, /moving_block/,
  /piston_arm/, /info_update/, /unknown/, /client_request/, /camera/, /agent/, /npc/, /chalkboard/, /compound/, /^minecraft:element_/,
  /hard_.*glass/, /glow_stick/, /sparkler/, /balloon/, /medicine/, /ice_bomb/, /bleach/, /lab_table/, /material_reducer/,
  /chemistry/, /underwater_torch/, /colored_torch/, /trial_spawner/, /mob_spawner/, /^minecraft:spawner$/, /vault/,
  /budding_amethyst/, /petrified/, /infested/, /frosted_ice/, /^minecraft:(fire|soul_fire|water|lava|flowing_water|flowing_lava|air)$/,
  /knowledge_book/, /dragon_egg/, /end_portal_frame/, /farmland/, /^minecraft:(reeds|pumpkin_stem|melon_stem|cocoa|tripwire|redstone_wire)$/,
  /_wall_(sign|banner|torch)$/, /double_slab/, /^minecraft:item\./, /lit_/, /unlit_/, /powered_(comparator|repeater)$/,
  /^smpw:(plushie_|crown|slime_|axolotl_|mineblox_portal)/,
];

// Grundpreise der Rohstoffe (auch für Rezept-Schätzung)
const MAT = {
  wooden: 1, wood: 1, stone: 1, leather: 5, chainmail: 15, copper: 5, iron: 15, golden: 20, gold: 20, diamond: 100,
  netherite: 1900, emerald: 40,
};
const TOOL = { sword: 2, pickaxe: 3, axe: 3, shovel: 1, hoe: 2, helmet: 5, chestplate: 8, leggings: 7, boots: 4, horse_armor: 7 };

const FIXED = {
  // Rohstoffe
  "minecraft:coal": 5, "minecraft:charcoal": 4, "minecraft:raw_iron": 12, "minecraft:iron_ingot": 15, "minecraft:iron_nugget": 2,
  "minecraft:raw_gold": 16, "minecraft:gold_ingot": 20, "minecraft:gold_nugget": 2, "minecraft:raw_copper": 4, "minecraft:copper_ingot": 5,
  "minecraft:redstone": 4, "minecraft:lapis_lazuli": 6, "minecraft:quartz": 6, "minecraft:emerald": 40, "minecraft:diamond": 100,
  "minecraft:netherite_scrap": 450, "minecraft:netherite_ingot": 1900, "minecraft:ancient_debris": 450, "minecraft:amethyst_shard": 10,
  "minecraft:stick": 1, "minecraft:string": 2, "minecraft:feather": 2, "minecraft:leather": 5, "minecraft:flint": 2, "minecraft:clay_ball": 1,
  "minecraft:brick": 2, "minecraft:glowstone_dust": 4, "minecraft:gunpowder": 5, "minecraft:bone": 2, "minecraft:bone_meal": 1,
  "minecraft:slime_ball": 10, "minecraft:ender_pearl": 15, "minecraft:ender_eye": 40, "minecraft:blaze_rod": 20, "minecraft:blaze_powder": 10,
  "minecraft:ghast_tear": 50, "minecraft:magma_cream": 15, "minecraft:phantom_membrane": 25, "minecraft:rabbit_hide": 3,
  "minecraft:rabbit_foot": 30, "minecraft:spider_eye": 4, "minecraft:fermented_spider_eye": 8, "minecraft:prismarine_shard": 5,
  "minecraft:prismarine_crystals": 6, "minecraft:nautilus_shell": 50, "minecraft:heart_of_the_sea": 1000, "minecraft:shulker_shell": 200,
  "minecraft:dragon_breath": 50, "minecraft:nether_star": 5000, "minecraft:echo_shard": 100, "minecraft:breeze_rod": 50,
  "minecraft:wind_charge": 10, "minecraft:heavy_core": 3000, "minecraft:honeycomb": 5, "minecraft:honey_bottle": 8, "minecraft:ink_sac": 3,
  "minecraft:glow_ink_sac": 8, "minecraft:paper": 2, "minecraft:book": 8, "minecraft:sugar": 1, "minecraft:egg": 1, "minecraft:wheat": 1,
  "minecraft:experience_bottle": 20, "minecraft:armadillo_scute": 20, "minecraft:turtle_scute": 30, "minecraft:resin_clump": 5,
  // Werkzeuge, Ausrüstung, Besonderes
  "minecraft:elytra": 8000, "minecraft:totem_of_undying": 3000, "minecraft:trident": 2000, "minecraft:mace": 5000, "minecraft:shield": 30,
  "minecraft:bow": 10, "minecraft:crossbow": 20, "minecraft:arrow": 1, "minecraft:spectral_arrow": 3, "minecraft:tipped_arrow": 5,
  "minecraft:fishing_rod": 6, "minecraft:flint_and_steel": 18, "minecraft:shears": 30, "minecraft:bucket": 45, "minecraft:water_bucket": 46,
  "minecraft:lava_bucket": 50, "minecraft:milk_bucket": 46, "minecraft:powder_snow_bucket": 46, "minecraft:compass": 60, "minecraft:clock": 80,
  "minecraft:recovery_compass": 500, "minecraft:spyglass": 50, "minecraft:map": 20, "minecraft:empty_map": 20, "minecraft:lead": 15,
  "minecraft:name_tag": 50, "minecraft:saddle": 100, "minecraft:turtle_helmet": 150, "minecraft:wolf_armor": 120, "minecraft:brush": 20,
  "minecraft:goat_horn": 100, "minecraft:enchanted_book": 100, "minecraft:writable_book": 12, "minecraft:firework_rocket": 3,
  "minecraft:trial_key": 100, "minecraft:ominous_trial_key": 500, "minecraft:ominous_bottle": 200, "minecraft:bundle": 10,
  "minecraft:netherite_upgrade_smithing_template": 2000, "minecraft:end_crystal": 400, "minecraft:carrot_on_a_stick": 8,
  "minecraft:warped_fungus_on_a_stick": 10, "minecraft:potion": 30, "minecraft:splash_potion": 40, "minecraft:lingering_potion": 60,
  "minecraft:glass_bottle": 2,
  // Essen
  "minecraft:apple": 5, "minecraft:golden_apple": 200, "minecraft:enchanted_golden_apple": 5000, "minecraft:golden_carrot": 25,
  "minecraft:bread": 4, "minecraft:cake": 30, "minecraft:cookie": 2, "minecraft:pumpkin_pie": 8, "minecraft:carrot": 2, "minecraft:potato": 2,
  "minecraft:baked_potato": 3, "minecraft:poisonous_potato": 1, "minecraft:beetroot": 2, "minecraft:melon_slice": 1, "minecraft:sweet_berries": 1,
  "minecraft:glow_berries": 2, "minecraft:chorus_fruit": 5, "minecraft:rotten_flesh": 1, "minecraft:mushroom_stew": 6, "minecraft:rabbit_stew": 12,
  "minecraft:beetroot_soup": 8, "minecraft:suspicious_stew": 10, "minecraft:honey_block": 32, "minecraft:dried_kelp": 1,
  // Blöcke mit eigenem Wert
  "minecraft:beacon": 6000, "minecraft:conduit": 2000, "minecraft:enchanting_table": 500, "minecraft:anvil": 450, "minecraft:brewing_stand": 40,
  "minecraft:respawn_anchor": 600, "minecraft:lodestone": 1950, "minecraft:jukebox": 110, "minecraft:note_block": 15, "minecraft:bookshelf": 30,
  "minecraft:chiseled_bookshelf": 20, "minecraft:ender_chest": 400, "minecraft:shulker_box": 500, "minecraft:undyed_shulker_box": 500,
  "minecraft:chest": 8, "minecraft:barrel": 7, "minecraft:crafting_table": 4, "minecraft:furnace": 8, "minecraft:blast_furnace": 90,
  "minecraft:smoker": 12, "minecraft:hopper": 80, "minecraft:dropper": 10, "minecraft:dispenser": 20, "minecraft:observer": 15,
  "minecraft:piston": 25, "minecraft:sticky_piston": 35, "minecraft:tnt": 30, "minecraft:obsidian": 20, "minecraft:crying_obsidian": 30,
  "minecraft:glowstone": 16, "minecraft:sea_lantern": 40, "minecraft:end_rod": 25, "minecraft:lantern": 12, "minecraft:soul_lantern": 12,
  "minecraft:torch": 1, "minecraft:soul_torch": 1, "minecraft:rail": 6, "minecraft:powered_rail": 40, "minecraft:detector_rail": 20,
  "minecraft:activator_rail": 20, "minecraft:minecart": 75, "minecraft:sponge": 100, "minecraft:wet_sponge": 100, "minecraft:slime": 90,
  "minecraft:scaffolding": 2, "minecraft:ladder": 1, "minecraft:cobweb": 10, "minecraft:spawner_minecart": 0, "minecraft:dragon_head": 3000,
  "minecraft:wither_skeleton_skull": 500, "minecraft:skeleton_skull": 100, "minecraft:zombie_head": 100, "minecraft:creeper_head": 150,
  "minecraft:piglin_head": 150, "minecraft:player_head": 100, "minecraft:cauldron": 105, "minecraft:grindstone": 20, "minecraft:stonecutter_block": 20,
  "minecraft:loom": 6, "minecraft:cartography_table": 8, "minecraft:fletching_table": 8, "minecraft:smithing_table": 35, "minecraft:lectern": 40,
  "minecraft:composter": 4, "minecraft:bell": 300, "minecraft:target": 10, "minecraft:daylight_detector": 25, "minecraft:crafter": 120,
  "minecraft:copper_bulb": 30, "minecraft:trapped_chest": 12, "minecraft:tinted_glass": 40, "minecraft:calibrated_sculk_sensor": 80,
  "minecraft:sculk_sensor": 50, "minecraft:sculk_shrieker": 100, "minecraft:sculk_catalyst": 150, "minecraft:recovery_compass_block": 0,
  "minecraft:iron_block": 135, "minecraft:gold_block": 180, "minecraft:diamond_block": 900, "minecraft:emerald_block": 360,
  "minecraft:coal_block": 45, "minecraft:redstone_block": 36, "minecraft:lapis_block": 54, "minecraft:copper_block": 45,
  "minecraft:netherite_block": 17100, "minecraft:raw_iron_block": 108, "minecraft:raw_gold_block": 144, "minecraft:raw_copper_block": 36,
  "minecraft:quartz_block": 24, "minecraft:amethyst_block": 40, "minecraft:bone_block": 18, "minecraft:hay_block": 9, "minecraft:melon_block": 9,
  // eigene Gegenstände (SMP Waffen)
  "smpw:god_mace": 1_000_000, "smpw:dragon_scale": 2000, "smpw:dragon_ore": 2000, "smpw:healing_staff": 500, "smpw:grappling_hook": 300,
};

const RULES = [
  [/(diamond|emerald|lapis|redstone|coal|quartz|copper|iron|gold)_ore$/, (m) => ({ diamond: 100, emerald: 40, lapis: 20, redstone: 15, coal: 5, quartz: 6, copper: 8, iron: 12, gold: 16 })[m[1]]],
  [/^smpw:dragon_/, () => 20_000],
  [/^smpw:\w+_mace$/, () => 6000],
  [/^smpw:emerald_(\w+)$/, (m) => MAT.emerald * (TOOL[m[1]] ?? 2)],
  [/^smpw:ghost_/, () => 10],
  [/^smpw:car_(polizei|feuerwehr|krankenwagen|taxi|eiswagen|rennwagen)$/, () => 12_000],
  [/^smpw:car_kart$/, () => 2500],
  [/^smpw:car_(minibus|transporter|pickup|suv|gelaendewagen)_/, () => 8000],
  [/^smpw:car_sportwagen_/, () => 15_000],
  [/^smpw:car_/, () => 5000],
  [/^smpw:f_(sofa3|bett_doppel|etagenbett|kleiderschrank|vitrine|kuehlschrank)/, () => 300],
  [/^smpw:f_(sofa|bett|sessel|ohrensessel|buecherregal|esstisch|schreibtisch|fernseher|kuechenschrank)/, () => 180],
  [/^smpw:f_/, () => 80],
  // Werkzeuge und Rüstungen aus Materialpreis × Menge
  [/^minecraft:(wooden|stone|leather|chainmail|copper|iron|golden|diamond|netherite)_(sword|pickaxe|axe|shovel|hoe|helmet|chestplate|leggings|boots|horse_armor)$/,
    (m) => (m[1] === "netherite" ? MAT.diamond * TOOL[m[2]] + MAT.netherite : MAT[m[1]] * TOOL[m[2]]) + 1],
  [/music_disc|disc_fragment/, (m) => (m[0] === "disc_fragment" ? 40 : 300)],
  [/smithing_template/, () => 200],
  [/pottery_sherd/, () => 30],
  [/banner_pattern/, () => 20],
  [/(cooked_|steak)/, () => 6],
  [/^minecraft:(beef|porkchop|chicken|mutton|rabbit|cod|salmon|tropical_fish|pufferfish)$/, () => 3],
  [/_(bucket)$/, () => 60],
  [/(boat|raft)$/, () => 8],
  [/_bed$/, () => 15],
  [/(shulker_box)$/, () => 520],
  [/_(dye)$/, () => 2],
  [/_(sapling|propagule)$|^minecraft:(seeds|wheat_seeds|pumpkin_seeds|melon_seeds|beetroot_seeds|torchflower_seeds|pitcher_pod)$/, () => 2],
  [/_(log|wood|stem|hyphae)$/, () => 4],
  [/_planks$/, () => 1],
  [/_(stairs|slab|wall|fence|fence_gate|door|trapdoor|button|pressure_plate|sign|hanging_sign|carpet)$/, () => 2],
  [/(concrete_powder|concrete|terracotta|wool|glass_pane|glass|candle)$/, () => 3],
  [/(copper|cut_copper|copper_grate|copper_door|copper_trapdoor|chiseled_copper)/, () => 45],
  [/^minecraft:(dirt|grass_block|cobblestone|stone|sand|red_sand|gravel|netherrack|cobbled_deepslate|deepslate|tuff|andesite|diorite|granite|blackstone|basalt|end_stone|soul_sand|soul_soil|clay|snow|ice|mud|coarse_dirt|rooted_dirt|podzol|mycelium|calcite|dripstone_block|moss_block|sandstone|red_sandstone|cobblestone)$/, () => 1],
  [/(flower|tulip|orchid|allium|bluet|daisy|poppy|dandelion|cornflower|lily|rose|lilac|peony|sunflower|fern|grass|bush|vine|mushroom|kelp|seagrass|lichen|roots|sprouts)/, () => 2],
  [/(coral|sponge)/, () => 15],
  [/(prismarine|purpur|quartz|nether_brick|end_stone_brick|mud_brick|tuff_brick|resin_brick)/, () => 6],
  [/(brick|polished|smooth|chiseled|cracked|mossy|cut_)/, () => 3],
];

/** Preis in Mine oder undefined (nicht im Markt) */
export function priceOf(id) {
  if (!id.startsWith("minecraft:") && !id.startsWith("smpw:")) return undefined;
  if (EXCLUDE.some((re) => re.test(id))) return undefined;
  if (id in FIXED) return FIXED[id] > 0 ? FIXED[id] : undefined;
  for (const [re, fn] of RULES) {
    const m = id.match(re);
    if (!m) continue;
    const p = fn(m);
    if (Number.isFinite(p) && p > 0) return Math.round(p);
  }
  return id.startsWith("smpw:") ? undefined : 10;
}

// Suche auf Deutsch: Wortteile → englische Teile der IDs (die Namen im Menü sind übersetzt)
export const DE = [
  ["diamant", "diamond"], ["smaragd", "emerald"], ["netherit", "netherite"], ["eisen", "iron"], ["gold", "gold"], ["kupfer", "copper"],
  ["kohle", "coal"], ["holzkohle", "charcoal"], ["stein", "stone"], ["bruchstein", "cobblestone"], ["erde", "dirt"], ["gras", "grass"],
  ["sand", "sand"], ["kies", "gravel"], ["holz", "wood"], ["bretter", "planks"], ["stamm", "log"], ["eiche", "oak"], ["birke", "birch"],
  ["fichte", "spruce"], ["tropenbaum", "jungle"], ["akazie", "acacia"], ["schwarzeiche", "dark_oak"], ["mangrove", "mangrove"],
  ["kirsch", "cherry"], ["bambus", "bamboo"], ["schwert", "sword"], ["spitzhacke", "pickaxe"], ["axt", "axe"], ["schaufel", "shovel"],
  ["hacke", "hoe"], ["helm", "helmet"], ["brust", "chestplate"], ["hose", "leggings"], ["stiefel", "boots"], ["schuhe", "boots"],
  ["bogen", "bow"], ["armbrust", "crossbow"], ["pfeil", "arrow"], ["schild", "shield"], ["dreizack", "trident"], ["streitkolben", "mace"],
  ["apfel", "apple"], ["brot", "bread"], ["karotte", "carrot"], ["möhre", "carrot"], ["kartoffel", "potato"], ["kuchen", "cake"],
  ["keks", "cookie"], ["fleisch", "beef"], ["steak", "beef"], ["hähnchen", "chicken"], ["huhn", "chicken"], ["fisch", "fish"],
  ["kabeljau", "cod"], ["lachs", "salmon"], ["glas", "glass"], ["wolle", "wool"], ["teppich", "carpet"], ["beton", "concrete"],
  ["keramik", "terracotta"], ["ziegel", "brick"], ["treppe", "stairs"], ["stufe", "slab"], ["mauer", "wall"], ["zaun", "fence"],
  ["tür", "door"], ["falltür", "trapdoor"], ["knopf", "button"], ["druckplatte", "pressure_plate"], ["schild", "sign"], ["bett", "bed"],
  ["truhe", "chest"], ["kiste", "chest"], ["fass", "barrel"], ["ofen", "furnace"], ["werkbank", "crafting_table"], ["amboss", "anvil"],
  ["zaubertisch", "enchanting_table"], ["buch", "book"], ["fackel", "torch"], ["laterne", "lantern"], ["schiene", "rail"],
  ["lore", "minecart"], ["boot", "boat"], ["eimer", "bucket"], ["wasser", "water"], ["lava", "lava"], ["milch", "milk"],
  ["trank", "potion"], ["flasche", "bottle"], ["perle", "pearl"], ["enderauge", "ender_eye"], ["lohenrute", "blaze_rod"],
  ["schleim", "slime"], ["honig", "honey"], ["faden", "string"], ["feder", "feather"], ["leder", "leather"], ["knochen", "bone"],
  ["schwarzpulver", "gunpowder"], ["redstone", "redstone"], ["lapis", "lapis"], ["quarz", "quartz"], ["amethyst", "amethyst"],
  ["obsidian", "obsidian"], ["elytren", "elytra"], ["totem", "totem"], ["sattel", "saddle"], ["namensschild", "name_tag"],
  ["schallplatte", "music_disc"], ["platte", "disc"], ["kopf", "head"], ["schädel", "skull"], ["blume", "flower"], ["setzling", "sapling"],
  ["samen", "seeds"], ["weizen", "wheat"], ["kürbis", "pumpkin"], ["melone", "melon"], ["zuckerrohr", "sugar_cane"], ["kaktus", "cactus"],
  ["pilz", "mushroom"], ["eis", "ice"], ["schnee", "snow"], ["ton", "clay"], ["kerze", "candle"], ["farbstoff", "dye"],
  ["weiß", "white"], ["schwarz", "black"], ["rot", "red"], ["blau", "blue"], ["grün", "green"], ["gelb", "yellow"], ["orange", "orange"],
  ["lila", "purple"], ["violett", "purple"], ["rosa", "pink"], ["pink", "pink"], ["braun", "brown"], ["grau", "gray"], ["türkis", "cyan"],
  ["hellblau", "light_blue"], ["hellgrau", "light_gray"], ["drache", "dragon"], ["gott", "god"], ["geist", "ghost"],
  ["möbel", "smpw:f_"], ["auto", "smpw:car_"], ["sofa", "sofa"], ["stuhl", "stuhl"], ["lampe", "lampe"], ["schrank", "schrank"],
];
