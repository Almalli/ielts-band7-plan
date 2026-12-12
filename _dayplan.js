// Distributes every course item over the 9 weeks x 7 days plan (Fri -> Thu)
// Core items go to day cards; optional / General-track sections go to a marked buffer.
const fs = require('fs');
const D = 'C:/Users/abade/Documents/New OpenCode Project/ielts-band7-site/';
const lines = fs.readFileSync(D + 'syllabus_raw.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const secs = [];
for (const ln of lines) {
  const p = ln.split('|');
  if (p[0].startsWith('#')) secs.push({ n: +p[0].slice(1), title: p[1], items: [] });
  else secs[secs.length - 1].items.push({ id: p[0], t: p[1], d: p[2], s: toSec(p[2]), ty: (p[3] || '').replace('*', '') });
}
function toSec(d) { const m = String(d).split(':').map(Number); return m.length === 2 && !isNaN(m[0]) ? m[0] * 60 + m[1] : 0; }
const byNum = {}; secs.forEach(s => byNum[s.n] = s);
const idsOf = (n, a, b) => byNum[n].items.slice(a, b).map(i => i.id);
const range = (n) => idsOf(n, 0, byNum[n].items.length);

const WK = [
  range(1).concat(range(2), range(3), range(4)),                          // W1
  range(5),                                                              // W2
  range(6),                                                              // W3
  range(7).concat(range(8)),                                             // W4
  range(9).concat(range(10), range(11), range(12)),                       // W5
  range(13).concat(range(14), idsOf(15, 0, 46)),                          // W6
  idsOf(15, 46, 92).concat(range(17), idsOf(24, 0, 4)),                   // W7
  idsOf(24, 4, 33).concat(range(28), range(29)),                          // W8
  range(30).concat(range(31), range(32), range(33), range(34))            // W9
];
const BUF = { 6: [18, 19], 7: [16, 20, 21, 22], 8: [23, 25, 26, 27], 9: [35] };

const idMap = {}; secs.forEach(s => s.items.forEach(i => idMap[i.id] = i));
const WEEKS = require(D + '_en_data.js').WEEKS;

const plan = [];
let used = new Set();
WK.forEach((list, wi) => {
  const wk = wi + 1;
  const tot = list.reduce((a, id) => a + idMap[id].s, 0);
  const w = [1, 1, 1, 1, 1, 1, 0.5];
  const sw = w.reduce((a, x) => a + x, 0);
    // prefix-sum fill: each day takes items until it reaches its share of the week's minutes;
  // when items run short for the days left it forces a new day so nothing is left empty
  const days = [];
  const n = list.length;
  let k = 0, acc = 0;
  let tq = (tot * w[0]) / sw;
  list.forEach((id, idx) => {
    const left = n - idx;
    const daysLeft = 6 - k;
    if (k < 6 && (acc >= tq || left <= daysLeft)) {
      k++; acc = 0; tq = (tot * w[k]) / sw;
    }
    if (!days[k]) days[k] = [];
    days[k].push(id);
    acc += idMap[id].s;
  });
  while (days.length < 7) days.push([]);
  const buf = (BUF[wk] || []).flatMap(n => range(n));
  buf.forEach(id => used.add(id));
  list.forEach(id => used.add(id));
  // attach the week's written notes to the day they belong to (Thursday note -> day 7)
  const notes = WEEKS[wi].items.slice(1);
  const dayNotes = [[], [], [], [], [], [], []];
  let cur = 0;
  notes.forEach(n => {
    if (/^Every day/i.test(n)) dayNotes[0].push(n);
    else if (/Thursday|🏆/.test(n)) dayNotes[6].push(n);
    else { while (cur < 6 && dayNotes[cur].length) cur++; if (cur < 6) dayNotes[cur].push(n); }
  });
  plan.push({ w: wk, s: WEEKS[wi].start, e: WEEKS[wi].end, days, buf, dayNotes });
});
const total = secs.reduce((a, s) => a + s.items.length, 0);
console.log('assigned', used.size, 'of', total, '| unique ok =', used.size === total);
const seen = {}; const dup = [];
WK.concat(Object.values(BUF).map(a => a.flatMap(n => range(n)))).flat().forEach(id => { if (seen[id]) dup.push(id); seen[id] = 1; });
console.log('duplicates:', dup.join(',') || 'none');
const all = new Set(secs.flatMap(s => s.items.map(i => i.id)));
console.log('not scheduled:', [...all].filter(id => !used.has(id)).join(',') || 'none');
plan.forEach(p => {
  const sec = p.days.reduce((a, d) => a + d.reduce((x, id) => x + idMap[id].s, 0), 0);
  console.log('W' + p.w, 'days=' + p.days.map(d => d.length).join(','), 'time=' + (sec / 60).toFixed(0) + 'min',
    'buf=' + p.buf.length, 'dayNotes=' + p.dayNotes.map(x => x.length).join(','),
    'minutes=' + p.days.map(d => Math.round(d.reduce((x, id) => x + idMap[id].s, 0) / 60)).join(','));
});
console.log('split15 ->', plan[5].days[6][0], '|', plan[6].days[0][0]);
console.log('W6 last of day1:', plan[5].days[6].slice(-2).map(i => i).join(','));
fs.writeFileSync(D + 'dayplan.json', JSON.stringify({ plan, bufSections: BUF }), 'utf8');
