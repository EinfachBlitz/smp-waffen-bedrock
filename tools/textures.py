#!/usr/bin/env python3
"""SMP Waffen – erzeugt alle eigenen Texturen (selbst gezeichnet, keine Mojang-Dateien).

Aufruf aus dem Projektordner:  python3 -B tools/textures.py
Schreibt in addon/behavior_packs/smp_waffen_bp/ und addon/resource_packs/smp_waffen_rp/.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "addon" / "behavior_packs" / "smp_waffen_bp"
RP = ROOT / "addon" / "resource_packs" / "smp_waffen_rp"


def hexrgb(h, a=255):
    h = h.lstrip("#")
    if len(h) == 8:
        a = int(h[6:8], 16)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def from_pixels(rows, palette):
    """rows: Liste gleich langer Strings, ' ' = transparent, sonst Schlüssel in palette."""
    w, h = len(rows[0]), len(rows)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        assert len(row) == w, f"Zeile {y} hat Länge {len(row)} statt {w}"
        for x, ch in enumerate(row):
            if ch != " ":
                img.putpixel((x, y), hexrgb(palette[ch]))
    return img


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)
    print("geschrieben:", path.relative_to(ROOT))


# --- Pack-Icon: Smaragd auf dunklem Grund, 16x16 entworfen, auf 128x128 vergrößert ---
EMERALD_PAL = {
    "k": "#0b2e1a",  # Kontur
    "d": "#127a3c",  # dunkel
    "m": "#17b350",  # mittel
    "l": "#41f07d",  # hell
    "w": "#d8ffe6",  # Glanz
    "b": "#1d2430",  # Hintergrund
    "r": "#3b4658",  # Rand
}

PACK_ICON = [
    "rrrrrrrrrrrrrrrr",
    "rbbbbbbbbbbbbbbr",
    "rbbbbbkkkkbbbbbr",
    "rbbbbkwllmkbbbbr",
    "rbbbkwllmmmkbbbr",
    "rbbkllllmmmdkbbr",
    "rbkllllmmmmddkbr",
    "rbkllmmmmmmddkbr",
    "rbkmmmmmmmdddkbr",
    "rbkmmmmmmddddkbr",
    "rbbkmmmmddddkbbr",
    "rbbbkmmdddddkbbr",
    "rbbbbkddddkbbbbr",
    "rbbbbbkddkbbbbbr",
    "rbbbbbbkkbbbbbbr",
    "rrrrrrrrrrrrrrrr",
]


def pack_icons():
    icon = from_pixels(PACK_ICON, EMERALD_PAL).resize((128, 128), Image.NEAREST)
    save(icon, BP / "pack_icon.png")
    save(icon, RP / "pack_icon.png")


# --- Smaragd-Gegenstände (16x16) ---------------------------------------------
# k Kontur, d dunkel, m mittel, l hell, w Glanz, h/b/B Stiel (dunkel/mittel/hell)
ITEM_PAL = {
    "k": "#0a3d1f", "d": "#138a42", "m": "#1fc25a", "l": "#5ff28f", "w": "#e0ffe9",
    "h": "#3f2710", "b": "#6e4a22", "B": "#94683a",
}


def pad16(rows):
    """Zentriert eine Skizze auf 16x16 (Zeilen auf 16 Zeichen, oben/unten auffüllen)."""
    rows = [r.ljust(16) for r in rows]
    assert all(len(r) == 16 for r in rows), [len(r) for r in rows]
    top = (16 - len(rows)) // 2
    return [" " * 16] * top + rows + [" " * 16] * (16 - len(rows) - top)


SPRITES = {
    "emerald_sword": [
        "             kkk",
        "            klwk",
        "           klwmk",
        "          klwmk ",
        "         klwmk  ",
        "        klwmk   ",
        "       klwmk    ",
        "      klwmk     ",
        "  kk klwmk      ",
        "  kdklwmk       ",
        "   kdlmk        ",
        "    kddk        ",
        "   kbkkdk       ",
        "  kbk  kk       ",
        " kBk            ",
        "khk             ",
    ],
    "emerald_pickaxe": [
        "    kkkkkk      ",
        "   klwwllmk     ",
        "    kkkkmmdk    ",
        "        kBmdk   ",
        "       kBk kdk  ",
        "      kBk   kdk ",
        "     kbk    kdk ",
        "    kbk     kmk ",
        "   kbk       kk ",
        "  kbk           ",
        " kbk            ",
        "khk             ",
        "kk              ",
    ],
    "emerald_axe": [
        "       kkk      ",
        "      kwlmk  kk ",
        "     kwllmdkkBk ",
        "     klmmmdkBk  ",
        "     kmmmdkBk   ",
        "      kddkBk    ",
        "       kkBk     ",
        "       kbk      ",
        "      kbk       ",
        "     kbk        ",
        "    kbk         ",
        "   kbk          ",
        "  khk           ",
        " khk            ",
        " kk             ",
    ],
    "emerald_shovel": [
        "          kkk   ",
        "         kwlmk  ",
        "        kwllmk  ",
        "        klmmdk  ",
        "         kmdk   ",
        "        kBkk    ",
        "       kBk      ",
        "      kbk       ",
        "     kbk        ",
        "    kbk         ",
        "   kbk          ",
        "  khk           ",
        " khk            ",
        " kk             ",
    ],
    "emerald_hoe": [
        "    kkkkkk      ",
        "   kwllmmkk     ",
        "    kkkkkBk     ",
        "        kBk     ",
        "       kbk      ",
        "      kbk       ",
        "     kbk        ",
        "    kbk         ",
        "   kbk          ",
        "  khk           ",
        " khk            ",
        " kk             ",
    ],
    "emerald_helmet": [
        "   kkkkkkkkkk   ",
        "  kwllllmmmmdk  ",
        "  klmmmmmmmmdk  ",
        "  kmmkkkkkkmdk  ",
        "  kmdk    kmdk  ",
        "  kddk    kddk  ",
        "   kk      kk   ",
    ],
    "emerald_chestplate": [
        "  kkkk    kkkk  ",
        " kwlmmkkkkmmmdk ",
        " klmmmmwlmmmmdk ",
        " kmmmmmlmmmmddk ",
        "  kkkmmmmmmdkk  ",
        "    kmmmmmmdk   ",
        "    klmmmmmdk   ",
        "    kmmmmmddk   ",
        "    kmmmmmddk   ",
        "    kkkkkkkkk   ",
    ],
    "emerald_leggings": [
        "   kkkkkkkkkk   ",
        "   kwlmmmmmdk   ",
        "   klmmmmmmdk   ",
        "   kmmmkkmmdk   ",
        "   kmmk  kmdk   ",
        "   kmdk  kmdk   ",
        "   kmdk  kmdk   ",
        "   kmdk  kddk   ",
        "   kkkk  kkkk   ",
    ],
    "emerald_boots": [
        "  kkkk    kkkk  ",
        "  klmk    kmdk  ",
        "  kmmk    kmdk  ",
        "  kmmk    kmdk  ",
        " kmmmk    kmmdk ",
        "kwlmmk    kmmmdk",
        "kkkkkk    kkkkkk",
    ],
}


def item_icons():
    for name, rows in SPRITES.items():
        save(from_pixels(pad16(rows), ITEM_PAL), RP / "textures" / "items" / f"{name}.png")


# --- Element-Streitkolben (16x16): ein Motiv, je Element eigene Farben --------
MACE_SPRITE = [
    "           k  k ",
    "         kkkkkkk",
    "        kklwwmdk",
    "       kklwmmmdk",
    "        kmmmmddk",
    "        kmmmdddk",
    "       kkkddddkk",
    "      kBk kkkk k",
    "     kBk        ",
    "    kbk         ",
    "   kbk          ",
    "  kbk           ",
    " khk            ",
    "khk             ",
    "kk              ",
]
HANDLE = {"h": "#3a2a1a", "b": "#5e4a35", "B": "#857055"}
MACE_COLORS = {  # k Kontur, d dunkel, m mittel, l hell, w Glanz
    "poison": {"k": "#25113a", "d": "#5b2a86", "m": "#7fbf3f", "l": "#b5e86b", "w": "#e7ffd0"},
    "ice": {"k": "#1c3f5c", "d": "#4f9bd1", "m": "#8fd3ff", "l": "#c9eeff", "w": "#ffffff"},
    "fire": {"k": "#4a0d00", "d": "#b3260b", "m": "#ff5a1f", "l": "#ffa33a", "w": "#ffe28a"},
    "invisibility": {"k": "#5c6168", "d": "#9aa1aab4", "m": "#c9cfd6a0", "l": "#e6eaee90", "w": "#ffffffc0"},
    "wind": {"k": "#1f5357", "d": "#5fc4c0", "m": "#a8eee8", "l": "#e3fffb", "w": "#ffffff"},
    "flight": {"k": "#3d2a66", "d": "#8a6fd1", "m": "#b9a3f5", "l": "#ddd0ff", "w": "#ffffff"},
    "arrow": {"k": "#3d2a10", "d": "#8a5a1e", "m": "#c8952f", "l": "#e8c15a", "w": "#fff0b0"},
    "water": {"k": "#06183d", "d": "#0f3d8c", "m": "#1f63c9", "l": "#4f95ee", "w": "#b8dcff"},
}
GOD_COLORS = {"k": "#5a3a00", "d": "#c08a00", "m": "#ffc81e", "l": "#ffe680", "w": "#fffbe0",
              "h": "#5a3a00", "b": "#a8741a", "B": "#e0b040"}


def mace_icons():
    for el, pal in MACE_COLORS.items():
        save(from_pixels(pad16(MACE_SPRITE), {**HANDLE, **pal}), RP / "textures" / "items" / f"{el}_mace.png")
    save(from_pixels(pad16(MACE_SPRITE), GOD_COLORS), RP / "textures" / "items" / "god_mace.png")


# --- Stufe 4: Heil-Stab und Enterhaken ------------------------------------------
EXTRA_SPRITES = {
    "healing_staff": ([
        "           kkk  ",
        "          kwprk ",
        "          kpprk ",
        "          krrdk ",
        "          kkkk  ",
        "         kGk    ",
        "        kGk     ",
        "       kgk      ",
        "      kGk       ",
        "     kgk        ",
        "    kGk         ",
        "   kgk          ",
        "  kgk           ",
        " kgk            ",
        " kk             ",
    ], {"k": "#3a1408", "w": "#ffffff", "p": "#ff8fb0", "r": "#e0304a", "d": "#8a1028",
        "G": "#ffd84a", "g": "#c79a1a"}),
    "grappling_hook": ([
        " kk    kk    kk ",
        " kIk   kIk  kIk ",
        "  kIk  kIk kIk  ",
        "   kIkkkIkkIk   ",
        "    kkIwIIkk    ",
        "      kIIk      ",
        "      kIIk      ",
        "      kIIk      ",
        "      kIIk      ",
        "      kkkk      ",
        "       kSk      ",
        "      kSkSk     ",
        "      kS kSk    ",
        "       kSSk     ",
        "        kk      ",
    ], {"k": "#2b2f36", "I": "#c8ccd2", "w": "#ffffff", "S": "#e8e2d0"}),
}


def extra_icons():
    for name, (rows, pal) in EXTRA_SPRITES.items():
        save(from_pixels(pad16(rows), pal), RP / "textures" / "items" / f"{name}.png")


# --- Rüstungs-Layer (64x32, Vanilla-UV-Aufteilung des Humanoid-Rüstungsmodells) ---
# Eigene Zeichnung: Smaragd-Platten mit Kontur und leichtem Muster; nur die UV-Bereiche werden gefüllt.
def _armor_px(x, y, x0, y0, x1, y1):
    k, d, m, l = (hexrgb(ITEM_PAL[c]) for c in "kdml")
    if x in (x0, x1 - 1) or y in (y0, y1 - 1):
        return k
    if (x * 7 + y * 3) % 11 == 0:
        return l
    return m if ((x // 2 + y // 2) % 3) else d


def _fill(img, x0, y0, x1, y1, holes=()):
    for y in range(y0, y1):
        for x in range(x0, x1):
            if any(hx0 <= x < hx1 and hy0 <= y < hy1 for hx0, hy0, hx1, hy1 in holes):
                continue
            img.putpixel((x, y), _armor_px(x, y, x0, y0, x1, y1))


def armor_layers():
    # Layer 1: Helm (Kopf), Brustpanzer (Rumpf + Schultern), Stiefel (Beine unten)
    l1 = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    _fill(l1, 8, 0, 16, 8)                                  # Kopf oben
    _fill(l1, 0, 8, 32, 13, holes=[(10, 11, 14, 13)])       # Kopf Seiten, Sehschlitz vorne
    _fill(l1, 16, 20, 40, 32)                               # Rumpf Seiten
    _fill(l1, 44, 16, 48, 20)                               # Schulter oben
    _fill(l1, 40, 20, 56, 25)                               # Schultern Seiten
    _fill(l1, 8, 16, 12, 20)                                # Stiefelsohle
    _fill(l1, 0, 27, 16, 32)                                # Stiefel Seiten
    save(l1, RP / "textures" / "models" / "armor" / "emerald_1.png")
    # Layer 2: Hose (Beine oben + Hüftband)
    l2 = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    _fill(l2, 4, 16, 8, 20)                                 # Bein oben (Deckfläche)
    _fill(l2, 0, 20, 16, 28)                                # Beine Seiten
    _fill(l2, 16, 27, 40, 32)                               # Hüftband
    save(l2, RP / "textures" / "models" / "armor" / "emerald_2.png")


# --- Drachen-Ausrüstung: gleiche Formen wie Smaragd, rote Drachenschuppen ----------------
DRAGON_PAL = {
    "k": "#2a0505", "d": "#8a0f12", "m": "#d01f1f", "l": "#ff5a3a", "w": "#ffd07a",
    "h": "#1a1a1a", "b": "#3a2a2a", "B": "#5a3a3a",
}
DRAGON_PIECES = ["sword", "pickaxe", "axe", "helmet", "chestplate", "leggings", "boots"]


def dragon_icons():
    for piece in DRAGON_PIECES:
        rows = SPRITES[f"emerald_{piece}"]
        img = from_pixels(pad16(rows), DRAGON_PAL)
        # Schuppenmuster: jedes "m"-Pixel im Schachbrett etwas dunkler
        for y in range(16):
            for x in range(16):
                if img.getpixel((x, y)) == hexrgb(DRAGON_PAL["m"]) and (x + 2 * y) % 4 == 0:
                    img.putpixel((x, y), hexrgb(DRAGON_PAL["d"]))
        save(img, RP / "textures" / "items" / f"dragon_{piece}.png")


def _dragon_px(x, y, x0, y0, x1, y1):
    k, d, m, l, w = (hexrgb(DRAGON_PAL[c]) for c in "kdmlw")
    if x in (x0, x1 - 1) or y in (y0, y1 - 1):
        return k
    # Schuppen: versetzte Bögen
    sx, sy = (x + (2 if (y // 2) % 2 else 0)) % 4, y % 2
    if sy == 1 and sx in (0, 3):
        return d
    if (x * 5 + y * 7) % 13 == 0:
        return l
    if (x * 3 + y * 11) % 29 == 0:
        return w
    return m


def _dfill(img, x0, y0, x1, y1, holes=()):
    for y in range(y0, y1):
        for x in range(x0, x1):
            if any(hx0 <= x < hx1 and hy0 <= y < hy1 for hx0, hy0, hx1, hy1 in holes):
                continue
            img.putpixel((x, y), _dragon_px(x, y, x0, y0, x1, y1))


def dragon_layers():
    l1 = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    _dfill(l1, 8, 0, 16, 8)
    _dfill(l1, 0, 8, 32, 13, holes=[(10, 11, 14, 13)])
    _dfill(l1, 16, 20, 40, 32)
    _dfill(l1, 44, 16, 48, 20)
    _dfill(l1, 40, 20, 56, 25)
    _dfill(l1, 8, 16, 12, 20)
    _dfill(l1, 0, 27, 16, 32)
    # Hörner am Helm (Kopf oben, vorne links/rechts) in Gold
    for (x, y) in [(8, 0), (9, 0), (14, 0), (15, 0)]:
        l1.putpixel((x, y), hexrgb(DRAGON_PAL["w"]))
    save(l1, RP / "textures" / "models" / "armor" / "dragon_1.png")
    l2 = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    _dfill(l2, 4, 16, 8, 20)
    _dfill(l2, 0, 20, 16, 28)
    _dfill(l2, 16, 27, 40, 32)
    save(l2, RP / "textures" / "models" / "armor" / "dragon_2.png")


ORE_STONE = ["#4a4a4f", "#5a5a60", "#3c3c41", "#66666c"]


def dragon_ore():
    """Dunkler Stein mit roten Schuppen-Einschlüssen und goldenen Funken (16x16)."""
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 255))
    for y in range(16):
        for x in range(16):
            img.putpixel((x, y), hexrgb(ORE_STONE[(x * 7 + y * 13 + (x * y) % 5) % 4]))
    spots = [(3, 3), (10, 2), (6, 7), (12, 9), (2, 11), (8, 12)]
    for cx, cy in spots:
        for dx, dy, c in [(0, 0, "m"), (1, 0, "l"), (0, 1, "d"), (1, 1, "m"), (-1, 0, "k"), (2, 1, "k"), (0, -1, "k"), (1, 2, "k")]:
            x, y = cx + dx, cy + dy
            if 0 <= x < 16 and 0 <= y < 16:
                img.putpixel((x, y), hexrgb(DRAGON_PAL[c]))
    for x, y in [(4, 3), (11, 10), (9, 12)]:
        img.putpixel((x, y), hexrgb(DRAGON_PAL["w"]))
    save(img, RP / "textures" / "blocks" / "dragon_ore.png")
    scale = [
        "                ",
        "  kkkkkkkkkkkk  ",
        " kllwwlllmmmmdk ",
        " klwllmmmmmmmdk ",
        " kllmmmmmmmmddk ",
        " kmmmmdmmmmmddk ",
        " kmmmmmdmmmmddk ",
        "  kmmmmmdmmddk  ",
        "  kmmmmmmdmddk  ",
        "   kmmmmmddk    ",
        "   kdmmmmddk    ",
        "    kdmmddk     ",
        "     kdddk      ",
        "      kkk       ",
        "                ",
        "                ",
    ]
    save(from_pixels(scale, DRAGON_PAL), RP / "textures" / "items" / "dragon_scale.png")


def mineblox_portal():
    """Portal: durchscheinende Wirbel in Violett und Smaragdgrün (16x16, eigene Zeichnung)."""
    import math
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y in range(16):
        for x in range(16):
            dx, dy = x - 7.5, y - 7.5
            r = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            w = (math.sin(a * 2 + r * 0.9) + 1) / 2  # Spirale 0..1
            g = (math.sin(r * 1.7 - a) + 1) / 2
            col = (int(70 + 90 * w), int(30 + 150 * g * (1 - w)), int(170 + 70 * w), 170 + int(60 * w))
            img.putpixel((x, y), col)
    save(img, RP / "textures" / "blocks" / "mineblox_portal.png")


def ship_blocks():
    """Raum-Update: Raumrumpfplatte, Steuerkern, Pilotensitz (16x16)."""
    def panel(base, light, dark):
        img = Image.new("RGBA", (16, 16), hexrgb(base))
        for i in range(16):
            img.putpixel((i, 0), hexrgb(light))
            img.putpixel((0, i), hexrgb(light))
            img.putpixel((i, 15), hexrgb(dark))
            img.putpixel((15, i), hexrgb(dark))
        return img
    plate = panel("#8a93a3", "#b4bccb", "#565e6e")
    for i in range(2, 14):
        plate.putpixel((i, 8), hexrgb("#747d8e"))
        plate.putpixel((8, i), hexrgb("#747d8e"))
    for x, y in [(2, 2), (13, 2), (2, 13), (13, 13)]:
        plate.putpixel((x, y), hexrgb("#3d4452"))
    save(plate, RP / "textures" / "blocks" / "hull_plate.png")
    core = panel("#2b3140", "#4a536a", "#171b26")
    for y in range(3, 13):
        for x in range(3, 13):
            d = max(abs(x - 7.5), abs(y - 7.5))
            core.putpixel((x, y), hexrgb("#d8fbff" if d < 1 else "#4fe3ff" if d < 3 else "#1a7fa8" if d < 4 else "#10364d"))
    save(core, RP / "textures" / "blocks" / "control_core.png")
    seat = panel("#333a4a", "#4d5770", "#1c212d")
    for y in range(3, 13):
        for x in range(3, 13):
            seat.putpixel((x, y), hexrgb("#b3392f" if (x + y) % 5 else "#8f2a22"))
    save(seat, RP / "textures" / "blocks" / "pilot_seat.png")

    def put(img, name):
        save(img, RP / "textures" / "blocks" / f"{name}.png")
    # Etappe 2: Geräte
    cell = panel("#3a4356", "#5b6780", "#20263a")
    for x0 in (3, 7, 11):
        for y in range(3, 13):
            for x in (x0, x0 + 1):
                cell.putpixel((x, y), hexrgb("#6dff7a" if y > 4 else "#c9ffd0"))
    put(cell, "energy_cell")
    solar = panel("#14306b", "#9aa6bd", "#6d7890")
    for y in range(1, 15):
        for x in range(1, 15):
            solar.putpixel((x, y), hexrgb("#7f9ad6" if x % 5 == 0 or y % 5 == 0 else "#2450ad" if (x + y) % 7 == 0 else "#173a85"))
    put(solar, "solar_panel")
    thr = panel("#4a4f5c", "#747b8c", "#282c36")
    for y in range(2, 14):
        for x in range(2, 14):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if d < 6:
                thr.putpixel((x, y), hexrgb("#fff3c4" if d < 1.6 else "#ffb347" if d < 3 else "#e8590c" if d < 4.3 else "#1c1f27"))
    put(thr, "thruster")
    for name, inner, mid in (("ship_lamp", "#7c8291", "#666c7a"), ("ship_lamp_on", "#fffbe6", "#ffe99a")):
        lamp = panel("#8a93a3", "#b4bccb", "#565e6e")
        for y in range(3, 13):
            for x in range(3, 13):
                lamp.putpixel((x, y), hexrgb(inner if max(abs(x - 7.5), abs(y - 7.5)) < 3.5 else mid))
        put(lamp, name)
    pc = panel("#2b3140", "#4a536a", "#171b26")
    for y in range(2, 11):
        for x in range(2, 14):
            pc.putpixel((x, y), hexrgb("#0b2416"))
    for y, w in ((3, 7), (5, 10), (7, 5), (9, 8)):
        for x in range(3, 3 + w):
            pc.putpixel((x, y), hexrgb("#4dff88"))
    for x in range(3, 13, 2):
        pc.putpixel((x, 13), hexrgb("#ff6b5e" if x == 3 else "#9fb0cc"))
    put(pc, "ship_computer")

    # Etappe 3: Mond
    import random
    rnd = random.Random(7)
    stone = Image.new("RGBA", (16, 16))
    for y in range(16):
        for x in range(16):
            stone.putpixel((x, y), hexrgb(rnd.choice(["#b9bcc6", "#b2b5c0", "#c1c4cd", "#adb0bb"])))
    for cx, cy in ((3, 4), (10, 2), (13, 9), (6, 11), (1, 13)):  # kleine Löcher
        for dx, dy, c in ((0, 0, "#5f626e"), (1, 0, "#6d707c"), (0, 1, "#747783"), (1, 1, "#d3d6de")):
            stone.putpixel(((cx + dx) % 16, (cy + dy) % 16), hexrgb(c))
    put(stone, "moon_stone")
    log = Image.new("RGBA", (16, 16))
    for y in range(16):
        for x in range(16):
            log.putpixel((x, y), hexrgb(["#77709a", "#8f86b5", "#847ba9", "#6a6389"][(x + (y // 5) * (x % 3 == 0)) % 4]))
    for x, y in ((3, 5), (4, 5), (11, 10), (12, 10)):
        log.putpixel((x, y), hexrgb("#4b4666"))
    put(log, "moon_log")
    top = Image.new("RGBA", (16, 16))
    for y in range(16):
        for x in range(16):
            d = int(max(abs(x - 7.5), abs(y - 7.5)))
            top.putpixel((x, y), hexrgb("#77709a" if d == 7 else "#d8d0f0" if d % 2 else "#b7abd9"))
    put(top, "moon_log_top")
    planks = Image.new("RGBA", (16, 16))
    for y in range(16):
        for x in range(16):
            seam = y % 4 == 3 or (x == (4 if (y // 4) % 2 else 12))
            planks.putpixel((x, y), hexrgb("#9389bd" if seam else rnd.choice(["#c3b8e6", "#bbb0df", "#cabfeb"])))
    put(planks, "moon_planks")
    leaves = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y in range(16):
        for x in range(16):
            if rnd.random() > 0.16:
                leaves.putpixel((x, y), hexrgb(rnd.choice(["#b7a5e8", "#a491dc", "#cdbff5", "#9682d0"])))
    put(leaves, "moon_leaves")
    import colorsys
    rain = Image.new("RGBA", (16, 16 * 12))
    for f in range(12):
        for y in range(16):
            for x in range(16):
                edge = x in (0, 15) or y in (0, 15)
                r, g, b = colorsys.hsv_to_rgb((f / 12 + (x + y) / 96) % 1, 0.55 if edge else 0.75, 1.0)
                rain.putpixel((x, f * 16 + y), (int(r * 255), int(g * 255), int(b * 255), 255))
    put(rain, "rainbow_block")

    # Etappe 4: Laser und Schild
    las = panel("#3b404d", "#666e82", "#20232c")
    for y in range(3, 13):
        for x in range(3, 13):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if d < 5:
                las.putpixel((x, y), hexrgb("#ffffff" if d < 1 else "#ff5a4d" if d < 2.6 else "#8c1712" if d < 3.8 else "#15171d"))
    put(las, "laser")
    side = panel("#17181c", "#2f3138", "#0b0c0e")
    put(side, "shield_side")
    top = panel("#17181c", "#2f3138", "#0b0c0e")
    for y in range(16):
        for x in range(16):
            if 4.2 <= ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5 < 5.8:
                top.putpixel((x, y), hexrgb("#f4f6fa"))
    put(top, "shield_top")
    save(Image.new("RGBA", (64, 64), (110, 255, 150, 46)), RP / "textures" / "entity" / "ship_shield.png")
    rem = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y in range(3, 15):
        for x in range(5, 11):
            edge = x in (5, 10) or y in (3, 14)
            rem.putpixel((x, y), hexrgb("#20232c" if edge else "#5b6377"))
    for x, y in ((7, 5), (8, 5), (7, 6), (8, 6)):
        rem.putpixel((x, y), hexrgb("#ff4a3d"))
    for x, y in ((7, 9), (8, 9), (7, 11), (8, 11)):
        rem.putpixel((x, y), hexrgb("#4fe3ff"))
    for x, y in ((8, 2), (8, 1), (9, 0)):
        rem.putpixel((x, y), hexrgb("#c9ced4"))
    save(rem, RP / "textures" / "items" / "laser_remote.png")

    # Etappe 5 und 6: Mondwasser (grau, Regenbogenschimmer), Kameralinse, Bildschirm
    import math
    water = Image.new("RGBA", (16, 16 * 12))
    for f in range(12):
        a = f / 12 * 2 * math.pi
        for y in range(16):
            for x in range(16):
                w = math.sin(x / 16 * 2 * math.pi + a) + math.sin(y / 16 * 4 * math.pi - a)  # nahtlos in x, y und Zeit
                r, g, b = colorsys.hsv_to_rgb((w / 4 + f / 12) % 1, 0.28 if w > 0.6 else 0.10, 0.86 if w > 1.2 else 0.70)
                water.putpixel((x, f * 16 + y), (int(r * 255), int(g * 255), int(b * 255), 170))
    put(water, "moon_water")
    lens = panel("#3b404d", "#666e82", "#20232c")
    for y in range(16):
        for x in range(16):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if d < 5.5:
                lens.putpixel((x, y), hexrgb("#ffffff" if (x, y) == (6, 6) else "#2d6fb8" if d < 2 else "#0f2947" if d < 4 else "#0b0c0e"))
    lens.putpixel((13, 2), hexrgb("#ff3030"))
    put(lens, "ship_camera_front")
    scr = Image.new("RGBA", (16, 16), hexrgb("#0d2a3f"))
    for y in range(0, 16, 4):
        for x in range(16):
            scr.putpixel((x, y), hexrgb("#13405c"))
    put(scr, "ship_screen")


def preview(path):
    """Vorschau aller Items (8-fach) für die Sichtprüfung, nicht Teil des Packs."""
    names = list(SPRITES) + [f"{el}_mace" for el in MACE_COLORS] + ["god_mace"] + list(EXTRA_SPRITES) \
        + [f"dragon_{p}" for p in DRAGON_PIECES] + ["dragon_scale"]
    cols = 9
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * 136, rows * 136), (40, 44, 52, 255))
    for i, n in enumerate(names):
        im = Image.open(RP / "textures" / "items" / f"{n}.png").resize((128, 128), Image.NEAREST)
        sheet.alpha_composite(im, ((i % cols) * 136 + 4, (i // cols) * 136 + 4))
    sheet.save(path)


# =============================================================================================
# W3/W6/W7 (Wunsch EinfachBlitz 13.12.2026): Paletten-Textur, Icons aus den Modellen, Plushie-Skins, Rüstungen, Krone
import json
import math

BUILD = ROOT / "tools" / "build" / "icons.json"


def palette_texture(pal):
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    for i, (_, h) in enumerate(pal):
        cx, cy = (i % 8) * 8, (i // 8) * 8
        for y in range(cy, cy + 8):
            for x in range(cx, cx + 8):
                img.putpixel((x, y), hexrgb(h))
    save(img, RP / "textures" / "entity" / "smpw_palette.png")


def _shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)


def render_icon(boxes, colors, size=32, car=False, yaw=35, pitch=28):
    """Orthografisches Bild der Quader (z-Buffer), Oberseite hell, Seiten dunkler."""
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))

    def proj(p):
        x, y, z = p
        if car:  # Auto von der Seite: Länge (z) waagerecht, Front links
            x, z = z, -x
        # Blick von vorne (-z) rechts oben
        x1 = x * cy - z * sy
        z1 = x * sy + z * cy
        y2 = y * cp + z1 * sp
        z2 = -y * sp + z1 * cp
        return x1, y2, z2

    faces = []
    for b in boxes:
        (ox, oy, oz), (w, h, d) = b["o"], b["s"]
        X0, X1, Y0, Y1, Z0, Z1 = ox, ox + w, oy, oy + h, oz, oz + d
        fc = b.get("f", {})
        quads = {
            "north": [(X0, Y0, Z0), (X1, Y0, Z0), (X1, Y1, Z0), (X0, Y1, Z0)],
            "south": [(X0, Y0, Z1), (X1, Y0, Z1), (X1, Y1, Z1), (X0, Y1, Z1)],
            "west": [(X0, Y0, Z0), (X0, Y0, Z1), (X0, Y1, Z1), (X0, Y1, Z0)],
            "east": [(X1, Y0, Z0), (X1, Y0, Z1), (X1, Y1, Z1), (X1, Y1, Z0)],
            "up": [(X0, Y1, Z0), (X1, Y1, Z0), (X1, Y1, Z1), (X0, Y1, Z1)],
            "down": [(X0, Y0, Z0), (X1, Y0, Z0), (X1, Y0, Z1), (X0, Y0, Z1)],
        }
        light = {"up": 1.12, "down": 0.5, "north": 0.92, "south": 0.7, "east": 0.78, "west": 0.78}
        for name, q in quads.items():
            col = _shade(hexrgb(colors[fc.get(name, b["c"])]), light[name])
            faces.append(([proj(p) for p in q], col))
    pts = [p for f, _ in faces for p in f]
    minx, maxx = min(p[0] for p in pts), max(p[0] for p in pts)
    miny, maxy = min(p[1] for p in pts), max(p[1] for p in pts)
    scale = (size - 2) / max(maxx - minx, maxy - miny, 1e-6)
    offx = (size - (maxx - minx) * scale) / 2
    offy = (size - (maxy - miny) * scale) / 2
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    zbuf = [[1e9] * size for _ in range(size)]

    def tri(a, b, c, col):
        (ax, ay, az), (bx, by, bz), (cx_, cy_, cz) = a, b, c
        den = (by - cy_) * (ax - cx_) + (cx_ - bx) * (ay - cy_)
        if abs(den) < 1e-9:
            return
        for py in range(size):
            for px in range(size):
                x, y = px + 0.5, py + 0.5
                l1 = ((by - cy_) * (x - cx_) + (cx_ - bx) * (y - cy_)) / den
                l2 = ((cy_ - ay) * (x - cx_) + (ax - cx_) * (y - cy_)) / den
                l3 = 1 - l1 - l2
                if l1 < -1e-6 or l2 < -1e-6 or l3 < -1e-6:
                    continue
                z = l1 * az + l2 * bz + l3 * cz
                if z < zbuf[py][px] - 1e-6:
                    zbuf[py][px] = z
                    img.putpixel((px, py), col)

    for q, col in faces:
        s2 = [(offx + (p[0] - minx) * scale, size - (offy + (p[1] - miny) * scale), p[2]) for p in q]
        tri(s2[0], s2[1], s2[2], col)
        tri(s2[0], s2[2], s2[3], col)
    return img


# --- Plushie-Skins (64x64, klassische Aufteilung), selbst gezeichnet ---
# Bereiche: (u, v, Breite, Höhe)
SK = {
    "head": {"top": (8, 0, 8, 8), "bottom": (16, 0, 8, 8), "right": (0, 8, 8, 8), "front": (8, 8, 8, 8), "left": (16, 8, 8, 8), "back": (24, 8, 8, 8)},
    "body": {"top": (20, 16, 8, 4), "bottom": (28, 16, 8, 4), "right": (16, 20, 4, 12), "front": (20, 20, 8, 12), "left": (28, 20, 4, 12), "back": (32, 20, 8, 12)},
    "rarm": {"top": (44, 16, 4, 4), "bottom": (48, 16, 4, 4), "right": (40, 20, 4, 12), "front": (44, 20, 4, 12), "left": (48, 20, 4, 12), "back": (52, 20, 4, 12)},
    "larm": {"top": (36, 48, 4, 4), "bottom": (40, 48, 4, 4), "right": (32, 52, 4, 12), "front": (36, 52, 4, 12), "left": (40, 52, 4, 12), "back": (44, 52, 4, 12)},
    "rleg": {"top": (4, 16, 4, 4), "bottom": (8, 16, 4, 4), "right": (0, 20, 4, 12), "front": (4, 20, 4, 12), "left": (8, 20, 4, 12), "back": (12, 20, 4, 12)},
    "lleg": {"top": (20, 48, 4, 4), "bottom": (24, 48, 4, 4), "right": (16, 52, 4, 12), "front": (20, 52, 4, 12), "left": (24, 52, 4, 12), "back": (28, 52, 4, 12)},
}


class Skin:
    def __init__(self):
        self.img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))

    def rect(self, u, v, w, h, col):
        for y in range(v, v + h):
            for x in range(u, u + w):
                self.img.putpixel((x, y), hexrgb(col) if isinstance(col, str) else col)

    def part(self, name, col, faces=None):
        for f, (u, v, w, h) in SK[name].items():
            if faces is None or f in faces:
                self.rect(u, v, w, h, col)

    def face(self, name, f, rows, pal, dx=0, dy=0):
        u, v, _, _ = SK[name][f]
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch != " ":
                    self.img.putpixel((u + dx + x, v + dy + y), hexrgb(pal[ch]))

    def band(self, name, y0, y1, col, faces=("front", "right", "left", "back")):
        for f in faces:
            u, v, w, h = SK[name][f]
            self.rect(u, v + y0, w, y1 - y0, col)


def skin_platinumdot():
    s = Skin()
    skin, hair, hair2, coat, coat2 = "#f2c9a8", "#c9a27c", "#a8835e", "#c8a27a", "#9c7a56"
    s.part("head", hair)
    s.face("head", "front", ["hhhhhhhh", "hhhhhhGh", "hsssssss", "ssssssss", "sgessegs", "ssssssss", "sssmmsss", "ssssssss"],
           {"h": hair, "s": skin, "g": "#2f9a3a", "e": "#ffffff", "m": "#c07a6a", "G": "#38c048"})
    s.face("head", "top", ["hhhhhhhh"] * 5 + ["hhhhhGGh", "hhhhGGGG", "hhhhhGGh"], {"h": hair2, "G": "#38c048"})
    for p in ("body", "rarm", "larm"):
        s.part(p, coat)
    s.face("body", "front", ["cckbbkcc"] + ["cckbbkcc", "ccbggbcc", "ccbggbcc", "ccbbgbcc", "ccbbbbcc", "ccbbbbcc", "ccbbbbcc", "CCCCCCCC", "cckbbkcc", "cckbbkcc", "cckbbkcc"],
           {"c": coat, "C": coat2, "k": "#2a2a2a", "b": "#1c1c1f", "g": "#2f9a3a"})
    s.face("body", "back", ["cccccccc", "cSSSSSSc", "SBBSSBBS", "SBSSSSBS", "SSBBBBSS", "SSSssSSS", "SBSssSBS", "SBSssSBS", "SSSssSSS", "cSSSSSSc", "cccccccc", "cccccccc"],
           {"c": coat, "S": "#7a4a2a", "B": "#a06a3a", "s": "#c0c0c0"})
    for p in ("rarm", "larm"):
        s.band(p, 8, 9, "#38c048")
        s.band(p, 10, 12, skin)
    for p in ("rleg", "lleg"):
        s.part(p, "#6a6e74")
        for y in range(0, 10, 3):
            s.band(p, y, y + 1, "#4a4e54")
        s.band(p, 10, 12, "#2fa83a")
    return s.img


def skin_gamingguides():
    s = Skin()
    blue, blue2, blue3, skin, hair = "#3fc8f2", "#2aa0d8", "#7ae4ff", "#f2c9a8", "#f2c84a"
    s.part("head", blue)
    s.face("head", "front", ["hhhhhhhh", "hhhhhhhh", "hhssssss", "ssssssss", "sbwsswbs", "ssssssss", "sssmmsss", "ssssssss"],
           {"h": hair, "s": skin, "b": "#2a6ad8", "w": "#ffffff", "m": "#d08a7a"})
    s.face("head", "right", ["BBBBBhhh"] * 4 + ["BBBBBBhs"] * 4, {"B": blue, "h": hair, "s": skin})
    s.face("head", "left", ["hhhBBBBB"] * 4 + ["shBBBBBB"] * 4, {"B": blue, "h": hair, "s": skin})
    for p in ("body", "rarm", "larm", "rleg", "lleg"):
        s.part(p, blue)
    s.face("body", "front", ["bbbbbbbb", "bBBBBBBb", "bBllllBb", "bBllllBb", "bBllllBb", "bBllllBb", "bBBBBBBb", "bbbbbbbb", "bbbbbbbb", "bbbbbbbb", "bbbbbbbb", "bbbbbbbb"],
           {"b": blue, "B": blue2, "l": blue3})
    for p in ("rleg", "lleg"):
        s.band(p, 0, 12, blue2, faces=("right", "left"))
    return s.img


def skin_ukri():
    s = Skin()
    g, g2, g3 = "#6ad06a", "#3f9a3f", "#9ae89a"
    for p in SK:
        s.part(p, g)
    import random
    rnd = random.Random(7)
    for _ in range(160):  # Schleim-Flecken
        x, y = rnd.randrange(64), rnd.randrange(64)
        if s.img.getpixel((x, y))[3]:
            s.img.putpixel((x, y), hexrgb(g2 if rnd.random() < 0.7 else g3))
    s.face("head", "front", ["        ", "        ", " kk  kk ", " kk  kk ", "        ", "   kk   ", "        ", "        "], {"k": "#1a2a1a"})
    s.face("body", "back", ["        ", " wwwwww ", " wkwwkw ", " wwwwww ", " wkwwkw ", " wwkkww ", " wwwwww ", " wwkkww ", " wwkkww ", " wwwwww ", "        ", "        "],
           {"w": "#e8f6f6", "k": "#1a2a2a"})
    return s.img


def skin_einfachemmy():
    s = Skin()
    hair, skin, pur, pur2 = "#f0e6b0", "#f2c9a8", "#a020c8", "#7a10a0"
    s.part("head", hair)
    s.face("head", "front", ["kkhhhhkk", "hhhhhhhh", "hhssssss", "hsssssss", "hsbbsbks", "hsssssss", "hssmmsss", "hhssssss"],
           {"k": "#1c1c1f", "h": hair, "s": skin, "b": "#3a2a2a", "m": "#d08a7a"})
    s.face("head", "top", ["kk    kk", "kk    kk"], {"k": "#1c1c1f"})
    for p in ("body", "rarm", "larm"):
        s.part(p, pur)
    s.face("body", "front", ["pphhhhpp", "pphhhhpp", "pppppppp", "pppwwppp", "ppwkkwpp", "ppwwwwpp", "pppwwppp", "pppppppp", "PPPPPPPP", "pppppppp", "pppppppp", "PPPPPPPP"],
           {"p": pur, "P": pur2, "h": hair, "w": "#ffffff", "k": "#1c1c1f"})
    s.face("body", "back", ["hhhhhhhh"] * 6, {"h": hair})
    for p in ("rarm", "larm"):
        s.band(p, 10, 12, skin)
    for p in ("rleg", "lleg"):
        s.part(p, "#1c1c1f")
        s.face(p, "front", ["    ", " ww ", "    ", "    ", "w   ", "    ", "  w ", "    ", "    "], {"w": "#e8e8e8"})
        s.band(p, 10, 12, "#f4f4f4")
    return s.img


def skin_minifire():
    s = Skin()
    pink, pink2, pink3, skin = "#f4a8b4", "#e0808f", "#ffd0d8", "#f8d4c4"
    s.part("head", pink)
    s.face("head", "front", ["pppppppp", "pphhhhpp", "phhhhhhp", "hsssssss", "srbssbrs", "ssssssss", "sssmssss", "ssssssss"],
           {"p": pink, "h": "#f08aa0", "s": skin, "r": "#ffffff", "b": "#c0304a", "m": "#c06070"})
    s.face("head", "top", ["PP    PP", "PP    PP", "        "] + ["        "] * 5, {"P": pink2})
    for p in ("body", "rarm", "larm"):
        s.part(p, pink)
    s.face("body", "front", ["pppppppp", "ppPPPPpp", "pPllllPp", "pPllllPp", "pPPllPPp", "pppppppp", "pppppppp", "pplllppp", "pppppppp", "pppppppp", "pppppppp", "pppppppp"],
           {"p": pink, "P": pink2, "l": pink3})
    for p in ("rleg", "lleg"):
        s.part(p, pink3)
        s.band(p, 6, 12, "#ffffff")
        s.band(p, 11, 12, "#e04060")
    return s.img


def skin_miniblitz():
    s = Skin()
    red, red2, y, skin = "#c81e1e", "#8a1010", "#f2d030", "#f2c9a8"
    s.part("head", red)
    s.face("head", "front", ["rrrrrrrr", "rRRRRRRr", "rRssssRr", "rsbssbsr", "rssssssr", "rssmmssr", "rRRRRRRr", "rrrrrrrr"],
           {"r": red, "R": red2, "s": skin, "b": "#2a1a1a", "m": "#b06050"})
    for p in ("body", "rarm", "larm", "rleg", "lleg"):
        s.part(p, red)
    s.face("body", "front", ["rrrrrrrr", "rrrrYrrr", "rrrYYrrr", "rrYYrrrr", "rYYYYYrr", "rrrYYrrr", "rrYYrrrr", "rrYrrrrr", "RRRRRRRR", "rrrrrrrr", "rrrrrrrr", "rrrrrrrr"],
           {"r": red, "R": "#f2d030", "Y": y})
    for p in ("rleg", "lleg"):
        s.band(p, 0, 12, red2)
        s.band(p, 9, 12, "#5a3418")
    return s.img


def skin_einfachgustaf():
    """Schlichte eigene Figur: blauer Pullover, graue Hose"""
    s = Skin()
    s.part("head", "#e8b890"); s.part("head", "#4a3020", ("top", "back"))
    s.rect(8, 8, 8, 2, "#4a3020")
    for x in (10, 13):
        s.rect(x, 12, 1, 1, "#203050")
    s.rect(11, 14, 2, 1, "#a05040")
    for n in ("body", "rarm", "larm"):
        s.part(n, "#2f6fc0")
    for n in ("rleg", "lleg"):
        s.part(n, "#50555c")
    return s.img


def plushie_skins(names):
    painters = {"plushie_platinumdot": skin_platinumdot, "plushie_gamingguides": skin_gamingguides, "plushie_ukri": skin_ukri, "plushie_einfachgustaf": skin_einfachgustaf,
                "plushie_einfachemmy": skin_einfachemmy, "plushie_minifire": skin_minifire, "plushie_miniblitz": skin_miniblitz}
    out = {}
    for n in names:
        img = painters[n]()
        save(img, RP / "textures" / "entity" / "plushies" / f"{n}.png")
        out[n] = img
    return out


def plushie_icon(skin):
    """Icon 16x16: Kopf vorne (8x8) über Körper (8x6) und Füßen"""
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    head = skin.crop((8, 8, 16, 16)).resize((10, 9), Image.NEAREST)
    hat = skin.crop((40, 8, 48, 16)).resize((10, 9), Image.NEAREST)
    body = skin.crop((20, 20, 28, 32)).resize((8, 5), Image.NEAREST)
    rarm = skin.crop((44, 20, 48, 32)).resize((2, 5), Image.NEAREST)
    larm = skin.crop((36, 52, 40, 64)).resize((2, 5), Image.NEAREST)
    legs = skin.crop((4, 28, 8, 32)).resize((3, 2), Image.NEAREST)
    img.alpha_composite(body, (4, 9))
    img.alpha_composite(rarm, (2, 9))
    img.alpha_composite(larm, (12, 9))
    img.alpha_composite(legs, (4, 14))
    img.alpha_composite(legs, (9, 14))
    img.alpha_composite(head, (3, 0))
    img.alpha_composite(hat, (3, 0))
    return img


SLIME_PAL = {"k": "#1f5a1f", "d": "#3f9a3f", "m": "#6ad06a", "l": "#9ae89a", "w": "#e0ffe0"}
AXO_PAL = {"k": "#7a2a4a", "d": "#d06a90", "m": "#f4a0c0", "l": "#ffd0e0", "w": "#ffffff"}


def set_icons_and_layers(set_name, pal):
    for piece in ["helmet", "chestplate", "leggings", "boots"]:
        save(from_pixels(pad16(SPRITES[f"emerald_{piece}"]), pal), RP / "textures" / "items" / f"{set_name}_{piece}.png")

    def px(x, y, x0, y0, x1, y1):
        k, d, m, l = (hexrgb(pal[c]) for c in "kdml")
        if x in (x0, x1 - 1) or y in (y0, y1 - 1):
            return k
        if set_name == "slime":
            a = 200 if (x * 5 + y * 3) % 7 else 255
            c = l if (x * 7 + y * 5) % 9 == 0 else (m if (x + y) % 5 else d)
            return c[:3] + (a,)
        return l if (x * 3 + y) % 8 == 0 else (m if (x // 2 + y) % 4 else d)

    def fill(img, x0, y0, x1, y1, holes=()):
        for y in range(y0, y1):
            for x in range(x0, x1):
                if any(hx0 <= x < hx1 and hy0 <= y < hy1 for hx0, hy0, hx1, hy1 in holes):
                    continue
                img.putpixel((x, y), px(x, y, x0, y0, x1, y1))

    l1 = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    fill(l1, 8, 0, 16, 8)
    fill(l1, 0, 8, 32, 13, holes=[(10, 11, 14, 13)])
    fill(l1, 16, 20, 40, 32)
    fill(l1, 44, 16, 48, 20)
    fill(l1, 40, 20, 56, 25)
    fill(l1, 8, 16, 12, 20)
    fill(l1, 0, 27, 16, 32)
    if set_name == "axolotl":  # Kiemen am Helm (Seiten), dunkles Pink
        for (x, y) in [(0, 8), (1, 8), (0, 9), (2, 8), (30, 8), (31, 8), (31, 9), (29, 8), (16, 8), (17, 8), (22, 8), (23, 8)]:
            l1.putpixel((x, y), hexrgb("#c02a6a"))
    save(l1, RP / "textures" / "models" / "armor" / f"{set_name}_1.png")
    l2 = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    fill(l2, 4, 16, 8, 20)
    fill(l2, 0, 20, 16, 28)
    fill(l2, 16, 27, 40, 32)
    save(l2, RP / "textures" / "models" / "armor" / f"{set_name}_2.png")


CROWN_ICON = [
    "                ",
    "                ",
    "  k    k    k   ",
    " kGk  kGk  kGk  ",
    " kGGk kGk kGGk  ",
    " kGGGkGGGkGGGk  ",
    " kGGGGGGGGGGGk  ",
    " kGrGGGbGGGrGk  ",
    " kGGGGGGGGGGGk  ",
    " kdddddddddddk  ",
    " kkkkkkkkkkkkk  ",
]


def new_content():
    data = json.loads(BUILD.read_text())
    colors = dict(data["palette"])
    palette_texture(data["palette"])
    for ic in data["icons"]:
        save(render_icon(ic["boxes"], colors, car=ic.get("car", False)), RP / "textures" / "items" / f"{ic['name']}.png")
    skins = plushie_skins(data["plushies"])
    for n, img in skins.items():
        save(plushie_icon(img), RP / "textures" / "items" / f"{n}.png")
    set_icons_and_layers("slime", SLIME_PAL)
    set_icons_and_layers("axolotl", AXO_PAL)
    save(from_pixels(pad16(CROWN_ICON), {"k": "#5a3a00", "G": "#f2c028", "d": "#b08010", "r": "#e0204a", "b": "#3a7ae0"}),
         RP / "textures" / "items" / "crown.png")


if __name__ == "__main__":
    import sys
    pack_icons()
    item_icons()
    mace_icons()
    extra_icons()
    armor_layers()
    dragon_icons()
    dragon_layers()
    dragon_ore()
    mineblox_portal()
    ship_blocks()
    new_content()
    if len(sys.argv) > 2 and sys.argv[1] == "--preview":
        preview(sys.argv[2])
