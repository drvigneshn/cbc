// Offline, fingers on a phone, and inside a frame. Run by tools/test.cjs
const { chromium } = require('playwright');
const U = process.env.KOVIL; const part = process.argv[2];
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => ok(false, 'page error ' + e.message));

  if (part === 'offline') {
    await p.goto(U); await p.waitForSelector('#list .row');
    await p.evaluate(async () => { await caches.open('someone-elses-cache'); await caches.open('kovil-v0.0.1'); await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 });
    const names = await p.evaluate(() => caches.keys());
    ok(names.includes('someone-elses-cache'), 'other caches left alone'); ok(!names.includes('kovil-v0.0.1'), 'own old cache removed'); console.log('caches', names.join(', '));
    await c.setOffline(true);
    await p.goto(U + '#chidambaram'); await p.reload(); await p.waitForSelector('#page h1');
    ok(await p.evaluate(() => document.querySelector('.pic img').decode().then(() => true).catch(() => false)), 'photo offline');
    ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px "Anek Tamil"', 'கோயில்'))), 'Tamil font offline');
    await p.evaluate(() => { location.hash = 'madurai'; }); await p.waitForTimeout(400); ok((await p.locator('#page h1').innerText()).includes('Madurai'), 'another temple offline');
    ok(await p.locator('#pmap .pin').count() > 3, 'map offline');
  }

  if (part === 'touch') {
    await p.goto(U); await p.waitForSelector('#list .row'); const s = await c.newCDPSession(p);
    const k = () => p.evaluate(() => document.querySelector('#map .g').getAttribute('transform').match(/-?[\d.]+/g).map(Number));
    const T = async (type, pts) => { await s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); await p.waitForTimeout(16); };
    const a = await k(), Y = await p.evaluate(() => { const r = document.querySelector('#map').getBoundingClientRect(); return r.top + r.height / 2; }); // the middle of the map
    await T('touchStart', [[170, Y], [220, Y]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[170 - i * 9, Y], [220 + i * 9, Y]]); await T('touchEnd', []); await p.waitForTimeout(150);
    const q = await k(); ok(q[2] > a[2] * 2, 'pinch zooms ' + a[2] + ' -> ' + q[2]);
    ok(await p.locator('#map.free').count() === 1, 'map takes over dragging once zoomed');
    await T('touchStart', [[200, Y - 60]]); for (let i = 1; i <= 8; i++) await T('touchMove', [[200, Y - 60 + i * 10]]); await T('touchEnd', []); await p.waitForTimeout(150);
    const r = await k(); ok(r[1] - q[1] > 50, 'drag moves the zoomed map ' + (r[1] - q[1])); ok(await p.evaluate(() => scrollY) === 0, 'page stays still while dragging the map');
    await p.tap('#map [data-z="0"]'); await p.waitForTimeout(200);
    await p.waitForTimeout(400); const h = await k(); ok(Math.abs(h[2] - a[2]) < .01, 'whole state again ' + h[2]);
    await T('touchStart', [[200, Y + 120]]); for (let i = 1; i <= 14; i++) { await T('touchMove', [[200, Y + 120 - i * 16]]); await p.waitForTimeout(20); } await T('touchEnd', []); await p.waitForTimeout(500);
    ok(await p.evaluate(() => scrollY) > 80, 'page scrolls over the map at full view ' + await p.evaluate(() => scrollY) + ' ' + JSON.stringify(await k()));
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700);
    const pt = await p.evaluate(() => { const t = [...document.querySelectorAll('#map .lbl')].find(e => e.textContent.includes('Rameswaram')).getBoundingClientRect(); return [t.left - 6, t.top + t.height / 2]; });
    await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(250); ok(await p.locator('.peek').count() === 1, 'tap opens the card');
    const at = await k(); await p.tap('.peek .x'); await p.waitForTimeout(700); const back = await k(); ok(Math.abs(back[1] - a[1]) < 1, 'closing the card puts the map back ' + at + ' -> ' + back);
    // tapping the crowded delta zooms in instead of guessing
    const d = await p.evaluate(() => { const c = [...document.querySelectorAll('#map .pin')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return c.map(q => [q, c.filter(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 12).length]).sort((x, y) => y[1] - x[1])[0][0]; });
    await p.touchscreen.tap(d[0], d[1]); await p.waitForTimeout(700); const z = await k(); ok(z[2] > a[2] * 1.5, 'tap in the crowded delta zooms in ' + d);
    await p.tap('#map [data-z="0"]'); await p.waitForTimeout(500);
    // the card opens under the finger: the same tap must not press its buttons
    for (const name of ['Kanyakumari', 'Suchindram', 'Tiruchendur', 'Courtallam']) {
      const q = await p.evaluate(n => { const t = [...document.querySelectorAll('#map .lbl')].find(e => e.textContent.includes(n)); if (!t) return null; const l = t.getBoundingClientRect(), pins = [...document.querySelectorAll('#map .pin')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return pins.sort((x, y) => Math.hypot(x[0] - l.left, x[1] - l.top - 8) - Math.hypot(y[0] - l.left, y[1] - l.top - 8))[0]; }, name);
      if (!q) { ok(false, 'no label ' + name); continue; }
      await p.evaluate(() => { window.G = []; document.addEventListener('click', e => { const a = e.target.closest('.peek a'); if (a) { G.push(a.textContent); e.preventDefault(); } }, { capture: true, once: false }); });
      await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(500);
      const g = await p.evaluate(() => [G.length, location.hash, document.querySelectorAll('.peek').length, document.querySelector('#map .g').getAttribute('transform')]);
      ok(g[0] === 0 && (g[1] === '' || g[1] === '#home'), name + ': the tap pressed a card button by accident ' + g);
      await p.evaluate(() => document.querySelector('.peek .x')?.click()); await p.tap('#map [data-z="0"]'); await p.waitForTimeout(500);
    }
  }

  if (part === 'framed') {
    // same restrictions as a sandboxed preview: opaque origin, no storage
    await p.route('**/frame.html', r => r.fulfill({ contentType: 'text/html', body: `<body style="margin:0"><iframe sandbox="allow-scripts allow-popups" src="${U}index.html" style="border:0;width:390px;height:844px"></iframe>` }));
    await p.route(u => u.href.startsWith(U) && !u.href.endsWith('frame.html'), async r => { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), 'access-control-allow-origin': '*' } }); });
    await p.goto(U + 'frame.html'); const f = p.frameLocator('iframe'); await f.locator('#list .row').first().waitFor();
    ok(await f.locator('#list .row').count() === 58, 'list works without storage'); ok(await f.locator('#from option[value=me]').count() === 0, 'no location option when framed');
    await f.locator('#lang').click(); ok(await f.locator('#hT').innerText() === 'தமிழ்நாட்டுக் கோயில்கள்', 'language switch without storage');
    await f.locator('#list .row').first().click(); await f.locator('#page h1').waitFor(); ok(await f.locator('#page a[target]').count() === 0, 'no new-window links when framed');
  }
  console.log(part, n - bad, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', part, e.message.slice(0, 500)); process.exit(1); });
