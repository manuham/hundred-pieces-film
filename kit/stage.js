// The Hundred Pieces table: wood, window light, real jigsaw pieces, one camera. Taken from the first film (Opus 5.6).
// A film calls makeStage(), puts its own things on the table and ends with stage.start().
// Rule: everything on screen is a pure function of the time t. No Date.now(), no Math.random(), no "a bit more each frame".
import * as THREE from "./lib/three.module.js";
import { clamp, mix, smooth, out, during, rng } from "./math.js";
import { INK, print as printArt, wood, muted } from "./art.js";
export { THREE };
export const THICK = 0.17; // height of a piece

// Cut a picture into interlocking pieces, like a real jigsaw.
export function cutJigsaw(cols, rows, w, h, seed) {
  const rand = rng(seed);
  const edge = (x, y, dx, dy, flat) => {
    if (flat) return [[x, y], [x, y], [x + dx, y + dy], [x + dx, y + dy]];
    const j = () => (rand() - 0.5) * 0.07, s = rand() < 0.5 ? -1 : 1;
    const a = j(), b = j(), c = j(), d = j(), e = j(), k = 0.1;
    const nx = dx ? 0 : 1, ny = dx ? 1 : 0;
    const at = (l, n) => [x + dx * l + nx * n * s, y + dy * l + ny * n * s];
    return [at(0, 0), at(0.2, a), at(0.5 + b + d, -k + c), at(0.5 - k + b, k + c),
      at(0.5 - 2 * k + b - d, 3 * k + c), at(0.5 + 2 * k + b - d, 3 * k + c),
      at(0.5 + k + b, k + c), at(0.5 + b + d, -k + c), at(0.8, e), at(1, 0)];
  };
  const across = [], up = [], pieces = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++)
    (across[r] ||= [])[c] = edge(c * w, r * h, w, 0, r === 0 || r === rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++)
    (up[r] ||= [])[c] = edge(c * w, r * h, 0, h, c === 0 || c === cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const back = (e) => [...e].reverse();
    const sides = [across[r][c], up[r][c + 1], back(across[r + 1][c]), back(up[r][c])];
    pieces.push({ r, c, x: (c + 0.5) * w, y: (r + 0.5) * h, sides });
  }
  return pieces;
}
// Material groups of the result: 0 = picture on top, 1 = cut edge, 2 = back. full = the whole picture on this one piece.
export function pieceGeometry(p, W, H, full) {
  const s = new THREE.Shape();
  s.moveTo(p.sides[0][0][0] - p.x, p.sides[0][0][1] - p.y);
  for (const e of p.sides) for (let i = 1; i + 2 < e.length; i += 3)
    s.bezierCurveTo(...[e[i], e[i + 1], e[i + 2]].flatMap(([x, y]) => [x - p.x, y - p.y]));
  const g = new THREE.ExtrudeGeometry(s, { depth: THICK - 0.05, bevelSize: 0.022, bevelThickness: 0.025, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 7 });
  g.translate(0, 0, 0.025);
  const pos = g.attributes.position, uv = g.attributes.uv, order = [[], [], []];
  for (let i = 0; i < pos.count; i += 3) {
    let lo = 9, hi = -9;
    for (let k = i; k < i + 3; k++) { lo = Math.min(lo, pos.getZ(k)); hi = Math.max(hi, pos.getZ(k)); }
    const side = lo > THICK - 0.03 ? 0 : hi < 0.03 ? 2 : 1;
    order[side].push(i, i + 1, i + 2);
    for (let k = i; k < i + 3; k++) {
      const u = full ? (pos.getX(k) + 0.65) / 1.3 : (pos.getX(k) + p.x) / W, v = full ? (pos.getY(k) + 0.65) / 1.3 : (pos.getY(k) + p.y) / H;
      uv.setXY(k, u, side === 2 ? 1 - v : v);
    }
  }
  g.setIndex(order.flat()); g.clearGroups(); let at = 0;
  order.forEach((o, m) => { g.addGroup(at, o.length, m); at += o.length; });
  return g;
}

export function makeStage({ duration, camera: cam }) {
  const canvas = document.getElementById("film"), VW = canvas.width, VH = canvas.height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1.5); renderer.setSize(VW, VH, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#d29653");
  const camera = new THREE.PerspectiveCamera(30, VW / VH, 0.5, 400);
  scene.add(new THREE.HemisphereLight("#fff4e2", "#d8a878", 1.55));
  const sun = new THREE.DirectionalLight("#fff0d6", 2.15); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  // soft window light lying across the table and everything on it
  const windowLight = (m) => {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTable;").replace("#include <project_vertex>", "#include <project_vertex>\nvTable=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vTable; float pane(vec2 p){ p=vec2(p.x+p.y*.55-vTable.z*.6,p.y); p.x=mod(p.x,46.); float a=smoothstep(0.,2.2,p.x)*(1.-smoothstep(30.,33.,p.x)); float bar=smoothstep(.35,1.5,abs(p.x-10.5))*smoothstep(.35,1.5,abs(p.x-21.)); return a*mix(.55,1.,bar); }`)
        .replace("#include <opaque_fragment>", "outgoingLight*=mix(vec3(.80,.80,.86),vec3(1.05,1.02,.97),pane(vTable.xy));\n#include <opaque_fragment>");
    }; return m;
  };
  const mat = (o) => windowLight(new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, ...o }));
  const card = mat({ color: "#c9b79c", roughness: 0.95 }), tray = mat({ color: "#f4ead6", roughness: 0.95 });

  const movers = [], zones = [];
  const every = (f) => movers.push(f); // f(t) runs for every frame
  const zone = (x, half) => { const g = new THREE.Group(); g.position.x = x; scene.add(g); zones.push({ g, x, half }); return g; }; // one scene of the film at place x; hidden while the camera is elsewhere
  const print = (parent, lines, x, y, from, opt = {}) => { // ink stamped on the table; lines = [text, size, colour, weight], x/y = left/top (align "center": middle/top)
    const p = printArt(lines, opt.align), m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), mat({ map: tex(p.c), transparent: true, depthWrite: false, roughness: 0.9 }));
    m.receiveShadow = true; m.position.set(opt.align === "center" ? x : x + p.w / 2, y - p.h / 2, 0.012); m.renderOrder = 2; parent.add(m);
    every((t) => { const k = during(t, from, from + 0.2); m.visible = k > 0 && t < (opt.until ?? 1e9); m.material.opacity = out(k); m.scale.setScalar(from <= 0 ? 1 : mix(1.12, 1, out(k))); }); return m;
  };
  const fly = (mesh, a, b, t0, t1, lift) => every((t) => { // a, b = [x, y, z, turn]
    const k = during(t, t0, t1), e = smooth(k); mesh.position.set(mix(a[0], b[0], e), mix(a[1], b[1], e), mix(a[2], b[2], Math.pow(e, 0.8)) + Math.sin(Math.PI * k) * lift); mesh.rotation.z = mix(a[3], b[3], e); });
  const piece = (parent, g, mats) => { const m = new THREE.Mesh(g, mats); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (parent, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
  const arrow = (parent, size = 1) => { // the mouse pointer, as an object
    const pts = [[0, 0], [0, -1.62], [0.38, -1.27], [0.62, -1.85], [0.9, -1.73], [0.66, -1.16], [1.16, -1.13]], g = new THREE.Group();
    const make = (grow, depth, col, z) => { const s = new THREE.Shape(), cx = 0.42, cy = -0.95; pts.forEach(([x, y], i) => { const X = cx + (x - cx) * grow, Y = cy + (y - cy) * grow; i ? s.lineTo(X, Y) : s.moveTo(X, Y); }); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: col })); m.position.z = z; m.castShadow = true; g.add(m); };
    make(1.24, 0.06, "#1b120c", 0); make(1, 0.05, "#ffffff", 0.04); g.scale.setScalar(size); g.children.forEach((c) => (c.renderOrder = 5)); parent.add(g); return g;
  };
  let hundred; const pieces100 = () => (hundred ||= cutJigsaw(10, 10, 1.3, 1, 11).map((p) => ({ ...p, g: pieceGeometry(p, 13, 10) }))); // 100 pieces, 13 x 10

  // The signature board: 100 pieces, one piece = one percent.
  // groups = [[count, "muted" | "full" | "#colour"], …] from the first piece on, lands = landing time of every piece on the board.
  const scoreBoard = ({ x, art, lands, groups, seed = x }) => {
    const Z = zone(x, 18), g = new THREE.Group(), W = 13, H = 10, bx = -11.6, by = -5; g.position.set(bx, by, 0); Z.add(g); box(Z, W + 0.3, H + 0.3, 0.02, tray, bx + W / 2, by + H / 2, 0);
    if (groups.reduce((n, [c]) => n + c, 0) !== lands.length) throw Error(`board at ${x}: groups and landing times do not match`);
    const r = rng(seed), full = mat({ map: tex(art) }), looks = groups.flatMap(([n, look]) => Array(n).fill(look === "full" ? full : look === "muted" ? mat({ map: tex(muted(art)) }) : mat({ color: look })));
    const order = pieces100().map((p, i) => [p.r + p.c * 0.22 + r() * 1.7, i]).sort((a, b) => a[0] - b[0]).map((o) => o[1]);
    order.forEach((id, n) => { const p = pieces100()[id], m = piece(g, p.g, [looks[n] ?? full, card, card]), heap = [-1.2 - r() * 6, 0.2 + r() * 9.6, 0.02 + r() * 0.7, r() * 6.28];
      if (n < lands.length) fly(m, heap, [p.x, p.y, 0.012, 0], lands[n] - 0.5, lands[n], 1.5 + r()); else { m.position.set(heap[0], heap[1], heap[2]); m.rotation.z = heap[3]; } });
    return Z; // print the words yourself, from x = 2.4 on
  };

  function aim(t) { // camera rows: [time, x, y, distance, pitch, yaw]
    let i = 0; while (i < cam.length - 2 && t >= cam[i + 1][0]) i++;
    const a = cam[i], b = cam[i + 1], k = during(t, a[0], b[0]), far = Math.abs(b[1] - a[1]), e = far > 5 || Math.abs(b[3] - a[3]) > 3 ? smooth(k) : k;
    const v = a.map((n, j) => mix(n, b[j], e)), d = v[3] + (far > 15 ? Math.sin(Math.PI * e) * 9 : 0), p = (v[4] * Math.PI) / 180, y = (v[5] * Math.PI) / 180;
    camera.position.set(v[1] + d * Math.cos(p) * Math.sin(y), v[2] - d * Math.cos(p) * Math.cos(y), d * Math.sin(p)); camera.up.set(0, 0, 1); camera.lookAt(v[1], v[2], 0);
    const r = Math.max(7, d * 0.62), sc = sun.shadow.camera; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
    sun.target.position.set(v[1], v[2], 0); sun.position.set(v[1] - 24, v[2] + 26, 46); sun.target.updateMatrixWorld();
    for (const z of zones) z.g.visible = Math.abs(z.x - v[1]) < z.half + d * 0.55;
  }
  async function start(tableSeed = 56) {
    const w = tex(wood(rng(tableSeed))); w.wrapS = w.wrapT = THREE.RepeatWrapping; w.repeat.set(560 / 26, 160 / 26);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(560, 160), mat({ map: w, roughness: 0.78 })); table.position.x = 170; table.receiveShadow = true; scene.add(table); // x from -110 to 450
    for (const z of zones) z.g.visible = true;
    await renderer.compileAsync(scene, camera);
    window.__duration = duration;
    window.__draw = (time) => { const t = Math.max(0, Math.min(duration, time)); aim(t); for (const f of movers) f(t); renderer.render(scene, camera); };
    window.__thumb = (t, lines) => { // 1280 x 720 still with big words; lines = [text, x, y, size]
      window.__draw(t); const c = document.createElement("canvas"); c.width = 1280; c.height = 720; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, 1280, 720);
      for (const [s, x, y, size] of lines) { g.font = `900 ${size}px Gabarito`; g.lineJoin = "round"; g.lineWidth = size * 0.1; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = "#fff"; g.fillText(s, x, y); } return c.toDataURL("image/jpeg", 0.92); };
  }
  return { scene, renderer, tex, mat, card, tray, every, zone, print, fly, piece, box, arrow, pieces100, scoreBoard, start };
}
