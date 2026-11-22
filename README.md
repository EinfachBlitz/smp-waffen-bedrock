# SMP Waffen – Bedrock-Add-on

*English below.*

Ein Add-on für **Minecraft Bedrock** (Behavior Pack + Resource Pack) mit Smaragd-Ausrüstung, einer Smaragd-Axt mit Pfeilregen,
acht Element-Streitkolben, dem Gottstreitkolben, Geist-Blöcken, Heil-Stab und Enterhaken. Gedacht für einen Survival-SMP unter
Freunden bzw. in der Familie, gespielt auf Tablet und Handy.

Die Ideen stammen von Kindern, die damit auf ihrem eigenen Server spielen. Ausgearbeitet hat sie Gregor (siehe [`IDEE.md`](IDEE.md)),
umgesetzt wurde das Add-on mit Claude Code.

- **Nur stabile Script-API** (`@minecraft/server` 2.11.0, `@minecraft/server-ui` 2.3.0), **keine Experimente** nötig.
- `min_engine_version` 1.26.60, getestet auf Bedrock Dedicated Server 1.26.66.
- **Kein Griefing:** Fähigkeiten zerstören keine Blöcke und zünden nichts an.
- Alle Texturen sind selbst gezeichnet (`tools/textures.py`); Geist-Blöcke verweisen nur auf die Vanilla-Texturen.
- Namen auf Deutsch und Englisch.

## Inhalt

| Gegenstand | ID | Kurz |
|---|---|---|
| Smaragd-Schwert, -Spitzhacke, -Axt, -Schaufel, -Hacke | `smpw:emerald_sword` … `smpw:emerald_hoe` | wie Diamant, 2000 Haltbarkeit, Rezept wie Diamant mit Smaragd |
| Smaragd-Helm, -Brustpanzer, -Hose, -Stiefel | `smpw:emerald_helmet` … `smpw:emerald_boots` | Rüstungspunkte wie Diamant, 1,3 × Haltbarkeit |
| Smaragd-Axt: Pfeilregen | `smpw:emerald_axe` | Rechtsklick in die Luft: Pfeilregen auf den Zielpunkt (20 s Abklingzeit); auf Stämme: entrinden |
| Gift-, Eis-, Feuer-, Unsichtbarkeits-, Wind-, Flug-, Pfeil-, Wasser-Streitkolben | `smpw:poison_mace` … `smpw:water_mace` | Streitkolben + Zutaten (formlos); Treffer-Effekt + Rechtsklick-Fähigkeit |
| Gottstreitkolben | `smpw:god_mace` | alle acht Kolben + Netherstern; Element wechseln mit Schleichen + Rechtsklick, halbe Abklingzeiten, unzerstörbar |
| Geist-Stein, -Bruchstein, -Erde, -Eichenbretter, -Tiefenschiefer, -Steinziegel | `smpw:ghost_stone` … | sehen aus wie das Original, man kann hindurchgehen; 8 Blöcke + Phantomhaut → 8 |
| Heil-Stab | `smpw:healing_staff` | heilt Mitspieler im Umkreis 5 um 4 Herzen |
| Enterhaken | `smpw:grappling_hook` | zieht dich zum angepeilten Block (bis 25 weit) |

Dazu eine **Schutzzone** am Weltspawn (Umkreis 32: kein PvP, keine Waffenfähigkeiten) und ein Scoreboard **Kills/Tode** in der Seitenleiste.
Rezepte, Werte und Fähigkeiten im Detail: [`IDEE.md`](IDEE.md). Alle Zahlen stehen in
[`addon/behavior_packs/smp_waffen_bp/scripts/config.js`](addon/behavior_packs/smp_waffen_bp/scripts/config.js).

## Installation

**Einzelspieler / Realms (Tablet, Handy, PC):** `.mcaddon` aus den [Releases](../../releases) herunterladen und mit Minecraft öffnen.
In den Welteinstellungen beide Packs („SMP Waffen BP“ und „SMP Waffen RP“) aktivieren.

**Bedrock Dedicated Server:**
1. `smp_waffen_bp` nach `behavior_packs/`, `smp_waffen_rp` nach `resource_packs/` kopieren.
2. In `worlds/<Weltname>/world_behavior_packs.json` bzw. `world_resource_packs.json` eintragen (vorhandene Einträge behalten):
   ```json
   [{ "pack_id": "8dd0b0e4-31f6-4719-9256-81da7b83bf7c", "version": [0, 6, 1] }]
   ```
   ```json
   [{ "pack_id": "1447394e-8f07-4877-81c4-321a92468cde", "version": [0, 6, 1] }]
   ```
3. In `server.properties` `texturepack-required=true`, Server neu starten. Im Log muss der Pack-Stack beide Packs zeigen.

Bei einem Update die Version in beiden `manifest.json` **und** in beiden `world_*_packs.json` hochzählen, sonst nutzen die Clients
die alte Version aus ihrem Cache.

## Selbst bauen

Voraussetzungen: Node.js ≥ 20, Python 3 mit Pillow. Optional [Minecraft Creator Tools](https://github.com/Mojang/minecraft-creator-tools)
(`mct`) zum Prüfen.

```bash
node tools/gen.mjs              # erzeugt Items, Rezepte, Blöcke, Attachables, Sprachdateien aus config.js
python3 -B tools/textures.py    # zeichnet alle Texturen
bash tools/smoke/test.sh        # Logik-Tests mit nachgebautem @minecraft/server
node tools/bump.mjs 0.6.2       # neue Version in beiden Manifesten
bash tools/export.sh            # alles oben + dist/smp_waffen-<v>.mcaddon und dist/<v>/ für Server
```

Die von `gen.mjs` erzeugten Ordner (`items/`, `recipes/`, `blocks/`, `attachables/`, Sprachdateien) nicht von Hand ändern.

## Bekannte Grenzen

- Echtes Fliegen ist mit der stabilen API nicht möglich; der Flug-Kolben gibt einen gesteuerten Schub von bis zu 6 s.
- Die Rüstungshärte von Diamant lässt sich für eigene Rüstung nicht einstellen.
- Der Schmetterangriff der Kolben ist nachgebildet (Bonus nach Fallhöhe), ohne Flächen-Wucht.
- Pfeile aus Fähigkeiten verschwinden beim Aufschlag (nicht aufsammelbar).

## Lizenz

- Code (Scripts, Tools, JSON): [MIT](LICENSE)
- Texturen (PNG): [CC BY 4.0](LICENSE-TEXTURES.md)

Kein offizielles Minecraft-Produkt. Nicht von Mojang oder Microsoft genehmigt oder mit ihnen verbunden.

---

## English

A **Minecraft Bedrock** add-on (behavior pack + resource pack): emerald tools and armor, an emerald axe with arrow rain, eight
element maces (poison, ice, fire, invisibility, wind, flight, arrow, water), the God Mace combining all of them, ghost blocks you can
walk through, a healing staff and a grappling hook. Plus a no-PvP spawn zone and a kills/deaths sidebar.

The ideas come from kids playing on their own family SMP. Gregor wrote them up and the add-on was built with Claude Code.

- Stable Script API only (`@minecraft/server` 2.11.0), no experimental toggles. Tested on BDS 1.26.66.
- No griefing: abilities never break or ignite blocks.
- All textures are original (`tools/textures.py`); ghost blocks reference vanilla textures without copying them.
- German and English names. The design notes ([`IDEE.md`](IDEE.md)) and code comments are in German.

Install: open the `.mcaddon` from [Releases](../../releases), or copy both pack folders to a dedicated server and add them to
`world_behavior_packs.json` / `world_resource_packs.json` (UUIDs above). Build: see “Selbst bauen” (Node.js ≥ 20, Python 3 + Pillow).

License: code MIT, textures CC BY 4.0. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
