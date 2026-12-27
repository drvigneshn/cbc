// Offline, fingers on a phone, and inside a frame. Run by tools/test.cjs
const { chromium } = require('playwright');
const U = process.env.KOVIL; const part = process.argv[2];
const bare = JSON.parse(require('fs').readFileSync(__dirname + '/../../data/temples.json', 'utf8')).temples.find(t => !t.guide); // still a short entry
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => ok(false, 'page error ' + e.message));

  if (part === 'offline') {
    await p.goto(U + '#list'); await p.waitForSelector('#rows .row');
    await p.evaluate(async () => { await caches.open('someone-elses-cache'); await caches.open('kovil-v0.0.1'); await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 });
    const names = await p.evaluate(() => caches.keys());
    ok(names.includes('someone-elses-cache'), 'other caches left alone'); ok(!names.includes('kovil-v0.0.1'), 'own old cache removed'); console.log('caches', names.join(', '));
    await c.setOffline(true);
    await p.goto(U + '#chidambaram'); await p.reload(); await p.waitForSelector('#page h1');
    ok(await p.evaluate(() => document.querySelector('.hero img').decode().then(() => true).catch(() => false)), 'photo offline');
    ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px "Anek Tamil"', 'கோயில்'))), 'Tamil font offline');
    await p.evaluate(() => { location.hash = 'madurai'; }); await p.waitForTimeout(400); ok((await p.locator('#page h1').innerText()).includes('Madurai'), 'another temple offline');
    await p.evaluate(h => { location.hash = h; }, bare.id); await p.waitForSelector('#pmap .pin').catch(() => 0); ok(await p.locator('#pmap .pin').count() > 3, 'map offline');
  }

  if (part === 'touch') {
    await p.goto(U + '#' + 'map'); await p.waitForSelector('#smap .pin'); const s = await c.newCDPSession(p);
    const k = () => p.evaluate(() => document.querySelector('#smap .g').getAttribute('transform').match(/-?[\d.]+/g).map(Number));
    const T = async (type, pts) => { await s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); await p.waitForTimeout(16); };
    const a = await k(), Y = await p.evaluate(() => { const r = document.querySelector('#smap').getBoundingClientRect(); return r.top + r.height / 2; }); // the middle of the map
    await T('touchStart', [[170, Y], [220, Y]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[170 - i * 9, Y], [220 + i * 9, Y]]); await T('touchEnd', []); await p.waitForTimeout(150);
    const q = await k(); ok(q[2] > a[2] * 2, 'pinch zooms ' + a[2] + ' -> ' + q[2]);
    ok(await p.locator('#smap.free').count() === 1, 'map takes over dragging once zoomed');
    await T('touchStart', [[200, Y - 60]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[200, Y - 60 + i * 10]]); await T('touchEnd', []); await p.waitForTimeout(150);
    const r = await k(); ok(r[1] - q[1] > 50, 'drag moves the zoomed map ' + (r[1] - q[1])); ok(await p.evaluate(() => scrollY) === 0, 'page stays still while dragging the map');
    await p.tap('#smap [data-z="0"]'); await p.waitForTimeout(200);
    await p.waitForTimeout(400); const h = await k(); ok(Math.abs(h[2] - a[2]) < .01, 'whole state again ' + h[2]);
    // on a phone the map is a place of its own: one finger moves it at once, and nothing scrolls away
    await T('touchStart', [[200, Y + 60]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[200, Y + 60 - i * 10]]); await T('touchEnd', []); await p.waitForTimeout(200);
    { const v = await k(); ok(h[1] - v[1] > 50 && await p.evaluate(() => scrollY) === 0, 'one finger moves the map at full view ' + (h[1] - v[1])); }
    ok(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight) <= 0, 'the map place fits the screen: ' + await p.evaluate(() => document.documentElement.scrollHeight - innerHeight));
    await p.tap('#smap [data-z="0"]'); await p.waitForTimeout(700);
    // beside a list, on a tablet, one finger over the map at full view scrolls the page: up if it can, else down
    if (bare) { const c2 = await b.newContext({ viewport: { width: 820, height: 1100 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }); await c2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); const q = await c2.newPage(); await q.goto(U + '#' + bare.id); await q.waitForSelector('#pmap .pin'); await q.locator('#pmap').scrollIntoViewIfNeeded(); await q.waitForTimeout(200); const s2 = await c2.newCDPSession(q), r = await q.evaluate(() => { const r = document.querySelector('#pmap').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, scrollY]; });
      const t2 = async (type, pts) => { await s2.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); await q.waitForTimeout(20); }; const way = r[2] > 100 ? 1 : -1; await t2('touchStart', [[r[0], r[1]]]); for (let i = 1; i <= 14; i++) await t2('touchMove', [[r[0], r[1] + way * i * 16]]); await t2('touchEnd', []); await q.waitForTimeout(500);
      ok((r[2] - await q.evaluate(() => scrollY)) * way > 80, 'the page scrolls over a map that stands beside a list ' + r[2] + ' -> ' + await q.evaluate(() => scrollY)); await c2.close(); }
    const pt = await p.evaluate(() => { const t = [...document.querySelectorAll('#smap .lbl')].find(e => e.textContent.includes('Rameswaram')).getBoundingClientRect(); return [t.left - 6, t.top + t.height / 2]; });
    await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(250); ok(await p.locator('.peek').count() === 1, 'tap opens the card');
    const at = await k(); await p.tap('.peek .x'); await p.waitForTimeout(700); const back = await k(); ok(Math.abs(back[1] - a[1]) < 1, 'closing the card puts the map back ' + at + ' -> ' + back);
    // tapping the crowded delta zooms in instead of guessing
    const d = await p.evaluate(() => { const c = [...document.querySelectorAll('#smap .pin')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return c.map(q => [q, c.filter(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 12).length]).sort((x, y) => y[1] - x[1])[0][0]; });
    await p.touchscreen.tap(d[0], d[1]); await p.waitForTimeout(700); const z = await k(); ok(z[2] > a[2] * 1.5, 'tap in the crowded delta zooms in ' + d);
    await p.tap('#smap [data-z="0"]'); await p.waitForTimeout(500);
    // the card opens under the finger: the same tap must not press its buttons
    for (const name of ['Kanyakumari', 'Suchindram', 'Tiruchendur', 'Courtallam']) {
      const q = await p.evaluate(n => { const t = [...document.querySelectorAll('#smap .lbl')].find(e => e.textContent.includes(n)); if (!t) return null; const l = t.getBoundingClientRect(), pins = [...document.querySelectorAll('#smap .pin')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return pins.sort((x, y) => Math.hypot(x[0] - l.left, x[1] - l.top - 8) - Math.hypot(y[0] - l.left, y[1] - l.top - 8))[0]; }, name);
      if (!q) { ok(false, 'no label ' + name); continue; }
      await p.evaluate(() => { window.G = []; document.addEventListener('click', e => { const a = e.target.closest('.peek a'); if (a) { G.push(a.textContent); e.preventDefault(); } }, { capture: true, once: false }); });
      await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(500);
      const g = await p.evaluate(() => [G.length, location.hash, document.querySelectorAll('.peek').length, document.querySelector('#smap .g').getAttribute('transform')]);
      ok(g[0] === 0 && g[1] === '#' + 'map', name + ': the tap pressed a card button by accident ' + g);
      await p.evaluate(() => document.querySelector('.peek .x')?.click()); await p.tap('#smap [data-z="0"]'); await p.waitForTimeout(500);
    }
  }

  if (part === 'framed') {
    // same restrictions as a sandboxed preview: opaque origin, no storage
    await p.route('**/frame.html', r => r.fulfill({ contentType: 'text/html', body: `<body style="margin:0"><iframe sandbox="allow-scripts allow-popups" src="${U}index.html" style="border:0;width:390px;height:844px"></iframe>` }));
    await p.route(u => u.href.startsWith(U) && !u.href.endsWith('frame.html'), async r => { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), 'access-control-allow-origin': '*' } }); });
    await p.goto(U + 'frame.html'); const f = p.frameLocator('iframe'); await f.locator('#near .row').first().waitFor(); await f.locator('#bar [data-p=list]').click(); await f.locator('#rows .row').first().waitFor();
    ok(await f.locator('#rows .row').count() === require('../../data/temples.json').temples.length, 'list works without storage'); ok(await f.locator('#from option[value=me]').count() === 0, 'no location option when framed');
    await f.locator('#lang').click(); ok(await f.locator('#hT').innerText() === 'தமிழ்நாட்டுக் கோயில்கள்', 'language switch without storage');
    await f.locator('#rows .row').first().click(); await f.locator('#page h1').waitFor(); ok(await f.locator('#page a[target]').count() === 0, 'no new-window links when framed');
    // a frame that lets the diary be kept, but no file be saved: the diary must not promise a copy
    await p.route('**/frame2.html', r => r.fulfill({ contentType: 'text/html', body: `<body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin" src="${U}index.html#diary" style="border:0;width:390px;height:844px"></iframe>` }));
    await p.goto(U + 'frame2.html'); const g = p.frameLocator('iframe'); await g.locator('#book [data-do=visit]').first().waitFor();
    ok((await g.locator('#book').innerText()).includes('no copy can be saved') && await g.locator('#undo, [data-do=copy]').count() === 0, 'a diary inside another page says that no copy can be saved, and offers none');
  }
  console.log(part, n - bad, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', part, e.message.slice(0, 500)); process.exit(1); });
