// A second guide made of data only, slow loading, and what survives a new version. Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const U = process.env.KOVIL, D = __dirname + '/../../data/';
const T = JSON.parse(fs.readFileSync(D + 'temples.json', 'utf8')), G = JSON.parse(fs.readFileSync(D + 'chidambaram.json', 'utf8'));
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
// the smallest guide allowed: no bronze, curtain, walk, plan, verse, stories, trips or checks
const M = T.temples.filter(t => !t.guide).pop(), ME = [M.m[0], M.m[1], 250, 1, M.id];
// S: another short entry, which the second guide names in a story; L: a short entry that the guide of Chidambaram names, and what it says there
const S = T.temples.find(t => !t.guide && t.id !== M.id), L = T.temples.find(t => !t.guide && T.ties[t.id]?.includes('chidambaram')), SAYS = L && G.links.flatMap(l => l.p || []).find(p => p[0] === L.id)[1];
const mini = { id: M.id, checked: '2026-12-24', gate: [11.236, 79.739], lead: ['Lead', 'முன்னுரை'], photo: { ...G.photo, r: ['a'] }, facts: [{ k: ['K', 'கே'], v: ['V', 'வி'], r: ['a'] }], puja: ['05:00'], pujar: ['b'], tips: [{ t: ['T', 'தி'], x: ['X', 'எக்ஸ்'], r: ['a'] }], festlead: ['F', 'எப்'], festr: ['b'], srcnote: ['{n} sources', '{n} ஆதாரங்கள்'], festnote: ['N', 'என்'], special: [{ t: ['S', 'எஸ்'], x: ['X', 'எக்ஸ்'], r: ['b'] }],
  reach: { rail: { x: ['R', 'ஆர்'], r: ['a'], h: G.reach.rail.h, t: G.reach.rail.t.slice(0, 1), n: ['n', 'என்'], tr: ['a'], line: [...T.rail.line.slice(0, 3), ME] }, bus: { x: ['B', 'பி'], r: ['a'] }, car: { x: ['C', 'சி'], r: ['a'], d: [['Karaikal', 'காரைக்கால்', 38, 'Karaikal']] }, air: { x: ['A', 'ஏ'], r: ['a'] } },
  stories: [{ g: 'legend', k: 'trad', t: ['Milk', 'பால்'], x: ['x', 'எக்ஸ்'], r: ['a'], go: ['chidambaram', S.id] }], more: [], refs: { a: ['Source A', 'https://example.org/a', 'gov'], b: ['Source B', 'https://example.org/b', 'blog'] } };
const T2 = JSON.parse(JSON.stringify(T)); (T2.ties[S.id] ??= []).push(M.id); Object.assign(T2.temples.find(t => t.id === M.id), { guide: 1, o: { h: [['hr', 'https://example.org/h', '03:30-12:00 16:00-23:30']] } });
(async () => {
  const b = await chromium.launch();
  const mk = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, reducedMotion: 'reduce' });
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    if (o.two) { await c.route('**/data/temples.json', r => r.fulfill({ json: T2 })); await c.route(`**/data/${M.id}.json`, async r => { if (o.slow) await new Promise(f => setTimeout(f, o.slow)); await r.fulfill({ json: mini }); }); }
    const p = await c.newPage(); p.setDefaultTimeout(4000);
    p.on('pageerror', e => ok(false, 'page error ' + e.message)); if (!o.fail) p.on('console', m => { if (m.type() === 'error') ok(false, 'console ' + m.text()); });
    if (o.init) await p.addInitScript(o.init, o.arg);
    return p;
  };
  const go = (p, h) => p.evaluate(h => { location.hash = h; }, h);
  await Promise.all([(async () => {
    for (const w of [360, 1280]) {
      const p = await mk({ two: 1, w }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row');
      ok((await p.$$eval('#rows .row:has(.tag)', e => e.map(x => x.dataset.id))).join() === T2.temples.filter(t => t.guide).map(t => t.id).join(), 'the list marks every full guide');
      await go(p, M.id); await p.waitForSelector('.parts'); ok((await p.locator('.why summary').innerText()).trim() === 'From one source, an official one', 'one source, and an official one');
      const secs = []; for (const k of ['tales', 'at', 'before']) { await p.evaluate(k => document.querySelector(`.parts [data-k=${k}]`).click(), k); secs.push(await p.$$eval('.part:not([hidden]) .sec', e => e.map(a => a.id.slice(2)).join())); } ok(secs.join(' | ') === 'stories,sources | special | glance,when,reach', 'only the sections it has: ' + secs.join(' | '));
      ok(await p.locator('#s-secret,#s-walk,.verse,#s-linked,#s-trips,#s-checks,#town,.dot,#act').count() === 0, 'nothing of Chidambaram is drawn');
      ok(await p.locator('.refs li').count() === 2, 'its own sources');
      ok(await p.locator('.rail .me').innerText() === M.m[0] && await p.locator('.rail a[href="#chidambaram"]').count() === 1, 'its own stop on the line');
      ok(!/undefined|null|NaN|\[object/.test(await p.locator('#page').innerText()), 'blank value');
      const day = await p.$eval('.day', d => { const r = d.getBoundingClientRect(); return [...d.querySelectorAll('.op')].every(e => { const q = e.getBoundingClientRect(); return q.left >= r.left - 1 && q.right <= r.right + 1; }); }); ok(day, 'a 3:30 opening and an 11:30 pm closing stay inside the day bar');
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(over <= 0, w + ' overflow ' + over);
      await go(p, 'chidambaram-sources'); await p.waitForFunction(n => document.querySelectorAll('.refs li').length === n, Object.keys(G.refs).length); await go(p, 'chidambaram-reach'); await p.waitForSelector('#town svg'); ok(true, 'and back to the full Chidambaram guide');
      await go(p, S.id); await p.waitForSelector('#tie h2'); ok((await p.locator('#tie').innerText()).includes('Its link with ' + M.m[0]), 'a short entry shows a story from the second guide');
      if (L) { await go(p, L.id); await p.waitForFunction(s => document.querySelector('#page h1')?.innerText.includes(s) && document.querySelector('#tie h2'), L.n[0]); const t = await p.locator('#tie').innerText(); ok(t.includes('Its link with Chidambaram') && t.includes(SAYS), 'link reads right from the other side: ' + t); }
      await p.context().close();
    }
  })(), (async () => {
    // leaving before a slow guide has arrived
    const p = await mk({ two: 1, slow: 900 }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row');
    await go(p, M.id); await p.waitForTimeout(80); await go(p, 'today'); await p.waitForTimeout(1300);
    ok(await p.locator('#places').isVisible() && await p.locator('#page').isHidden() && await p.title() === 'Kovil Thunai', 'home stays when the guide arrives late');
    await go(p, 'palani'); await p.waitForSelector('#page h1'); ok((await p.locator('#page h1').innerText()).includes('Dhandayuthapani') || (await p.title()).length > 14, 'next page is its own'); await p.context().close();
  })(), (async () => {
    // a guide that cannot be fetched says so, and works on the next try
    const p = await mk({ fail: 1 }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); await p.context().route('**/data/chidambaram.json', r => r.abort());
    await go(p, 'chidambaram'); await p.waitForSelector('.err'); ok((await p.locator('.err').innerText()).includes('could not load'), 'message when it cannot load');
    await go(p, 'list'); await p.context().unroute('**/data/chidambaram.json'); await go(p, 'chidambaram-walk'); await p.waitForSelector('#plan svg'); ok(true, 'second try'); await p.context().close();
  })(), (async () => {
    // claude.hot: what was typed comes back after a new version
    const init = d => { window.claude = { hot: { data: d, snapshot: f => { window.SNAP = f; }, ready: f => setTimeout(() => f(d), 30) } }; };
    const p = await mk({ init, arg: null }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); await p.click('#chips [data-c="bhoota"]'); await p.fill('#q', 'siva'); await p.selectOption('#from', 'Madurai'); await p.waitForTimeout(260);
    const s = await p.evaluate(() => window.SNAP()); ok(s.q === 'siva' && s.from === 'Madurai' && s.circ === 'bhoota' && JSON.stringify(s) === JSON.stringify(JSON.parse(JSON.stringify(s))), 'state is kept ' + JSON.stringify(s)); await p.context().close();
    const q = await mk({ init, arg: { q: 'murugan', from: 'Salem', circ: '' } }); await q.goto(U + '#list'); await q.waitForSelector('#rows .row'); ok(await q.inputValue('#q') === 'murugan' && await q.inputValue('#from') === 'Salem' && await q.locator('#rows .row').count() < T.temples.length, 'state is put back'); await q.context().close();
    const r = await mk({ init, arg: { circ: 'bhoota' } }); await r.goto(U + '#list'); await r.waitForSelector('#rows .row'); ok(await r.locator('#rows .row').count() === T.circuits.find(c => c.id === 'bhoota').st.length, 'circuit is put back'); await r.context().close();
  })()]);
  console.log('second guide', n - bad, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 500)); process.exit(1); });
