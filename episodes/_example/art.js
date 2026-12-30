// Pictures of the example. A real film draws its own.
import { cv, disc, decor } from "../../kit/art.js";
export function part() { // a machined flange on a drawing sheet
  const W = 1950, H = 1500, [c, g] = cv(W, H); g.fillStyle = "#1a56a0"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#3f78bd"; g.lineWidth = 3; for (let i = 0; i < W; i += 75) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
  const x = 900, y = 760; disc(g, x + 34, y + 38, 590, "#0f3c75"); disc(g, x, y, 590, "#f28a1e"); disc(g, x, y, 545, "#ffa63d"); disc(g, x, y, 330, "#c96510"); disc(g, x - 10, y - 12, 318, "#ffb95e"); disc(g, x, y, 195, "#8f4509"); disc(g, x + 14, y + 16, 180, "#1a56a0");
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.5, u = x + Math.cos(a) * 445, v = y + Math.sin(a) * 445; disc(g, u, v, 72, "#c96510"); disc(g, u + 6, v + 7, 60, "#0f3c75"); }
  g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 700, y); g.lineTo(x + 960, y); g.moveTo(x, 60); g.lineTo(x, 1450); g.setLineDash([60, 18, 12, 18]); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(1640, 170); g.lineTo(1640, 1350); g.moveTo(1590, 170); g.lineTo(1690, 170); g.moveTo(1590, 1350); g.lineTo(1690, 1350); g.stroke();
  g.fillStyle = "#fff"; g.font = "900 120px Gabarito"; g.save(); g.translate(1800, 760); g.rotate(-Math.PI / 2); g.textAlign = "center"; decor(() => g.fillText("Ø 118", 0, 0)); g.restore(); return c;
}
