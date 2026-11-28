// 2026 Allstate CTA Holiday Train schedule, transcribed from transitchicago.com/holidayfleet
// (fetched Nov 27 2026). All times are PM, Chicago time (CST, UTC−6 for the whole run).
const T = (line, from, to, t) => ({ line, from, to, t });
export const SCHEDULE = [
  { date: '2026-11-27', dow: 'FRI', title: 'Orange + Green', trips: [T('O', 'Midway', 'Loop, then Harlem/Lake', '15:00'), T('G', 'Harlem/Lake', 'Cottage Grove', '16:11'), T('G', 'Cottage Grove', 'Loop, then Midway', '17:17')] },
  { date: '2026-11-28', dow: 'SAT', title: 'Green', photos: 'Harlem/Lake 1–2pm · Ashland/63rd 3:35–4:05pm · Cottage Grove 4:45–5:20pm', trips: [T('G', 'Harlem/Lake', 'Ashland/63rd', '14:32'), T('G', 'Cottage Grove', 'Harlem/Lake', '17:30')] },
  { date: '2026-12-01', dow: 'TUE', title: 'Green + Orange', trips: [T('O', 'Midway', 'Loop, then Harlem/Lake', '15:50'), T('G', 'Harlem/Lake', 'Ashland/63rd', '17:30'), T('G', 'Ashland/63rd', 'Halsted, then Midway', '19:55')] },
  { date: '2026-12-02', dow: 'WED', title: 'Orange + Brown', trips: [T('O', 'Midway', 'Loop, then Kimball', '15:08'), T('T', 'Kimball', 'Loop, then Midway', '16:41')] },
  { date: '2026-12-03', dow: 'THU', title: 'Orange + Brown', trips: [T('O', 'Midway', 'Loop, then Kimball', '15:53'), T('T', 'Kimball', 'Loop, then Midway', '17:28')] },
  { date: '2026-12-04', dow: 'FRI', title: 'Orange + Brown', trips: [T('O', 'Midway', 'Loop, then Kimball', '15:08'), T('T', 'Kimball', 'Loop, then Midway', '16:41')] },
  { date: '2026-12-05', dow: 'SAT', title: 'Orange + Brown', photos: 'Kimball 11:30am–12:45pm · Midway 2:25–3:45pm', trips: [T('T', 'Kimball', 'Loop, then Midway', '13:13'), T('O', 'Midway', 'Loop, then Kimball', '16:21'), T('T', 'Kimball', 'Loop, then Midway', '17:50')] },
  { date: '2026-12-08', dow: 'TUE', title: 'Pink', trips: [T('V', '54th/Cermak', 'Loop', '14:46'), T('V', 'Loop (Clark/Lake)', '54th/Cermak', '15:08'), T('V', '54th/Cermak', 'Loop', '16:11'), T('V', 'Loop (Clark/Lake)', '54th/Cermak', '16:38')] },
  { date: '2026-12-09', dow: 'WED', title: 'Pink', trips: [T('V', '54th/Cermak', 'Loop', '15:06'), T('V', 'Loop (Clark/Lake)', '54th/Cermak', '15:33'), T('V', '54th/Cermak', 'Loop', '16:53'), T('V', 'Loop (Clark/Lake)', '54th/Cermak', '17:15')] },
  { date: '2026-12-10', dow: 'THU', title: 'Blue', trips: [T('B', "O'Hare", 'Forest Park', '15:17'), T('B', 'Forest Park', "O'Hare", '16:56')] },
  { date: '2026-12-11', dow: 'FRI', title: 'Blue', trips: [T('B', "O'Hare", 'Forest Park', '16:17'), T('B', 'Forest Park', "O'Hare", '17:56')] },
  { date: '2026-12-12', dow: 'SAT', title: 'Pink + Blue', photos: '54th/Cermak 12:30–1:20pm · Forest Park 2:45–3:40pm · O’Hare 5:45–6:45pm', trips: [T('B', 'Racine', 'Forest Park', '14:08'), T('B', 'Forest Park', "O'Hare", '15:56')] },
  { date: '2026-12-15', dow: 'TUE', title: 'Red', trips: [T('R', 'Howard', '95th/Dan Ryan', '14:43'), T('R', '95th/Dan Ryan', 'Howard', '16:19')] },
  { date: '2026-12-16', dow: 'WED', title: 'Purple', trips: [T('P', 'Howard', 'Linden', '15:15'), T('P', 'Linden', 'Loop, via express', '15:50'), T('P', 'Loop (Merchandise Mart)', 'Linden', '16:53'), T('P', 'Linden', 'Howard', '18:00')] },
  { date: '2026-12-17', dow: 'THU', title: 'Red', trips: [T('R', 'Howard', '95th/Dan Ryan', '15:13'), T('R', '95th/Dan Ryan', 'Howard', '16:46')] },
  { date: '2026-12-18', dow: 'FRI', title: 'Purple', trips: [T('P', 'Howard', 'Linden', '15:45'), T('P', 'Linden', 'Loop, via express', '16:20'), T('P', 'Loop (Merchandise Mart)', 'Linden', '17:23'), T('P', 'Linden', 'Howard', '18:20')] },
  { date: '2026-12-19', dow: 'SAT', title: 'Red + Purple', photos: 'Howard 11:15am–12pm · 95th 1:45–2:45pm · Linden 5–6:10pm', trips: [T('R', 'Howard', '95th/Dan Ryan', '12:36'), T('R', '95th/Dan Ryan', 'Linden', '15:21'), T('P', 'Linden', 'Howard', '18:21')] },
  { date: '2026-12-22', dow: 'TUE', title: 'Yellow', note: 'Every Yellow Line train is a 2-car Holiday Train', trips: [T('Y', 'Howard', 'Dempster-Skokie (until 6:53)', '15:08'), T('Y', 'Dempster-Skokie', 'Howard (until 7:16)', '15:31')] },
];
for (const d of SCHEDULE) {
  for (const t of d.trips) t.at = Date.parse(`${d.date}T${t.t}:00-06:00`);
  d.start = d.trips[0].at;
  d.end = d.trips[d.trips.length - 1].at + (d.date === '2026-12-22' ? 4.2 : 1.6) * 3600e3; // rough end of the last trip
}

export const fmtTime = ms => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }).format(ms);
export const fmtDay = ms => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric' }).format(ms);
export const chicagoClock = ms => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(ms);

// What the timetable says about "now": the day in progress (if any) and the next departure.
export function scheduleStatus(now = Date.now()) {
  const today = SCHEDULE.find(d => now >= d.start - 20 * 60e3 && now <= d.end) || null;
  let next = null;
  for (const d of SCHEDULE) { for (const t of d.trips) if (t.at > now) { next = { day: d, trip: t }; break; } if (next) break; }
  return { today, next, seasonOver: !today && !next };
}
export function countdown(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60, p = n => String(n).padStart(2, '0');
  return (d ? d + 'd ' : '') + `${p(h)}:${p(m)}:${p(ss)}`;
}
