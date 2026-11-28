# 🎄🚂 Chicago Holiday Train Tracker

An unofficial, fan-made, aggressively maximalist live tracker for Chicago's CTA Holiday Train.

- **Live position.** Polls CTA Train Tracker's public map feed and follows the train CTA flags as the Holiday Train. Between CTA's reports the position is *estimated*: the last fix is snapped onto the real track shape and the train is moved along the rails so it reaches each upcoming platform at its predicted time.
- **3D train.** A procedural six-car 'L' train with Santa's flatcar (sleigh, reindeer, trees) built in three.js. The scenery scrolls at the estimated speed and the next station's platform arrives at the estimated distance.
- **Navier–Stokes streaks.** A GPU stable-fluids solver (WebGL2) draws candy-striped ribbons that trail the train on the 3D view and the map. Move the mouse to stir them.
- **Map of the whole 'L'.** All eight lines, every station, and every real train currently running.
- **Chatter.** Latest public posts about the train from Bluesky and Mastodon.
- **Everything else.** Tickers, fictional seals, slogans, the full 2026 schedule, and an optional jingle button.

When the Holiday Train is not on CTA's tracker, the page says so, counts down to the next scheduled run, and shows a clearly labelled **simulated** preview. It switches to live on its own when the train appears. "Deputize a real train" follows a regular train with live data instead.

## Run it

Requires Node.js 18 or newer.

```
npm install
node server.js
```

Then open <http://localhost:1225>. Set `PORT` to use a different port.

The small server exists because CTA's feed sends no CORS headers, so a browser can't read it directly. It serves the site and proxies three things: train positions, CTA service alerts, and the social posts.

### Optional: posts from X

X only serves posts to paid API keys. If you have one, start the server with it and X posts are added to the chatter panel:

```
X_BEARER_TOKEN=your-token node server.js
```

## Data sources

| What | Where it comes from |
| --- | --- |
| Train positions and arrival predictions | CTA Train Tracker's public map feed (`transitchicago.com/traintracker/PredictionMap/`) |
| Track shapes and stations (`public/data/network.json`) | The same CTA map service |
| Service alerts | CTA Customer Alerts API |
| Schedule (`public/js/schedule.js`) | Transcribed by hand from `transitchicago.com/holidayfleet` on Nov 27, 2026 |
| Posts | Bluesky and Mastodon public search |

## Caveats

- The position between CTA's reports is an estimate, not a measurement.
- The schedule is a snapshot and CTA can change it. Check CTA before you head out.
- CTA's map feed is undocumented and could change or disappear.
- Not affiliated with, endorsed by, or operated by the Chicago Transit Authority or the Holiday Train's sponsor.
- The seals, medals, gigajingles and reindeer-power are jokes.
