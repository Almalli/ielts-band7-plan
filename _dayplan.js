// Lays every course item over the 9 weeks x 7 days plan (Sun 20 Dec 2026 -> Sat 20 Feb 2027 = exam day).
// RESTART (20 Dec 2026): items 1.1 - 6.5 are already finished; the remaining core items come from routine.json
// (built by _routine.js: equal daily effort from 21 Dec to 19 Feb), so this page and /routine/ always agree.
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
const ROUTINE = require(D + 'routine.json');
const LAST_DONE = '6.5';
const order = secs.flatMap(s => s.items.map(i => i.id));
const PRE = order.slice(0, order.indexOf(LAST_DONE) + 1);              // finished before the restart
const preSet = new Set(PRE);

// ---- days: day 0 = today (the finished items), days 1..61 = routine course items, day 62 = exam day ----
const days = Array.from({ length: ND }, () => []);
days[0] = PRE.slice();
ROUTINE.days.forEach((d, i) => { if (d.course && d.course.ids) days[i] = d.course.ids.slice(); });
{
  const got = new Set(days.flat());
  const miss = core.filter(i => !got.has(i.id)).map(i => i.id), extra = [...got].filter(id => !core.some(i => i.id === id));
  if (miss.length || extra.length) throw new Error('core mismatch with routine.json: missing ' + miss.join(',') + ' extra ' + extra.join(','));
}
const dm = {}; days.forEach((ids, d) => ids.forEach(id => dm[id] = d));

// ---- checkpoints (replace the old Thursday tests; extra practice is in the daily routine page) ----
const NOTES_AT = {
  0: 'Plan restarted on 20 December 2026: items 1.1 – ' + LAST_DONE + ' were already finished (tick them if they are not ticked yet). The remaining lectures are spread evenly from 21 December to 19 February, the same schedule as the daily routine page (routine/).',
  32: 'Thursday checkpoint: send one essay (Task 2, written in 40 min with what you know so far) for correction and one recorded speaking sample (Part 2 + Part 3, 3–4 min) — decide the exam booking for 20 February from the result',
  60: '🏆 Final Thursday: one full timed mock instead of the usual extra practice — listening 40 min + reading 60 min + Task 1 and 2 in 60 min + a recorded speaking test. Friday is light review only',
  62: '🎯 Exam day — Saturday 20 February 2027: no new study'
};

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

// ---- optional / General-Training sections: spread evenly over the weeks of their track (not the last week) ----
const weekOf = id => Math.floor(dm[id] / 7);
const BUF = Array.from({ length: NW }, () => []);
{
  const w0 = weekOf(core.find(i => i.id.startsWith('13.')).id), m = NW - 1 - w0;
  const list = BUFSEC.slice().sort((a, b) => a - b).flatMap(n => byNum[n].items), tot = list.reduce((a, i) => a + i.e, 0);
  let c = 0;
  list.forEach(i => { const mid = c + i.e / 2; c += i.e; BUF[w0 + Math.min(m - 1, Math.floor(mid / tot * m))].push(i.id); });
}

// ---- build the plan ----
const hm = s => Math.floor(s / 3600) + ' h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0') + ' min';
const plan = WEEKS.map((wk, wi) => {
  const dd = days.slice(wi * 7, wi * 7 + 7);
  const dayNotes = dd.map(() => []);
  dd.forEach((ids, k) => ids.forEach(id => { if (ANCH[id] && (!preSet.has(id) || id === '1.1')) dayNotes[k].push(ANCH[id]); }));
  dd.forEach((ids, k) => { const n = NOTES_AT[wi * 7 + k]; if (n) dayNotes[k].push(n); });
  const nw = dd.map(ids => ids.filter(id => !preSet.has(id)));        // items of the new plan (not the finished ones)
  const all = nw.flat(), sum = all.reduce((a, id) => a + idMap[id].e, 0), active = nw.filter(x => x.length).length;
  const touched = [...new Set(all.map(id => +id.split('.')[0]))];
  const secLines = touched.map(n => {
    const mine = all.filter(id => +id.split('.')[0] === n), tot = byNum[n].items.length;
    const rng = mine.length === tot ? (tot === 1 ? 'the single item' : 'all ' + tot + ' items') : mine.length === 1 ? 'item ' + mine[0] + ' (1 of ' + tot + ')' : 'items ' + mine[0] + ' – ' + mine[mine.length - 1] + ' (' + mine.length + ' of ' + tot + ')';
    return 'Section ' + n + ' — ' + TIT[n] + ': ' + rng;
  });
  const tests = dayNotes.flat().filter(x => /^Thursday|^🏆/.test(x));
  const num = all.length
    ? 'BY THE NUMBER: ' + all.length + ' items • ' + hm(sum) + ' of lectures and practice • ' + touched.length + ' section' + (touched.length > 1 ? 's' : '') + ' • about ' + Math.round(sum / 60 / Math.max(1, active)) + ' min on a normal day'
    : 'BY THE NUMBER: no new lectures';
  return {
    w: wk.w, s: wk.start, e: wk.end, days: dd, buf: BUF[wi], dayNotes,
    h: '~' + (sum / 3600).toFixed(1) + ' h' + (tests.length ? ' + checkpoint' : ''),
    weekItems: [wi === 0 ? 'RESTART WEEK: items ' + PRE[0] + ' – ' + LAST_DONE + ' are already finished; the new plan starts on Monday 21 December' : null, num].filter(Boolean).concat(secLines, tests)
  };
});

// ---- checks and report ----
const used = new Set(), dup = [];
plan.forEach(p => p.days.flat().concat(p.buf).forEach(id => { if (used.has(id)) dup.push(id); used.add(id); }));
const all = secs.flatMap(s => s.items.map(i => i.id));
console.log('assigned', used.size, 'of', all.length, '| duplicates:', dup.join(',') || 'none', '| not scheduled:', all.filter(id => !used.has(id)).join(',') || 'none');
const eff = days.map(ids => Math.round(ids.filter(id => !preSet.has(id)).reduce((a, id) => a + idMap[id].e, 0) / 60));
plan.forEach((p, wi) => console.log('W' + p.w, 'minutes/day=' + eff.slice(wi * 7, wi * 7 + 7).join(','), '| buffer min=' + Math.round(p.buf.reduce((a, id) => a + idMap[id].e, 0) / 60)));
const act = eff.slice(1, 62);
console.log('days 21 Dec - 19 Feb: min', Math.min(...act), 'avg', Math.round(act.reduce((x, y) => x + y, 0) / act.length), 'max', Math.max(...act));
fs.writeFileSync(D + 'dayplan.json', JSON.stringify({ plan, bufSections: { read: READ, write: WRITE, speak: SPEAK }, effortMinutes: EST_MIN, restart: { from: '2026-12-20', lastDone: LAST_DONE } }), 'utf8');
