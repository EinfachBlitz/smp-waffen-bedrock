const subs = {};
const sig = (name) => ({ subscribe: (fn) => { (subs[name] ??= []).push(fn); return fn; } });
export const __subs = subs;
let tick = 0; const runs = [];
export const system = {
  get currentTick() { return tick; },
  run: (fn) => runs.push({ at: tick + 1, fn }),
  runTimeout: (fn, t = 0) => runs.push({ at: tick + t, fn }),
  runInterval: (fn, t = 1) => { runs.push({ at: tick + t, fn, every: t }); return runs.length; },
  clearRun: (id) => { if (runs[id - 1]) runs[id - 1].dead = true; },
  runJob: (gen) => { const id = system.runInterval(() => { for (let i = 0; i < 64; i++) if (gen.next().done) return system.clearRun(id); }, 1); return id; },
  beforeEvents: { startup: sig("startup") },
  afterEvents: { scriptEventReceive: sig("scriptEventReceive") },
};
export const __advance = (n) => { for (let i = 0; i < n; i++) { tick++; for (const r of [...runs]) if (r.at === tick && !r.dead) { r.fn(); if (r.every) r.at += r.every; } } };
const ev = (names) => Object.fromEntries(names.map((n) => [n, sig(n)]));
export const world = {
  afterEvents: ev(["playerLeave", "entityHurt", "projectileHitBlock", "projectileHitEntity", "playerSpawn",
    "playerBreakBlock", "playerPlaceBlock", "entityItemDrop", "itemCompleteUse", "playerGameModeChange", "playerJoin",
    "playerSwingStart", "playerButtonInput", "entityHitBlock", "entitySpawn", "entityHitEntity", "playerInteractWithEntity", "entityLoad", "itemUse"]),
  beforeEvents: ev(["entityHurt", "playerBreakBlock", "playerInteractWithBlock", "playerInteractWithEntity", "explosion"]),
  getAllPlayers: () => [],
};
export const BlockPermutation = { resolve: (t, s) => ({ t, s }) };
export class MolangVariableMap { setColorRGB() {} setFloat() {} }
export const BlockTypes = { get: (id) => (/(planks|stone|dirt|glass|cactus|concrete|chest|log|shulker_box|light_block_\d+)/.test(id) ? { id } : undefined) };
export class BlockVolume { constructor(from, to) { this.from = from; this.to = to; } }
export const EquipmentSlot = { Mainhand: "Mainhand", Head: "Head", Chest: "Chest", Legs: "Legs", Feet: "Feet" };
export const ButtonState = { Pressed: "Pressed", Released: "Released" };
export const InputButton = { Jump: "Jump", Sneak: "Sneak" };
export const InputPermissionCategory = { Dismount: 8 };
export const EnchantmentTypes = { get: (id) => ({ id }) };
export const CommandPermissionLevel = { Any: 0, GameDirectors: 1, Admin: 2, Host: 3, Owner: 4 };
export const CustomCommandParamType = { String: "String", Enum: "Enum", Integer: "Integer" };
export const CustomCommandStatus = { Success: 0, Failure: 1 };
export const ScriptEventSource = { Server: "Server", Entity: "Entity", Block: "Block", NPCDialogue: "NPCDialogue" };
export class ItemStack {
  constructor(typeId, amount = 1) { this.typeId = typeId; this.amount = amount; this.nameTag = undefined; this.props = {}; this.lore = [];
    this.dur = { damage: 0, maxDurability: 500, getDamageChance: () => 100 }; this.ench = []; }
  getComponent(c) { return c === "minecraft:durability" ? this.dur : c === "minecraft:enchantable" ? { getEnchantments: () => this.ench, getEnchantment: () => undefined, addEnchantment: (e) => this.ench.push(e) } : undefined; }
  setLore(l) { this.lore = l; }
  getDynamicProperty(k) { return this.props[k]; }
  setDynamicProperty(k, v) { this.props[k] = v; }
  hasTag() { return false; }
  get maxAmount() { return /sword|helmet|chestplate|leggings|boots|axe|smpw:(car_|plushie_|crown)/.test(this.typeId) ? 1 : 64; }
  get localizationKey() { return `item.${this.typeId}.name`; }
  getTags() { return []; }
}
export const EntityInitializationCause = { Spawned: "Spawned", Loaded: "Loaded", Born: "Born", Event: "Event", Transformed: "Transformed" };
export const WeatherType = { Clear: "Clear", Rain: "Rain", Thunder: "Thunder" };
export let __itemTypes = [];
export const ItemTypes = { getAll: () => __itemTypes.map((id) => ({ id })), get: (id) => ({ id }) };
export const GameMode = { Creative: "Creative", Survival: "Survival", Spectator: "Spectator" };
export const EntityDamageCause = { entityAttack: "entityAttack", fall: "fall" };
export const PlayerPermissionLevel = { Visitor: 0, Member: 1, Operator: 2, Custom: 3 };
export const DisplaySlotId = { Sidebar: "Sidebar" };
const objs = {}; export const __objs = objs; export let __sidebar = [];
world.scoreboard = {
  getObjective: (id) => objs[id],
  addObjective: (id, name) => (objs[id] = { id, name, scores: {}, addScore(p, n) { this.scores[p.id] = (this.scores[p.id] ?? 0) + n; }, setScore(p, n) { this.scores[p.id] = n; },
    getScores() { return Object.entries(this.scores).map(([id, score]) => ({ participant: { id }, score })); } }),
  setObjectiveAtDisplaySlot: (slot, o) => __sidebar.push(o.objective.id),
};
world.getDefaultSpawnLocation = () => ({ x: 0, y: 32767, z: 0 });
world.afterEvents.entityDie = { subscribe: (fn) => ((__subs.entityDie ??= []).push(fn), fn) };
const wprops = {}; export const __wprops = wprops;
world.getDynamicProperty = (k) => wprops[k];
world.setDynamicProperty = (k, v) => { if (v === undefined) delete wprops[k]; else wprops[k] = v; };
world.getDynamicPropertyIds = () => Object.keys(wprops);
world.tickingAreaManager = { hasCapacity: () => true, createTickingArea: async () => {}, removeTickingArea: () => {} };
world.getDimension = (id) => (!id || /overworld/.test(id) ? world.__overworld : { id, getPlayers: () => [], getBlock: () => undefined });
// Fehlende Spieler-Methoden ergänzen (ältere Tests bauen Spieler von Hand)
export const __fill = (p) => {
  p.props ??= {};
  p.getDynamicProperty ??= function (k) { return this.props[k]; };
  p.setDynamicProperty ??= function (k, v) { this.props[k] = v; };
  p.sendMessage ??= () => {};
  p.getEffect ??= () => undefined;
  p.removeEffect ??= () => {};
  p.addEffect ??= () => {};
  p.getGameMode ??= () => "Survival";
  p.inputInfo ??= { getButtonState: () => "Released", getMovementVector: () => ({ x: 0, y: 0 }) };
  p.getRotation ??= () => ({ x: 0, y: 0 });
  p.scoreboardIdentity ??= { id: p.id };
  if (p.nameTag === undefined) p.nameTag = p.name ?? p.id;
  p.name ??= p.id;
  if (p.dimension) { p.dimension.getPlayers ??= () => []; p.dimension.id ??= "minecraft:overworld"; }
  p.onScreenDisplay ??= { setActionBar() {} };
  return p;
};
export const __registry = (reg) => ({
  itemComponentRegistry: { registerCustomComponent: (n, c) => (reg[n] = c) },
  customCommandRegistry: { registerEnum: (n, v) => (reg["enum:" + n] = v), registerCommand: (d, fn) => ((reg["def:" + d.name] = d), (reg["cmd:" + d.name] = fn)) },
});
