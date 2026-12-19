// Builds the English progress-tracking site from the literal course syllabus (syllabus_raw.txt)
const fs = require('fs');
const D = __dirname + '/';

// ---------- parse the literal syllabus ----------
const lines = fs.readFileSync(D + 'syllabus_raw.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const SECTIONS = [];
for (const ln of lines) {
  const p = ln.split('|');
  if (p[0].startsWith('#')) {
    SECTIONS.push({ n: +p[0].slice(1), title: p[1], desc: p[2] || '', items: [] });
  } else {
    const s = SECTIONS[SECTIONS.length - 1];
    const type = (p[3] || '').replace('*', '');
    s.items.push({ id: p[0], t: p[1], d: p[2] === '-' ? '' : p[2], ty: type, pv: (p[3] || '').includes('*') ? 1 : 0 });
  }
}
const secs = SECTIONS;
const toSec = d => { const m = d.split(':').map(Number); return m.length === 2 ? m[0] * 60 + m[1] : 0; };
// effort in seconds: the length on the course page; items without a length get a fixed estimate (see _dayplan.js)
const EST_SEC = { P: 1200, R: 600, Q: 180, A: 60 };
const effSec = i => toSec(i.d) > 0 ? toSec(i.d) : (EST_SEC[i.ty] || 0);
const fmtH = t => t >= 3600 ? Math.floor(t / 3600) + 'h ' + String(Math.round(t % 3600 / 60)).padStart(2, '0') + 'm' : Math.round(t / 60) + ' min';
secs.forEach(s => { s.sec = s.items.reduce((a, i) => a + toSec(i.d), 0); s.total = fmtH(s.sec); });
const allItems = secs.reduce((a, s) => a + s.items.length, 0);
const byType = {};
secs.forEach(s => s.items.forEach(i => byType[i.ty] = (byType[i.ty] || 0) + 1));
const TOTAL = secs.reduce((a, s) => a + s.sec, 0);
const STATSTR = allItems + ' items: ' + byType.V + ' videos • ' + byType.A + ' notes • ' + byType.Q + ' quizzes • ' + (byType.P || 0) + ' practice • ' + byType.R + ' role plays';
console.log('sections', secs.length, 'items', allItems, 'types', JSON.stringify(byType), 'total', fmtH(TOTAL));

// ---------- 9-week plan (English) ----------
const DAYPLAN = JSON.parse(fs.readFileSync(D + 'dayplan.json', 'utf8')).plan;
const WEEKS = require(D + '_en_data.js').WEEKS.map((w, i) => ({ w: w.w, r: w.r, h: DAYPLAN[i].h, s: w.start, e: w.end, items: DAYPLAN[i].weekItems }));
const wk = a => { const w = DAYPLAN.filter(p => p.buf.some(id => a.includes(+id.split('.')[0]))).map(p => p.w); return w.length ? (w[0] === w[w.length - 1] ? 'week ' + w[0] : 'weeks ' + w[0] + '–' + w[w.length - 1]) : ''; };
const OPTWK = wk([16, 23, 25, 27, 35]), GTWK = wk([18, 19, 20, 21, 22, 26]);

const PART_TITLES = {
  1: 'Part 1 — Foundations and Diagnostic Tests',
  2: 'Part 2 — Listening: Basics and Sections 1–4',
  3: 'Part 3 — Listening: Question Types and Exit Tests',
  4: 'Part 4 — Academic Reading (your main track)',
  5: 'Part 5 — General Training Reading (General-exam track only)',
  6: 'Part 6 — Writing Task 1 and the Computer-Based Test',
  7: 'Part 7 — Writing Task 2 (both tracks)',
  8: 'Part 8 — Speaking: Parts 1–3 up to the Full Mock'
};
const PART_OF = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 3, 10: 3, 11: 3, 12: 3, 13: 4, 14: 4, 15: 4, 16: 4, 17: 4, 18: 5, 19: 5, 20: 5, 21: 5, 22: 5, 23: 6, 24: 6, 25: 6, 26: 6, 27: 6, 28: 7, 29: 7, 30: 8, 31: 8, 32: 8, 33: 8, 34: 8, 35: 8 };
const OPTIONAL = [16, 23, 25, 27, 35];

const DATA = JSON.stringify(secs.map(s => ({
  n: s.n, t: s.title, d: s.desc, part: PART_OF[s.n], opt: OPTIONAL.includes(s.n) ? 1 : 0, dur: s.total,
  items: s.items.map(i => [i.id, i.t, i.d, i.ty, i.pv, toSec(i.d), effSec(i)])
})));
const WEEKDATA = JSON.stringify(WEEKS);
const PLANDATA = JSON.stringify(DAYPLAN.map(p => ({ w: p.w, s: p.s, e: p.e, days: p.days, buf: p.buf, dayNotes: p.dayNotes })));
const PARTT = JSON.stringify(PART_TITLES);
const CATCH = require(D + '_catchup.js');
const CATCHDATA = JSON.stringify({ days: CATCH.days, items: CATCH.items, end: CATCH.end });

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>IELTS Band 7+ Complete Prep Course — Lecture-by-Lecture Progress Tracker</title>
<meta name="description" content="English study plan for the IELTS Band 7+ Complete Prep Course: all 35 sections with every lecture listed, a 9-week timetable and a checkbox progress tracker.">
<style>
:root{--primary:#7c3aed;--primary-dark:#5b21b6;--bg:#f6f4fb;--card:#fff;--text:#1f2937;--muted:#6b7280;--border:#e5e1f0;--green:#059669}
*{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:var(--bg);color:var(--text);line-height:1.55}
.container{max-width:1120px;margin:0 auto;padding:0 18px}
header{background:linear-gradient(135deg,#4c1d95,#7c3aed 60%,#a855f7);color:#fff;padding:32px 0 24px}
header h1{font-size:1.6rem}
header .sub{opacity:.92;margin-top:4px}
.stats{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.stat{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:3px 12px;font-size:.82rem;font-weight:600}
.dates{margin-top:12px;font-size:.92rem;background:rgba(255,255,255,.14);display:inline-block;padding:5px 12px;border-radius:9px}
.btn-course{display:inline-block;margin-top:14px;background:#fff;color:var(--primary-dark);font-weight:700;padding:9px 18px;border-radius:10px;text-decoration:none}
.btn-catchup{display:inline-block;margin:14px 0 0 10px;background:#7c3aed;color:#fff;font-weight:700;padding:9px 18px;border-radius:10px;text-decoration:none;border:1px solid rgba(255,255,255,.55)}
h2.part{margin:28px 0 6px;color:var(--primary-dark);font-size:1.25rem}
h2.part small{color:var(--muted);font-size:.8rem;font-weight:400}
.partblock{margin-top:22px;font-size:1.02rem;color:var(--primary-dark);border-left:4px solid var(--primary);padding-left:10px}
.card{background:var(--card);border:1px solid var(--border);border-radius:13px;padding:12px 14px;margin:11px 0}
.card:hover{box-shadow:0 4px 14px rgba(90,60,160,.09)}
.card h3{font-size:1rem;color:var(--primary-dark);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.card .num{background:var(--primary);color:#fff;border-radius:8px;font-size:.8rem;padding:1px 9px;flex:none}
.card .dur{color:var(--muted);font-size:.78rem;margin-left:auto;background:#f3f0fa;border-radius:7px;padding:1px 8px;white-space:nowrap}
.card .opt{background:#fef3c7;color:#92400e;border-radius:7px;padding:1px 8px;font-size:.72rem}
.card .sd{color:var(--muted);font-size:.84rem;margin:6px 0 4px}
.count{font-size:.76rem;color:var(--muted);margin-left:8px}
ul.lect{list-style:none;margin:6px 0 0}
ul.lect li{display:flex;gap:9px;align-items:flex-start;padding:4px 0;border-bottom:1px dashed #eee6f7;font-size:.9rem}
ul.lect li:last-child{border-bottom:none}
ul.lect input{width:16px;height:16px;accent-color:var(--green);cursor:pointer;margin-top:3px;flex:none}
.lic{flex:1}
.lid{color:var(--primary-dark);font-weight:700;font-size:.78rem;margin-right:6px}
.lt{cursor:pointer}
.tg{font-size:.68rem;border-radius:6px;padding:0 6px;margin-left:6px;background:#ede9fe;color:var(--primary-dark);vertical-align:middle}
.tg.Q{background:#fef3c7;color:#92400e}
.tg.P{background:#dcfce7;color:#166534}
.tg.A{background:#e0f2fe;color:#075985}
.dur2{color:var(--muted);font-size:.76rem;white-space:nowrap;margin-left:auto}
li.fin .lt{text-decoration:line-through;color:#9ca3af}
.secbar{height:6px;background:#e6e0f5;border-radius:999px;margin:8px 0 0;overflow:hidden}
.secbar i{display:block;height:100%;background:linear-gradient(90deg,#7c3aed,#059669);width:0}
.progress-wrap{position:sticky;top:0;z-index:9;background:var(--bg);border-bottom:1px solid var(--border);padding:10px 0}
.progress-head{display:flex;justify-content:space-between;align-items:center;font-size:.9rem;gap:10px;flex-wrap:wrap}
.reset{background:#fee2e2;color:#991b1b;border:none;border-radius:8px;padding:4px 10px;font-size:.8rem;font-weight:700;cursor:pointer}
.bar{height:10px;background:#e6e0f5;border-radius:999px;margin-top:6px;overflow:hidden}
.bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7c3aed,#059669);transition:width .3s}
.weeks-grid{display:grid;grid-template-columns:1fr;gap:12px;margin:14px 0}
.week{background:var(--card);border:1px solid var(--border);border-radius:13px;padding:14px 16px;position:relative}
.week h3{color:var(--primary-dark);font-size:1rem;margin-bottom:2px}
.week .rng{font-size:.8rem;color:var(--muted)}
.week ul{margin:8px 0 0;padding:0;list-style:none}
.week li{font-size:.88rem;padding:3px 0;border-bottom:1px dashed #eee6f7}
.week li:first-child{font-weight:700;color:var(--primary-dark)}
.week li:last-child{border-bottom:none}
.week .hrs{position:absolute;top:12px;right:14px;background:#ede9fe;color:var(--primary-dark);border-radius:8px;padding:1px 9px;font-size:.78rem;font-weight:700}
.days{margin-top:10px;border-top:1px dashed #e3dcf3;padding-top:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:6px}
.day{background:#fbfaff;border:1px solid #ece7f7;border-radius:10px;padding:7px 9px;margin:6px 0}
.day.hd{background:#f3f0fa}
.day.today{background:#fff7e0;border-color:#e8c96a}
.day.done{background:#eefbf3;border-color:#bfe6cd}
.dayhd{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:.84rem;flex-wrap:wrap}
.dayhd b{color:#5b21b6}
.daymeta{color:var(--muted);font-size:.75rem}
.dbar{height:5px;background:#e6e0f5;border-radius:999px;margin:5px 0 6px;overflow:hidden}
.dbar i{display:block;height:100%;background:linear-gradient(90deg,#7c3aed,#059669);width:0}
.daynote{font-size:.78rem;color:#4c1d95;background:#f3f0fa;border-radius:8px;padding:4px 8px;margin:4px 0}
.dlist{list-style:none;margin:0;padding:0}
.dlist li{display:flex;gap:7px;align-items:flex-start;font-size:.83rem;padding:3px 0;border-bottom:1px dashed #eee6f7}
.dlist li:last-child{border-bottom:none}
.dlist input{width:15px;height:15px;accent-color:var(--green);cursor:pointer;margin-top:2px;flex:none}
.dlist .did{color:var(--primary-dark);font-weight:700;font-size:.75rem}
.buf{margin-top:6px;background:#fffdf5;border:1px dashed #e8c96a;border-radius:10px;padding:6px 9px;grid-column:1/-1}
.buf summary{cursor:pointer;font-size:.84rem;color:#92400e;font-weight:700}
.daytag{font-size:.7rem;background:#ede9fe;color:#5b21b6;border-radius:6px;padding:0 6px;margin-left:4px}
.badge{display:inline-block;font-size:.72rem;border-radius:7px;padding:1px 8px;margin-left:6px;vertical-align:middle}
.badge.now{background:#fef3c7;color:#92400e}
.badge.past{background:#e5e7eb;color:#6b7280}
.badge.future{background:#dbeafe;color:#1e40af}
.note{background:#fff7e0;border:1px solid #e8c96a;border-radius:10px;padding:10px 14px;font-size:.9rem;margin:14px 0}
.toc{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
.toc a{background:#ede9fe;color:var(--primary-dark);border-radius:8px;padding:3px 9px;font-size:.78rem;text-decoration:none;font-weight:600}
.catchbar{margin:12px 0 4px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.catchbtn{background:#fff7e0;color:#92400e;border:1px solid #e8c96a;border-radius:10px;padding:8px 16px;font-size:.92rem;font-weight:700;cursor:pointer}
.catchbtn.on{background:#fde68a}
.catchhint{font-size:.85rem;color:var(--muted)}
.catchpanel{background:#fffdf5;border:2px solid #e8c96a;border-radius:14px;padding:14px 16px;margin:10px 0 18px;font-family:Tahoma,"Segoe UI",Arial,sans-serif}
.catchpanel[hidden]{display:none}
.catchpanel h2{font-size:1.15rem;color:var(--primary-dark)}
.catchpanel .crange{color:var(--muted);font-size:.85rem;margin:2px 0 8px}
.csum{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px;margin:8px 0}
.cbox{background:#fff;border:1px solid var(--border);border-radius:11px;padding:9px 12px}
.cbox small{color:var(--muted);display:block;font-size:.76rem}.cbox b{font-size:1.05rem;color:var(--primary-dark)}
.cbox.res{background:#fff7e0;border-color:#e8c96a}
.chabit{background:#f3f0fa;border:1px solid var(--border);border-radius:10px;padding:8px 12px;font-size:.84rem;margin:8px 0}
.cday{background:#fff;border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin:10px 0}
.cday.today{border:2px solid #e8c96a;background:#fffdf5}.cday.done{background:#eefbf3;border-color:#bfe6cd}.cday.late{border-color:#f3b4b4}
.cdh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
.cdh b{color:var(--primary-dark)}
.cmeta{color:var(--muted);font-size:.78rem}
.ctag{font-size:.7rem;border-radius:6px;padding:1px 8px;margin-inline-start:6px}
.ctag.t{background:#fef3c7;color:#92400e}.ctag.l{background:#fee2e2;color:#991b1b}.ctag.d{background:#dcfce7;color:#166534}
.cnote{font-size:.82rem;color:#4c1d95;background:#f3f0fa;border-radius:8px;padding:4px 10px;margin:5px 0}
.cnote.test{background:#fef3c7;color:#92400e}
.cday ul{list-style:none;margin-top:5px}
.cday li{display:flex;gap:9px;align-items:flex-start;padding:4px 0;border-bottom:1px dashed #eee6f7;font-size:.88rem}
.cday li:last-child{border-bottom:none}
.cday li input{width:16px;height:16px;accent-color:var(--green);cursor:pointer;margin-top:3px;flex:none}
.cday .cid{color:var(--primary-dark);font-weight:700;font-size:.76rem;direction:ltr;flex:none;min-width:34px}
.cday .ctt{flex:1;direction:ltr;text-align:left}
.cday .cdu{color:var(--muted);font-size:.74rem;direction:ltr;white-space:nowrap}
.cday li.fin .ctt{text-decoration:line-through;color:#9ca3af}
.cend{background:#eefbf3;border:1px solid #bfe6cd;border-radius:10px;padding:9px 12px;margin-top:10px;font-size:.88rem}
.cclose{background:#fee2e2;color:#991b1b;border:none;border-radius:8px;padding:5px 12px;font-weight:700;cursor:pointer;margin-top:8px}
footer{text-align:center;margin:34px 0 20px;color:var(--muted);font-size:.85rem}
footer a{color:var(--primary-dark)}
#toTop{position:fixed;bottom:22px;right:22px;width:42px;height:42px;border-radius:50%;border:none;background:var(--primary);color:#fff;font-size:1.1rem;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .25s;box-shadow:0 6px 18px rgba(76,29,149,.3)}
#toTop.show{opacity:1;pointer-events:auto}
@media(max-width:640px){header h1{font-size:1.25rem}.progress-wrap{position:static}#toTop{left:12px;right:auto;bottom:12px}.card .dur{margin-left:0}}
</style>
</head>
<body>
<header>
<div class="container">
<h1>🎓 IELTS Band 7+ Complete Prep Course — Lecture-by-Lecture Tracker</h1>
<p class="sub">Keino Campbell, Esq. — every section and every lecture, straight from the course page</p>
<div class="stats">
<span class="stat">35 sections • 8 parts</span>
<span class="stat">${STATSTR}</span>
<span class="stat">⏱️ ${Math.floor(TOTAL / 3600)} h ${Math.round(TOTAL % 3600 / 60)} min of content</span>
<span class="stat">⭐ 4.6 (49,585 ratings)</span>
<span class="stat">👥 271,754 students</span>
<span class="stat" id="statLeft"></span>
</div>
<p class="dates">📅 Plan: Friday 11 December 2026 → Friday 11 February 2027 — 9 weeks • tick a row when a lecture is done</p>
<a class="btn-course" href="https://www.udemy.com/course/ielts-band-7-preparation-course/" target="_blank" rel="noopener">Open the course on Udemy →</a>
<a class="btn-catchup" href="#catchup" id="headCatch">⏰ Catch-up plan (Arabic) →</a>
</div>
</header>

<div class="container">
<div class="progress-wrap">
<div class="progress-head">
<span>Lectures done: <b id="pct">0%</b> <small id="cnt" style="color:var(--muted)"></small> <small id="left" style="color:var(--muted)"></small></span>
<button class="reset" onclick="resetAll()">Reset progress ↺</button>
</div>
<div class="bar"><i id="barFill"></i></div>
</div>

<!--AR--><div class="catchbar"><button id="catchBtn" class="catchbtn" type="button" aria-expanded="false">🎯 Catch-up plan — خطة اللحاق</button><span class="catchhint" id="catchHint"></span></div>
<div id="catchup" class="catchpanel" dir="rtl" hidden>
<h2>🎯 خطة اللحاق — من حيث وقفت إلى الجدول الأساسي</h2>
<p class="crange" id="catchRange"></p>
<div class="csum">
<div class="cbox res"><small>ارجع إلى</small><b id="catchResume">—</b><small id="catchResumeT" dir="ltr" style="text-align:right"></small></div>
<div class="cbox"><small>المتبقي من خطة اللحاق</small><b id="catchLeft">—</b><div class="secbar"><i id="catchFill"></i></div></div>
<div class="cbox"><small>حالتك اليوم</small><b id="catchStatus">—</b><small id="catchStatusT"></small></div>
</div>
<div class="chabit">🔁 عادتان يومياً (غير محسوبتين في الدقائق): 30 دقيقة استماع عام + 15 كلمة من AWL، وتدريب 10 دقائق على الأسماء والتواريخ والأرقام والأسعار والرموز البريدية.<br>⏱ الدقائق المحسوبة = مدة المحاضرات والتمارين المذكورة في الدورة فقط؛ وقت حلّ الأسئلة قبل مشاهدة الحل خارجها. التعليم هنا هو نفسه التعليم في الجدول والأقسام أدناه.</div>
<div id="catchDays"></div>
<div class="cend">✅ بعد <b id="catchEnd"></b> تكون قد لحقت بالجدول الأساسي، ثم اتبع بطاقات الأيام في الجدول أدناه.</div>
<button class="cclose" type="button" id="catchClose">إخفاء خطة اللحاق ↑</button>
</div><!--/AR-->

<h2 class="part" id="daily">1. Daily tracking — the 9-week timetable, one card per day <small>(Friday to Thursday: about 80 minutes of lectures and practice on a normal day, a half day with a timed test on Thursday)</small></h2>
<div class="note">💡 Every lecture of the course is placed in one specific day and the daily load is kept equal across the whole course, so ticking a row here is the same as ticking it in the section list below (the same progress bar updates). Length of an item = the time shown on the course page; practice tasks and role plays without a length count 20 and 10 minutes, quizzes 3 minutes. Sections 16, 23, 25, 27 and 35 are optional and appear in the yellow buffer of ${OPTWK}. Taking the General Training exam? The buffers of ${GTWK} hold sections 18–22 and 26 (Letters) instead of Task 1. <a href="#sections">Jump to the section list ↓</a></div>
<div class="weeks-grid" id="weeks"></div>

<h2 class="part" id="sections">2. All 35 sections — every lecture listed <small>(tick the box when you finish a lecture; the whole section fills automatically)</small></h2>
<div class="toc" id="toc"></div>
<div id="parts"></div>

<footer>
<p>Content source: the official course page —
<a href="https://www.udemy.com/course/ielts-band-7-preparation-course/" target="_blank" rel="noopener">udemy.com/course/ielts-band-7-preparation-course</a></p>
<p>Progress is saved automatically in this browser • Plan runs 11 December 2026 → 11 February 2027</p>
</footer>
</div>

<script>
const SECTIONS=${DATA};
const WEEKS=${WEEKDATA};
const PARTT=${PARTT};
const PLAN=${PLANDATA};
/*AR*/
const CATCH=${CATCHDATA};
const CTY={V:"فيديو",Q:"اختبار",P:"تمرين",A:"ملاحظة",R:"role play"};
const CALL=CATCH.days.flatMap(d=>d.ids);
let CTOT=0;CALL.forEach(id=>CTOT+=CATCH.items[id][3]);
function cfmt(iso){return new Date(iso+"T12:00:00").toLocaleDateString("ar-JO-u-nu-latn",{weekday:"long",day:"numeric",month:"long"})}
function cToday(){const n=new Date();return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0")}
function setCatch(open){
document.getElementById("catchup").hidden=!open;
const b=document.getElementById("catchBtn");b.setAttribute("aria-expanded",String(open));b.classList.toggle("on",open);
}
function renderCatch(){
const host=document.getElementById("catchDays");
document.getElementById("catchRange").textContent="من "+cfmt(CATCH.days[0].date)+" إلى "+cfmt(CATCH.end)+" • نحو ساعتين يومياً • ترتيب الدورة محفوظ دون قفز";
document.getElementById("catchEnd").textContent=cfmt(CATCH.end);
CATCH.days.forEach((d,i)=>{
let h='<div class="cday" id="cd'+i+'"><div class="cdh"><b>'+cfmt(d.date)+'<span class="ctag" id="ctg'+i+'"></span></b><span class="cmeta">'+d.ids.length+' عناصر • '+d.min+' دقيقة • <span id="cc'+i+'"></span></span></div>';
d.notes.forEach(n=>h+='<div class="cnote'+(n.charAt(0)==="⏱"?' test':'')+'">'+n+'</div>');
h+='<ul>';
d.ids.forEach(id=>{const it=CATCH.items[id];h+='<li data-k="'+id+'"><input type="checkbox" data-k="'+id+'"><span class="cid">'+id+'</span><span class="ctt">'+it[0]+' <small style="color:#7c3aed">'+(CTY[it[2]]||it[2])+'</small></span><span class="cdu">'+(it[1]||"-")+'</span></li>'});
h+='</ul></div>';
host.insertAdjacentHTML("beforeend",h);
});
document.getElementById("catchBtn").onclick=()=>setCatch(document.getElementById("catchup").hidden);
document.getElementById("headCatch").onclick=e=>{e.preventDefault();setCatch(true);setTimeout(()=>{const p=document.getElementById("catchup");if(p)p.scrollIntoView({behavior:"smooth"});},60);};
document.getElementById("catchClose").onclick=()=>{setCatch(false);window.scrollTo({top:0,behavior:"smooth"})};
if(typeof location!=="undefined"&&location.hash==="#catchup"){setCatch(true);}
}
function refreshCatch(){
const td=cToday();let leftMin=0,doneMin=0,lateN=0,lateMin=0,todayMin=0;
CATCH.days.forEach((d,i)=>{
const done=d.ids.filter(id=>state[id]).length,el=document.getElementById("cd"+i);
document.getElementById("cc"+i).textContent=done+"/"+d.ids.length;
el.classList.remove("today","done","late");
const tag=document.getElementById("ctg"+i);tag.className="ctag";tag.textContent="";
if(done===d.ids.length){el.classList.add("done");tag.classList.add("d");tag.textContent="مكتمل ✓"}
else if(d.date<td){el.classList.add("late");tag.classList.add("l");tag.textContent="متأخر"}
else if(d.date===td){el.classList.add("today");tag.classList.add("t");tag.textContent="اليوم"}
d.ids.forEach(id=>{const m=CATCH.items[id][3];if(state[id])doneMin+=m;else{leftMin+=m;if(d.date<td){lateN++;lateMin+=m}if(d.date===td)todayMin+=m}});
});
const first=CALL.find(id=>!state[id]);
document.getElementById("catchResume").textContent=first||"أنهيت الخطة 🎉";
document.getElementById("catchResumeT").textContent=first?CATCH.items[first][0]:"";
const hh=Math.floor(leftMin/60),mm=leftMin%60;
document.getElementById("catchLeft").textContent=CALL.filter(id=>!state[id]).length+" عنصر • "+(hh?hh+" س ":"")+mm+" د";
document.getElementById("catchFill").style.width=Math.round(doneMin/CTOT*100)+"%";
const s=document.getElementById("catchStatus"),t=document.getElementById("catchStatusT"),hint=document.getElementById("catchHint");
if(!first){s.textContent="تمت الخطة";t.textContent="";hint.textContent="أنهيت خطة اللحاق 🎉"}
else if(lateN){s.textContent="متأخر عن الخطة";t.textContent=lateN+" عنصر ("+lateMin+" دقيقة) من أيام سابقة";hint.textContent="متأخر: "+lateMin+" دقيقة"}
else if(td<CATCH.days[0].date){s.textContent="لم تبدأ بعد";t.textContent="تبدأ الخطة "+cfmt(CATCH.days[0].date);hint.textContent=""}
else{s.textContent="على الخطة ✓";t.textContent=todayMin?"بقي اليوم "+todayMin+" دقيقة":"أنهيت حصة اليوم";hint.textContent=todayMin?"بقي اليوم "+todayMin+" دقيقة":"أنهيت حصة اليوم ✓"}
}
/*/AR*/
const KEY="ieltsband7lectrack2026";
let state={};
try{state=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){state={}}
let totalItems=0;SECTIONS.forEach(s=>totalItems+=s.items.length);

function render(){
const tocEl=document.getElementById("toc");
const partsEl=document.getElementById("parts");
let lastPart=0;
SECTIONS.forEach(sec=>{
if(sec.part!==lastPart){
lastPart=sec.part;
partsEl.insertAdjacentHTML("beforeend","<h3 class=partblock>"+PARTT[sec.part]+"</h3>");
tocEl.insertAdjacentHTML("beforeend","<span style='width:100%;color:#5b21b6;font-weight:700;font-size:.85rem;margin-top:6px'>"+PARTT[sec.part]+"</span>");
}
const ids=sec.items.map(i=>i[0]);
const doneN=ids.filter(k=>state[k]).length;
let h='<div class="card" id="sec'+sec.n+'"><h3><span class="num">'+sec.n+'</span> '+sec.t;
if(sec.opt)h+=' <span class="opt">optional</span>';
h+=' <span class="dur">'+sec.items.length+' items • '+sec.dur+'</span></h3>';
if(sec.d)h+='<p class="sd">'+sec.d+'</p>';
h+='<div class="count" id="c'+sec.n+'">'+doneN+' of '+ids.length+' done</div>';
h+='<div class="secbar"><i id="b'+sec.n+'" style="width:'+Math.round(doneN/ids.length*100)+'%"></i></div>';
h+='<ul class="lect">';
sec.items.forEach(it=>{
h+='<li'+(state[it[0]]?' class="fin"':'')+'><input type="checkbox" data-k="'+it[0]+'" '+(state[it[0]]?"checked":"")+'><span class="lic"><span class="lid">'+it[0]+'</span><span class="lt">'+it[1]+'</span><span class="tg '+it[3]+'">'+({V:"video",Q:"quiz",P:"practice",A:"note",R:"role play"}[it[3]]||it[3])+'</span></span><span class="dur2">'+(it[2]||'-')+'</span></li>';
});
h+='</ul></div>';
tocEl.insertAdjacentHTML("beforeend","<a id='tn"+sec.n+"' href='#sec"+sec.n+"'>"+sec.n+" ("+doneN+"/"+ids.length+")</a>");
partsEl.insertAdjacentHTML("beforeend",h);
});
const today=new Date();
const weeksEl=document.getElementById("weeks");
const IMAP={};SECTIONS.forEach(s=>s.items.forEach(it=>IMAP[it[0]]=it));
const TAG={V:"video",Q:"quiz",P:"practice",A:"note",R:"role play"};
const MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
function dayRow(id){
const it=IMAP[id];
return '<li data-k="'+id+'"'+(state[id]?' class="fin"':'')+'><input type="checkbox" data-k="'+id+'" '+(state[id]?"checked":"")+'><span class="did">'+id+'</span><span>'+it[1]+'</span><span class="tg '+it[3]+'">'+(TAG[it[3]]||it[3])+'</span><span class="dur2">'+(it[2]||'-')+'</span></li>';
}
WEEKS.forEach(w=>{
let badge="";
const st=new Date(w.s),en=new Date(w.e+"T23:59:59");
if(today>=st&&today<=en)badge='<span class="badge now">← you are here</span>';
else if(today>en)badge='<span class="badge past">done</span>';
else badge='<span class="badge future">upcoming</span>';
const p=PLAN.filter(x=>x.w===w.w)[0];
let h='<div class="week" id="wk'+w.w+'"><span class="hrs">'+w.h+'</span><h3>Week '+w.w+badge+'</h3><div class="rng">'+w.r+'</div><ul>';
w.items.forEach(it=>h+="<li>"+it+"</li>");
h+='</ul>';
h+='<div class="count" id="wc'+w.w+'"></div><div class="secbar"><i id="wb'+w.w+'"></i></div>';
h+='<div class="days">';
p.days.forEach((ids,i)=>{
const d=new Date(w.s+"T12:00:00");d.setDate(d.getDate()+i);
let sec=0;ids.forEach(id=>sec+=IMAP[id][6]||0);
const notes=(p.dayNotes&&p.dayNotes[i])||[];
const done=ids.filter(id=>state[id]).length;
h+='<div class="day" id="d'+w.w+'-'+i+'"><div class="dayhd"><b>'+d.toLocaleDateString("en-US",{weekday:"short",day:"numeric",month:"short"})+(notes.some(n=>/^Thursday|^🏆/.test(n))?'<span class="daytag">timed test</span>':'')+'</b><span class="daymeta">'+(ids.length?ids.length+' items • '+Math.round(sec/60)+' min':'test and practice only')+' • <span id="ds'+w.w+'-'+i+'">'+done+'/'+ids.length+'</span></span></div>';
if(notes.length)notes.forEach(n=>h+='<p class="daynote">'+n+'</p>');
h+='<div class="dbar"><i id="dbar'+w.w+'-'+i+'"></i></div><ul class="dlist">';
ids.forEach(id=>h+=dayRow(id));
h+='</ul></div>';
});
h+='</div>';
if(p.buf&&p.buf.length){
h+='<details class="buf"><summary>Optional / General-training items ('+p.buf.length+') — skip unless you need them</summary><ul class="dlist">';
p.buf.forEach(id=>h+=dayRow(id));
h+='</ul></details>';
}
h+='</div>';
weeksEl.insertAdjacentHTML("beforeend",h);
});
renderCatch();
document.querySelectorAll('input[data-k]').forEach(cb=>cb.addEventListener("change",e=>{
const k=e.target.dataset.k;
if(e.target.checked)state[k]=1;else delete state[k];
localStorage.setItem(KEY,JSON.stringify(state));
refresh();
}));
refresh();
}
function refresh(){
const done=Object.keys(state).filter(k=>state[k]).length;
const pct=totalItems?Math.round(done/totalItems*100):0;
document.getElementById("pct").textContent=pct+"%";
document.getElementById("cnt").textContent="("+done+" of "+totalItems+" items)";
document.getElementById("barFill").style.width=pct+"%";
let leftSec=0;
SECTIONS.forEach(sec=>{
const ids=sec.items.map(i=>i[0]);
const d=ids.filter(k=>state[k]).length;
const c=document.getElementById("c"+sec.n);if(c)c.textContent=d+" of "+ids.length+" done";
const b=document.getElementById("b"+sec.n);if(b)b.style.width=Math.round(d/ids.length*100)+"%";
const a=document.getElementById("tn"+sec.n);if(a)a.textContent=sec.n+" ("+d+"/"+ids.length+")";
sec.items.forEach(it=>{if(!state[it[0]])leftSec+=it[5]||0});
});
const left=Math.floor(leftSec/3600)+"h "+String(Math.round(leftSec%3600/60)).padStart(2,"0")+"m";
document.getElementById("left").textContent=" • left: "+left;
document.getElementById("statLeft").textContent="⏳ "+left+" of content still to watch";
document.querySelectorAll('input[data-k]').forEach(cb=>{
const on=!!state[cb.dataset.k];cb.checked=on;
if(cb.closest){const li=cb.closest("li");if(li)li.classList.toggle("fin",on);}
});
const now=new Date();
PLAN.forEach(p=>{
const all=p.days.reduce((a,d)=>a.concat(d),[]);
const dn=all.filter(k=>state[k]).length;
const wc=document.getElementById("wc"+p.w);if(wc)wc.textContent=dn+" of "+all.length+" items done";
const wb=document.getElementById("wb"+p.w);if(wb)wb.style.width=Math.round(dn/all.length*100)+"%";
const d0=new Date(p.s+"T00:00:00");
p.days.forEach((ids,i)=>{
const e=document.getElementById("ds"+p.w+"-"+i);if(e)e.textContent=ids.filter(k=>state[k]).length+"/"+ids.length;
const bar=document.getElementById("dbar"+p.w+"-"+i);if(bar)bar.style.width=Math.round(ids.filter(k=>state[k]).length/ids.length*100)+"%";
const day=document.getElementById("d"+p.w+"-"+i);
if(day&&day.classList){
const dd=new Date(d0.getTime()+i*864e5);
if(dd.toDateString()===now.toDateString())day.classList.add("today");
if(ids.length&&ids.every(k=>state[k]))day.classList.add("done");
}
});
});
refreshCatch();
}
function resetAll(){if(confirm("Reset all lecture progress?")){state={};localStorage.setItem(KEY,"{}");location.reload()}}
render();
</script>
<button id="toTop" title="Back to the top of the page" aria-label="Back to top">↑</button>
<script>
const toTop=document.getElementById("toTop");
window.addEventListener("scroll",()=>{toTop.classList.toggle("show",window.scrollY>400)},{passive:true});
toTop.addEventListener("click",()=>{window.scrollTo({top:0,behavior:"smooth"})});
</script>
</body>
</html>
`;
fs.writeFileSync(D + 'index_en2_new.html', PAGE, 'utf8');
console.log('built index_en2_new.html bytes=' + Buffer.byteLength(PAGE, 'utf8'), 'items=', allItems);
