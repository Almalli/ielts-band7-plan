// Waits for the internet to come back, then pushes the committed day-plan build
// and verifies the live page. Run in the background; logs to autodeploy.log
const fs = require('fs'), net = require('net'), { execSync } = require('child_process');
const D = 'C:/Users/abade/Documents/New OpenCode Project/ielts-band7-site/';
const log = m => fs.appendFileSync(D + 'autodeploy.log', new Date().toISOString() + ' ' + m + '\n');
const MAX_MIN = 45;

function tcpAlive() {
  return new Promise(res => {
    const s = net.connect({ host: 'github.com', port: 443, timeout: 6000 });
    s.on('connect', () => { s.destroy(); res(true); });
    s.on('error', () => res(false));
    s.on('timeout', () => { s.destroy(); res(false); });
  });
}

(async () => {
  const end = Date.now() + MAX_MIN * 60000;
  while (Date.now() < end) {
    let up = false;
    try { up = await tcpAlive(); } catch (e) { up = false; }
    if (up) {
      log('internet is back - pushing');
      try {
        execSync('git push origin main', { cwd: D, stdio: 'pipe' });
        log('push ok');
        await new Promise(r => setTimeout(r, 25000));
        const out = execSync('node _live_en2.js', { cwd: D }).toString();
        log('live check:\n' + out);
        console.log(out);
        return;
      } catch (e) {
        log('push failed: ' + (e.stderr ? e.stderr.toString().trim() : e.message));
      }
    } else {
      log('still offline');
    }
    await new Promise(r => setTimeout(r, 30000));
  }
  log('gave up after ' + MAX_MIN + ' minutes offline');
})();
