// The Chicago map: three stacked canvases — base (lake, grid, 'L' lines, stations),
// fluid (Navier–Stokes streaks), top (every live train + the Holiday Train beacon).
import { toXY } from './geo.js';
import { FluidSim, XMAS } from './fluid.js';

const SHORE = [[42.12, -87.73], [42.077, -87.683], [42.058, -87.67], [42.03, -87.667], [42.019, -87.663], [42.0, -87.655], [41.985, -87.653], [41.977, -87.648], [41.963, -87.632], [41.942, -87.636], [41.926, -87.63], [41.914, -87.622], [41.903, -87.622], [41.893, -87.613], [41.8925, -87.598], [41.8905, -87.598], [41.89, -87.613], [41.88, -87.615], [41.866, -87.607], [41.856, -87.608], [41.851, -87.611], [41.838, -87.605], [41.822, -87.598], [41.81, -87.59], [41.796, -87.576], [41.791, -87.578], [41.781, -87.572], [41.768, -87.561], [41.757, -87.548], [41.735, -87.527], [41.69, -87.52]].map(([a, b]) => toXY(a, b));
const LANDMARKS = [['🎡', 'NAVY PIER', 41.8917, -87.6043], ['⚾', 'WRIGLEY', 41.9484, -87.6553], ['✈️', "O'HARE", 41.9777, -87.9048], ['🛬', 'MIDWAY', 41.7868, -87.7522], ['🎄', 'THE BIG TREE', 41.8826, -87.6233], ['🏙️', 'WILLIS', 41.8789, -87.6359], ['🦖', 'SUE', 41.8663, -87.617], ['🦁', 'ZOO', 41.9211, -87.634], ['🧦', 'SOX', 41.83, -87.6338], ['🎓', 'N.U.', 42.056, -87.675], ['🔬', 'MSI', 41.7906, -87.5831], ['🏒', 'UNITED CTR', 41.8807, -87.6742], ['🌭', 'NO KETCHUP ZONE', 41.905, -87.72], ['🍕', 'DEEP DISH BELT', 41.86, -87.79], ['⛄', 'SNOWMAN RESERVE', 42.03, -87.82], ['🦌', 'REINDEER PARKING', 41.76, -87.68]]
  .map(([e, n, a, b]) => ({ e, n, p: toXY(a, b) }));
const STREETS = [['MADISON', 0, 'h'], ['STATE', 0, 'v'], ['NORTH AVE', 3218, 'h'], ['BELMONT', 6437, 'h'], ['LAWRENCE', 9656, 'h'], ['ROOSEVELT', -1609, 'h'], ['CERMAK', -3540, 'h'], ['63RD', -10137, 'h'], ['95TH', -15286, 'h'], ['WESTERN', -4828, 'v'], ['PULASKI', -6437, 'v'], ['CICERO', -8046, 'v'], ['HARLEM', -14484, 'v'], ['ASHLAND', -3218, 'v'], ['HALSTED', -1609, 'v']];
const CITY = { x: -8200, y: 1700, w: 36500, h: 42500 };

export class MapView {
  constructor(root, net) {
    this.root = root; this.net = net;
    this.base = root.querySelector('.map-base'); this.top = root.querySelector('.map-top'); this.fluidCanvas = root.querySelector('.map-fluid');
    this.fluid = new FluidSim(this.fluidCanvas, { simRes: 128, dyeRes: 640, curl: 32, dyeDiss: 1.1, velDiss: 0.45, gain: 1.9, cut: 0.07 });
    this.view = { x: CITY.x, y: CITY.y, s: 0.02 }; this.mode = 'city'; this.hero = null; this.others = []; this.trail = []; this.trailT = 0; this.hue = 0;
    this._events(); this.resize();
    new ResizeObserver(() => this.resize()).observe(root);
  }
  resize() {
    const r = this.root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(50, r.width); this.H = Math.max(50, r.height); this.dpr = dpr;
    for (const c of [this.base, this.top]) { c.width = this.W * dpr; c.height = this.H * dpr; }
    this.fluid.resize();
  }
  setMode(m) { this.mode = m; this.root.dataset.mode = m; this.onMode && this.onMode(m); }
  _events() {
    const el = this.top; let drag = null, last = null;
    el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointerup', () => { drag = null; });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      if (drag) { this.view.x -= (e.clientX - drag.x) / this.view.s; this.view.y += (e.clientY - drag.y) / this.view.s; drag = { x: e.clientX, y: e.clientY }; if (this.mode !== 'free') this.setMode('free'); }
      if (last) { const dx = (px - last.x) / this.W, dy = -(py - last.y) / this.H; if (Math.abs(dx) + Math.abs(dy) > 0.001) this.fluid.splat(px / this.W, 1 - py / this.H, dx * 14, dy * 14, XMAS[(Math.random() * XMAS.length) | 0].map(c => c * 0.35), 0.0012); }
      last = { x: px, y: py };
    });
    el.addEventListener('pointerleave', () => { last = null; });
    el.addEventListener('wheel', e => {
      e.preventDefault(); const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      const [wx, wy] = this.unproject(px, py), k = Math.exp(-e.deltaY * 0.0015);
      this.view.s = Math.max(0.008, Math.min(1.2, this.view.s * k));
      this.view.x = wx - (px - this.W / 2) / this.view.s; this.view.y = wy + (py - this.H / 2) / this.view.s;
      if (this.mode !== 'free') this.setMode('free');
    }, { passive: false });
  }
  project(x, y) { return [this.W / 2 + (x - this.view.x) * this.view.s, this.H / 2 - (y - this.view.y) * this.view.s]; }
  unproject(px, py) { return [this.view.x + (px - this.W / 2) / this.view.s, this.view.y - (py - this.H / 2) / this.view.s]; }

  frame(now, dt, hero, others, info) {
    this.hero = hero; this.others = others; this.info = info || {};
    // camera
    const v = this.view, k = 1 - Math.exp(-dt * 2.2);
    if (this.mode === 'city') { const s = Math.min(this.W / CITY.w, this.H / CITY.h); v.x += (CITY.x - v.x) * k; v.y += (CITY.y - v.y) * k; v.s += (s - v.s) * k; }
    else if (this.mode === 'chase' && hero) { const s = Math.min(this.W, this.H) / 5200; v.x += (hero.x - v.x) * k; v.y += (hero.y - v.y) * k; v.s += (s - v.s) * k; }
    this._base(now); this._fluid(now, dt); this._top(now);
  }

  _fluid(now, dt) {
    const f = this.fluid; if (!f.ok) return;
    const h = this.hero; this.hue += dt;
    if (h) {
      const [sx, sy] = this.project(h.x, h.y), u = sx / this.W, w = 1 - sy / this.H;
      if (u > -0.1 && u < 1.1 && w > -0.1 && w < 1.1) {
        const bx = -Math.cos(h.heading), by = -Math.sin(h.heading), asp = this.W / this.H;
        const power = 0.16 + Math.min(0.5, h.speed / 40);
        // main plume: three jets fanned behind the train, cycling the palette
        for (let i = -1; i <= 1; i++) {
          const a = i * 0.42 + Math.sin(now / 370 + i) * 0.25, c = Math.cos(a), s = Math.sin(a);
          const dx = (bx * c - by * s) * power / asp, dy = (bx * s + by * c) * power;
          const col = XMAS[[0, 3, 1, 2][Math.floor(this.hue * 1.3) % 4]].map(q => q * 0.32);
          f.splat(u + bx * 0.012 / asp, w + by * 0.012, dx, dy, col, 0.00014);
        }
        if (Math.random() < 0.3) f.splat(u, w, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, [0.3, 0.25, 0.1], 0.0001);
      }
      // comet tail: re-ink places the train has recently been, flowing back along its wake
      this.trailT += dt; if (this.trailT > 0.3) { this.trailT = 0; this.trail.push([h.x, h.y, h.heading]); if (this.trail.length > 260) this.trail.shift(); }
      for (let n = 0; n < 2 && this.trail.length > 4; n++) {
        const t = this.trail[(Math.random() * this.trail.length) | 0], [tx, ty] = this.project(t[0], t[1]);
        f.splat(tx / this.W, 1 - ty / this.H, -Math.cos(t[2]) * 0.05, -Math.sin(t[2]) * 0.05, XMAS[(Math.random() * 3) | 0].map(q => q * 0.25), 0.00006);
      }
    }
    // every other live train leaves a wisp in its line colour
    for (let n = 0; n < 5 && this.others.length; n++) {
      const o = this.others[(Math.random() * this.others.length) | 0], [sx, sy] = this.project(o.x, o.y);
      if (sx < 0 || sy < 0 || sx > this.W || sy > this.H) continue;
      f.splat(sx / this.W, 1 - sy / this.H, -Math.cos(o.heading) * 0.06, -Math.sin(o.heading) * 0.06, o.rgb.map(q => q * 0.35), 0.00005);
    }
    f.step(dt); f.render();
  }

  _base(now) {
    const c = this.base.getContext('2d'), { W, H, dpr } = this, v = this.view; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = c.createRadialGradient(W * 0.45, H * 0.5, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    g.addColorStop(0, '#0d3b24'); g.addColorStop(0.5, '#0a1f2e'); g.addColorStop(1, '#16051f'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the lake
    c.beginPath(); SHORE.forEach(([x, y], i) => { const [px, py] = this.project(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); });
    const [ex] = this.project(60000, 0); c.lineTo(ex, this.project(0, SHORE[SHORE.length - 1][1])[1]); c.lineTo(ex, this.project(0, SHORE[0][1])[1]); c.closePath();
    const lg = c.createLinearGradient(0, 0, W, H); lg.addColorStop(0, '#023e6b'); lg.addColorStop(0.5, '#0b6fa8'); lg.addColorStop(1, '#2a0d6e'); c.fillStyle = lg; c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(160,230,255,.22)'; c.lineWidth = 1;
    for (let i = 0; i < 46; i++) { const yy = (i * 23 + (now / 60) % 23); c.beginPath(); for (let x = 0; x <= W; x += 14) c.lineTo(x, yy + Math.sin(x / 26 + i + now / 900) * 3); c.stroke(); }
    c.restore(); c.strokeStyle = '#bff3ff'; c.lineWidth = 2; c.shadowColor = '#6fe8ff'; c.shadowBlur = 12;
    c.beginPath(); SHORE.forEach(([x, y], i) => { const [px, py] = this.project(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); c.shadowBlur = 0;
    const [lkx, lky] = this.project(5200, 6200); c.save(); c.translate(lkx, lky); c.rotate(Math.PI / 2.3); c.textAlign = 'center';
    c.font = `${Math.max(11, 900 * v.s)}px Bungee, sans-serif`; c.fillStyle = 'rgba(210,245,255,.5)'; c.fillText('LAKE MICHIGAN', 0, 0);
    c.font = `${Math.max(7, 380 * v.s)}px Orbitron, sans-serif`; c.fillText('★ FROZEN SOLID BY ORDER OF SANTA ★', 0, Math.max(12, 620 * v.s)); c.restore();
    // Chicago's half-mile street grid, in alternating tinsel
    const [x0, y1] = this.unproject(0, 0), [x1, y0] = this.unproject(W, H), step = 804.67; c.lineWidth = 1;
    for (let gx = Math.floor(x0 / step) * step, i = 0; gx < Math.min(x1, 3500); gx += step, i++) { const [px] = this.project(gx, 0); c.strokeStyle = Math.round(gx / step) % 2 ? 'rgba(255,60,60,.13)' : 'rgba(80,255,140,.16)'; c.beginPath(); c.moveTo(px, 0); c.lineTo(px, H); c.stroke(); }
    for (let gy = Math.floor(y0 / step) * step; gy < y1; gy += step) { const [, py] = this.project(0, gy); c.strokeStyle = Math.round(gy / step) % 2 ? 'rgba(255,215,0,.12)' : 'rgba(80,255,140,.14)'; c.beginPath(); c.moveTo(0, py); c.lineTo(this.project(3500, 0)[0], py); c.stroke(); }
    c.font = '9px Orbitron, sans-serif'; c.fillStyle = 'rgba(255,230,150,.55)'; c.textAlign = 'left';
    for (const [name, off, dir] of STREETS) { if (dir === 'h') { const [, py] = this.project(0, off); if (py > 8 && py < H - 4) c.fillText(name, 5, py - 2); } else { const [px] = this.project(off, 0); if (px > 30 && px < W - 30) { c.save(); c.translate(px + 3, H - 6); c.rotate(-Math.PI / 2); c.fillText(name, 0, 0); c.restore(); } } }
    // landmarks
    c.textAlign = 'center';
    for (const l of LANDMARKS) { const [px, py] = this.project(l.p[0], l.p[1]); if (px < -30 || py < -30 || px > W + 30 || py > H + 30) continue; c.font = `${Math.max(15, Math.min(34, 700 * v.s))}px serif`; c.fillText(l.e, px, py); c.font = '700 8px Orbitron, sans-serif'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(l.n, px, py + 11); }
    // the 'L'
    const heroLine = this.hero && this.hero.line; c.lineJoin = 'round'; c.lineCap = 'round';
    const lw = Math.max(2.2, Math.min(9, 110 * v.s));
    for (const pass of [0, 1, 2]) for (const key of Object.keys(this.net.lines)) {
      const L = this.net.lines[key], isHero = key === heroLine;
      for (const P of L.parts) {
        c.beginPath(); P.p.forEach(([x, y], i) => { const [px, py] = this.project(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); });
        if (pass === 0) { c.strokeStyle = L.color; c.globalAlpha = isHero ? 0.55 : 0.3; c.lineWidth = lw * (isHero ? 4.5 : 3); c.shadowColor = L.color; c.shadowBlur = 18; c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1; }
        else if (pass === 1) { c.strokeStyle = key === 'T' ? '#a8642f' : L.color; c.lineWidth = lw; c.stroke(); }
        else if (isHero) { c.strokeStyle = '#fff'; c.lineWidth = lw * 0.55; c.setLineDash([lw * 1.6, lw * 1.6]); c.lineDashOffset = -now / 40; c.stroke(); c.strokeStyle = '#ff1a2e'; c.lineDashOffset = -now / 40 + lw * 1.6; c.stroke(); c.setLineDash([]); }
      }
    }
    // stations
    const showAll = v.s > 0.085, showHero = v.s > 0.03, nextName = this.hero && this.hero.stationAhead;
    for (const key of Object.keys(this.net.lines)) {
      const L = this.net.lines[key], isHero = key === heroLine, ps = L.pathStations[0];
      for (const st of L.stations) {
        const [px, py] = this.project(st.x, st.y); if (px < -40 || py < -20 || px > W + 40 || py > H + 20) continue;
        const r = Math.max(1.8, Math.min(7, 70 * v.s)) * (isHero ? 1.35 : 1);
        c.beginPath(); c.arc(px, py, r, 0, 7); c.fillStyle = isHero ? '#fff7c2' : '#fff'; c.fill(); c.lineWidth = Math.max(1, r * 0.4); c.strokeStyle = isHero ? '#ff0033' : '#111'; c.stroke();
        const terminus = ps.length && (st === ps[0].st || st === ps[ps.length - 1].st);
        if (showAll || (isHero && showHero) || (terminus && v.s > 0.014)) {
          c.font = `${isHero ? 700 : 400} ${isHero ? 11 : 9}px ${isHero ? 'Bungee' : 'Orbitron'}, sans-serif`; c.textAlign = 'left';
          c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(st.name, px + r + 4, py + 3); c.fillStyle = isHero ? '#ffe45c' : 'rgba(255,255,255,.85)'; c.fillText(st.name, px + r + 4, py + 3);
        }
        if (isHero && st.name === nextName) { const pr = r + 5 + (now / 90) % 14; c.beginPath(); c.arc(px, py, pr, 0, 7); c.strokeStyle = `rgba(255,228,92,${1 - ((now / 90) % 14) / 14})`; c.lineWidth = 2.5; c.stroke(); }
      }
    }
  }

  _top(now) {
    const c = this.top.getContext('2d'), { W, H, dpr } = this, v = this.view; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    // regular trains
    for (const o of this.others) {
      const [px, py] = this.project(o.x, o.y); if (px < -10 || py < -10 || px > W + 10 || py > H + 10) continue;
      const r = Math.max(3, Math.min(8, 90 * v.s)), hx = Math.cos(o.heading), hy = -Math.sin(o.heading);
      c.beginPath(); c.moveTo(px + hx * r * 2.2, py + hy * r * 2.2); c.lineTo(px - hy * r * 0.8, py + hx * r * 0.8); c.lineTo(px + hy * r * 0.8, py - hx * r * 0.8); c.closePath(); c.fillStyle = '#fff'; c.fill();
      c.beginPath(); c.arc(px, py, r, 0, 7); c.fillStyle = o.color; c.shadowColor = o.color; c.shadowBlur = 10; c.fill(); c.shadowBlur = 0; c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke();
      if (v.s > 0.06) { c.font = '700 8px Orbitron, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(o.run, px, py - r - 3); }
    }
    const h = this.hero; if (!h) return;
    const [px, py] = this.project(h.x, h.y), t = now / 1000;
    // crosshair lasers
    c.save(); c.globalCompositeOperation = 'lighter';
    const lz = (x0, y0, x1, y1, col) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, col); g.addColorStop(1, 'transparent'); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    lz(0, py, W, py, 'rgba(255,40,60,.85)'); lz(px, 0, px, H, 'rgba(60,255,120,.85)');
    for (let i = 0; i < 12; i++) { const a = t * 0.5 + i * Math.PI / 6, R = Math.max(W, H); const g = c.createLinearGradient(px, py, px + Math.cos(a) * R * 0.5, py + Math.sin(a) * R * 0.5); g.addColorStop(0, i % 2 ? 'rgba(255,215,0,.5)' : 'rgba(255,255,255,.4)'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.beginPath(); c.moveTo(px, py); c.arc(px, py, R * 0.5, a - 0.035, a + 0.035); c.closePath(); c.fill(); }
    // radar rings
    for (let i = 0; i < 4; i++) { const ph = ((t * 0.6 + i / 4) % 1), r = 14 + ph * 95; c.beginPath(); c.arc(px, py, r, 0, 7); c.strokeStyle = [`rgba(255,40,60,${1 - ph})`, `rgba(60,255,120,${1 - ph})`, `rgba(255,215,0,${1 - ph})`, `rgba(255,255,255,${1 - ph})`][i]; c.lineWidth = 3.5 * (1 - ph) + 0.5; c.stroke(); }
    c.restore();
    // starburst + train glyph
    c.save(); c.translate(px, py); c.rotate(t * 0.8); c.beginPath();
    for (let i = 0; i < 32; i++) { const r = i % 2 ? 15 : 26 + Math.sin(t * 6) * 3, a = i * Math.PI / 16; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); const sg = c.createRadialGradient(0, 0, 2, 0, 0, 28); sg.addColorStop(0, '#fffbe0'); sg.addColorStop(0.55, '#ffd21f'); sg.addColorStop(1, '#ff7a00'); c.fillStyle = sg; c.shadowColor = '#ffd700'; c.shadowBlur = 30; c.fill(); c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = '#c40018'; c.stroke(); c.restore();
    c.save(); c.translate(px, py); c.rotate(-h.heading); c.fillStyle = '#c40018'; c.beginPath(); c.moveTo(38, 0); c.lineTo(24, -8); c.lineTo(24, 8); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.restore();
    c.font = '24px serif'; c.textAlign = 'center'; c.fillText('🚂', px, py + 8); c.font = '15px serif'; c.fillText('🎅', px + 13, py - 9);
    // flag label
    const label = this.info.label || 'HOLIDAY TRAIN', sub = h.at ? `AT ${h.at}` : h.next ? `→ ${h.next.name} ${fmtEta(h.next.eta)}` : '';
    c.font = '14px Bungee, sans-serif'; const w1 = c.measureText(label).width; c.font = '700 10px Orbitron, sans-serif'; const w2 = c.measureText(sub.toUpperCase()).width, bw = Math.max(w1, w2) + 18;
    const flip = px + 44 + bw > W, bx = flip ? px - 44 - bw : px + 44, byy = Math.max(6, Math.min(H - 46, py - 54));
    c.strokeStyle = '#ffd700'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + (flip ? -20 : 20), py - 18); c.lineTo(flip ? bx + bw : bx, byy + 38); c.stroke();
    const fg = c.createLinearGradient(bx, byy, bx, byy + 40); fg.addColorStop(0, '#ff2a3d'); fg.addColorStop(1, '#8a0010'); c.fillStyle = fg; c.shadowColor = '#000'; c.shadowBlur = 10; c.fillRect(bx, byy, bw, 40); c.shadowBlur = 0;
    c.lineWidth = 2.5; c.strokeStyle = '#ffd700'; c.strokeRect(bx, byy, bw, 40); c.setLineDash([4, 4]); c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(bx + 3.5, byy + 3.5, bw - 7, 33); c.setLineDash([]);
    c.textAlign = 'left'; c.font = '14px Bungee, sans-serif'; c.fillStyle = '#ffe45c'; c.fillText(label, bx + 9, byy + 18); c.font = '700 10px Orbitron, sans-serif'; c.fillStyle = '#fff'; c.fillText(sub.toUpperCase(), bx + 9, byy + 32);
  }
}
export function fmtEta(sec) { if (sec == null) return '—'; if (sec < 20) return 'DUE'; const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return `${m}:${String(s).padStart(2, '0')}`; }
