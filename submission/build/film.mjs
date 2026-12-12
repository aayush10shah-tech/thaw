// Records the demo: the real game in an iframe on the left, captions on the right, timed to work/timeline.json.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const tl = JSON.parse(readFileSync('work/timeline.json', 'utf8'));
const S = Object.fromEntries(tl.scenes.map((s) => [s.scene, s]));
const b = await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'] });
const tc = Date.now();
const p = await c.newPage();
await p.goto('file:///C:/Users/shaha_aqyzcmu/Downloads/thaw/submission/build/film.html');
const fr = () => p.frames().find((f) => f.url().includes('5191'));
await fr().waitForSelector('.cube'); await p.waitForTimeout(800);
rmSync('work/frames', { recursive: true, force: true }); mkdirSync('work/frames', { recursive: true });
const frames = []; const cdp = await c.newCDPSession(p);
cdp.on('Page.screencastFrame', ({ data, sessionId }) => { const f = `work/frames/${String(frames.length).padStart(5, '0')}.jpg`; writeFileSync(f, Buffer.from(data, 'base64')); frames.push({ f, t: Date.now() }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1280, maxHeight: 720 });
await p.waitForTimeout(600);
const t0 = Date.now();
const at = async (sec) => { const ms = t0 + sec * 1000 - Date.now(); if (ms > 0) await p.waitForTimeout(ms); };
const cube = (n) => fr().click(`.tray .well:nth-child(${n}) .cube`);
const op = (s) => fr().locator('.ops .op').nth(['+', '−', '×', '÷'].indexOf(s)).click();
const btn = (re) => fr().locator('button', { hasText: re }).first().click();
const aside = (h) => p.evaluate((x) => window.setAside(x), h);
const fuseAt = async (t, a, bb, o) => { await at(t); await cube(a); await at(t + 0.6); await cube(bb); await at(t + 1.7); await op(o); };
const L = (s, i = 0) => S[s].lines[i].start;
const actions = {
  rules: async () => { await at(L('rules', 1) + 0.4); await btn(/Start thawing/); await at(L('rules', 1) + 2.4); await cube(3); await at(L('rules', 1) + 3.0); await cube(4); },
  m1: async () => { await at(L('m1') + 0.5); await op('+'); },
  m2: () => fuseAt(L('m2') + 0.1, 4, 1, '×'),
  m3: () => fuseAt(L('m3') + 0.1, 2, 5, '×'),
  m4: () => fuseAt(L('m4') + 0.1, 1, 5, '+'),
  loop: async () => { await at(L('loop') + 4.2); await btn(/^Close$/); await at(L('loop') + 5.0); await btn(/Copy result/); await at(L('loop', 1)); await fr().evaluate(() => document.querySelector('.line').scrollIntoView({ block: 'center', behavior: 'smooth' })); },
  gen: async () => {
    await aside('<code>seed: thaw-2026-12-12</code><br>→ tray 6 · 6 · 2 · 2 · 15<br>→ target 71, par 4');
    await at(L('gen', 1)); await fr().evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }));
    await aside('<code>seed: thaw-2026-12-12</code><br>→ tray 6 · 6 · 2 · 2 · 15<br>→ target 71, par 4<br><span class="q">Checked over 140 days: par is exact on every day, and 135 of them need the melt.</span>');
  },
  week: async () => {
    await aside('<table>' + [['Mon', 4, 2], ['Tue', 4, 3], ['Wed', 5, 3], ['Thu', 5, 3], ['Fri', 6, 3], ['Sat', 5, 4], ['Sun', 5, 4]].map(([d, n, par]) => `<tr class="${d === 'Mon' ? 'hi' : ''}"><td>${d}</td><td>${n} cubes</td><td>par ${par}</td></tr>`).join('') + '</table>');
    await c.clock.setFixedTime(new Date(2026, 11, 14, 10, 0));
    await p.evaluate(() => { document.getElementById('game').src = 'http://localhost:5191/?monday'; });
    await p.waitForTimeout(1200); await fr().waitForSelector('.cube');
  },
  monday: async () => { await aside('<span class="q">Monday · make 59 from 9 · 6 · 9 · 10</span>'); await fuseAt(L('monday') + 0.8, 2, 4, '×'); await fuseAt(L('monday', 1) + 0.1, 1, 3, '+'); },
  outro: async () => { await at(L('outro') + 1.0); await btn(/^Close$/).catch(() => {}); await aside('Play free, no sign-up:<br><b>aayush10shah-tech.github.io/thaw</b>'); },
};
for (const s of tl.scenes) {
  await at(s.start);
  const run = (actions[s.scene] ?? (async () => {}))();
  for (const l of s.lines) { await at(l.start); await p.evaluate((t) => window.setCap(t), l.text); }
  await run;
}
await at(tl.duration + 0.6);
await cdp.send('Page.stopScreencast'); await c.close(); await b.close();
const end = t0 + (tl.duration + 0.6) * 1000;
let first = frames.findLastIndex((x) => x.t <= t0); if (first < 0) first = 0;
const use = frames.slice(first).filter((x, i) => i === 0 || x.t > t0);
const lines = use.map((x, i) => `file '${x.f.replace('work/', '')}'\nduration ${((Math.min(end, use[i + 1]?.t ?? end) - Math.max(t0, x.t)) / 1000).toFixed(3)}`);
writeFileSync('work/frames.txt', lines.join('\n') + `\nfile '${use.at(-1).f.replace('work/', '')}'\n`);
console.log('frames', frames.length, 'used', use.length);
