# Konzept: Add-on „SMP Waffen“

Stand 20.11.2026. Idee der Kinder, aufgeschrieben von Gregor als Vorgabe für Claude Code. Alle Zahlen sind **Vorschläge** und stehen im Code
gesammelt in einer Konstantendatei (`scripts/config.js`), damit sie sich ohne Suchen ändern lassen. Was die Kinder ausdrücklich wollen,
ist mit **(Wunsch)** markiert. Das gilt fest, Abweichungen nur nach Rückfrage.

Gedacht für einen Bedrock-Server im **Survival**-Modus mit PvP. Spieler auf Tablet und Handy.
Namespace: `smpw`. Packs: „SMP Waffen BP“ (Verhalten) und „SMP Waffen RP“ (Aussehen). Sprachen: Deutsch (`de_DE`) und Englisch (`en_US`).

## Grundregeln für alle Waffen

- Fähigkeiten löst man mit **Rechtsklick** (Tablet/Handy: Gegenstand benutzen bzw. lange tippen) aus. Jede hat eine **Abklingzeit**, die im Spiel
  als Balken sichtbar ist.
- Fähigkeiten treffen **nie den Anwender selbst** (außer Boost, Flug, Unsichtbarkeit).
- **Kein Griefing:** Fähigkeiten zerstören keine Blöcke und zünden keine Blöcke an. Einzige Blockänderung: Eis-Fähigkeit macht Wasser zu
  Frosteis, das von selbst wieder schmilzt.
- Pfeile aus Fähigkeiten lassen sich **nicht aufsammeln** (sonst Pfeil-Farm). Geht das technisch nicht, verschwinden sie nach 5 s.
- Alle neuen Gegenstände sind **craftbar** (Survival), Rezepte im Rezeptbuch sichtbar.

## 1. Smaragd-Ausrüstung (Wunsch)

Smaragd-Schwert, -Spitzhacke, -Axt, -Schaufel, -Hacke; Smaragd-Helm, -Brustpanzer, -Hose, -Stiefel.

| Punkt | Vorschlag |
|---|---|
| Rezepte | **wie die Diamant-Varianten**, Smaragd statt Diamant (Werkzeuge mit Stöcken) (Wunsch: „wie normal craftbar“) |
| Abbaustufe | wie Diamant (baut auch Obsidian ab) |
| Schaden / Rüstungspunkte | wie Diamant |
| Haltbarkeit | Werkzeuge 2000 (Diamant 1561), Rüstung ca. 1,3 × Diamant |
| Verzauberbarkeit | höher als Diamant (Wert 15), reparierbar mit Smaragd am Amboss |
| Aussehen | eigene grüne Texturen (selbst gezeichnet, 16 × 16), Rüstung sichtbar am Spieler |

### Smaragd-Axt mit Pfeilregen (Wunsch)

- Normale Axt (Holz fällen, Schaden wie Diamant-Axt).
- **Rechtsklick in die Luft:** Pfeilregen auf die Stelle, auf die man schaut (bis 32 Blöcke weit, sonst 20 Blöcke voraus):
  3 s lang 6 Wellen mit je 4 Pfeilen, die aus ca. 12 Blöcken Höhe im Umkreis von 3 Blöcken herunterfallen.
- Abklingzeit 20 s, kostet 5 Haltbarkeit.
- Rechtsklick auf einen Baumstamm entrindet ihn wie gewohnt (keinen Pfeilregen auslösen).

## 2. Die acht Element-Streitkolben (Wunsch)

Basis ist der normale Streitkolben (Wunsch: „an den normalen angelehnt“): gleicher Grundschaden und gleiche Haltbarkeit wie Vanilla.
Der Schmetterangriff aus dem Fall wird per Script nachgebildet, wenn das mit stabilen APIs geht. Sonst entfällt er.

**Rezept:** formlos an der Werkbank: **1 normaler Streitkolben + Zutaten** (der Streitkolben wird verbraucht).

| # | Streitkolben | Zutaten (+ Streitkolben) | Treffer-Effekt | Rechtsklick | Abklingzeit |
|---|---|---|---|---|---|
| 1 | **Gift** | 2 Spinnenaugen, 1 giftige Kartoffel | Vergiftung II, 5 s | Giftwolke: alle anderen im Umkreis 4 bekommen Vergiftung I, 8 s | 15 s |
| 2 | **Eis** | 2 Blaueis | Langsamkeit III, 4 s | Frostring Umkreis 5: Langsamkeit IV, 4 s; Wasser im Umkreis wird zu Frosteis | 20 s |
| 3 | **Feuer** | 1 Lohenrute, 1 Feuerkugel | Brand 5 s | Feuerball in Blickrichtung, setzt Getroffene in Brand (keine Blöcke) | 8 s |
| 4 | **Unsichtbarkeit** | 1 fermentiertes Spinnenauge, 1 goldene Karotte | aus der Unsichtbarkeit heraus: Blindheit 2 s am Ziel | Unsichtbarkeit 15 s (Rüstung bleibt sichtbar, wie in Vanilla) | 45 s |
| 5 | **Wind** (Boost) | 4 Windkugeln | Ziel wird weit weggeschleudert | Boost: kräftiger Schub in Blickrichtung (ca. 10 Blöcke), danach 5 s kein Fallschaden | 4 s |
| 6 | **Flug** | 2 Phantomhäute, 2 Federn | Ziel schwebt 2 s hoch (Schwebe-Effekt) | ca. 6 s gesteuerter Flug in Blickrichtung (Umsetzung siehe unten), danach Sanfter Fall | 25 s |
| 7 | **Pfeil** | 1 Bogen, 4 Pfeile | normal | Fächer aus 5 Pfeilen nach vorne | 6 s |
| 8 | **Wasser** | 4 Prismarinscherben, 1 Nautilusschale | Ziel wird zurückgestoßen, brennende Ziele werden gelöscht | Wasserwelle: Gegner im Kegel 6 Blöcke vor dir werden zurückgestoßen, Feuer bei allen im Kegel und bei dir gelöscht | 10 s |

Zusätzlich, solange der Kolben in der Hand ist: Feuer-Kolben gibt Feuerresistenz, Wasser-Kolben gibt Unterwasseratmung und
Delfinsgnade (nur im Wasser).

**Flug:** Echtes Fliegen wie im Kreativmodus lässt sich in Survival ohne Education-Funktionen nicht freischalten. Ziel ist ein Gefühl
von Fliegen, höchstens 6 s, danach Sanfter Fall, damit niemand abstürzt (Umsetzung siehe „Abweichungen“ unten).

Jeder Kolben hat eine eigene Farbe bzw. Textur, damit man ihn im Inventar sofort erkennt (Gift grün-lila, Eis hellblau, Feuer
orange-rot, Unsichtbarkeit hellgrau-transparent, Wind weiß-türkis, Flug hellviolett, Pfeil braun-gold, Wasser dunkelblau).

## 3. Gottstreitkolben (Wunsch)

**Rezept** (geformt, Werkbank 3 × 3): alle acht Element-Streitkolben im Kreis **in der Reihenfolge der Liste**, im Uhrzeigersinn ab
oben links, in der Mitte ein **Netherstern** (Wunsch: „alles zusammen craften nach der Reihenfolge“):

```
 Gift            Eis            Feuer
 Wasser          Netherstern    Unsichtbarkeit
 Pfeil           Flug           Wind
```

| Punkt | Wert |
|---|---|
| Schaden | ursprünglich **10.000** gegen alles (Spieler und Mobs, Totem rettet). **Seit Version 0.6.0 geändert:** „alle Streitkolben in einem“ – Schaden wie ein Element-Streitkolben (6) plus Treffer-Effekt des gewählten Elements. |
| Haltbarkeit | unzerstörbar |
| Rechtsklick | Fähigkeit des **gewählten Elements**; **Schleichen + Rechtsklick** wechselt zum nächsten Element in der Reihenfolge der Liste, die Actionbar zeigt „Gottstreitkolben: Feuer“ o. ä. |
| Abklingzeiten | halb so lang wie beim einzelnen Kolben |
| In der Hand | Feuerresistenz und Unterwasseratmung |
| Aussehen | goldene Textur mit Verzauberungsschimmer |

Hinweis: Jeder Element-Kolben braucht einen normalen Streitkolben, also insgesamt 8 Schwere Kerne plus Netherstern. Das ist
gewollt viel Aufwand. Wird es zu zäh, lässt sich die Mitte durch einen Schweren Kern ersetzen (Konstante im Rezept).

## 4. Geist-Blöcke (Wunsch)

Sehen **genau aus wie normale Blöcke**, aber man kann **durchgehen** (Spieler und Mobs). Für Geheimgänge und Fallen.

| Punkt | Vorschlag |
|---|---|
| Varianten | Geist-Stein, Geist-Bruchstein, Geist-Erde, Geist-Eichenbretter, Geist-Tiefenschiefer, Geist-Steinziegel |
| Rezept | 8 normale Blöcke im Kreis + 1 Phantomhaut in der Mitte → 8 Geist-Blöcke derselben Sorte |
| Abbauen | geht normal und gibt den Geist-Block zurück |
| Aussehen | verwendet die Vanilla-Textur des Originalblocks (nur referenziert, nicht kopiert); im Inventar heißt er „Geist-…“ |

## 5. Zusatz-Ideen (alle vier umgesetzt, Version 0.4.0)

| Idee | Warum | Kurzbeschreibung |
|---|---|---|
| **Schutzzone am Spawn** | Neue oder gerade gestorbene Spieler werden nicht sofort wieder umgehauen | Umkreis 32 Blöcke um den Weltspawn: kein Schaden zwischen Spielern, keine Waffenfähigkeiten |
| **Kills und Tode in der Seitenleiste** | macht das SMP spannender | Scoreboard „Kills“ und „Tode“, wechselnd in der Seitenleiste |
| **Heil-Stab** | Teamspiel statt nur Kämpfen | Rechtsklick heilt Mitspieler im Umkreis 5 um 4 Herzen, nicht sich selbst; 30 s Abklingzeit. Rezept: Lohenrute, 2 glitzernde Melonen, Goldbarren |
| **Enterhaken** | Fortbewegung ohne Fliegen | Rechtsklick auf einen Block bis 25 Blöcke weit zieht dich hin; 3 s Abklingzeit. Rezept: 3 Eisenbarren, 2 Fäden, 1 Kette |

## Umsetzung: Abweichungen

- **Flug:** Echtes Fliegen lässt sich mit der stabilen Script-API nicht freischalten. Antippen startet einen Flug von bis zu 6 s (Schub in
  Blickrichtung, Lenken mit dem Blick, Schleichen beendet ihn), danach Sanfter Fall und kein Fallschaden.
- **Delfinsgnade** gibt es in Bedrock nicht: Der Wasser-Kolben gibt stattdessen Tempo II im Wasser.
- **Pfeile** aus Fähigkeiten verschwinden beim Aufschlag (ein stabiles „nicht aufsammelbar“ gibt es nicht).
- **Schmetterangriff** ist nachgebildet: Bonus nach Fallhöhe wie Vanilla, aber ohne Flächen-Wucht.
- **Gottstreitkolben:** eine gemeinsame, sichtbare Abklingzeit (halbe Element-Zeit); während sie läuft, ist auch der Elementwechsel gesperrt.
- **Smaragd-Rüstung:** Rüstungspunkte wie Diamant, aber ohne Rüstungshärte (für eigene Rüstung nicht einstellbar).
- **Verzauberung** der Kolben über den Schwert-Slot (Schärfe usw.), weil eigene Items keinen Streitkolben-Slot bekommen.
