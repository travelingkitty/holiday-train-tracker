// Wiring: poll the live feed, keep an estimator per train, choose what the page is following
// (the real Holiday Train whenever CTA reports it), and push that one estimate to the map, the 3D scene and the UI.
import { buildNetwork } from './geo.js';
import { TrainTrack, SimTrain } from './estimator.js';
import { MapView, fmtEta } from './map.js';
import { Scene3D } from './scene3d.js';
import { SCHEDULE, scheduleStatus, countdown, fmtTime, fmtDay, chicagoClock } from './schedule.js';
import { decorate, setTicker, makeJingle, SLOGANS } from './maximal.js';

const $ = id => document.getElementById(id);
const set = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
const net = buildNetwork(await (await fetch('data/network.json')).json());
decorate(net);
// canvas text (map labels, train wraps, station signs) needs the webfonts in memory first
await Promise.race([Promise.all(['700 70px "Mountains of Christmas"', '40px Anton', '14px Bungee', '700 10px Orbitron'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);

const lineColor = Object.fromEntries(Object.values(net.lines).map(l => [l.key, l.color]));
const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const map = new MapView($('map'), net);
let scene = null;
try { scene = new Scene3D($('hero'), lineColor); } catch (e) { console.error('3D scene failed to start', e); }

const qs = new URLSearchParams(location.search);
const S = { forced: qs.get('run') ? 'deputy' : null, wantRun: qs.get('run'), tracks: new Map(), feed: null, feedErr: null, lastPoll: 0, deputyKey: null, sim: null, warp: 4, mode: 'connecting', heroTrack: null, alerts: [] };

/* ── live feed ── */
async function poll() {
  try {
    const j = await (await fetch('/api/trains')).json(); if (!j.ok) throw new Error(j.error || 'feed error');
    // Arrival times are computed from when the server fetched the feed; shift that onto this device's clock.
    const now = Date.now(), skew = Number.isFinite(j.now) ? now - j.now : 0, seen = new Set(); S.feed = j; S.feedErr = j.stale ? j.error : null; S.lastPoll = now;
    for (const t of j.trains) {
      const key = t.line + t.run; seen.add(key);
      let tr = S.tracks.get(key); if (!tr) { tr = new TrainTrack(net, t.run); tr.key = key; S.tracks.set(key, tr); }
      tr.update({ ...t, fetchedAt: j.fetchedAt + skew }, now); tr.holiday = t.holiday;
    }
    for (const [k, tr] of S.tracks) if (!seen.has(k) && now - tr.lastSeen > 45000) S.tracks.delete(k);
  } catch (e) { S.feedErr = String(e.message || e); }
  setTimeout(poll, 6000);
}

function pickHero(now) {
  const holiday = [...S.tracks.values()].filter(t => t.holiday);
  S.holidayCount = holiday.length;
  if (holiday.length && S.forced === null) { S.mode = 'live'; S.heroTrack = holiday[0]; return holiday[0].sample(now); }
  if (S.forced === 'deputy') {
    let tr = S.tracks.get(S.deputyKey);
    if (!tr) {
      const pool = [...S.tracks.values()].filter(t => t.obs && !t.obs.sched && t.obs.preds.length >= 3);
      tr = pool.find(t => t.run === S.wantRun) || pool[(Math.random() * pool.length) | 0]; S.deputyKey = tr ? tr.key : null;
    }
    if (tr) { S.mode = 'deputy'; S.heroTrack = tr; return tr.sample(now); }
  }
  const st = scheduleStatus(now), line = st.next ? st.next.trip.line : st.today ? st.today.trips[st.today.trips.length - 1].line : 'G';
  if (!S.sim || S.sim.line.key !== line) S.sim = new SimTrain(net, line, S.warp);
  S.sim.warp = S.warp; S.mode = 'preview'; S.heroTrack = null; return S.sim.sample(now);
}

/* ── formatting ── */
const mph = s => s * 2.23694;
const fmtDist = m => m < 320 ? `${Math.round(m * 3.28084 / 10) * 10} FT` : `${(m / 1609.34).toFixed(2)} MI`;
const bearing = h => ((90 - h * 180 / Math.PI) % 360 + 360) % 360;
const cardinal = b => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(b / 22.5) % 16];
const ago = ms => { const s = Math.max(0, (Date.now() - ms) / 1000); return s < 90 ? `${Math.round(s)}s ago` : s < 5400 ? `${Math.round(s / 60)}m ago` : s < 129600 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`; };
const whereText = h => h.at ? `AT ${h.at}` : h.status === 'ARRIVING' ? `ARRIVING AT ${h.stationAhead}` : h.stationAhead ? `EN ROUTE TO ${h.stationAhead}` : 'HOLDING';

/* ── UI (5×/second; canvases run every frame) ── */
let lastMode = null;
function ui(now, h) {
  const st = scheduleStatus(now), L = h ? net.lines[h.line] : null, lineName = L ? L.name.toUpperCase() : '—';
  const badge = $('modeBadge'), bar = $('megabar');
  if (S.mode !== lastMode) {
    lastMode = S.mode; badge.className = 'mode-badge ' + S.mode; bar.classList.toggle('is-sim', S.mode === 'preview');
    badge.textContent = { live: '🔴 LIVE', preview: 'PREVIEW · SIMULATED', deputy: '⭐ DEPUTY · LIVE DATA' }[S.mode] || 'CONNECTING…';
    $('warpBox').hidden = S.mode !== 'preview';
    for (const [id, on] of [['btnLive', S.forced === null], ['btnPreview', S.forced === 'preview'], ['btnDeputy', S.forced === 'deputy']]) $(id).classList.toggle('on', on);
  }
  let big, sub, note;
  if (S.mode === 'live') {
    big = whereText(h); note = `CTA Train Tracker is reporting the Holiday Train${S.holidayCount > 1 ? ` (${S.holidayCount} of them!)` : ''}. Position estimated between fixes.`;
    sub = `${lineName} LINE · RUN ${h.run} · TOWARD ${String(h.dest).toUpperCase()}${h.at ? '' : ` · ${fmtDist(h.distNext)} FROM THE PLATFORM`}`;
  } else if (S.mode === 'deputy') {
    big = whereText(h); note = `Following a real ${L.name} Line train with live CTA data. It is NOT the Holiday Train.`;
    sub = `DEPUTY: ${lineName} LINE RUN ${h.run} TOWARD ${String(h.dest).toUpperCase()} · THE REAL HOLIDAY TRAIN IS ${st.next ? 'DUE OUT IN ' + countdown(st.next.trip.at - now) : 'DONE FOR THE SEASON'}`;
  } else {
    const waiting = st.today && now >= st.today.start;
    if (!S.feed && S.feedErr) { big = "CAN'T REACH CTA TRAIN TRACKER"; sub = 'Retrying every few seconds. ' + S.feedErr; }
    else if (waiting) { big = 'SCHEDULED OUT NOW · AWAITING CTA SIGNAL'; sub = `Today: ${st.today.title} Line. CTA's tracker isn't reporting the Holiday Train this second; this page goes LIVE the moment it does.`; }
    else if (st.next) { const t = st.next.trip; big = `IN THE BARN · NEXT RUN IN ${countdown(t.at - now)}`; sub = `${fmtDay(t.at).toUpperCase()} · ${net.lines[t.line].name.toUpperCase()} LINE · DEPARTS ${t.from.toUpperCase()} ${fmtTime(t.at)} TOWARD ${t.to.toUpperCase()}`; }
    else { big = 'SEASON COMPLETE · SEE YOU NEXT NOVEMBER'; sub = 'The 2026 schedule has ended.'; }
    note = 'The Holiday Train is not on CTA’s tracker right now. The train shown below is a SIMULATED preview on the next scheduled line, not a live position.';
  }
  set('whereBig', big); set('whereSub', sub); set('modeNote', note);
  set('whereLabel', S.mode === 'deputy' ? '⭐ DEPUTY TRAIN (NOT THE HOLIDAY TRAIN) IS ⭐' : '🎅 RIGHT NOW THE HOLIDAY TRAIN IS 🎅');
  set('mClock', chicagoClock(now));
  if (!h) return;
  const v = mph(h.speed), b = bearing(h.heading), nextName = h.next ? h.next.name : '—', eta = h.at ? 'DOORS OPEN' : h.next ? fmtEta(h.next.eta) : '—';
  set('mNext', (h.at ? h.next && h.next.name !== h.at ? h.next.name : h.at : nextName).toUpperCase()); set('mEta', h.at && h.next ? fmtEta(h.next.eta) : eta); set('mSpeed', `${v.toFixed(0)} MPH`); set('mLine', lineName);
  const mEl = $('mLine').parentElement; if (L) mEl.style.background = `linear-gradient(${L.color}, #000)`;
  set('hudMode', { live: 'LIVE', preview: `PREVIEW · SIM ${S.warp}×`, deputy: 'DEPUTY · LIVE DATA' }[S.mode]); set('hudRun', `RUN ${h.run} · ${lineName} LINE`);
  set('hudSpeed', v.toFixed(0)); $('hudGauge').style.width = Math.min(100, v / 55 * 100) + '%';
  set('hudNextLabel', h.at ? 'NOW AT' : 'NEXT STOP'); set('hudNext', (h.at || nextName).toUpperCase()); set('hudEta', h.at ? 'doors open · waving at everyone' : `in ${eta} · ${fmtDist(h.distNext)} to go`);
  set('hudCoord', `${h.lat.toFixed(5)}, ${h.lng.toFixed(5)}`); set('hudDist', `${h.status} · heading ${cardinal(b)}`);
  set('tLat', h.lat.toFixed(6) + '° N'); set('tLng', Math.abs(h.lng).toFixed(6) + '° W');
  set('tMph', v.toFixed(0)); set('tKmh', (h.speed * 3.6).toFixed(0) + ' km/h'); set('tRp', (v / 6.1).toFixed(1) + ' reindeer-power');
  $('tNeedle').style.transform = `rotate(${b}deg)`; set('tHead', `${cardinal(b)} · ${b.toFixed(0)}°`);
  set('tDist', h.at ? 'AT PLATFORM' : fmtDist(h.distNext)); $('tDistBar').style.width = Math.max(3, 100 - Math.min(100, h.distNext / 12)) + '%'; set('tEta', eta);
  set('tLine', lineName); set('tDest', String(h.dest).toUpperCase()); set('tRun', '#' + h.run + (S.mode === 'preview' ? ' (SIM)' : ''));
  set('tFix', S.mode === 'preview' ? 'N/A · SIM' : `${h.fixAge.toFixed(0)}s`); set('tFeed', S.lastPoll ? ago(S.lastPoll) : '—');
  set('tMethod', S.mode === 'preview' ? 'simulated run on real track geometry (not live)' : h.sched ? 'CTA is using schedule data for this train' : 'dead-reckoned along real track geometry between CTA fixes');
  set('tCheer', (9.7 + v / 11).toFixed(1) + ' GIGAJINGLES'); set('tCocoa', v > 30 ? 'SLOSHING' : h.at ? 'REFILLING' : 'NOMINAL');
  // departure board
  const rows = h.stops.slice(0, 7).map((s, i) => `<div class="r"><span>${i === 0 && h.at ? '▶ ' : ''}${esc(s.name.toUpperCase())}</span><b>${i === 0 && h.at ? 'HERE' : fmtEta(s.eta)}</b></div>`).join('');
  const board = $('board'); const html = rows || '<div class="empty">NO PREDICTIONS RIGHT NOW</div>'; if (board._h !== html) { board.innerHTML = html; board._h = html; }
  set('mapReadout', `${{ live: 'HOLIDAY TRAIN · LIVE', preview: 'PREVIEW RUN · SIMULATED', deputy: `DEPUTY RUN ${h.run} · LIVE` }[S.mode]}\n${whereText(h)}\n${h.lat.toFixed(4)}, ${h.lng.toFixed(4)} · ${v.toFixed(0)} MPH ${cardinal(b)}`);
  // fleet census
  if (S.feed) {
    set('tCount', String(S.feed.trains.length));
    const counts = {}; for (const t of S.feed.trains) counts[t.line] = (counts[t.line] || 0) + 1; const max = Math.max(1, ...Object.values(counts));
    const fh = Object.values(net.lines).map(l => `<div><span>${l.name.toUpperCase()}</span><i style="width:${(counts[l.key] || 0) / max * 100}%;background:${l.color};color:${l.color}"></i><span>${counts[l.key] || 0}</span></div>`).join('');
    const fb = $('fleetBars'); if (fb._h !== fh) { fb.innerHTML = fh; fb._h = fh; }
  }
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
$('mapReadout').style.whiteSpace = 'pre-line';

function tickers(now) {
  const h = S.hero, st = scheduleStatus(now); if (!h) return;
  const status = S.mode === 'live' ? `LIVE: HOLIDAY TRAIN ${whereText(h)}` : st.next ? `HOLIDAY TRAIN NEXT RUN: ${fmtDay(st.next.trip.at)} ${fmtTime(st.next.trip.at)} FROM ${st.next.trip.from} (${net.lines[st.next.trip.line].name} Line)` : 'HOLIDAY TRAIN: SEASON COMPLETE';
  const count = S.feed ? `${S.feed.trains.length} REAL CTA TRAINS ON THE MAP RIGHT NOW` : 'CONNECTING TO CTA';
  setTicker('tick1', [{ live: status.toUpperCase() }, '🎄 ' + SLOGANS[3], { live: count }, '🎅 ' + SLOGANS[9], { live: `CHICAGO TIME ${chicagoClock(now)}` }, '🚂 ' + SLOGANS[22], { live: status.toUpperCase() }, '⭐ ' + SLOGANS[29]]);
  const rail = S.alerts.filter(a => a.rail).slice(0, 6).map(a => ({ live: `REAL CTA ALERT · ${a.services.join('/')} · ${a.headline}`.toUpperCase() }));
  setTicker('tick3', [...rail, '🔔 ' + SLOGANS[5], { live: count }, '🦌 ' + SLOGANS[10], '🎁 ' + SLOGANS[6], ...(rail.length ? [] : [{ live: 'NO RAIL ALERTS REPORTED BY CTA RIGHT NOW' }]), '❄️ ' + SLOGANS[19]]);
}

/* ── schedule grid ── */
function buildSchedule() {
  const now = Date.now(), st = scheduleStatus(now), nextDay = st.today || (st.next && st.next.day);
  $('schedGrid').innerHTML = SCHEDULE.map(d => {
    const cls = d.end < now ? 'past' : d === nextDay ? 'next' : '', lines = [...new Set(d.trips.map(t => t.line))];
    return `<div class="day ${cls}">${d === st.today ? '<span class="tag">TODAY!</span>' : d === nextDay ? '<span class="tag">NEXT UP!</span>' : ''}
      <div class="d">${d.dow} ${Number(d.date.slice(5, 7))}/${Number(d.date.slice(8))}<small>${esc(d.title)}</small></div>
      <div class="chips">${lines.map(k => `<i style="background:${net.lines[k].color}">${net.lines[k].name.toUpperCase()}</i>`).join('')}${d.photos ? '<i style="background:#000">📸 SANTA PHOTOS</i>' : ''}</div>
      <ul>${d.trips.map(t => `<li><b>${fmtTime(t.at)}</b>${esc(t.from)} → ${esc(t.to)}</li>`).join('')}</ul>
      ${d.photos ? `<div class="photo">📸 ${esc(d.photos)}</div>` : ''}${d.note ? `<div class="photo">ℹ️ ${esc(d.note)}</div>` : ''}</div>`;
  }).join('');
}

/* ── social + alerts ── */
async function social() {
  try {
    const j = await (await fetch('/api/social')).json(); if (!j.ok) throw new Error(j.error);
    const s = j.sources, mark = v => v === 'ok' ? '✓' : v === 'no-token' ? 'needs API token' : '✗';
    set('socialSrc', `Bluesky ${mark(s.bluesky)} · Mastodon ${mark(s.mastodon)} · X ${mark(s.x)}${s.x === 'no-token' ? ' (X only serves posts to paid API keys; start the server with X_BEARER_TOKEN to add them)' : ''} · refreshed ${chicagoClock(j.fetchedAt)}`);
    const box = $('posts'); box.textContent = '';
    if (!j.posts.length) { const d = document.createElement('div'); d.className = 'social-src'; d.textContent = 'No public posts about the Holiday Train found right now.'; box.append(d); }
    for (const p of j.posts) {
      const a = document.createElement('a'); a.className = 'post'; a.href = p.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      const head = document.createElement('header');
      if (p.avatar) { const im = document.createElement('img'); im.className = 'av'; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.alt = ''; im.src = p.avatar; im.onerror = () => im.remove(); head.append(im); }
      const who = document.createElement('div'); who.className = 'who'; const nb = document.createElement('b'); nb.textContent = p.author; const hs = document.createElement('small'); hs.textContent = `${p.handle} · ${ago(p.ts)}`; who.append(nb, hs);
      const src = document.createElement('span'); src.className = 'src'; src.textContent = { bluesky: '🦋 BSKY', mastodon: '🐘 MASTO', x: '𝕏' }[p.src] || p.src; head.append(who, src);
      const body = document.createElement('p'); body.textContent = p.text.length > 420 ? p.text.slice(0, 420) + '…' : p.text; a.append(head, body);
      if (p.image) { const im = document.createElement('img'); im.className = 'media'; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.alt = ''; im.src = p.image; im.onerror = () => im.remove(); a.append(im); }
      const f = document.createElement('footer'); const l = document.createElement('span'); l.textContent = `♥ ${p.likes}  ⟲ ${p.reposts}`; const o = document.createElement('span'); o.textContent = 'OPEN ↗'; f.append(l, o); a.append(f); box.append(a);
    }
  } catch (e) { set('socialSrc', 'Could not load posts right now: ' + (e.message || e)); }
  setTimeout(social, 90000);
}
async function alerts() { try { const j = await (await fetch('/api/alerts')).json(); if (j.ok) S.alerts = j.alerts; } catch { /* ticker just omits alerts */ } setTimeout(alerts, 300000); }

/* ── controls ── */
const force = f => { S.forced = f; lastMode = null; };
$('btnLive').onclick = () => force(null);
$('btnPreview').onclick = () => force('preview');
$('btnDeputy').onclick = () => { S.deputyKey = null; S.wantRun = null; force('deputy'); };
for (const b of document.querySelectorAll('[data-warp]')) b.onclick = () => { S.warp = Number(b.dataset.warp); document.querySelectorAll('[data-warp]').forEach(x => x.classList.toggle('on', x === b)); };
$('mapCity').onclick = () => map.setMode('city'); $('mapChase').onclick = () => map.setMode('chase');
map.onMode = m => { $('mapCity').classList.toggle('on', m === 'city'); $('mapChase').classList.toggle('on', m === 'chase'); };
const jingle = makeJingle();
$('btnJingle').onclick = e => { const on = jingle.toggle(); e.currentTarget.textContent = on ? '🔔 JINGLE: ON' : '🔔 JINGLE: OFF'; e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', on); };

/* ── main loop ── */
let last = performance.now(), uiT = 0, tickT = -1e9;
function frame(pnow) {
  const dt = Math.min(0.1, (pnow - last) / 1000); last = pnow; const now = Date.now();
  const hero = S.hero = pickHero(now), others = [];
  for (const tr of S.tracks.values()) { if (tr === S.heroTrack) continue; const s = tr.sample(now); if (s) others.push({ x: s.x, y: s.y, heading: s.heading, run: tr.run, color: lineColor[s.line], rgb: rgbOf(lineColor[s.line]) }); }
  map.frame(pnow, dt, hero, others, { label: { live: 'HOLIDAY TRAIN · LIVE', preview: 'PREVIEW RUN (SIMULATED)', deputy: `DEPUTY · RUN ${hero ? hero.run : ''}` }[S.mode] });
  if (scene) scene.update(dt, hero, pnow);
  if (pnow - uiT > 200) { uiT = pnow; ui(now, hero); }
  if (pnow - tickT > 20000) { tickT = pnow; tickers(now); }
  requestAnimationFrame(frame);
}
buildSchedule(); setInterval(buildSchedule, 60000);
await poll(); social(); alerts();
requestAnimationFrame(frame);
