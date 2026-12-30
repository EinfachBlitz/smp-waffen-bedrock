# SMP Waffen – Bedrock-Add-on

*English below.*

Ein Add-on für **Minecraft Bedrock** (Behavior Pack + Resource Pack) für Survival-Server unter Freunden.
**Ideen und Design: EinfachBlitz.** Umgesetzt mit Claude Code.

👉 **[Alle Funktionen, Rezepte und Befehle im Detail](FUNKTIONEN.md)**

| Bereich | Kurz |
|---|---|
| [Raumschiffe](FUNKTIONEN.md#raumschiffe) | selbst bauen und fliegen, mit Energie, Bordcomputer, Lasern, Schutzschild, Kameras und Bildschirmen |
| [Weltraum](FUNKTIONEN.md#weltraum-und-planeten) | Mond mit Dorf und Aliens, Nether-, End- und Creatorplanet |
| [Drachen-Mod](FUNKTIONEN.md#drachen-mod) | Drachenerz, Rüstung mit Flügeln, Werkzeuge mit Fähigkeiten |
| [Mineblox-Welt](FUNKTIONEN.md#mineblox-welt-und-plots) | eigene Bauwelt mit geschützten Plots und Portal |
| [Wirtschaft](FUNKTIONEN.md#mine-amethysten-und-markt) | zwei Währungen, Tagesbelohnung, Markt, [Ränge](FUNKTIONEN.md#ränge), [Codes](FUNKTIONEN.md#codes) |
| [Möbel, Autos, Plushies](FUNKTIONEN.md#möbel-autos-und-plushies) | 50 Möbel, 67 Autos, 7 Plushies |
| [Waffen](FUNKTIONEN.md#streitkolben) | Smaragd-Ausrüstung, acht Element-Streitkolben, Gottstreitkolben, Geist-Blöcke, Heil-Stab, Enterhaken |

- Nur stabile Script-API (`@minecraft/server` 2.12.0, `@minecraft/server-ui` 2.4.0). Getestet auf Bedrock Dedicated Server 1.26.71.
- Texturen selbst gezeichnet (`tools/textures.py`); Geist-Blöcke verweisen nur auf die Vanilla-Texturen.

## Installation

**Einzelspieler / Realms (Tablet, Handy, PC):** `.mcaddon` aus den [Releases](../../releases) herunterladen und mit Minecraft öffnen.
In den Welteinstellungen beide Packs („SMP Waffen BP“ und „SMP Waffen RP“) aktivieren.

**Bedrock Dedicated Server:**
1. `smp_waffen_bp` nach `behavior_packs/`, `smp_waffen_rp` nach `resource_packs/` kopieren.
2. In `worlds/<Weltname>/world_behavior_packs.json` bzw. `world_resource_packs.json` eintragen (vorhandene Einträge behalten):
   ```json
   [{ "pack_id": "8dd0b0e4-31f6-4719-9256-81da7b83bf7c", "version": [0, 17, 5] }]
   ```
   ```json
   [{ "pack_id": "1447394e-8f07-4877-81c4-321a92468cde", "version": [0, 17, 5] }]
   ```
3. In `server.properties` `texturepack-required=true`, Server neu starten. Im Log muss der Pack-Stack beide Packs zeigen.

**Auf deinem Server einstellen** (alles in [`config.js`](addon/behavior_packs/smp_waffen_bp/scripts/config.js), ab Werk aus):
- `CODES`: Codes für `/code`, ab Werk leer. Vorlagen stehen in `CODE_EXAMPLES`. Gib deinen Codes eigene Namen, die Namen der Vorlagen kann
  hier jeder lesen.
- `SPACE.creatorCode`: Prüfzahl für das Passwort des Creatorplaneten. Ab Werk `0` = kein Passwort, dann kommen nur Operatoren und Owner hin.
  Prüfzahl für dein Passwort:
  ```bash
  node -e 'let h=2166136261;for(const c of process.argv[1].toLowerCase())h=Math.imul(h^(c.codePointAt(0)&255),16777619)>>>0;console.log(h)' "dein passwort"
  ```
  Das Passwort ist ein **Rätsel im Spiel, kein Schutz**: Die kurze Prüfzahl lässt sich leicht knacken. Nimm keins, das du woanders benutzt.
- `STATS.enabled`: Protokoll für eine eigene Statistik-Seite, siehe Datenschutz.

**Datenschutz:** Mit `STATS.enabled: true` schreibt das Add-on **Spielernamen, Koordinaten**, Kämpfe, abgebaute und gesetzte Blöcke, Drops,
Essen, Spielmodus-Wechsel sowie Beitritt und Verlassen ins Server-Log (`[SMPSTAT]`). Ab Werk ist das aus. Schalte es nur ein, wenn du die Daten
wirklich auswertest, und sag deinen Mitspielern Bescheid. Bis 0.17.4 war es ab Werk an.

**Owner** werden in der Server-Konsole festgelegt, siehe Kopf von
[`ranks.js`](addon/behavior_packs/smp_waffen_bp/scripts/ranks.js).

Bei einem Update die Version in beiden `manifest.json` **und** in beiden `world_*_packs.json` hochzählen, sonst nutzen die Clients
die alte Version aus ihrem Cache.

## Selbst bauen

Voraussetzungen: Node.js ≥ 20, Python 3 mit Pillow. Optional [Minecraft Creator Tools](https://github.com/Mojang/minecraft-creator-tools)
(`mct`) zum Prüfen.

```bash
node tools/gen.mjs              # erzeugt Items, Rezepte, Blöcke, Attachables, Sprachdateien aus config.js
python3 -B tools/textures.py    # zeichnet alle Texturen
bash tools/smoke/test.sh        # Logik-Tests mit nachgebautem @minecraft/server
node tools/bump.mjs 0.17.5      # neue Version in beiden Manifesten
bash tools/export.sh            # alles oben + dist/smp_waffen-<v>.mcaddon und dist/<v>/ für Server
```

Die von `gen.mjs` erzeugten Ordner (`items/`, `recipes/`, `blocks/`, `attachables/`, Sprachdateien) nicht von Hand ändern.

## Markt

Gegenstände anderer Add-ons bietet der Markt nicht an. Nicht verkaufen lassen sich Element- und Gottstreitkolben, Drachen-Ausrüstung,
Geist-Blöcke, Heil-Stab und Enterhaken: Ihr Preis ist höher als der des Materials, sonst gäbe es endlos Mine (Liste: `MARKET.noSell` in `config.js`).

## Bekannte Grenzen

- Raumschiffe haben höchstens 300 Blöcke. Im Flug ist jeder Block ein eigenes Wesen, große Schiffe können auf schwachen Geräten ruckeln.
- Bildschirme können keine Bilder auf Blöcken zeigen. Kameras schalten deshalb die Sicht um, das Schiffsmodell ist ein Hologramm.
- Der Flug-Kolben gibt nur einen gesteuerten Schub von bis zu 6 s.
- Die Rüstungshärte von Diamant lässt sich für eigene Rüstung nicht einstellen.

## Lizenz

- Code (Scripts, Tools, JSON): [MIT](LICENSE)
- Texturen (PNG): [CC BY 4.0](LICENSE-TEXTURES.md), ausgenommen die Plushies

Kein offizielles Minecraft-Produkt. Nicht von Mojang oder Microsoft genehmigt oder mit ihnen verbunden.

---

## English

A **Minecraft Bedrock** add-on (behavior pack + resource pack). **Ideas and design: EinfachBlitz**, built with Claude Code.

Build your own spaceships from blocks and fly them to the moon and other planets, with energy, lasers, shields and cameras. Also: dragon
gear, a plot world, an economy with ranks and a market, 50 pieces of furniture, 67 cars, emerald gear and eight element maces.

- Stable Script API only (`@minecraft/server` 2.12.0). Tested on BDS 1.26.71.
- Item names in German and English. The [feature list](FUNKTIONEN.md) and code comments are in German.
- Off by default, set in `config.js`: `CODES` (redeem codes, templates in `CODE_EXAMPLES`), `SPACE.creatorCode` (creator planet password; `0` =
  operators and owners only; an in-game riddle, not a security feature) and `STATS.enabled`.
- Privacy: `STATS.enabled: true` writes player names, coordinates and actions to the server log. Up to 0.17.4 this was on by default.

Install: open the `.mcaddon` from [Releases](../../releases), or copy both pack folders to a dedicated server and add them to
`world_behavior_packs.json` / `world_resource_packs.json` (UUIDs above). Build: see “Selbst bauen” (Node.js ≥ 20, Python 3 + Pillow).

License: code MIT, textures CC BY 4.0 (except the plushies). Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
