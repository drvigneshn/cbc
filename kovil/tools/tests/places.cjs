// Today, Map and List: the bar under the thumb, the title bar on wide screens, and what Today chooses to show. Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const U = process.env.KOVIL, D = __dirname + '/../../data/', T = JSON.parse(fs.readFileSync(D + 'temples.json', 'utf8'));
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const km = (a, b) => { const p = Math.PI / 180, h = Math.sin((b[0] - a[0]) * p / 2) ** 2 + Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.sin((b[1] - a[1]) * p / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
(async () => {
  const b = await chromium.launch();
  const mk = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, reducedMotion: 'reduce', hasTouch: !!o.touch, timezoneId: 'America/New_York', ...(o.geo ? { geolocation: { latitude: o.geo[0], longitude: o.geo[1] }, permissions: ['geolocation'] } : {}) });
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => ok(false, 'page error ' + e.message)); p.on('console', m => { if (m.type() === 'error') ok(false, 'console ' + m.text()); });
    await p.addInitScript(([l, f]) => { localStorage.setItem('kt-lang', l); if (f && !localStorage.getItem('kt-from')) localStorage.setItem('kt-from', f); }, [o.l || 'en', o.from]);
    if (o.at) await p.clock.install({ time: new Date(o.at + ':00+05:30') });
    return p;
  };
  const Y = p => p.evaluate(() => scrollY), cur = p => p.$$eval('#bar [aria-current=page]', e => e.map(a => a.dataset.p).join()), clear = p => p.waitForTimeout(260);

  await Promise.all([(async () => {
    // a phone: three places, one at a time, each left where it was
    const p = await mk({ touch: true, from: 'Chidambaram' }); await p.goto(U); await p.waitForSelector('#near .row');
    ok(await cur(p) === 'today' && await p.title() === 'Kovil Thunai' && await p.isHidden('.home') && await p.isHidden('#nav'), 'opens on Today');
    await p.tap('#bar [data-p=map]'); await p.waitForSelector('#smap .lbl'); ok(await cur(p) === 'map' && await p.title() === 'Map | Kovil Thunai' && await p.isHidden('#tday') && await p.isHidden('#rows') && await p.isHidden('#q') && await p.isHidden('.foot'), 'the map stands alone');
    const m = await p.evaluate(() => { const r = document.querySelector('#smap').getBoundingClientRect(), a = document.querySelector('#bar').getBoundingClientRect(); return [r.width, r.height, a.top - r.bottom, innerHeight - a.bottom]; }); ok(m[0] === 390 && m[1] > 500 && Math.abs(m[2]) < 2 && Math.abs(m[3]) < 1, 'and fills the screen down to the bar ' + m);
    await p.tap('#bar [data-p=list]'); await p.waitForSelector('#rows .row', { state: 'visible' }); ok(await cur(p) === 'list' && await p.isHidden('#smap') && await p.isVisible('#chips'), 'the list, without the map');
    await p.evaluate(() => scrollTo(0, 2400)); await clear(p); const bar = await p.evaluate(() => { const r = document.querySelector('#bar').getBoundingClientRect(); return [r.bottom - innerHeight, r.height]; }); ok(Math.abs(bar[0]) < 1 && bar[1] >= 56 && bar[1] < 72, 'the bar stays under the thumb ' + bar);
    await p.tap('#bar [data-p=today]'); await clear(p); ok(await Y(p) === 0, 'Today opens at its top'); await p.tap('#bar [data-p=list]'); await clear(p); ok(Math.abs(await Y(p) - 2400) < 3, 'the list is where it was left ' + await Y(p));
    await p.tap('#bar [data-p=list]'); await clear(p); ok(await Y(p) === 0, 'the place you are in, pressed again, goes to its top');
    // a circuit chosen in one place is chosen in the other
    await p.tap('#chips [data-c=graha]'); await clear(p); await p.tap('#bar [data-p=map]'); await p.waitForSelector('.peek.circ'); ok((await p.locator('.peek.circ').innerText()).includes('Nine planets') && (await p.locator('.peek.circ .btn').first().innerText()) === 'List: 9 temples' && await p.locator('#smap .ln path').count() === 1, 'the circuit is on the map with its card');
    const hid = await p.evaluate(() => { const c = document.querySelector('.peek').getBoundingClientRect(); return [...document.querySelectorAll('#smap .pin:not(.off)')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > c.top || r.right > innerWidth || r.left < 0; }).length; }); ok(hid === 0, 'no temple of the circuit lies under the card: ' + hid);
    ok(/destination=.*waypoints=/.test(await p.locator('.peek.circ .btn.line').getAttribute('href')), 'the way along the whole circuit');
    await p.tap('.peek.circ .btn'); await p.waitForSelector('#circ h2', { state: 'visible' }); ok(await p.locator('#rows .row').count() === 9, 'the card leads to its list');
    await p.tap('#chips [data-c=""]'); await clear(p); await p.tap('#bar [data-p=map]'); await clear(p); ok(await p.locator('.peek').count() === 0, 'no circuit, no card');
    // a page takes the bar's place, and "back" says where it goes
    await p.tap('#bar [data-p=list]'); await p.click('#rows .row[data-id=palani]'); await p.waitForSelector('#page h1'); ok(await p.isHidden('#bar') && await p.isVisible('#do') && (await p.locator('#up').innerText()).includes('All temples') && await p.getAttribute('#up', 'href') === '#list', 'from the list');
    await p.tap('#up'); await p.waitForSelector('#rows .row', { state: 'visible' }); await p.tap('#bar [data-p=today]'); await p.waitForSelector('#near .row'); const id = await p.locator('#near .row').nth(1).getAttribute('data-id'); await p.locator('#near .row').nth(1).click(); await p.waitForSelector('#page h1'); ok((await p.locator('#up').innerText()).includes('Today') && await p.getAttribute('#up', 'href') === '#today', 'from Today');
    await p.goBack(); await p.waitForSelector('#near .row', { state: 'visible' }); await clear(p); ok(await p.evaluate(() => document.activeElement.dataset.id) === id, 'the focus is back on the temple that was opened from Today');
    await p.goto(U + 'icon.svg'); await p.goto(U + '#palani'); await p.waitForSelector('#page h1'); ok(await p.getAttribute('#up', 'href') === '#list', 'a page opened from outside leads to all temples'); await p.context().close();
  })(), ...['en', 'ta'].map(async l => {
    // on a temple's page the bar holds what to do there; from 740 px the same actions, in the same order, stand under the name
    for (const [w, h] of [[320, 640], [390, 844], [820, 1100]]) { const p = await mk({ l, w, h }); for (const t of T.temples.filter(t => ['sirkazhi', 'suriyanar', 'thiruvalangadu', 'chidambaram', 'ilamaiyakkinar', 'srirangam'].includes(t.id))) {
      await p.goto(U + '#' + t.id); await p.waitForSelector('#page .state'); const small = w < 740, tag = `${t.id} ${w} ${l}`; ok(await p.isVisible('#do') === small && await p.isVisible('#page .btns.wide') === !small, tag + ': one set of actions, in its place'); ok(await p.isVisible('#up') === small && await p.isVisible('#page .back') === !small && await p.isVisible('.brand') === !small, tag + ': one way back');
      const A = await p.$$eval('#do a, #do button', e => e.map(a => [a.getAttribute('href'), a.offsetHeight, a.scrollWidth - a.offsetWidth])), B = await p.$$eval('.btns.wide a, .btns.wide button', e => e.map(a => a.getAttribute('href'))); ok(A.map(a => a[0]).join() === B.join() && A.length > (t.o.tel ? 1 : 0), tag + ': the same actions in both ' + A + ' | ' + B);
      if (small) { ok(A.every(a => a[1] >= 44 && a[2] <= 0), tag + ': big enough, and the words fit ' + A.map(a => a.slice(1))); await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(120); const e = await p.evaluate(() => { const a = document.querySelector('#do').getBoundingClientRect(), f = [...document.querySelectorAll('#foot p')].pop().getBoundingClientRect(); return [innerHeight - a.bottom, a.top - f.bottom]; }); ok(Math.abs(e[0]) < 1 && e[1] >= 0, tag + ': the bar stays, and the end of the page is above it ' + e); }
    } await p.context().close(); }
  }), (async () => {
    // a wide screen: the places in the title bar, map and list as one
    const p = await mk({ w: 1280, h: 860 }); await p.goto(U); await p.waitForSelector('#near .row'); const at = () => p.$$eval('#nav a', e => e.map(a => a.textContent + (a.hasAttribute('aria-current') ? '*' : '')).join());
    ok(await p.isHidden('#bar') && await at() === 'Today*,Temples,Diary', await at()); await p.click('#nav [data-p=list]'); await p.waitForSelector('#rows .row', { state: 'visible' }); ok(await p.isVisible('#smap') && await at() === 'Today,Temples*,Diary', 'map and list side by side');
    for (const u of ['map', 'circuit-graha']) { await p.evaluate(h => { location.hash = h; }, u); await clear(p); ok(await p.isVisible('#smap') && await p.isVisible('#rows') && await at() === 'Today,Temples*,Diary', u + ' shows both'); }
    ok(await p.locator('.peek').count() === 0 && await p.locator('#circ h2').innerText() === 'Nine planets' && await p.evaluate(() => document.activeElement.id) === 'circ', 'a circuit speaks in the list, not on a card'); await p.context().close();
  })(),
  // Today: five temples, the open ones near by first, then the nearest; without a town, the best known
  ...[['2027-02-10T10:00', 'Chidambaram'], ['2027-02-10T14:30', 'Chidambaram'], ['2027-02-10T23:30', 'Madurai'], ['2027-02-10T18:00', '']].map(async ([at, from]) => {
    const p = await mk({ at, from }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); await p.click('#chips [data-c=""]'); const on = new Set(await p.$$eval('#rows .row', e => e.filter(r => r.querySelector('.st').matches('.open,.soon')).map(r => r.dataset.id)));
    await p.tap?.('#bar [data-p=today]').catch(() => {}); await p.evaluate(() => { location.hash = 'today'; }); await p.waitForSelector('#near .row', { state: 'visible' }); const got = await p.$$eval('#near .row', e => e.map(r => r.dataset.id)), o = from && T.start.find(s => s.n[0] === from).ll;
    const A = T.temples.map(t => ({ id: t.id, d: o ? km(o, t.ll) : 100 - t.rk, on: on.has(t.id) })), up = a => a.on && (!o || a.d <= 50), want = A.sort((a, c) => up(c) - up(a) || a.d - c.d).slice(0, 5).map(a => a.id);
    ok(got.join() === want.join(), `${at} from ${from || 'nowhere'}: ${got}, not ${want}`); ok(await p.locator('#nT').innerText() === (from ? 'Near ' + from : on.size ? 'Open now' : 'Opening next'), 'its heading: ' + await p.locator('#nT').innerText());
    const all = p.locator('#near [data-do=allopen]'); ok(await all.count() === (on.size ? 1 : 0), 'a way to all that are open, if any');
    if (on.size) { ok(await all.innerText() === `All ${on.size} open now`, await all.innerText()); await all.click(); await p.waitForSelector('#rows .row', { state: 'visible' }); ok(await p.locator('#rows .row').count() === on.size && await p.getAttribute('#cnt .chip', 'aria-pressed') === 'true', 'which opens the list of just those'); }
    await p.context().close();
  }), (async () => {
    // the town is one choice, wherever it is made, and is remembered; "my location" too, but that is not kept
    const p = await mk({ at: '2027-02-10T10:00', geo: [9.9195, 78.1193] }); await p.goto(U); await p.waitForSelector('#near .row'); await p.selectOption('#from2', 'Karaikkudi'); ok(await p.locator('#nT').innerText() === 'Near Karaikkudi' && await p.inputValue('#from') === 'Karaikkudi', 'chosen on Today, it holds in the list'); await p.reload(); await p.waitForSelector('#near .row'); ok(await p.inputValue('#from2') === 'Karaikkudi', 'and next time');
    await p.selectOption('#from2', 'me'); await p.waitForFunction(() => document.querySelector('#nT').textContent === 'Near you'); ok(await p.locator('#near .row').first().getAttribute('data-id') === 'madurai', 'my location'); await p.reload(); await p.waitForSelector('#near .row'); ok(await p.inputValue('#from2') === 'Karaikkudi', 'is not stored');
    await p.context().close(); const q = await mk({ at: '2027-02-10T10:00' }); await q.goto(U); await q.waitForSelector('#near .row'); await q.selectOption('#from2', 'me'); await q.waitForSelector('#near [role=status]'); ok((await q.locator('#near [role=status]').innerText()).includes('not available') && await q.inputValue('#from2') === '', 'no location: it says so and waits for a town'); await q.context().close();
  })(), (async () => {
    // the festivals: the next one on turmeric, the four after it below, each to its own dates
    for (const at of ['2026-12-26T10:00', '2027-07-09T10:00', '2027-10-15T10:00']) { const p = await mk({ at }); await p.goto(U); await p.waitForSelector('#near .row'); const E = T.events.filter(e => (e.d2 || e.d) >= at.slice(0, 10)), f = E.filter(e => e.d <= at.slice(0, 10)).at(-1) || E[0]; ok(await p.isVisible('#fest') === E.length > 0 && (!f || (await p.locator('#fest').innerText()).includes(f.n[0]) && await p.getAttribute('#fest', 'href') === `#${f.t}-when`), at + ' the next festival');
      const l = await p.$$eval('#next li', e => e.map(i => i.querySelector('h3').textContent + i.querySelector('a').getAttribute('href'))); ok(l.join() === E.filter(e => e !== f).slice(0, 4).map(e => `${e.n[0]}#${e.t}-when`).join(), at + ' the festivals after it ' + l); await p.context().close(); }
    // a festival on separate days is today only on those days; a long one gives way on the front page to one that begins today
    for (const [at, id, fest, row, note, days] of [['2026-12-26', 'srirangam', 'Today: Ra Pathu', '20–30 Dec 2026 Today', 1, 'Srirangam, 20–30 December'], ['2027-07-25', 'thiruvanaikaval', 'Next: The Fridays of Aadi', '30 Jul 2027 in 5 days', 0], ['2027-07-30', 'thiruvanaikaval', 'Today: The Fridays of Aadi', '30 Jul 2027 Today', 1], ['2027-08-01', 'thiruvanaikaval', 'Next: Aadi Perukku', '6 Aug 2027 in 5 days', 0], ['2027-03-20', 'samayapuram', 'Today: The goddess fasts', '14 Mar – 11 Apr 2027 Today', 1, 'Samayapuram, 14 March – 11 April'], ['2027-03-22', 'samayapuram', 'Today: Together, once a year', '14 Mar – 11 Apr 2027 Today', 1]]) {
      const p = await mk({ at: at + 'T10:00' }); await p.goto(U); await p.waitForSelector('#near .row'); const f = await p.locator('#fest b').innerText(); ok(f === fest, `${at}: ${f}`); if (days) { const s = await p.locator('#fest span').innerText(); ok(s === days, `${at}: ${s}`); }
      await p.goto(U + '#' + id); await p.waitForSelector('#page .cal li'); const r = await p.$$eval('#page .cal li', L => L.map(l => l.querySelector('time').innerText.replace(/\s+/g, ' ') + ' ' + l.querySelector('.tag').textContent)); ok(r.includes(row), `${at}: ${r}`);
      ok((await p.locator('#page').innerText()).includes('Festival today') === !!note, `${at}: the note on the hours`); await p.context().close();
    }
    // the weekday's planet and its temple
    for (const [d, n, id] of [['2027-02-07', 'Sun', 'suriyanar'], ['2027-02-09', 'Mars', 'vaitheeswaran'], ['2027-02-13', 'Saturn', 'thirunallar']]) { const p = await mk({ at: d + 'T00:30' }); await p.goto(U); await p.waitForSelector('#dayp a'); ok((await p.locator('#dayp').innerText()).startsWith(`Today’s planet is ${n}:`) && await p.getAttribute('#dayp a', 'href') === '#' + id, d + ' ' + await p.locator('#dayp').innerText()); await p.context().close(); }
    // a story a day: another one tomorrow, the same one all day, and it leads to the guide's stories
    const S = new Set(), days = ['2027-02-10', '2027-02-11', '2027-02-12']; for (const d of days) { const p = await mk({ at: d + 'T09:00' }); await p.goto(U); await p.waitForSelector('#tale h3'); const a = await p.locator('#tale').innerText(); S.add(a); ok(/^#[a-z-]+-stories$/.test(await p.getAttribute('#tale .chip', 'href')) && !/undefined|null/.test(a), d + ' story'); if (d === days[0]) { const q = await mk({ at: d + 'T21:00', l: 'ta' }); await q.goto(U); await q.waitForSelector('#tale h3'); ok(await q.getAttribute('#tale .chip', 'href') === await p.getAttribute('#tale .chip', 'href') && (await q.locator('#tale h2').innerText()) === 'இன்று ஒரு கதை', 'the same story in the evening, in Tamil'); await q.context().close(); } await p.context().close(); } ok(S.size === days.length, 'a new story each day');
  })(), (async () => {
    // left open: Today keeps up with the clock, over noon and over midnight
    const p = await mk({ at: '2027-02-10T11:58', from: 'Chidambaram' }); await p.goto(U); await p.waitForSelector('#near .row'); const a = await p.locator('#near').innerText(); await p.clock.runFor(180000); ok(await p.locator('#near').innerText() !== a, 'at noon the list changes by itself'); await p.context().close();
    const q = await mk({ at: '2027-02-10T23:58', from: 'Chidambaram' }); await q.goto(U); await q.waitForSelector('#near .row'); await q.clock.runFor(180000); ok(await q.locator('#tT').innerText() === 'Thursday, 11 February', 'after midnight it is the next day: ' + await q.locator('#tT').innerText()); await q.context().close();
    // the language, in every place
    for (const [u, s] of [['', '#tT'], ['#list', '#hT'], ['#map', '#chips']]) { const p = await mk({}); await p.goto(U + u); await p.waitForSelector('#bar [aria-current]'); await p.waitForTimeout(300); await p.click('#lang'); await p.waitForTimeout(200); ok(/[\u0b80-\u0bff]/.test(await p.locator(s).innerText()) && await p.locator('#bar').innerText().then(t => t.includes('பட்டியல்')) && await p.$eval('#bar [aria-current]', (e, u) => '#' + e.dataset.p === (u || '#today'), u), (u || 'today') + ' in Tamil, in the same place'); await p.context().close(); }
  })(), ...['en', 'ta'].map(async l => {
    // nothing that has the focus lies under the bar, or under the title
    const p = await mk({ l, h: 700 }); for (const u of ['', '#list', '#suriyanar', '#chidambaram']) { await p.goto(U + u); await p.waitForSelector(u === '' ? '#near .row' : u === '#list' ? '#rows .row' : '#page h1'); const under = []; for (let i = 0; i < 26; i++) { await p.keyboard.press('Tab'); const q = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), y = document.querySelector('.dock').getBoundingClientRect().top; return e.closest('.dock') || e === document.body || r.top + Math.min(r.height, 44) <= y + 1 ? '' : (e.id || e.className || e.tagName) + ' ' + Math.round(r.top); }); if (q) under.push(q); } ok(!under.length, `${u || 'today'} ${l}: under the bar: ${under}`); } await p.context().close();
  })]);
  console.log('places', n - bad, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH places', e.message.slice(0, 500)); process.exit(1); });
