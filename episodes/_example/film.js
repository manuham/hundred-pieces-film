// Example: one score board. Shows how a film uses the kit. Not a template for the story.
import { makeStage } from "../../kit/stage.js";
import { INK, INKRED } from "../../kit/art.js";
import { DURATION, T, lands, camera } from "./schedule.js";
import { part } from "./art.js";
const s = makeStage({ duration: DURATION, camera });
const Z = s.scoreBoard({ x: 116, art: part(), lands, groups: [[65, "muted"], [26, "full"]] });
s.print(Z, [["BenchCAD", 1.7], ["Visual reasoning", 0.85, INK, 600]], 2.4, 5.1, T.title);
s.print(Z, [["Opus 5.5", 0.85, "#594534"], ["65.3 %", 1.9, "#594534"]], 2.4, 1.6, T.old);
s.print(Z, [["Opus 5.6", 0.95, INKRED], ["91.4 %", 2.9, INKRED]], 2.4, -1.5, T.now);
await s.start();
