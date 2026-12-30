// SMP Waffen – Wirtschaft (Wunsch EinfachBlitz 13.12.2026): Mine und Amethysten, Seitenleiste, /day mine, /pay, /apay, /mine drop|adrop.
// Konten liegen in der Welt (Dynamic Property je Spieler, Name klein geschrieben), nie im Code oder im Git.
// Die Seitenleiste (extras.js) zeigt reihum Kills, Tode, Mine, Amethysten; hier werden nur die Punkte gesetzt.

import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, PlayerPermissionLevel, system, world } from "@minecraft/server";
import { ECONOMY as E, NS } from "./config.js";
import { debug, safe } from "./util.js";
import { scoreObjective } from "./extras.js";

const P_ACC = `${NS}:eco:`; // + Name klein → { n, m, a, d, l, o }
const key = (name) => String(name ?? "").trim().toLowerCase();
const clamp = (v) => Math.max(0, Math.min(E.max, Math.floor(v)));
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const isOp = (p) => (p?.playerPermissionLevel ?? 0) >= PlayerPermissionLevel.Operator || (p?.commandPermissionLevel ?? 0) >= CommandPermissionLevel.GameDirectors;

/** Datum in Deutschland (MEZ/MESZ) als JJJJ-MM-TT – ein „Tag“ für /day mine */
export function dayKey(ms = Date.now()) {
  const y = new Date(ms).getUTCFullYear();
  const lastSunday = (month) => {
    const t = new Date(Date.UTC(y, month + 1, 0, 1)); // letzter Tag des Monats, 01:00 UTC
    t.setUTCDate(t.getUTCDate() - t.getUTCDay());
    return t.getTime();
  };
  const offset = ms >= lastSunday(2) && ms < lastSunday(9) ? 2 : 1;
  return new Date(ms + offset * 3600e3).toISOString().slice(0, 10);
}

// --- Konten ----------------------------------------------------------------------------
export function account(name) {
  return safe("Konto lesen", () => JSON.parse(world.getDynamicProperty(P_ACC + key(name)) ?? "null")) ?? undefined;
}
/** Gibt false zurück, wenn das Schreiben scheitert */
function save(acc) {
  const ok = safe("Konto schreiben", () => {
    world.setDynamicProperty(P_ACC + key(acc.n), JSON.stringify(acc));
    return true;
  }) ?? false;
  if (!ok) return false;
  const p = world.getAllPlayers().find((x) => key(x.name) === key(acc.n));
  if (p) showScores(p, acc);
  return true;
}
/** Alle Konten (für Ops-Auszahlung u. Ä.) */
export function allAccounts() {
  return (safe("Konten", () => world.getDynamicPropertyIds()) ?? [])
    .filter((id) => id.startsWith(P_ACC))
    .map((id) => safe("Konto", () => JSON.parse(world.getDynamicProperty(id))))
    .filter(Boolean);
}
function showScores(p, acc) {
  safe("Punkte Mine", () => scoreObjective("mine")?.setScore(p, clamp(acc.m)));
  safe("Punkte Amethysten", () => scoreObjective("amethyst")?.setScore(p, clamp(acc.a)));
}

/** Betrag gutschreiben (negativ = abziehen). Gibt false zurück, wenn das Konto fehlt, nicht reicht, voll ist oder nicht gespeichert werden kann. */
export function change(name, mine = 0, amethyst = 0) {
  const acc = account(name);
  if (!acc || !Number.isSafeInteger(mine) || !Number.isSafeInteger(amethyst) ||
      acc.m + mine < 0 || acc.a + amethyst < 0 || acc.m + mine > E.max || acc.a + amethyst > E.max) return false;
  acc.m = clamp(acc.m + mine);
  acc.a = clamp(acc.a + amethyst);
  return save(acc);
}

// Beitritt: Konto anlegen (Startguthaben), Op-Kennzeichen merken, Punkte setzen
world.afterEvents.playerSpawn.subscribe((ev) =>
  safe("Konto Beitritt", () => {
    if (!ev.initialSpawn) return;
    const p = ev.player;
    let acc = account(p.name);
    if (!acc && world.getDynamicProperty(P_ACC + key(p.name))) return console.warn(`[${NS}] Konto nicht lesbar, wird nicht überschrieben`);
    if (!acc) {
      acc = { n: p.name, m: E.startMine, a: 0, d: 0, l: "" };
      debug(`Konto angelegt (${E.startMine} Mine)`);
    }
    acc.n = p.name;
    acc.o = isOp(p);
    save(acc);
  })
);

// --- /day mine --------------------------------------------------------------------------
/** Belohnung für den n-ten Abholtag */
export function dayReward(n) {
  if (n % 10 === 0) return E.day.tenth;
  if (n % 5 === 0) return E.day.fifth;
  return E.day.normal;
}
function claimDay(p) {
  const acc = account(p.name);
  if (!acc) return p.sendMessage("§cDein Konto fehlt noch – bitte einmal neu beitreten.");
  const today = dayKey();
  if (acc.l === today) return p.sendMessage("§cDu hast deine Belohnung heute schon abgeholt. Morgen wieder!");
  acc.d = (acc.d ?? 0) + 1;
  acc.l = today;
  const r = dayReward(acc.d);
  acc.m = clamp(acc.m + r.mine);
  acc.a = clamp(acc.a + (r.amethyst ?? 0));
  if (!save(acc)) return p.sendMessage("§cDas hat nicht geklappt, versuch es gleich noch einmal.");
  p.sendMessage(`§aTag ${acc.d}: +${fmt(r.mine)} Mine${r.amethyst ? ` und +${r.amethyst} Amethysten` : ""}!`);
}

// --- Befehle -----------------------------------------------------------------------------
const ok = (message) => ({ status: CustomCommandStatus.Success, message });
const fail = (message) => ({ status: CustomCommandStatus.Failure, message });
const amount = (s) => (/^\d{1,10}$/.test(String(s ?? "").trim()) ? Number(s) : NaN);
const clean = (s) => String(s ?? "").replace(/[§"\\\n\r]/g, "").slice(0, 32);

export function registerEconomyCommands(registry) {
  registry.registerEnum(`${NS}:day_art`, ["mine"]);
  registry.registerCommand(
    {
      name: `${NS}:day`, description: "Tägliche Belohnung abholen: /day mine", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
      mandatoryParameters: [{ name: `${NS}:day_art`, type: CustomCommandParamType.Enum }],
    },
    (origin) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      system.run(() => safe("/day", () => claimDay(p)));
      return ok();
    }
  );

  // Bedrock liest eine nackte Zahl nie als Text-Parameter („Syntaxfehler: Unerwartetes 1000“, Test 14.12.):
  // Beträge sind deshalb Integer an fester Stelle, Amethysten bekommen eigene Wörter: /apay, /mine adrop.
  // /pay <Betrag> <Name>  |  /apay <Betrag> <Name>
  for (const ame of [false, true]) {
    const cmd = ame ? "apay" : "pay";
    const what = ame ? "Amethysten" : "Mine";
    registry.registerCommand(
      {
        name: `${NS}:${cmd}`, description: `${what} schicken: /${cmd} <Betrag> <Name>`,
        permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
        mandatoryParameters: [{ name: "betrag", type: CustomCommandParamType.Integer }, { name: "name", type: CustomCommandParamType.String }],
      },
      (origin, betrag, to) => {
        const p = origin.sourceEntity;
        if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
        const n = amount(betrag);
        if (!(n > 0) || !to) return fail(`So geht es: /${cmd} <Betrag> <Name>`);
        if (key(to) === key(p.name)) return fail("An dich selbst geht nicht.");
        const target = account(to);
        if (!target) return fail(`${clean(to)} kenne ich nicht (noch nie auf dem Server gewesen?).`);
        const own = account(p.name);
        if (!own || (ame ? own.a : own.m) < n) return fail(`Du hast nicht genug ${what}.`);
        system.run(() =>
          safe(`/${cmd}`, () => {
            const recipient = account(target.n);
            if (!recipient || (ame ? recipient.a : recipient.m) + n > E.max)
              return p.sendMessage("§cDas Zielkonto hat nicht genug Platz für diesen Betrag.");
            if (!change(p.name, ame ? 0 : -n, ame ? -n : 0)) return p.sendMessage(`§cDu hast nicht genug ${what}.`);
            if (!change(target.n, ame ? 0 : n, ame ? n : 0)) {
              if (change(p.name, ame ? 0 : n, ame ? n : 0)) return p.sendMessage("§cÜberweisung fehlgeschlagen, du hast alles zurück.");
              console.warn(`[${NS}] Überweisung ${n} ${what}: Rückbuchung fehlgeschlagen`);
              return p.sendMessage("§cÜberweisung fehlgeschlagen. Bitte sag dem Server-Besitzer Bescheid.");
            }
            p.sendMessage(`§a${fmt(n)} ${what} an ${clean(target.n)} geschickt.`);
            const t = world.getAllPlayers().find((x) => key(x.name) === key(target.n));
            if (t) t.sendMessage(`§a${p.name} hat dir ${fmt(n)} ${what} geschickt.`);
          })
        );
        return ok("Überweisung wird bearbeitet.");
      }
    );
  }

  // /mine drop <Betrag>  |  /mine adrop <Betrag>  (nur Ops, an sich selbst)
  registry.registerEnum(`${NS}:mine_art`, ["drop", "adrop"]);
  registry.registerCommand(
    {
      name: `${NS}:mine`, description: "Ops: /mine drop <Betrag> (Mine), /mine adrop <Betrag> (Amethysten)",
      permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
      mandatoryParameters: [{ name: `${NS}:mine_art`, type: CustomCommandParamType.Enum }, { name: "betrag", type: CustomCommandParamType.Integer }],
    },
    (origin, art, betrag) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return fail("Nur im Spiel möglich.");
      debug(`/mine: Stufe ${p.playerPermissionLevel}/${p.commandPermissionLevel}, ${clean(art)} ${clean(betrag)}`);
      if (!isOp(p)) return fail("Das dürfen nur Ops.");
      const ame = art === "adrop";
      const n = amount(betrag);
      if (!(n > 0)) return fail("Bitte einen Betrag über 0 angeben, z. B. /mine drop 1000");
      const what = ame ? "Amethysten" : "Mine";
      system.run(() => safe("/mine drop", () => {
        const done = change(p.name, ame ? 0 : n, ame ? n : 0);
        debug(`/mine drop: ${done ? "gebucht" : "kein Konto"}`);
        p.sendMessage(done ? `§a+${fmt(n)} ${what}` : "§cDein Konto fehlt – bitte einmal neu beitreten.");
      }));
      return ok(`+${fmt(n)} ${what}`);
    }
  );
}
