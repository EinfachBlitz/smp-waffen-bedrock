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


def preview(path):
    """Vorschau aller Items (8-fach) für die Sichtprüfung, nicht Teil des Packs."""
    names = list(SPRITES) + [f"{el}_mace" for el in MACE_COLORS] + ["god_mace"] + list(EXTRA_SPRITES)
    cols = 9
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * 136, rows * 136), (40, 44, 52, 255))
    for i, n in enumerate(names):
        im = Image.open(RP / "textures" / "items" / f"{n}.png").resize((128, 128), Image.NEAREST)
        sheet.alpha_composite(im, ((i % cols) * 136 + 4, (i // cols) * 136 + 4))
    sheet.save(path)


if __name__ == "__main__":
    import sys
    pack_icons()
    item_icons()
    mace_icons()
    extra_icons()
    armor_layers()
    if len(sys.argv) > 2 and sys.argv[1] == "--preview":
        preview(sys.argv[2])
