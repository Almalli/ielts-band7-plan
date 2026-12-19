// Builds catchup/index.html (a separate section of the site; index.html is not touched) — the catch-up plan tracker (Arabic UI). It shares the progress key with index.html
// (same origin almalli.github.io), so a tick here is a tick in the main tracker and the other way round.
// Settings: RESUME_AFTER = last lecture already finished, START = first catch-up day, EXTRA = extra minutes per day.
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
  const iso = d.toISOString().slice(0, 10);
  const notes = ids.filter(id => NOTE[id]).map(id => NOTE[id]);
  if (d.getUTCDay() === 4 && ids.length) notes.push(THU);
  days.push({ date: iso, ids, min: Math.round(m), notes, behind: Math.round(cap - cum) });
  if (cap - cum <= 1) break;
}
const last = days[days.length - 1];
const DATA = JSON.stringify({ days, items: Object.fromEntries(days.flatMap(d => d.ids).map(id => [id, [items[id].t, items[id].d, items[id].ty, Math.round(items[id].e / 60)]])), end: last.date });

const PAGE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>خطة اللحاق — IELTS Band 7</title>
<style>
:root{--p:#7c3aed;--pd:#5b21b6;--bg:#f6f4fb;--card:#fff;--tx:#1f2937;--mu:#6b7280;--bd:#e5e1f0;--g:#059669;--a:#d97706}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Tahoma,"Segoe UI",Arial,sans-serif;background:var(--bg);color:var(--tx);line-height:1.65}
.wrap{max-width:900px;margin:0 auto;padding:0 16px 40px}
header{background:linear-gradient(135deg,#4c1d95,#7c3aed 60%,#a855f7);color:#fff;padding:26px 0 20px}
header h1{font-size:1.4rem}header p{opacity:.92;margin-top:4px;font-size:.92rem}
.nav{margin-top:12px;display:flex;gap:8px;flex-wrap:wrap}
.nav a{background:#fff;color:var(--pd);font-weight:700;font-size:.85rem;padding:6px 14px;border-radius:9px;text-decoration:none}
.sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0}
.box{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:12px 14px}
.box small{color:var(--mu);display:block;font-size:.78rem}.box b{font-size:1.15rem;color:var(--pd)}
.box.resume{border-color:#e8c96a;background:#fff7e0}
.bar{height:10px;background:#e6e0f5;border-radius:99px;overflow:hidden;margin-top:8px}
.bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7c3aed,#059669);transition:width .3s}
.habit{background:#f3f0fa;border:1px solid var(--bd);border-radius:12px;padding:10px 14px;font-size:.88rem;margin:10px 0}
.day{background:var(--card);border:1px solid var(--bd);border-radius:13px;padding:12px 14px;margin:12px 0}
.day.today{border:2px solid #e8c96a;background:#fffdf5}
.day.done{background:#eefbf3;border-color:#bfe6cd}
.day.late{border-color:#f3b4b4}
.dh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
.dh b{color:var(--pd);font-size:1.02rem}
.meta{color:var(--mu);font-size:.8rem}
.tag{font-size:.7rem;border-radius:6px;padding:1px 8px;margin-inline-start:6px}
.tag.t{background:#fef3c7;color:#92400e}.tag.l{background:#fee2e2;color:#991b1b}.tag.d{background:#dcfce7;color:#166534}
.note{font-size:.84rem;color:#4c1d95;background:#f3f0fa;border-radius:8px;padding:5px 10px;margin:6px 0}
.note.test{background:#fef3c7;color:#92400e}
ul{list-style:none;margin-top:6px}
li{display:flex;gap:9px;align-items:flex-start;padding:5px 0;border-bottom:1px dashed #eee6f7;font-size:.9rem}
li:last-child{border-bottom:none}
li input{width:17px;height:17px;accent-color:var(--g);cursor:pointer;margin-top:4px;flex:none}
li .id{color:var(--pd);font-weight:700;font-size:.78rem;direction:ltr;flex:none;min-width:34px}
li .tt{flex:1;direction:ltr;text-align:left;cursor:pointer}
li .du{color:var(--mu);font-size:.76rem;direction:ltr;white-space:nowrap}
li.fin .tt{text-decoration:line-through;color:#9ca3af}
.end{background:#eefbf3;border:1px solid #bfe6cd;border-radius:12px;padding:12px 14px;margin:16px 0;font-size:.92rem}
footer{color:var(--mu);font-size:.8rem;text-align:center;margin-top:22px}
</style>
</head>
<body>
<header><div class="wrap">
<h1>🎯 خطة اللحاق — دورة IELTS Band 7</h1>
<p id="range"></p>
<div class="nav"><a href="../index.html#daily">الجدول الأساسي (9 أسابيع) ↗</a><a href="../index.html#sections">قائمة الأقسام ↗</a></div>
</div></header>
<div class="wrap">
<div class="sum">
<div class="box resume"><small>ارجع إلى</small><b id="resume">—</b><small id="resumeT" dir="ltr" style="text-align:right"></small></div>
<div class="box"><small>المتبقي من خطة اللحاق</small><b id="left">—</b><div class="bar"><i id="fill"></i></div></div>
<div class="box"><small>حالتك اليوم</small><b id="status">—</b><small id="statusT"></small></div>
</div>
<div class="habit">🔁 عادتان يومياً (غير محسوبتين في الدقائق): 30 دقيقة استماع عام + 15 كلمة من AWL، وتدريب 10 دقائق على الأسماء والتواريخ والأرقام والأسعار والرموز البريدية.<br>⏱ الدقائق المحسوبة = مدة المحاضرات والتمارين المذكورة في الدورة فقط؛ وقت حلّ الأسئلة قبل مشاهدة الحل خارجها.</div>
<div id="days"></div>
<div class="end">✅ بعد <b id="endd"></b> تكون قد لحقت بالجدول الأساسي. من اليوم التالي اتبع بطاقات الأيام في <a href="../index.html#daily">الجدول الأساسي</a>.</div>
<footer>التقدّم يُحفظ تلقائياً في هذا المتصفح، وهو نفسه تقدّم الموقع الرئيسي: علّم هنا فيظهر هناك.</footer>
</div>
<script>
const DATA=${DATA};
const KEY="ieltsband7lectrack2026";
let st={};try{st=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){st={}}
const TY={V:"فيديو",Q:"اختبار",P:"تمرين",A:"ملاحظة",R:"role play"};
const fmt=iso=>new Date(iso+"T12:00:00").toLocaleDateString("ar-JO-u-nu-latn",{weekday:"long",day:"numeric",month:"long"});
const todayIso=(()=>{const n=new Date();return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0")})();
const all=DATA.days.flatMap(d=>d.ids);
const totalMin=all.reduce((a,id)=>a+DATA.items[id][3],0);
document.getElementById("range").textContent="من "+fmt(DATA.days[0].date)+" إلى "+fmt(DATA.end)+" • نحو ساعتين يومياً • ترتيب الدورة محفوظ دون قفز";
document.getElementById("endd").textContent=fmt(DATA.end);
function build(){
const host=document.getElementById("days");
DATA.days.forEach((d,i)=>{
let h='<div class="day" id="d'+i+'"><div class="dh"><b>'+fmt(d.date)+'<span class="tag t" id="tt'+i+'"></span></b><span class="meta">'+d.ids.length+' عناصر • '+d.min+' دقيقة • <span id="c'+i+'"></span></span></div>';
d.notes.forEach(n=>h+='<div class="note'+(n.startsWith("⏱")?' test':'')+'">'+n+'</div>');
h+='<ul>';
d.ids.forEach(id=>{const it=DATA.items[id];h+='<li data-k="'+id+'"><input type="checkbox" data-k="'+id+'"><span class="id">'+id+'</span><span class="tt">'+it[0]+' <small style="color:#7c3aed">'+(TY[it[2]]||it[2])+'</small></span><span class="du">'+(it[1]||"-")+'</span></li>'});
h+='</ul></div>';
host.insertAdjacentHTML("beforeend",h);
});
document.querySelectorAll("input[data-k]").forEach(cb=>cb.addEventListener("change",e=>{
const k=e.target.dataset.k;if(e.target.checked)st[k]=1;else delete st[k];
try{localStorage.setItem(KEY,JSON.stringify(st))}catch(x){}
refresh();
}));
refresh();
}
function refresh(){
document.querySelectorAll("input[data-k]").forEach(cb=>{const on=!!st[cb.dataset.k];cb.checked=on;cb.closest("li").classList.toggle("fin",on)});
let leftMin=0,doneMin=0,lateN=0,lateMin=0,todayMin=0;
DATA.days.forEach((d,i)=>{
const done=d.ids.filter(id=>st[id]).length,el=document.getElementById("d"+i);
document.getElementById("c"+i).textContent=done+"/"+d.ids.length;
el.classList.remove("today","done","late");
const tag=document.getElementById("tt"+i);tag.className="tag";tag.textContent="";
const complete=done===d.ids.length;
if(complete){el.classList.add("done");tag.classList.add("d");tag.textContent="مكتمل ✓"}
else if(d.date<todayIso){el.classList.add("late");tag.classList.add("l");tag.textContent="متأخر"}
else if(d.date===todayIso){el.classList.add("today");tag.classList.add("t");tag.textContent="اليوم"}
d.ids.forEach(id=>{const m=DATA.items[id][3];if(st[id])doneMin+=m;else{leftMin+=m;if(d.date<todayIso){lateN++;lateMin+=m}if(d.date===todayIso)todayMin+=m}});
});
const first=all.find(id=>!st[id]);
document.getElementById("resume").textContent=first||"أنهيت الخطة 🎉";
document.getElementById("resumeT").textContent=first?DATA.items[first][0]:"";
const h=Math.floor(leftMin/60),m=leftMin%60;
document.getElementById("left").textContent=all.filter(id=>!st[id]).length+" عنصر • "+(h?h+" س ":"")+m+" د";
document.getElementById("fill").style.width=Math.round(doneMin/totalMin*100)+"%";
const s=document.getElementById("status"),t=document.getElementById("statusT");
if(!first){s.textContent="تمت الخطة";t.textContent=""}
else if(lateN){s.textContent="متأخر عن الخطة";t.textContent=lateN+" عنصر ("+lateMin+" دقيقة) من أيام سابقة"}
else if(todayIso<DATA.days[0].date){s.textContent="لم تبدأ بعد";t.textContent="تبدأ الخطة "+fmt(DATA.days[0].date)}
else{s.textContent="على الخطة ✓";t.textContent=todayMin?"بقي اليوم "+todayMin+" دقيقة":"أنهيت حصة اليوم"}
}
build();
</script>
</body>
</html>
`;
fs.mkdirSync(D + 'catchup', { recursive: true });
fs.writeFileSync(D + 'catchup/index.html', PAGE, 'utf8');
console.log('catchup/index.html', Buffer.byteLength(PAGE), 'bytes |', days.length, 'days |', days.reduce((a, d) => a + d.ids.length, 0), 'items');
days.forEach(d => console.log(d.date, d.ids[0], '-', d.ids[d.ids.length - 1], d.ids.length, 'items', d.min, 'min | behind', d.behind, '| notes', d.notes.length));
