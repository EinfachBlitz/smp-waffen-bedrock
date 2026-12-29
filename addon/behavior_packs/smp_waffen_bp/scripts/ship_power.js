// SMP Waffen – Raumschiff, Etappe 2: Energiespeicher, Solarzellen, Antrieb, Lampen, Bordcomputer.
// Alle Geräte eines Schiffs gehören zusammen. ship.js ruft hier auf und reicht über ctx die eigenen Funktionen herein.
// ship.dev: Map "dx,dy,dz" → { k: Art, n: Name, x: 1 = aus } · ship.en: Energie · ship.sh: Anteil Antrieb in % · ship.la: 1 = Lampen aus

import { world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { NS, POWER, SPACE, WEAPON } from "./config.js";
import { safe } from "./util.js";
import { alwaysSunny } from "./space.js";
import { fmt, show } from "./ui.js";

export const LASER_COLORS = [
  ["Rot", [1, 0.15, 0.1]], ["Grün", [0.2, 1, 0.25]], ["Blau", [0.2, 0.45, 1]], ["Gelb", [1, 0.9, 0.2]], ["Lila", [0.75, 0.25, 1]], ["Weiß", [1, 1, 1]],
];
const LIGHT = `${NS}:light`;
export const KINDS = {
  [`${NS}:energy_cell`]: ["cell", "Energiespeicher"],
  [`${NS}:solar_panel`]: ["solar", "Solarzelle"],
  [`${NS}:thruster`]: ["drive", "Antrieb"],
  [`${NS}:ship_lamp`]: ["lamp", "Lampe"],
  [`${NS}:ship_computer`]: ["pc", "Bordcomputer"],
  [`${NS}:laser`]: ["laser", "Laser"],
  [`${NS}:shield_generator`]: ["shield", "Schutzschild"],
  [`${NS}:ship_camera`]: ["cam", "Kamera"],
};
const LABEL = Object.fromEntries(Object.values(KINDS));
const xyz = (k) => k.split(",").map(Number);
const share = (s) => s.sh ?? 50; // % für den Antrieb, Rest für die Lampen
const list = (s, kind) => [...s.dev.values()].filter((d) => d.k === kind);
const active = (s, kind) => list(s, kind).filter((d) => !d.x).length;

export const capacity = (s) => active(s, "cell") * POWER.cell;
/** Tempo-Stufe 0–6: je Antrieb eine Stufe bei 50 %, zwei bei 100 %. Ohne Energie 0 (Grundtempo). */
export function driveLevel(s) {
  if (!(s.en > 0)) return 0;
  return Math.min(POWER.levels, Math.round((active(s, "drive") * share(s)) / 50));
}
/** Helligkeit 0–3 */
export function lampLevel(s) {
  if (s.la || !(s.en > 0)) return 0;
  const rest = 100 - share(s);
  return rest >= 50 ? 3 : rest >= 25 ? 2 : rest > 0 ? 1 : 0;
}
/** Kraft für Laser und Schild 0–1: volle Kraft ab 50 % für Geräte */
const force = (s) => (s.en > 0 ? Math.min(1, (100 - share(s)) / 50) : 0);
export const lasers = (s) => [...s.dev].filter(([, d]) => d.k === "laser" && !d.x);
export const laserSize = (s, d) => (force(s) ? Math.max(1, Math.round((d.z ?? 3) * force(s))) : 0);
export const hasComputer = (s) => list(s, "pc").length > 0;
/** Schildradius um den Steuerkern, 0 = aus. Der größte Generator zählt. */
export function shieldRadius(s) {
  const r = Math.max(0, ...list(s, "shield").filter((d) => !d.x).map((d) => d.z ?? WEAPON.shieldSizes[0]));
  return Math.round(r * force(s));
}
const isDay = () => {
  const t = world.getTimeOfDay();
  return t < 12500 || t > 23500;
};

/** Eine Sekunde Energie. flight: undefined = geparkt, sonst { moving } */
export function step(s, dim, flight) {
  if (!s.dev.size) return;
  let sun = 0;
  if (alwaysSunny(dim) || ((dim.id === "minecraft:overworld" || dim.id === SPACE.creator) && isDay())) {
    for (const [k, d] of s.dev) {
      if (d.k !== "solar" || d.x) continue;
      const [x, y, z] = xyz(k);
      const free = flight || safe("Sonne", () => dim.getTopmostBlock({ x: s.x + x, z: s.z + z })?.location.y) === s.y + y;
      if (free) sun++;
    }
  }
  let use = 0;
  if (lampLevel(s)) use += active(s, "lamp") * POWER.lampUse;
  use += shieldRadius(s) * WEAPON.shieldUse;
  if (flight?.moving) use += driveLevel(s) * POWER.driveUse;
  s.en = Math.max(0, Math.min(capacity(s), (s.en ?? 0) + sun * POWER.solar - use));
  if (!flight) setLamps(s, dim);
}
export function setLamps(s, dim) {
  const level = lampLevel(s);
  const shield = shieldRadius(s) ? 1 : 0;
  for (const [k, d] of s.dev) {
    if (d.k !== "lamp" && d.k !== "shield") continue; // Lampe leuchtet, Schildgenerator fährt die Kanone aus
    const [x, y, z] = xyz(k);
    safe("Lampe", () => {
      const b = dim.getBlock({ x: s.x + x, y: s.y + y, z: s.z + z });
      const want = d.x ? 0 : d.k === "lamp" ? level : shield;
      if (KINDS[b?.typeId]?.[0] === d.k && b.permutation.getState(LIGHT) !== want) b.setPermutation(b.permutation.withState(LIGHT, want));
    });
  }
}

const percent = (s) => (capacity(s) ? Math.round((s.en / capacity(s)) * 100) : 0);
export function flightText(s) {
  if (!s.dev.size) return undefined;
  const r = shieldRadius(s);
  return `§bEnergie ${percent(s)} %  §7|  §bTempo ${driveLevel(s)} von ${POWER.levels}${r ? `  §7|  §aSchild ${r}` : ""}`;
}

// --- Menüs. ctx = { ok: () => Schiff steht noch, changed: () => speichern und Lampen stellen } -----------------------
const title = (d) => (d.n ? `${d.n} (${LABEL[d.k]})` : LABEL[d.k]);

export function computerMenu(p, s, ctx) {
  const n = Math.round(percent(s) / 10);
  const body = [
    `Energie: ${fmt(Math.round(s.en ?? 0))} von ${fmt(capacity(s))} (${percent(s)} %)`,
    `§a${"|".repeat(n * 2)}§8${"|".repeat(20 - n * 2)}§r`,
    `Speicher: ${active(s, "cell")}   Solarzellen: ${active(s, "solar")}`,
    `Antriebe: ${active(s, "drive")}   Lampen: ${active(s, "lamp")}`,
    `Laser: ${active(s, "laser")}   Schild: ${shieldRadius(s) || "aus"}`,
    `Tempo-Stufe: ${driveLevel(s)} von ${POWER.levels}`,
    ...(capacity(s) ? [] : ["§eDu brauchst einen Energiespeicher.§r"]),
  ].join("\n");
  const f = new ActionFormData().title("Bordcomputer").body(body)
    .button(`Lampen: ${s.la ? "aus" : "an"}`)
    .button(`Energie: ${share(s)} % Antrieb, ${100 - share(s)} % Geräte`)
    .button(`Geräte (${s.dev.size})`)
    .button("Kameras und Bildschirm")
    .button("Fertig");
  show(p, f, (r) => {
    if (!ctx.ok()) return;
    if (r.selection === 0) {
      s.la = s.la ? 0 : 1;
      ctx.changed();
      computerMenu(p, s, ctx);
    } else if (r.selection === 1) shareMenu(p, s, ctx);
    else if (r.selection === 2) listMenu(p, s, ctx);
    else if (r.selection === 3) ctx.screens(p);
  }, "Bordcomputer");
}
function shareMenu(p, s, ctx) {
  const steps = [100, 75, 50, 25, 0];
  const f = new ActionFormData().title("Energie aufteilen").body("Mehr Antrieb = schneller fliegen.\nMehr Geräte = helleres Licht, stärkere Laser, größerer Schild.");
  for (const a of steps) f.button(`${a} % Antrieb, ${100 - a} % Geräte`);
  show(p, f, (r) => {
    if (!ctx.ok()) return;
    s.sh = steps[r.selection];
    ctx.changed();
    computerMenu(p, s, ctx);
  }, "Energie aufteilen");
}
function listMenu(p, s, ctx) {
  const keys = [...s.dev.keys()].sort((a, b) => title(s.dev.get(a)).localeCompare(title(s.dev.get(b))));
  const f = new ActionFormData().title("Geräte").body("Tippe ein Gerät an, um es umzubenennen oder auszuschalten.");
  for (const k of keys) f.button(`${title(s.dev.get(k))}${s.dev.get(k).x ? " – aus" : ""}`);
  f.button("Zurück");
  show(p, f, (r) => {
    if (!ctx.ok()) return;
    if (r.selection >= keys.length) computerMenu(p, s, ctx);
    else deviceMenu(p, s, keys[r.selection], ctx, true);
  }, "Geräte");
}
export function deviceMenu(p, s, k, ctx, fromList = false) {
  const d = s.dev.get(k);
  if (!d) return;
  if (d.k === "pc" && !fromList) return computerMenu(p, s, ctx);
  const info = {
    cell: () => (d.x ? "Ausgeschaltet." : `Gefüllt: ${percent(s)} %`),
    solar: () => "Lädt am Tag die Energiespeicher. Braucht freien Himmel über sich.",
    drive: () => `Macht das Schiff schneller.\nTempo-Stufe gerade: ${driveLevel(s)} von ${POWER.levels}`,
    lamp: () => "Leuchtet, solange Energie da ist.",
    laser: () => `Strahl: Größe ${d.z ?? 3} von 10, ${LASER_COLORS[d.c ?? 0][0]}\nSchießen: Zielgerät in die Hand nehmen und benutzen.`,
    shield: () => `Hält Laser auf und verbraucht dabei Energie.\nGröße: ${d.z ?? WEAPON.shieldSizes[0]} Blöcke um den Steuerkern`,
    cam: () => "Tippe einen Bildschirm oder den Bordcomputer an, um durch die Kamera zu schauen.",
    pc: () => "Verbindet alle Geräte im Schiff.",
  }[d.k]();
  const canOff = d.k !== "pc";
  const f = new ActionFormData().title(title(d)).body(info).button("Umbenennen");
  if (canOff) f.button(`Gerät: ${d.x ? "aus" : "an"}`);
  const canSet = d.k === "laser" || d.k === "shield";
  if (canSet) f.button("Einstellen");
  f.button(fromList ? "Zurück" : "Fertig");
  show(p, f, (r) => {
    if (!ctx.ok() || !s.dev.has(k)) return;
    if (r.selection === 0) rename(p, s, k, ctx, fromList);
    else if (r.selection === 1 && canOff) {
      if (d.x) delete d.x;
      else d.x = 1;
      s.en = Math.min(s.en ?? 0, capacity(s));
      ctx.changed();
      deviceMenu(p, s, k, ctx, fromList);
    } else if (r.selection === 2 && canSet) setupMenu(p, s, k, ctx, fromList);
    else if (fromList) listMenu(p, s, ctx);
  }, "Gerät");
}
/** Laser: Strahlgröße und Farbe. Schild: Größe. Öffnet sich auch beim Platzieren eines Lasers. */
export function setupMenu(p, s, k, ctx, fromList = false) {
  const d = s.dev.get(k);
  if (!d) return;
  const laser = d.k === "laser";
  const sizes = laser ? Array.from({ length: 10 }, (_, i) => i + 1) : WEAPON.shieldSizes;
  const f = new ModalFormData().title(laser ? "Laser einstellen" : "Schild einstellen")
    .dropdown(laser ? "Größe von Strahl und Kanone" : "Größe (Blöcke um den Steuerkern)", sizes.map(String), { defaultValueIndex: Math.max(0, sizes.indexOf(d.z ?? (laser ? 3 : sizes[0]))) });
  if (laser) f.dropdown("Farbe", LASER_COLORS.map((c) => c[0]), { defaultValueIndex: d.c ?? 0 });
  show(p, f, (r) => {
    if (!ctx.ok() || !s.dev.has(k)) return;
    d.z = sizes[r.formValues[0]] ?? d.z;
    if (laser) d.c = r.formValues[1];
    ctx.changed();
    if (fromList) deviceMenu(p, s, k, ctx, true);
  }, "Einstellen");
}
function rename(p, s, k, ctx, fromList) {
  const d = s.dev.get(k);
  show(p, new ModalFormData().title("Umbenennen").textField("Name", "z. B. Lager", { defaultValue: d.n ?? "" }), (r) => {
    if (!ctx.ok() || !s.dev.has(k)) return;
    const n = String(r.formValues?.[0] ?? "").replace(/§./g, "").trim().slice(0, 20);
    if (n) d.n = n;
    else delete d.n;
    ctx.changed();
    deviceMenu(p, s, k, ctx, fromList);
  }, "Umbenennen");
}
