// Verifies the lecture-level tracker build (index_en2_new.html)
const fs = require('fs'), vm = require('vm');
const D = 'C:/Users/abade/Documents/New OpenCode Project/ielts-band7-site/';
const f = process.argv[2] || 'index_en2_new.html';
const out = fs.readFileSync(D + f, 'utf8');

if (/[\u0600-\u06FF]/.test(out)) throw new Error('Arabic characters present');
if (/dir="rtl"/.test(out)) throw new Error('rtl present');
console.log('ENGLISH ONLY: ok');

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
    classList: { add() { }, toggle() { } },
    insertAdjacentHTML(_, h) { if (id === 'parts') hp += h; if (id === 'weeks') hw += h; if (id === 'toc') toc += h; }
  }),
  querySelectorAll: () => []
};
global.window = { addEventListener: () => { }, scrollTo: () => { } };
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
console.log('ALL CHECKS PASSED');
