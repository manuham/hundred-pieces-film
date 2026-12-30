// When things happen, in seconds. The voice is the clock (words.json). Used by the picture and by the sound.
import { spread } from "../../kit/math.js";
export const DURATION = 9;
const S = 22; // the example is a piece of the first film, which started at second 22
export const T = { title: 23.0 - S, old: 27.28 - S, now: 29.36 - S };
export const lands = [...spread(65, 23.0 - S, 27.4 - S), ...spread(26, 28.75 - S, 29.95 - S)];
export const camera = [[0, 116, 0, 30, 65, 0], [0.6, 116, 0, 30, 65, 0], [8.2, 116, 0, 28.6, 65, 0], [9, 116, 0, 28.6, 65, 0]]; // time, x, y, distance, pitch, yaw
// [time, kind, loudness]: tick, tap, stamp, thud, whoosh, slide, scratch
export const sounds = [...lands.map((t) => [t, "tick", 0.45]), ...Object.values(T).map((t) => [t + 0.08, "stamp", 0.55])];
