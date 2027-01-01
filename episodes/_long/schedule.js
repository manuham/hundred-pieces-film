// Long test for the drawing PC: the example's board, eight times in a row.
import { spread } from "../../kit/math.js";
export const DURATION = 75, EACH = 9.3;
export const boards = Array.from({ length: 8 }, (_, k) => {
  const a = k * EACH;
  return { x: k * 60, T: { title: a + 1, old: a + 5.28, now: a + 7.36 }, lands: [...spread(65, a + 1, a + 5.4), ...spread(26, a + 6.75, a + 7.95)] };
});
export const camera = boards.flatMap(({ x }, k) => [[k * EACH + (k ? 0.6 : 0), x, 0, 30, 65, 0], [(k + 1) * EACH - 0.3, x, 0, 28, 65, 0]]);
export const sounds = [];
