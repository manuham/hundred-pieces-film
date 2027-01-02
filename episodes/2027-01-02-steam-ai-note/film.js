// "We used AI": what the note on new games tells you, and what not.
import { makeStage, THREE, THICK, pieceGeometry } from "../../kit/stage.js";
import { INK, INKRED, BLUE, print as art } from "../../kit/art.js";
import { clamp, mix, smooth, out, during, rng, spread } from "../../kit/math.js";
import * as S from "./schedule.js";
import * as pic from "./art.js";
const { T } = S, s = makeStage({ duration: S.DURATION, camera: S.camera }), { mat, tex, card, tray } = s, rand = rng(7), FACE = Math.PI / 2 - (24 * Math.PI) / 180;
const covers = Array.from({ length: 10 }, (_, i) => mat({ map: tex(pic.cover(i)) })), edges = ["#3d4fa0", "#8b3524", "#0a5870", "#3a1d5c", "#5d9c47", "#3c5266", "#e8a91c", "#3c8f7c", "#2c1a55", "#c99b32"].map((c) => mat({ color: c }));
const label = mat({ map: tex(pic.sticker()), alphaTest: 0.5, roughness: 0.5 });
const game = (parent, i, size, back) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4 * size, 5.2 * size, 0.7 * size), [edges[i], edges[i], edges[i], edges[i], covers[i], back || edges[i]]); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const slap = (parent, x, y, z, r, turn, at) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), label); m.position.set(x, y, z); m.rotation.z = turn; m.castShadow = true; parent.add(m); s.every((t) => { const k = during(t, at - 0.16, at); m.visible = k > 0; m.scale.setScalar(mix(2.2, 1, k * k)); m.position.z = z + (1 - k * k) * 3; }); return m; };

// 0-6 s: ten boxes, six stickers
const A = s.zone(0, 18);
for (let i = 0; i < 10; i++) { const g = new THREE.Group(), x = ((i % 5) - 2) * 5.1, y = i < 5 ? 3.05 : -3.05, turn = (rand() - 0.5) * 0.1, n = S.WITH.indexOf(i); A.add(g); game(g, i, 1).position.z = 0.35;
  s.every((t) => { const k = during(t, S.boxes[i] - 0.45, S.boxes[i]); g.visible = k > 0; g.position.set(x, y, (1 - k * k) * 7); g.rotation.z = turn + (1 - k) * 0.5; });
  if (n >= 0) slap(g, 0.75, -1.25, 0.73, 1.35, 0.18 - (i % 3) * 0.16, S.stickers[n]); }

// 6-12 s: where it really stands, a note on the store page
const P = s.zone(55, 12), page = new THREE.Mesh(new THREE.BoxGeometry(16.5, 11, 0.06), [tray, tray, tray, tray, mat({ map: tex(pic.page()), roughness: 0.9 }), tray]); page.position.z = 0.05; page.rotation.z = 0.02; page.castShadow = page.receiveShadow = true; P.add(page);
slap(page, 6.1, -3.6, 0.06, 1.75, -0.14, T.note);
const ring = [[-7.6, -2.2, 12.6, 0], [5.0, -2.2, 2.5, 1], [5.0, -4.7, 12.6, 2], [-7.6, -4.7, 2.5, 3]].map(([x, y, len, d], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.16), mat({ color: INKRED })); page.add(m); const a = (-d * Math.PI) / 2; m.rotation.z = a; s.every((t) => { const k = during(t, T.ring + i * 0.2, T.ring + i * 0.2 + 0.2); m.visible = k > 0; m.scale.x = Math.max(0.001, k * len); m.position.set(x + Math.cos(a) * k * len / 2, y + Math.sin(a) * k * len / 2, 0.05); }); return m; });
const pen = s.arrow(P, 1.1); s.every((t) => { const k = smooth(during(t, 9.5, 10.4)), q = clamp((t - T.ring) / 0.8) * 4, c = [[-7.6, -2.2], [5, -2.2], [5, -4.7], [-7.6, -4.7], [-7.6, -2.2]], i = Math.min(3, Math.floor(q)), f = q - i, end = smooth(during(t, 11.3, 12.0)); pen.position.set(mix(mix(13, c[i][0], k), c[i][0], 0) + (c[i + 1][0] - c[i][0]) * f - end * 2, mix(-9, c[i][1], k) + (c[i + 1][1] - c[i][1]) * f - end * 1.5, 0.4); });

// 12-21 s: the board, one piece is one percent
const Z = s.scoreBoard({ x: 115, art: pic.wall(), lands: S.lands, groups: [[59, "full"]] });
s.print(Z, [["4,843 games", 1.75], ["Steam, December 2026", 0.95, INK, 600]], 2.4, 5.1, T.games);
s.print(Z, [["59.5 %", 3.3, INKRED], ["have the AI note", 1.15, INKRED]], 2.4, 1.6, T.share);
s.print(Z, [["Counted by Outsider Gaming", 0.72, INK, 600]], 2.4, -3.6, T.who);

// 21-37 s: six towers, sorted by reviews. One piece is one percent again
const R = s.zone(170, 18), body = pieceGeometry(s.pieces100()[45], 13, 10, true), HI = 0.68, STEP = THICK * HI;
const cols = [INKRED, "#c98a5a", "#c7a06c", "#b9a583", "#9aa394", BLUE], names = ["no reviews", "1 to 9", "10 to 49", "50 to 99", "100 to 499", "500 or more"];
const paper = mat({ color: "#f4ead6", emissive: "#f4ead6", emissiveIntensity: 0.42 });
const sign = (lines, x, y, z, from, opt = {}) => { const p = art(lines, "center"), g = new THREE.Group(), w = p.w + 0.35, h = p.h + 0.1; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), paper), f = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), mat({ map: tex(p.c), transparent: true })); b.castShadow = true; f.position.set(0, -0.06, 0.06); g.add(b, f); g.position.set(x, y, z + (h / 2) * Math.sin(FACE)); g.rotation.x = FACE; R.add(g); s.every((t) => { const k = during(t, from, from + 0.22); g.visible = k > 0 && t < (opt.until ?? 1e9); g.scale.setScalar(mix(0.6, 1, out(k))); }); return g; };
S.TOWERS.forEach((n, i) => { const x = (i - 2.5) * 4.5, top = mat({ color: cols[i] }), side = mat({ color: new THREE.Color(cols[i]).multiplyScalar(0.8), emissive: cols[i], emissiveIntensity: 0.28 }), r = rng(90 + i);
  S.towers[i].forEach((at, k) => { const m = s.piece(R, body, [top, side, side]), dx = (r() - 0.5) * 0.14, dy = (r() - 0.5) * 0.14, a = (r() - 0.5) * 0.12; m.scale.set(2.1, 2.1, HI); s.every((t) => { const q = during(t, at - 0.3, at); m.visible = q > 0; m.position.set(x + dx, dy, k * STEP + (1 - q * q) * 6); m.rotation.z = a + (1 - q) * 0.6; }); });
  const done = S.towers[i].at(-1) + 0.08; sign([[`${n} %`, i === 0 || i === 5 ? 1.5 : 1.05, i === 0 ? INKRED : i === 5 ? BLUE : INK]], x, -0.2, n * STEP + 0.35, done);
  sign([[names[i], 0.72]], x, -2.9, 0.05, 21.6 + i * 0.12); });
for (const x of [1.6, 9.4]) s.box(R, 0.25, 0.25, 8.2, mat({ color: "#8a5a30" }), x, 3.2, 4.1);
sign([["Games with the AI note,", 0.95], ["sorted by user reviews", 0.95]], 5.5, 3, 7.6, 21.4, { until: T.n58 });
sign([["This tower: only 58 games", 0.95, BLUE], ["Newest ones: a few days old", 0.95]], 5.5, 3, 7.6, T.n58, { until: T.law });
sign([["A hint,", 1.25], ["not a law", 1.25]], 5.5, 3, 7.4, T.law);

// 38-60 s: what the AI was used for
const K = s.zone(228, 20), titles = [["Art in the", "game"], ["Translation or", "store page only"], ["Sound, writing", "or code, no art"], ["Too vague, or", "just early ideas"]], tint = ["#f07818", BLUE, "#2b8a4b", "#6f6152"];
s.print(K, [["97 games with at least 100 reviews", 1.15]], 0, 8.7, T.n97, { align: "center" });
const back = mat({ color: "#e3d3b4" });
S.KINDS.forEach(([k, n], i) => { const X = (i - 1.5) * 7.3, face = mat({ map: tex(pic.icon(k)) }), m = mat({ color: tint[i] }), r = rng(200 + i), at = [43.5, 47.2, 51.0, 55.5][i];
  s.box(K, 6.6, 8, 0.05, tray, X, -2.2, 0.03); for (const [w, h, dx, dy] of [[6.9, 0.22, 0, 4], [6.9, 0.22, 0, -4], [0.22, 8.2, 3.35, 0], [0.22, 8.2, -3.35, 0]]) s.box(K, w, h, 0.5, m, X + dx, -2.2 + dy, 0.25);
  s.print(K, [[String(n), 2.5, tint[i]]], X, 7.3, at, { align: "center" }); s.print(K, titles[i].map((l) => [l, 0.84, INK]), X, 4.45, at + 0.25, { align: "center" });
  S.sorted[i].forEach((land, j) => { const q = s.piece(K, body, [face, card, back]), col = j % 6, row = Math.floor(j / 6), to = [X + (col - 2.5) * 1.05, -5.72 + row * 0.86, 0.07], from = [(r() - 0.5) * 27, -7.9 - r() * 1.5, 0.05 + r() * 0.6], turn = r() * 6.28, lift = 2 + r(); q.scale.setScalar(0.72);
    s.every((t) => { const u = during(t, land - 0.6, land), e = smooth(u); q.position.set(mix(from[0], to[0], e), mix(from[1], to[1], e), mix(from[2] + THICK * 0.72, to[2], e) + Math.sin(Math.PI * u) * lift); q.rotation.set(Math.PI * (1 - e), 0, turn * (1 - e)); }); }); });

// 60-65 s: a box without a sticker, turned over
const N = s.zone(285, 14), blank = game(N, 2, 1.7, mat({ map: tex(pic.question()) }));
s.every((t) => { const k = smooth(during(t, T.flip, T.flip + 0.85)); blank.position.set(-5.2, 0, 0.6 + Math.sin(Math.PI * k) * 4.2); blank.rotation.set(0, Math.PI * k, -0.05); });
const hand = s.arrow(N, 1.2); s.every((t) => { const k = smooth(during(t, 60.6, 61.7)), e = smooth(during(t, T.flip, T.flip + 0.85)); hand.position.set(mix(6, -2.6, k) + e * 3.6, mix(-6, -2.6, k) - e * 1.6, 1.5 + Math.sin(Math.PI * e) * 3); });
s.print(N, [["No sticker?", 1.9]], 0.3, 3.6, 61.1); s.print(N, [["No proof.", 1.9, INKRED]], 0.3, 1.2, T.proof);

// 65-81 s: this film gets one too
const E = s.zone(335, 18), gE = new THREE.Group(), face = mat({ map: tex(pic.wall()) }); gE.position.set(-11.6, -5, 0); E.add(gE); s.box(E, 13.3, 10.3, 0.02, tray, -5.1, 0, 0);
const late = s.pieces100().map((_, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).slice(0, 24).map((o) => o[1]);
s.pieces100().forEach((p, i) => { const m = s.piece(gE, p.g, [face, card, card]), n = late.indexOf(i); if (n < 0) m.position.set(p.x, p.y, 0.012); else s.fly(m, [-1.4 - rand() * 2.6, 0.4 + rand() * 9, 0.03 + rand() * 0.5, rand() * 6.28], [p.x, p.y, 0.012, 0], S.last[n] - 0.55, S.last[n], 1.8); });
s.print(E, [["The makers say:", 1.0, INK, 600], ["we used AI", 1.45, INKRED]], 2.4, 5.0, T.say, { until: 73.8 }); s.print(E, [["How much AI?", 1.45], ["Read the note.", 1.0, INK, 600]], 2.4, 1.5, T.much, { until: 73.8 }); s.print(E, [["A good game?", 1.45], ["It doesn't say.", 1.0, INK, 600]], 2.4, -1.9, T.good, { until: 73.8 });
slap(E, -5.1, 0, THICK + 0.05, 4.3, 0.12, T.own);
s.print(E, [["Script: AI", 1.5]], 2.4, 4.2, T.wrote); s.print(E, [["Pictures: AI code", 1.2]], 2.4, 1.4, T.drew); s.print(E, [["Voice: AI", 1.5]], 2.4, -1.3, T.speaks);
await s.start();
