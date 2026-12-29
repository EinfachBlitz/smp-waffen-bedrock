// SMP Waffen – Namensanzeige (Antworten EinfachBlitz 1A, 2A, 3A):
// Namensschilder über den Köpfen sind aus. Stattdessen zeigt die Anzeige über der Schnellleiste
//  – die eigenen Titel und den eigenen Rang,
//  – die Spieler im Umkreis von 5 Blöcken: Titel links, Name in Rangfarbe, Rang rechts.

import { system, world } from "@minecraft/server";
import { HUD } from "./config.js";
import { addHudLine } from "./hud.js";
import { colored, rankLabel, rankOf } from "./ranks.js";
import { safe } from "./util.js";
import { titleLabel, titlesOf } from "./titles.js";

let shift = 0; // Regenbogen läuft weiter
system.runInterval(() => shift++, Math.max(1, HUD.everyTicks));

function label(p, showName) {
  const rank = rankOf(p);
  const titles = titlesOf(p).map(titleLabel).join(" ");
  const parts = [];
  if (titles) parts.push(titles);
  if (showName) parts.push(rank ? colored(p.name, rank, shift) : `§f${p.name}`);
  if (rank) parts.push(`§7[${rankLabel(rank, shift)}§7]`);
  return parts.join(" §r");
}

// Eigene Zeile: nur wenn es Titel oder Rang gibt
addHudLine((p) => {
  const rank = rankOf(p);
  if (!rank && !titlesOf(p).length) return undefined;
  return `§7Du: ${label(p, false)}`;
});

// Spieler in der Nähe
addHudLine((p) =>
  safe("Spieler in der Nähe", () => {
    const near = p.dimension
      .getPlayers({ location: p.location, maxDistance: HUD.nearbyRadius, closest: HUD.nearbyMax + 1 })
      .filter((o) => o.id !== p.id)
      .slice(0, HUD.nearbyMax);
    return near.length ? near.map((o) => label(o, true)) : undefined;
  })
);

// Namensschilder ausblenden
if (HUD.hideNameTags) {
  system.runInterval(() => {
    for (const p of world.getAllPlayers()) safe("Namensschild", () => {
      if (p.nameTag !== "") p.nameTag = "";
    });
  }, 40);
}
