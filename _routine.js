// Daily routine plan (Arabic): course from AFTER (equal effort to END), vocab 61 days, grammar L0->L1 (2/day), writing L1->L2 (2/day), outside practice by course section.
const fs = require('fs'), D = __dirname + '/';
const AFTER = '6.5', TODAY = '2026-12-20', C_START = '2026-12-21', S_START = '2026-12-22', V_END = '2027-02-18', END = '2027-02-19', EXAM = '2027-02-20';
const EST = { P: 20, R: 10, Q: 3, A: 1, V: 0 };
const BUF = [16, 18, 19, 20, 21, 22, 23, 25, 26, 27, 35];
const toMin = d => { const m = String(d).split(':').map(Number); return m.length === 2 && !isNaN(m[0]) ? m[0] + m[1] / 60 : 0; };
const items = []; let sec;
for (const ln of fs.readFileSync(D + 'syllabus_raw.txt', 'utf8').split(/\r?\n/).filter(Boolean)) {
  const p = ln.split('|'); if (p[0].startsWith('#')) { sec = +p[0].slice(1); continue; }
  const ty = (p[3] || '').replace('*', ''), m = toMin(p[2]);
  items.push({ id: p[0], sec, t: p[1], d: p[2] === '-' ? '' : p[2], ty, e: m > 0 ? m : EST[ty] || 0 });
}
const k = id => id.split('.').map(Number), gt = (a, b) => { const x = k(a), y = k(b); return x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]); };
const core = items.filter(i => gt(i.id, AFTER) && !BUF.includes(i.sec));
const day = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const nDays = Math.round((new Date(END) - new Date(C_START)) / 864e5) + 1;
const tot = core.reduce((a, i) => a + i.e, 0), per = tot / nDays;
const cdays = Array.from({ length: nDays }, () => []); let cum = 0;
core.forEach(i => { const mid = cum + i.e / 2; cdays[Math.min(nDays - 1, Math.floor(mid / per))].push(i); cum += i.e; });
// outside practice by section (reading section 15 by question type)
const R15 = [[19, 'True/False/Not Given و Yes/No/Not Given'], [24, 'Short Answer'], [30, 'Fill the Blank'], [34, 'Summary Completion'], [36, 'Flow Chart'], [40, 'Diagram Labelling'], [43, 'Table Completion'], [50, 'Multiple Choice'], [56, 'Sentence Completion'], [60, 'Choose 2–5 from a list'], [65, 'Matching'], [73, 'Paragraph Location'], [82, 'Matching Headings'], [999, 'FULL']];
function practice(i) {
  const s = i.sec, n = k(i.id)[1];
  if (s === 6) return 'استماع: Part 2 (خرائط ومخططات وأسئلة اختيار) — جزء واحد كامل';
  if (s === 7) return 'استماع: Part 3 (نقاش أكاديمي) — جزء واحد كامل';
  if (s === 8) return 'استماع: Part 4 (محاضرة) — جزء واحد كامل';
  if (s === 9) return 'استماع: أسئلة Multiple Choice من Part 2 أو Part 3';
  if (s === 10) return 'استماع: أسئلة Form / Note Completion من Part 1 أو Part 4، مع انتباه للإملاء';
  if (s === 11 || s === 12) return 'استماع: اختبار كامل (4 أجزاء، 40 سؤالاً) بالوقت الرسمي';
  if (s === 13 || s === 14) return 'قراءة: القطعة الأولى من اختبار أكاديمي، والتركيز على البحث السريع عن الكلمات';
  if (s === 15) { const t = R15.find(r => n <= r[0])[1]; return t === 'FULL' ? 'قراءة: اختبار أكاديمي كامل (3 قطع، 40 سؤالاً) في 60 دقيقة' : 'قراءة: أسئلة ' + t + ' من قطعة أكاديمية'; }
  if (s === 17) return 'قراءة: اختبار أكاديمي كامل في 60 دقيقة';
  if (s === 24) return 'كتابة: Task 1 أكاديمي واحد (150 كلمة فأكثر في 20 دقيقة)';
  if (s === 28 || s === 29) return 'كتابة: Task 2 واحد (250 كلمة فأكثر في 40 دقيقة)';
  if (s === 30 || s === 31) return 'محادثة: أسئلة Part 1 — سجّل إجاباتك صوتياً';
  if (s === 32) return 'محادثة: بطاقة Part 2 واحدة (دقيقة تحضير ودقيقتان كلام) — سجّلها';
  if (s === 33) return 'محادثة: أسئلة Part 3 — سجّل إجاباتك';
  if (s === 34) return 'محادثة: اختبار كامل بالأجزاء الثلاثة — سجّله';
  return 'مراجعة';
}
const SKILL = s => s <= 12 ? 'استماع' : s <= 22 ? 'قراءة' : s <= 29 ? 'كتابة' : 'محادثة';
// video streams: 2 per day, level after level
function stream(levels, perDay, iso) {
  const all = levels.flatMap(L => Array.from({ length: L.n }, (_, j) => ({ lv: L.name, ep: j + 1, n: L.n })));
  const idx = Math.round((new Date(iso) - new Date(S_START)) / 864e5) * perDay;
  if (idx < 0) return null;
  const today = all.slice(idx, idx + perDay).map((x, j) => ({ ...x, k: idx + j }));
  return today.length ? today : null;
}
const GRAM = [{ name: 'قواعد المستوى صفر', n: 27, url: 'https://www.youtube.com/playlist?list=PLsfK9oYeH39RzxfkUs4LKMo7vTQ3D-ueG' }, { name: 'قواعد المستوى الأول', n: 24, url: 'https://www.youtube.com/playlist?list=PLzg5WQs_3Uon2cPXlgb4hAXdbtxBf9_CI' }];
const WRIT = [{ name: 'كتابة المستوى الأول', n: 12, url: 'https://www.youtube.com/playlist?list=PL6aRkNFDyD9cl9IfUgTsJAKxAWRUzCl8t' }, { name: 'كتابة المستوى الثاني', n: 10, url: 'https://www.youtube.com/playlist?list=PLamMj3yT_F0fPMYXT35x7_ABX2rPSnMHM' }];
const fmtEp = a => a ? a.map(x => x.lv + ' ' + x.ep + '/' + x.n).join(' + ') : '—';
const vocabDays = Math.round((new Date(V_END) - new Date(S_START)) / 864e5) + 1;
const out = []; const total = Math.round((new Date(END) - new Date(TODAY)) / 864e5) + 1;
for (let n = 0; n < total; n++) {
  const iso = day(TODAY, n);
  const ci = iso >= C_START ? cdays[n - 1] : null;
  const last = ci && ci.length ? ci[ci.length - 1] : items.find(i => i.id === AFTER);
  const vd = Math.round((new Date(iso) - new Date(S_START)) / 864e5) + 1; const vocab = vd >= 1 && vd <= vocabDays ? { day: vd, cycle: vd <= 24 ? 1 : vd <= 48 ? 2 : 3, cat: ((vd - 1) % 24) + 1 } : null;
  out.push({ date: iso, n: n + 1,
    course: ci ? { from: ci[0].id, to: ci[ci.length - 1].id, ids: ci.map(i => i.id), min: Math.round(ci.reduce((a, i) => a + i.e, 0)), secs: [...new Set(ci.map(i => i.sec))] } : { done: 'أنهيت اليوم حتى ' + AFTER },
    vocab, practice: { skill: SKILL(last.sec), task: practice(last), basis: last.id },
    grammar: stream(GRAM, 2, iso), writing: stream(WRIT, 2, iso) });
}
fs.writeFileSync(D + 'routine.json', JSON.stringify({ exam: EXAM, streamStart: S_START, vocabDays, perDay: Math.round(per), coreMin: Math.round(tot), days: out, grammar: GRAM, writing: WRIT }, null, 1));
// markdown
const dn = iso => ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(iso + 'T12:00:00Z').getUTCDay()];
const dd = iso => { const [y, m, d] = iso.split('-'); return +d + '/' + +m + '/' + y; };
let md = '# خطة الروتين اليومي — IELTS (الهدف 6)\n\nمن ' + dd(TODAY) + ' إلى ' + dd(END) + ' • الاختبار ' + dd(EXAM) + '\n\n';
md += '**ترتيب كل يوم:** 1) محتوى الدورة ← 2) عشر كلمات من موقع المفردات ← 3) تدريب خارجي من موقع الاختبارات المجانية ← 4) حلقتا قواعد ← 5) حلقتا كتابة\n\n';
md += '- محتوى الدورة: من ' + core[0].id + ' حتى النهاية (الأقسام الأساسية فقط)، نحو ' + Math.round(per) + ' دقيقة يومياً بجهد متساوٍ.\n- المفردات: https://almalli.github.io/vocab-plan/ — فئة واحدة (10 كلمات) يومياً، دورتان كاملتان ثم دورة ثالثة جزئية، ' + vocabDays + ' يوماً (من 22/12 حتى 18/2).\n- التدريب الخارجي: https://almalli.github.io/ielts-free-tests/ — حسب القسم الذي وصلته في الدورة ذلك اليوم.\n';
GRAM.concat(WRIT).forEach(L => md += '- ' + L.name + ' (' + L.n + ' حلقة): ' + L.url + '\n');
md += '\n| # | اليوم | الدورة | المفردات | التدريب الخارجي | القواعد | الكتابة |\n|---|---|---|---|---|---|---|\n';
out.forEach(o => {
  const c = o.course.done ? o.course.done : o.course.from + ' ← ' + o.course.to + ' (' + o.course.ids.length + ' عناصر، ' + o.course.min + ' د)';
  const v = o.vocab ? 'الفئة ' + o.vocab.cat + ' (اليوم ' + o.vocab.day + '/' + vocabDays + ')' : '—';
  md += '| ' + o.n + ' | ' + dn(o.date) + ' ' + dd(o.date) + ' | ' + c + ' | ' + v + ' | ' + o.practice.task + ' | ' + fmtEp(o.grammar) + ' | ' + fmtEp(o.writing) + ' |\n';
});
md += '| — | ' + dn(EXAM) + ' ' + dd(EXAM) + ' | **يوم الاختبار** | | | | |\n';
fs.writeFileSync(D + 'routine_plan.md', md);
console.log('core min', Math.round(tot), 'per day', Math.round(per), 'days', nDays, '| total routine days', out.length);
const mins = cdays.map(d => Math.round(d.reduce((a, i) => a + i.e, 0))); console.log('course min/day: min', Math.min(...mins), 'max', Math.max(...mins));
console.log('items', cdays.flat().length, 'of', core.length, '| last course day', out[out.length - 1].course.to);
