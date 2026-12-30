# Funktionen von „SMP Waffen“

Ideen und Design: **EinfachBlitz**. Stand: Version 0.17.4. Alle Zahlen stehen in
[`config.js`](addon/behavior_packs/smp_waffen_bp/scripts/config.js) und lassen sich dort ändern.

**Inhalt:** [Raumschiffe](#raumschiffe) · [Weltraum und Planeten](#weltraum-und-planeten) · [Drachen-Mod](#drachen-mod) ·
[Mineblox-Welt und Plots](#mineblox-welt-und-plots) · [Mine, Amethysten und Markt](#mine-amethysten-und-markt) · [Ränge](#ränge) ·
[Codes](#codes) · [Rüstungen](#schleim--und-axolotl-rüstung) · [Möbel, Autos, Plushies](#möbel-autos-und-plushies) ·
[Meistertitel](#meistertitel-und-anzeige) · [Smaragd-Ausrüstung](#smaragd-ausrüstung) · [Streitkolben](#streitkolben) ·
[Geist-Blöcke, Heil-Stab, Enterhaken](#geist-blöcke-heil-stab-enterhaken) · [Schutzzone](#schutzzone) · [Alle Befehle](#alle-befehle)

„Tippen“ heißt am PC Rechtsklick.

---

## Raumschiffe

Du baust dein Schiff selbst aus Blöcken und fliegst es dann wirklich.

### In fünf Schritten zum ersten Flug

1. **Raumrumpfplatten** als Boden legen (höchstens 10 Blöcke vom Steuerkern in jede Richtung).
2. Den **Steuerkern** auf eine Platte setzen. Er erkennt alle verbundenen Platten.
3. Steuerkern antippen und **„Bearbeitung: an“** einstellen. Alles, was du jetzt baust, gehört zum Schiff (bis 100 Blöcke vom
   Steuerkern entfernt, zusammen höchstens 300 Blöcke). Dazu gehört auch der **Pilotensitz**.
4. **„Bearbeitung: aus“** einstellen.
5. Den Pilotensitz antippen: Das Schiff hebt ab.

| Steuerung | Wirkung |
|---|---|
| Vorwärts und Blickrichtung | fliegen und lenken |
| Springen | steigen |
| nach unten schauen + vorwärts | sinken (nach oben schauen steigt) |
| Schleichen | landen und absteigen |

Gut zu wissen: Kisten und Öfen müssen vor dem Start leer sein. Betten, Schilder, Banner, Kolben, Flüssigkeiten und einige andere
Blöcke können nicht mitfliegen, das Spiel nennt dir dann den Block. In der Plotwelt gibt es keine Raumschiffe.

### Bauteile und Rezepte

| Bauteil | Rezept (Reihen von oben, `·` = leer) | Ergebnis |
|---|---|---|
| Raumrumpfplatte | Eisen, glatter Stein, Eisen / glatter Stein, Eisen, glatter Stein / Eisen, glatter Stein, Eisen | 8 |
| Steuerkern | Eisen, Redstone, Eisen / Redstone, Diamant, Redstone / Eisen, Redstone, Eisen | 1 |
| Pilotensitz | Leder, ·, · / Leder, Eisen, Leder / Eisen, Eisen, Eisen | 1 |
| Energiespeicher | Eisen, Redstone, Eisen / Redstone, Kupferblock, Redstone / Eisen, Redstone, Eisen | 1 |
| Solarzelle | Glas, Glas, Glas / Lapis, Lapis, Lapis / Eisen, Eisen, Eisen | 2 |
| Antrieb | Eisen, Eisen, Eisen / Eisen, Ofen, Eisen / Redstone, Redstone, Redstone | 1 |
| Schiffslampe | Eisen, Glas, Eisen / Glas, Leuchtstein, Glas / Eisen, Redstone, Eisen | 4 |
| Bordcomputer | Eisen, Eisen, Eisen / Gold, Diamant, Gold / Eisen, Redstone, Eisen | 1 |
| Laser | Eisen, Redstone-Block, Eisen / Glas, Diamant, Glas / Eisen, Eisen, Eisen | 1 |
| Zielgerät | ·, Redstone, · / Eisen, Glas, Eisen / ·, Eisen, · | 1 |
| Schutzschildgenerator | Glas, Diamant, Glas / Obsidian, Enderperle, Obsidian | 1 |
| Überwachungskamera | Eisen, Eisen, Eisen / Glas, Redstone, Eisen / ·, ·, Eisen | 1 |
| Bildschirm | Glas, Glas, Glas / Glas, Redstone, Glas / Eisen, Eisen, Eisen | 25 (reicht für 5 × 5) |

### Energie und Bordcomputer

- **Energiespeicher** fassen je 1000 Energie, **Solarzellen** laden je 2 pro Sekunde. Sie brauchen Tag und freien Himmel. Im Weltraum
  und auf dem Mond scheint immer die Sonne.
- **Antriebe** machen das Schiff schneller, in sechs Stufen. Ohne Energie fliegt es trotzdem, nur langsam.
- **Lampen** leuchten nur mit Energie.
- Der **Bordcomputer** zeigt alles an und verteilt die Energie zwischen Antrieb und Geräten (100/0 bis 0/100). Du kannst Geräte
  umbenennen (zum Beispiel „Flur“) und einzeln ausschalten.

### Laser und Schutzschild

- **Laser:** Strahlgröße 1 bis 10 und sechs Farben. Geschossen wird mit dem **Zielgerät**, im Schiff sitzend oder höchstens 24 Blöcke
  daneben. Reichweite 64 Blöcke, 10 Energie je Schuss und Größe. Mit Bordcomputer zielen die Laser selbst auf andere Schiffe.
- Zerstört werden nur Blöcke im Weltraum und Teile **anderer Raumschiffe**, auch geparkter. Häuser auf der Erde bleiben heil,
  Steuerkern und Pilotensitz ebenfalls. In der Schutzzone und der Plotwelt gehen Laser nicht.
- **Schutzschild:** hält Laser auf. Radius 5, 10, 15, 20 oder 30 Blöcke um den Steuerkern. Er verbraucht ständig Energie, jeder Treffer
  kostet zusätzlich. Ist die Energie leer, ist der Schild weg.

### Kameras und Bildschirme

Beide brauchen einen Bordcomputer im Schiff. Tippe den Bildschirm an:

- **Kameras:** live durch eine Überwachungskamera schauen, Schleichen beendet es.
- **Energie:** Füllstand der Energiespeicher.
- **Schiffsmodell:** dein Schiff als kleines Hologramm. Weiß = Hülle, Gelb = Schwachstellen, Rot = zerstört, Grün = Schild, Blau = Laser.

## Weltraum und Planeten

Flieg in der Oberwelt mit dem Schiff auf **Höhe 400**, dann bist du im Weltraum. Zum Landen fliegst du in einen Planeten hinein.

| Planet | Wo | Ziel | Zurück in den Weltraum |
|---|---|---|---|
| Erde | in der Mitte | Oberwelt, dort wo du gestartet bist | Höhe 400 |
| Mond | kreist in 40 Blöcken um die Erde (Mitte zu Mitte), eine Runde in 10 Minuten | der Mond | ganz hoch fliegen |
| Netherplanet | 50 Blöcke neben der Erde | Nether | 3 Sekunden Springen halten |
| Endplanet | 50 Blöcke neben der Erde | End | ganz hoch fliegen |
| Creatorplanet | 50 Blöcke hinter dem Mond | eigene Welt mit Passwort | ganz hoch fliegen |

Fällst du im Weltraum aus dem Schiff, schwebst du sanft zurück zur Erde.

**Der Mond:** Hügel aus Mondstein, Stein und Kies, dazu Wälder aus Mondsteinholz. Du bekommst Eile, Sprungkraft IV und Schnelligkeit V
und keinen Fallschaden.
- **Mondsteinholz** wird zu Brettern, Stöcken und Werkbänken. Im Ofen wird daraus der **Regenbogenblock**, der die Farbe wechselt.
- Im **Mond-Dorf** stehen Häuser, Schmiede und Kirche in Mondkapseln, dazu ein Feld unter Glaskuppeln und ein Teich mit Mondwasser.
- Zehn grüne **Alien-Dorfbewohner** handeln mit dir:

| Du gibst | Du bekommst |
|---|---|
| 32 Mondstein | 1 Smaragd |
| 16 Mondsteinholz | 1 Smaragd |
| 2 Smaragde | 4 Regenbogenblöcke |
| 3 Smaragde | 2 Solarzellen |
| 6 Smaragde | 1 Energiespeicher |
| 12 Smaragde | 1 Laser |

**Der Creatorplanet:** grüne Landschaft mit Bäumen, Wasser und Erzen, hinter einem Passwort-Rätsel (Passwort in `config.js`; ohne festgelegtes Passwort kommen nur Operatoren und Owner hin). Bei einem falschen Passwort bist du
mit dem Schiff wieder auf der Erde.

## Drachen-Mod

**Drachenerz** ist so selten wie Antiker Schrott und liegt tief unter der Erde, im Nether und im End, nur in neu entdeckten Gebieten.
Mit Diamant- oder Netherit-Spitzhacke abgebaut gibt es eine **Drachenschuppe**.

**Rezept für jedes Teil:** passendes Smaragd-Teil + 1 Drachenatem + 1 Drachenschuppe.

| Teil | Fähigkeit |
|---|---|
| Helm | Nachtsicht. Mit Spitzhacke in der Hand Naturblöcke bis 20 Blöcke weit abbauen |
| Brustplatte | Schleichen + Springen: Drachenflügel aus und ein, schnelles Gleiten ohne Raketen |
| Hose | etwa 5 Blöcke hoch springen, kein Fallschaden |
| Stiefel | fünfmal so schnell laufen |
| Schwert | ein roter Drache stürzt vom Himmel: 100 Schaden, alle 5 Sekunden |
| Spitzhacke | baut 5 × 5 × 5 Naturblöcke auf einmal ab |
| Axt | fällt den ganzen Baum |

Mit Schleichen bauen Spitzhacke und Axt ganz normal ab. Werte wie Netherit. In der Schutzzone sind die Fähigkeiten aus.

## Mineblox-Welt und Plots

Eine eigene flache Welt nur zum Bauen. Hier startest du beim Beitreten.

- Am Spawn stehen zwei Symbole zum Anschlagen: **SMPWELT** bringt dich in die Oberwelt an deine letzte Stelle, **Grundstück** öffnet das
  Plot-Menü.
- Ein Plot ist **30 × 30 Blöcke** groß, jeder kann bis zu **10** haben. Nur du und Spieler mit deiner Erlaubnis können dort bauen.
- Beim Betreten siehst du, wem ein Plot gehört.
- Kein PvP, keine Explosionen, kein Feuer und keine Lava.
- **Portal:** Rahmen aus Grundgestein wie beim Netherportal bauen und mit dem Feuerzeug anzünden.

## Mine, Amethysten und Markt

Es gibt zwei Währungen: **Mine** (du startest mit 1000) und **Amethysten** für Ränge. Beide stehen in der Seitenleiste.

- **`/day mine`**: einmal am Tag 100 Mine. Jedes 5. Mal 200 Mine, jedes 10. Mal 300 Mine und 10 Amethysten.
- **`/pay`** und **`/apay`**: Mine oder Amethysten an andere schicken.
- **`/markt`**: fast alle Gegenstände kaufen und verkaufen, mit Suche. Verkauft wird zum vollen Preis. Streitkolben, Drachen-Ausrüstung,
  Geist-Blöcke, Heil-Stab und Enterhaken kannst du nur kaufen.

## Ränge

`/rang` öffnet das Menü. Du kannst mehrere Ränge gleichzeitig haben, bezahlt wird in Amethysten.

| Rang | Preis | Kann |
|---|---|---|
| Jukebox | 1.000.000 | `/fly`, Schleichen + Springen = Schallwelle (7 Schaden, stößt Gegner etwa 10 Blöcke weg) |
| EnderDrache | 500.000 | `/fly`: 10 Minuten fliegen, danach 5 Minuten Pause |
| MineBlox | 100.000 | +10 Herzen und eine Krone (`/r krone`) |
| OP | 80.000 | +5 Herzen, Stärke III und Nachtsicht (kein echter Operator) |
| Platin | 70.000 | `/dot`: Blöcke im Inventar werden grün. Plushie mit `/platinumdot` |
| Diamant | 60.000 | `/diamant`: 5 Stacks Diamanten, einmal im Monat. Plushie mit `/ukri` |
| Schleim | 50.000 | `/r schleim`: Schleim-Rüstung. Plushie mit `/schleimi` |
| Smaragd | 1 | `/dirt`: freie Inventarfelder mit Erde füllen, einmal in der Woche |

Dazu gibt es Team-Ränge (Sup, Sup+, Mod, Mod+, Admin, OpAdmin). Sie sind nur Anzeige und werden vom Owner vergeben.

## Codes

`/code <Name>` löst einen Code ein, jeder Spieler jeden Code einmal. Belohnungen sind zum Beispiel ein Drachen-Teil nach Wahl, ein
Axolotl-Rüstungsteil, Mine, Amethysten, Ausrüstung oder Plushies. Ab Werk ist **kein Code aktiv**, eigene trägst du in
`config.js` unter `CODES` ein (Vorlagen: `CODE_EXAMPLES`).

## Schleim- und Axolotl-Rüstung

**Schleim-Rüstung** (alle vier Teile tragen): Du federst beim Aufkommen zurück, springst etwa 3 Blöcke hoch, kletterst Wände hoch und
bekommst beim Zurückfedern keinen Fallschaden.

**Axolotl-Rüstung** (jedes Teil wirkt einzeln):

| Teil | Fähigkeit |
|---|---|
| Helm | unter Wasser atmen und klar sehen |
| Brustplatte | Schleichen + Springen unter Wasser: sehr schnell schwimmen |
| Hose | Regeneration, wenn du Schaden bekommst |
| Schuhe | unter Wasser schneller, an Land ein bisschen langsamer |

## Möbel, Autos und Plushies

- **50 Möbel:** Auf Stühlen und Sofas kannst du sitzen, Schränke und Kommoden sind Kisten, Lampen gehen an und aus, in Betten kannst du
  schlafen.
- **67 Autos** zum Einsteigen und Fahren, vom Kleinwagen bis zum Kart.
- **7 Plushies:** auf dem Kopf tragen oder mit Schleichen + Tippen hinstellen.

Möbel und Autos kaufst du auf dem Markt. Aufheben kann sie nur, wer sie hingestellt hat (oder ein Owner): einfach draufschlagen.

## Meistertitel und Anzeige

| Titel | Bekommt, wer am meisten … |
|---|---|
| Drachenmeister | Kills hat |
| Maulwurfmeister | Blöcke abgebaut hat |
| Ender Man Meister | gelaufen ist |
| Hamstermeister | gegessen hat |

Namensschilder über den Köpfen gibt es nicht. Wer in deiner Nähe ist, steht unten über der Schnellleiste. Die Seitenleiste zeigt
abwechselnd Kills, Tode, Mine und Amethysten.

## Smaragd-Ausrüstung

Schwert, Spitzhacke, Axt, Schaufel, Hacke und eine komplette Rüstung. Rezepte wie bei Diamant, nur mit **Smaragden**. So stark wie
Diamant, hält aber länger. **Smaragd-Axt:** In die Luft tippen lässt Pfeile auf die Stelle regnen, auf die du schaust (alle 20 Sekunden).

## Streitkolben

Jeder Element-Streitkolben besteht aus **1 Streitkolben + Zutaten**:

| Kolben | Zutaten | Treffer | Tippen |
|---|---|---|---|
| Gift | 2 Spinnenaugen, 1 giftige Kartoffel | Vergiftung | Giftwolke |
| Eis | 2 Blaueis | Langsamkeit | Frostring, Wasser wird zu Eis |
| Feuer | 1 Lohenrute, 1 Feuerkugel | Brand | Feuerball (zündet keine Blöcke an) |
| Unsichtbarkeit | 1 fermentiertes Spinnenauge, 1 goldene Karotte | Blindheit, wenn du unsichtbar bist | 15 Sekunden unsichtbar |
| Wind | 4 Windkugeln | Gegner fliegt weg | Schub nach vorne ohne Fallschaden |
| Flug | 2 Phantomhäute, 2 Federn | Gegner schwebt | etwa 6 Sekunden fliegen |
| Pfeil | 1 Bogen, 4 Pfeile | – | Fächer aus 5 Pfeilen |
| Wasser | 4 Prismarinscherben, 1 Nautilusschale | Rückstoß, löscht Feuer | Wasserwelle |

**Gottstreitkolben:** alle acht Kolben rund um einen Netherstern. Er hat alle Fähigkeiten, halbe Wartezeiten und geht nie kaputt.
Schleichen + Tippen wechselt das Element.

```
Gift     Eis          Feuer
Wasser   Netherstern  Unsichtbarkeit
Pfeil    Flug         Wind
```

## Geist-Blöcke, Heil-Stab, Enterhaken

- **Geist-Blöcke** sehen aus wie echte Blöcke, aber man kann hindurchgehen. 8 Blöcke um 1 Phantomhaut ergeben 8 Stück (Stein,
  Bruchstein, Erde, Eichenbretter, Tiefenschiefer, Steinziegel).
- **Heil-Stab** (2 glitzernde Melonenscheiben, 1 Goldbarren, 1 Lohenrute): heilt Mitspieler im Umkreis von 5 Blöcken um 4 Herzen.
- **Enterhaken** (3 Eisenbarren, 1 Eisenkette, 2 Fäden): zieht dich zu einem Block in bis zu 25 Blöcken Entfernung.

## Schutzzone

32 Blöcke rund um den Weltspawn: kein Schaden zwischen Spielern, keine Waffenfähigkeiten.

## Alle Befehle

| Befehl | Wirkung | Wer |
|---|---|---|
| `/spawn` | zum Spawn der Mineblox-Welt | alle |
| `/plot <Name> [1–10]` | zu einem Plot | alle |
| `/plotb <Name>`, `/plotr <Name>` | Baurecht auf deinen Plots geben, entziehen | alle |
| `/day mine` | tägliche Belohnung | alle |
| `/pay <Betrag> <Name>`, `/apay <Betrag> <Name>` | Mine, Amethysten schicken | alle |
| `/markt` | kaufen und verkaufen | alle |
| `/rang`, `/rang list` | Ränge kaufen, Übersicht | alle |
| `/code <Name>` | Code einlösen | alle |
| `/fly` | 10 Minuten fliegen | Jukebox, EnderDrache, Owner |
| `/dot`, `/diamant`, `/dirt` | Vorteile der Ränge | Platin, Diamant, Smaragd |
| `/r schleim`, `/r krone` | Rang-Gegenstand holen, einmal am Tag | Schleim, MineBlox |
| `/platinumdot`, `/ukri`, `/schleimi` | Plushie, einmal | Platin, Diamant, Schleim |
| `/mineblox` | in die Mineblox-Welt | Ops, Befehlsblock |
| `/mine drop <Betrag>`, `/mine adrop <Betrag>` | sich Mine, Amethysten geben | Ops |
| `/rang <Spieler> <Rang>`, `/rangweg <Spieler> <Rang>` | Rang geben, wegnehmen | Owner |
| `/bann <Spieler> <Zeit> [Grund]`, `/entbann <Spieler>` | bannen, zum Beispiel `2h` | Owner |
