// The 3D Holiday Train: a procedural six-car 'L' train with Santa's flatcar in the middle,
// running on an elevated structure through a night-time Chicago. The world scrolls at the
// train's estimated real speed, and station platforms sit at the real distance to the next stop,
// so what you see here is the live estimate, not a loop. A fluid sim is layered on top for streaks.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FluidSim, XMAS } from './fluid.js';

const CL = 14.2, PITCH = 15.0, NCARS = 7, FLAT = 3, GROUND = -7.5, WRAP = 460;
const carX = i => (FLAT - i) * PITCH;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const BULB = [[4, 0.15, 0.2], [0.2, 3.5, 0.5], [4, 2.6, 0.3], [0.3, 1.2, 4], [4, 4, 4], [4, 0.3, 2.2]];
const THEMES = [
  { a: '#e3001f', b: '#7d0012', txt: "SEASON'S GREETINGS" }, { a: '#0aa544', b: '#04561f', txt: 'HAPPY HOLIDAYS' },
  { a: '#1a55e0', b: '#07206e', txt: 'LET IT SNOW' }, null,
  { a: '#d99a00', b: '#7d4b00', txt: 'JOY TO THE WORLD' }, { a: '#9a1fd0', b: '#40076a', txt: 'HO HO HOWARD' }, { a: '#e3001f', b: '#7d0012', txt: "SANTA'S EXPRESS" },
];

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

function drawSide(c, W, H, th, em) {
  if (em) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  else {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.a); g.addColorStop(1, th.b); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.font = '48px serif'; c.textAlign = 'center';
    for (let i = 0; i < 70; i++) { c.globalAlpha = rnd(0.15, 0.5); c.font = `${rnd(22, 64) | 0}px serif`; c.fillStyle = '#fff'; c.fillText(pick(['❄', '❅', '✦', '★', '❆']), rnd(0, W), rnd(20, H)); }
    c.globalAlpha = 1;
    for (let x = -60; x < W; x += 56) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, H); c.lineTo(x + 28, H); c.lineTo(x + 62, 338); c.lineTo(x + 34, 338); c.fill(); c.fillStyle = '#e3001f'; c.beginPath(); c.moveTo(x + 28, H); c.lineTo(x + 56, H); c.lineTo(x + 90, 338); c.lineTo(x + 62, 338); c.fill(); }
    c.fillStyle = '#ffd24a'; c.fillRect(0, 332, W, 6); c.fillRect(0, 44, W, 5);
  }
  const lit = () => { const g = c.createLinearGradient(0, 80, 0, 220); g.addColorStop(0, em ? '#fff6c8' : '#fff1b0'); g.addColorStop(1, em ? '#ffb23d' : '#ffc45e'); return g; };
  const people = (x, y, w, h) => { c.save(); rr(c, x, y, w, h, 10); c.clip(); for (let i = 0, n = 1 + (Math.random() * 3 | 0); i < n; i++) { const px = x + rnd(18, w - 18), s = rnd(15, 21); c.fillStyle = em ? '#3a1500' : '#4a2408'; c.beginPath(); c.arc(px, y + h - s * 2.1, s, 0, 7); c.fill(); c.fillRect(px - s * 1.5, y + h - s * 1.2, s * 3, s * 2); if (Math.random() < 0.6) { c.fillStyle = em ? '#a00010' : '#e3001f'; c.beginPath(); c.moveTo(px - s, y + h - s * 2.7); c.lineTo(px + s, y + h - s * 2.7); c.lineTo(px + s * 0.6, y + h - s * 4.3); c.fill(); c.fillStyle = em ? '#bbb' : '#fff'; c.beginPath(); c.arc(px + s * 0.6, y + h - s * 4.3, 5, 0, 7); c.fill(); } } c.restore(); };
  for (const x of [60, 240, 650, 840, 1030, 1220, 1660, 1850]) {
    rr(c, x, 84, 150, 132, 12); c.fillStyle = lit(); c.fill(); people(x, 84, 150, 132);
    if (!em) { rr(c, x, 84, 150, 132, 12); c.lineWidth = 7; c.strokeStyle = '#dfe6ee'; c.stroke(); }
  }
  for (const x of [430, 1438]) {
    if (!em) { c.fillStyle = '#c9d2dc'; c.fillRect(x, 52, 184, 290); c.fillStyle = '#8d98a5'; c.fillRect(x + 90, 52, 4, 290); }
    for (const dx of [12, 102]) { rr(c, x + dx, 82, 70, 150, 8); c.fillStyle = lit(); c.fill(); }
    if (!em) { c.strokeStyle = '#0a7a30'; c.lineWidth = 9; c.strokeRect(x - 2, 50, 188, 294); }
  }
  c.textAlign = 'center'; c.font = '700 78px "Mountains of Christmas", cursive';
  if (em) { c.fillStyle = '#6b4a10'; c.fillText(th.txt, 1026, 306); }
  else { c.lineWidth = 10; c.strokeStyle = '#3a0008'; c.strokeText(th.txt, 1026, 306); c.fillStyle = '#fff'; c.fillText(th.txt, 1026, 306); c.lineWidth = 2; c.strokeStyle = '#ffd24a'; c.strokeText(th.txt, 1026, 306); }
  const cols = ['#ff2030', '#30ff60', '#ffd020', '#40a0ff', '#ffffff', '#ff40c0'];
  for (let x = 14, i = 0; x < W; x += 30, i++) { for (const y of [24, 62]) { c.fillStyle = cols[(i + (y > 30 ? 3 : 0)) % 6]; c.beginPath(); c.arc(x, y + Math.sin(i * 0.9) * 5, 7, 0, 7); c.fill(); } }
  if (!em) { c.fillStyle = '#fff'; c.fillRect(1900, 250, 120, 50); c.fillStyle = '#111'; c.font = '700 40px Orbitron, sans-serif'; c.fillText('1225', 1960, 289); }
}
function drawEnd(c, W, H, em) {
  c.fillStyle = em ? '#000' : '#c8001a'; c.fillRect(0, 0, W, H);
  if (!em) { c.fillStyle = '#d8dee6'; c.fillRect(196, 60, 120, 440); for (let y = 440; y < 512; y += 24) { c.fillStyle = y % 48 ? '#fff' : '#0a8f3c'; c.fillRect(0, y, W, 12); } }
  const glass = (x, y, w, h) => { rr(c, x, y, w, h, 10); c.fillStyle = em ? '#3a2a08' : '#12233f'; c.fill(); if (!em) { c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(x + 10, y + h); c.lineTo(x + 40, y); c.lineTo(x + 60, y); c.lineTo(x + 30, y + h); c.fill(); } };
  glass(40, 90, 136, 160); glass(336, 90, 136, 160); glass(210, 90, 92, 170);
  c.fillStyle = '#080808'; c.fillRect(120, 12, 272, 46); c.fillStyle = '#ffb000'; c.font = '700 30px Orbitron, sans-serif'; c.textAlign = 'center'; c.fillText("1225 SANTA EXP", 256, 46);
  for (const x of [84, 428]) { c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(x, 330, 30, 0, 7); c.fill(); c.fillStyle = '#ff1020'; c.beginPath(); c.arc(x, 400, 16, 0, 7); c.fill(); }
  c.lineWidth = 26; c.strokeStyle = em ? '#0a3a14' : '#0a8f3c'; c.beginPath(); c.arc(256, 350, 52, 0, 7); c.stroke();
  for (let i = 0; i < 10; i++) { c.fillStyle = ['#ff2030', '#ffd020', '#fff'][i % 3]; c.beginPath(); c.arc(256 + Math.cos(i * 0.628) * 52, 350 + Math.sin(i * 0.628) * 52, 6, 0, 7); c.fill(); }
  c.fillStyle = em ? '#600' : '#e3001f'; c.beginPath(); c.moveTo(256, 400); c.lineTo(222, 380); c.lineTo(222, 424); c.fill(); c.beginPath(); c.moveTo(256, 400); c.lineTo(290, 380); c.lineTo(290, 424); c.fill();
}
function signTexture(name, color) {
  return canvasTex(1024, 256, (c, W, H) => {
    c.fillStyle = '#fdfdfd'; c.fillRect(0, 0, W, H); c.fillStyle = color; c.fillRect(0, 0, W, 54); c.fillRect(0, H - 40, W, 40);
    c.fillStyle = '#fff'; c.font = '700 30px Orbitron, sans-serif'; c.textAlign = 'center'; c.fillText('🎄 HOLIDAY TRAIN STOPS HERE 🎄', W / 2, 40);
    c.fillStyle = '#111'; let fs = 120; c.font = `${fs}px Anton, Impact, sans-serif`; while (c.measureText(name.toUpperCase()).width > W - 60 && fs > 40) { fs -= 6; c.font = `${fs}px Anton, Impact, sans-serif`; }
    c.fillText(name.toUpperCase(), W / 2, 54 + (H - 94) / 2 + fs * 0.37);
    for (let x = 10; x < W; x += 34) { c.fillStyle = ['#ff2030', '#30d060', '#ffd020'][(x / 34 | 0) % 3]; c.beginPath(); c.arc(x, H - 20, 9, 0, 7); c.fill(); }
  });
}

export class Scene3D {
  constructor(root, lineColors) {
    this.root = root; this.colors = lineColors; this.canvas = root.querySelector('.hero-3d');
    this.fluid = new FluidSim(root.querySelector('.hero-fluid'), { simRes: 144, dyeRes: 720, curl: 34, dyeDiss: 0.85, velDiss: 0.25, gain: 2.8, cut: 0.05 });
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(0x180838, 0.0016);
    s.background = canvasTex(8, 512, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04001a'); g.addColorStop(0.45, '#1c0850'); g.addColorStop(0.7, '#4a0f6b'); g.addColorStop(0.9, '#b02a5a'); g.addColorStop(1, '#ff8a47'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    this.camera = new THREE.PerspectiveCamera(36, 2, 0.5, 2500);
    this.camera.position.set(-30, 12, 78);
    const oc = this.controls = new OrbitControls(this.camera, this.canvas); oc.target.set(0, 3, 0); oc.enableDamping = true; oc.enablePan = false;
    oc.minDistance = 16; oc.maxDistance = 150; oc.minPolarAngle = 0.5; oc.maxPolarAngle = 1.6; oc.minAzimuthAngle = -1.35; oc.maxAzimuthAngle = 1.35;
    this.userT = -1e9; oc.addEventListener('start', () => { this.userT = performance.now(); });
    this.bulbs = []; this.spinners = []; this.wheels = []; this.wrapItems = []; this.odo = 0; this.speed = 0; this.t = 0; this.aheadName = null;
    this._lights(); this._train(); this._structure(); this._city(); this._sky(); this._station(); this._finishBulbs();
    this.composer = new EffectComposer(r); this.composer.addPass(new RenderPass(s, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 1.0); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.resize(); new ResizeObserver(() => this.resize()).observe(root);
    let last = null; root.addEventListener('pointermove', e => { const b = root.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = 1 - (e.clientY - b.top) / b.height; if (last) this.fluid.splat(x, y, (x - last[0]) * 12, (y - last[1]) * 12, pick(XMAS).map(q => q * 0.3), 0.0012); last = [x, y]; });
    root.addEventListener('pointerleave', () => { last = null; });
  }
  resize() {
    const w = Math.max(50, this.root.clientWidth), h = Math.max(50, this.root.clientHeight);
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.fluid.resize();
  }
  _lights() {
    const s = this.scene; s.add(new THREE.HemisphereLight(0x8fa8ff, 0x402060, 0.6));
    const d = new THREE.DirectionalLight(0xfff0e0, 1.0); d.position.set(-40, 60, 80); s.add(d);
    for (const [c, x, z] of [[0xff2030, -40, 14], [0x30ff60, 0, 14], [0xffc020, 40, 14], [0xff2030, 20, -12], [0x30ff60, -25, -12]]) { const p = new THREE.PointLight(c, 170, 70, 1.6); p.position.set(x, 8, z); s.add(p); }
  }
  _bulb(x, y, z, ci) { this.bulbs.push([x, y, z, ci, Math.random() * 6.28]); }

  _train() {
    const train = this.train = new THREE.Group(); this.scene.add(train);
    const steel = new THREE.MeshStandardMaterial({ color: 0x22242c, metalness: 0.7, roughness: 0.5 });
    const gold = this.gold = new THREE.MeshStandardMaterial({ color: 0xffc233, metalness: 1, roughness: 0.22, emissive: 0x5a3a00 });
    const endMat = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (c, W, H) => drawEnd(c, W, H, false)), emissiveMap: canvasTex(512, 512, (c, W, H) => drawEnd(c, W, H, true)), emissive: 0xffffff, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.4 });
    const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.14, 20); wheelGeo.rotateX(Math.PI / 2);
    const capTex = canvasTex(128, 128, (c) => { c.fillStyle = '#ffc233'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e3001f' : '#fff'; c.beginPath(); c.moveTo(64, 64); c.arc(64, 64, 60, i * 0.785, i * 0.785 + 0.785); c.fill(); } c.fillStyle = '#ffc233'; c.beginPath(); c.arc(64, 64, 16, 0, 7); c.fill(); });
    const capMat = new THREE.MeshStandardMaterial({ map: capTex, metalness: 0.5, roughness: 0.3, emissive: 0x331100 });
    const wheelMats = [steel, capMat, capMat];
    for (let i = 0; i < NCARS; i++) {
      const car = new THREE.Group(); car.position.x = carX(i); train.add(car);
      // running gear
      const under = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.55, 2.3), steel); under.position.y = 0.78; car.add(under);
      for (const bx of [-4.7, 4.7]) {
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 2.1), steel); bogie.position.set(bx, 0.45, 0); car.add(bogie);
        for (const wx of [-0.9, 0.9]) for (const wz of [-0.74, 0.74]) { const w = new THREE.Mesh(wheelGeo, wheelMats); w.position.set(bx + wx, 0.4, wz); car.add(w); this.wheels.push(w); }
      }
      const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.35), steel); coupler.position.set(-CL / 2 - 0.4, 0.75, 0); car.add(coupler);
      if (i === FLAT) { this._flatcar(car, i); continue; }
      const th = THEMES[i];
      const side = new THREE.MeshStandardMaterial({ map: canvasTex(2048, 384, (c, W, H) => drawSide(c, W, H, th, false)), emissiveMap: canvasTex(2048, 384, (c, W, H) => drawSide(c, W, H, th, true)), emissive: 0xffffff, emissiveIntensity: 1.5, metalness: 0.55, roughness: 0.32 });
      const roofMat = new THREE.MeshStandardMaterial({ color: th.b, metalness: 0.8, roughness: 0.3 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(CL, 2.7, 2.84), [endMat, endMat, roofMat, steel, side, side]); body.position.y = 2.4; car.add(body);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, CL - 0.06, 24), roofMat); roof.rotation.z = Math.PI / 2; roof.scale.set(0.3, 1, 1); roof.position.y = 3.75; car.add(roof);
      // light strings: roofline, sills, ridge zig-zag, corners, door frames
      const X = carX(i);
      for (let x = -7, k = 0; x <= 7; x += 0.3, k++) for (const z of [-1.45, 1.45]) { this._bulb(X + x, 3.76, z, k % 6); this._bulb(X + x, 1.08, z, (k + 2) % 6); }
      for (let x = -7, k = 0; x <= 7; x += 0.28, k++) this._bulb(X + x, 4.2 + Math.sin(k * 0.9) * 0.04, (k % 2 ? 0.45 : -0.45), (k + i) % 6);
      for (const x of [-7.08, 7.08]) for (const z of [-1.45, 1.45]) for (let y = 1.2; y < 3.7; y += 0.28) this._bulb(X + x, y, z, ((y * 10) | 0) % 6);
      for (const dx of [-3.47, 3.52]) for (const z of [-1.46, 1.46]) { for (let y = 1.3; y < 3.5; y += 0.25) { this._bulb(X + dx - 0.66, y, z, 4); this._bulb(X + dx + 0.66, y, z, 4); } }
      // a giant ornament star on every roof, because restraint is for other trains
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), gold); star.position.set(0, 5.1, 0); star.scale.set(1, 1.5, 0.4); car.add(star); this.spinners.push(star);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6), gold); pole.position.set(0, 4.45, 0); car.add(pole);
    }
    // headlight beam
    const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 70, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.rotation.z = Math.PI / 2; beam.position.set(carX(0) + CL / 2 + 35, 2.1, 0); train.add(beam);
    // travelling halo rings of pure cosmic cheer
    this.halos = [];
    for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.07, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...BULB[[2, 0, 1, 4][i]]), toneMapped: false })); h.rotation.y = Math.PI / 2; h.position.y = 2.6; train.add(h); this.halos.push(h); }
  }

  _flatcar(car, i) {
    const X = carX(i), M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
    const red = M(0xd4001a, { metalness: 0.4, roughness: 0.3 }), white = M(0xffffff), brown = M(0x7a4a22), green = M(0x0c7a2e), skin = M(0xf2b48a), black = M(0x111111), gold = this.gold;
    const add = (geo, mat, x, y, z, parent = car) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    add(new THREE.BoxGeometry(CL, 0.26, 2.84), red, 0, 1.05, 0); add(new THREE.BoxGeometry(CL + 0.1, 0.1, 2.94), gold, 0, 1.2, 0);
    const DY = 1.24;
    for (let x = -7, k = 0; x <= 7; x += 0.25, k++) for (const z of [-1.45, 1.45]) { this._bulb(X + x, DY + 0.05, z, k % 6); if (k % 2 === 0) this._bulb(X + x, DY + 0.95 - Math.abs(Math.sin(k * 0.262)) * 0.3, z, (k / 2 + 3) % 6); }
    const caneTex = canvasTex(64, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#e3001f'; for (let y = -64; y < 256; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 40); c.lineTo(64, y + 64); c.lineTo(0, y + 24); c.fill(); } });
    const cane = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.3 });
    for (let x = -7; x <= 7.01; x += 2.8) for (const z of [-1.38, 1.38]) add(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), cane, x, DY + 0.5, z);
    // sleigh
    const sl = new THREE.Group(); sl.position.set(-2.2, DY, 0); car.add(sl);
    const sh = new THREE.Shape(); sh.moveTo(-1.6, 0.3); sh.lineTo(1.4, 0.3); sh.quadraticCurveTo(2.3, 0.35, 2.35, 1.35); sh.quadraticCurveTo(2.0, 0.95, 1.4, 0.95); sh.lineTo(0.7, 0.9); sh.lineTo(-0.7, 0.9); sh.lineTo(-1.35, 1.8); sh.quadraticCurveTo(-1.9, 2.1, -1.95, 1.6); sh.lineTo(-1.6, 0.3);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), red); body.position.z = -0.75; sl.add(body);
    for (const z of [-0.7, 0.7]) { const curve = new THREE.CatmullRomCurve3([[-1.9, 0.06, z], [0, 0.04, z], [1.6, 0.06, z], [2.45, 0.5, z], [2.6, 1.15, z], [2.3, 1.4, z]].map(p => new THREE.Vector3(...p))); sl.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.05, 8), gold)); for (const x of [-1.2, 0.8]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.3), gold, x, 0.18, z, sl); }
    add(new THREE.SphereGeometry(0.75, 16, 12), green, -1.15, 1.75, 0, sl).scale.set(0.9, 1.1, 0.9); // gift sack
    // Santa
    const santa = this.santa = new THREE.Group(); santa.position.set(0.05, 0.9, 0); sl.add(santa);
    add(new THREE.SphereGeometry(0.5, 20, 16), red, 0, 0.5, 0, santa).scale.set(1, 1.1, 1);
    add(new THREE.TorusGeometry(0.5, 0.07, 8, 24), black, 0, 0.42, 0, santa).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.12, 0.18, 0.2), gold, 0.5, 0.42, 0, santa);
    add(new THREE.SphereGeometry(0.27, 20, 16), skin, 0.05, 1.22, 0, santa);
    add(new THREE.SphereGeometry(0.26, 16, 12), white, 0.16, 1.05, 0, santa).scale.set(0.8, 1.1, 1);
    add(new THREE.SphereGeometry(0.05, 8, 8), M(0xff5a5a), 0.32, 1.22, 0, santa);
    add(new THREE.TorusGeometry(0.25, 0.07, 8, 20), white, 0.03, 1.38, 0, santa).rotation.x = Math.PI / 2;
    const hat = add(new THREE.ConeGeometry(0.25, 0.6, 16), red, -0.05, 1.68, 0, santa); hat.rotation.z = 0.35;
    add(new THREE.SphereGeometry(0.09, 10, 10), white, -0.16, 1.98, 0, santa);
    for (const z of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(0.05, 0.85, z * 0.5); santa.add(arm); add(new THREE.CapsuleGeometry(0.11, 0.5, 4, 8), red, 0, 0.3, 0, arm); add(new THREE.SphereGeometry(0.12, 10, 10), black, 0, 0.66, 0, arm); if (z > 0) this.waveArm = arm; else arm.rotation.set(0.6, 0, -1.9); }
    // reindeer — Rudolph out front on the camera side
    this.deer = [];
    const deer = (x, z, rudolph) => {
      const g = new THREE.Group(); g.position.set(x, DY, z); car.add(g); this.deer.push(g);
      add(new THREE.CapsuleGeometry(0.22, 0.75, 4, 10), brown, 0, 0.9, 0, g).rotation.z = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.1, 0.14, 0.5, 8), brown, 0.55, 1.2, 0, g).rotation.z = -0.5;
      add(new THREE.SphereGeometry(0.16, 12, 10), brown, 0.72, 1.48, 0, g).scale.set(1.3, 1, 1);
      add(new THREE.SphereGeometry(0.06, 10, 10), rudolph ? new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(6, 0.2, 0.2), toneMapped: false }) : black, 0.94, 1.47, 0, g);
      for (const lx of [-0.38, 0.38]) for (const lz of [-0.12, 0.12]) add(new THREE.CylinderGeometry(0.04, 0.035, 0.75, 6), brown, lx, 0.37, lz, g);
      for (const az of [-1, 1]) { const a = add(new THREE.CylinderGeometry(0.02, 0.025, 0.5, 5), gold, 0.68, 1.8, az * 0.12, g); a.rotation.x = az * 0.45; for (const [dy, r] of [[0.08, 0.9], [-0.06, -0.9]]) { const b = add(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), gold, 0.68 + r * 0.08, 1.85 + dy, az * 0.2, g); b.rotation.z = r; } }
      add(new THREE.TorusGeometry(0.24, 0.035, 6, 16), new THREE.MeshStandardMaterial({ color: 0xd4001a }), 0.3, 0.92, 0, g).rotation.y = Math.PI / 2;
      add(new THREE.SphereGeometry(0.05, 8, 8), gold, 0.3, 0.66, 0, g);
      if (rudolph) { const l = new THREE.PointLight(0xff2020, 30, 9); l.position.set(1, 1.5, 0); g.add(l); }
    };
    deer(1.5, 0.55, false); deer(1.5, -0.55, false); deer(3.3, 0.55, false); deer(3.3, -0.55, false); deer(5.0, 0, true);
    // decorated trees + presents
    for (const [x, z, s] of [[-6.2, 0.75, 1.15], [-6.2, -0.75, 1], [6.5, 0.8, 0.9], [6.5, -0.8, 1.05], [-4.6, 0, 0.8]]) {
      const tr = new THREE.Group(); tr.position.set(x, DY, z); tr.scale.setScalar(s); car.add(tr);
      add(new THREE.CylinderGeometry(0.08, 0.1, 0.3), brown, 0, 0.15, 0, tr);
      for (let k = 0; k < 4; k++) add(new THREE.ConeGeometry(0.62 - k * 0.13, 0.75, 12), green, 0, 0.6 + k * 0.45, 0, tr);
      const st = add(new THREE.OctahedronGeometry(0.16), gold, 0, 2.5, 0, tr); st.scale.set(1, 1.4, 0.4); this.spinners.push(st);
      for (let k = 0; k < 34; k++) { const a = k * 0.9, h = 0.4 + k * 0.058, rad = 0.62 * (1 - h / 2.5) + 0.04; this._bulb(X + x + Math.cos(a) * rad * s, DY + h * s, z + Math.sin(a) * rad * s, k % 6); }
    }
    for (let k = 0; k < 14; k++) { const w = rnd(0.25, 0.5), h = rnd(0.2, 0.45), px = rnd(-5.6, -3.4), pz = rnd(-1, 1); const col = pick([0xe3001f, 0x0aa544, 0x1a55e0, 0xffc233, 0x9a1fd0, 0xffffff]); add(new THREE.BoxGeometry(w, h, w), M(col, { metalness: 0.3, roughness: 0.3 }), px, DY + h / 2, pz); add(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.06), gold, px, DY + h / 2, pz); add(new THREE.BoxGeometry(0.06, h + 0.02, w + 0.02), gold, px, DY + h / 2, pz); }
  }

  _finishBulbs() {
    const n = this.bulbs.length, m = this.bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), n), mat = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const b = this.bulbs[i]; mat.makeTranslation(b[0], b[1], b[2]); m.setMatrixAt(i, mat); m.setColorAt(i, new THREE.Color(1, 1, 1)); }
    m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; this.scene.add(m);
  }

  _structure() {
    const s = this.scene, steel = new THREE.MeshStandardMaterial({ color: 0x3a3f4d, metalness: 0.6, roughness: 0.55 }), rail = new THREE.MeshStandardMaterial({ color: 0xcfd6e0, metalness: 1, roughness: 0.25 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.9 });
    for (const z of [-0.74, 0.74]) { const r = new THREE.Mesh(new THREE.BoxGeometry(WRAP * 2, 0.14, 0.09), rail); r.position.set(0, -0.07, z); s.add(r); }
    const third = new THREE.Mesh(new THREE.BoxGeometry(WRAP * 2, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xffc233, emissive: 0x885500, metalness: 1, roughness: 0.3 })); third.position.set(0, 0.05, -1.25); s.add(third);
    for (const z of [-1.1, 1.1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(WRAP * 2, 1.1, 0.25), steel); g.position.set(0, -0.95, z); s.add(g); }
    for (const z of [-1.9, 1.9]) { const walk = new THREE.Mesh(new THREE.BoxGeometry(WRAP * 2, 0.08, 0.7), wood); walk.position.set(0, -0.3, z); s.add(walk); }
    // ties (period 0.6 m) and bents (period 15 m) scroll in groups that snap back each period
    const PER = 0.6, nT = Math.ceil(WRAP * 2 / PER), ties = this.ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.16, 2.6), wood, nT), m = new THREE.Matrix4();
    for (let i = 0; i < nT; i++) { m.makeTranslation(-WRAP + i * PER, -0.22, 0); ties.setMatrixAt(i, m); } ties.frustumCulled = false; s.add(ties);
    const caneTex = canvasTex(64, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#e3001f'; for (let y = -64; y < 256; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 48); c.lineTo(64, y + 80); c.lineTo(0, y + 32); c.fill(); } });
    caneTex.wrapT = THREE.RepeatWrapping; caneTex.repeat.set(1, 3);
    const cane = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.35, emissive: 0x220000 });
    const bents = this.bents = new THREE.Group(); s.add(bents); const BP = 15, nB = Math.ceil(WRAP * 2 / BP) + 1, colH = -GROUND - 1.5;
    const colG = new THREE.CylinderGeometry(0.28, 0.32, colH, 12), beamG = new THREE.BoxGeometry(0.5, 0.7, 5.4), braceG = new THREE.BoxGeometry(0.12, 0.12, 2.6);
    const cols = new THREE.InstancedMesh(colG, cane, nB * 2), beams = new THREE.InstancedMesh(beamG, steel, nB), braces = new THREE.InstancedMesh(braceG, this.gold, nB * 2), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < nB; i++) {
      const x = -WRAP + i * BP;
      for (const [k, z] of [[0, -2.3], [1, 2.3]]) { m.makeTranslation(x, GROUND + colH / 2, z); cols.setMatrixAt(i * 2 + k, m); e.set(z > 0 ? -0.75 : 0.75, 0, 0); q.setFromEuler(e); m.compose(new THREE.Vector3(x, -2.3, z * 0.55), q, one); braces.setMatrixAt(i * 2 + k, m); }
      m.makeTranslation(x, -1.85, 0); beams.setMatrixAt(i, m);
    }
    for (const o of [cols, beams, braces]) { o.frustumCulled = false; bents.add(o); }
    // ground: snowy street under the 'L'
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1400), new THREE.MeshStandardMaterial({ color: 0x46578f, roughness: 0.95 })); snow.rotation.x = -Math.PI / 2; snow.position.y = GROUND; s.add(snow);
    const roadTex = this.roadTex = canvasTex(256, 256, (c) => { c.fillStyle = '#20222b'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ffd24a'; c.fillRect(0, 124, 110, 8); c.fillStyle = '#fff'; c.fillRect(0, 20, 256, 5); c.fillRect(0, 231, 256, 5); for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(rnd(0, 256), rnd(0, 256), 2, 2); } });
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(WRAP * 2 / 12, 1);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(WRAP * 2, 16), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.6, metalness: 0.2 })); road.rotation.x = -Math.PI / 2; road.position.y = GROUND + 0.03; s.add(road);
    // street traffic: little glowing cars
    this.cars = []; const carGeo = new THREE.BoxGeometry(4.2, 1.3, 1.8); const cm = this.carMesh = new THREE.InstancedMesh(carGeo, new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.3, emissive: 0x221100 }), 36);
    for (let i = 0; i < 36; i++) { const dir = i % 2 ? 1 : -1; this.cars.push({ x: rnd(-WRAP, WRAP), z: dir * rnd(3.4, 6.2), v: dir * rnd(7, 14) }); cm.setColorAt(i, new THREE.Color(pick([0xe3001f, 0x0aa544, 0xffc233, 0xffffff, 0x1a55e0, 0xff7ad9]))); }
    cm.frustumCulled = false; s.add(cm);
    // lamp posts with wreaths, period 30 m
    const lamps = this.lamps = new THREE.Group(); s.add(lamps); const LP = 30, nL = Math.ceil(WRAP * 2 / LP) + 1;
    const postG = new THREE.CylinderGeometry(0.09, 0.12, 6.5, 8), globeG = new THREE.SphereGeometry(0.42, 12, 10), wreathG = new THREE.TorusGeometry(0.5, 0.15, 8, 20);
    const posts = new THREE.InstancedMesh(postG, steel, nL * 2), globes = new THREE.InstancedMesh(globeG, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3, 2.4, 1.2), toneMapped: false }), nL * 2), wreaths = new THREE.InstancedMesh(wreathG, new THREE.MeshStandardMaterial({ color: 0x0c8a30, emissive: 0x043a10 }), nL * 2);
    for (let i = 0; i < nL; i++) for (const [k, z] of [[0, 10.5], [1, -10.5]]) { const x = -WRAP + i * LP + (k ? 15 : 0); m.makeTranslation(x, GROUND + 3.25, z); posts.setMatrixAt(i * 2 + k, m); m.makeTranslation(x, GROUND + 6.7, z); globes.setMatrixAt(i * 2 + k, m); m.makeTranslation(x, GROUND + 5, z + 0.2); wreaths.setMatrixAt(i * 2 + k, m); }
    for (const o of [posts, globes, wreaths]) { o.frustumCulled = false; lamps.add(o); }
  }

  _city() {
    const s = this.scene;
    const winTex = (lit) => canvasTex(128, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 256); for (let y = 6; y < 250; y += 12) for (let x = 6; x < 124; x += 12) if (Math.random() < lit) { c.fillStyle = pick(['#ffd98a', '#ffe9b8', '#ffc45e', '#fff', '#ff5a5a', '#5aff8a', '#ffd98a', '#ffd98a']); c.fillRect(x, y, 7, 8); } });
    const mk = (count, lit) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveMap: winTex(lit), emissiveIntensity: 0.85, roughness: 0.7, metalness: 0.3 }), count); m.frustumCulled = false; s.add(m); return m; };
    this.bld = [];
    const layer = (mesh, count, zr, hr, wr) => { const mat = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < count; i++) { const w = rnd(...wr), h = rnd(...hr), d = rnd(...wr), x0 = -WRAP + (i + Math.random() * 0.6) * (WRAP * 2 / count), z = -rnd(...zr); mat.compose(new THREE.Vector3(x0, GROUND, z), q, new THREE.Vector3(w, h, d)); mesh.setMatrixAt(i, mat); mesh.setColorAt(i, new THREE.Color().setHSL(rnd(0.55, 0.8), 0.4, rnd(0.025, 0.07))); this.bld.push({ mesh, i, x0, mat: mat.clone() }); } };
    layer(mk(34, 0.5), 34, [22, 40], [14, 42], [14, 24]); layer(mk(40, 0.42), 40, [52, 120], [40, 120], [18, 34]); layer(mk(46, 0.36), 46, [140, 330], [90, 260], [26, 48]);
    // landmark set-pieces that roll past: Willis-ish tower, a colossal tree, the Ferris wheel
    const dark = new THREE.MeshStandardMaterial({ color: 0x0a0a14, emissive: 0xffffff, emissiveMap: winTex(0.3), emissiveIntensity: 1.1 });
    const willis = new THREE.Group(); for (const [w, h, x, z] of [[30, 200, 0, 0], [30, 260, 30, 0], [30, 330, 0, 30], [30, 300, 30, 30]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), dark); b.position.set(x, h / 2, z); willis.add(b); }
    for (const x of [8, 28]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 90), new THREE.MeshBasicMaterial({ color: 0xffffff })); a.position.set(x, 375, 30); willis.add(a); const tip = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(x < 10 ? 5 : 0.3, x < 10 ? 0.3 : 5, 0.4), toneMapped: false, fog: false })); tip.position.set(x, 420, 30); willis.add(tip); }
    willis.position.set(0, GROUND, -360); s.add(willis); this.wrapItems.push({ o: willis, x0: 180 });
    const tree = new THREE.Group(); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(34 - k * 5, 34, 20), new THREE.MeshStandardMaterial({ color: 0x0c8a30, emissive: 0x053a12, roughness: 0.8 })); c.position.y = 20 + k * 19; tree.add(c); }
    const top = new THREE.Mesh(new THREE.OctahedronGeometry(8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(5, 3.6, 0.8), toneMapped: false, fog: false })); top.position.y = 142; top.scale.set(1, 1.5, 0.4); tree.add(top); this.spinners.push(top);
    const tb = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), 260), tm = new THREE.Matrix4();
    for (let k = 0; k < 260; k++) { const h = 6 + k * 0.5, r = 35 * (1 - h / 140) + 1.5, a = k * 0.55; tm.makeTranslation(Math.cos(a) * r, h, Math.sin(a) * r); tb.setMatrixAt(k, tm); tb.setColorAt(k, new THREE.Color().setRGB(...BULB[k % 6])); }
    tree.add(tb); tree.position.set(0, GROUND, -150); s.add(tree); this.wrapItems.push({ o: tree, x0: -170 });
    const wheel = this.wheel = new THREE.Group(), rim = new THREE.Group(); wheel.add(rim); this.wheelRim = rim;
    rim.add(new THREE.Mesh(new THREE.TorusGeometry(48, 1, 8, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(4, 0.3, 0.4), toneMapped: false, fog: false })));
    rim.add(new THREE.Mesh(new THREE.TorusGeometry(40, 0.6, 8, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.3, 4, 0.6), toneMapped: false, fog: false })));
    for (let k = 0; k < 18; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(96, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3, 2.5, 1), toneMapped: false, fog: false })); sp.rotation.z = k * Math.PI / 18; rim.add(sp); const gd = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 4), new THREE.MeshStandardMaterial({ color: pick([0xe3001f, 0x0aa544, 0xffc233]), emissive: 0x442200 })); gd.position.set(Math.cos(k * 0.349) * 48, Math.sin(k * 0.349) * 48, 0); rim.add(gd); }
    rim.position.y = 56; for (const x of [-18, 18]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(2, 62, 2), new THREE.MeshStandardMaterial({ color: 0xdddddd })); leg.position.set(x, 28, 0); leg.rotation.z = x > 0 ? 0.3 : -0.3; wheel.add(leg); }
    wheel.position.set(0, GROUND, -110); s.add(wheel); this.wrapItems.push({ o: wheel, x0: -380 });
    // searchlights
    this.beams = [];
    for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(16, 520, 16, 1, true); g.translate(0, -260, 0); g.rotateX(Math.PI); const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: [0xff3040, 0x40ff70, 0xffd040, 0xffffff][i % 4], transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.position.set(-420 + i * 120, GROUND, -rnd(180, 300)); s.add(b); this.beams.push(b); }
  }

  _sky() {
    const s = this.scene, N = 1800, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = rnd(0, 6.28), e = rnd(0.02, 1.3), R = 1500; pos.set([Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R], i * 3); const c = pick([[1, 1, 1], [1, 0.8, 0.6], [0.7, 0.85, 1], [1, 0.5, 0.5], [0.6, 1, 0.7]]); col.set(c, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    s.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true, fog: false })));
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.42, 'rgba(255,245,200,1)'); gr.addColorStop(0.46, 'rgba(255,220,150,.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(200,180,140,.5)'; for (const [x, y, r] of [[105, 110, 12], [150, 140, 9], [130, 90, 6]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }), fog: false, transparent: true }));
    moon.scale.set(260, 260, 1); moon.position.set(-330, 300, -900); s.add(moon);
    // giant floating ornaments
    this.orbs = [];
    for (let i = 0; i < 9; i++) { const r = rnd(5, 12), o = new THREE.Group(), c = pick([0xe3001f, 0x0aa544, 0xffc233, 0x1a55e0, 0x9a1fd0, 0xff3da5]); o.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: 0.12, emissive: c, emissiveIntensity: 0.45, fog: false }))); const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.25, r * 0.3), this.gold); cap.position.y = r; o.add(cap); o.position.set(-380 + i * 95 + rnd(-20, 20), rnd(55, 150), -rnd(90, 230)); o.userData.y = o.position.y; o.userData.p = rnd(0, 6); s.add(o); this.orbs.push(o); }
    // snow
    const SN = this.SN = 3200, sp = this.snowPos = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) sp.set([rnd(-160, 160), rnd(GROUND, 70), rnd(-90, 100)], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const dot = canvasTex(32, 32, (c) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.55, map: dot, transparent: true, depthWrite: false, opacity: 0.9 })); this.snow.frustumCulled = false; s.add(this.snow);
    // fireworks pool
    const FN = this.FN = 1200; this.fwP = new Float32Array(FN * 3).fill(-9999); this.fwC = new Float32Array(FN * 3); this.fwV = new Float32Array(FN * 3); this.fwL = new Float32Array(FN); this.fwB = new Float32Array(FN * 3); this.fwI = 0; this.fwNext = 0;
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(this.fwP, 3)); fg.setAttribute('color', new THREE.BufferAttribute(this.fwC, 3));
    this.fw = new THREE.Points(fg, new THREE.PointsMaterial({ size: 5, map: dot, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending, fog: false })); this.fw.frustumCulled = false; s.add(this.fw);
  }

  _station() {
    const mk = () => {
      const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.85 }), steel = new THREE.MeshStandardMaterial({ color: 0x2d3340, metalness: 0.6, roughness: 0.5 });
      const L = 118;
      for (const z of [-3.35, 3.35]) { const d = new THREE.Mesh(new THREE.BoxGeometry(L, 0.3, 3.4), wood); d.position.set(0, 0.95, z); g.add(d); const edge = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: 0xffd400, emissive: 0x665500 })); edge.position.set(0, 1.12, z - Math.sign(z) * 1.42); g.add(edge); for (let x = -L / 2 + 4; x < L / 2; x += 14) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8.6, 0.4), steel); c.position.set(x, -3.3, z + Math.sign(z) * 1.2); g.add(c); } }
      // canopy + back wall on the far side only, so the camera always sees the train
      const roof = new THREE.Mesh(new THREE.BoxGeometry(L - 8, 0.2, 4.2), new THREE.MeshStandardMaterial({ color: 0x8a0f1e, metalness: 0.4, roughness: 0.4 })); roof.position.set(0, 4.9, -3.6); roof.rotation.x = 0.08; g.add(roof);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(L - 8, 2.6, 0.15), new THREE.MeshStandardMaterial({ color: 0x1c2a22, roughness: 0.8 })); wall.position.set(0, 2.4, -5); g.add(wall);
      for (let x = -L / 2 + 6; x < L / 2 - 4; x += 9) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.8, 8), steel); p.position.set(x, 3, -2.2); g.add(p); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.2, 2.6, 1.4), toneMapped: false })); lamp.position.set(x, 4.55, -3); g.add(lamp); }
      const railG = new THREE.BoxGeometry(L, 0.08, 0.08); for (const y of [1.6, 2.15]) { const r = new THREE.Mesh(railG, steel); r.position.set(0, y, 4.95); g.add(r); }
      g.userData.signMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); g.userData.signMat.toneMapped = false;
      for (const x of [-42, -14, 14, 42]) { const sgn = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.4), g.userData.signMat); sgn.position.set(x, 2.75, -4.9); g.add(sgn); }
      for (const x of [-50, 50]) { const sgn = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.8), g.userData.signMat); sgn.position.set(x, 3.6, 4.95); g.add(sgn); const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.6, 0.15), steel); p.position.set(x, 2.3, 5); g.add(p); }
      // the crowd (far platform), in their best hats
      const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.24, 0.9, 4, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 70), hats = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0xe3001f, emissive: 0x440000 }), 70), m = new THREE.Matrix4();
      for (let i = 0; i < 70; i++) { const x = rnd(-L / 2 + 4, L / 2 - 4), z = -rnd(2.6, 4.6); m.makeTranslation(x, 1.8, z); crowd.setMatrixAt(i, m); crowd.setColorAt(i, new THREE.Color().setHSL(Math.random(), 0.7, 0.5)); m.makeTranslation(x, 2.75, z); hats.setMatrixAt(i, m); }
      g.add(crowd, hats); for (let x = -L / 2, k = 0; x <= L / 2; x += 0.5, k++) this._stationBulbs.push([g, x, 4.75 - Math.abs(Math.sin(k * 0.21)) * 0.5, -1.55, k % 6]);
      g.visible = false; this.scene.add(g); return g;
    };
    this._stationBulbs = []; this.stAhead = mk(); this.stBehind = mk();
    // garland bulbs under each canopy, as child instanced meshes
    for (const g of [this.stAhead, this.stBehind]) { const list = this._stationBulbs.filter(b => b[0] === g), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), list.length), m = new THREE.Matrix4(); list.forEach((b, i) => { m.makeTranslation(b[1], b[2], b[3]); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color().setRGB(...BULB[b[4]])); }); g.add(im); }
  }
  _setSign(g, name, line) {
    if (g.userData.name === name) return; g.userData.name = name;
    const old = g.userData.signMat.map; g.userData.signMat.map = signTexture(name || '—', this.colors[line] || '#c60c30'); g.userData.signMat.needsUpdate = true; if (old) old.dispose();
  }

  // sample: live estimate from the tracker (speed m/s, distNext m, stationAhead, at, line)
  update(dt, sample, now) {
    const t = this.t += dt, target = sample ? sample.speed * (sample.warp || 1) : 0;
    this.speed += (target - this.speed) * (1 - Math.exp(-dt * 3)); const v = this.speed; this.odo += v * dt;
    // stations at their true distance
    if (sample && sample.stationAhead) {
      if (this.aheadName && this.aheadName !== sample.stationAhead && this.stAhead.visible) { // we just left a platform: hand it to "behind"
        const tmp = this.stBehind; this.stBehind = this.stAhead; this.stAhead = tmp;         this.behindOdo = this.odo + this.stBehind.position.x;
      }
      this.aheadName = sample.stationAhead; this._setSign(this.stAhead, sample.stationAhead, sample.line);
      const want = sample.distNext, cur = this.stAhead.visible ? this.stAhead.position.x : want;
      this.stAhead.position.x = Math.abs(want - cur) > 60 ? want : cur + (want - cur) * (1 - Math.exp(-dt * 4)); this.stAhead.visible = want < 520;
    } else this.stAhead.visible = false;
    if (this.behindOdo != null) { const x = this.behindOdo - this.odo; this.stBehind.position.x = x; this.stBehind.visible = x > -520; if (x < -520) this.behindOdo = null; } else if (this.stBehind !== this.stAhead) this.stBehind.visible = false;
    // scroll the world
    const off = this.odo, mod = (a, n) => ((a % n) + n) % n;
    this.ties.position.x = -mod(off, 0.6); this.bents.position.x = -mod(off, 15); this.lamps.position.x = -mod(off, 30); this.roadTex.offset.x = mod(off / 12, 1);
    for (const b of this.bld) { b.mat.elements[12] = mod(b.x0 - off + WRAP, WRAP * 2) - WRAP; b.mesh.setMatrixAt(b.i, b.mat); }
    for (const m of (this.bldMeshes ||= [...new Set(this.bld.map(b => b.mesh))])) m.instanceMatrix.needsUpdate = true;
    for (const w of this.wrapItems) w.o.position.x = mod(w.x0 - off * 0.85 + 560, 1120) - 560;
    const cm = new THREE.Matrix4(); this.cars.forEach((c, i) => { c.x += (c.v - v) * dt; c.x = mod(c.x + WRAP, WRAP * 2) - WRAP; cm.makeTranslation(c.x, GROUND + 0.7, c.z); this.carMesh.setMatrixAt(i, cm); }); this.carMesh.instanceMatrix.needsUpdate = true;
    for (const w of this.wheels) w.rotation.z -= v * dt / 0.4;
    // lights: chase + twinkle
    const col = new THREE.Color(), bm = this.bulbMesh, chase = Math.floor(t * 9);
    for (let i = 0, n = this.bulbs.length; i < n; i++) { const b = this.bulbs[i], k = BULB[(b[3] + (chase >> 3)) % 6], tw = 0.35 + 0.65 * (((i + chase) % 4 === 0) ? 1 : 0.45 + 0.4 * Math.sin(t * 5 + b[4])); col.setRGB(k[0] * tw, k[1] * tw, k[2] * tw); bm.setColorAt(i, col); }
    bm.instanceColor.needsUpdate = true;
    for (const s of this.spinners) s.rotation.y += dt * 2.4;
    this.halos.forEach((h, i) => { const p = mod(t * 22 + i * 28, 112); h.position.x = -56 + p; const sc = 0.85 + 0.2 * Math.sin(t * 3 + i); h.scale.setScalar(sc); });
    if (this.waveArm) this.waveArm.rotation.set(-0.5 + Math.sin(t * 7) * 0.5, 0, -2.6);
    this.santa.position.y = 0.9 + Math.abs(Math.sin(t * 3.5)) * 0.04; this.deer.forEach((d, i) => { d.position.y = 1.24 + Math.abs(Math.sin(t * 6 + i)) * (0.03 + Math.min(0.12, v * 0.01)); d.rotation.z = Math.sin(t * 6 + i) * 0.04; });
    this.wheelRim.rotation.z += dt * 0.25; this.beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.5 + i * 1.7) * 0.6; b.rotation.x = Math.cos(t * 0.37 + i) * 0.35; });
    this.orbs.forEach(o => { o.position.y = o.userData.y + Math.sin(t * 0.6 + o.userData.p) * 6; o.rotation.y += dt * 0.3; });
    // snow
    const sp = this.snowPos; for (let i = 0; i < this.SN; i++) { const j = i * 3; sp[j] -= (v + 2.5 + (i % 5)) * dt; sp[j + 1] -= (2 + (i % 4) * 0.7) * dt; sp[j + 2] += Math.sin(t + i) * dt * 0.8; if (sp[j] < -160) sp[j] += 320; if (sp[j + 1] < GROUND) sp[j + 1] = 70; } this.snow.geometry.attributes.position.needsUpdate = true;
    // fireworks
    if (t > this.fwNext) { this.fwNext = t + rnd(0.25, 0.9); const o = [rnd(-320, 320), rnd(70, 190), -rnd(120, 420)], c = pick(BULB), n = 90, sp2 = rnd(22, 46); for (let k = 0; k < n; k++) { const i = this.fwI = (this.fwI + 1) % this.FN, a = rnd(0, 6.28), e = Math.acos(rnd(-1, 1)), sv = sp2 * rnd(0.75, 1); this.fwP.set(o, i * 3); this.fwV.set([Math.sin(e) * Math.cos(a) * sv, Math.cos(e) * sv, Math.sin(e) * Math.sin(a) * sv], i * 3); this.fwB.set(c, i * 3); this.fwL[i] = rnd(1.2, 2); } }
    for (let i = 0; i < this.FN; i++) { if (this.fwL[i] <= 0) continue; const j = i * 3; this.fwL[i] -= dt; const l = Math.max(0, this.fwL[i]) / 2, dr = Math.exp(-dt * 1.4); for (let a = 0; a < 3; a++) { this.fwV[j + a] *= dr; this.fwP[j + a] += this.fwV[j + a] * dt; this.fwC[j + a] = this.fwB[j + a] * l * 0.6; } this.fwV[j + 1] -= 9 * dt; if (this.fwL[i] <= 0) this.fwP[j + 1] = -9999; }
    this.fw.geometry.attributes.position.needsUpdate = true; this.fw.geometry.attributes.color.needsUpdate = true;
    // camera: slow cinematic drift unless someone grabbed it recently
    if (now - this.userT > 7000) {
      const az = Math.sin(t * 0.085) * 0.8 + Math.sin(t * 0.031) * 0.15, pol = 1.4 + Math.sin(t * 0.06) * 0.13, wide = this.camera.aspect < 1.3 ? 1.25 : 1, dist = (44 + Math.sin(t * 0.047) * 16) * wide;
      const tx = Math.sin(t * 0.04) * 12, want = new THREE.Vector3(tx + Math.sin(az) * Math.sin(pol) * dist, 3 + Math.cos(pol) * dist, Math.cos(az) * Math.sin(pol) * dist);
      const k = now - this.userT < 12000 ? 0.02 : 1; this.camera.position.lerp(want, k); this.controls.target.lerp(new THREE.Vector3(tx, 3, 0), k);
    }
    this.controls.update();
    // fluid streaks peeling off the train, in screen space
    const f = this.fluid;
    if (f.ok) {
      const P = new THREE.Vector3(), Q = new THREE.Vector3(), pow = 0.24 + Math.min(0.5, v / 22), pal = [0, 3, 1, 2][Math.floor(t * 1.3) % 4];
      const emit = (x, y, z, ci, rad, lift) => { P.set(x, y, z).project(this.camera); Q.set(x - 8, y + lift, z).project(this.camera); if (P.z > 1 || Math.abs(P.x) > 1.15 || Math.abs(P.y) > 1.15) return; let dx = Q.x - P.x, dy = Q.y - P.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; f.splat(P.x * 0.5 + 0.5, P.y * 0.5 + 0.5, dx * pow + rnd(-0.03, 0.03), dy * pow + (v < 1 ? 0.07 : 0) + rnd(-0.03, 0.03), XMAS[ci % XMAS.length].map(q => q * rad[1]), rad[0]); };
      emit(carX(NCARS - 1) - CL / 2 - 1, 3.4, 0, pal, [0.0008, 0.2], 0.5); emit(carX(NCARS - 1) - CL / 2 - 1, 1.3, 0, pal, [0.0006, 0.18], -0.3);
      for (let i = 0; i < NCARS; i++) emit(carX(i) - CL / 2, i === FLAT ? 3.2 : 4.3, i % 2 ? 1.2 : -1.2, pal, [0.00024, 0.3], 1.2 + Math.sin(t * 3 + i) * 1.5);
      emit(carX(FLAT) - 2, 3.8, 0, pal, [0.00025, 0.32], 3);
      f.step(dt); f.render();
    }
    this.composer.render();
  }
}
