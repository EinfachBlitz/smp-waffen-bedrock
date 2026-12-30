// Stub-Test Wirtschaft (W1): Konten, Seitenleiste, /day mine, /pay, /mine drop
import * as M from "./mock.mjs";
const warns = []; console.warn = (m) => warns.push(m);
let fails = 0;
const check = (name, cond, extra = "") => { if (!cond) fails++; console.log(`${cond ? "ok " : "FEHLER"} ${name}${extra ? " – " + extra : ""}`); };
const msgs = [];
const mk = (id, op = false) => M.__fill({ id, name: id, typeId: "minecraft:player", isValid: true, playerPermissionLevel: op ? 2 : 1,
  sendMessage: (m) => msgs.push(`${id}:${m}`) });
const A = mk("Anna"), B = mk("Bo"), O = mk("Olli", true);
M.world.getAllPlayers = () => [A, B, O];
let now = Date.UTC(2026, 11, 13, 12, 0); Date.now = () => now;
const E = await import("./scripts/economy.js");
const reg = {}; E.registerEconomyCommands(M.__registry(reg).customCommandRegistry);
const fire = (name, ev) => { for (const fn of M.__subs[name] ?? []) fn(ev); };
const run = () => M.__advance(2);
const acc = (n) => E.account(n);

// Tag-Grenzen (MEZ/MESZ)
check("Tag MEZ 23:30 UTC = nächster Tag", E.dayKey(Date.UTC(2026, 11, 13, 23, 30)) === "2026-12-14");
check("Tag MESZ 22:30 UTC = nächster Tag", E.dayKey(Date.UTC(2026, 6, 13, 22, 30)) === "2026-07-14");
check("Tag MESZ 21:30 UTC = gleicher Tag", E.dayKey(Date.UTC(2026, 6, 13, 21, 30)) === "2026-07-13");
check("Belohnungen 1/5/10/15/20", [1, 5, 10, 15, 20].map((n) => JSON.stringify(E.dayReward(n))).join(" ") ===
  '{"mine":100} {"mine":200} {"mine":300,"amethyst":10} {"mine":200} {"mine":300,"amethyst":10}');

// Beitritt: Startguthaben, Punkte
for (const p of [A, B, O]) fire("playerSpawn", { player: p, initialSpawn: true });
check("Startguthaben 1000", acc("Anna").m === 1000 && acc("anna").a === 0);
check("Punkte Mine gesetzt", M.__objs.smpw_mine?.scores.Anna === 1000, JSON.stringify(M.__objs.smpw_mine?.scores));
check("Op gemerkt", acc("Olli").o === true && acc("Anna").o === false);
fire("playerSpawn", { player: A, initialSpawn: true });
check("Zweiter Beitritt: kein neues Startguthaben", acc("Anna").m === 1000);

// /day mine
reg["cmd:smpw:day"]({ sourceEntity: A }, "mine"); run();
check("/day mine Tag 1: +100", acc("Anna").m === 1100 && acc("Anna").d === 1, msgs.at(-1));
reg["cmd:smpw:day"]({ sourceEntity: A }, "mine"); run();
check("/day mine zweimal am Tag: nein", acc("Anna").m === 1100 && /schon/.test(msgs.at(-1)));
for (let d = 2; d <= 10; d++) { now += 86400e3; reg["cmd:smpw:day"]({ sourceEntity: A }, "mine"); run(); }
check("Tag 2–10: 7×100 + 200 + 300 = +1200 Mine, 10 Amethysten", acc("Anna").m === 1100 + 1200 && acc("Anna").a === 10, `${acc("Anna").m}/${acc("Anna").a}`);
now += 5 * 86400e3; reg["cmd:smpw:day"]({ sourceEntity: A }, "mine"); run();
check("Lücke zählt nicht zurück: Tag 11 = 100", acc("Anna").d === 11 && acc("Anna").m === 2400);

// /pay
// Bedrock: nackte Zahlen passen nie in einen String-Parameter → kein Befehl darf Zahlen als String erwarten
const numStr = Object.entries(reg).filter(([k]) => k.startsWith("def:")).flatMap(([, d]) => [...(d.mandatoryParameters ?? []), ...(d.optionalParameters ?? [])].filter((x) => /betrag|nummer|anzahl/i.test(x.name) && x.type === "String").map((x) => `${d.name}/${x.name}`));
check("Beträge/Nummern sind Integer-Parameter", numStr.length === 0, numStr.join(", "));
let r = reg["cmd:smpw:pay"]({ sourceEntity: A }, 300, "bo"); run();
check("/pay 300 bo", r.status === 0 && acc("Anna").m === 2100 && acc("Bo").m === 1300, r.message);
check("Empfänger bekommt Nachricht", msgs.some((m) => m.startsWith("Bo:") && /300 Mine/.test(m)));
r = reg["cmd:smpw:apay"]({ sourceEntity: A }, 4, "Bo"); run();
check("/apay 4 Bo", r.status === 0 && acc("Anna").a === 6 && acc("Bo").a === 4, r.message);
r = reg["cmd:smpw:apay"]({ sourceEntity: A }, 7, "Bo");
check("/apay mehr als vorhanden: nein", r.status === 1 && acc("Anna").a === 6, r.message);
r = reg["cmd:smpw:pay"]({ sourceEntity: A }, 999999, "Bo");
check("/pay zu viel: nein", r.status === 1 && acc("Anna").m === 2100);
r = reg["cmd:smpw:pay"]({ sourceEntity: A }, -5, "Bo");
check("/pay negativ: nein", r.status === 1);
r = reg["cmd:smpw:pay"]({ sourceEntity: A }, 5, "Niemand");
check("/pay an Unbekannt: nein", r.status === 1, r.message);
r = reg["cmd:smpw:pay"]({ sourceEntity: A }, 5, "anna");
check("/pay an sich selbst: nein", r.status === 1);

// /mine drop
r = reg["cmd:smpw:mine"]({ sourceEntity: A }, "drop", 100);
check("/mine drop ohne Op: nein", r.status === 1 && acc("Anna").m === 2100);
r = reg["cmd:smpw:mine"]({ sourceEntity: O }, "drop", 5000); run();
check("/mine drop 5000 (Op)", r.status === 0 && acc("Olli").m === 6000);
r = reg["cmd:smpw:mine"]({ sourceEntity: O }, "adrop", 70); run();
check("/mine adrop 70 (Op)", r.status === 0 && acc("Olli").a === 70 && M.__objs.smpw_amethyst.scores.Olli === 70);
r = reg["cmd:smpw:mine"]({ sourceEntity: O }, "drop", 0);
check("/mine drop 0: Hilfe", r.status === 1);

// Seitenleiste reihum
await import("./scripts/extras.js");
M.__advance(15 * 20 * 4 + 5);
check("Seitenleiste reihum", M.__sidebar.slice(0, 5).join(" ") === "smpw_kills smpw_deaths smpw_mine smpw_amethyst smpw_kills", M.__sidebar.slice(0, 5).join(" "));

const max = 2_000_000_000;
const beforeLimit = E.account("Anna").m;
check("Überlauf wird abgelehnt", !E.change("Anna", max, 0) && E.account("Anna").m === beforeLimit);
const boBefore = acc("Bo");
M.world.setDynamicProperty("smpw:eco:bo", JSON.stringify({ ...boBefore, m: max - 10 }));
reg["cmd:smpw:pay"]({ sourceEntity: A }, 100, "Bo"); run();
check("Überweisung über das Limit bleibt auf beiden Konten unverändert", acc("Anna").m === beforeLimit && acc("Bo").m === max - 10);
M.world.setDynamicProperty("smpw:eco:bo", JSON.stringify(boBefore));
const savedWrite = M.world.setDynamicProperty, warnsBefore = warns.length;
M.world.setDynamicProperty = (key, value) => { if (key === "smpw:eco:bo") throw new Error("Zielkonto nicht beschreibbar"); savedWrite(key, value); };
reg["cmd:smpw:pay"]({ sourceEntity: A }, 100, "Bo"); run();
M.world.setDynamicProperty = savedWrite;
check("Fehler beim Zielkonto bucht zurück", acc("Anna").m === beforeLimit && acc("Bo").m === boBefore.m);

M.world.setDynamicProperty = () => { throw new Error("Schreibfehler"); };
const writeFailed = !E.change("Anna", 1, 0);
M.world.setDynamicProperty = savedWrite;
check("Schreibfehler wird nicht als Erfolg gemeldet", writeFailed && E.account("Anna").m === beforeLimit);
M.world.setDynamicProperty("smpw:eco:bo", "{kaputt");
for (const fn of M.__subs.playerSpawn) fn({ player: B, initialSpawn: true });
check("Unlesbares Konto wird beim Beitritt nicht überschrieben", M.world.getDynamicProperty("smpw:eco:bo") === "{kaputt");
M.world.setDynamicProperty("smpw:eco:bo", JSON.stringify(boBefore));
warns.length = warnsBefore; // Warnungen der absichtlichen Fehler

console.log(`Fehler: ${fails} | Warnungen: ${warns.length}`, warns.slice(0, 5));

if (fails) process.exitCode = 1;
