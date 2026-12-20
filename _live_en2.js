// Verifies the LIVE deployed page (sections + day plan + catch-up panel) against the local build
const fs = require('fs'), crypto = require('crypto'), vm = require('vm');
const D = __dirname + '/';
(async () => {
  const local = fs.readFileSync(D + 'index.html');
  const t = await (await fetch('https://almalli.github.io/ielts-band7-plan/index.html?cb=' + Date.now())).text();
  const live = Buffer.from(t, 'utf8');
  const h = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12);
  console.log('local bytes', local.length, h(local), '| live bytes', live.length, h(live), '| identical:', h(local) === h(live));
  const tEn = t.replace(/<!--AR-->[\s\S]*?<!--\/AR-->/g, '').replace(/\/\*AR\*\/[\s\S]*?\/\*\/AR\*\//g, '');
  console.log('arabic chars on live outside the routine link:', (tEn.match(/[\u0600-\u06FF]/g) || []).length, '| rtl outside:', /dir="rtl"/.test(tEn), '| routine button:', t.includes('id="routineBtn"'));
  const js = [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  let hp = '', hw = '', toc = '', hc = ''; const els = {};
  const mkEl = id => els[id] || (els[id] = {
    innerHTML: '', textContent: '', hidden: true, style: {},
    classList: { add() { }, remove() { }, toggle() { }, contains: () => false },
    insertAdjacentHTML(_, x) { if (id === 'parts') hp += x; if (id === 'weeks') hw += x; if (id === 'toc') toc += x; if (id === 'catchDays') hc += x; },
    setAttribute() { }
  });
  global.localStorage = { getItem: () => null, setItem: () => { } };
  global.document = { getElementById: id => mkEl(id), querySelectorAll: () => [] };
  global.window = { addEventListener: () => { }, scrollTo: () => { } };
  global.confirm = () => false;
  new vm.Script(js).runInNewContext(globalThis, { console });
  console.log('RENDER FROM LIVE: cards=' + (hp.match(/<div class="card" id="sec/g) || []).length +
    ' sectionBoxes=' + (hp.match(/<input type="checkbox" data-k=/g) || []).length +
    ' weeks=' + (hw.match(/<div class="week" id="wk/g) || []).length +
    ' dayCards=' + (hw.match(/<div class="day"/g) || []).length +
    ' dayBoxes=' + (hw.match(/<input type="checkbox" data-k=/g) || []).length +
    ' buffers=' + (hw.match(/<details class="buf"/g) || []).length +
    ' tocLinks=' + (toc.match(/<a id='tn/g) || []).length + ')');
  console.log('ROUTINE LINK ON LIVE: ' + t.includes('id="routineBtn"') + ' | old catch-up panel gone: ' + !t.includes('id="catchup"'));
})().catch(e => console.log('ERR', e.message));
