// SMP Waffen – alle Zahlen an einer Stelle (Vorschläge aus FUNKTIONEN.md).
// Zeiten in Sekunden, wenn nicht anders angegeben; Entfernungen in Blöcken.
//
// Diese Datei wird zweimal benutzt:
//  1. im Spiel vom Script (main.js und Module),
//  2. von tools/gen.mjs, das daraus die JSON-Dateien (Items, Rezepte, Blöcke, Abklingzeiten) erzeugt.
// Nach einer Änderung hier also immer `node tools/gen.mjs` laufen lassen. Keine Imports in dieser Datei.

export const NS = "smpw";

// Ticks pro Sekunde (Bedrock)
export const TPS = 20;

// Schreibt zusätzliche Zeilen ins Server-Log (z. B. Schaden je Treffer, ohne Spielernamen). Für Tests auf dem Testserver.
export const DEBUG = false;

// --- 1. Smaragd-Ausrüstung --------------------------------------------------
// attackDamage = Gesamtschaden wie Diamant (Bedrock). In der Item-Datei steht
// "minecraft:damage" = attackDamage - itemDamageOffset (die Komponente ist laut Doku "extra damage" zum Faustschaden 1).
// Im Test (DEBUG) gegen das Diamant-Werkzeug prüfen.
export const EMERALD = {
  itemDamageOffset: 1,
  toolDurability: 2000, // Diamant 1561
  enchantValue: 15, // Diamant 10
  repairAmountPerEmerald: 0.25, // Anteil der Haltbarkeit je Smaragd am Amboss
  miningSpeed: 8, // wie Diamant
  tools: {
    sword: { attackDamage: 8 },
    pickaxe: { attackDamage: 6 },
    axe: { attackDamage: 7 },
    shovel: { attackDamage: 5 },
    hoe: { attackDamage: 6 },
  },
  // Rüstungspunkte wie Diamant, Haltbarkeit = Diamant × armorDurabilityFactor
  armorDurabilityFactor: 1.3,
  armor: {
    helmet: { protection: 3, diamondDurability: 363 },
    chestplate: { protection: 8, diamondDurability: 528 },
    leggings: { protection: 6, diamondDurability: 495 },
    boots: { protection: 3, diamondDurability: 429 },
  },
};

// Smaragd-Axt: Pfeilregen (Rechtsklick in die Luft)
export const ARROW_RAIN = {
  maxDistance: 32, // Zielpunkt in Blickrichtung (Block oder Wesen)
  fallbackDistance: 20, // nichts getroffen → so weit voraus
  minDistanceFromUser: 4.5, // Mittelpunkt mindestens so weit vom Anwender weg (trifft nie den Anwender)
  waves: 6,
  arrowsPerWave: 4,
  durationSeconds: 3,
  height: 12,
  radius: 3,
  arrowSpeed: 1.2, // Blöcke pro Tick nach unten beim Abschuss
  cooldownSeconds: 20,
  durabilityCost: 5,
  arrowLifetimeSeconds: 5, // spätestens dann verschwinden Pfeile (Aufsammeln unmöglich)
  logCheckDistance: 6, // schaut der Spieler so nah auf einen Baumstamm: kein Pfeilregen
};

// --- 2. Element-Streitkolben ---------------------------------------------------
// Grundwerte wie der Vanilla-Streitkolben (Bedrock): 6 Schaden, 500 Haltbarkeit, Verzauberbarkeit 15.
export const MACE = {
  attackDamage: 6,
  durability: 500,
  enchantValue: 15,
  repairItem: "minecraft:breeze_rod", // wie Vanilla
  repairAmountPerItem: 0.25,
  holdEffectSeconds: 3, // Effekte "in der Hand" werden jede Sekunde für so lange erneuert
  // Schmetterangriff (nachgebildet): Bonus je Block Fallhöhe wie Vanilla – erste 3 Blöcke je 4, nächste 5 je 2, danach je 1
  smash: { enabled: true, minFall: 1.5, perBlock: [4, 4, 4, 2, 2, 2, 2, 2], perBlockAfter: 1, noFallSeconds: 2 },
};

// Reihenfolge = Reihenfolge in FUNKTIONEN.md (auch für das Gottstreitkolben-Rezept und den Elementwechsel)
// Effekt-Stufen: amplifier 0 = Stufe I, 1 = II, ...
export const ELEMENTS = {
  poison: {
    cooldown: 15,
    hit: { effect: "poison", amplifier: 1, seconds: 5 },
    ability: { radius: 4, effect: "poison", amplifier: 0, seconds: 8 },
  },
  ice: {
    cooldown: 20,
    hit: { effect: "slowness", amplifier: 2, seconds: 4 },
    ability: { radius: 5, effect: "slowness", amplifier: 3, seconds: 4, freezeWater: true, maxFrozenBlocks: 120 },
  },
  fire: {
    cooldown: 8,
    hit: { fireSeconds: 5 },
    ability: { range: 32, speed: 1.5, damage: 5, fireSeconds: 5, hitRadius: 1.3 },
    hold: [{ effect: "fire_resistance", amplifier: 0 }],
  },
  invisibility: {
    cooldown: 45,
    hit: { effect: "blindness", amplifier: 0, seconds: 2 }, // nur wenn der Angreifer unsichtbar ist
    ability: { effect: "invisibility", seconds: 15 },
  },
  wind: {
    cooldown: 4,
    hit: { horizontal: 3.0, vertical: 0.9 },
    ability: { horizontal: 2.6, vertical: 0.7, noFallSeconds: 5 },
  },
  flight: {
    cooldown: 25,
    hit: { effect: "levitation", amplifier: 0, seconds: 2 },
    // Antippen startet den Flug: der Spieler fliegt bis zu `seconds` in Blickrichtung, Schleichen beendet ihn.
    ability: { seconds: 6, speed: 0.75, lift: 0.05, slowFallSeconds: 6, noFallSeconds: 8 },
  },
  arrow: {
    cooldown: 6,
    hit: {},
    ability: { count: 5, spreadDegrees: 40, speed: 3.0 },
  },
  water: {
    cooldown: 10,
    hit: { horizontal: 1.6, vertical: 0.4 },
    ability: { range: 6, halfAngleDegrees: 45, horizontal: 2.0, vertical: 0.5 },
    // Delfinsgnade gibt es in Bedrock nicht → Ersatz: Tempo im Wasser
    hold: [{ effect: "water_breathing", amplifier: 0 }, { effect: "speed", amplifier: 1, onlyInWater: true }],
  },
};
export const ELEMENT_ORDER = ["poison", "ice", "fire", "invisibility", "wind", "flight", "arrow", "water"];

// --- 3. Gottstreitkolben -------------------------------------------------------
export const GOD = {
  // Seit 0.6.0 (Wunsch 21.11.2026): kein 10.000-Schaden mehr – "alle Streitkolben in einem":
  // Schaden wie ein Element-Streitkolben, dazu der Treffer-Effekt des gewählten Elements.
  damage: MACE.attackDamage,
  cooldownFactor: 0.5, // Abklingzeit = Element-Abklingzeit × Faktor
  // Eine gemeinsame Abklingzeit (sichtbar am Kolben). Beim Elementwechsel nur diese kurze Sperre gegen Doppel-Tipper:
  switchCooldownSeconds: 0.5,
  centerItem: "minecraft:nether_star", // Mitte im Rezept; zu zäh? z. B. "minecraft:heavy_core"
  actionbarSeconds: 1, // Anzeige "Gottstreitkolben: <Element>" wird so oft erneuert, solange er in der Hand ist
  hold: [{ effect: "fire_resistance", amplifier: 0 }, { effect: "water_breathing", amplifier: 0 }],
};

// --- 5. Zusatz-Ideen (Stufe 4, Freigabe 20.11.2026) ---------------------
// Schutzzone am Weltspawn (nur Oberwelt, Abstand waagerecht): kein Schaden zwischen Spielern, keine Waffenfähigkeiten.
export const SPAWN_ZONE = {
  enabled: true,
  radius: 32,
};

// Kills und Tode in der Seitenleiste (wechselnd). Gezählt werden Spieler-Kills (keine Mobs).
export const SCOREBOARD = {
  enabled: true,
  switchSeconds: 15,
  cycle: ["kills", "deaths", "mine", "amethyst"], // Seitenleiste reihum
  countMobKills: false,
};

// Wirtschaft (Wunsch EinfachBlitz 13.12.2026): Mine = normale Währung, Amethysten = zweite Währung (für Ränge)
export const ECONOMY = {
  startMine: 1000,
  max: 2_000_000_000, // Obergrenze je Konto (Punktestand ist 32 Bit)
  day: {
    normal: { mine: 100 },
    fifth: { mine: 200 }, // jeder 5. Abholtag
    tenth: { mine: 300, amethyst: 10 }, // jeder 10. Abholtag (geht vor dem 5.)
  },
};

// Heil-Stab: heilt andere Spieler im Umkreis, nicht sich selbst
export const HEAL = {
  radius: 5,
  amount: 8, // Lebenspunkte (8 = 4 Herzen)
  cooldown: 30,
};

// Enterhaken: zieht den Spieler zum angepeilten Block
export const HOOK = {
  range: 25,
  cooldown: 3,
  speed: 1.1, // Blöcke pro Tick
  maxSeconds: 2.5,
  arriveDistance: 1.5,
  noFallSeconds: 3,
};

// --- 4. Geist-Blöcke ---------------------------------------------------------
// hardness wie der Originalblock; Rezept: 8 Originalblöcke um 1 Phantomhaut → 8 Geist-Blöcke
export const GHOST = {
  recipeCount: 8,
  centerItem: "minecraft:phantom_membrane",
};

// --- Statistik-Protokoll für die Stats-Seite ----------------------------------
// Ereignisse gehen gebündelt als Zeile „[SMPSTAT] [...]“ in die Server-Konsole; der Sammler auf dem Server liest sie aus `docker logs`.
export const STATS = {
  enabled: false, // true: Spielernamen und Koordinaten landen im Server-Log (nur mit eigener Stats-Seite sinnvoll)
  flushTicks: 20, // höchstens eine Sammelzeile pro Sekunde …
  maxPerLine: 40, // … mit so vielen Ereignissen (Rest in weiteren Zeilen)
  mobKills: true, // auch Kills von Mobs durch Spieler protokollieren
};

// --- 6. Drachen-Mod (Wünsche EinfachBlitz, Antworten 26.11.2026) ------------------------
// Rezept je Teil (formlos, Werkbank): Smaragd-Teil + Drachenatem + Drachenschuppe (aus Drachenerz, Antwort 26.11.).
export const DRAGON = {
  recipeExtras: ["minecraft:dragon_breath", "smpw:dragon_scale"],
  // Werte wie Netherit (Bedrock): Schaden Schwert 9 / Axt 8 / Spitzhacke 6, Haltbarkeit 2031, Tempo 9
  toolDurability: 2031,
  miningSpeed: 9,
  enchantValue: 15,
  tools: { sword: { attackDamage: 9 }, pickaxe: { attackDamage: 6 }, axe: { attackDamage: 8 } },
  armor: {
    helmet: { protection: 3, durability: 407 },
    chestplate: { protection: 8, durability: 592 },
    leggings: { protection: 6, durability: 555 },
    boots: { protection: 3, durability: 481 },
  },

  // Helm: Nachtsicht dauerhaft; mit Spitzhacke in der Hand Blöcke bis 20 weit abbauen (Antwort 7B)
  helmet: {
    nightVisionSeconds: 15, // wird jede Sekunde erneuert (unter 10 s flackert der Bildschirm)
    farMineRange: 20,
    farMineMinDistance: 5.5, // näher dran: normal abbauen
    farMineTicks: 4, // höchstens ein Block je 4 Ticks
  },

  // Brustplatte / Drachenflügel (Antwort 5A, 6B): Schleichen + Springen fährt die Flügel aus und ein.
  wings: {
    glideSpeed: 1.8, // Blöcke pro Tick beim Gleiten (ca. 3× Elytra ohne Raketen)
    resistanceAmplifier: 1, // Schutz statt Brustplatte, solange die Flügel draußen sind (Widerstand II)
    repairEverySeconds: 2, // Elytra-Haltbarkeit am Boden zurücksetzen (Flügel zerbrechen nicht)
  },

  // Hose: Sprungkraft V ≈ 5 Blöcke, kein Fallschaden (Antwort 11A)
  leggings: { jumpAmplifier: 4, noFallDamage: true },

  // Stiefel: Tempo 5× = Schnelligkeit Stufe 20 (+20 % je Stufe). Ruckelt es: 9 (= 3×) (Antwort 12A)
  boots: { speedAmplifier: 19 },

  // Spitzhacke 5×5×5 nur Naturblöcke (Antwort 8B), Axt fällt ganze Bäume. Schleichen = normal abbauen.
  pickaxe: { radius: 2, blocksPerTick: 25, durabilityPerBlocks: 5 },
  axe: { maxLogs: 200, needsLeaves: true, blocksPerTick: 25, durabilityPerBlocks: 5 },
  // Naturblöcke: genau diese IDs, dazu alle mit den Endungen in naturalSuffixes
  naturalBlocks: [
    "stone", "granite", "diorite", "andesite", "deepslate", "cobbled_deepslate", "tuff", "calcite", "dripstone_block",
    "dirt", "coarse_dirt", "grass_block", "podzol", "mycelium", "rooted_dirt", "dirt_with_roots", "mud", "clay", "gravel",
    "sand", "red_sand", "sandstone", "red_sandstone", "netherrack", "soul_sand", "soul_soil", "basalt", "blackstone",
    "end_stone", "magma", "obsidian", "snow", "snow_layer", "ice", "packed_ice", "moss_block", "smooth_basalt",
    "terracotta", "nether_gold_ore", "quartz_ore", "ancient_debris", "amethyst_block", "budding_amethyst",
    "crimson_nylium", "warped_nylium", "glowstone", "pointed_dripstone", "cobblestone", "mossy_cobblestone",
  ],
  naturalSuffixes: ["_ore", "_terracotta"],

  // Schwert: roter Drache vom Himmel, 100 Schaden, höchstens alle 5 s (Antwort 9A mit 5 s, 10A)
  sword: { damage: 100, cooldown: 5, height: 18, fallTicks: 12 },
};

// /fly für EnderDrache und Owner (Antwort 4A): gesteuertes Fliegen
export const FLY = {
  seconds: 600,
  cooldownSeconds: 300,
  speed: 0.9, // Blöcke pro Tick waagerecht
  climb: 0.6, // hoch/runter
  noFallSeconds: 6,
};

// Namensanzeige, Ränge, Meistertitel (Antworten 1A, 2A, 3A)
export const HUD = {
  everyTicks: 10,
  nearbyRadius: 5,
  nearbyMax: 3,
  hideNameTags: true,
};
// Kaufbare Ränge (Wunsch EinfachBlitz 13.12.2026). Reihenfolge = von gut nach schlecht (Menü /rang).
// Preis in Amethysten. Man kann mehrere haben. Farbe als §-Code, "rainbow" = bunte Buchstaben.
export const RANKS = {
  jukebox: { name: "Jukebox", color: "§6", price: 1_000_000, payOps: true, fly: true,
    desc: "/fly (10 Minuten), Schleichen + Springen: Schallwelle (7 Schaden, stößt 10 Blöcke weg)" },
  enderdrache: { name: "EnderDrache", color: "§d", price: 500_000, fly: true, desc: "/fly (10 Minuten)" },
  mineblox: { name: "MineBlox", color: "§e", price: 100_000, hearts: 10, item: "smpw:crown", desc: "dauerhaft +10 Herzen, Krone (/r krone)" },
  op: { name: "OP", color: "§c", price: 80_000, hearts: 5, effects: [["strength", 2], ["night_vision", 1]],
    desc: "+5 Herzen, dauerhaft Stärke III und Nachtsicht" },
  platin: { name: "Platin", color: "§f", price: 70_000, desc: "/dot: Blöcke im Inventar werden grün; Plushie /platinumdot" },
  diamant: { name: "Diamant", color: "§b", price: 60_000, desc: "/diamant: 5 Stacks Diamanten, einmal im Monat; Plushie /ukri" },
  schleim: { name: "Schleim", color: "§2", price: 50_000, desc: "/r schleim: Schleim-Rüstung; Plushie /schleimi" },
  smaragd: { name: "Smaragd", color: "§a", price: 1, desc: "/dirt: freie Inventarfelder mit Erde füllen, einmal in der Woche" },
};
// Team-Ränge: nicht kaufbar, nur Owner vergeben, höchstens einer je Spieler (Reihenfolge von hoch nach niedrig).
// Nur Anzeige – echte Op-Rechte gibt es weiter nur über die Server-Konsole.
export const TEAM_RANKS = {
  opadmin: { name: "OpAdmin", color: "§4", team: true },
  admin: { name: "Admin", color: "§c", team: true },
  mod_plus: { name: "Mod+", color: "§9", team: true },
  mod: { name: "Mod", color: "§9", team: true },
  sup_plus: { name: "Sup+", color: "§3", team: true },
  sup: { name: "Sup", color: "§3", team: true },
};
export const OWNER_RANK = { name: "Owner", color: "rainbow", fly: true };
export const PERKS = {
  wave: { radius: 6, damage: 7, push: 2.5, lift: 0.4, cooldownSeconds: 10 }, // Jukebox-Schallwelle; push ≈ 10 Blöcke (im Spiel prüfen)
  diamondStacks: 5, // /diamant, einmal im Kalendermonat
  dirtPerSlot: 64, // /dirt, einmal je Kalenderwoche (Mo–So)
  dotBlocks: ["minecraft:green_stained_glass", "minecraft:cactus", "minecraft:green_concrete"], // /dot reihum
};
// --- W3 Rüstungen (Wunsch EinfachBlitz 13.12.2026) -------------------------------------------------------
// Schleim-Rüstung (Rang Schleim, /r schleim): mit allen vier Teilen hüpfen beim Aufkommen, Sprungkraft, Wände hochklettern.
export const SLIME = {
  protection: { helmet: 2, chestplate: 6, leggings: 5, boots: 2 }, // wie Eisen
  durability: { helmet: 165, chestplate: 240, leggings: 225, boots: 195 },
  jumpAmplifier: 2, // Sprungkraft III ≈ 3 Blöcke hoch
  bounceMinSpeed: 0.55, // so schnell nach unten (Blöcke/Tick) beim Aufkommen → zurückfedern, kein Fallschaden
  bounceFactor: 0.8, // Anteil der Fallgeschwindigkeit, mit dem es wieder hochgeht
  climbSpeed: 0.3, // nach oben je 2 Ticks, solange man gegen eine Wand läuft
  rCommandOncePerDay: true, // /r schleim: einmal je Tag
};
// Axolotl-Rüstung (Code axolotl): je Teil eine Fähigkeit
export const AXOLOTL = {
  protection: { helmet: 2, chestplate: 6, leggings: 5, boots: 2 },
  durability: { helmet: 165, chestplate: 240, leggings: 225, boots: 195 },
  swimDash: 1.1, // Brustplatte: Schleichen + Springen unter Wasser (je 2 Ticks), ≈ 5× schneller
  regenSeconds: 5, regenAmplifier: 1, // Hose: Regeneration II nach Schaden
  bootsSlownessAmplifier: 0, // Schuhe an Land: Langsamkeit I (ganz leicht); unter Wasser Delfinsgnade (≈ 2×)
};
export const CROWN = { protection: 2 }; // MineBlox-Rang: beim Kauf, sonst /r krone (einmal je Tag)

// --- W6/W7 Plushies, Möbel, Autos (Modelle in tools/models.mjs) ----------------------------------
export const PLACED = {
  carSpeed: 0.32, // Bodentempo (Pferd ≈ 0.11–0.34)
  storageSize: 27, // Schränke/Kommoden = Kiste
  lampLight: 15,
  bedNight: [12542, 23459], // Zeit, in der man schlafen kann
  bedAllSeconds: 10, // alle Spieler in der Oberwelt müssen innerhalb dieser Zeit ein Bett benutzt haben (oder schlafen)
};
// Plushie-Befehle der Ränge (je Spieler einmal)
export const PLUSHIE_COMMANDS = {
  platinumdot: { rank: "platin", plushie: "plushie_platinumdot" },
  ukri: { rank: "diamant", plushie: "plushie_ukri" },
  schleimi: { rank: "schleim", plushie: "plushie_gamingguides" },
};

// --- W4 Codes (/code <name>, je Spieler einmal, ohne Zeitlimit) -----------------------------------
const IRON_TOOLS = ["sword", "pickaxe", "axe", "shovel", "hoe"].map((t) => [`minecraft:iron_${t}`, 1]);
// Beispiele, NICHT aktiv: Die Namen kann hier jeder lesen. Eigene Codes mit eigenen Namen unten in CODES eintragen.
export const CODE_EXAMPLES = {
  demodrache: { desc: "ein Drachen-Werkzeug oder -Rüstungsteil", choose: ["sword", "pickaxe", "axe", "helmet", "chestplate", "leggings", "boots"].map((t) => `smpw:dragon_${t}`) },
  demofeuer: { desc: "50.000 Mine, Eisenrüstung, Eisenwerkzeuge, 3 Plattenspieler, Plushie MiniFire", mine: 50_000,
    items: [...["helmet", "chestplate", "leggings", "boots"].map((t) => [`minecraft:iron_${t}`, 1]), ...IRON_TOOLS, ["minecraft:jukebox", 3]],
    plushie: "plushie_minifire" },
  demoblitz: { desc: "Goldhelm, Goldschuhe, Eisenbrustplatte, Eisenhose, 50.000 Mine, Eisenwerkzeuge, 3 Redstone, Plushie MiniBlitz", mine: 50_000,
    items: [["minecraft:golden_helmet", 1], ["minecraft:golden_boots", 1], ["minecraft:iron_chestplate", 1], ["minecraft:iron_leggings", 1], ...IRON_TOOLS,
      ["minecraft:redstone", 3]], plushie: "plushie_miniblitz" },
  demoaxolotl: { desc: "ein Axolotl-Rüstungsteil", choose: ["helmet", "chestplate", "leggings", "boots"].map((t) => `smpw:axolotl_${t}`) },
  demoamethyst: { desc: "5000 Amethysten", amethyst: 5000 },
  demohai: { desc: "Plushie EinfachGustaf", plushie: "plushie_einfachgustaf" },
  demopink: { desc: "Plushie EinfachEmmy", plushie: "plushie_einfachemmy" },
};
/** Aktive Codes für /code (Aufbau wie in CODE_EXAMPLES). Ab Werk leer. */
export const CODES = {};

// --- W5 Markt (/markt) – Preise in Mine, Liste in scripts/prices.js -----------------------------------
export const MARKET = {
  maxResults: 60, // Treffer je Suche
  maxAmount: 2304, // höchstens so viel auf einmal (36 Stacks)
  // Nur kaufen, nicht verkaufen: Herstellen kostet weniger, als der Verkauf bringt (sonst endlos Mine)
  noSell: /^smpw:(\w+_mace|dragon_(sword|pickaxe|axe|shovel|hoe|helmet|chestplate|leggings|boots)|ghost_\w+|healing_staff|grappling_hook)$/,
};

export const TITLES = {
  everySeconds: 10,
  dragon: { name: "Drachenmeister", color: "§c" }, // Kills (Spieler + Mobs)
  mole: { name: "Maulwurfmeister", color: "§a" }, // abgebaute Blöcke
  ender: { name: "Ender Man Meister", color: "§5" }, // zurückgelegte Blöcke
  hamster: { name: "Hamstermeister", color: "§e" }, // gegessenes Essen
  walkMaxPerSecond: 60, // mehr in einer Sekunde = Teleport, zählt nicht
};

// Drachenerz: so selten wie Antiker Schrott, in allen drei Welten, nur in neu erzeugten Gebieten.
// Abbauen mit Diamant- oder Netherit-Spitzhacke → 1 Drachenschuppe. Nie an der Oberfläche (wie Antiker Schrott).
export const DRAGON_ORE = {
  hardness: 30, // wie Antiker Schrott
  explosionResistance: 1200,
  veinSize: 2,
  perChunk: 1, // Versuche je Chunk und Welt
  y: { overworld: [-60, 16], nether: [8, 24], the_end: [10, 60] },
  replace: {
    overworld: ["minecraft:stone", "minecraft:deepslate", "minecraft:tuff", "minecraft:granite", "minecraft:diorite", "minecraft:andesite"],
    nether: ["minecraft:netherrack", "minecraft:basalt", "minecraft:blackstone"],
    the_end: ["minecraft:end_stone"],
  },
};

// --- Mineblox-Welt mit Plotwelt (Wunsch EinfachBlitz, 0.8.0) ----------------------------------
// Eigene Dimension (dimensions/mineblox.json, "void"), Boden erzeugt das Script Chunk für Chunk.
// Raster je Achse: Weg (2) | Rand (1) | Plot (plotSize) | Rand (1) | Weg (3)  → zwischen zwei Plots 5 Weg.
export const MINEBLOX = {
  dimension: "smpw:mineblox",
  biome: "minecraft:mushroom_island", // keine feindlichen Mobs; Alternative "minecraft:plains"
  bedrockY: -64,
  stoneTopY: 63,
  surfaceY: 64, // Gras, Wege, Rand; Stufen auf dem Rand eine Ebene höher
  plotSize: 30,
  road: 5,
  borderCells: 25, // Plotwelt endet bei ±25 Zellen um den Spawn (Zelle 0,0 = Spawn)
  maxPlots: 10,
  blocks: {
    bedrock: "minecraft:bedrock",
    stone: "minecraft:stone",
    grass: "minecraft:grass_block",
    road: "minecraft:smooth_stone",
    border: "minecraft:stone_bricks",
    slabFree: "minecraft:smooth_stone_slab",
    slabClaimed: "minecraft:stone_brick_slab",
    spawnFloor: "minecraft:stone_bricks",
    spawnCenter: "minecraft:chiseled_stone_bricks",
  },
  spawn: { x: 0.5, y: 65, z: 0.5, yaw: 180 }, // Blick nach Norden; „rechts“ = +X, „vorne“ = −Z
  // Symbole relativ zum Spawn-Block (0, 65, 0): Säule 2 hoch, Schild auf der Spawn-Seite oben
  symbols: {
    smpwelt: { dx: 3, dz: -10, block: "minecraft:emerald_block", text: "§l§2SMPWELT", hint: "§7Schlagen: Oberwelt" },
    plot: { dx: -3, dz: -10, block: "minecraft:gold_block", text: "§l§6Grundstück", hint: "§7Schlagen: Plots" },
  },
  spawnVersion: 1, // hochzählen, wenn der Spawn-Platz neu gebaut werden soll
  genRadiusChunks: 5, // um jeden Spieler in der Plotwelt
  genChunksPerTick: 1, // beim Laufen
  teleportPreloadBlocks: 24, // so viel um das Ziel wird vor dem Teleport geladen und erzeugt
  ownerTitleSeconds: 5,
  safeZone: true, // Plotwelt wie die Schutzzone: kein PvP, keine Waffenfähigkeiten
  returnToLastPosition: true, // SMPWELT: letzte eigene Position in der Oberwelt, sonst Weltspawn
  fireItemsOpsOnly: ["minecraft:flint_and_steel", "minecraft:fire_charge", "minecraft:lava_bucket"],
  portal: {
    block: "smpw:mineblox_portal",
    frame: "minecraft:bedrock",
    minWidth: 2, minHeight: 3, maxSize: 21, // wie Netherportal (Innenmaß)
    enterTicks: 8, // so lange im Portal stehen
    cooldownSeconds: 5,
  },
};

// --- Raum-Update, Etappe 1 (Wunsch EinfachBlitz 26.12.2026) – Prototyp ----------------
// Etappe 4: Laser und Schutzschild (scripts/ship_weapons.js)
export const WEAPON = {
  range: 64, // Reichweite des Lasers
  cooldownTicks: 20,
  laserUse: 10, // Energie je Schuss und Strahlgröße (1–10)
  aimDegrees: 12, // so nah am Blick sucht der Bordcomputer ein anderes Schiff
  remoteRange: 24, // Zielgerät neben dem geparkten Schiff
  shieldSizes: [5, 10, 15, 20, 30], // Radius um den Steuerkern
  shieldUse: 0.2, // Energie je Sekunde und Block Radius
  shieldHit: 20, // Energie, die ein Treffer je Strahlgröße kostet
  shieldEntity: "smpw:ship_shield",
};
// Etappe 3: Weltraum und Mond (scripts/space.js)
export const SPACE = {
  space: "smpw:space",
  moon: "smpw:moon",
  biome: "minecraft:the_end", // schwarzer Himmel
  enterY: 400, // ab hier fliegt ein Schiff aus der Oberwelt in den Weltraum
  center: { x: 0.5, y: 192, z: 0.5 }, // Mitte der Erde
  earthRadius: 8,
  moonRadius: 4,
  moonDistance: 40,
  moonOrbitTicks: 12000, // eine Runde um die Erde (10 Minuten)
  maxDistance: 200,
  // Etappe 5: weitere Planeten
  creator: "smpw:creator",
  creatorBiome: "minecraft:plains",
  netherOffset: { x: -65, z: 0 }, // 50 Blöcke zwischen Erde und Planet (EinfachBlitz, 26.12.)
  netherRadius: 7,
  endOffset: { x: 0, z: -65 }, // ebenso
  endRadius: 7,
  creatorDistance: 100, // von der Erde; steht immer hinter dem Mond, 50 Blöcke Abstand zu ihm (EinfachBlitz, 26.12.)
  creatorRadius: 6,
  creatorCode: 0, // Prüfzahl des Passworts (siehe README). 0 = keins festgelegt, dann kommen nur Operatoren hin. Nur ein Rätsel im Spiel, kein Schutz
  leaveHoldTicks: 60, // im Nether: so lange Springen halten = zurück in den Weltraum
  village: { x: 48, y: 74, z: 48, radius: 30, aliens: 10, version: 1 },
  moonArrival: { x: 0.5, y: 140, z: 0.5 },
  moonExitY: 220,
  moonFloor: 40, // Grundgestein
  moonSurface: 72,
  genRadiusChunks: 5,
  blocks: { stone: "smpw:moon_stone", log: "smpw:moon_log", leaves: "smpw:moon_leaves" },
};
// Etappe 2: Energie im Raumschiff (scripts/ship_power.js), alles je Sekunde
export const POWER = {
  cell: 1000, // Energie je Energiespeicher
  solar: 2, // je Solarzelle am Tag
  driveUse: 2, // je Tempo-Stufe, nur beim Fliegen
  lampUse: 0.1, // je Lampe
  levels: 6, // Tempo-Stufen über dem Grundtempo
  speedStep: 0.1, // mehr Tempo je Stufe (Grundtempo: SHIP.speed)
};
export const SCREEN = {
  cameraTicks: 1200, // so lange schaut man höchstens durch eine Kamera
  cameraTilt: 12, // Grad nach unten
  holoSize: 3, // Größe des Schiffsmodells in Blöcken
  holoRounds: 20, // Sekunden
};
export const SHIP = {
  plate: "smpw:hull_plate",
  core: "smpw:control_core",
  seat: "smpw:pilot_seat",
  carrier: "smpw:ship_carrier",
  part: "smpw:ship_part",
  camera: "smpw:ship_camera",
  screen: "smpw:ship_screen",
  plateReach: 10, // Platten höchstens so weit vom Steuerkern (je Richtung)
  buildReach: 100, // Aufbauten höchstens so weit vom Steuerkern (je Richtung)
  maxBlocks: 300, // Prototyp: je Block fliegt ein Wesen mit; Grenze im Spiel ermitteln
  partsPerTick: 20,
  speed: 0.25, // minecraft:movement im Flug
  vertical: 0.4, // Blöcke je Tick hoch (Springen) bzw. höchstens hoch/runter (Vorwärts + Blick)
  pitchDead: 15, // so viele Grad hoch/runter schauen, bevor das Schiff steigt oder sinkt
  landSearchUp: 100, // so weit nach oben wird ein freier Landeplatz gesucht
  saveTicks: 20,
};
