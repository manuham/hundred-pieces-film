// When things happen, in seconds. The voice is the clock (words.json). Used by the picture and by the sound.
import { spread } from "../../kit/math.js";
export const DURATION = 81;
export const boxes = spread(10, -1.0, 1.5); // the ten boxes land
export const stickers = [2.7, 3.15, 3.6, 4.05, 4.5, 4.95]; // on these boxes: which = WITH
export const WITH = [1, 3, 9, 5, 7, 0];
export const lands = spread(59, 13.3, 19.0);
export const TOWERS = [66, 58, 49, 44, 46, 36];
export const towers = [spread(66, 23.3, 24.9), spread(58, 25.1, 25.9), spread(49, 25.3, 26.1), spread(44, 25.5, 26.3), spread(46, 25.7, 26.5), spread(36, 26.8, 28.3)];
export const KINDS = [["art", 52], ["words", 18], ["sound", 17], ["odd", 10]];
export const sorted = [spread(52, 43.5, 46.4), spread(18, 47.3, 49.0), spread(17, 51.1, 52.8), spread(10, 55.6, 56.8)];
export const last = spread(24, 66.2, 73.2);
export const T = { page: 6.9, note: 8.9, ring: 10.5, games: 14.8, share: 19.0, who: 20.0, n58: 31.0, law: 35.5, n97: 41.0, flip: 61.8, proof: 62.4, say: 67.7, much: 69.6, good: 71.9, own: 74.5, wrote: 76.1, drew: 76.9, speaks: 77.75 };
export const camera = [ // time, x, y, distance, pitch, yaw
  [0, -2.2, 0.6, 22, 58, -7], [2.3, 0, 0, 30.6, 65, -2], [5.6, 0, 0, 29.8, 66, 0], [6.2, 0, 0, 29.8, 66, 0],
  [7.3, 55, 0, 23, 64, 3], [12.2, 55, -0.8, 20.5, 64, -2], [13.1, 115, 0, 30, 65, 0], [20.8, 115, 0, 28.4, 65, 0],
  [22.3, 170, 8.8, 46, 26.5, -7], [28.6, 170, 8.8, 44.5, 26.5, 3], [33, 170.6, 8.8, 43.2, 26.5, 5], [37.3, 170.6, 8.8, 42.4, 26.5, 2],
  [38.6, 228, -0.8, 34.6, 70, 0], [59.6, 228, -0.6, 33.4, 70, 0], [60.6, 285, 0, 25, 62, -5], [65.4, 285, 0, 23.6, 62, 4],
  [66.5, 335, 0, 30, 65, 0], [73.6, 335, 0, 28.8, 65, 0], [81, 335, 0, 27.6, 65, 0],
];
// [time, kind, loudness]
export const sounds = [...boxes.map((t) => [t, "thud", 0.55]), ...stickers.map((t) => [t, "stamp", 0.9]), [5.9, "whoosh", 0.3], [T.page, "slide", 0.5], [T.note, "stamp", 0.8], [T.ring, "scratch", 0.5], [12.3, "whoosh", 0.3],
  ...lands.map((t) => [t, "tick", 0.4]), [T.games, "stamp", 0.5], [T.share, "stamp", 0.7], [T.who, "stamp", 0.4], [21.2, "whoosh", 0.3],
  ...towers.flatMap((a, i) => a.filter((_, n) => n % (i === 0 || i === 5 ? 2 : 5) === 0).map((t) => [t, "tick", 0.35])), ...[25.0, 28.4, T.n58, T.law].map((t) => [t, "stamp", 0.5]), [37.6, "whoosh", 0.3],
  [T.n97, "stamp", 0.4], ...sorted.flatMap((a) => a.map((t) => [t, "tick", 0.38])), ...[43.5, 47.2, 51.0, 55.5].map((t) => [t, "stamp", 0.5]), [59.7, "whoosh", 0.3], [T.flip, "slide", 0.6], [T.flip + 0.8, "thud", 0.7], [T.proof, "stamp", 0.5], [65.5, "whoosh", 0.3],
  ...last.map((t) => [t, "tick", 0.45]), [T.say, "stamp", 0.5], [T.much, "stamp", 0.5], [T.good, "stamp", 0.5], [T.own, "stamp", 1], [T.own + 0.02, "thud", 0.8], [T.wrote, "stamp", 0.5], [T.drew, "stamp", 0.5], [T.speaks, "stamp", 0.5]];
