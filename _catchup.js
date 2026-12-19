// Catch-up plan data (used by _en_build2.js, which embeds it in index.html behind the "Catch-up plan" button).
// Settings: RESUME_AFTER = last lecture already finished, START = first catch-up day, EXTRA = extra minutes per day.
// Run `node _catchup.js` to print the plan and to (re)write the small redirect page catchup/index.html.
const fs = require('fs');
const D = __dirname + '/';
const RESUME_AFTER = '5.5', START = '2026-12-19', EXTRA = 45, PLAN_START = '2026-12-11';
const EST = { P: 1200, R: 600, Q: 180, A: 60 };
const toSec = d => { const m = String(d).split(':').map(Number); return m.length === 2 && !isNaN(m[0]) ? m[0] * 60 + m[1] : 0; };
const items = {};
fs.readFileSync(D + 'syllabus_raw.txt', 'utf8').split(/\r?\n/).filter(Boolean).forEach(l => {
  const p = l.split('|'); if (p[0].startsWith('#')) return;
  const ty = (p[3] || '').replace('*', ''), s = toSec(p[2]);
  items[p[0]] = { id: p[0], t: p[1], d: p[2] === '-' ? '' : p[2], ty, e: s > 0 ? s : (EST[ty] || 0) };
});
const key = id => id.split('.').map(Number);
const after = (a, b) => { const x = key(a), y = key(b); return x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]); };
const plan = JSON.parse(fs.readFileSync(D + 'dayplan.json', 'utf8')).plan;
const nd = plan.flatMap(w => w.days);
const planMin = nd.map(ids => ids.reduce((a, id) => a + items[id].e, 0) / 60);
const seq = nd.flat().filter(id => after(id, RESUME_AFTER));
const day0 = Math.round((new Date(START) - new Date(PLAN_START)) / 864e5);
const doneMin = nd.flat().filter(id => !after(id, RESUME_AFTER)).reduce((a, id) => a + items[id].e, 0) / 60;

// Arabic notes tied to a lecture (they follow the lecture to its day)
const NOTE = {
  '5.7': 'حلّ تمارين Cambridge السبعة (13T1 و9T4 و14T4 و11T3 و16T2 و6T2 و17T1) — 10 أسئلة لكل تمرين — ثم شاهد الحل',
  '5.19': '⏱ اختبار موقوت: الاستماع، القسم الأول من Cambridge 18 في 10 دقائق (10 أسئلة) — الهدف 8/10',
  '6.1': 'القسم 6: التعرّف على لغة الأسئلة، أربع محاضرات استراتيجية، وحزمة الخرائط',
  '6.6': 'حلّ التمارين الخمسة: Cambridge 9T3 (خريطة) و12T5 و10T4 و Official Guide T2 و Trainer 2 T4',
  '6.12': 'اكتب قائمة مصطلحات الخرائط (30 كلمة فأكثر: north, opposite, adjoining, next to…)',
  '6.14': 'تمارين الخرائط: من 1 إلى 3 اليوم، ثم من 4 إلى 6 ومن 7 إلى 9 في المحاضرتين التاليتين',
  '7.1': 'القسم 7: ثلاث محاضرات استراتيجية ثم 7 تمارين: 14T4 و18T3 و Guide T3 و13T1 و Guide T2 و15T3 و8T1',
  '7.5': 'دفتر إعادة الصياغة: 30 سطراً على الأقل (السؤال ↔ السطر في التسجيل) — سطران لكل تمرين',
  '8.1': 'القسم 8: محاضرة التعرّف ثم 7 تمارين: 13T4 و Guide T6 و8T2 و18T4 و17T4 و7T4 و6T1',
  '9.1': 'القسم 9: ثلاث محاضرات MCQ-A ثم أربع MCQ-B — احلّ أولاً ثم شاهد الحل',
  '10.1': 'القسم 10: قاعدة «من كلمة إلى ثلاث كلمات»، الإكمال النحوي، الإملاء',
  '11.1': 'القسم 11: اختباران كاملان (40 سؤالاً في 40 دقيقة لكل منهما) وتصحيحهما بمفاتيح الإجابة الرسمية، ثم تمارين القسم 12 الإضافية (وقتهما خارج الدقائق المحسوبة)',
  '13.1': 'القسمان 13 و14: قواعد الأسئلة الدقيقة وتدريب البحث عن المرادفات',
  '15.2': 'بعد كل محاضرة: حلّ 10–15 سؤالاً من النوع نفسه من Cambridge 12 فوراً'
};
const THU = '⏱ اختبار الخميس: الاستماع، القسم الثاني كاملاً (10 أسئلة × 10 دقائق) — الهدف 6/10';

// catch-up assignment: each day = the plan's own minutes + EXTRA, in course order, until the plan is reached
const days = []; let pos = 0, cum = doneMin;
for (let k = day0; pos < seq.length; k++) {
  const cap = planMin.slice(0, k + 1).reduce((a, x) => a + x, 0);
  const target = Math.min(cum + planMin[k] + EXTRA, cap);
  const ids = []; let m = 0;
  while (pos < seq.length && cum + m + items[seq[pos]].e / 120 <= target) { m += items[seq[pos]].e / 60; ids.push(seq[pos++]); }
  if (!ids.length) throw new Error('empty catch-up day ' + k);
  cum += m;
  const d = new Date(new Date(PLAN_START).getTime() + k * 864e5);
  const notes = ids.filter(id => NOTE[id]).map(id => NOTE[id]);
  if (d.getUTCDay() === 4) notes.push(THU);
  days.push({ date: d.toISOString().slice(0, 10), ids, min: Math.round(m), notes, behind: Math.round(cap - cum) });
  if (cap - cum <= 1) break;
}
const data = {
  days, end: days[days.length - 1].date,
  items: Object.fromEntries(days.flatMap(d => d.ids).map(id => [id, [items[id].t, items[id].d, items[id].ty, Math.round(items[id].e / 60)]]))
};
module.exports = data;

if (require.main === module) {
  // the old stand-alone page now just forwards to the button panel in the main page
  fs.mkdirSync(D + 'catchup', { recursive: true });
  fs.writeFileSync(D + 'catchup/index.html', '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta http-equiv="refresh" content="0;url=../index.html#catchup"><title>Catch-up plan</title></head><body><p>Redirecting to the <a href="../index.html#catchup">catch-up plan</a> in the main tracker…</p><script>location.replace("../index.html#catchup")</script></body></html>\n', 'utf8');
  console.log(days.length, 'days |', days.reduce((a, d) => a + d.ids.length, 0), 'items');
  days.forEach(d => console.log(d.date, d.ids[0], '-', d.ids[d.ids.length - 1], d.ids.length, 'items', d.min, 'min | behind', d.behind, '| notes', d.notes.length));
}
