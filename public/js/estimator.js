// Live position estimation.
// CTA reports a train's position only when it crosses a track circuit, plus whole-minute arrival
// predictions for the stops ahead. Between reports we dead-reckon: snap the last fix onto the real
// track geometry, then drive the train along the rails so it reaches each upcoming platform at its
// predicted time (ease out of one station, ease into the next, dwell, repeat). When a fresh fix
// disagrees with the estimate, the error is bled off over a few seconds instead of teleporting.
import { toXY, toLL } from './geo.js';

const DWELL = 20000;      // ms a train sits at a platform
const VMAX = 24.5;        // m/s ≈ 55 mph, the 'L' speed limit
const BLEND = 2500;       // ms time-constant for correcting toward a new fix

const smooth = u => u * u * (3 - 2 * u);
const easeOut = u => 1 - Math.pow(1 - u, 1.7);

export class TrainTrack {
  constructor(net, run) { this.net = net; this.run = run; this.segs = []; this.heading = 0; this.off = null; this.lastSeen = 0; }

  update(obs, now) {
    const line = this.net.lines[obs.line]; if (!line) return;
    const prev = this.segs.length ? this._raw(now) : null;
    const shown = prev ? this._shown(prev, now) : null;
    const [fx, fy] = toXY(obs.lat, obs.lng);
    const moved = !this.fix || Math.hypot(fx - this.fix.x, fy - this.fix.y) > 12;
    if (moved) { this.fix = { x: fx, y: fy, t: now }; }
    this.obs = obs; this.line = line; this.lastSeen = now;
    if (!prev) this.heading = obs.dir || 0;

    // Start from the fresh fix; if CTA hasn't moved the fix, keep the progress we've dead-reckoned.
    let cur = moved || !prev ? { x: fx, y: fy } : { x: prev.x, y: prev.y };
    let t = now; const segs = []; const stops = [];
    for (const pr of obs.preds) {
      const st = line.byId.get(pr.id); if (!st || pr.min == null) continue;
      const straight = Math.hypot(st.x - cur.x, st.y - cur.y);
      const geo = this._route(line, cur, st, straight);
      const dist = geo ? Math.abs(geo.s1 - geo.s0) : straight;
      const first = segs.length === 0;
      let arrive = obs.fetchedAt + Math.max(pr.min * 60000, first ? 20000 : 0);
      if (first && dist < 45) arrive = now;                         // already on the platform
      arrive = Math.max(arrive, t + (dist / VMAX) * 1000 * 1.25);   // never faster than the speed limit
      if (arrive > t) segs.push({ t0: t, t1: arrive, ...(geo ? { path: geo.path, s0: geo.s0, s1: geo.s1 } : { x0: cur.x, y0: cur.y, x1: st.x, y1: st.y }), dist, to: st, ease: first ? easeOut : smooth });
      segs.push({ t0: arrive, t1: arrive + DWELL, dwell: st, x0: st.x, y0: st.y });
      stops.push({ st, arrive });
      t = arrive + DWELL; cur = { x: st.x, y: st.y };
    }
    if (!segs.length) segs.push({ t0: now, t1: now + 1, dwell: null, x0: cur.x, y0: cur.y });
    this.segs = segs; this.stops = stops;
    if (shown) { const r = this._raw(now); this.off = { x: shown.x - r.x, y: shown.y - r.y, t: now }; if (Math.hypot(this.off.x, this.off.y) > 2500) this.off = null; }
  }

  // Track geometry from a point to a station: the path where both snap, shortest way along it.
  _route(line, a, st, straight) {
    let best = null;
    for (const P of line.paths) {
      const A = P.snap(a.x, a.y, 170), B = P.snap(st.x, st.y, 220);
      for (const ca of A) for (const cb of B) {
        const d = Math.abs(cb.s - ca.s) + ca.d + cb.d;
        if (!best || d < best.d) best = { d, path: P, s0: ca.s, s1: cb.s };
      }
    }
    // A wildly longer rail distance means the shape doubles back (Loop closures) — go direct instead.
    if (best && Math.abs(best.s1 - best.s0) > straight * 2.2 + 400) return null;
    return best;
  }

  _raw(t) {
    const segs = this.segs; let g = segs[segs.length - 1];
    for (const s of segs) if (t < s.t1) { g = s; break; }
    if (g.dwell !== undefined) return { x: g.x0, y: g.y0, seg: g, u: 1 };
    const u = Math.max(0, Math.min(1, (t - g.t0) / (g.t1 - g.t0))), e = g.ease(u);
    if (g.path) { const q = g.path.at(g.s0 + (g.s1 - g.s0) * e); return { x: q.x, y: q.y, seg: g, u: e }; }
    return { x: g.x0 + (g.x1 - g.x0) * e, y: g.y0 + (g.y1 - g.y0) * e, seg: g, u: e };
  }
  _shown(r, t) {
    if (!this.off) return { x: r.x, y: r.y };
    const k = Math.exp(-(t - this.off.t) / BLEND);
    return { x: r.x + this.off.x * k, y: r.y + this.off.y * k };
  }

  sample(now) {
    if (!this.segs.length) return null;
    const r = this._raw(now), p = this._shown(r, now);
    const a = this._raw(now - 400), b = this._raw(now + 400);
    const vx = (b.x - a.x) / 0.8, vy = (b.y - a.y) / 0.8, speed = Math.hypot(vx, vy);
    if (speed > 0.4) this.heading = Math.atan2(vy, vx);
    const g = r.seg; const [lat, lng] = toLL(p.x, p.y);
    const upcoming = (this.stops || []).filter(s => s.arrive + DWELL > now).map(s => ({ name: s.st.name, id: s.st.id, eta: Math.max(0, (s.arrive - now) / 1000) }));
    const atStation = g.dwell ? g.dwell : null;
    const distNext = atStation ? 0 : g.to ? g.dist * (1 - r.u) : 0;
    return {
      x: p.x, y: p.y, lat, lng, heading: this.heading, speed, line: this.obs.line, run: this.run, dest: this.obs.dest,
      status: atStation ? 'AT' : distNext < 260 ? 'ARRIVING' : 'EN ROUTE',
      at: atStation ? atStation.name : null,
      next: atStation ? (upcoming[1] || upcoming[0] || null) : (upcoming[0] || null),
      stationAhead: atStation ? atStation.name : g.to ? g.to.name : null, distNext,
      stops: upcoming, fixAge: (now - this.fix.t) / 1000, seenAge: (now - this.lastSeen) / 1000, sched: this.obs.sched,
    };
  }
}

// A stand-in run for when the Holiday Train is in the barn: a simulated train shuttling
// along a real line's geometry, calling at every real station. Same sample() shape as TrainTrack.
export class SimTrain {
  constructor(net, lineKey, warp = 8) {
    this.line = net.lines[lineKey]; this.path = this.line.paths[0]; this.warp = warp; this.t0 = performance.now(); this.simClock = 0; this.lastNow = null;
    const sts = this.line.pathStations[0];
    this.legs = []; let t = 0;
    const add = (a, b) => { const d = Math.abs(b.s - a.s), dur = Math.max(35, d / 13.5 + 18); this.legs.push({ t0: t, t1: t + dur, a, b, d }); t += dur; this.legs.push({ t0: t, t1: t + 20, dwell: b }); t += 20; };
    for (let i = 0; i < sts.length - 1; i++) add(sts[i], sts[i + 1]);
    for (let i = sts.length - 1; i > 0; i--) add(sts[i], sts[i - 1]);
    this.total = t; this.heading = 0; this.first = sts[0]; this.last = sts[sts.length - 1];
  }
  _pos(T) {
    T = ((T % this.total) + this.total) % this.total;
    const i = this.legs.findIndex(l => T < l.t1), g = this.legs[i];
    if (g.dwell) { const q = this.path.at(g.dwell.s); return { x: q.x, y: q.y, g, i, u: 1, T }; }
    const u = smooth((T - g.t0) / (g.t1 - g.t0)), q = this.path.at(g.a.s + (g.b.s - g.a.s) * u);
    return { x: q.x, y: q.y, g, i, u, T };
  }
  sample(now) {
    if (this.lastNow != null) this.simClock += (now - this.lastNow) / 1000 * this.warp;
    this.lastNow = now;
    const T = this.simClock, r = this._pos(T), a = this._pos(T - 0.5), b = this._pos(T + 0.5);
    const vx = b.x - a.x, vy = b.y - a.y, speed = Math.hypot(vx, vy);
    if (speed > 0.3) this.heading = Math.atan2(vy, vx);
    const stops = [];
    for (let k = 0; k < this.legs.length && stops.length < 8; k++) {
      const g = this.legs[(r.i + k) % this.legs.length];
      const base = (r.i + k) >= this.legs.length ? this.total : 0;
      if (!g.dwell) stops.push({ name: g.b.st.name, id: g.b.st.id, eta: Math.max(0, (g.t1 + base - r.T) / this.warp) });
      else if (k === 0) stops.push({ name: g.dwell.st.name, id: g.dwell.st.id, eta: 0 });
    }
    const at = r.g.dwell ? r.g.dwell.st.name : null, distNext = at ? 0 : r.g.d * (1 - r.u);
    const [lat, lng] = toLL(r.x, r.y);
    const headingTo = r.i < this.legs.length / 2 ? this.last : this.first;
    return {
      x: r.x, y: r.y, lat, lng, heading: this.heading, speed, line: this.line.key, run: '1225', dest: headingTo.st.name,
      status: at ? 'AT' : distNext < 260 ? 'ARRIVING' : 'EN ROUTE', at,
      next: at ? (stops[1] || stops[0]) : stops[0], stationAhead: at || r.g.b.st.name, distNext, stops, fixAge: 0, seenAge: 0, sim: true, warp: this.warp,
    };
  }
}
