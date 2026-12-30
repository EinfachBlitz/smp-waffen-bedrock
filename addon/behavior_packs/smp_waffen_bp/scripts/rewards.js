// SMP Waffen – Codes und Plushie-Befehle (Wunsch EinfachBlitz 13.12.2026).
// /code <name>: je Spieler einmal, ohne Zeitlimit. /platinumdot, /ukri, /schleimi: Plushie für den passenden Rang, je Spieler einmal.

import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { CODES, NS, PLUSHIE_COMMANDS, RANKS } from "./config.js";
import { debug, safe } from "./util.js";
import { hasRank } from "./ranks.js";
import { change } from "./economy.js";
import { fmt, giveItem, itemName, show } from "./ui.js";
import { givePlaced } from "./placed.js";

const P_CODES = `${NS}:codes`; // Liste eingelöster Codes
const P_PLUSH = `${NS}:plushies`; // Liste benutzter Plushie-Befehle

function list(p, prop) {
  try {
    return JSON.parse(p.getDynamicProperty(prop) ?? "[]");
  } catch {
    return [];
  }
}
const mark = (p, prop, name) => p.setDynamicProperty(prop, JSON.stringify([...list(p, prop), name]));
export const usedCode = (p, name) => list(p, P_CODES).includes(name);

/** Code einlösen (ohne Prüfung, ob schon benutzt) */
function redeem(p, name, C) {
  if ((C.mine || C.amethyst) && !change(p.name, C.mine ?? 0, C.amethyst ?? 0))
    return p.sendMessage("§cDein Konto ist gerade nicht erreichbar. Der Code ist nicht verbraucht, versuch es gleich noch einmal.");
  for (const [id, n] of C.items ?? []) giveItem(p, id, n);
  if (C.plushie) givePlaced(p, C.plushie);
  mark(p, P_CODES, name);
  const parts = [C.mine && `${fmt(C.mine)} Mine`, C.amethyst && `${fmt(C.amethyst)} Amethysten`].filter(Boolean);
  p.sendMessage(`§aCode „${name}“ eingelöst!${parts.length ? ` +${parts.join(" und +")}` : ""}`);
  debug(`Code ${name} eingelöst`);
}

export function useCode(p, raw) {
  const name = String(raw ?? "").trim().toLowerCase();
  const C = CODES[name];
  if (!C) return p.sendMessage("§cDiesen Code gibt es nicht.");
  if (usedCode(p, name)) return p.sendMessage("§cDiesen Code hast du schon eingelöst.");
  if (!C.choose) return redeem(p, name, C);
  // Auswahl: ein Gegenstand (erst nach der Auswahl gilt der Code als eingelöst)
  const form = new ActionFormData().title(`Code „${name}“`).body("Such dir einen Gegenstand aus:");
  for (const id of C.choose) form.button(itemName(id));
  show(p, form, (r) => {
    if (r.selection === undefined || usedCode(p, name)) return;
    giveItem(p, C.choose[r.selection], 1);
    redeem(p, name, { ...C, choose: undefined });
  }, "Code-Menü");
}

const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });

export function registerRewardCommands(registry) {
  registry.registerCommand(
    {
      name: `${NS}:code`,
      description: "Code einlösen (je Code einmal)",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      mandatoryParameters: [{ name: "code", type: CustomCommandParamType.String }],
    },
    (origin, code) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      system.run(() => safe("/code", () => useCode(p, code)));
      return ok();
    }
  );
  for (const [cmd, P] of Object.entries(PLUSHIE_COMMANDS)) {
    registry.registerCommand(
      { name: `${NS}:${cmd}`, description: `Plushie für den Rang ${RANKS[P.rank].name} (einmal)`, permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
      (origin) => {
        const p = origin.sourceEntity;
        if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
        if (!hasRank(p, P.rank)) return fail(`Das geht nur mit dem Rang ${RANKS[P.rank].name} (/rang).`);
        system.run(() =>
          safe(`/${cmd}`, () => {
            if (list(p, P_PLUSH).includes(cmd)) return p.sendMessage("§cDieses Plushie hast du schon abgeholt.");
            mark(p, P_PLUSH, cmd);
            givePlaced(p, P.plushie);
            p.sendMessage("§aPlushie bekommen! Auf den Kopf: in den Helm-Platz legen. Hinstellen: schleichen und auf den Boden tippen.");
          })
        );
        return ok();
      }
    );
  }
}
