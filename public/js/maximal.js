// Ornament factory: garlands, tickers, fictional seals, slogan wall, stat wall, falling stuff.
// Everything here is decoration; the tracking lives in main.js.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const SLOGANS = [
  'THE MOST TRACKED TRAIN IN THE KNOWN UNIVERSE', 'HO! HO! HOWARD!', 'DOORS CLOSING. HEARTS OPENING.', 'NEXT STOP: CHRISTMAS', 'STAND CLEAR OF THE MISTLETOE',
  'THIS IS A SLEIGH-BOUND TRAIN', 'SIX CARS. ONE SLEIGH. ZERO CHILL.', 'TRACKED TO THE NEAREST JINGLE', '400% MORE FESTIVE THAN PHYSICALLY POSSIBLE', 'SANTA RIDES THE L',
  'FEAR THE REINDEER', 'BELIEVE IN THE BROWN LINE', 'ALL ABOARD THE NOEL-EVATED', 'LOOP THERE IT IS', 'AS FORETOLD BY THE ANCIENT ELVES', 'VOTED #1 TRAIN BY TRAINS',
  'TWINKLE RESPONSIBLY', 'PRIORITY SEATING FOR ELVES', 'YULE NEVER RIDE ALONE', 'MIND THE GAP (OF JOY)', 'SLEIGH ALL DAY', 'ONE TRAIN TO RULE THE YULE',
  'POWERED BY 600 VOLTS OF PURE CHEER', 'THIRD RAIL? THIRD NOEL.', "IT'S GIVING: LOCOMOTIVE", 'A PLANETARY, INTERGALACTIC, MULTIVERSAL ACHIEVEMENT IN COMMUTING',
  'NOW ARRIVING: JOY', 'TRANSFER TO WONDER AT CLARK/LAKE', 'PLEASE OFFER YOUR SEAT TO RUDOLPH', 'RUN 1225 FOREVER', 'THE ONLY TRAIN WITH A CHIMNEY POLICY', 'CERTIFIED KETCHUP-FREE',
  'LIVE! LIVE! LIVE!', 'REAL TRACKS. REAL TRAIN. REAL SANTA*', '*SANTA STATUS UNVERIFIED BY SCIENCE', 'SMELLS LIKE PINE AND BRAKE DUST', 'EVERY STOP IS THE NORTH POLE IF YOU BELIEVE',
  'DING DONG. DOORS OPEN ON THE RIGHT AT CHEER.', 'BIGGER THAN THE BEAN', 'TALLER THAN WILLIS (EMOTIONALLY)', 'FLUID DYNAMICS YOU CAN FEEL', 'COMPUTATIONALLY EXCESSIVE SINCE TODAY',
];
const SEALS = [
  ['CERTIFIED 100% JOLLY', 'NORTH POLE BUREAU OF STANDARDS', 'A+++', 'GRADE'], ['INTERGALACTIC TINSEL COUNCIL', 'SEAL OF EXCESSIVE APPROVAL', '∞', 'STARS'], ['ISO 1225 · HO-HO-HO', 'COMPLIANT · PROBABLY', 'ISO', '1225'],
  ['REINDEER SAFETY BOARD', 'ZERO HOOF INCIDENTS', '0', 'INCIDENTS'], ['MULTIVERSAL RAIL WHIMSY AWARDS', 'GOLD TIER · ALL TIMELINES', '#1', 'TRAIN'], ['DEEP DISH INSTITUTE', 'STRUCTURALLY CHEESY', '🍕', 'APPROVED'],
  ['GRAND ORDER OF THE CANDY CANE', 'KNIGHT COMMANDER', '🍭', 'SIR TRAIN'], ['PRIME CUT HOLIDAY CHEER', 'TRIPLE-A · DOUBLE-HO', 'AAA', 'CHEER'], ['ELF UNION LOCAL 1225', 'BUILT WITH PRIDE & GLITTER', '✊', 'SOLIDARITY'],
  ['NAVIER–STOKES SOCIETY', 'TURBULENCE: FESTIVE', '∇·u', '= 0'], ['WINDY CITY WASSAIL GUILD', '88-PROOF SPIRIT', '🍷', 'CHEERS'], ['GALACTIC FEDERATION OF SNOWGLOBES', 'SHAKEN · VERIFIED', '🔮', 'SHOOK'],
  ['MRS. CLAUS SELECT', 'COOKIE-TESTED · NAP-APPROVED', '🍪', 'YUM'], ['CHICAGO HOT DOG ACCORDS', 'ABSOLUTELY NO KETCHUP', '🌭', 'TREATY'], ['LAKE EFFECT AUTHORITY', 'FLURRY-RATED TO −40°', '❄', 'BRRR'],
  ['4 OUT OF 3 WISE MEN', 'RECOMMEND THIS TRACKER', '4/3', 'WISE'], ["PLANET EARTH'S FINEST", 'ALSO MARS · PENDING JUPITER', '🌍', 'FINEST'], ['ROYAL ACADEMY OF BLINKING LIGHTS', 'BLINK RATE: MAXIMUM', '💡', 'BLINK'],
  ['POLAR BEAR APPROVED', 'DA BEST · NO NOTES', '🐻‍❄️', 'RAWR'], ['COSMIC CHOO-CHOO ARTS ACADEMY', 'BEST PICTURE (TRAIN)', '🏆', 'WINNER'], ['DEPT. OF SLEIGH WEIGHTS & MEASURES', 'ONE (1) SLEIGH · CONFIRMED', '🛷', 'OFFICIAL'],
  ['HISTORIC LANDMARK OF VIBES', 'DO NOT DEMOLISH THE VIBES', '🏛', 'EST 1992'], ['BLUE RIBBON · THIRD RAIL DIVISION', '600 VOLTS · ZERO GRINCH', '⚡', '600V'], ['OLD TOWN EGGNOG TRIBUNAL', 'RULED: DELICIOUS', '🥚', 'NOG'],
];
const PAL = [['#e3001f', '#7d0012', '#fff3b0'], ['#ffd24a', '#9a6a00', '#5a0008'], ['#00a651', '#04561f', '#fff'], ['#1a55e0', '#07206e', '#fff'], ['#9a1fd0', '#40076a', '#ffe9a0'], ['#ff3da5', '#7a0a4a', '#fff']];

export function sealSVG([top, bottom, mid, sub], i) {
  const [c1, c2, ct] = PAL[i % PAL.length], id = 'sl' + i, pts = [];
  for (let k = 0; k < 56; k++) { const r = k % 2 ? 93 : 104, a = k * Math.PI / 28; pts.push((110 + Math.cos(a) * r).toFixed(1) + ',' + (112 + Math.sin(a) * r).toFixed(1)); }
  return `<svg viewBox="0 0 220 262" role="img" aria-label="${esc(top)}"><defs>
    <radialGradient id="${id}g"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffc21a"/><stop offset="1" stop-color="#7a4d00"/></linearGradient>
    <path id="${id}t" d="M 37,112 a 73,73 0 1,1 146,0"/><path id="${id}b" d="M 27,112 a 83,83 0 0,0 166,0"/></defs>
    <polygon points="72,180 52,258 82,238 104,260 110,190" fill="${c1}" stroke="#000" stroke-width="2"/><polygon points="148,180 168,258 138,238 116,260 110,190" fill="${c2}" stroke="#000" stroke-width="2"/>
    <polygon points="${pts.join(' ')}" fill="url(#${id}m)" stroke="#5a3200" stroke-width="2"/>
    <circle cx="110" cy="112" r="88" fill="url(#${id}g)" stroke="#000" stroke-width="2"/><circle cx="110" cy="112" r="57" fill="${c2}" stroke="url(#${id}m)" stroke-width="5"/>
    <circle cx="110" cy="112" r="51" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 4"/>
    <text font-family="Bungee, Arial Black, sans-serif" font-size="11.5" fill="${ct}" stroke="#000" stroke-width=".4" text-anchor="middle"><textPath href="#${id}t" startOffset="50%">${esc(top)}</textPath></text>
    <text font-family="Orbitron, Arial, sans-serif" font-weight="900" font-size="9" fill="${ct}" text-anchor="middle"><textPath href="#${id}b" startOffset="50%">★ ${esc(bottom)} ★</textPath></text>
    <text x="110" y="124" font-family="Anton, Impact, sans-serif" font-size="${[...mid].length > 3 ? 30 : 44}" fill="#fff" stroke="#000" stroke-width="1.2" text-anchor="middle">${esc(mid)}</text>
    <text x="110" y="145" font-family="Orbitron, Arial, sans-serif" font-weight="900" font-size="9.5" fill="#ffd24a" text-anchor="middle">${esc(sub)}</text></svg>`;
}

export function setTicker(id, items) {
  const html = items.map(s => typeof s === 'string' ? `<span>${esc(s)}</span>` : `<span class="live">${esc(s.live)}</span>`).join('<span>✦</span>');
  $(id).innerHTML = html + '<span>✦</span>' + html + '<span>✦</span>';
}

export function decorate(net) {
  const cols = ['#ff2030', '#30ff60', '#ffd020', '#40a0ff', '#ffffff', '#ff40c0'];
  for (const g of document.querySelectorAll('.garland')) { const n = Math.ceil(window.innerWidth / 26); g.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--c:${cols[i % 6]};--d:${(i % 5) * 0.22}s"></i>`).join(''); }
  $('crestL').innerHTML = SEALS.slice(0, 6).map((s, i) => sealSVG(s, i)).join('');
  $('crestR').innerHTML = SEALS.slice(6, 12).map((s, i) => sealSVG(s, i + 6)).join('');
  $('sealWall').innerHTML = SEALS.map((s, i) => sealSVG(s, i + 20)).join('');
  $('sloganWall').innerHTML = SLOGANS.map((s, i) => `<span class="s${i % 7}" style="--r:${((i * 37) % 9) - 4}deg">${esc(s)}</span>`).join('');
  const E = ['🎄', '🎅', '🚂', '⭐', '🎁', '❄️', '🔔', '🦌', '🍭', '🕯️', '⛄', '🎉', '🧦', '🥛', '🍪', '💎', '👑', '🏆'];
  setTicker('tick2', SLOGANS.slice(0, 14).map((s, i) => E[i % E.length] + ' ' + s));
  setTicker('tick4', SLOGANS.slice(14, 28).map((s, i) => E[(i + 5) % E.length] + ' ' + s));
  setTicker('tick5', SLOGANS.slice(28).map((s, i) => E[(i + 9) % E.length] + ' ' + s));
  $('floaters').innerHTML = Array.from({ length: 22 }, (_, i) => `<span style="left:${(i * 4.7 + (i % 3) * 9) % 98}%;font-size:${16 + (i * 7) % 20}px;animation-duration:${14 + (i * 5) % 17}s;animation-delay:-${(i * 3.1) % 20}s">${E[i % E.length]}</span>`).join('');
  $('mapLegend').innerHTML = Object.values(net.lines).map(l => `<span><i style="background:${l.color}"></i>${l.name.toUpperCase()}</span>`).join('');
  const nSt = new Set(Object.values(net.lines).flatMap(l => l.stations.map(s => s.id))).size;
  const km = Object.values(net.lines).reduce((a, l) => a + l.parts.reduce((b, p) => b + p.len, 0), 0) / 1000;
  const stats = [
    ['35', 'SEASONS OF SLEIGH', 'rolling since 1992 · true'], ['≈400', 'FOOD BASKETS THIS YEAR', 'delivered by the real train · true'], ['11,900+', 'FAMILIES FED SINCE 1992', 'per CTA · true'],
    ['8', "'L' LINES CONQUERED", 'all of them · true'], [String(nSt), 'STATIONS ON THIS MAP', 'counted from CTA data · true'], [km.toFixed(0) + ' KM', 'OF TRACK TRACED', 'route shapes on this page · true'],
    ['600 V', 'OF DIRECT-CURRENT CHEER', 'third rail · true-ish'], ['1', 'SANTA (OPEN-AIR FLATCAR)', 'waving · true'], ['∞', 'TWINKLES PER SECOND', 'peer review pending'],
    ['0', 'GRINCHES ON BOARD', 'scanned continuously'], ['9.7 GJ', 'GIGAJINGLES OF OUTPUT', 'unit invented here'], ['12,250,000', 'LIGHTS (ROUNDED UP)', 'from “thousands”'],
    ['7', 'DIMENSIONS SERVED', 'express to the 8th'], ['100%', 'VISIBLE FROM SPACE', 'if space squints'],
  ];
  $('statWall').innerHTML = stats.map(([b, s, e]) => `<div class="stat"><b class="${b.length > 7 ? 'long' : ''}">${esc(b)}</b><span>${esc(s)}</span><em>${esc(e)}</em></div>`).join('');
  snowFX();
}

// foreground snow + sparkle layer (2D canvas over everything, ignores the mouse)
function snowFX() {
  const c = $('snowfx'), x = c.getContext('2d'); let W, H; const P = [];
  const size = () => { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }; size(); window.addEventListener('resize', size);
  for (let i = 0; i < 110; i++) P.push({ x: Math.random() * 2000, y: Math.random() * 1200, r: 1 + Math.random() * 3.2, v: 18 + Math.random() * 50, p: Math.random() * 6.28, s: Math.random() < 0.18 });
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; x.clearRect(0, 0, W, H);
    for (const f of P) {
      f.y += f.v * dt; f.x += Math.sin(now / 900 + f.p) * 22 * dt; if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; } if (f.x > W) f.x -= W;
      if (f.s) { const a = 0.5 + 0.5 * Math.sin(now / 160 + f.p), L = f.r * 3.2 * a; x.strokeStyle = `rgba(255,236,150,${a})`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(f.x - L, f.y); x.lineTo(f.x + L, f.y); x.moveTo(f.x, f.y - L); x.lineTo(f.x, f.y + L); x.stroke(); }
      else { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill(); }
    }
    requestAnimationFrame(loop);
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(loop);
}

// Optional sleigh bells (WebAudio, starts only from the button).
export function makeJingle() {
  let ctx = null, timer = null, step = 0;
  const bell = (t, f, g) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.76; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(a); o2.connect(a); a.connect(ctx.destination); o.start(t); o2.start(t); o.stop(t + 0.55); o2.stop(t + 0.55); };
  const shake = t => { const n = ctx.createBufferSource(), b = ctx.createBuffer(1, 2205, 44100), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = b; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 7200; f.Q.value = 3; const a = ctx.createGain(); a.gain.value = 0.16; n.connect(f); f.connect(a); a.connect(ctx.destination); n.start(t); };
  const E = 659.25, G = 783.99, C = 523.25, D = 587.33, F = 698.46, tune = [E, E, E, 0, E, E, E, 0, E, G, C, D, E, 0, 0, 0, F, F, F, F, F, E, E, E, E, D, D, E, D, 0, G, 0];
  return {
    get on() { return !!timer; },
    toggle() {
      if (timer) { clearInterval(timer); timer = null; return false; }
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      timer = setInterval(() => { const t = ctx.currentTime + 0.03, n = tune[step % tune.length]; shake(t); shake(t + 0.11); if (n) bell(t, n, 0.09); step++; }, 220); return true;
    },
  };
}
