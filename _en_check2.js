// Verifies the lecture-level tracker build (index_en2_new.html)
const fs = require('fs'), vm = require('vm');
const D = __dirname + '/';
const f = process.argv[2] || 'index_en2_new.html';
const out = fs.readFileSync(D + f, 'utf8');

// Arabic is allowed only inside the catch-up panel (marked <!--AR-->…<!--/AR--> and /*AR*/…/*/AR*/)
const outEn = out.replace(/<!--AR-->[\s\S]*?<!--\/AR-->/g, '').replace(/\/\*AR\*\/[\s\S]*?\/\*\/AR\*\//g, '');
if (/[\u0600-\u06FF]/.test(outEn)) throw new Error('Arabic characters present outside the catch-up panel');
if (/dir="rtl"/.test(outEn)) throw new Error('rtl present outside the catch-up panel');
console.log('ENGLISH ONLY: ok (Arabic only inside the catch-up panel)');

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

// equal effort: every normal day within +-25% of the average, test days about half
const eff = {}; S.forEach(s => s.items.forEach(i => eff[i[0]] = i[6]));
const mins = PLAN.flatMap(p => p.days.map((ids, k) => ({ m: ids.reduce((a, id) => a + eff[id], 0) / 60, test: (p.dayNotes[k] || []).some(n => /^Thursday|^🏆/.test(n)) })));
const norm = mins.filter(x => !x.test).map(x => x.m), half = mins.filter(x => x.test).map(x => x.m);
const av = a => a.reduce((x, y) => x + y, 0) / a.length;
if (Math.min(...norm) < av(norm) * 0.75 || Math.max(...norm) > av(norm) * 1.25) throw new Error('daily load not balanced: ' + Math.min(...norm) + '..' + Math.max(...norm));
if (Math.max(...half) > av(norm) * 0.75) throw new Error('test days too heavy');
console.log('BALANCE OK: normal days ' + Math.round(Math.min(...norm)) + '–' + Math.round(Math.max(...norm)) + ' min (avg ' + Math.round(av(norm)) + '), test days ' + Math.round(Math.min(...half)) + '–' + Math.round(Math.max(...half)) + ' min');
// catch-up panel: hidden behind a button, placed before the daily tracking, 11 day cards, all items belong to the course
if (out.indexOf('id="catchBtn"') < 0 || out.indexOf('id="catchup"') < 0 || out.indexOf('id="catchBtn"') > out.indexOf('id="daily"')) throw new Error('catch-up button/panel missing or misplaced');
if (!/id="catchup"[^>]*\bhidden\b/.test(out)) throw new Error('catch-up panel must be hidden by default');
const CT = JSON.parse(scripts[0].match(/const CATCH=(\{[\s\S]*?\});\nconst CTY/)[1]);
if (CT.days.length < 5) throw new Error('catch-up days=' + CT.days.length);
CT.days.flatMap(d => d.ids).forEach(id => { if (!allIds.has(id)) throw new Error('catch-up item not in course: ' + id); });
if (new Set(CT.days.flatMap(d => d.ids)).size !== CT.days.flatMap(d => d.ids).length) throw new Error('catch-up item twice');
console.log('CATCH-UP OK: button + hidden panel before the daily tracking, ' + CT.days.length + ' days, ' + CT.days.reduce((a, d) => a + d.ids.length, 0) + ' items, ends ' + CT.end);
console.log('ALL CHECKS PASSED');
