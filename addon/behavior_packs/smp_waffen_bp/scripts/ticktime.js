// SMP Waffen – Messung für den Testserver (nur DEBUG): schreibt langsame Server-Ticks und je Minute eine Zusammenfassung ins Log.
import { system, world } from "@minecraft/server";
import { DEBUG } from "./config.js";
import { flights } from "./ship.js";
import { buildQueue } from "./space.js";
import { debug, safe } from "./util.js";

const SLOW = 150; // ms zwischen zwei Ticks (normal: 50)
if (DEBUG) {
  let last = Date.now(), start = last, ticks = 0, slow = 0, worst = 0, said = 0;
  system.runInterval(() => safe("Tickzeit", () => {
    const now = Date.now(), gap = now - last;
    last = now;
    ticks++;
    worst = Math.max(worst, gap);
    const what = () => {
      const dims = {};
      for (const p of world.getAllPlayers()) dims[p.dimension.id] = (dims[p.dimension.id] ?? 0) + 1;
      return `Spieler ${JSON.stringify(dims)}, Schiffsteile ${[...flights.values()].reduce((n, f) => n + f.parts.length, 0)}, Bauliste ${buildQueue()}`;
    };
    if (gap > SLOW) {
      slow++;
      if (now - said > 2000) {
        said = now;
        debug(`Langsamer Tick: ${gap} ms, ${what()}`);
      }
    }
    if (now - start < 60000) return;
    if (world.getAllPlayers().length) debug(`Minute: ${(ticks / ((now - start) / 1000)).toFixed(1)} Ticks/s, langsam ${slow}, längster ${worst} ms, ${what()}`);
    start = now;
    ticks = slow = worst = 0;
  }), 1);
}
