// Distributes every course item over the 9 weeks x 7 days plan (Fri -> Thu) with EQUAL daily effort.
// Effort of an item = its length on the course page; items without a length are counted with a fixed estimate
// (practice task 20 min, role play 10 min, quiz 3 min, note 1 min) so writing and speaking days are not under-counted.
// Core items fill the 63 days in course order; Thursday is a half day (timed test / timed writing) and a Thursday
// without a test is a full day. Optional and General-Training sections go to the weekly buffer, spread evenly.
const fs = require('fs');
const D = __dirname + '/';
const { WEEKS, TIT } = require(D + '_en_data.js');
const lines = fs.readFileSync(D + 'syllabus_raw.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const EST_MIN = { P: 20, R: 10, Q: 3, A: 1, V: 0 };
const toSec = d => { const m = String(d).split(':').map(Number); return m.length === 2 && !isNaN(m[0]) ? m[0] * 60 + m[1] : 0; };
const secs = [];
for (const ln of lines) {
  const p = ln.split('|');
  if (p[0].startsWith('#')) secs.push({ n: +p[0].slice(1), items: [] });
  else {
    const ty = (p[3] || '').replace('*', ''), s = toSec(p[2]);
    secs[secs.length - 1].items.push({ id: p[0], s, ty, e: s > 0 ? s : (EST_MIN[ty] || 0) * 60 });
  }
}
const byNum = {}; secs.forEach(s => byNum[s.n] = s);
const idMap = {}; secs.forEach(s => s.items.forEach(i => idMap[i.id] = i));
const READ = [16, 18, 19, 20, 21, 22], WRITE = [23, 25, 26, 27], SPEAK = [35];
const BUFSEC = READ.concat(WRITE, SPEAK);
const core = secs.filter(s => !BUFSEC.includes(s.n)).flatMap(s => s.items);
const NW = 9, ND = NW * 7;

// ---- Thursday tests / timed sessions: each one is placed on the first Thursday after its prerequisite is finished ----
const TESTS = [
  { after: { sec: [5] }, t: 'Thursday test: Listening Section 1 from Cambridge 18 under 10-minute timing (10 questions) — target 8/10 = band 7.5' },
  { after: { sec: [6] }, t: 'Thursday test: Listening Section 2 in full (10 questions × 10 min) — target 6/10 = band 6.5' },
  { after: { sec: [7, 8] }, t: 'Thursday test: Sections 3 and 4 back to back, timed 20 min (20 questions) — target 12/20 each = band 6.0' },
  { after: { sec: [9, 10, 11, 12] }, t: 'Thursday test: full Cambridge 18 listening — 40 questions × 40 min — target 30/40 = band 7.0. Error log: classify all 40 questions (spelling / meaning / lost timing) and send it with your band' },
  { after: { item: ['15.46'] }, t: 'Thursday test: two texts from Cambridge 16 in 40 min each (40 questions) — target 25/40 = band 6.0' },
  { after: { sec: [15, 17] }, t: 'Thursday test: full Reading in 60 min (40 questions) — target 27/40' },
  { after: { sec: [24] }, t: 'Thursday writing: 2 × Task 1, 20 min each (150+ words) — both are sent for correction' },
  { after: { sec: [29] }, t: 'Thursday writing: 3 × Task 2 in 40 min each (250+ words): Agree/Disagree, then Discussion, then Problem-Solution — all three sent for correction' }
];
const FINAL = { after: { sec: [34] }, t: '🏆 Final Thursday: 3 continuous hours — listening 40 min + reading 60 min + Task 1 and 2 in 60 min + recorded speaking → send it for a full band estimate and the 21 February booking decision' };

// ---- notes tied to the lecture they belong to (they follow that lecture to whatever day it lands on) ----
const ANCH = {
  '1.1': 'Every day: 30 min general listening + 15 new AWL words',
  '1.3': 'Section 1: download the two attachments (syllabus map + two study plans) — keep Cambridge IELTS 7–19 handy',
  '2.1': 'Section 2 (4 lectures): Academic vs General, paper vs computer, the 2026 format update, plus exam-anxiety and study-skill posts',
  '3.1': 'Section 3: 3 tests — grammar + Academic Word List + CEFR level — write your result down and send the three diagnostic scores to me',
  '4.5': 'Section 4: download the IELTS spelling list and test yourself on it (50 words)',
  '5.1': 'Section 5 (3h 42m): pre-test, micro-skills, three strategy lectures, seven guided exercises',
  '5.2': 'British Council diagnostic: finish test 1 in full (40 questions) — keep test 2 for the delayed post-test',
  '5.3': 'Daily 10 min drill from now on: names, dates, numbers, prices, postal codes',
  '5.7': 'Solve the 7 Cambridge guided exercises (13T1, 9T4, 14T4, 11T3, 16T2, 6T2, 17T1) — 10 questions each, then watch the solution',
  '6.1': 'Section 6 (4h 1m): question language recognition, four strategy lectures, the map pack',
  '6.6': 'Solve the 5 exercises: Cambridge 9T3 (map), 12T5, 10T4, Official Guide T2, Cambridge Trainer 2 T4',
  '6.12': 'Write the map terminology list (30+ words: north, opposite, adjoining, next to…)',
  '6.14': 'Do the three map practice sessions: maps 1–3, then 4–6, then 7–9 (9 maps)',
  '7.1': 'Section 7: three strategy lectures, then 7 exercises: 14T4, 18T3, Guide T3, 13T1, Guide T2, 15T3, 8T1',
  '7.5': 'Paraphrase notebook: at least 30 lines (question ↔ the line in the audio) — two lines per exercise',
  '8.1': 'Section 8: recognition lecture, then 7 exercises: 13T4, Guide T6, 8T2, 18T4, 17T4, 7T4, 6T1',
  '9.1': 'Section 9: three lectures on MCQ-A, then four on MCQ-B — solve first, then watch the solution',
  '10.1': 'Section 10: the one-to-three-words rule, grammatical completion, spelling',
  '11.1': 'Section 11: two full tests (40 questions × 40 min each) marked with the official answer keys, then section 12 extra practice',
  '13.1': 'Sections 13 and 14: the exact-question rules and the full synonym scanning drill',
  '15.2': 'After each lecture: solve 10–15 questions of the same type from Cambridge 12 immediately. First half: True/False/Not Given, Yes/No/Not Given, completion (sentences, tables, notes, flow charts)',
  '15.47': 'Second half of section 15: Matching Headings, Features/Names, Which Paragraph (do it last), Summary, Sentence Endings, labelling maps',
  '17.1': 'Section 17: two complete mock tests — 40 questions × 60 min each (send one to me)',
  '24.1': 'Section 24 (5h 50m): line, bar and pie charts, before/after maps, processes, trend language (rose / a twofold increase)',
  '24.4': 'Structure of Task 1: paraphrased introduction + Overview without numbers + comparison details',
  '24.5': 'Write your first Task 1 from Cambridge 15 in 20 min (150+ words) — send it for correction',
  '28.1': 'Section 28 (1h 24m): the four criteria and the five essay types',
  '29.1': 'Section 29 (4h 17m): 5 min plan → body → introduction/conclusion → 4 min review',
  '30.1': 'Section 30 (1h 28m): the four speaking criteria and the never-say-yes-or-no rule',
  '31.1': 'Section 31: record 15 Part 1 answers (30–40 seconds each)',
  '32.1': 'Section 32: write your four ready stories (person / place / event / object) + 6 cue cards at 1 min prep + 2 min talk',
  '33.1': 'Section 33: 10 Part 3 questions with the structure opinion + reason + example + tense comparison — recorded',
  '34.2': 'Section 34: two complete AI speaking simulations (11–14 minutes each); optional section 35 for student test reviews'
};
Object.keys(ANCH).forEach(id => { if (!idMap[id]) throw new Error('unknown anchor ' + id); });

// ---- equal-effort assignment of the core items to the days ----
function assign(weights) {
  const tot = core.reduce((a, i) => a + i.e, 0), W = weights.reduce((a, x) => a + x, 0);
  const cumW = []; weights.reduce((a, x, k) => (cumW[k] = a + x, a + x), 0);
  const days = Array.from({ length: ND }, () => []);
  let c = 0, d = 0;
  core.forEach(i => {
    const mid = c + i.e / 2; c += i.e;
    while (d < ND - 1 && mid > tot * cumW[d] / W) d++;
    days[d].push(i.id);
  });
  return days;
}
const dayOf = days => { const m = {}; days.forEach((ids, d) => ids.forEach(id => m[id] = d)); return m; };
function place(days) {
  const m = dayOf(days);
  const done = a => Math.max(...(a.sec || []).flatMap(n => core.filter(i => i.id.startsWith(n + '.')).map(i => m[i.id])), ...(a.item || []).map(id => m[id]));
  const res = []; let used = -1;
  TESTS.forEach(t => {
    const need = done(t.after);
    const k = Math.max(used + 1, Math.ceil((need - 6) / 7), 0);
    if (k > 7) throw new Error('test cannot fit: ' + t.t);
    res.push(k); used = k;
  });
  if (done(FINAL.after) > 62) throw new Error('final mock before the end of section 34');
  res.push(8);
  return res;
}
let has = Array(NW).fill(true), days, tp;
for (let it = 0; it < 8; it++) {
  const w = Array.from({ length: ND }, (_, d) => d % 7 === 6 ? (has[(d - 6) / 7] ? 0.5 : 1) : 1);
  days = assign(w); tp = place(days);
  const nh = Array(NW).fill(false); tp.forEach(k => nh[k] = true);
  if (nh.join() === has.join()) break;
  has = nh;
}
if (days.some(x => !x.length)) throw new Error('an empty day exists');
const dm = dayOf(days);

// ---- optional / General-Training sections: spread evenly over the weeks of their track ----
const weekOf = id => Math.floor(dm[id] / 7);
const BUF = Array.from({ length: NW }, () => []);
{
  // one list in course order, spread evenly over the weeks from the start of Academic Reading to the last week
  const w0 = weekOf(core.find(i => i.id.startsWith('13.')).id), m = NW - w0;
  const list = BUFSEC.slice().sort((a, b) => a - b).flatMap(n => byNum[n].items), tot = list.reduce((a, i) => a + i.e, 0);
  let c = 0;
  list.forEach(i => { const mid = c + i.e / 2; c += i.e; BUF[w0 + Math.min(m - 1, Math.floor(mid / tot * m))].push(i.id); });
}

// ---- build the plan ----
const hm = s => Math.floor(s / 3600) + ' h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0') + ' min';
const plan = WEEKS.map((wk, wi) => {
  const dd = days.slice(wi * 7, wi * 7 + 7);
  const dayNotes = dd.map(() => []);
  dd.forEach((ids, k) => ids.forEach(id => { if (ANCH[id]) dayNotes[k].push(ANCH[id]); }));
  TESTS.forEach((t, ti) => { if (tp[ti] === wi) dayNotes[6].push(t.t); });
  if (tp[TESTS.length] === wi) dayNotes[6].push(FINAL.t);
  const all = dd.flat(), sum = all.reduce((a, id) => a + idMap[id].e, 0);
  const touched = [...new Set(all.map(id => +id.split('.')[0]))];
  const secLines = touched.map(n => {
    const mine = all.filter(id => +id.split('.')[0] === n), tot = byNum[n].items.length;
    const rng = mine.length === tot ? (tot === 1 ? 'the single item' : 'all ' + tot + ' items') : mine.length === 1 ? 'item ' + mine[0] + ' (1 of ' + tot + ')' : 'items ' + mine[0] + ' – ' + mine[mine.length - 1] + ' (' + mine.length + ' of ' + tot + ')';
    return 'Section ' + n + ' — ' + TIT[n] + ': ' + rng;
  });
  const tests = dayNotes[6].filter(x => /^Thursday|^🏆/.test(x));
  return {
    w: wk.w, s: wk.start, e: wk.end, days: dd, buf: BUF[wi], dayNotes,
    h: '~' + (sum / 3600).toFixed(1) + ' h' + (tests.length ? ' + Thursday test' : ''),
    weekItems: ['BY THE NUMBER: ' + all.length + ' items • ' + hm(sum) + ' of lectures and practice • ' + touched.length + ' section' + (touched.length > 1 ? 's' : '') + ' • about ' + Math.round(sum / 60 / 6.5) + ' min on a normal day (Thursday is a half day)'].concat(secLines, tests)
  };
});

// ---- checks and report ----
const used = new Set(), dup = [];
plan.forEach(p => p.days.flat().concat(p.buf).forEach(id => { if (used.has(id)) dup.push(id); used.add(id); }));
const all = secs.flatMap(s => s.items.map(i => i.id));
console.log('assigned', used.size, 'of', all.length, '| duplicates:', dup.join(',') || 'none', '| not scheduled:', all.filter(id => !used.has(id)).join(',') || 'none');
const eff = days.map(ids => Math.round(ids.reduce((a, id) => a + idMap[id].e, 0) / 60));
plan.forEach((p, wi) => console.log('W' + p.w, 'minutes/day=' + eff.slice(wi * 7, wi * 7 + 7).join(','), '| buffer min=' + Math.round(p.buf.reduce((a, id) => a + idMap[id].e, 0) / 60), '| tests: Thu', tp.map((k, i) => k === wi ? i + 1 : 0).filter(Boolean).join(',') || '-'));
const full = eff.filter((_, d) => d % 7 !== 6 || !has[(d - 6) / 7]), half = eff.filter((_, d) => d % 7 === 6 && has[(d - 6) / 7]);
const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
console.log('full days: min', Math.min(...full), 'avg', avg(full), 'max', Math.max(...full), '| Thursday test days: min', Math.min(...half), 'avg', avg(half), 'max', Math.max(...half));
fs.writeFileSync(D + 'dayplan.json', JSON.stringify({ plan, bufSections: { read: READ, write: WRITE, speak: SPEAK }, effortMinutes: EST_MIN }), 'utf8');
