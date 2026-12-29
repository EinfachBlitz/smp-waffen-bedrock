// SMP Waffen – Ränge, Owner, Bann und die Befehle /fly, /rang, /rangweg, /bann, /entbann (Wünsche EinfachBlitz).
// Ränge (13.12.2026): mehrere kaufbare Ränge je Spieler (/rang = Shop, /rang list = Übersicht), dazu höchstens ein Team-Rang (nur Owner).
// Owner sind nur noch die eingetragenen (13.12.: Ops nicht mehr automatisch). Owner nur über die Server-Konsole
// (Namen stehen nie im Code oder im Git):
//   scriptevent smpw:owner add <Name>   …del <Name>   …clear   …list
// Das Admin-Webinterface (mc_world.sh owners …) schickt diese Befehle an die Konsole.
// Gespeichert wird alles in der Welt (Dynamic Properties), Namen klein geschrieben.

import { giveItem } from "./ui.js";
import {
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, PlayerPermissionLevel, ScriptEventSource, system, world,
} from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { NS, OWNER_RANK, RANKS, TEAM_RANKS } from "./config.js";
import { safe } from "./util.js";
import { account, allAccounts, change } from "./economy.js";

const P_OWNERS = `${NS}:owners`;
const P_RANKS = `${NS}:ranks`;
const P_BANS = `${NS}:bans`;
const P_TEAM = `${NS}:team`;
const ALL = { ...RANKS, ...TEAM_RANKS, owner: OWNER_RANK };
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const key = (name) => String(name ?? "").trim().toLowerCase();
function load(prop, fallback) {
  return safe("Daten lesen", () => JSON.parse(world.getDynamicProperty(prop) ?? "null")) ?? fallback;
}
function store(prop, value) {
  safe("Daten schreiben", () => world.setDynamicProperty(prop, JSON.stringify(value)));
}

const isOp = (p) => (p?.playerPermissionLevel ?? 0) >= PlayerPermissionLevel.Operator;

/** Owner = in der Owner-Liste (seit 13.12.2026 nicht mehr automatisch jeder Operator) */
export function isOwner(player) {
  return load(P_OWNERS, []).includes(key(player.name));
}
/** Gekaufte/vergebene Ränge (Schlüssel aus RANKS), Reihenfolge wie RANKS. Alt: ein Rang als Text → Liste */
export function ranksOf(playerOrName) {
  const v = load(P_RANKS, {})[key(playerOrName?.name ?? playerOrName)];
  const list = Array.isArray(v) ? v : v ? [v] : [];
  return Object.keys(RANKS).filter((r) => list.includes(r));
}
export const hasRank = (player, r) => ranksOf(player).includes(r);
export function teamRankOf(playerOrName) {
  const t = load(P_TEAM, {})[key(playerOrName?.name ?? playerOrName)];
  return TEAM_RANKS[t] ? t : undefined;
}
/** Angezeigter Rang: Owner, sonst Team-Rang, sonst der beste gekaufte Rang */
export function rankOf(player) {
  if (isOwner(player)) return "owner";
  return teamRankOf(player) ?? ranksOf(player)[0];
}
export function canFly(player) {
  return isOwner(player) || ranksOf(player).some((r) => RANKS[r].fly);
}
function addRank(name, r) {
  const all = load(P_RANKS, {});
  const list = ranksOf(name);
  if (!list.includes(r)) list.push(r);
  all[key(name)] = list;
  store(P_RANKS, all);
}
function removeRank(name, r) {
  const all = load(P_RANKS, {});
  all[key(name)] = ranksOf(name).filter((x) => x !== r);
  if (!all[key(name)].length) delete all[key(name)];
  store(P_RANKS, all);
}
function setTeam(name, t) {
  const all = load(P_TEAM, {});
  if (t) all[key(name)] = t;
  else delete all[key(name)];
  store(P_TEAM, all);
}

const RAINBOW = ["§c", "§6", "§e", "§a", "§b", "§9", "§d"];
/** Text in Rangfarbe (Owner: Regenbogen, verschiebt sich mit `shift`) */
export function colored(text, rank, shift = 0) {
  const c = ALL[rank]?.color;
  if (!c) return `§f${text}`;
  if (c !== "rainbow") return `${c}${text}`;
  return [...text].map((ch, i) => RAINBOW[(i + shift) % RAINBOW.length] + ch).join("");
}
export function rankLabel(rank, shift = 0) {
  return rank ? colored(ALL[rank].name, rank, shift) : "";
}

// --- Bann ------------------------------------------------------------------------------
function parseDuration(s) {
  const m = /^(\d{1,4})\s*([mhdw])$/i.exec(String(s ?? "").trim());
  if (!m) return undefined;
  const n = Number(m[1]);
  const unit = { m: 60e3, h: 3600e3, d: 86400e3, w: 7 * 86400e3 }[m[2].toLowerCase()];
  return n > 0 ? n * unit : undefined;
}
function untilText(ms) {
  const d = new Date(ms);
  const p = (x) => String(x).padStart(2, "0");
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}. ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}
const clean = (s) => String(s ?? "").replace(/[§"\\\n\r]/g, "").slice(0, 80);

function kick(name, reason) {
  safe("Kick", () => world.getDimension("overworld").runCommand(`kick "${clean(name)}" ${clean(reason)}`));
}
function banOf(name) {
  const bans = load(P_BANS, {});
  const b = bans[key(name)];
  if (!b) return undefined;
  if (b.until <= Date.now()) {
    delete bans[key(name)];
    store(P_BANS, bans);
    return undefined;
  }
  return b;
}
function banReason(b) {
  return `Gebannt bis ${untilText(b.until)}${b.reason ? ` – ${b.reason}` : ""}`;
}

world.afterEvents.playerSpawn.subscribe((ev) => {
  safe("Bann prüfen", () => {
    if (!ev.initialSpawn || isOp(ev.player)) return; // Ops/Owner werden nie ausgesperrt
    const b = banOf(ev.player.name);
    if (b) kick(ev.player.name, banReason(b));
  });
});

// --- Befehle ------------------------------------------------------------------------------
const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });
function ownerOnly(origin) {
  const p = origin.sourceEntity;
  if (p?.typeId !== "minecraft:player") return "Nur im Spiel möglich.";
  if (!isOwner(p)) return "Das dürfen nur Owner.";
  return undefined;
}
const onlinePlayer = (name) => world.getAllPlayers().find((p) => key(p.name) === key(name));
let flyHandler = () => fail("Fliegen ist gerade nicht verfügbar.");
/** fly.js meldet hier seinen Befehl an: (player) → Ergebnis-Text oder Fehler */
export function setFlyHandler(fn) {
  flyHandler = fn;
}

// --- Menüs: Shop (/rang) und Übersicht (/rang list) ------------------------------------------
function show(player, form, onSelect, retry = 2) {
  form
    .show(player)
    .then((r) => {
      if (r.canceled) {
        if (r.cancelationReason === "UserBusy" && retry > 0) system.runTimeout(() => show(player, form, onSelect, retry - 1), 10);
        return;
      }
      if (r.selection !== undefined) safe("Rang-Menü", () => onSelect(r.selection));
    })
    .catch((e) => console.warn(`[${NS}] Rang-Menü: ${e?.message ?? e}`));
}

export function openRankShop(player) {
  const own = ranksOf(player);
  const keys = Object.keys(RANKS);
  const form = new ActionFormData().title("Ränge").body(`Deine Amethysten: ${fmt(account(player.name)?.a ?? 0)}`);
  for (const r of keys) {
    const R = RANKS[r];
    form.button(`${R.color}§l${R.name}§r\n${own.includes(r) ? "§2✔ gehört dir" : `§8${fmt(R.price)} Amethysten`}`);
  }
  show(player, form, (i) => {
    const r = keys[i];
    if (own.includes(r)) return player.sendMessage(`§7${RANKS[r].name} gehört dir schon.`);
    const R = RANKS[r];
    const confirm = new ActionFormData()
      .title(`${R.name} kaufen?`)
      .body(`${R.desc}\n\nPreis: ${fmt(R.price)} Amethysten\nDu hast: ${fmt(account(player.name)?.a ?? 0)}`)
      .button("§2Kaufen")
      .button("Abbrechen");
    show(player, confirm, (j) => j === 0 && buyRank(player, r));
  });
}

export function buyRank(player, r) {
  const R = RANKS[r];
  if (!R || hasRank(player, r)) return false;
  if (!change(player.name, 0, -R.price)) {
    player.sendMessage(`§cDafür brauchst du ${fmt(R.price)} Amethysten.`);
    return false;
  }
  addRank(player.name, r);
  if (R.item) safe("Rang-Gegenstand", () => giveItem(player, R.item, 1)); // MineBlox: Krone
  if (R.payOps) {
    // Preis geht gleichmäßig an die Konten der Ops (Op-Kennzeichen vom letzten Beitritt), Rest an den ersten
    const ops = allAccounts().filter((a) => a.o && key(a.n) !== key(player.name));
    if (ops.length) {
      const share = Math.floor(R.price / ops.length);
      ops.forEach((a, i) => change(a.n, 0, share + (i === 0 ? R.price - share * ops.length : 0)));
    }
  }
  player.sendMessage(`§aDu hast jetzt den Rang ${rankLabel(r)}§a!`);
  return true;
}

export function openRankList(player) {
  const lines = Object.values(RANKS).map((R) => `${R.color}§l${R.name}§r §8– ${fmt(R.price)} Amethysten\n§7${R.desc}`);
  const team = Object.values(TEAM_RANKS).map((R) => `${R.color}${R.name}`).join("§7, ");
  const form = new ActionFormData()
    .title("Alle Ränge")
    .body(`${lines.join("\n\n")}\n\n§7Team-Ränge (nur Owner vergeben): ${team}`)
    .button("Schließen");
  show(player, form, () => {});
}

export function registerRankCommands(registry) {
  registry.registerEnum(`${NS}:rang`, [...Object.keys(RANKS), ...Object.keys(TEAM_RANKS), "keiner"]);

  registry.registerCommand(
    { name: `${NS}:fly`, description: "10 Minuten fliegen (Jukebox, EnderDrache, Owner)", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    (origin) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      if (!canFly(p)) return fail("Fliegen dürfen nur Jukebox, EnderDrache und Owner.");
      system.run(() => safe("/fly", () => flyHandler(p)));
      return ok();
    }
  );

  // /rang = Shop, /rang list = Übersicht, /rang <Spieler> <Rang> = vergeben (Owner; Team-Rang ersetzt den alten, „keiner“ = alle weg)
  registry.registerCommand(
    {
      name: `${NS}:rang`, description: "Ränge kaufen (/rang), Übersicht (/rang list), Owner: /rang <Spieler> <Rang>",
      permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
      optionalParameters: [{ name: "spieler_oder_list", type: CustomCommandParamType.String }, { name: `${NS}:rang`, type: CustomCommandParamType.Enum }],
    },
    (origin, name, rank) => {
      const p = origin.sourceEntity;
      if (name === undefined || (key(name) === "list" && rank === undefined)) {
        if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
        system.run(() => safe("/rang Menü", () => (name === undefined ? openRankShop(p) : openRankList(p))));
        return ok();
      }
      const err = ownerOnly(origin);
      if (err) return fail(err);
      if (rank === undefined) return fail("So geht es: /rang, /rang list oder (Owner) /rang <Spieler> <Rang>");
      system.run(() => safe("/rang", () => {
        if (rank === "keiner") {
          const all = load(P_RANKS, {});
          delete all[key(name)];
          store(P_RANKS, all);
          setTeam(name, undefined);
        } else if (TEAM_RANKS[rank]) setTeam(name, rank);
        else addRank(name, rank);
        const target = onlinePlayer(name);
        if (target) target.sendMessage(rank === "keiner" ? "§7Deine Ränge wurden entfernt." : `§7Neuer Rang: ${rankLabel(rank)}`);
      }));
      return ok(rank === "keiner" ? `Ränge von ${clean(name)} entfernt.` : `${clean(name)} hat jetzt ${ALL[rank].name}.`);
    }
  );

  registry.registerCommand(
    {
      name: `${NS}:rangweg`, description: "Einen Rang wegnehmen (nur Owner)", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
      mandatoryParameters: [{ name: "spieler", type: CustomCommandParamType.String }, { name: `${NS}:rang`, type: CustomCommandParamType.Enum }],
    },
    (origin, name, rank) => {
      const err = ownerOnly(origin);
      if (err) return fail(err);
      if (rank === "keiner") return fail("Für alle Ränge: /rang <Spieler> keiner");
      system.run(() => safe("/rangweg", () => (TEAM_RANKS[rank] ? teamRankOf(name) === rank && setTeam(name, undefined) : removeRank(name, rank))));
      return ok(`${ALL[rank].name} von ${clean(name)} entfernt.`);
    }
  );

  registry.registerCommand(
    {
      name: `${NS}:bann`, description: "Spieler bannen, z. B. /bann Name 2h Grund (nur Owner)", permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      mandatoryParameters: [{ name: "spieler", type: CustomCommandParamType.String }, { name: "zeit", type: CustomCommandParamType.String }],
      optionalParameters: [{ name: "grund", type: CustomCommandParamType.String }],
    },
    (origin, name, time, reason) => {
      const err = ownerOnly(origin);
      if (err) return fail(err);
      const ms = parseDuration(time);
      if (!ms) return fail("Zeit bitte so angeben: 30m, 2h, 3d oder 1w.");
      if (load(P_OWNERS, []).includes(key(name))) return fail("Owner kann man nicht bannen.");
      const target = onlinePlayer(name);
      if (target && isOp(target)) return fail("Operatoren kann man nicht bannen.");
      const b = { until: Date.now() + ms, reason: clean(reason) };
      system.run(() => safe("/bann", () => {
        const bans = load(P_BANS, {});
        bans[key(name)] = b;
        store(P_BANS, bans);
        if (target?.isValid) kick(target.name, banReason(b));
      }));
      return ok(`${clean(name)} ist gebannt bis ${untilText(b.until)}.`);
    }
  );

  registry.registerCommand(
    {
      name: `${NS}:entbann`, description: "Bann aufheben (nur Owner)", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
      mandatoryParameters: [{ name: "spieler", type: CustomCommandParamType.String }],
    },
    (origin, name) => {
      const err = ownerOnly(origin);
      if (err) return fail(err);
      if (!load(P_BANS, {})[key(name)]) return fail(`${clean(name)} ist nicht gebannt.`);
      system.run(() => safe("/entbann", () => {
        const bans = load(P_BANS, {});
        delete bans[key(name)];
        store(P_BANS, bans);
      }));
      return ok(`Bann von ${clean(name)} aufgehoben.`);
    }
  );
}

// --- Owner nur über die Server-Konsole ------------------------------------------------------
system.afterEvents.scriptEventReceive.subscribe((ev) => {
  safe("Owner verwalten", () => {
    if (ev.id !== `${NS}:owner`) return;
    if (ev.sourceType !== ScriptEventSource.Server) return; // nicht aus dem Spiel, nur Konsole
    const [cmd, ...rest] = ev.message.trim().split(/\s+/);
    const name = key(rest.join(" "));
    let owners = load(P_OWNERS, []);
    if (cmd === "list") return console.log(`[${NS}] Owner: ${owners.length}`); // nur die Anzahl ins Log
    if (cmd === "clear") {
      store(P_OWNERS, []);
      return console.log(`[${NS}] Owner geleert`);
    }
    if (!name || (cmd !== "add" && cmd !== "del")) return console.warn(`[${NS}] scriptevent ${NS}:owner add|del|list <Name>`);
    if (cmd === "add" && !owners.includes(name)) owners.push(name);
    if (cmd === "del") owners = owners.filter((o) => o !== name);
    store(P_OWNERS, owners);
    console.log(`[${NS}] Owner gespeichert: ${owners.length}`);
  });
}, { namespaces: [NS] });
