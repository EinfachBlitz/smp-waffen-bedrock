// SMP Waffen – alle Zahlen an einer Stelle (Vorschläge aus IDEE.md).
// Zeiten in Sekunden, wenn nicht anders angegeben; Entfernungen in Blöcken.
//
// Diese Datei wird zweimal benutzt:
//  1. im Spiel vom Script (main.js und Module),
//  2. von tools/gen.mjs, das daraus die JSON-Dateien (Items, Rezepte, Blöcke, Abklingzeiten) erzeugt.
// Nach einer Änderung hier also immer `node tools/gen.mjs` laufen lassen. Keine Imports in dieser Datei.

export const NS = "smpw";

// Ticks pro Sekunde (Bedrock)
export const TPS = 20;

// Schreibt zusätzliche Zeilen ins Server-Log (z. B. Schaden je Treffer, ohne Spielernamen). Für Tests auf einem Testserver.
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

// Reihenfolge = Reihenfolge in IDEE.md (auch für das Gottstreitkolben-Rezept und den Elementwechsel)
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
  // Seit 0.6.0: kein 10.000-Schaden mehr – "alle Streitkolben in einem":
  // Schaden wie ein Element-Streitkolben, dazu der Treffer-Effekt des gewählten Elements.
  damage: MACE.attackDamage,
  cooldownFactor: 0.5, // Abklingzeit = Element-Abklingzeit × Faktor
  // Eine gemeinsame Abklingzeit (sichtbar am Kolben). Beim Elementwechsel nur diese kurze Sperre gegen Doppel-Tipper:
  switchCooldownSeconds: 0.5,
  centerItem: "minecraft:nether_star", // Mitte im Rezept; zu zäh? z. B. "minecraft:heavy_core"
  actionbarSeconds: 1, // Anzeige "Gottstreitkolben: <Element>" wird so oft erneuert, solange er in der Hand ist
  hold: [{ effect: "fire_resistance", amplifier: 0 }, { effect: "water_breathing", amplifier: 0 }],
};

// --- 5. Zusatz-Ideen (Stufe 4) -------------------------------------------------
// Schutzzone am Weltspawn (nur Oberwelt, Abstand waagerecht): kein Schaden zwischen Spielern, keine Waffenfähigkeiten.
export const SPAWN_ZONE = {
  enabled: true,
  radius: 32,
};

// Kills und Tode in der Seitenleiste (wechselnd). Gezählt werden Spieler-Kills (keine Mobs).
export const SCOREBOARD = {
  enabled: true,
  switchSeconds: 15,
  countMobKills: false,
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
