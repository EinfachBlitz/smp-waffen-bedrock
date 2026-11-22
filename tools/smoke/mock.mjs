const subs = {};
const sig = (name) => ({ subscribe: (fn) => { (subs[name] ??= []).push(fn); return fn; } });
export const __subs = subs;
let tick = 0; const runs = [];
export const system = {
  get currentTick() { return tick; },
  run: (fn) => runs.push({ at: tick + 1, fn }),
  runTimeout: (fn, t = 0) => runs.push({ at: tick + t, fn }),
  runInterval: (fn, t = 1) => { runs.push({ at: tick + t, fn, every: t }); return runs.length; },
  clearRun: () => {},
  beforeEvents: { startup: sig("startup") },
};
export const __advance = (n) => { for (let i = 0; i < n; i++) { tick++; for (const r of [...runs]) if (r.at === tick) { r.fn(); if (r.every) r.at += r.every; } } };
const ev = (names) => Object.fromEntries(names.map((n) => [n, sig(n)]));
export const world = {
  afterEvents: ev(["playerLeave", "entityHurt", "projectileHitBlock", "projectileHitEntity", "playerSpawn"]),
  beforeEvents: ev(["entityHurt"]),
  getAllPlayers: () => [],
};
export const BlockPermutation = { resolve: (t, s) => ({ t, s }) };
export const EquipmentSlot = { Mainhand: "Mainhand" };
export const GameMode = { Creative: "Creative" };
export const EntityDamageCause = { entityAttack: "entityAttack", fall: "fall" };
export const DisplaySlotId = { Sidebar: "Sidebar" };
const objs = {}; export const __objs = objs; export let __sidebar = [];
world.scoreboard = {
  getObjective: (id) => objs[id],
  addObjective: (id, name) => (objs[id] = { id, name, scores: {}, addScore(p, n) { this.scores[p.id] = (this.scores[p.id] ?? 0) + n; } }),
  setObjectiveAtDisplaySlot: (slot, o) => __sidebar.push(o.objective.id),
};
world.getDefaultSpawnLocation = () => ({ x: 0, y: 32767, z: 0 });
world.afterEvents.entityDie = { subscribe: (fn) => ((__subs.entityDie ??= []).push(fn), fn) };
