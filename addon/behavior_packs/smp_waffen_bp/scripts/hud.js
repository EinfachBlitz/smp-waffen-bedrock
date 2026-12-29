// SMP Waffen – gemeinsame Anzeige über der Schnellleiste (Actionbar).
// Mehrere Module liefern Zeilen (Flug-Timer, Gottstreitkolben, Spieler in der Nähe, eigener Titel/Rang).
// Kurze Hinweise (z. B. „Schutzzone“) per flash() haben für ein paar Sekunden Vorrang.

import { system, world } from "@minecraft/server";
import { HUD, TPS } from "./config.js";
import { safe } from "./util.js";

const providers = []; // (player) → string | RawMessage | undefined (oder Liste davon)
const flashes = new Map(); // player.id → { msg, until }

/** Zeilen-Lieferant anmelden; Reihenfolge = Reihenfolge der Zeilen */
export function addHudLine(fn) {
  providers.push(fn);
}

/** Kurzer Hinweis für `seconds` Sekunden (verdrängt die anderen Zeilen nicht, steht oben) */
export function flash(player, msg, seconds = 2) {
  flashes.set(player.id, { msg, until: system.currentTick + Math.round(seconds * TPS) });
  show(player);
}

function lines(player) {
  const out = [];
  const f = flashes.get(player.id);
  if (f) {
    if (f.until > system.currentTick) out.push(f.msg);
    else flashes.delete(player.id);
  }
  for (const fn of providers) {
    const r = safe("Anzeige-Zeile", () => fn(player));
    if (r === undefined || r === null || r === "") continue;
    if (Array.isArray(r)) out.push(...r.filter((x) => x !== undefined && x !== ""));
    else out.push(r);
  }
  return out;
}

/** Anzeige für diesen Spieler sofort neu aufbauen */
export function refreshHud(player) {
  show(player);
}

function show(player) {
  const ls = lines(player);
  if (!ls.length) return;
  const raw = [];
  ls.forEach((l, i) => {
    if (i) raw.push({ text: "\n" });
    raw.push(typeof l === "string" ? { text: l } : l);
  });
  safe("Actionbar", () => player.onScreenDisplay.setActionBar({ rawtext: raw }));
}

system.runInterval(() => {
  for (const p of world.getAllPlayers()) show(p);
}, Math.max(1, HUD.everyTicks));

export function forgetHud(playerId) {
  flashes.delete(playerId);
}
