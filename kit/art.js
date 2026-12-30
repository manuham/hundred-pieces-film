// Drawing helpers and the look of the channel. Pictures for a film are drawn in its own art.js, never as image files.
export const INK = "#2b1a10", RED = "#d2301c", BLUE = "#1d5fc4", INKRED = "#b01a0b";
export const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
export const poly = (g, pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
export const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
export const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
export function muted(src) { const [c, g] = cv(src.width, src.height); g.filter = "saturate(0.18) brightness(1.12) contrast(0.8)"; g.drawImage(src, 0, 0); return c; }
export function wood(rand) {
  const W = 2048, H = 2048, [c, g] = cv(W, H), tones = ["#d79d5b", "#dba364", "#d29653", "#dea96c"];
  for (let p = 0; p < 4; p++) { const y0 = p * 512; g.save(); g.beginPath(); g.rect(0, y0, W, 512); g.clip(); g.fillStyle = tones[p]; g.fillRect(0, y0, W, 512);
    for (let i = 0; i < 150; i++) { const y = y0 + rand() * 512, k = 1 + Math.floor(rand() * 2), a = 3 + rand() * 12, ph = rand() * 7; g.strokeStyle = rand() < 0.6 ? `rgba(120,66,22,${0.05 + rand() * 0.13})` : `rgba(255,226,170,${0.05 + rand() * 0.12})`; g.lineWidth = 1 + rand() * 5; g.beginPath(); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin((x / W) * 6.28318 * k + ph) * a); g.stroke(); }
    g.fillStyle = "rgba(70,34,10,.55)"; g.fillRect(0, y0, W, 5); g.fillStyle = "rgba(255,232,190,.35)"; g.fillRect(0, y0 + 5, W, 4); g.restore(); } return c;
}
// Text printed on the table. lines: [text, size in table units, colour, weight]
export function print(lines, align = "left") { const U = 110, [m, q] = cv(8, 8); let w = 0, h = 0; for (const l of lines) { q.font = `${l[3] || 900} ${l[1] * U}px Gabarito`; w = Math.max(w, q.measureText(l[0]).width); h += l[1] * U * 1.06; }
  const [c, g] = cv(Math.ceil(w + 30), Math.ceil(h + 40)); let y = 6; g.textAlign = align; g.textBaseline = "alphabetic"; for (const l of lines) { g.font = `${l[3] || 900} ${l[1] * U}px Gabarito`; g.fillStyle = l[2] || INK; y += l[1] * U * 0.86; g.fillText(l[0], align === "center" ? c.width / 2 : 12, y); y += l[1] * U * 0.2; } return { c, w: c.width / U, h: c.height / U }; }
// Text that is only decoration (code, tiny labels): its numbers are not checked against facts.json. Use it for nothing a viewer could read as a claim.
export function decor(draw) { window.__decor = true; try { return draw(); } finally { window.__decor = false; } }
