// Opening hours: is every temple called open only when all its sources say so? Worked out here a second way and compared. Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const U = process.env.KOVIL, T = JSON.parse(fs.readFileSync(__dirname + '/../../data/temples.json', 'utf8')), by = T.hours.by;
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const plain = s => s.replace(/\u00a0/g, ' ').replace(/\u2060/g, '');
// minute by minute: which sources say open at minute m of a day (0 is Sunday) with the date mm-dd
const says = ([, , h, v = {}], wd, md, m) => {
  if (v.s && (v.s[0] > v.s[1] ? md >= v.s[0] || md <= v.s[1] : md >= v.s[0] && md <= v.s[1])) h = v.s[2]; else for (const d in v.d || {}) if (d.includes(wd)) h = v.d[d];
  const P = h.split(' ').map(p => p.split('-').map(t => t ? t.slice(0, 2) * 60 + +t.slice(3) : null)); let r = 0;
  P.forEach(([a, z], i) => { if (z != null) { if (m >= a && m < z) r = 2; } else if (m >= a && (!P[i + 1] || m < P[i + 1][0])) r = Math.max(r, 1); }); return r; // 2 open, 1 open but no closing time given, 0 closed
};
const want = (t, y, md, m) => {
  const wd = new Date(`${y}-${md}T12:00:00Z`).getUTCDay(), D = `${y}-${md}`; if (t.o.vary && D >= t.o.vary[0] && D <= t.o.vary[1]) return 'ask';
  const all = k => t.o.h.every(q => says(q, wd, md, k)); if (all(m)) { let k = m; while (all(k)) k++; return k - m <= 45 ? 'soon' : 'open'; }
  return t.o.h.some(q => says(q, wd, md, m) === 2) ? 'may' : 'shut';
};
(async () => {
  const b = await chromium.launch();
  const mk = async (at, o = {}) => { const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'America/New_York' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => ok(false, 'page error ' + e.message)); await p.addInitScript(l => localStorage.setItem('kt-lang', l), o.l || 'en'); if (at) await p.clock.install({ time: new Date(at) }); return p; };
  const J = [];
  // an ordinary Wednesday, a Thursday, a Saturday, and a day in Margazhi; dawn, morning, both sides of noon, afternoon, evening, late
  for (const [y, md] of [[2027, '02-10'], [2027, '02-11'], [2027, '02-13'], [2026, '12-30']]) for (const hm of ['05:20', '06:40', '11:20', '12:20', '14:30', '16:10', '19:50', '20:40']) J.push([y, md, hm]);
  await Promise.all([0, 1, 2, 3].map(async () => { while (J.length) {
    const [y, md, hm] = J.shift(), m = hm.slice(0, 2) * 60 + +hm.slice(3), p = await mk(`${y}-${md}T${hm}:00+05:30`, { w: 1280 }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row');
    const got = Object.fromEntries(await p.$$eval('#rows .row', e => e.map(r => [r.dataset.id, r.querySelector('.st').className.split(' ').pop()]))), W = Object.fromEntries(T.temples.map(t => [t.id, want(t, y, md, m)])), diff = T.temples.filter(t => got[t.id] !== W[t.id]).map(t => `${t.id} ${got[t.id]}, not ${W[t.id]}`);
    ok(!diff.length, `${y}-${md} ${hm}: ${diff}`);
    const on = Object.values(W).filter(k => /open|soon/.test(k)).length, line = await p.locator('#cnt').innerText(); ok(line.includes(on ? `${on} open now` : 'none open now'), `${y}-${md} ${hm}: ${line.replace(/\n/g, ' ')}, not ${on}`);
    if (on && md === '02-10') { await p.click('#cnt .chip'); await p.waitForTimeout(80); ok(await p.locator('#rows .row').count() === on && await p.locator('#smap .pin:not(.off)').count() === on && await p.getAttribute('#cnt .chip', 'aria-pressed') === 'true', `${hm}: the button shows the ${on} open temples, in the list and on the map`); await p.click('#cnt .chip'); await p.waitForTimeout(80); ok(await p.locator('#rows .row').count() === T.temples.length, 'and all of them again'); }
    await p.context().close();
  } }));
  const read = async (id, at, l) => { const p = await mk(at, { l }); await p.goto(U + '#' + id); await p.waitForSelector('#page .hrs'); const o = await p.evaluate(() => (document.querySelector('.why').open = true, { s: document.querySelector('.state').innerText, h: [...document.querySelectorAll('.hrs')].map(e => e.innerText).join('\n') })); await p.context().close(); return { s: plain(o.s), h: plain(o.h) }; };
  const words = [
    ['madurai', '2027-02-10T09:00', 'Open now, until 12:30 pm', 'இப்போது திறந்துள்ளது, பிற்பகல் 12:30 மணி வரை'], ['madurai', '2027-02-10T12:00', 'Closes soon, at 12:30 pm', 'விரைவில் மூடும், பிற்பகல் 12:30 மணிக்கு'],
    ['madurai', '2027-02-10T13:00', 'Closed now, opens at 4 pm', 'இப்போது மூடியுள்ளது, மாலை 4 மணிக்குத் திறக்கும்'], ['madurai', '2027-02-10T23:00', 'Closed now, opens tomorrow at 5 am', 'இப்போது மூடியுள்ளது, நாளை காலை 5 மணிக்குத் திறக்கும்'],
    ['swamimalai', '2027-02-10T12:00', 'May be closed now', 'இப்போது மூடியிருக்கலாம்'], ['srirangam', '2026-12-30T10:00', 'Hours change daily now', 'இப்போது நேரம் தினமும் மாறும்'] ];
  await Promise.all(words.flatMap(([id, at, ...x]) => ['en', 'ta'].map(async (l, i) => { const r = await read(id, at + ':00+05:30', l); ok(r.s === x[i], `${id} ${at} ${l}: ${r.s}`); })));
  // the reason, for each kind of temple
  const K = { same: T.temples.find(t => t.id === 'madurai'), common: T.temples.find(t => t.id === 'swamimalai'), three: T.temples.find(t => t.id === 'ekambareswarar'), one: T.temples.find(t => t.id === 'sirkazhi'), none: T.temples.find(t => t.id === 'suriyanar') }, X = { same: 'Both sources agree, 1 official', common: 'The hours both sources give, 1 official', three: 'All 3 sources agree, 2 official', one: 'From one source, not an official one', none: 'The hours both sources give, none official' };
  await Promise.all(Object.entries(K).map(async ([k, t]) => { const p = await mk('2027-02-10T09:00:00+05:30'); await p.goto(U + '#' + t.id); await p.waitForSelector('.why summary'); ok(await p.locator('.why summary').innerText() === X[k], `${t.id}: ${await p.locator('.why summary').innerText()}`); await p.click('.why summary');
    const L = await p.$$eval('.why li', e => e.map(l => [l.querySelector('a').href, l.innerText])); ok(L.length === t.o.h.length && t.o.h.every((q, i) => L[i][0] === new URL(q[1]).href && L[i][1].includes(by[q[0]][0][0])), `${t.id}: every source is named and linked`);
    const all = await p.locator('.why').innerText(); ok(all.includes('Checked on 24 December 2026') && /No official page/.test(all) === (k === 'one' || k === 'none'), `${t.id}: the date, and a word when nothing official was found`);
    { const a = await p.$$eval('#do a[href^="tel:"], .btns a[href^="tel:"], .facts a[href^="tel:"]', e => e.map(q => q.getAttribute('href'))), to = t.o.tel && 'tel:+91' + t.o.tel.slice(1).replace(' ', ''); ok(a.length === (to ? 3 : 0) && a.every(q => q === to), `${t.id}: telephone in the bar, under the name and in the facts: ${a}`); } await p.context().close(); }));
  { const r = await read('alangudi', '2027-02-11T14:00:00+05:30'); ok(r.h.includes('Thu: 6 am – 9 pm'), 'the weekday that differs is told: ' + r.h.slice(-260)); const q = await read('perur', '2026-12-30T12:35:00+05:30'); ok(q.s === 'May be closed now' && q.h.includes('16 Dec – 14 Jan: 3:30 am – 12:30 pm'), 'the Margazhi hours count in Margazhi: ' + q.s); const z = await read('madurai', '2026-12-30T09:00:00+05:30'); ok(z.h.includes('In Margazhi'), 'a word about Margazhi where the sources are silent'); const f = await read('madurai', '2027-02-10T09:00:00+05:30'); ok(!f.h.includes('Margazhi'), 'and none outside it'); }
  // the page left open: at noon it closes without a reload
  { const p = await mk('2027-02-10T11:58:30+05:30'); await p.goto(U + '#chidambaram'); await p.waitForSelector('.state'); ok(plain(await p.locator('.state').innerText()) === 'Closes soon, at 12 noon', 'two minutes to twelve'); const x = () => p.$eval('.day .nw', e => parseFloat(e.style.getPropertyValue('--p'))), a = await x(); await p.clock.runFor(150000); ok(plain(await p.locator('.state').innerText()) !== 'Closes soon, at 12 noon' && await p.locator('.state.may').count() === 1 && await x() > a, 'a minute after twelve: ' + await p.locator('.state').innerText()); await p.context().close(); }
  // an hour that moves with the weekday: seven rows, the day it is in India is marked, and the mark moves on at midnight
  for (const t of T.temples.filter(t => t.guide)) { const W = JSON.parse(fs.readFileSync(__dirname + `/../../data/${t.id}.json`, 'utf8')).tips.filter(q => q.w); if (W.length) await Promise.all([['en', 'Sunday', 'Saturday'], ['ta', 'ஞாயிறு', 'சனி']].map(async ([l, sun, sat]) => {
    const p = await mk('2027-03-06T23:58:30+05:30', { l, w: 320 }); await p.goto(U + '#' + t.id + '-when'); await p.waitForSelector('.week'); const see = () => p.$$eval('.week', e => e.map(q => [...q.children].map(d => [d.children[0].innerText, d.children[1].innerText, !!d.querySelector('.tag'), d.scrollWidth <= d.clientWidth]))), on = q => q.map((r, i) => r[2] ? i : '').join('');
    const a = await see(); ok(a.length === W.length && a.every(q => q.length === 7 && q[0][0].startsWith(sun) && q[6][0].startsWith(sat) && on(q) === '6' && q.every(r => r[3] && /\d/.test(r[1]))), `${t.id} ${l}: seven days, Saturday is marked: ${a.map(on)} ${a[0]}`);
    await p.clock.runFor(150000); const z = await see(); ok(z.length && z.every(q => on(q) === '0'), `${t.id} ${l}: after midnight Sunday is marked: ${z.map(on)}`); await p.context().close(); })); }
  // the bar keeps its marks inside, for every temple
  { const p = await mk('2027-02-10T09:00:00+05:30', { w: 320, l: 'ta' }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); for (const t of T.temples) { await p.evaluate(h => { location.hash = h; }, t.id); await p.waitForFunction(x => document.querySelector('#page h1')?.textContent.replace('\u00a0', ' ') === x && document.querySelector('#page .day'), t.n[1]); const r = await p.$eval('.day', d => { const r = d.getBoundingClientRect(), k = [...d.querySelectorAll('.tk')].map(e => e.getBoundingClientRect()); return [[...d.querySelectorAll('.op,.tk,.nw')].every(e => { const q = e.getBoundingClientRect(); return q.left >= r.left - 2 && q.right <= r.right + 2; }), k.every((q, i) => !i || q.left >= k[i - 1].right + 2), k.length]; }); ok(r[0] && r[1] && r[2] > 1, `${t.id}: marks of the day bar ${r}`); ok(t.o.tel || !/அழைத்துக்/.test(await p.$eval('.why', e => e.textContent)), `${t.id}: "call first", but there is no number`); } await p.context().close(); }
  console.log('hours', n - bad, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH hours', e.message.slice(0, 500)); process.exit(1); });
