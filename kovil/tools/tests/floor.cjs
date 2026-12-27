// What must hold on every page: nothing jumps while loading, text can be doubled, the focus is never lost, and every state has a way on. Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const U = process.env.KOVIL, part = process.argv[2], T = JSON.parse(fs.readFileSync(__dirname + '/../../data/temples.json', 'utf8')), G = JSON.parse(fs.readFileSync(__dirname + '/../../data/chidambaram.json', 'utf8'));
// a temple that is still a short entry, in a circuit drawn as one line; none is left once every temple has its guide
const bare = T.temples.filter(t => !t.guide).map(t => t.id), RING = T.circuits.find(c => c.path?.length > 1 && c.st.some(s => bare.includes(s[0]))), SHORT = RING?.st.map(s => s[0]).find(i => bare.includes(i));
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch();
  const mk = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, reducedMotion: 'reduce', hasTouch: !!o.touch });
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    if (o.slow) await c.route(/\/(data|fonts|photos)\//, async r => { await new Promise(f => setTimeout(f, o.slow)); r.continue().catch(() => {}); });
    const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => ok(false, 'page error ' + e.message));
    await p.addInitScript(l => localStorage.setItem('kt-lang', l), o.l || 'en'); await p.addInitScript(require('./book.cjs')); if (o.init) await p.addInitScript(o.init); return p;
  };
  // text that lies on other text or on a control, and words cut in two though a line of their own block could hold them
  const clash = () => {
    const R = [], cut = [], over = [], g = document.createRange(), W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = e => { for (let q = e; q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (s.visibility === 'hidden' || +s.opacity < .1) return false; } return e.getClientRects().length > 0; };
    const put = (e, r, k, s) => { const c = e.closest('.scroll')?.getBoundingClientRect(), x = Math.max(r.left, c ? c.left : -9e9), z = Math.min(r.right, c ? c.right : 9e9); if (z - x > 2) R.push({ e, x, z, y: r.top + k, b: r.bottom - k, s }); };
    for (let t; t = W.nextNode();) { const e = t.parentElement; if (!t.data.trim() || e.closest('svg,script,style,option,.vh,.skip,.dock') || !seen(e)) continue;
      g.selectNodeContents(t); for (const r of g.getClientRects()) put(e, r, r.height * .2, t.data.trim().slice(0, 20));
      for (const m of t.data.matchAll(/[^\s\u2060–-]{3,}/g)) { g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); const Q = [...g.getClientRects()].filter(r => r.width > 1);
        if (new Set(Q.map(r => Math.round(r.top / 8))).size > 1 && Q.reduce((a, r) => a + r.width, 0) < e.closest('p,li,h1,h2,h3,dd,dt,a,button,td,figcaption,summary,div').getBoundingClientRect().width - 48) cut.push(m[0]); } }
    for (const e of document.querySelectorAll('button,a.btn,a.chip,select,input')) if (!e.closest('.dock,.map,.pic') && seen(e)) put(e, e.getBoundingClientRect(), 0, e.id || e.textContent.trim().slice(0, 20));
    R.sort((a, c) => a.y - c.y).forEach((a, i) => { for (let j = i + 1; j < R.length && R[j].y < a.b - 2; j++) { const c = R[j], f = a.e.closest('.pick'); if (!a.e.contains(c.e) && !c.e.contains(a.e) && !(f && f === c.e.closest('.pick')) && Math.min(a.z, c.z) - Math.max(a.x, c.x) > 2 && Math.min(a.b, c.b) - c.y > 2) over.push(a.s + ' × ' + c.s); } });
    return [over, cut];
  };
  // the words of a text that a line break cuts in two
  const broken = () => { window.broken = t => [...t.data.matchAll(/[^\s\u2060–-]+/g)].filter(m => { const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); return new Set([...g.getClientRects()].filter(q => q.width > 1).map(q => Math.round(q.top / 8))).size > 1; }).map(m => m[0]); };
  const PLACE = { '': '#near .row', '#list': '#rows .row', '#map': '#smap .pin', '#diary': '#book li' }, PAGES = [...Object.keys(PLACE), '#thanjavur', '#kudumiyanmalai', ...bare.slice(0, 1).map(i => '#' + i), '#chidambaram', '#chidambaram-at', '#chidambaram-tales'], ready = u => PLACE[u] || '#page h1';

  if (part === 'shift') await Promise.all([[390, 844, 'en'], [390, 844, 'ta'], [820, 1180, 'en'], [1440, 900, 'en']].map(async ([w, h, l]) => { for (const u of PAGES) {
    const p = await mk({ w, h, l, slow: 400, init: () => { window.SHIFT = 0; new PerformanceObserver(L => L.getEntries().forEach(e => { if (!e.hadRecentInput) window.SHIFT += e.value; })).observe({ type: 'layout-shift', buffered: true }); } });
    await p.goto(U + u); await p.waitForSelector(ready(u)); await p.waitForTimeout(900); const s = await p.evaluate(() => window.SHIFT); ok(s <= .1, `${u || 'today'} ${w} ${l}: things jump while it loads, ${s.toFixed(3)}`); await p.context().close(); } }));

  if (part === 'text') await Promise.all([[320, 'ta'], [390, 'en'], [390, 'ta'], [820, 'ta']].map(async ([w, l]) => { for (const u of [...PAGES, '#vaitheeswaran', '#tiruvannamalai']) {
    const p = await mk({ w, l }); await p.clock.setFixedTime(new Date('2026-12-26T10:00:00+05:30')); await p.goto(U + u); await p.waitForSelector(ready(u)); const z = () => p.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize)), a = await z();
    const lv = await p.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].filter(e => e.getClientRects().length).map(e => +e.tagName[1])); ok(lv.filter(x => x === 1).length === 1 && lv.every((x, i) => !i || x <= lv[i - 1] + 1), `${u || 'today'} headings skip a level: ${lv.slice(0, 12)}`);
    await p.addStyleTag({ content: ':root,html[lang=ta]{font-size:200%!important}' }); await p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.fonts.ready; }); await p.waitForTimeout(200);
    const wide = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('main *')].filter(e => !e.closest('svg,.scroll,[hidden]') && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map(e => (e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 20))]);
    ok(await z() > a * 1.9, `${u || 'today'} text does not grow with the reader's size`); ok(wide[0] <= 0 && !wide[1].length, `${u || 'today'} ${w} ${l}: too wide with double text: ${wide}`);
    const on = await p.evaluate(() => [...document.querySelectorAll('.day .nw b')].filter(e => e.getClientRects().length).map(e => { let q = e.closest('.day'); while (q && !q.previousElementSibling) q = q.parentElement; const a = q.previousElementSibling; return Math.round(e.getBoundingClientRect().top - a.getBoundingClientRect().bottom); })); ok(on.length === (u in PLACE || /-(at|tales)$/.test(u) ? 0 : 1) && on.every(d => d >= 0), `${u} ${w} ${l}: "Now" lies on what stands above it, ${on}`);
    const [over, cut] = await p.evaluate(clash); ok(!over.length, `${u || 'today'} ${w} ${l}: one thing lies on another with double text: ${over.slice(0, 4)}`); ok(w < 390 || !cut.length, `${u || 'today'} ${w} ${l}: words cut in two with double text: ${cut.slice(0, 6)}`);
    await p.context().close(); } }));

  if (part === 'focus') {
    const on = (p, s) => p.evaluate(s => !!document.activeElement.closest(s), s);
    let p = await mk({ w: 1280, h: 900 }); await p.goto(U + '#chidambaram'); await p.waitForSelector('#page h1');
    const r = p.locator('#s-glance .ref').nth(1); await r.focus(); await p.keyboard.press('Enter');
    ok(await p.getAttribute('#src', 'role') === 'dialog' && await on(p, '#src'), 'a source note takes the focus'); await p.keyboard.press('Escape'); ok(await p.isHidden('#src') && await r.evaluate(e => e === document.activeElement), 'Escape gives the focus back to the number');
    await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); ok(await on(p, '#src .x'), 'Tab goes from the link to the close button'); await p.keyboard.press('Tab'); ok(await p.isHidden('#src') && await r.evaluate(e => e === document.activeElement), 'Tab past the end goes back to the number');
    await r.click(); await p.click('#s-glance h2'); ok(await p.isHidden('#src'), 'a click elsewhere closes the note');
    await p.click('.parts [data-k=at]');
    ok(await p.getAttribute('#wp', 'aria-disabled') === 'true', 'no Back at the first stop'); await p.click('#wp', { force: true }); ok((await p.locator('#stops [aria-expanded=true]').innerText()).includes(G.walk.s[0].n[0]), 'Back at the first stop stays there');
    await p.click(`#stops [data-i="${G.walk.s.length - 1}"]`); ok(await p.locator('#wn').innerText() === 'Start again', 'the last stop offers to start again'); ok(await p.getAttribute('#wp', 'aria-disabled') === 'false', 'Back works after the first stop');
    // every control shows where the focus is
    for (const u of ['', '#thanjavur']) { await p.goto(U + u); await p.waitForSelector(ready(u)); for (let i = 0; i < 18; i++) { await p.keyboard.press('Tab'); const q = await p.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e), r = e.getBoundingClientRect(); return [e === document.body || c.outlineStyle !== 'none', r.bottom > 0 && r.top < innerHeight, e.className || e.id || e.tagName]; }); ok(q[0] && q[1], `${u || 'today'} tab ${i + 1}: no visible focus on ${q[2]}`); } }
    await p.context().close();
    p = await mk({ touch: true }); await p.goto(U + '#map'); await p.waitForSelector('#smap .pin'); await p.waitForTimeout(200);
    const q = await p.evaluate(() => { const t = [...document.querySelectorAll('#smap .lbl')].find(e => e.textContent.includes('Rameswaram')).getBoundingClientRect(); return [t.left - 6, t.top + t.height / 2]; }); await p.touchscreen.tap(q[0], q[1]); await p.waitForSelector('.peek');
    ok(await on(p, '.peek') && await p.getAttribute('.peek', 'aria-label'), 'the card on the map takes the focus and has a name'); await p.tap('.peek .x'); ok(await p.evaluate(() => document.activeElement.id) === 'smap', 'closing the card leaves the focus on the map');
    await p.tap('#bar [data-p=list]'); await p.click('#rows .row[data-id="palani"]'); await p.waitForSelector('#page h1'); ok(await p.evaluate(() => document.activeElement.tagName) === 'H1', 'a new page puts the focus on its heading'); await p.goBack(); await p.waitForSelector('#rows .row', { state: 'visible' }); await p.waitForTimeout(250); ok(await p.evaluate(() => document.activeElement.dataset.id) === 'palani', 'back in the list, the focus is on the row that was opened');
    // links inside a line of text are at least 24 px tall
    for (const u of ['', '#list', '#thanjavur', '#chidambaram', '#chidambaram-at', '#chidambaram-tales']) { await p.goto(U + u); await p.waitForSelector(ready(u)); const low = await p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return [...document.querySelectorAll('a')].filter(a => a.getClientRects().length && a.getClientRects()[0].height < 24).map(a => a.textContent); }); ok(!low.length, `${u || 'today'} links under 24 px: ${low.slice(0, 4)}`); }
    await p.context().close();
  }

  // a temple's name never breaks inside a word, in either language, on a narrow phone, a phone, and where two and four columns are narrowest
  if (part === 'names') await Promise.all([320, 390, 744, 1024, 1100].flatMap(w => ['en', 'ta'].map(async (l, L) => {
    const p = await mk({ w, l, init: broken }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); await p.evaluate(() => document.fonts.ready); const bad = [];
    for (const t of T.temples) { await p.evaluate(h => { location.hash = h; }, t.id); await p.waitForFunction(x => document.querySelector('#page h1')?.textContent.replace('\u00a0', ' ') === x, t.n[L]);
      const k = await p.$eval('#page h1', e => broken(e.firstChild)); if (k.length) bad.push(k[0]); }
    // the names in lists, in trips and along the railway
    for (const u of ['list', 'today', SHORT, 'chidambaram'].filter(Boolean)) { await p.evaluate(h => { location.hash = h; }, u); await p.waitForSelector(u === 'list' ? '#rows .row' : u === 'today' ? '#near .row' : u === 'chidambaram' ? '#town svg' : '#page .con .row'); if (u === 'list') await p.selectOption('#from', 'Chennai'); await p.waitForTimeout(120);
      bad.push(...await p.evaluate(() => [...document.querySelectorAll('.row .n,.rail a,.rail b,.rail .me')].filter(e => e.getClientRects().length).flatMap(e => [...e.childNodes].filter(t => t.nodeType === 3).flatMap(broken)))); }
    // the name on the card of the map
    await p.evaluate(() => { location.hash = 'map'; }); await p.waitForSelector('#smap svg .pin');
    bad.push(...await p.evaluate(ids => ids.flatMap(i => { peek(i); const d = document.querySelector('.peek'); return [...broken(d.querySelector('h3').firstChild), ...(d.scrollWidth > d.clientWidth + 1 ? [i + ' is wider than its card'] : [])]; }), T.temples.map(t => t.id)));
    ok(!bad.length, `${w} ${l}: broken names ${bad.slice(0, 4)}`); await p.context().close();
  })));

  // no word of a full guide, or of the bar below it, is cut on the narrowest phone, stories and sources opened
  if (part === 'words') { const J = ['en', 'ta'].flatMap(l => T.temples.filter(t => t.guide).map(t => [l, t.id]));
    await Promise.all([1, 2, 3, 4].map(async () => { for (let j; j = J.shift();) { const [l, i] = j, p = await mk({ w: 320, l, init: broken }), bad = [];
      for (const k of ['before', 'at', 'tales']) { await p.goto(`${U}#${i}-${k}`); await p.waitForSelector(`.parts [aria-current][data-k=${k}]`); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await p.waitForTimeout(80);
        bad.push(...await p.evaluate(() => [...document.querySelectorAll('main,#do')].flatMap(e => { const W = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), o = []; for (let t; t = W.nextNode();) if (!t.parentElement.closest('svg,script,style') && t.parentElement.offsetParent) o.push(...broken(t)); return o; }))); }
      ok(!bad.length, `320 ${l} ${i}: cut words ${bad.slice(0, 4)}`); await p.context().close(); } })); }

  // the answer is on the first screen of a small phone (360 x 640 is what a browser leaves of one), for every temple, in both languages, open or closed
  if (part === 'first') await Promise.all(['2026-12-26T10:00', '2027-02-10T15:30', '2027-02-10T23:00'].flatMap(at => ['en', 'ta'].map(async (l, L) => {
    const p = await mk({ w: 360, h: 640, l }); await p.clock.setFixedTime(new Date(at + ':00+05:30')); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); await p.evaluate(() => document.fonts.ready); const low = [], long = [], order = [], way = [];
    for (const t of T.temples) { await p.evaluate(h => { location.hash = h; }, t.id); await p.waitForFunction(x => document.querySelector('#page h1')?.textContent.replace('\u00a0', ' ') === x, t.n[L]);
      const k = await p.evaluate(() => { const q = s => document.querySelector('#page ' + s).getBoundingClientRect(), h = document.querySelector('#page h1'); return { y: q('.state').bottom + scrollY, rows: Math.round(q('h1').height / parseFloat(getComputedStyle(h).lineHeight)), o: ['h1', '.state', '.lead'].map(s => q(s).top), bar: document.querySelector('#do').getBoundingClientRect().top, way: decodeURIComponent(document.querySelector('#do .btn').href) }; });
      if (!k.way.includes('destination=' + (t.guide ? JSON.parse(fs.readFileSync(`${__dirname}/../../data/${t.id}.json`, 'utf8')).gate : t.ll).join(',')) || k.bar < 560 || k.bar > 580) way.push(t.id); if (k.y > k.bar) low.push(`${t.id} ${Math.round(k.y)}`); if (k.rows > 3) long.push(`${t.id} ${k.rows}`); if (k.o.some((y, i) => i && y <= k.o[i - 1])) order.push(t.id); }
    ok(!low.length, `${at} ${l}: open or not is below the first screen: ${low}`); ok(!long.length, `${l}: a name of more than three lines: ${long}`); ok(!order.length, `${l}: name, open or not, what it is: not in this order on ${order}`); ok(!way.length, `${l}: the way there is not under the thumb on ${way}`); await p.context().close();
  })));

  if (part === 'states') {
    let p = await mk({ slow: 1200 }); await p.goto(U + '#list', { waitUntil: 'commit' }); await p.waitForSelector('#rows .skr'); ok(await p.locator('#rows .skr').count() > 2 && await p.locator('#hT').innerText() === 'Temples of Tamil Nadu' && (await p.locator('#rows [role=status]').innerText()).includes('Loading'), 'the list while loading'); await p.context().close();
    p = await mk({ slow: 1200 }); await p.goto(U, { waitUntil: 'commit' }); await p.waitForSelector('#near .skr'); ok(await p.locator('#near .skr').count() > 2 && /^\w+day, \d+ \w+$/.test(await p.locator('#tT').innerText()) && await p.locator('#bar a').count() === 4, 'Today while loading: the date and the bar are there'); await p.context().close();
    p = await mk({ slow: 1200 }); await p.goto(U + '#chidambaram', { waitUntil: 'commit' }); await p.waitForSelector('#page .skr'); ok(await p.locator('#page .skr').count() > 2 && await p.isHidden('#places'), 'a temple page while loading'); await p.context().close();
    p = await mk(); await p.context().route('**/data/temples.json', r => r.abort()); for (const u of ['', '#list', '#map']) { await p.goto(U + 'icon.svg'); await p.context().route('**/data/temples.json', r => r.abort()); await p.goto(U + u); await p.waitForSelector('.err >> visible=true'); ok(await p.isHidden('#smap') && await p.isHidden('#fest') && (await p.locator('.err >> visible=true').boundingBox()).y < 400, `${u || 'today'}: the message is in view`); await p.context().unroute('**/data/temples.json'); await p.click('[data-do=again] >> visible=true'); await p.waitForSelector(ready(u)); ok(u === '#map' ? await p.isVisible('#smap') : u ? await p.locator('#rows .row').count() === T.temples.length : await p.isVisible('#fest'), `${u || 'today'}: Try again brings it`); }
    await p.context().route('**/data/chidambaram.json', r => r.abort()); await p.evaluate(() => { location.hash = 'chidambaram'; }); await p.waitForSelector('#page .err'); await p.context().unroute('**/data/chidambaram.json'); await p.click('[data-do=again]'); await p.waitForSelector('.parts'); ok(await p.locator('#s-glance').isVisible(), 'Try again brings the guide');
    await p.evaluate(() => { location.hash = 'list'; }); await p.waitForSelector('#rows .row', { state: 'visible' }); await p.fill('#q', 'zzzz'); await p.waitForSelector('[data-do=clear]'); await p.selectOption('#mon', '3'); await p.click('[data-do=clear]'); await p.waitForTimeout(100); ok(await p.locator('#rows .row').count() === T.temples.length && await p.inputValue('#q') === '' && await p.inputValue('#mon') === '0' && await p.evaluate(() => document.activeElement.id) === 'q', 'Clear search shows every temple and waits for a new word');
    // on a phone: results straight under the search box; choosing a circuit moves nothing above it
    const y = q => p.evaluate(q => Math.round(document.querySelector(q).getBoundingClientRect().top), q);
    await p.fill('#q', 'palani'); await p.waitForFunction(() => document.querySelectorAll('#rows .row').length < 9); ok(await p.isHidden('#chips') && await y('#rows .row') - await y('.find') < 180, 'a result is in sight while typing'); await p.fill('#q', ''); await p.waitForSelector('#chips', { state: 'visible' });
    const a = await y('#chips'); await p.click('#chips [data-c=graha]'); await p.waitForTimeout(150); ok(await y('#chips') === a && await p.locator('#circ h2').innerText() === 'Nine planets' && await y('#circ') > a, 'a circuit opens below its chip and nothing jumps');
    await p.evaluate(h => { location.hash = h; }, SHORT || 'circuit-graha'); if (SHORT) await p.click(`#page a[href="#circuit-${RING.id}"]`); await p.waitForSelector('.peek.circ', { state: 'visible' }); await p.waitForTimeout(150); ok(await p.locator('#smap .ln path').count() === 1 && await p.evaluate(() => document.activeElement.matches('.peek.circ')), 'a link to a circuit opens it on the map, the focus on its card');
    await p.context().close();
  }
  console.log('floor ' + part, n - bad, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH floor', part, e.message.slice(0, 500)); process.exit(1); });
