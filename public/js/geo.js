// Geometry for the 'L': a flat local projection (metres from the Loop), track paths you can
// measure along, and the network built from CTA's own route shapes.
const D2R = Math.PI / 180, EARTH = 6371000;
export const ORIGIN = { lat: 41.8819, lng: -87.6278 }; // State/Lake-ish
const KX = Math.cos(ORIGIN.lat * D2R) * D2R * EARTH, KY = D2R * EARTH;
export const toXY = (lat, lng) => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY];
export const toLL = (x, y) => [ORIGIN.lat + y / KY, ORIGIN.lng + x / KX];

export class Path {
  constructor(pts) {
    this.p = pts; this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  // Position and unit tangent at distance s along the path.
  at(s) {
    const { p, cum } = this; s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
    const seg = cum[hi] - cum[lo] || 1, u = (s - cum[lo]) / seg;
    const dx = p[hi][0] - p[lo][0], dy = p[hi][1] - p[lo][1], l = Math.hypot(dx, dy) || 1;
    return { x: p[lo][0] + dx * u, y: p[lo][1] + dy * u, tx: dx / l, ty: dy / l };
  }
  // Every place this path passes near (x,y): [{s,d}], nearest first. Loops and shared
  // track can pass the same spot twice, so callers get all the candidates.
  snap(x, y, tol = 160) {
    const { p, cum } = this, hits = [];
    for (let i = 0; i < p.length - 1; i++) {
      const ax = p[i][0], ay = p[i][1], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      const d = Math.hypot(x - ax - dx * u, y - ay - dy * u);
      if (d <= tol) hits.push({ s: cum[i] + Math.sqrt(l2) * u, d });
    }
    hits.sort((a, b) => a.s - b.s);
    const out = [];
    for (const h of hits) {
      const last = out[out.length - 1];
      if (last && h.s - last.sEnd < 250) { last.sEnd = h.s; if (h.d < last.d) { last.d = h.d; last.s = h.s; } }
      else out.push({ s: h.s, d: h.d, sEnd: h.s });
    }
    return out.sort((a, b) => a.d - b.d);
  }
  nearest(x, y) { return this.snap(x, y, Infinity)[0]; }
  slice(s0, s1) {
    const pts = [], step = 25, dir = s1 >= s0 ? 1 : -1, n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / step));
    for (let i = 0; i <= n; i++) { const q = this.at(s0 + (s1 - s0) * i / n); pts.push([q.x, q.y]); }
    return pts;
  }
}

export function buildNetwork(json) {
  const lines = {};
  for (const key of Object.keys(json.lines)) {
    const L = json.lines[key];
    const parts = L.parts.map(pp => new Path(pp.map(([lat, lng]) => toXY(lat, lng))));
    const paths = [...parts];
    // A branch that tees into another part (Green Line's Cottage Grove branch) also becomes a
    // through path: branch + the trunk beyond the junction, so a train can be followed across it.
    for (let j = 0; j < parts.length; j++) for (let i = 0; i < parts.length; i++) {
      if (i === j) continue;
      const B = parts[j], A = parts[i];
      for (const end of [0, 1]) {
        const e = end ? B.p[B.p.length - 1] : B.p[0];
        const hit = A.snap(e[0], e[1], 120)[0];
        if (!hit || hit.s < 200 || hit.s > A.len - 200) continue;
        const branch = end ? B.p.slice() : B.p.slice().reverse(); // ends at the junction
        const trunk = hit.s < A.len / 2 ? A.slice(hit.s, A.len) : A.slice(hit.s, 0);
        paths.push(new Path(branch.concat(trunk)));
      }
    }
    const stations = L.stations.map(s => { const [x, y] = toXY(s.lat, s.lng); return { ...s, x, y, line: key }; });
    const byId = new Map(stations.map(s => [s.id, s]));
    // Where each station sits along each path.
    const pathStations = paths.map(P => stations.map(st => { const h = P.snap(st.x, st.y, 220)[0]; return h ? { st, s: h.s } : null; }).filter(Boolean).sort((a, b) => a.s - b.s));
    lines[key] = { key, name: L.name, color: L.color, parts, paths, stations, byId, pathStations };
  }
  return { lines };
}
