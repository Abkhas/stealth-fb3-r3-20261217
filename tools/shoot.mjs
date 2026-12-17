// Headless Chrome screenshot + console harness for the game (CDP over Node's built-in WebSocket).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const BASE = process.env.GAME_URL || 'http://127.0.0.1:8080/';
const OUT = process.argv[2] || 'screenshots';
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover' },
  { name: '2-recovery.jpg', query: '?shot=recovery' },
  { name: '3-masking.jpg', query: '?shot=masking' },
  { name: '4-title.jpg', query: '?shot=title' },
];

mkdirSync(OUT, { recursive: true });
const profile = `C:/Users/handg/AppData/Local/Temp/moonpatch-chrome-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--window-size=1024,640',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
], { stdio: 'ignore' });

async function waitJson(path, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}${path}`);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(150);
  }
  throw new Error(`CDP not ready: ${path}`);
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.handlers.get(msg.method) || []) fn(msg.params);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 15000);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
}

const errors = [];
try {
  await waitJson('/json/version');
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const cdp = new CDP(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails;
    errors.push(`EXCEPTION: ${d.text} ${d.exception?.description || ''} @${d.url || ''}:${d.lineNumber}`);
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error' || p.type === 'warning') {
      errors.push(`CONSOLE ${p.type}: ${p.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
  });
  for (const shot of SHOTS) {
    if (ONLY && !ONLY.includes(shot.name)) continue;
    errors.length = 0;
    try {
      await cdp.send('Page.navigate', { url: BASE + shot.query });
      await sleep(1000);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      writeFileSync(`${OUT}/${shot.name}`, Buffer.from(data, 'base64'));
      const info = await cdp.send('Runtime.evaluate', {
        expression: `JSON.stringify({screen: window.__moonpatch?.screen, frozen: window.__moonpatch?.frozen, w: window.__moonpatch?.world?.level?.id, canvas: [document.getElementById('game')?.width, document.getElementById('game')?.height]})`,
        returnByValue: true,
      });
      console.log(shot.name, info.result.value, errors.length ? `ERRORS: ${errors.join(' | ')}` : 'no-errors');
    } catch (e) {
      console.log(shot.name, 'FAILED', e.message, errors.join(' | '));
    }
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(0);
}
