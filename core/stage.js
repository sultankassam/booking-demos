// One small wrapper for every 3D scene: sizing, pausing off-screen, and a clean failure if WebGL is missing.
import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
export { T, RoundedBoxGeometry };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function stage(canvas, { fov = 32, shadow = true, alpha = true } = {}) {
  let r; try { r = new T.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' }); } catch { canvas.dataset.failed = '1'; return null; }
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.toneMapping = T.ACESFilmicToneMapping; if (shadow) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; }
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, .1, 400), st = { r, scene, cam, T, w: 1, h: 1, onSize: null, frame: null };
  const size = () => { const b = canvas.parentElement.getBoundingClientRect(); st.w = Math.max(1, b.width); st.h = Math.max(1, b.height); r.setSize(st.w, st.h, false); cam.aspect = st.w / st.h; cam.updateProjectionMatrix(); st.onSize?.(); };
  new ResizeObserver(size).observe(canvas.parentElement);
  let seen = true, last = 0, prev = 0, t = 0, ema = 16, n = -20, gap = 0, dpr = Math.min(devicePixelRatio, 1.75); new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; }).observe(canvas);
  // Busy or old machine: lower the resolution step by step, then draw fewer frames, so taps and scrolling stay quick.
  // It climbs back when the machine is free again, and waits longer each time a climb turns out to be too much.
  const best = dpr; let good = 0, wait = 90; const setQ = (d, g) => { if (d !== dpr) { dpr = d; r.setPixelRatio(d); size(); } gap = g; n = 0; ema = 16; good = 0; canvas.dataset.quality = `${d.toFixed(2)}/${Math.round(g)}`; };
  const ease = ms => { ema += (Math.min(ms, 250) - ema) * .12; if (++n < 12) return;
    if (ema > 24) { if (n < 60 && wait < 1400) wait *= 1.6; dpr > .7 ? setQ(Math.max(.7, dpr * .75), gap) : gap < 70 && setQ(dpr, gap ? 80 : 45); }
    else if (ema < 19 && (gap || dpr < best) && ++good > wait) gap ? setQ(dpr, gap > 50 ? 45 : 0) : setQ(Math.min(best, dpr / .75), 0); };
  st.run = f => { st.frame = f; size(); r.setAnimationLoop(now => { const ms = now - prev; prev = now; if (!seen || document.hidden) { last = now; n = Math.min(n, 0); return; }
    if (ms < 1000) ease(ms); if (now - last < gap) return;
    let dt = Math.min(.2, (now - last) / 1000 || .016); last = now; const k = Math.ceil(dt / .05); dt /= k; for (let i = 0; i < k; i++) { t += dt; st.frame(t, dt); }
    r.render(scene, cam); st.after?.(); }); };
  // canvas pixel position of a 3D point
  const v = new T.Vector3(); st.at = p => { v.copy(p).project(cam); return [(v.x + 1) / 2 * st.w, (1 - v.y) / 2 * st.h]; };
  return st;
}
// Plain surfaces use the cheap material; only shiny ones pay for the expensive one.
export const mat = (color, o = {}) => { const { roughness = 1, metalness, ...rest } = o; return roughness < .45 ? new T.MeshStandardMaterial({ color, roughness, metalness: metalness ?? 0, ...rest }) : new T.MeshLambertMaterial({ color, ...rest }); };
// Merge everything that never moves into one or two meshes. Mark moving parts with live(...).
export const live = (...o) => { o.forEach(x => { x.userData.live = true; }); return o[0]; };
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), gone = [];
  (function walk(o) { if (o.userData.live) return; if (o.isMesh && !o.isInstancedMesh && o.material.isMeshLambertMaterial && !o.material.map && !o.material.transparent) { const k = `${o.castShadow}|${o.material.flatShading}|${o.material.side}`; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); gone.push(o); } o.children.forEach(walk); })(root);
  for (const L of sets.values()) { let n = 0; const G = L.map(o => { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); n += g.attributes.position.count; return g; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let i = 0; G.forEach((g, j) => { P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); const c = L[j].material.color, m = g.attributes.position.count; for (let q = 0; q < m; q++) { C[(i + q) * 3] = c.r; C[(i + q) * 3 + 1] = c.g; C[(i + q) * 3 + 2] = c.b; } i += m; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); const a = L[0], m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: a.material.flatShading, side: a.material.side })); m.castShadow = a.castShadow; m.receiveShadow = true; root.add(m); }
  gone.forEach(o => { o.children.length ? (o.geometry = new T.BufferGeometry()) : o.removeFromParent(); });
}
export const box = (w, h, d, m, x = 0, y = 0, z = 0, rad = 0) => { const g = new T.Mesh(rad ? new RoundedBoxGeometry(w, h, d, 3, rad) : new T.BoxGeometry(w, h, d), m); g.position.set(x, y, z); g.castShadow = g.receiveShadow = true; return g; };
export const cyl = (a, b, h, m, x = 0, y = 0, z = 0, n = 24) => { const g = new T.Mesh(new T.CylinderGeometry(a, b, h, n), m); g.position.set(x, y, z); g.castShadow = g.receiveShadow = true; return g; };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function car({ body = 0xf6c200, plate = false, lights = 0xffe9b8 } = {}) {
  const g = new T.Group(), b = mat(body, { roughness: .35, metalness: .1 }), gl = mat(0x1a2430, { roughness: .15 }), k = mat(0x151515), c = mat(0xc9c9c9, { roughness: .3, metalness: .6 });
  g.add(box(1.7, .55, 3.7, b, 0, .62, 0, .2), box(1.46, .56, 1.95, gl, 0, 1.1, -.1, .22), box(1.4, .1, 1.6, b, 0, 1.4, -.12, .05), box(1.74, .1, 3.5, k, 0, .4, 0, .04));
  g.wheels = [[-.8, 1.15], [.8, 1.15], [-.8, -1.15], [.8, -1.15]].map(([x, z]) => { const w = new T.Group(), t = cyl(.36, .36, .26, k); t.rotation.z = Math.PI / 2; const h = cyl(.19, .19, .28, c, 0, 0, 0, 6); h.rotation.z = Math.PI / 2; w.add(t, h); w.position.set(x, .36, z); g.add(w); return w; });
  const li = new T.MeshBasicMaterial({ color: lights }); g.brake = new T.MeshBasicMaterial({ color: 0x7a1010 });
  [-.6, .6].forEach(x => { g.add(box(.34, .16, .06, li, x, .7, 1.84), box(.34, .14, .06, g.brake, x, .72, -1.85)); });
  if (plate) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#d3141f'; q.fillRect(38, 18, 24, 92); q.fillRect(38, 86, 58, 24); const m = new T.MeshBasicMaterial({ map: Object.assign(new T.CanvasTexture(cv), { colorSpace: T.SRGBColorSpace }) }), w = mat(0xffffff);
    g.add(box(.7, .5, .12, [w, w, w, w, m, m], 0, 1.72, -.1), box(.3, .3, .02, m, 0, .6, -1.88), box(.3, .3, .02, m, 0, .6, 1.88)); }
  return g;
}
