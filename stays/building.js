// The block of flats. A lit window shows a photo of a flat that is free; a dark window is taken.
import { stage, T, mat, box, cyl, damp, car, calm, bake, live } from '../core/stage.js';
const FH = 2.7, W = 3.15, H = 1.75, Z = 2.3;
export function building(canvas, labels, units, onPick) {
  const st = stage(canvas, { fov: 30 }); if (!st) return null;
  const { scene, cam } = st; scene.fog = new T.Fog(0x55507a, 46, 120);
  scene.add(new T.HemisphereLight(0x8c9cda, 0x4a3b52, 1.5)); const sun = new T.DirectionalLight(0xffa27a, 2.1); sun.position.set(-16, 9, 12); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -8, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun);
  const wall = mat(0xd8d0dc), trim = mat(0xf3eef2), dark = mat(0x2b3042), rail = mat(0x20263a, { roughness: .4, metalness: .4 }), B = new T.Group(); scene.add(B);
  B.add(box(10.4, FH * 3 + .5, 4.4, wall, 0, FH * 1.5 + .45, 0), box(10.8, .28, 4.8, trim, 0, FH * 3 + .8, 0), box(11, .4, 6.4, mat(0x9d94a8), 0, .2, .6));
  // stairwell with lit landings
  B.add(box(1.5, FH * 3 + 1.4, .3, mat(0xb9a9c6), 0, FH * 1.5 + .9, 2.3)); for (let i = 0; i < 3; i++) B.add(box(.7, 1.1, .08, new T.MeshBasicMaterial({ color: 0xffd48a }), 0, 2.6 + i * FH, 2.47));
  B.add(box(1.1, 2, .1, dark, 0, 1.4, 2.48));
  // roof: water tanks, solar, washing line
  [-3.6, -2].forEach(x => { B.add(cyl(.62, .62, 1.3, mat(0x15171f, { roughness: .5 }), x, 9.65, -.6)); [0, .35, -.35].forEach(d => B.add(cyl(.65, .65, .06, mat(0x15171f), x, 9.65 + d, -.6))); });
  const sol = box(2.4, .08, 1.5, mat(0x1c2d5e, { roughness: .2, metalness: .4 }), 2.8, 9.4, 0); sol.rotation.x = .4; B.add(sol);
  const cloth = [0xffc25c, 0xe8637b, 0x7fc4d8, 0xffffff].map((c, i) => { const m = box(.42, .6, .03, mat(c), -.6 + i * .55, 9.75, 1.5); B.add(m); return m; }); B.add(box(2.4, .03, .03, rail, .2, 10.06, 1.5), box(.05, 1.1, .05, rail, -1, 9.5, 1.5), box(.05, 1.1, .05, rail, 1.4, 9.5, 1.5));
  const load = new T.TextureLoader(), glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,196,107,.75)'); r.addColorStop(1, 'rgba(255,196,107,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const bars = new T.InstancedMesh(new T.BoxGeometry(.045, .75, .045), rail, units.length * 17), m4 = new T.Matrix4(); let bi = 0;
  const flats = units.map(u => {
    const left = u.id[1] === 'A', f = +u.id[0] - 1, x = left ? -3.05 : 3.05, y = 1.75 + f * FH, tex = load.load(`../img/stays/${u.photos[0]}.jpg`, t => { const a = t.image.width / t.image.height, k = W / H; t.repeat.set(Math.min(1, k / a), Math.min(1, a / k)); t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2); }); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const m = new T.MeshBasicMaterial({ map: tex, color: 0x000000, toneMapped: false }), win = new T.Mesh(new T.PlaneGeometry(W, H), m); win.position.set(x, y, 2.27); win.userData.id = u.id; B.add(win);
    [[W + .24, .12, 0, H / 2 + .06], [W + .24, .12, 0, -H / 2 - .06], [.12, H, W / 2 + .06, 0], [.12, H, -W / 2 - .06, 0], [.06, H, 0, 0]].forEach(([w, h, a, b]) => B.add(box(w, h, .16, trim, x + a, y + b, 2.3)));
    B.add(box(3.9, .16, 1.1, trim, x, y - 1.12, 2.75), box(3.9, .07, .07, rail, x, y - .3, 3.25)); for (let i = 0; i < 17; i++) bars.setMatrixAt(bi++, m4.makeTranslation(x - 1.92 + i * .24, y - .67, 3.25));
    const pot = cyl(.16, .12, .26, mat(0xb4552f), x + (left ? -1.6 : 1.6), y - .9, 2.95, 10), leaf = new T.Mesh(new T.IcosahedronGeometry(.3, 1), mat(0x3f7a52, { flatShading: true })); leaf.position.copy(pot.position).y += .34; B.add(pot, leaf);
    // Window light is painted on (glow on the wall and balcony). Real lamps froze laptop graphics chips.
    const h = new T.MeshBasicMaterial({ map: glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false, toneMapped: false, color: new T.Color(1, .6, .16) }), g1 = new T.Mesh(new T.PlaneGeometry(6.2, 4.6), h), g2 = new T.Mesh(new T.PlaneGeometry(4.4, 1.9), h); g1.position.set(x + (left ? -.1 : .1), y, 2.215); g2.position.set(x, y - 1.03, 2.75); g2.rotation.x = -Math.PI / 2; B.add(g1, g2);
    const b = document.createElement('button'); b.className = 'tag'; b.innerHTML = `<b>${u.id}</b> <span>${u.price.toLocaleString('en-KE')}</span>`; b.setAttribute('aria-label', `Flat ${u.id}, ${u.price} shillings a night`); b.onclick = () => onPick(u.id); labels.append(b);
    return { u, m, h, b, k: 0, on: false, c: new T.Vector3(x, y, 2.27), low: new T.Vector3(x, y - 1.02, 3.3) };
  }); B.add(bars);
  // yard, road, wall, gate, lamp, car
  const g = box(160, .1, 120, mat(0x4d4a63), 0, -.06, 0); g.castShadow = false; scene.add(g); const road = box(160, .06, 5, mat(0x33334a), 0, .01, 14); road.castShadow = false; scene.add(road); for (let i = -14; i < 15; i++) { const d = box(1.4, .02, .14, mat(0xe9e2d0), i * 4, .06, 14); d.castShadow = false; scene.add(d); }
  scene.add(box(6.4, 1.3, .25, wall, -6.4, .65, 8.6), box(4.4, 1.3, .25, wall, 7.4, .65, 8.6), box(.5, 2, .5, trim, -3.1, 1, 8.6), box(.5, 2, .5, trim, 5, 1, 8.6));
  const cr = car({ body: 0xb8324a }); cr.position.set(7.4, 0, 5.4); cr.rotation.y = -.5; scene.add(cr); cr.scale.setScalar(.95);
  // jacarandas
  const petals = []; const tree = (x, z, s) => { const t = new T.Group(); t.add(cyl(.14, .26, 3, mat(0x4a3a44), 0, 1.5, 0, 8)); const cols = [0x8d63d2, 0xa27de0, 0x7a50c0], rnd = i => (Math.sin(i * 127.1 + x) * 43758.5453) % 1; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.7 * Math.sqrt((i + .5) / 26), q = new T.Mesh(new T.IcosahedronGeometry(.62 + Math.abs(rnd(i)) * .3, 1), mat(cols[i % 3], { flatShading: true })); q.position.set(Math.cos(a) * r, 3.6 + Math.abs(rnd(i + 9)) * 1.1 - r * .3, Math.sin(a) * r); q.castShadow = true; t.add(q); } t.position.set(x, 0, z); t.scale.setScalar(s); scene.add(t); petals.push(t); }; tree(-8.4, 3.4, .8); tree(9.6, 1, 1.5); tree(-13.5, 1, .72);
  const fall = new T.InstancedMesh(new T.PlaneGeometry(.1, .14), new T.MeshBasicMaterial({ color: 0xb797ee, side: T.DoubleSide }), 70), fp = Array.from({ length: 70 }, (_, i) => [(i % 2 ? -8.4 : 9.6) + Math.sin(i * 7) * 2.6, Math.random() * 5, (i % 2 ? 4 : 1) + Math.cos(i * 5) * 2.4, i]); scene.add(fall);
  // skyline
  const wt = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2c2f52'; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 18; j++) if (Math.sin(i * 12.9 + j * 78.2) > .15) { x.fillStyle = Math.sin(i + j) > .3 ? '#ffd890' : '#d79a6a'; x.fillRect(4 + i * 7.5, 5 + j * 7, 3.4, 3.4); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })(), sm = new T.MeshBasicMaterial({ map: wt }); for (let i = 0; i < 34; i++) { const h = (5 + Math.abs(Math.sin(i * 3.7)) * 15) * (i < 19 ? .3 : 1), b = new T.Mesh(new T.BoxGeometry(4 + Math.abs(Math.sin(i * 1.9)) * 3, h, 4), sm); b.position.set(-75 + i * 4.6, h / 2, -42 - Math.abs(Math.cos(i * 5)) * 16); scene.add(b); }
  live(...cloth); bake(scene); st.r.shadowMap.autoUpdate = false; st.r.shadowMap.needsUpdate = true;
  const home = { p: new T.Vector3(), l: new T.Vector3() }, tgt = { p: new T.Vector3(), l: new T.Vector3() }, look = new T.Vector3(); let mx = 0, my = 0, focus = null, first = true;
  st.onSize = () => { const a = cam.aspect, d = Math.max(a > 1.1 ? 27 : 30, 6.3 / (Math.tan(cam.fov * Math.PI / 360) * a)); home.p.set(a > 1.1 ? -d * .3 : -d * .16, a > 1.1 ? 5.6 : 6.5, d); home.l.set(a > 1.1 ? -4.4 : 0, a > 1.1 ? 5 : 4.6, 0); };
  const wins = []; B.traverse(o => { if (o.userData.id) wins.push(o); }); const pick = new T.Raycaster(), pt = new T.Vector2(), hit = e => { const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); pick.setFromCamera(pt, cam); const h = pick.intersectObjects(wins)[0]; return flats.find(f => f.on && f.u.id === h?.object.userData.id); };
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }); canvas.addEventListener('pointermove', e => { canvas.style.cursor = hit(e) ? 'pointer' : ''; }); canvas.addEventListener('click', e => { const f = hit(e); if (f) onPick(f.u.id); });
  const d4 = new T.Object3D();
  st.run((t, dt) => {
    if (focus) { const f = flats.find(f => f.u.id === focus); tgt.l.copy(f.c); const d = Math.max(1.05 * H, W / cam.aspect) / 2 / Math.tan(cam.fov * Math.PI / 360) * 1.25; tgt.p.set(f.c.x, f.c.y, f.c.z + d + .4); }
    else { tgt.l.copy(home.l); tgt.p.copy(home.p); if (!calm) { tgt.p.x += mx * 5 + Math.sin(t * .22) * .9; tgt.p.y += -my * 1.6; } }
    if (first) { cam.position.copy(tgt.p); if (!calm) { cam.position.y += 7; cam.position.z += 9; } look.copy(tgt.l); first = false; }
    const k = calm ? 60 : focus ? 4.4 : 2.4; for (const a of ['x', 'y', 'z']) { cam.position[a] = damp(cam.position[a], tgt.p[a], k, dt); look[a] = damp(look[a], tgt.l[a], k, dt); } cam.lookAt(look);
    flats.forEach((f, i) => { f.k = damp(f.k, f.on ? 1 : 0, calm ? 60 : 3 + i * .5, dt); const v = f.k * 1.04; f.m.color.setRGB(.035 + v, .045 + v * .97, .09 + v * .86); f.h.opacity = f.k * .95; });
    cloth.forEach((c, i) => { c.rotation.x = calm ? 0 : Math.sin(t * 1.7 + i) * .22; }); if (!calm) { fp.forEach((p, i) => { p[1] -= dt * .55; if (p[1] < 0) p[1] = 5; d4.position.set(p[0] + Math.sin(t + i) * .4, p[1], p[2]); d4.rotation.set(t + i, t * .7 + i, 0); d4.updateMatrix(); fall.setMatrixAt(i, d4.matrix); }); fall.instanceMatrix.needsUpdate = true; } else fall.visible = false;
  });
  st.after = () => flats.forEach(f => { const [x, y] = st.at(f.low); f.b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.b.style.opacity = focus ? 0 : f.k > .5 ? 1 : 0; f.b.style.visibility = f.on && !focus ? 'visible' : 'hidden'; });
  return { free(set) { flats.forEach(f => { f.on = set.has(f.u.id); f.b.tabIndex = f.on ? 0 : -1; }); }, price(id, p) { const f = flats.find(f => f.u.id === id); $q(f.b).textContent = p.toLocaleString('en-KE'); }, focus(id) { focus = id; return new Promise(r => setTimeout(r, calm ? 0 : 950)); }, home() { focus = null; } };
}
const $q = b => b.querySelector('span');
