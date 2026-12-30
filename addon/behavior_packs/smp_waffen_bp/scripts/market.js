// SMP Waffen – Markt /markt (Wunsch EinfachBlitz 13.12.2026): alle Gegenstände des Servers, Kaufen und Verkaufen
// zum vollen Preis (Mine, Ausnahmen: MARKET.noSell), Suche (Deutsch oder Englisch), Möbel und Autos als eigene Listen, Verkaufen aus der Hand.

import { CommandPermissionLevel, CustomCommandStatus, EquipmentSlot, ItemStack, ItemTypes, system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { ECONOMY, MARKET, NS } from "./config.js";
import { debug, safe } from "./util.js";
import { account, change } from "./economy.js";
import { fmt, giveItem, inventory, itemName, show } from "./ui.js";
import { DE, priceOf } from "./prices.js";

let ALL; // [{ id, price }] – einmal beim ersten Öffnen
export function marketItems() {
  if (!ALL) {
    ALL = [];
    for (const t of ItemTypes.getAll()) {
      const price = priceOf(t.id);
      if (price) ALL.push({ id: t.id, price });
    }
    ALL.sort((a, b) => a.id.localeCompare(b.id));
    debug(`Markt: ${ALL.length} Gegenstände`);
  }
  return ALL;
}

const DE_SORTED = [...DE].sort((a, b) => b[0].length - a[0].length);
/** Suchbegriff → je Wort die englischen Teile (deutsche Wortteile werden übersetzt, z. B. diamantschwert → diamond + sword) */
export function searchTerms(query) {
  return String(query ?? "").toLowerCase().split(/\s+/).filter(Boolean).map((w) => {
    const parts = [];
    for (let i = 0; i < w.length;) {
      const hit = DE_SORTED.find(([de]) => w.startsWith(de, i));
      if (hit) {
        parts.push(hit[1]);
        i += hit[0].length;
      } else i++;
    }
    return { raw: w.replace(/ /g, "_"), parts };
  });
}
export function search(query) {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  return marketItems().filter(({ id }) =>
    terms.every((t) => id.includes(t.raw) || (t.parts.length > 0 && t.parts.every((p) => id.includes(p))))
  );
}

const count = (p, id) => {
  const c = inventory(p);
  let n = 0;
  for (let i = 0; c && i < c.size; i++) if (c.getItem(i)?.typeId === id) n += c.getItem(i).amount;
  return n;
};
function take(p, id, amount) {
  const c = inventory(p);
  let left = amount;
  for (let i = 0; c && i < c.size && left > 0; i++) {
    const it = c.getItem(i);
    if (it?.typeId !== id) continue;
    const n = Math.min(left, it.amount);
    if (n === it.amount) c.setItem(i, undefined);
    else {
      it.amount -= n;
      c.setItem(i, it);
    }
    left -= n;
  }
  return amount - left;
}

export function buy(p, id, amount) {
  const price = priceOf(id);
  if (!price || !Number.isInteger(amount) || amount < 1 || amount > Math.min(MARKET.maxAmount, new ItemStack(id, 1).maxAmount * 36)) return false;
  if (!change(p.name, -price * amount, 0)) {
    p.sendMessage(`§cDafür brauchst du ${fmt(price * amount)} Mine.`);
    return false;
  }
  giveItem(p, id, amount);
  p.sendMessage(`§aGekauft: ${amount} × für ${fmt(price * amount)} Mine.`);
  return true;
}
export function sell(p, id, amount) {
  const price = priceOf(id);
  if (!price || !Number.isInteger(amount) || amount < 1) return false;
  if (MARKET.noSell.test(id)) {
    p.sendMessage("§cDiesen Gegenstand kauft der Markt nicht an.");
    return false;
  }
  const want = Math.min(amount, count(p, id));
  if (!want) {
    p.sendMessage("§cDavon hast du nichts im Inventar.");
    return false;
  }
  // Erst prüfen, ob das Konto den Betrag aufnehmen kann, dann Gegenstände nehmen
  const acc = account(p.name);
  if (!acc) {
    p.sendMessage("§cDein Konto ist gerade nicht erreichbar. Nichts verkauft.");
    return false;
  }
  if (acc.m + price * want > ECONOMY.max) {
    p.sendMessage("§cSo viel Mine passt nicht mehr auf dein Konto. Nichts verkauft.");
    return false;
  }
  const n = take(p, id, want);
  if (!change(p.name, price * n, 0)) {
    giveItem(p, id, n);
    p.sendMessage("§cDas hat nicht geklappt, du hast deine Gegenstände zurück.");
    return false;
  }
  p.sendMessage(`§aVerkauft: ${n} × für ${fmt(price * n)} Mine.`);
  return true;
}

function itemMenu(p, id) {
  const price = priceOf(id);
  const have = count(p, id);
  const mine = account(p.name)?.m ?? 0;
  const form = new ModalFormData()
    .title({ rawtext: [itemName(id)] })
    .dropdown(`Preis: ${fmt(price)} Mine je Stück\nDein Konto: ${fmt(mine)} Mine · im Inventar: ${have}`, ["Kaufen", "Verkaufen"], { defaultValueIndex: 0 })
    .textField("Anzahl", "z. B. 64", { defaultValue: "1" });
  show(p, form, (r) => {
    const [mode, raw] = r.formValues ?? [];
    const n = Math.floor(Number(String(raw).trim()));
    if (!Number.isFinite(n) || n < 1) return p.sendMessage("§cBitte eine Anzahl ab 1 eingeben.");
    const limit = Math.min(MARKET.maxAmount, new ItemStack(id, 1).maxAmount * 36);
    if (n > limit) return p.sendMessage(`§cHöchstens ${limit} auf einmal.`);
    if (mode === 0) buy(p, id, n);
    else sell(p, id, n);
  }, "Markt-Gegenstand");
}

function listMenu(p, title, items, page = 0) {
  if (!items.length) return p.sendMessage("§7Nichts gefunden. Tipp: deutsche oder englische Namen, z. B. „diamant“, „eisenhelm“, „sofa“.");
  const pages = Math.ceil(items.length / MARKET.maxResults);
  const shown = items.slice(page * MARKET.maxResults, (page + 1) * MARKET.maxResults);
  const form = new ActionFormData().title(title).body(`${items.length} Treffer · Seite ${page + 1} von ${pages}`);
  for (const it of shown) form.button({ rawtext: [itemName(it.id), { text: `\n§8${fmt(it.price)} Mine` }] });
  if (page > 0) form.button("Zurück");
  if (page + 1 < pages) form.button("Weiter");
  show(p, form, (r) => {
    if (r.selection === undefined) return;
    if (r.selection < shown.length) return itemMenu(p, shown[r.selection].id);
    if (page > 0 && r.selection === shown.length) return listMenu(p, title, items, page - 1);
    if (page + 1 < pages) return listMenu(p, title, items, page + 1);
  }, "Markt-Liste");
}

export function openMarket(p) {
  const mine = account(p.name)?.m ?? 0;
  const form = new ActionFormData()
    .title("Markt")
    .body(`Dein Konto: §6${fmt(mine)} Mine§r\nKaufen und Verkaufen zum vollen Preis.`)
    .button("Suchen")
    .button("Möbel")
    .button("Autos")
    .button("Gegenstand in der Hand verkaufen");
  show(p, form, (r) => {
    switch (r.selection) {
      case 0:
        show(p, new ModalFormData().title("Markt – Suchen").textField("Name (Deutsch oder Englisch)", "z. B. diamant, eisenhelm, sofa"),
          (s) => listMenu(p, "Suchergebnis", search(s.formValues?.[0])), "Markt-Suche");
        break;
      case 1:
        listMenu(p, "Möbel", marketItems().filter((i) => i.id.startsWith(`${NS}:f_`)));
        break;
      case 2:
        listMenu(p, "Autos", marketItems().filter((i) => i.id.startsWith(`${NS}:car_`)));
        break;
      case 3: {
        const it = p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand);
        if (!it) return p.sendMessage("§7Du hast nichts in der Hand.");
        if (!priceOf(it.typeId)) return p.sendMessage("§cDas kauft der Markt nicht.");
        itemMenu(p, it.typeId);
        break;
      }
    }
  }, "Markt");
}

export function registerMarketCommands(registry) {
  registry.registerCommand(
    { name: `${NS}:markt`, description: "Markt: alle Gegenstände kaufen und verkaufen (Mine)", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    (origin) => {
      const p = origin.sourceEntity;
      if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure, message: "Nur im Spiel möglich." };
      system.run(() => safe("/markt", () => openMarket(p)));
      return { status: CustomCommandStatus.Success };
    }
  );
}
