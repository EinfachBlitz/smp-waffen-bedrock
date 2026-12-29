// SMP Waffen – gemeinsame Helfer für Menüs und Gegenstände der neuen Teile (W3–W7).

import { ItemStack, system } from "@minecraft/server";
import { NS } from "./config.js";
import { safe } from "./util.js";

export const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Formular zeigen; ist der Spieler beschäftigt (Chat offen), kurz danach nochmal. onResult bekommt die Antwort. */
export function show(player, form, onResult, label = "Menü", retry = 3) {
  form
    .show(player)
    .then((r) => {
      if (r.canceled) {
        if (r.cancelationReason === "UserBusy" && retry > 0) system.runTimeout(() => show(player, form, onResult, label, retry - 1), 10);
        return;
      }
      safe(label, () => onResult(r));
    })
    .catch((e) => console.warn(`[${NS}] ${label}: ${e?.message ?? e}`));
}

export const inventory = (p) => p.getComponent("minecraft:inventory")?.container;

/** Gegenstände geben (in Stapeln); was nicht passt, fällt vor die Füße */
export function giveItem(p, typeId, amount = 1) {
  const c = inventory(p);
  let left = amount;
  while (left > 0) {
    const probe = new ItemStack(typeId, 1);
    const n = Math.min(left, probe.maxAmount);
    const stack = new ItemStack(typeId, n);
    const rest = c ? c.addItem(stack) : stack;
    if (rest) p.dimension.spawnItem(rest, p.location);
    left -= n;
  }
}

/** Anzeigename eines Gegenstands als RawMessage (übersetzt im Spiel) */
export function itemName(typeId) {
  const key = safe("Name", () => new ItemStack(typeId, 1).localizationKey);
  return key ? { translate: key } : { text: typeId.replace(/^minecraft:/, "") };
}
