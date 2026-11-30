// Holiday Train Tracker — tiny zero-dependency server.
// Serves the site and proxies the public CTA + social feeds (they send no CORS headers).
//   node server.js            → http://localhost:1225
//   X_BEARER_TOKEN=... node server.js   → also pulls live posts from X's recent-search API
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 1225;
const PUBLIC = path.join(__dirname, 'public');
const THREE_DIR = path.join(__dirname, 'node_modules', 'three');
const UA = 'Mozilla/5.0 (compatible; HolidayTrainTracker/12.25)';
const CTA = 'https://www.transitchicago.com';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.map': 'application/json',
};

async function getJSON(url, headers = {}, timeoutMs = 12000) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res.json();
}

// Cache wrapper: one upstream request at a time, results reused for ttl ms,
// and the last good answer is served (flagged stale) if the upstream fails.
function cached(ttl, loader) {
  let at = 0, value = null, pending = null;
  return async () => {
    if (value && Date.now() - at < ttl) return value;
    if (pending) return pending;
    pending = loader().then(v => { value = v; at = Date.now(); return v; })
      .catch(err => { if (value) return { ...value, stale: true, error: String(err.message || err) }; throw err; })
      .finally(() => { pending = null; });
    return pending;
  };
}

/* ───────────── live train positions ───────────── */
function parseMinutes(html) {
  const txt = String(html || '').replace(/<[^>]+>/g, '').trim();
  const n = parseInt(txt, 10);
  if (!Number.isNaN(n)) return n;
  if (/due|appr|board/i.test(txt)) return 0;
  return null; // "Delayed" etc.
}

const getTrains = cached(6000, async () => {
  const j = await getJSON(`${CTA}/traintracker/PredictionMap/tmTrains.aspx?line=R,P,Y,B,V,G,T,O&MaxPredictions=8`);
  if (j.status !== 'OK') throw new Error('CTA feed status ' + j.status);
  const trains = [];
  for (const line of j.dataObject || []) {
    for (const m of line.Markers || []) {
      const flags = m.Flags || '';
      trains.push({
        run: String(m.RunNumber), line: line.Line,
        lat: m.Position.Lat, lng: m.Position.Lng, dir: m.Direction,
        dest: m.DestName, sched: !!m.IsSched, flags,
        // CTA marks the Holiday Train with an "H" flag (its own map draws a tree on it). Run 1225 is the tradition.
        holiday: flags.includes('H') || String(m.RunNumber) === '1225',
        preds: (m.Predictions || []).map(p => ({ id: String(Math.round(p[0])), name: p[1], min: parseMinutes(p[2]) })),
      });
    }
  }
  return { ok: true, fetchedAt: Date.now(), trains };
});

/* ───────────── service alerts ───────────── */
const getAlerts = cached(120000, async () => {
  const j = await getJSON(`${CTA}/api/1.0/alerts.aspx?outputType=JSON&activeonly=true`);
  const list = (j.CTAAlerts && j.CTAAlerts.Alert) || [];
  const arr = Array.isArray(list) ? list : [list];
  const alerts = arr.map(a => {
    let svc = a.ImpactedService && a.ImpactedService.Service; svc = Array.isArray(svc) ? svc : svc ? [svc] : [];
    return {
      headline: a.Headline, short: a.ShortDescription, impact: a.Impact, start: a.EventStart,
      rail: svc.some(s => s.ServiceType === 'R'), services: svc.map(s => s.ServiceName).slice(0, 6),
      score: Number(a.SeverityScore) || 0,
    };
  }).sort((a, b) => (b.rail - a.rail) || (b.score - a.score)).slice(0, 30);
  return { ok: true, fetchedAt: Date.now(), alerts };
});

/* ───────────── social chatter ───────────── */
const RELEVANT = /holiday\s*(train|fleet)|ctaholiday|santa.{0,40}\b(cta|train|l train)\b|\b(cta|train)\b.{0,40}santa/i;
const CHICAGO = /\bcta\b|chicago|\bloop\b|\b(red|blue|brown|green|orange|pink|purple|yellow)\s+line\b|allstate|#ctaholiday/i;

async function bluesky(q) {
  const j = await getJSON(`https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&sort=latest&limit=25`);
  return (j.posts || []).map(p => {
    const rkey = p.uri.split('/').pop();
    const img = p.embed && (p.embed.images?.[0]?.thumb || p.embed.media?.images?.[0]?.thumb || p.embed.thumbnail || p.embed.external?.thumb);
    return {
      src: 'bluesky', id: p.uri, author: p.author.displayName || p.author.handle, handle: '@' + p.author.handle,
      avatar: p.author.avatar || null, text: p.record?.text || '', ts: Date.parse(p.record?.createdAt || p.indexedAt),
      url: `https://bsky.app/profile/${p.author.handle}/post/${rkey}`, likes: p.likeCount || 0, reposts: p.repostCount || 0, image: img || null,
    };
  });
}
async function blueskyAuthor(actor) {
  const j = await getJSON(`https://api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${actor}&limit=40&filter=posts_no_replies`);
  return (j.feed || []).filter(f => !f.reason).map(f => f.post).map(p => ({
    src: 'bluesky', id: p.uri, author: p.author.displayName || p.author.handle, handle: '@' + p.author.handle, avatar: p.author.avatar || null,
    text: p.record?.text || '', ts: Date.parse(p.record?.createdAt || p.indexedAt),
    url: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`, likes: p.likeCount || 0, reposts: p.repostCount || 0,
    image: p.embed?.images?.[0]?.thumb || null, official: true,
  }));
}
async function mastodon(tag) {
  const j = await getJSON(`https://mastodon.social/api/v1/timelines/tag/${tag}?limit=20`);
  return (j || []).map(s => ({
    src: 'mastodon', id: s.uri, author: s.account.display_name || s.account.username, handle: '@' + s.account.acct, avatar: s.account.avatar_static || null,
    text: String(s.content || '').replace(/<br\s*\/?>/g, '\n').replace(/<\/p>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(),
    ts: Date.parse(s.created_at), url: s.url, likes: s.favourites_count || 0, reposts: s.reblogs_count || 0,
    image: s.media_attachments?.[0]?.preview_url || null,
  }));
}
async function xRecent(token) {
  const q = '("holiday train" (CTA OR Chicago)) OR #CTAHolidayTrain -is:retweet';
  const j = await getJSON(`https://api.twitter.com/2/tweets/search/recent?query=${encodeURIComponent(q)}&max_results=25&tweet.fields=created_at,public_metrics&expansions=author_id&user.fields=username,name,profile_image_url`,
    { Authorization: `Bearer ${token}` });
  const users = new Map((j.includes?.users || []).map(u => [u.id, u]));
  return (j.data || []).map(t => {
    const u = users.get(t.author_id) || {};
    return { src: 'x', id: 'x' + t.id, author: u.name || 'X user', handle: '@' + (u.username || 'x'), avatar: u.profile_image_url || null, text: t.text,
      ts: Date.parse(t.created_at), url: `https://x.com/${u.username || 'i'}/status/${t.id}`, likes: t.public_metrics?.like_count || 0, reposts: t.public_metrics?.retweet_count || 0, image: null };
  });
}

const getSocial = cached(60000, async () => {
  const token = process.env.X_BEARER_TOKEN;
  const jobs = [
    ['bluesky', bluesky('CTA holiday train')], ['bluesky', bluesky('#CTAHolidayTrain')], ['bluesky', bluesky('"holiday train" chicago')],
    ['bluesky', blueskyAuthor('chicagocta.bsky.social')],
    ['mastodon', mastodon('CTAHolidayTrain')], ['mastodon', mastodon('holidaytrain')],
  ];
  if (token) jobs.push(['x', xRecent(token)]);
  const settled = await Promise.allSettled(jobs.map(j => j[1]));
  const sources = {}; const seen = new Set(); const posts = [];
  settled.forEach((r, i) => {
    const name = jobs[i][0];
    if (r.status !== 'fulfilled') { sources[name] = sources[name] || 'error'; return; }
    sources[name] = 'ok';
    for (const p of r.value) {
      if (!p.text || seen.has(p.id) || !Number.isFinite(p.ts)) continue;
      if (!RELEVANT.test(p.text)) continue;
      if (!p.official && p.src !== 'x' && !CHICAGO.test(p.text)) continue;
      seen.add(p.id); posts.push(p);
    }
  });
  if (!token) sources.x = 'no-token';
  posts.sort((a, b) => b.ts - a.ts);
  return { ok: true, fetchedAt: Date.now(), sources, posts: posts.slice(0, 40) };
});

/* ───────────── http ───────────── */
function sendJSON(res, code, obj) {
  res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function sendFile(res, root, rel) {
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': root === THREE_DIR ? 'max-age=86400' : 'no-cache' });
    res.end(buf);
  });
}

const API = { '/api/trains': getTrains, '/api/alerts': getAlerts, '/api/social': getSocial };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(url.pathname);
  if (API[p]) {
    // `now` is this server's clock at send time, so a browser can correct for clock skew when the server is remote.
    try { sendJSON(res, 200, { ...(await API[p]()), now: Date.now() }); }
    catch (e) { sendJSON(res, 502, { ok: false, error: String(e.message || e) }); }
    return;
  }
  if (p.startsWith('/three/')) return sendFile(res, THREE_DIR, p.slice(7));
  if (p === '/lite') { res.writeHead(301, { Location: '/lite/' }); return res.end(); } // relative links on that page need the slash
  sendFile(res, PUBLIC, p.endsWith('/') ? p.slice(1) + 'index.html' : p.slice(1));
}).listen(PORT, () => {
  console.log(`\n  🎄🚂  HOLIDAY TRAIN TRACKER is live at http://localhost:${PORT}\n`);
  if (!process.env.X_BEARER_TOKEN) console.log('  (No X_BEARER_TOKEN set — social feed uses Bluesky + Mastodon only.)\n');
});
