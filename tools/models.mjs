// SMP Waffen – Modelle aus Quadern: Möbel, Autos, Plushies, Krone (Wunsch EinfachBlitz 13.12.2026).
// Einheit: Pixel (16 = 1 Block). Modell-Vorderseite = -z (wie Vanilla-Geometrie). Farben über eine gemeinsame
// Paletten-Textur (64x64, 8x8 Felder): jede Fläche zeigt ein einfarbiges Feld → pixeliger Look ohne eigene Bilder je Modell.
// Sitzplätze (rideable) in Blöcken: +z = vorne (Spielrichtung), y über dem Boden des Wesens.

export const PALETTE = [
  ["white", "#f2f2f2"], ["offwhite", "#e6e0d4"], ["cream", "#efe3c0"], ["beige", "#d9c39a"],
  ["birch", "#e3cf9a"], ["wood_light", "#c89a5e"], ["wood", "#9c6b3c"], ["wood_dark", "#5e3d22"],
  ["black", "#1c1c1f"], ["grey_dark", "#3d3f44"], ["grey", "#6e7178"], ["grey_light", "#a9adb3"],
  ["silver", "#c9ced4"], ["chrome", "#e4e8ee"], ["tire", "#18181a"], ["glass", "#9fd3e8"],
  ["red", "#c8282a"], ["dark_red", "#7d1416"], ["orange", "#e8782a"], ["yellow", "#f2d02e"],
  ["lime", "#8fd14a"], ["green", "#3e9a3e"], ["dark_green", "#22582a"], ["teal", "#2a9a96"],
  ["light_blue", "#6cb8e8"], ["blue", "#2a5ec8"], ["navy", "#1c2a5c"], ["purple", "#7a3ec8"],
  ["magenta", "#c83ea8"], ["pink", "#f29ac0"], ["brown", "#6e4426"], ["lamp", "#fff2b0"],
  ["headlight", "#fffbe0"], ["taillight", "#ff3030"], ["fabric_blue", "#4a6ea8"], ["fabric_grey", "#8a8c90"],
  ["fabric_green", "#5e8a5a"], ["fabric_beige", "#cdbb98"], ["fabric_red", "#a83a3a"], ["mattress", "#f4f1ea"],
  ["pillow", "#fafafa"], ["blanket_blue", "#5b84c4"], ["blanket_pink", "#e48aa8"], ["plant", "#3f8f3a"],
  ["plant_dark", "#2a6a2a"], ["pot", "#b0603a"], ["screen", "#101418"], ["gold", "#e8b828"],
  ["gold_dark", "#a87a10"], ["ruby", "#e0204a"], ["metal", "#8e9298"], ["police_blue", "#2050c0"],
  ["police_light", "#3a6aff"], ["fire_red", "#d81e1e"], ["taxi", "#e8dfb8"], ["mint", "#9fe0c8"],
  ["sky", "#bfe6ff"], ["rug_red", "#b04040"], ["rug_cream", "#e8d8b8"], ["ice_pink", "#ffb8d8"],
  ["seat_dark", "#2a3448"], ["leather", "#6a3a22"], ["kallax", "#f0f0ec"], ["sapphire", "#3a7ae0"],
];
const PIDX = Object.fromEntries(PALETTE.map(([n], i) => [n, i]));
export const PALETTE_TEXTURE = "textures/entity/smpw_palette";

/** UV einer Palettenfarbe (Mitte des 8x8-Feldes, 4x4 Pixel) */
export function swatch(color) {
  const i = PIDX[color];
  if (i === undefined) throw new Error(`Farbe fehlt in PALETTE: ${color}`);
  return { uv: [(i % 8) * 8 + 2, Math.floor(i / 8) * 8 + 2], uv_size: [4, 4] };
}

/** Quader von (x0,y0,z0) bis (x1,y1,z1), Farbe c, optional andere Farbe je Fläche (f) */
export const B = (x0, y0, z0, x1, y1, z1, c, f = {}) => ({
  o: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)],
  s: [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)],
  c, f,
});
const mirrorX = (b) => ({ ...b, o: [-b.o[0] - b.s[0], b.o[1], b.o[2]] });
const both = (b) => [b, mirrorX(b)];
const FACES = ["north", "south", "east", "west", "up", "down"];

/** Bedrock-Geometrie (format 1.12.0) aus Quadern mit Paletten-UV */
export function geometry(identifier, boxes, { bone = "root", pivot = [0, 0, 0], offset = [0, 0, 0], worn = false } = {}) {
  let maxXZ = 8, maxY = 16;
  const cubes = boxes.map((b) => {
    const o = [b.o[0] + offset[0], b.o[1] + offset[1], b.o[2] + offset[2]];
    maxXZ = Math.max(maxXZ, Math.abs(o[0]), Math.abs(o[0] + b.s[0]), Math.abs(o[2]), Math.abs(o[2] + b.s[2]));
    maxY = Math.max(maxY, o[1] + b.s[1]);
    return { origin: o, size: b.s, uv: Object.fromEntries(FACES.map((f) => [f, swatch(b.f[f] ?? b.c)])) };
  });
  return {
    format_version: worn ? "1.16.0" : "1.12.0", // binding braucht 1.16.0
    "minecraft:geometry": [{
      description: {
        identifier,
        texture_width: 64,
        texture_height: 64,
        visible_bounds_width: Math.ceil((2 * maxXZ) / 16) + 1,
        visible_bounds_height: Math.ceil(maxY / 16) + 1,
        visible_bounds_offset: [0, maxY / 32, 0],
      },
      bones: [{ name: bone, ...(worn ? { binding: "q.item_slot_to_bone_name(context.item_slot)" } : {}), pivot, cubes }],
    }],
  };
}

// ---------------------------------------------------------------------------------------------
// Möbel
const legs4 = (x, z, h, w, c) => [B(-x, 0, -z, -x + w, h, -z + w, c), B(x - w, 0, -z, x, h, -z + w, c),
  B(-x, 0, z - w, -x + w, h, z, c), B(x - w, 0, z - w, x, h, z, c)];

function chair(seat, frame, { back = true, h = 8, w = 6, low = false } = {}) {
  const b = [...legs4(w, w, h - 1, 1.5, frame), B(-w, h - 1, -w, w, h, w, seat)];
  if (back) b.push(B(-w, h, w - 1.5, w, h + (low ? 6 : 10), w, frame));
  return b;
}
function armchair(c, { wide = 1, back = 14, arm = 10, seatH = 7, legs = "wood_dark" } = {}) {
  const W = 7 + (wide - 1) * 8;
  return [
    ...legs4(W, 7, 2, 1.5, legs),
    B(-W, 2, -7, W, seatH, 7, c),
    B(-W, seatH, 3, W, back, 7, c),
    B(-W, seatH, -7, -W + 2.5, arm, 3, c),
    B(W - 2.5, seatH, -7, W, arm, 3, c),
  ];
}
function cabinet(w, h, d, c, { handle = "metal", doors = 2, top, drawers = 0, base = 1 } = {}) {
  const b = [B(-w, base, -d, w, h, d, c)];
  if (base) b.push(...legs4(w - 0.5, d - 0.5, base, 1.5, "black"));
  if (top) b.push(B(-w - 0.5, h, -d - 0.5, w + 0.5, h + 1, d + 0.5, top));
  if (drawers) {
    const step = (h - base) / drawers;
    for (let i = 0; i < drawers; i++) {
      const y = base + i * step;
      b.push(B(-w + 1, y + step - 1, -d - 0.25, w - 1, y + step - 0.5, -d, "grey_dark"));
      b.push(B(-1.5, y + step / 2 - 0.5, -d - 0.75, 1.5, y + step / 2 + 0.5, -d, handle));
    }
  } else if (doors === 2) {
    b.push(B(-0.25, base + 1, -d - 0.25, 0.25, h - 1, -d, "grey_dark"));
    b.push(B(-2, h / 2, -d - 0.75, -1, h / 2 + 3, -d, handle), B(1, h / 2, -d - 0.75, 2, h / 2 + 3, -d, handle));
  } else if (doors === 1) {
    b.push(B(w - 3, h / 2, -d - 0.75, w - 2, h / 2 + 3, -d, handle));
  }
  return b;
}
function bed(blanket, frame, { wide = 1, h = 6, kids = false } = {}) {
  const W = 7.5 + (wide - 1) * 8;
  const L0 = -8, L1 = kids ? 16 : 24; // Kopfende hinten (+z)
  return [
    B(-W, 0, L0, W, 3, L1, frame),
    B(-W + 0.5, 3, L0 + 0.5, W - 0.5, h, L1 - 0.5, "mattress"),
    B(-W + 0.5, h, L0 + 0.5, W - 0.5, h + 1, L1 - 7, blanket),
    ...(wide > 1 ? [B(-W + 1.5, h, L1 - 6, -1, h + 2, L1 - 1.5, "pillow"), B(1, h, L1 - 6, W - 1.5, h + 2, L1 - 1.5, "pillow")]
      : [B(-W + 1.5, h, L1 - 6, W - 1.5, h + 2, L1 - 1.5, "pillow")]),
    B(-W, 0, L1, W, h + 9, L1 + 1.5, frame),
    B(-W, 0, L0 - 1.5, W, h + 3, L0, frame),
  ];
}
function lampBoxes(kind) {
  switch (kind) {
    case "stehlampe": return [B(-3, 0, -3, 3, 1, 3, "black"), B(-0.5, 1, -0.5, 0.5, 22, 0.5, "black"), B(-3.5, 22, -3.5, 3.5, 28, 3.5, "lamp")];
    case "tischlampe": return [B(-3, 0, -3, 3, 1, 3, "wood"), B(-0.5, 1, -0.5, 0.5, 6, 0.5, "wood"), B(-3, 6, -3, 3, 11, 3, "cream")];
    case "bogenlampe": return [B(-3, 0, -3, 3, 2, 3, "grey_dark"), B(-0.5, 2, -0.5, 0.5, 26, 0.5, "chrome"),
      B(-0.5, 26, -8, 0.5, 27, 0.5, "chrome"), B(-3, 22, -11, 3, 26, -5, "chrome", { down: "lamp" })];
    case "papierlampe": return [B(-0.5, 0, -0.5, 0.5, 2, 0.5, "black"), B(-4, 2, -4, 4, 10, 4, "pillow"), B(-3, 1.5, -3, 3, 10.5, 3, "lamp")];
    case "schreibtischlampe": return [B(-2.5, 0, -2.5, 2.5, 1, 2.5, "black"), B(-0.5, 1, 1, 0.5, 9, 2, "black"),
      B(-0.5, 8, -4, 0.5, 9, 2, "black"), B(-2, 6, -6, 2, 9, -2, "black", { down: "lamp" })];
    case "laterne": return [B(-3, 0, -3, 3, 1, 3, "black"), B(-2.5, 1, -2.5, 2.5, 9, 2.5, "lamp"), ...both(B(2.5, 1, -3, 3, 9, -2.5, "black")),
      ...both(B(2.5, 1, 2.5, 3, 9, 3, "black")), B(-3.5, 9, -3.5, 3.5, 10, 3.5, "black"), B(-0.5, 10, -0.5, 0.5, 12, 0.5, "black")];
    case "pilzlampe": return [B(-1.5, 0, -1.5, 1.5, 6, 1.5, "offwhite"), B(-5, 6, -5, 5, 9, 5, "red"), B(-3, 9, -3, 3, 10, 3, "red"),
      B(-4, 9, -1, -2, 9.5, 1, "white"), B(2, 8.5, 2, 4, 9.5, 4, "white")];
    case "lavalampe": return [B(-2, 0, -2, 2, 3, 2, "chrome"), B(-1.5, 3, -1.5, 1.5, 11, 1.5, "magenta"), B(-1, 5, -1, 1, 7, 1, "orange"),
      B(-1.5, 11, -1.5, 1.5, 12, 1.5, "chrome")];
  }
  throw new Error(kind);
}

// kind: seat (Sitzplätze), storage (Kiste), lamp (an/aus), bed (schlafen), deco
// seats: [x, y, z] in Blöcken (y = Sitzhöhe in Pixeln/16 + SEAT_Y)
const SEAT_Y = -0.35; // Versatz Spieler-Sitzpunkt (im Spiel prüfen)
const seat = (px, x = 0, z = 0) => [x, px / 16 + SEAT_Y, z];
const F = (id, de, kind, boxes, extra = {}) => ({ id: `f_${id}`, de, kind, boxes, ...extra });

export const FURNITURE = [
  // Sitzen (16)
  F("stuhl_holz", "Holzstuhl", "seat", chair("wood_light", "wood"), { seats: [seat(8)] }),
  F("stuhl_weiss", "Stuhl weiß", "seat", chair("white", "white"), { seats: [seat(8)] }),
  F("stuhl_schwarz", "Stuhl schwarz", "seat", chair("black", "metal"), { seats: [seat(8)] }),
  F("hocker", "Hocker", "seat", chair("birch", "birch", { back: false, w: 5 }), { seats: [seat(8)] }),
  F("barhocker", "Barhocker", "seat", [B(-4, 0, -4, 4, 1, 4, "chrome"), B(-0.75, 1, -0.75, 0.75, 13, 0.75, "chrome"),
    B(-4.5, 13, -4.5, 4.5, 15, 4.5, "black"), B(-3, 6, -3, 3, 6.5, 3, "chrome")], { seats: [seat(15)] }),
  F("sessel_grau", "Sessel grau", "seat", armchair("fabric_grey"), { seats: [seat(7)] }),
  F("ohrensessel", "Ohrensessel grün", "seat", [...armchair("fabric_green", { back: 18 }), B(-7, 14, 1, -5, 18, 5, "fabric_green"),
    B(5, 14, 1, 7, 18, 5, "fabric_green")], { seats: [seat(7)] }),
  F("sofa2_blau", "Sofa 2-Sitzer blau", "seat", armchair("fabric_blue", { wide: 2 }), { seats: [seat(7, -0.5), seat(7, 0.5)], width: 2 }),
  F("sofa3_grau", "Sofa 3-Sitzer grau", "seat", armchair("fabric_grey", { wide: 3 }), { seats: [seat(7, -1), seat(7, 0), seat(7, 1)], width: 3 }),
  F("sofa3_beige", "Sofa 3-Sitzer beige", "seat", armchair("fabric_beige", { wide: 3, legs: "black" }),
    { seats: [seat(7, -1), seat(7, 0), seat(7, 1)], width: 3 }),
  F("schaukelstuhl", "Schaukelstuhl", "seat", [...both(B(5, 0, -8, 6, 1.5, 8, "wood_dark")), ...chair("wood", "wood", { h: 9 }).map((b) => ({ ...b, o: [b.o[0], b.o[1] + 1.5, b.o[2]] }))],
    { seats: [seat(10)] }),
  F("buerostuhl", "Bürostuhl", "seat", [B(-5, 0, -0.5, 5, 1, 0.5, "black"), B(-0.5, 0, -5, 0.5, 1, 5, "black"), B(-0.75, 1, -0.75, 0.75, 7, 0.75, "chrome"),
    B(-5, 7, -5, 5, 9, 5, "seat_dark"), B(-5, 9, 3, 5, 20, 5, "seat_dark"), ...both(B(5, 9, -3, 6, 12, 2, "black"))], { seats: [seat(9)] }),
  F("sitzsack", "Sitzsack rot", "seat", [B(-7, 0, -7, 7, 5, 7, "fabric_red"), B(-6, 5, 0, 6, 10, 7, "fabric_red"), B(-5, 5, -5, 5, 6, 0, "fabric_red")],
    { seats: [seat(5)] }),
  F("bank_holz", "Sitzbank Holz", "seat", [...legs4(15, 5, 7, 2, "wood_dark"), B(-15, 7, -5, 15, 8.5, 5, "wood_light"), B(-15, 8.5, 4, 15, 17, 5.5, "wood_light")],
    { seats: [seat(8.5, -0.5), seat(8.5, 0.5)], width: 2 }),
  F("gartenstuhl", "Gartenstuhl grün", "seat", chair("green", "green", { h: 7 }), { seats: [seat(7)] }),
  F("kinderstuhl", "Kinderstuhl rosa", "seat", chair("pink", "white", { h: 6, w: 4, low: true }), { seats: [seat(6)] }),

  // Aufbewahren (14) – Kiste mit 27 Feldern
  F("kleiderschrank_weiss", "Kleiderschrank weiß", "storage", cabinet(8, 31, 7, "white", { doors: 2 }), { height: 2 }),
  F("kleiderschrank_holz", "Kleiderschrank Holz", "storage", cabinet(8, 31, 7, "wood", { doors: 2, handle: "gold" }), { height: 2 }),
  F("kommode_weiss", "Kommode weiß", "storage", cabinet(8, 14, 6, "white", { drawers: 3 })),
  F("kommode_holz", "Kommode Holz", "storage", cabinet(8, 14, 6, "wood_light", { drawers: 3, handle: "black" })),
  F("wuerfelregal", "Würfelregal", "storage", [B(-8, 0, -6, 8, 16, 6, "kallax", { north: "kallax" }), B(-7, 1, -6.25, -0.5, 7.5, -6, "grey_dark"),
    B(0.5, 1, -6.25, 7, 7.5, -6, "fabric_blue"), B(-7, 8.5, -6.25, -0.5, 15, -6, "fabric_beige"), B(0.5, 8.5, -6.25, 7, 15, -6, "grey_dark")]),
  F("buecherregal", "Bücherregal", "storage", [B(-8, 0, -5, 8, 30, 5, "wood"), ...[3, 10.5, 18, 25.5].flatMap((y, i) =>
    ["red", "blue", "green", "yellow", "purple", "orange"].map((c, k) => B(-7 + k * 2.3, y, -5.25, -5.2 + k * 2.3, y + 4.5 - ((k + i) % 3), -5, c)))],
    { height: 2 }),
  F("nachttisch", "Nachttisch", "storage", cabinet(5, 10, 5, "white", { drawers: 2 })),
  F("kuechenschrank", "Küchenschrank", "storage", cabinet(8, 14, 7, "white", { top: "wood_light", doors: 2, handle: "chrome" })),
  F("kuehlschrank", "Kühlschrank", "storage", [...cabinet(7, 30, 7, "white", { doors: 1, handle: "grey" }), B(-6, 19, -7.25, 6, 19.5, -7, "grey_light")],
    { height: 2 }),
  F("spielzeugkiste", "Spielzeugkiste", "storage", [B(-8, 0, -6, 8, 9, 6, "sky"), B(-8.5, 9, -6.5, 8.5, 10.5, 6.5, "yellow"),
    B(-5, 3, -6.25, -1, 7, -6, "red"), B(1, 3, -6.25, 5, 7, -6, "green")]),
  F("tv_bank", "TV-Bank", "storage", cabinet(8, 7, 6, "black", { doors: 2, handle: "grey" })),
  F("schuhschrank", "Schuhschrank", "storage", cabinet(8, 18, 4, "offwhite", { drawers: 3 })),
  F("vitrine", "Vitrine", "storage", [B(-7, 0, -6, 7, 30, 6, "glass"), B(-7.5, 0, -6.5, 7.5, 1, 6.5, "black"), B(-7.5, 30, -6.5, 7.5, 31, 6.5, "black"),
    B(-6.5, 10, -5.5, 6.5, 10.5, 5.5, "glass"), B(-6.5, 20, -5.5, 6.5, 20.5, 5.5, "glass"), B(-3, 11, -1, -1, 14, 1, "ruby"), B(2, 21, -1, 4, 24, 1, "gold")],
    { height: 2 }),
  F("rollcontainer", "Rollcontainer", "storage", [...cabinet(6, 13, 6, "grey_light", { drawers: 3, base: 1.5, handle: "black" })]),

  // Lampen (8) – an/aus, Licht über Lichtblock
  F("stehlampe", "Stehlampe", "lamp", lampBoxes("stehlampe"), { light: 1, height: 2 }),
  F("tischlampe", "Tischlampe", "lamp", lampBoxes("tischlampe"), { light: 0 }),
  F("bogenlampe", "Bogenlampe", "lamp", lampBoxes("bogenlampe"), { light: 1, height: 2 }),
  F("papierlampe", "Papierlampe", "lamp", lampBoxes("papierlampe"), { light: 0 }),
  F("schreibtischlampe", "Schreibtischlampe", "lamp", lampBoxes("schreibtischlampe"), { light: 0 }),
  F("laterne", "Gartenlaterne", "lamp", lampBoxes("laterne"), { light: 0 }),
  F("pilzlampe", "Pilzlampe", "lamp", lampBoxes("pilzlampe"), { light: 0 }),
  F("lavalampe", "Lavalampe", "lamp", lampBoxes("lavalampe"), { light: 0 }),

  // Betten (5) – schlafen (Nacht überspringen, Spawnpunkt)
  F("bett_weiss", "Einzelbett weiß", "bed", bed("blanket_blue", "white"), { length: 2 }),
  F("bett_doppel", "Doppelbett Holz", "bed", bed("fabric_beige", "wood", { wide: 2 }), { length: 2, width: 2 }),
  F("bett_kinder", "Kinderbett rosa", "bed", bed("blanket_pink", "white", { kids: true }), { length: 2 }),
  F("bett_blau", "Bett blau", "bed", bed("navy", "grey_dark"), { length: 2 }),
  F("etagenbett", "Etagenbett", "bed", [...bed("red", "wood_light"), ...bed("blue", "wood_light").map((b) => ({ ...b, o: [b.o[0], b.o[1] + 14, b.o[2]] })),
    ...both(B(7.5, 0, -9.5, 8.5, 30, -8, "wood_light"))], { length: 2, height: 2 }),

  // Tische und Deko (7)
  F("esstisch", "Esstisch", "deco", [...legs4(14, 7, 14, 2, "wood_dark"), B(-15, 14, -8, 15, 16, 8, "wood_light")], { width: 2 }),
  F("couchtisch", "Couchtisch", "deco", [...legs4(7, 7, 6, 1.5, "black"), B(-8, 6, -8, 8, 7.5, 8, "white"), B(-7, 2, -7, 7, 2.5, 7, "white")]),
  F("schreibtisch", "Schreibtisch", "deco", [...legs4(14, 6, 12, 1.5, "grey"), B(-15, 12, -7, 15, 13.5, 7, "birch"), B(-12, 13.5, 3, -4, 19, 4, "screen"),
    B(-8.5, 13.5, 4, -7.5, 15, 5, "black")], { width: 2 }),
  F("pflanze_klein", "Topfpflanze", "deco", [B(-3, 0, -3, 3, 5, 3, "pot"), B(-2, 5, -2, 2, 9, 2, "plant"), B(-4, 7, -1, 4, 10, 1, "plant_dark"), B(-1, 7, -4, 1, 11, 4, "plant")]),
  F("pflanze_gross", "Zimmerpalme", "deco", [B(-4, 0, -4, 4, 7, 4, "white"), B(-0.75, 7, -0.75, 0.75, 22, 0.75, "brown"),
    B(-8, 21, -1.5, 8, 22, 1.5, "plant"), B(-1.5, 22, -8, 1.5, 23, 8, "plant_dark"), B(-5, 23, -5, 5, 25, 5, "plant")], { height: 2 }),
  F("fernseher", "Fernseher", "deco", [B(-4, 0, -2, 4, 1, 2, "black"), B(-0.5, 1, -0.5, 0.5, 4, 0.5, "black"), B(-12, 4, -0.75, 12, 18, 0.75, "black"),
    B(-11, 5, -1, 11, 17, -0.75, "screen")], { width: 2 }),
  F("teppich", "Teppich", "deco", [B(-16, 0, -12, 16, 0.5, 12, "rug_red"), B(-13, 0.5, -9, 13, 0.75, 9, "rug_cream"), B(-9, 0.75, -5, 9, 1, 5, "rug_red")],
    { width: 2, flat: true }),
];

// ---------------------------------------------------------------------------------------------
// Autos: 12 Formen × 5 Farben + 7 Sonderfahrzeuge = 67
const COLORS = {
  rot: "red", blau: "blue", schwarz: "black", weiss: "white", silber: "silver", gruen: "green", gelb: "yellow",
  orange: "orange", pink: "pink", lila: "purple", tuerkis: "teal", dunkelblau: "navy",
};
const COLOR_DE = { rot: "rot", blau: "blau", schwarz: "schwarz", weiss: "weiß", silber: "silber", gruen: "grün", gelb: "gelb",
  orange: "orange", pink: "pink", lila: "lila", tuerkis: "türkis", dunkelblau: "dunkelblau" };

/** Auto aus Grundmaßen (Pixel). rows: Sitze je Reihe von vorne. */
function car(s, col) {
  const { len, wid, hood, trunk, bodyH, cabinH, wheel = 4, clear = 3, roof = true, rows = [2, 2], cabin = col } = s;
  const L2 = len / 2, W2 = wid / 2;
  const y0 = clear, y1 = clear + bodyH, y2 = y1 + cabinH;
  const zc0 = -L2 + hood, zc1 = L2 - trunk;
  const b = [B(-W2, y0, -L2, W2, y1, L2, col)];
  if (roof) {
    b.push(B(-W2 + 1, y1, zc0, W2 - 1, y2 - 1, zc1, "glass"));
    b.push(B(-W2 + 1, y2 - 1, zc0 + 1, W2 - 1, y2, zc1, cabin));
    if (zc1 - zc0 > 20) b.push(B(-W2 + 0.75, y1, (zc0 + zc1) / 2 - 1, W2 - 0.75, y2 - 1, (zc0 + zc1) / 2 + 1, cabin));
    b.push(B(-W2 + 0.75, y1, zc1 - 1.5, W2 - 0.75, y2 - 1, zc1, cabin));
  } else {
    b.push(B(-W2 + 1, y1, zc0, W2 - 1, y1 + 5, zc0 + 1, "glass"));
    const step = (zc1 - zc0 - 2) / rows.length;
    rows.forEach((n, i) => b.push(B(-W2 + 2, y1 - 1, zc0 + 3 + i * step, W2 - 2, y1 + 4, zc0 + 3 + i * step + 3, "seat_dark")));
  }
  const wz = L2 - wheel - 4;
  for (const z of [-wz, wz]) {
    b.push(...both(B(W2 - 3.5, 0, z - wheel, W2 + 0.5, 2 * wheel, z + wheel, "tire")));
    b.push(...both(B(W2 + 0.5, wheel - 1.5, z - 1.5, W2 + 1, wheel + 1.5, z + 1.5, "chrome")));
  }
  b.push(...both(B(W2 - 6, y1 - 3, -L2 - 0.5, W2 - 2, y1 - 1, -L2, "headlight")));
  b.push(...both(B(W2 - 5, y1 - 3, L2, W2 - 1.5, y1 - 1, L2 + 0.5, "taillight")));
  b.push(B(-4, y0 + 1, -L2 - 0.5, 4, y0 + 4, -L2, "grey_dark"));
  b.push(B(-W2, y0 - 1, -L2 - 1, W2, y0 + 1, -L2 + 2, "grey_dark"), B(-W2, y0 - 1, L2 - 2, W2, y0 + 1, L2 + 1, "grey_dark"));
  for (const e of s.extras?.(col, { L2, W2, y0, y1, y2, zc0, zc1 }) ?? []) b.push(e);
  // Sitze: Reihen gleichmäßig in der Kabine, vorne = +z im Sitz-Koordinatensystem
  const seats = [];
  const span = (zc1 - zc0) / rows.length;
  rows.forEach((n, i) => {
    const zm = zc0 + (i + 0.5) * span;
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? 0 : (-W2 / 2 + (k * W2) / (n - 1)) / 16;
      seats.push([+x.toFixed(2), +((y1 - 5) / 16 + SEAT_Y + 0.2).toFixed(2), +(-zm / 16).toFixed(2)]);
    }
  });
  return { boxes: b, seats, size: [Math.min(wid / 16, 2), Math.max(1, y2 / 16)] };
}

const SHAPES = [
  ["kleinwagen", "Kleinwagen", { len: 40, wid: 24, hood: 8, trunk: 4, bodyH: 8, cabinH: 8, rows: [2] }, ["rot", "gelb", "tuerkis", "pink", "weiss"]],
  ["kompakt", "Kompaktwagen", { len: 48, wid: 26, hood: 10, trunk: 6, bodyH: 8, cabinH: 8, rows: [2, 2] }, ["blau", "silber", "rot", "schwarz", "orange"]],
  ["limousine", "Limousine", { len: 60, wid: 28, hood: 14, trunk: 12, bodyH: 8, cabinH: 8, rows: [2, 3] }, ["schwarz", "silber", "dunkelblau", "weiss", "rot"]],
  ["kombi", "Kombi", { len: 60, wid: 28, hood: 14, trunk: 2, bodyH: 8, cabinH: 8, rows: [2, 3] }, ["silber", "blau", "gruen", "weiss", "schwarz"]],
  ["suv", "SUV", { len: 60, wid: 30, hood: 12, trunk: 2, bodyH: 11, cabinH: 9, wheel: 5, clear: 4, rows: [2, 3] }, ["schwarz", "weiss", "dunkelblau", "rot", "silber"]],
  ["sportwagen", "Sportwagen", { len: 56, wid: 28, hood: 20, trunk: 10, bodyH: 6, cabinH: 6, clear: 2, rows: [2],
    extras: (c, { L2, W2, y1 }) => [B(-W2 + 1, y1 + 2, L2 - 3, W2 - 1, y1 + 3, L2, c), ...both(B(W2 - 4, y1, L2 - 2, W2 - 3, y1 + 2, L2 - 1, "black"))] },
  ["rot", "gelb", "orange", "schwarz", "lila"]],
  ["cabrio", "Cabrio", { len: 52, wid: 26, hood: 14, trunk: 8, bodyH: 8, cabinH: 6, roof: false, rows: [2, 2] }, ["rot", "weiss", "tuerkis", "pink", "silber"]],
  ["pickup", "Pick-up", { len: 64, wid: 30, hood: 14, trunk: 30, bodyH: 10, cabinH: 9, wheel: 5, clear: 4, rows: [2],
    extras: (c, { L2, W2, y1 }) => [...both(B(W2 - 1, y1, L2 - 29, W2, y1 + 4, L2, c)), B(-W2, y1, L2 - 1, W2, y1 + 4, L2, c)] },
  ["blau", "rot", "schwarz", "orange", "gruen"]],
  ["transporter", "Transporter", { len: 64, wid: 30, hood: 6, trunk: 0, bodyH: 10, cabinH: 14, rows: [3] }, ["weiss", "silber", "blau", "gelb", "rot"]],
  ["minibus", "Kleinbus", { len: 72, wid: 30, hood: 6, trunk: 0, bodyH: 10, cabinH: 14, rows: [2, 3, 2, 2] }, ["gelb", "weiss", "blau", "orange", "tuerkis"]],
  ["gelaendewagen", "Geländewagen", { len: 52, wid: 28, hood: 12, trunk: 2, bodyH: 10, cabinH: 10, wheel: 6, clear: 5, rows: [2, 2],
    extras: (c, { L2, y1 }) => [B(-4, y1 - 6, L2, 4, y1 + 2, L2 + 3, "tire")] }, ["gruen", "schwarz", "silber", "orange", "weiss"]],
  ["oldtimer", "Oldtimer", { len: 52, wid: 24, hood: 18, trunk: 8, bodyH: 7, cabinH: 9, rows: [2],
    extras: (c, { L2, W2, y0 }) => [...both(B(W2 - 4, y0 + 2, -L2 + 2, W2 + 1, y0 + 4, L2 - 2, "black"))] }, ["schwarz", "dunkelblau", "rot", "gruen", "weiss"]],
];

const SPECIALS = [
  ["polizei", "Polizeiauto", SHAPES[2][2], "silber", (b, s) => [...b, B(-6, s.y2, -2, 6, s.y2 + 2, 2, "police_light"),
    B(-s.W2, s.y0 + 3, -s.L2, s.W2, s.y0 + 5, s.L2, "police_blue")]],
  ["feuerwehr", "Feuerwehrauto", { len: 80, wid: 32, hood: 4, trunk: 54, bodyH: 12, cabinH: 12, wheel: 6, clear: 5, rows: [2, 2] }, "fire_red",
    (b, s) => [...b, B(-s.W2, s.y1, -s.L2 + 26, s.W2, s.y2 + 2, s.L2, "fire_red"), B(-4, s.y2 + 2, -s.L2 + 10, 4, s.y2 + 3.5, s.L2 + 4, "silver"),
      B(-6, s.y2, -s.L2 + 8, 6, s.y2 + 2, -s.L2 + 12, "police_light")]],
  ["krankenwagen", "Krankenwagen", SHAPES[8][2], "white", (b, s) => [...b, B(-s.W2 - 0.25, s.y1 + 4, -s.L2 + 8, s.W2 + 0.25, s.y1 + 7, s.L2, "red"),
    B(-6, s.y2, -s.L2 + 8, 6, s.y2 + 2, -s.L2 + 12, "police_light")]],
  ["taxi", "Taxi", SHAPES[2][2], "taxi", (b, s) => [...b, B(-4, s.y2, -2, 4, s.y2 + 3, 2, "yellow", { north: "black", south: "black" })]],
  ["eiswagen", "Eiswagen", SHAPES[8][2], "ice_pink", (b, s) => [...b, B(-3, s.y2, 4, 3, s.y2 + 6, 10, "cream"), B(-4, s.y2 + 6, 3, 4, s.y2 + 9, 11, "mint")]],
  ["rennwagen", "Rennwagen", { len: 64, wid: 26, hood: 26, trunk: 22, bodyH: 5, cabinH: 0, clear: 2, wheel: 5, roof: false, rows: [1],
    extras: (c, { L2, W2, y1 }) => [B(-W2 - 2, 2, -L2 - 2, W2 + 2, 3, -L2 + 2, c), B(-W2 - 1, y1 + 4, L2 - 4, W2 + 1, y1 + 5, L2, c),
      ...both(B(W2 - 6, y1, L2 - 3, W2 - 5, y1 + 4, L2 - 1, "black"))] }, "red", (b) => b],
  ["kart", "Kart", { len: 28, wid: 20, hood: 8, trunk: 6, bodyH: 3, cabinH: 0, clear: 1, wheel: 3, roof: false, rows: [1] }, "lime", (b) => b],
];

export const CARS = [];
for (const [id, de, spec, cols] of SHAPES) {
  for (const k of cols) {
    const m = car(spec, COLORS[k]);
    CARS.push({ id: `car_${id}_${k}`, de: `${de} ${COLOR_DE[k]}`, ...m });
  }
}
for (const [id, de, spec, col, extra] of SPECIALS) {
  const m = car(spec, COLORS[col] ?? col);
  const L2 = spec.len / 2, W2 = spec.wid / 2, y0 = spec.clear ?? 3, y1 = y0 + spec.bodyH, y2 = y1 + spec.cabinH;
  CARS.push({ id: `car_${id}`, de, ...m, boxes: extra(m.boxes, { L2, W2, y0, y1, y2 }) });
}

// ---------------------------------------------------------------------------------------------
// Plushies: kleine sitzende Figur, Skin-Aufteilung 64x64 (je Fläche eigenes UV-Rechteck, verkleinert)
export const PLUSHIES = [
  { id: "plushie_platinumdot", de: "Plushie PlatinumDot" },
  { id: "plushie_gamingguides", de: "Plushie Gamingguides" },
  { id: "plushie_ukri", de: "Plushie Ukri" },
  { id: "plushie_einfachemmy", de: "Plushie EinfachEmmy" },
  { id: "plushie_einfachgustaf", de: "Plushie EinfachGustaf" },
  { id: "plushie_minifire", de: "Plushie MiniFire" },
  { id: "plushie_miniblitz", de: "Plushie MiniBlitz" },
];

/** Flächen-UV eines Skin-Quaders (Vanilla-Box-UV, u/v Ursprung, w/h/d Größe im Skin) */
function skinFaces(u, v, w, h, d) {
  return {
    north: { uv: [u + d, v + d], uv_size: [w, h] },
    south: { uv: [u + 2 * d + w, v + d], uv_size: [w, h] },
    east: { uv: [u, v + d], uv_size: [d, h] },
    west: { uv: [u + d + w, v + d], uv_size: [d, h] },
    up: { uv: [u + d, v], uv_size: [w, d] },
    down: { uv: [u + d + w, v + d], uv_size: [w, -d] },
  };
}
const LEG_ROT = -90; // Beine nach vorne (-z); Vorzeichen mit mct render geprüft
/** Teile der sitzenden Figur: [Name, Ursprung, Größe, Skin-UV, Skin-Größe, Pivot?, Drehung?, Aufblähen?] */
function plushieCubes(dy = 0) {
  const P = (o, s, uv, ss, extra = {}) => ({ origin: [o[0], o[1] + dy, o[2]], size: s, uv: skinFaces(uv[0], uv[1], ...ss), ...extra });
  const leg = (x, uv) => P([x, -2.75, -1.25], [2, 4, 2.5], uv, [4, 12, 4], { pivot: [x + 1, 1.25 + dy, 0], rotation: [LEG_ROT, 0, 0] });
  return [
    P([-2, 2, -1.5], [4, 4.5, 3], [16, 16], [8, 12, 4]), // Körper
    P([-2, 2, -1.5], [4, 4.5, 3], [16, 32], [8, 12, 4], { inflate: 0.2 }), // Jacke
    P([-3, 6.5, -3], [6, 6, 6], [0, 0], [8, 8, 8]), // Kopf
    P([-3, 6.5, -3], [6, 6, 6], [32, 0], [8, 8, 8], { inflate: 0.35 }), // Hut-Schicht
    P([-3.5, 2, -1.25], [1.5, 4.5, 2.5], [40, 16], [4, 12, 4]), // rechter Arm
    P([2, 2, -1.25], [1.5, 4.5, 2.5], [32, 48], [4, 12, 4]), // linker Arm
    leg(-2, [0, 16]), // rechtes Bein (nach vorne gedreht)
    leg(0, [16, 48]), // linkes Bein
  ];
}
export function plushieGeometry(identifier, { onHead = false } = {}) {
  const cubes = plushieCubes(onHead ? 32 : 0);
  // Auf dem Kopf wie im Microsoft-Beispiel custom_items/crown: Spieler-Koordinaten, Bone per binding an den Rüstungsplatz
  return {
    format_version: onHead ? "1.16.0" : "1.12.0",
    "minecraft:geometry": [{
      description: { identifier, texture_width: 64, texture_height: 64, visible_bounds_width: 2, visible_bounds_height: 3.5, visible_bounds_offset: [0, 1.25, 0] },
      bones: [onHead ? { name: "smpw_plushie", binding: "q.item_slot_to_bone_name(context.item_slot)", pivot: [0, 24, 0], cubes } : { name: "root", pivot: [0, 0, 0], cubes }],
    }],
  };
}

// Krone (MineBlox-Rang): Goldring mit Zacken und Rubinen, sitzt auf dem Kopf
export const CROWN_BOXES = [
  B(-4.5, 32, -4.5, 4.5, 34, -3.5, "gold"), B(-4.5, 32, 3.5, 4.5, 34, 4.5, "gold"),
  B(-4.5, 32, -3.5, -3.5, 34, 3.5, "gold"), B(3.5, 32, -3.5, 4.5, 34, 3.5, "gold"),
  ...[-4.5, -0.5, 3.5].flatMap((x) => [B(x, 34, -4.5, x + 1, 36, -3.5, "gold"), B(x, 34, 3.5, x + 1, 36, 4.5, "gold")]),
  ...[-0.5].flatMap((z) => [B(-4.5, 34, z, -3.5, 36, z + 1, "gold"), B(3.5, 34, z, 4.5, 36, z + 1, "gold")]),
  B(-1, 32.5, -4.75, 1, 33.5, -4.5, "ruby"), B(-1, 32.5, 4.5, 1, 33.5, 4.75, "ruby"),
  B(-4.75, 32.5, -1, -4.5, 33.5, 1, "sapphire"), B(4.5, 32.5, -1, 4.75, 33.5, 1, "sapphire"),
];
