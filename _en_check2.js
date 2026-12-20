// Verifies the lecture-level tracker build (index_en2_new.html)
const fs = require('fs'), vm = require('vm');
const D = __dirname + '/';
const f = process.argv[2] || 'index_en2_new.html';
const out = fs.readFileSync(D + f, 'utf8');

// Arabic is allowed only inside the routine link (marked <!--AR-->…<!--/AR--> and /*AR*/…/*/AR*/)
const outEn = out.replace(/<!--AR-->[\s\S]*?<!--\/AR-->/g, '').replace(/\/\*AR\*\/[\s\S]*?\/\*\/AR\*\//g, '');
if (/[\u0600-\u06FF]/.test(outEn)) throw new Error('Arabic characters present outside the routine link');
if (/dir="rtl"/.test(outEn)) throw new Error('rtl present outside the routine link');
console.log('ENGLISH ONLY: ok (Arabic only inside the routine link)');

const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length !== 2) throw new Error('script blocks=' + scripts.length);
new vm.Script(scripts[0]); new vm.Script(scripts[1]);
console.log('JS SYNTAX OK');

const S = eval(scripts[0].match(/const SECTIONS=(\[[\s\S]*?\]);\n/)[1]);
const W = eval(scripts[0].match(/const WEEKS=(\[[\s\S]*?\]);\n/)[1]);
const PLAN = eval(scripts[0].match(/const PLAN=(\[[\s\S]*?\]);\n/)[1]);
if (S.length !== 35) throw new Error('sections=' + S.length);
if (S.some((s, i) => s.n !== i + 1)) throw new Error('section numbering broken');
const items = S.reduce((a, s) => a + s.items.length, 0);
if (items !== 582) throw new Error('items=' + items);
if (W.length !== 9) throw new Error('weeks=' + W.length);
const dts = W.map(w => new Date(w.s + 'T00:00:00'));
if (dts.some((x, i) => i && x - dts[i - 1] !== 7 * 864e5)) throw new Error('week gap mismatch');
const parts = new Set(S.map(s => s.part));
if (parts.size !== 8) throw new Error('parts=' + parts.size);
if (PLAN.length !== 9) throw new Error('plan weeks=' + PLAN.length);
if (PLAN.some(p => p.days.length !== 7)) throw new Error('every week must have 7 days');
console.log('DATA OK: 35 sections, ' + items + ' items, 8 parts, 9 contiguous weeks, day plan for 9x7 days');

// day plan must schedule every item exactly once
const seen = {};
let scheduled = 0;
PLAN.forEach(p => {
  p.days.forEach(d => d.forEach(id => { if (seen[id]) throw new Error('item twice: ' + id); seen[id] = 1; scheduled++; }));
  (p.buf || []).forEach(id => { if (seen[id]) throw new Error('item twice (buf): ' + id); seen[id] = 1; scheduled++; });
});
const allIds = new Set(S.flatMap(s => s.items.map(i => i[0])));
if (scheduled !== allIds.size) throw new Error('scheduled ' + scheduled + ' of ' + allIds.size);
allIds.forEach(id => { if (!seen[id]) throw new Error('item not scheduled: ' + id); });
console.log('DAY PLAN OK: every one of ' + scheduled + ' items appears in exactly one day/buffer');

let hp = '', hw = '', toc = ''; const els = {};
global.localStorage = { getItem: () => null, setItem: () => { } };
global.document = {
  getElementById: id => els[id] || (els[id] = {
    innerHTML: '', style: {}, textContent: '',
    classList: { add() { }, remove() { }, toggle() { } }, setAttribute() { }, hidden: true,
    insertAdjacentHTML(_, h) { if (id === 'parts') hp += h; if (id === 'weeks') hw += h; if (id === 'toc') toc += h; }
  }),
  querySelectorAll: () => []
};
global.window = { addEventListener: () => { }, scrollTo: () => { } };
global.location = { hash: '' };
global.confirm = () => false;
new vm.Script(scripts[0]).runInNewContext(globalThis, { console });

const cbs = (hp.match(/<input type="checkbox" data-k=/g) || []).length;
const cards = (hp.match(/<div class="card" id="sec/g) || []).length;
const wk = (hw.match(/<div class="week" id="wk/g) || []).length;
const links = (toc.match(/<a id='tn/g) || []).length;
const dayDivs = (hw.match(/<div class="day"/g) || []).length;
const dayCbs = (hw.match(/<input type="checkbox" data-k=/g) || []).length;
const bufBlocks = (hw.match(/<details class="buf"/g) || []).length;
const notes = (hw.match(/class="daynote"/g) || []).length;
console.log('FAKE DOM: cards=' + cards + ' lectureCheckboxes=' + cbs + ' weeks=' + wk + ' tocLinks=' + links +
  ' dayCards=' + dayDivs + ' dayCheckboxes=' + dayCbs + ' buffers=' + bufBlocks + ' dayNotes=' + notes);
if (cards !== 35 || cbs !== 582 || wk !== 9 || links !== 35) throw new Error('render counts wrong');
if (dayDivs !== 63) throw new Error('day cards=' + dayDivs);
if (dayCbs !== 582) throw new Error('day checkboxes=' + dayCbs);
// layout: daily tracking first, the section list last
if (out.indexOf('id="daily"') < 0 || out.indexOf('id="sections"') < 0 || out.indexOf('id="daily"') > out.indexOf('id="sections"')) throw new Error('layout: daily tracking must come before the section list');
if (out.indexOf('id="weeks"') > out.indexOf('id="parts"')) throw new Error('layout: weeks container must come before the sections container');
console.log('LAYOUT OK: daily tracking first, 35 sections last');

// equal effort from 21 Dec to 19 Feb (day 0 = the finished items, last day = exam day): every active day within +-25% of the average
const eff = {}; S.forEach(s => s.items.forEach(i => eff[i[0]] = i[6]));
const preIds = new Set(PLAN[0].days[0]);
const mins = PLAN.flatMap(p => p.days.map(ids => ids.filter(id => !preIds.has(id)).reduce((a, id) => a + eff[id], 0) / 60));
const norm = mins.slice(1, 62);
const av = a => a.reduce((x, y) => x + y, 0) / a.length;
if (norm.some(x => x <= 0)) throw new Error('an empty study day between 21 Dec and 19 Feb');
if (mins[62] !== 0) throw new Error('exam day must be empty');
if (Math.min(...norm) < av(norm) * 0.75 || Math.max(...norm) > av(norm) * 1.25) throw new Error('daily load not balanced: ' + Math.min(...norm) + '..' + Math.max(...norm));
if (!(PLAN[0].days[0].includes('1.1') && PLAN[0].days[0].includes('6.5') && !PLAN[0].days[0].includes('6.6'))) throw new Error('day 0 must hold items 1.1 .. 6.5');
if (!PLAN[0].days[1].includes('6.6')) throw new Error('6.6 must open the plan on 21 December');
if (PLAN[0].s !== '2026-12-20' || PLAN[8].e !== '2027-02-20') throw new Error('plan dates wrong');
console.log('BALANCE OK: study days 21 Dec – 19 Feb ' + Math.round(Math.min(...norm)) + '–' + Math.round(Math.max(...norm)) + ' min (avg ' + Math.round(av(norm)) + '), day 0 = finished items, exam day empty');
// daily routine link: the old catch-up panel is gone, a link to routine/ replaces it (placed before the daily tracking)
if (out.indexOf('id="routineBtn"') < 0 || out.indexOf('id="routineBtn"') > out.indexOf('id="daily"')) throw new Error('routine link missing or misplaced');
if (!/id="routineBtn"[^>]*href="routine\/"|href="routine\/"[^>]*id="routineBtn"/.test(out)) throw new Error('routine link has no href routine/');
if (!/id="headRoutine"/.test(out) && !/href="routine\/" id="headRoutine"/.test(out)) throw new Error('header routine link missing');
if (/id="catchBtn"|id="catchup"|const CATCH=/.test(out)) throw new Error('old catch-up panel still present');
console.log('ROUTINE LINK OK: header link + button to routine/, old catch-up panel removed');
console.log('ALL CHECKS PASSED');
