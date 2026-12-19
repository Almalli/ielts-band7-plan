// Builds the English printable deliverables (Markdown + HTML for PDF) from the literal syllabus
const fs = require('fs');
const D = __dirname + '/';

const lines = fs.readFileSync(D + 'syllabus_raw.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const secs = [];
for (const ln of lines) {
  const p = ln.split('|');
  if (p[0].startsWith('#')) secs.push({ n: +p[0].slice(1), title: p[1], desc: p[2] || '', items: [] });
  else secs[secs.length - 1].items.push({ id: p[0], t: p[1], d: p[2], ty: (p[3] || '').replace('*', ''), pv: (p[3] || '').includes('*') });
}
const { PARTS, WEEKS } = require(D + '_en_data.js');
const DP = JSON.parse(fs.readFileSync(D + 'dayplan.json', 'utf8')).plan;
WEEKS.forEach((w, i) => { w.h = DP[i].h; w.items = DP[i].weekItems; });
const EST = { P: 1200, R: 600, Q: 180, A: 60 };
const toSec = d => { const m = d.split(':').map(Number); return m.length === 2 ? m[0] * 60 + m[1] : 0; };
const effSec = id => { const i = idMap[id]; const s = toSec(i.d); return s > 0 ? s : (EST[i.ty] || 0); };
secs.forEach(s => {
  const t = s.items.reduce((a, i) => a + toSec(i.d), 0);
  s.dur = t >= 3600 ? Math.floor(t / 3600) + 'h ' + String(Math.round(t % 3600 / 60)).padStart(2, '0') + 'm' : Math.round(t / 60) + ' min';
});
const TOTALSEC = secs.reduce((a, s) => a + s.items.reduce((x, i) => x + toSec(i.d), 0), 0);
console.log('syllabus total time', Math.floor(TOTALSEC / 3600) + 'h ' + Math.round(TOTALSEC % 3600 / 60) + 'm',
  'items', secs.reduce((a, s) => a + s.items.length, 0), 'sections', secs.length);
const OPTIONAL = [16, 23, 25, 27, 35];
const TYPE = { V: 'video', Q: 'quiz', P: 'practice', A: 'note', R: 'role play' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const idMap = {}; secs.forEach(s => s.items.forEach(i => idMap[i.id] = i));
const CAT = require(D + '_catchup.js');            // Arabic catch-up panel data (dates, ids, minutes, notes)
const CDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const cdate = iso => { const d = new Date(iso + 'T00:00:00Z'); return d.getUTCFullYear() + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + String(d.getUTCDate()).padStart(2, '0') + ' (' + CDAYS[d.getUTCDay()] + ')'; };
const DNAME = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
const TYPE_LABEL = t => TYPE[t] || t;
const cellItems = ids => ids.map(id => '<b>' + id + '</b> ' + esc(idMap[id].t) + ' <i>(' + (idMap[id].d === '-' ? '—' : idMap[id].d) + ', ' + TYPE_LABEL(idMap[id].ty) + ')</i>').join('<br>');
const mdItems = ids => ids.map(id => ' **' + id + '** ' + idMap[id].t + ' (' + (idMap[id].d === '-' ? '—' : idMap[id].d) + ', ' + TYPE_LABEL(idMap[id].ty) + ')').join('<br>');

// ---------- Markdown ----------
let md = '# IELTS Band 7+ Complete Prep Course — full syllabus and lecture tracker\n\n';
md += '**Keino Campbell, Esq.** • 35 sections • 8 parts • 582 items (440 videos, 45 notes, 46 quizzes, 30 practice tasks, 21 role plays) • 97 h 29 min of content • ⭐ 4.6 (49,585 ratings) • 👥 271,754 students\n\n';
md += 'Plan: Friday 11 December 2026 → Friday 11 February 2027 (9 weeks) • Live tracker: https://almalli.github.io/ielts-band7-plan/\n\n';
md += '## 9-week timetable\n\n| Week | Dates | Hours | What you must deliver |\n|---|---|---|---|\n';
WEEKS.forEach(w => { md += '| ' + w.w + ' | ' + w.r + ' | ' + w.h + ' | ' + w.items.join(' — ') + ' |\n'; });
md += '\n## Day-by-day plan (Friday → Thursday)\n\n';
DP.forEach(p => {
  const wk = WEEKS.find(x => x.w === p.w);
  md += '\n### Week ' + p.w + ' — ' + wk.r + '\n\n| Day | Time | What to study |\n|---|---|---|\n';
  p.days.forEach((ids, i) => {
    const mins = ids.reduce((a, id) => a + effSec(id), 0);
    const notes = (p.dayNotes[i] || []).join(' — ');
    md += '| **' + DNAME[i] + '** | ' + (ids.length ? Math.round(mins / 60) + ' min' : 'test only') +
      ' | ' + (notes ? '*' + notes + '*<br>' : '') + mdItems(ids) + ' |\n';
  });
  if (p.buf.length) md += '| **optional buffer** | ' + p.buf.length + ' items | ' + mdItems(p.buf) + ' |\n';
});

md += '\n## Catch-up panel (خطة اللحاق)\n\n';
md += 'Arabic panel in the live site (opened by the "Catch-up plan" button) — ' + CAT.days.length +
  ' days, ' + CAT.days.reduce((a, d) => a + d.ids.length, 0) + ' items, until ' + CAT.end + '.\n\n';
CAT.days.forEach(d => {
  md += '- **' + cdate(d.date) + '** — ' + d.ids.length + ' عناصر • ' + d.min + ' دقيقة • ' +
    d.ids.map(id => id + ' ' + CAT.items[id][0]).join('، ') + '\n';
});

md += '\n## All 35 sections with every lecture\n\n';
md += 'Sections marked [optional] can be dropped when you are short of time.\n\n';
secs.forEach(s => {
  s.partTitle = (PARTS.find(p => p.s.includes(s.n)) || { t: 'Other' }).t;
});
const byNum = {}; secs.forEach(s => byNum[s.n] = s);
secs.forEach(s => {
  md += '### ' + s.n + '. ' + s.title + (OPTIONAL.includes(s.n) ? ' [optional]' : '') + ' — ' + s.items.length + ' items • ' + s.dur + '\n';
  md += '*Part: ' + s.partTitle.replace(/ — /, ' — ') + '*\n\n';
  if (s.desc) md += '> ' + s.desc + '\n\n';
  s.items.forEach(i => { md += '- [ ] **' + i.id + '** ' + i.t + ' (' + (i.d === '-' ? '—' : i.d) + ', ' + (TYPE[i.ty] || i.ty) + ')\n'; });
  md += '\n';
});
fs.writeFileSync(D + 'IELTS_Band7_Tracker_EN.md', md, 'utf8');
console.log('MD done', md.length, 'chars');

// ---------- HTML for PDF ----------
let h = '<h1>IELTS Band 7+ Complete Prep Course — full syllabus and lecture tracker</h1>';
h += '<p class="meta">Keino Campbell, Esq. • 35 sections • 8 parts • 582 items: 440 videos, 45 notes, 46 quizzes, 30 practice tasks, 21 role plays • 97 h 29 min of content • ⭐ 4.6 (49,585 ratings) • 👥 271,754 students</p>';
h += '<p class="meta">Plan: Friday 11 December 2026 → Friday 11 February 2027 (9 weeks) • Interactive tracker: almalli.github.io/ielts-band7-plan</p>';
h += '<h2>9-week timetable</h2><table><tr><th>Week</th><th>Dates</th><th>Hours</th><th>What you must deliver</th></tr>';
WEEKS.forEach(w => { h += '<tr><td><b>' + w.w + '</b></td><td>' + w.r + '</td><td>' + w.h + '</td><td>' + w.items.map(esc).join('<br>') + '</td></tr>'; });
h += '</table>';
h += '<h2>Day-by-day plan (Friday → Thursday)</h2>';
h += '<p class="meta">Every lecture of the course appears in exactly one day. Rows marked <b>optional buffer</b> can be skipped.</p>';
DP.forEach(p => {
  const wk = WEEKS.find(x => x.w === p.w);
  h += '<h3>Week ' + p.w + ' — ' + wk.r + '</h3><table><tr><th>Day</th><th>Time</th><th>What to study</th></tr>';
  p.days.forEach((ids, i) => {
    const mins = ids.reduce((a, id) => a + effSec(id), 0);
    const notes = (p.dayNotes[i] || []).join(' — ');
    h += '<tr><td><b>' + DNAME[i] + '</b></td><td>' + (ids.length ? Math.round(mins / 60) + ' min' : 'test only') +
      '</td><td>' + (notes ? '<i>' + esc(notes) + '</i><br>' : '') + cellItems(ids) + '</td></tr>';
  });
  if (p.buf.length) h += '<tr><td><b>optional buffer</b></td><td>' + p.buf.length + ' items</td><td>' + cellItems(p.buf) + '</td></tr>';
  h += '</table>';
});
h += '<h2 class="arh">Catch-up panel <span class="arright" dir="rtl">خطة اللحاق</span></h2>';
h += '<p class="meta">Arabic catch-up panel on the live site (button "Catch-up plan"): ' + CAT.days.length +
  ' days • ' + CAT.days.reduce((a, d) => a + d.ids.length, 0) + ' items • ends ' + CAT.end + '</p>';
h += '<table dir="rtl"><tr><th>اليوم</th><th>العناصر</th><th>المدة</th><th>ما يُطلب</th></tr>';
CAT.days.forEach(d => {
  h += '<tr><td>' + cdate(d.date) + '</td><td dir="ltr">' + d.ids.join(', ') + '</td><td dir="ltr">' + d.min + '</td><td>' +
    d.ids.map(id => '<b dir="ltr">' + id + '</b> ' + esc(CAT.items[id][0]) + ' <i>(' + (CAT.items[id][1] === '-' ? '—' : CAT.items[id][1]) + ')</i>').join('<br>') +
    (d.notes.length ? '<br><i>' + esc(d.notes.join(' — ')) + '</i>' : '') + '</td></tr>';
});
h += '</table>';
h += '<h2>All 35 sections with every lecture</h2>';
h += '<p class="meta">Tick each box when a lecture is finished. Sections marked <b>[optional]</b> can be dropped when you are short of time.</p>';
secs.forEach(s => {
  h += '<div class="sec"><h3>' + s.n + '. ' + esc(s.title) + (OPTIONAL.includes(s.n) ? ' <span class="opt">optional</span>' : '') + ' <span class="cnt">' + s.items.length + ' items • ' + s.dur + '</span></h3>';
  h += '<p class="desc">Part: ' + esc(s.partTitle) + '</p>';
  if (s.desc) h += '<p class="desc">' + esc(s.desc) + '</p>';
  h += '<table class="lec"><tr><th>✓</th><th>ID</th><th>Lecture</th><th>Type</th><th>Time</th></tr>';
  s.items.forEach(i => { h += '<tr><td>☐</td><td>' + i.id + '</td><td>' + esc(i.t) + '</td><td>' + (TYPE[i.ty] || i.ty) + '</td><td>' + (i.d === '-' ? '—' : i.d) + '</td></tr>'; });
  h += '</table></div>';
});
const head = '<head><meta charset="utf-8"><style>' +
  'body{font-family:"Segoe UI",Arial,sans-serif;font-size:9.5pt;line-height:1.5;color:#1f2937}' +
  'h1{color:#5b21b6;font-size:16pt;border-bottom:3px solid #7c3aed;padding-bottom:6px}' +
  'h2{color:#5b21b6;font-size:13pt;margin:14px 0 6px;border-left:5px solid #7c3aed;padding-left:9px}' +
  'h3{font-size:10.5pt;color:#5b21b6;margin:10px 0 3px}' +
  'p.meta{color:#555;font-size:9pt}' +
  'p.desc{color:#555;font-size:8.5pt;margin:2px 0 4px;font-style:italic}' +
  'table{border-collapse:collapse;width:100%;margin:5px 0 8px}' +
  'th{background:#5b21b6;color:#fff;padding:4px 6px;font-size:8.5pt;text-align:left}' +
  'td{border:1px solid #c9c2dd;padding:3px 6px;vertical-align:top;font-size:8.5pt}' +
  'table.lec th{background:#7c3aed}' +
  'table.lec td:first-child{text-align:center;width:18px}' +
  'table.lec td:nth-child(2){width:34px;color:#5b21b6}' +
  'table.lec td:last-child{width:42px;text-align:right}' +
  '.cnt{color:#666;font-weight:400;font-size:8.5pt}' +
  '.opt{background:#fef3c7;color:#92400e;border-radius:6px;padding:0 6px;font-size:8pt}' +
  '.sec{page-break-inside:auto}' +
  '.arh{unicode-bidi:embed}.arright{color:#5b21b6;font-weight:700}' +
  'table[dir="rtl"] th{text-align:right}table[dir="rtl"] td{text-align:right}' +
  '</style></head>';
fs.writeFileSync(D + 'IELTS_Band7_Tracker_EN.html', '<!DOCTYPE html><html lang="en">' + head + '<body>' + h + '</body></html>', 'utf8');
console.log('HTML done');
