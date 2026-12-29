// SMP Waffen – Plotwelt: Grundstück-Menü, /plot, Schutz (abbauen, bauen, benutzen), Besitzer-Anzeige, Symbole am Spawn.

import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, ItemStack, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { MINEBLOX as M, NS, TPS } from "./config.js";
import {
  canBuildAt, cellAt, claimPlot, getPlot, inMineblox, isOp, nameKey, nextFreePlot, plotKey, plotsOf, setTrust, trustedPlotsOf,
} from "./plotgrid.js";
import { markPlotClaimed, returnToOverworld, sendToPlot, symbolAt } from "./mineblox.js";
import { safe } from "./util.js";
import { flash } from "./hud.js";

const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });
const clean = (s) => String(s ?? "").replace(/§./g, "").slice(0, 32);
const FIRE = new Set(M.fireItemsOpsOnly);

// --- Plot beanspruchen und Menü ---------------------------------------------------------
function claimFor(player) {
  const own = plotsOf(player.name);
  if (own.length >= M.maxPlots) return player.sendMessage(`§cDu hast schon ${M.maxPlots} Plots.`);
  const free = nextFreePlot();
  if (!free) return player.sendMessage("§cEs gibt kein freies Plot mehr.");
  claimPlot(free.gx, free.gz, player.name);
  player.sendMessage(`§aDas ist jetzt dein Plot ${own.length + 1}.`);
  sendToPlot(player, free.gx, free.gz, () => markPlotClaimed(free.gx, free.gz)).catch(() => {});
}

const plotNumber = (gx, gz, ownerName) => plotsOf(ownerName).findIndex((p) => p.gx === gx && p.gz === gz) + 1;

export function openPlotMenu(player, retry = 2) {
  const own = plotsOf(player.name);
  const trusted = trustedPlotsOf(player.name);
  const form = new ActionFormData().title("Grundstück").body(`Deine Plots: ${own.length}/${M.maxPlots}`);
  const actions = [];
  form.button("§2Plot erstellen");
  actions.push(() => claimFor(player));
  own.forEach((p, i) => {
    form.button(`Plot ${i + 1}`);
    actions.push(() => sendToPlot(player, p.gx, p.gz).catch(() => {}));
  });
  for (const p of trusted) {
    form.button(`Plot ${plotNumber(p.gx, p.gz, p.d.o)}\n§8Plot von ${p.d.o}`);
    actions.push(() => sendToPlot(player, p.gx, p.gz).catch(() => {}));
  }
  form
    .show(player)
    .then((r) => {
      if (r.canceled) {
        if (r.cancelationReason === "UserBusy" && retry > 0) system.runTimeout(() => openPlotMenu(player, retry - 1), 10);
        return;
      }
      if (r.selection !== undefined) safe("Menü-Auswahl", () => actions[r.selection]?.());
    })
    .catch((e) => console.warn(`[${NS}] Plot-Menü: ${e?.message ?? e}`));
}

// --- Symbole am Spawn: schlagen oder antippen ---------------------------------------------
const lastSymbol = new Map(); // player.id → Tick
function useSymbol(player, name) {
  const now = system.currentTick;
  if (now - (lastSymbol.get(player.id) ?? -1e9) < TPS) return; // Doppel-Auslöser (Schlag + Tippen)
  lastSymbol.set(player.id, now);
  if (name === "smpwelt") returnToOverworld(player).catch(() => {});
  else if (name === "plot") openPlotMenu(player);
}

world.afterEvents.entityHitBlock.subscribe((ev) =>
  safe("Symbol schlagen", () => {
    const p = ev.damagingEntity;
    if (p?.typeId !== "minecraft:player" || !inMineblox(ev.hitBlock.dimension)) return;
    const s = symbolAt(ev.hitBlock.location);
    if (s) useSymbol(p, s);
  })
);

// --- Schutz -------------------------------------------------------------------------------
function deny(player, msg = "§cDas ist nicht dein Plot") {
  system.run(() => safe("Hinweis Plot", () => flash(player, msg, 2)));
}

const offset = (loc, face) => {
  const d = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], East: [1, 0, 0], West: [-1, 0, 0] }[face] ?? [0, 0, 0];
  return { x: loc.x + d[0], y: loc.y + d[1], z: loc.z + d[2] };
};

world.beforeEvents.playerBreakBlock.subscribe((ev) =>
  safe("Plot abbauen", () => {
    if (!inMineblox(ev.dimension)) return;
    if (symbolAt(ev.block.location) && !(isOp(ev.player) && ev.player.isSneaking)) return void (ev.cancel = true); // Ops: nur beim Schleichen
    if (!canBuildAt(ev.player, ev.dimension, ev.block.location)) {
      ev.cancel = true;
      deny(ev.player);
    }
  })
);

world.beforeEvents.playerInteractWithBlock.subscribe((ev) =>
  safe("Plot benutzen", () => {
    const p = ev.player;
    const dim = ev.block.dimension;
    if (!inMineblox(dim)) return;
    const s = symbolAt(ev.block.location);
    if (s) {
      ev.cancel = true;
      if (ev.isFirstEvent) system.run(() => safe("Symbol", () => useSymbol(p, s)));
      return;
    }
    if (isOp(p)) return;
    if (ev.itemStack && FIRE.has(ev.itemStack.typeId)) {
      ev.cancel = true;
      if (ev.isFirstEvent) deny(p, "§cFeuer und Lava gibt es in der Plotwelt nicht");
      return;
    }
    const target = ev.itemStack ? offset(ev.block.location, ev.blockFace) : undefined;
    if (!canBuildAt(p, dim, ev.block.location) || (target && !canBuildAt(p, dim, target))) {
      ev.cancel = true;
      if (ev.isFirstEvent) deny(p);
    }
  })
);

// Rückfall, falls doch ein Block auf fremdem Grund landet: wieder entfernen und zurückgeben
world.afterEvents.playerPlaceBlock.subscribe((ev) =>
  safe("Plot bauen", () => {
    if (!inMineblox(ev.dimension) || canBuildAt(ev.player, ev.dimension, ev.block.location)) return;
    const id = ev.block.typeId;
    ev.block.setType("minecraft:air");
    safe("Block zurückgeben", () => ev.player.getComponent("minecraft:inventory")?.container?.addItem(new ItemStack(id, 1)));
    deny(ev.player);
  })
);

world.beforeEvents.explosion.subscribe((ev) =>
  safe("Plot Explosion", () => {
    if (inMineblox(ev.dimension)) ev.cancel = true;
  })
);

world.beforeEvents.playerInteractWithEntity.subscribe((ev) =>
  safe("Plot Wesen benutzen", () => {
    const t = ev.target;
    if (!inMineblox(t?.dimension) || t.typeId === "minecraft:player") return;
    if (!canBuildAt(ev.player, t.dimension, t.location)) {
      ev.cancel = true;
      deny(ev.player);
    }
  })
);

world.beforeEvents.entityHurt.subscribe((ev) =>
  safe("Plot Wesen verletzen", () => {
    const t = ev.hurtEntity;
    const a = ev.damageSource.damagingEntity;
    if (t?.typeId === "minecraft:player" || a?.typeId !== "minecraft:player" || !inMineblox(t?.dimension)) return;
    if (!canBuildAt(a, t.dimension, t.location)) ev.cancel = true;
  })
);

// --- Besitzer beim Betreten eines Plots anzeigen ---------------------------------------
const lastPlot = new Map(); // player.id → "gx,gz" | null
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    safe("Plot-Anzeige", () => {
      if (!inMineblox(p)) return void lastPlot.delete(p.id);
      const c = cellAt(p.location.x, p.location.z);
      const k = c.kind === "plot" ? plotKey(c.gx, c.gz) : null;
      if (k === (lastPlot.get(p.id) ?? null)) return;
      lastPlot.set(p.id, k);
      const d = k && getPlot(c.gx, c.gz);
      if (d) p.onScreenDisplay.setTitle(`§e${d.o}`, { fadeInDuration: 5, stayDuration: M.ownerTitleSeconds * TPS, fadeOutDuration: 10 });
    });
  }
}, 10);

// --- /plot ------------------------------------------------------------------------------
function trust(player, name, add) {
  if (!inMineblox(player)) return player.sendMessage("§cStell dich dafür auf dein Plot in der Plotwelt.");
  const c = cellAt(player.location.x, player.location.z);
  const d = c.kind === "plot" ? getPlot(c.gx, c.gz) : undefined;
  if (!d || (d.k !== nameKey(player.name) && !isOp(player))) return player.sendMessage("§cStell dich dafür auf dein eigenes Plot.");
  if (nameKey(name) === d.k) return player.sendMessage("§cDas Plot gehört dir schon.");
  const changed = setTrust(c.gx, c.gz, clean(name), add);
  const n = plotNumber(c.gx, c.gz, d.o);
  if (!changed) return player.sendMessage(add ? `§e${clean(name)} hat auf Plot ${n} schon Rechte.` : `§e${clean(name)} hatte auf Plot ${n} keine Rechte.`);
  player.sendMessage(add ? `§a${clean(name)} darf jetzt auf deinem Plot ${n} bauen.` : `§a${clean(name)} darf auf deinem Plot ${n} nicht mehr bauen.`);
  const other = world.getAllPlayers().find((p) => nameKey(p.name) === nameKey(name));
  if (other) other.sendMessage(add ? `§a${d.o} hat dir Rechte auf Plot ${n} gegeben.` : `§e${d.o} hat dir die Rechte auf Plot ${n} entzogen.`);
}

export function registerPlotCommands(registry) {
  // Nummer als Integer: Bedrock liest eine nackte Zahl nie als Text-Parameter. Rechte deshalb als eigene Befehle /plotb, /plotr.
  registry.registerCommand(
    {
      name: `${NS}:plot`,
      description: "/plot <Name> [1-10]: zum Plot. Rechte: /plotb <Name> geben, /plotr <Name> entziehen",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      mandatoryParameters: [{ name: "name", type: CustomCommandParamType.String }],
      optionalParameters: [{ name: "nummer", type: CustomCommandParamType.Integer }],
    },
    (origin, a, b) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      const cmd = String(a ?? "").toLowerCase();
      if (cmd === "b" || cmd === "r") return fail(`Rechte gehen jetzt mit /plot${cmd} <Name>`);
      const n = b === undefined ? 1 : Number(b);
      if (!Number.isInteger(n) || n < 1 || n > M.maxPlots) return fail(`Nummer 1 bis ${M.maxPlots}`);
      const list = plotsOf(a);
      if (!list.length) return fail(`${clean(a)} hat keine Plots.`);
      if (n > list.length) return fail(`${list[0].d.o} hat nur ${list.length} Plot${list.length === 1 ? "" : "s"}.`);
      const t = list[n - 1];
      system.run(() => sendToPlot(p, t.gx, t.gz).catch(() => {}));
      return ok(`Plot ${n} von ${t.d.o}`);
    }
  );
  for (const [cmd, give] of [["plotb", true], ["plotr", false]]) {
    registry.registerCommand(
      {
        name: `${NS}:${cmd}`,
        description: give ? "/plotb <Name>: darf auf deinem Plot bauen" : "/plotr <Name>: Baurecht auf deinem Plot entziehen",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false,
        mandatoryParameters: [{ name: "name", type: CustomCommandParamType.String }],
      },
      (origin, name) => {
        const p = origin.sourceEntity;
        if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
        if (!name) return fail(`Name fehlt: /${cmd} <Name>`);
        system.run(() => safe(`/${cmd}`, () => trust(p, name, give)));
        return ok();
      }
    );
  }
}

export function forgetPlots(playerId) {
  lastPlot.delete(playerId);
  lastSymbol.delete(playerId);
}
