// The list and the map, every short entry, every full guide in both languages, and readability. Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const U = process.env.KOVIL, D = __dirname + '/../../data/';
const T = JSON.parse(fs.readFileSync(D + 'temples.json', 'utf8'));
const part = process.argv[2], [share, of] = (process.argv[3] || '1/1').split('/').map(Number); // guide-en 1/2: every other guide page
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch();
  const mk = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, colorScheme: o.dark ? 'dark' : 'light', reducedMotion: o.motion ? 'no-preference' : 'reduce', timezoneId: o.tz || 'America/New_York', hasTouch: !!o.touch });
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(4000);
    p.on('pageerror', e => ok(false, 'page error ' + e.message));
    p.on('console', m => { if (m.type() === 'error') ok(false, 'console ' + m.text()); });
    await p.addInitScript(l => { if (!localStorage.getItem('kt-lang')) localStorage.setItem('kt-lang', l); }, o.l || 'en');
    if (o.at) await p.clock.install({ time: new Date(o.at) });
    return p;
  };
  const over = p => p.evaluate(() => {
    const W = document.documentElement.clientWidth, out = [];
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('svg') || e.closest('.scroll') || e.closest('[hidden]') || e.closest('.skip')) continue;
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > W + 1 || r.left < -1)) out.push((e.className || e.tagName) + ' ' + Math.round(r.left) + '-' + Math.round(r.right));
    }
    return out.slice(0, 4);
  });

  if (part === 'home') {
    const p = await mk({ w: 1280 });
    await p.goto(U + '#list'); await p.waitForSelector('#rows .row');
    ok(await p.locator('#rows .row').count() === T.temples.length, 'all temples listed');
    const small = await p.$$eval('#rows img.th', e => Promise.all(e.map(i => { i.loading = 'eager'; return i.decode().then(() => 0).catch(() => i.getAttribute('src')); })));
    ok(small.length === T.temples.filter(t => t.img).length && !small.some(Boolean), 'list pictures ' + small.length + ' ' + small.filter(Boolean));
    const Q = { tanjore: 'thanjavur', tanjavur: 'thanjavur', 'big temple': 'thanjavur', kanchi: 'kamakshi', triplicane: 'parthasarathy', meenakshi: 'madurai', pazhani: 'palani', Palani: 'palani', 'சிதம்பரம்': 'chidambaram', chithambaram: 'chidambaram', natarajar: 'chidambaram', thillai: 'thillai-kali', saturn: 'thirunallar', sani: 'thirunallar', 'சனி': 'thirunallar', rahu: 'thirunageswaram', trichy: 'srirangam', rameshwaram: 'rameswaram', tiruchendur: 'tiruchendur', thiruchendur: 'tiruchendur', arunachala: 'tiruvannamalai', kovai: 'perur', nellai: 'nellaiappar', kalahasti: 'srikalahasti', coutralam: null, kutralam: 'courtallam', seerkazhi: 'sirkazhi', sirkali: 'sirkazhi', 'vaitheeswaran koil': 'vaitheeswaran', kumbakonam: 'kumbeswarar', murugan: 'palani', 'மதுரை': 'madurai' };
    for (const [q, id] of Object.entries(Q)) {
      await p.fill('#q', q); await p.waitForTimeout(260);
      const ids = await p.$$eval('#rows .row', e => e.map(x => x.dataset.id));
      if (id) ok(ids.includes(id), `search "${q}" finds ${id}; got ${ids.slice(0, 4)}`);
    }
    await p.fill('#q', 'zzzz'); await p.waitForTimeout(260);
    ok((await p.locator('#rows').innerText()).includes('No temple matches'), 'empty result message');
    await p.fill('#q', ''); await p.waitForTimeout(260);
    for (const c of T.circuits) {
      await p.click(`#chips [data-c="${c.id}"]`); await p.waitForTimeout(80);
      ok(await p.locator('#rows .row').count() === c.st.length, 'circuit ' + c.id + ' count');
      ok(await p.locator('#circ h2').innerText() === c.n[0], 'circuit heading ' + c.id);
      ok(await p.locator('#smap .ln path').count() === (c.star ? c.st.length : c.path.length > 1 ? 1 : 0), 'circuit lines ' + c.id);
      const v = await p.evaluate(() => { const a = document.querySelector('#chips [aria-pressed=true]').getBoundingClientRect(); return a.left >= 0 && a.right <= innerWidth; });
      ok(v, 'chosen button in view ' + c.id);
    }
    await p.click('#chips [data-c=""]');
    await p.selectOption('#from', 'Chidambaram'); await p.waitForTimeout(80);
    const kmv = await p.$$eval('#rows .row .km', e => e.map(x => parseFloat(x.textContent)));
    ok(kmv.length === T.temples.length && kmv.every((v, i) => !i || v >= kmv[i - 1] - .5), 'sorted by distance ' + kmv.slice(0, 6));
    await p.reload(); await p.waitForSelector('#rows .row');
    ok(await p.inputValue('#from') === 'Chidambaram', 'start town remembered');
    await p.selectOption('#from', '');
    // festival month: the menu, the list and the map agree, and every row names a festival of that month
    for (let m = 1; m <= 12; m++) {
      await p.selectOption('#mon', String(m)); await p.waitForTimeout(60);
      const want = T.temples.filter(t => (t.f || []).some(f => f.m?.includes(m)));
      const g = await p.evaluate(() => ({ rows: Object.fromEntries([...document.querySelectorAll('#rows .row')].map(e => [e.dataset.id, e.innerText])), opt: document.querySelector('#mon').selectedOptions[0].textContent }));
      ok(Object.keys(g.rows).length === want.length && g.opt.includes(`(${want.length})`), `month ${m}: ${g.opt}, ${Object.keys(g.rows).length} rows, ${want.length} expected`);
      ok(want.every(t => g.rows[t.id]?.includes(t.f.find(f => f.m?.includes(m)).n[0])), `month ${m}: a row does not name its festival`);
    }
    await p.click('#lang'); await p.waitForTimeout(150); ok(await p.inputValue('#mon') === '12' && await p.locator('#rows .row').count() === T.temples.filter(t => (t.f || []).some(f => f.m?.includes(12))).length, 'language switch keeps the month');
    await p.click('#lang'); await p.selectOption('#mon', '0'); await p.waitForTimeout(100); ok(await p.locator('#rows .row').count() === T.temples.length, 'any month shows all temples');
    for (const u of ['#home', '#today', '#map', '#list']) { const q = await mk({}); await q.goto(U + u); await q.waitForSelector('#bar [aria-current]'); await q.waitForTimeout(300); ok(await q.evaluate(() => scrollY) === 0, `opened at ${u}, the title bar is in full view`); await q.close(); }
    // map: tap on Rameswaram opens its card, Escape closes it
    const pt = await p.evaluate(() => { const t = [...document.querySelectorAll('#smap .lbl')].find(e => e.textContent.includes('Rameswaram')).getBoundingClientRect(); return [t.left - 6, t.top + t.height / 2]; });
    await p.mouse.click(pt[0], pt[1]); await p.waitForTimeout(200);
    ok(await p.locator('.peek').count() === 1 && (await p.locator('.peek h3').innerText()).includes('Rameswaram'), 'tap a pin opens its card');
    await p.keyboard.press('Escape'); ok(await p.locator('.peek').count() === 0, 'Escape closes the card');
    const k = () => p.evaluate(() => +document.querySelector('#smap .g').getAttribute('transform').match(/scale\(([\d.]+)/)[1]);
    const k0 = await k(); await p.click('#smap [data-z="1.700"]'); await p.waitForTimeout(100); ok(await k() > k0 * 1.5, 'zoom in'); await p.click('#smap [data-z="0"]'); await p.waitForTimeout(100); ok(Math.abs(await k() - k0) < .01, 'whole state');
    // language switch keeps the search
    await p.fill('#q', 'madurai'); await p.waitForTimeout(260); await p.click('#lang'); await p.waitForTimeout(200);
    ok(await p.inputValue('#q') === 'madurai' && await p.getAttribute('html', 'lang') === 'ta', 'language switch keeps the search');
    ok(await p.locator('#rows .row').count() < 12, 'search still applied after switch');
    // back returns to the same place in the list
    await p.click('#lang'); await p.fill('#q', ''); await p.waitForTimeout(260);
    await p.locator('#rows .row[data-id="palani"]').scrollIntoViewIfNeeded(); const y = await p.evaluate(() => scrollY);
    await p.click('#rows .row[data-id="palani"]'); await p.waitForSelector('#page h1'); ok(await p.evaluate(() => scrollY) === 0, 'temple page opens at the top');
    await p.goBack(); await p.waitForSelector('#rows .row', { state: 'visible' }); await p.waitForTimeout(250); ok(Math.abs(await p.evaluate(() => scrollY) - y) < 5, 'back returns to the same place');
    for (const at of ['2026-12-25T05:00:00Z', '2027-03-05T03:00:00Z', '2027-03-05T20:00:00Z', '2027-04-29T05:00:00Z']) {
      const d = new Date(Date.parse(at) + 198e5).toISOString().slice(0, 10), rk = e => T.temples.find(t => t.id === e.t).rk, E = T.events.filter(e => (e.d2 || e.d) >= d).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (b.big || 0) - (a.big || 0) || rk(b) - rk(a)), on = E.filter(e => e.d <= d), e = on.find(e => e.d === on.at(-1).d) || E[0], two = !e.on && e.d2 && Date.parse(e.d2) - Date.parse(e.d) === 864e5, txt = (e.d > d ? 'Next: ' : !two ? 'Today: ' : e.d === d ? 'Today or tomorrow: ' : 'Yesterday or today: ') + e.n[0]; // the day in India; of two days the temple decides one
      const q = await mk({ at }); await q.goto(U); await q.waitForSelector('#near .row'); const f = await q.locator('#fest').innerText(); ok(f.includes(txt), `${at}: ${f}`); await q.context().close();
    }
  }

  if (part.startsWith('pages')) {
    const l = part.slice(-2);
    const p = await mk({ w: 360, h: 740, l });
    await p.goto(U + '#list'); await p.waitForSelector('#rows .row');
    for (const t of T.temples) {
      if (t.guide) continue;
      await p.evaluate(h => { location.hash = h; }, t.id);
      await p.waitForFunction(x => document.querySelector('#page h1')?.textContent.replace('\u00a0', ' ') === x, l === 'ta' ? t.n[1] : t.n[0], { timeout: 4000 }).catch(() => ok(false, t.id + ' did not open'));
      const o = await over(p); ok(!o.length, t.id + ' overflow ' + o);
      const q = await p.evaluate(() => ({ e: /undefined|null|NaN|\[object/.test(document.querySelector('#page').innerText), pins: document.querySelectorAll('#pmap .pin').length }));
      ok(!q.e, t.id + ' has a blank value');
      const src = await p.$$eval('#page .refs a', A => A.map(a => a.href)); ok(src.length === t.src.length && src.every(u => u.startsWith('https://')) && t.src.every(q => src.includes(q === 'wiki' ? src.find(u => u.startsWith('https://en.wikipedia.org/wiki/')) : q[1])), t.id + ' sources ' + src);
      if (t.img) { const g = await p.$eval('.view .shot', async f => { const i = f.querySelector('img'); await i.decode().catch(() => {}); return [i.naturalWidth, i.naturalHeight, +i.getAttribute('width'), +i.getAttribute('height'), f.querySelectorAll('.by a').length, f.querySelector('.by')?.textContent || '']; }); ok(g[0] > 0 && Math.abs(g[0] / g[1] - g[2] / g[3]) < .02, t.id + ' photo ' + g); ok(g[4] === (t.img.lic === 'Public domain' ? 1 : 2) && g[5].includes(t.img.by) && g[5].includes(t.img.lic), t.id + ' photo credit ' + g[5]); } await p.waitForFunction(() => document.querySelectorAll('#pmap .pin').length > 3, null, { timeout: 1500 }).catch(() => ok(false, t.id + ' map'));
    }
    for (const u of ['today', 'map', 'list']) { await p.evaluate(u => { location.hash = u; }, u); await p.waitForTimeout(350); const o = await over(p); ok(!o.length, u + ' overflow ' + o); }
    // the narrowest phones: long Tamil names must wrap, not run off the side
    await p.setViewportSize({ width: 320, height: 640 });
    for (const h of ['today', 'map', 'list', 'chidambaram', ...T.temples.filter(t => !t.guide).sort((a, b) => Math.max(...b.n[1].split(' ').map(x => x.length)) - Math.max(...a.n[1].split(' ').map(x => x.length))).slice(0, 5).map(t => t.id)]) {
      await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(350);
      const x = await p.evaluate(() => document.querySelector('#main').scrollWidth - innerWidth); ok(x <= 0, `${h} is ${x} px too wide at 320`);
    }
  }

  if (part.startsWith('guide')) {
    // every full guide, all three parts, at three widths. What a guide has comes from its file.
    const l = part.slice(-2), L = l === 'ta' ? 1 : 0, ids = T.temples.map(t => t.id), Q = T.temples.filter(t => t.guide).flatMap(t => [360, 768, 1280].map(w => [t, w])).filter((_, i) => i % of === share - 1);
    const HAS = { walk: 'walk', acts: 'acts', secret: 'rahas', verse: 'verse', stories: 'stories', linked: 'links', trips: 'trips', checks: 'checks' }, PARTS = { before: ['glance', 'when', 'reach', 'trips'], at: ['walk', 'special', 'acts', 'secret'], tales: ['verse', 'stories', 'linked', 'checks', 'sources'] };
    const one = async (t, w) => {
      const G = JSON.parse(fs.readFileSync(D + t.id + '.json', 'utf8')), p = await mk({ w, h: 800, l }), tag = `${t.id} ${w}`; await p.goto(U + '#' + t.id); await p.waitForSelector('.parts'); await p.waitForTimeout(200);
      for (const k in PARTS) {
        const want = PARTS[k].filter(s => !HAS[s] || G[HAS[s]]); await p.click(`.parts [data-k=${k}]`); await p.waitForTimeout(80); await p.evaluate(() => document.querySelectorAll('.part:not([hidden]) details').forEach(d => { d.open = true; }));
        ok((await p.$$eval('.part:not([hidden]) .sec', e => e.map(q => q.id.slice(2)))).join() === want.join() && await p.locator('.part:not([hidden])').count() === 1 && await p.getAttribute(`.parts [data-k=${k}]`, 'aria-current') === 'true', `${tag} ${k}: its sections, and only this part`);
        const j = want.filter(s => s !== 'verse'); ok((await p.$$eval('.jump:not([hidden]) a', e => e.map(a => a.dataset.s))).join() === (want.length > 2 ? j.join() : ''), `${tag} ${k}: its jumps`);
        ok([`#${t.id}-${k}`, k === 'before' && '#' + t.id].includes(await p.evaluate(() => location.hash)), `${tag} ${k}: its address`); const o = await over(p); ok(!o.length, `${tag} ${k} overflow ${o}`); const v = (await p.locator('#page').innerText()).match(/.{0,30}(undefined|null|NaN|\[object).{0,20}/); ok(!v, `${tag} ${k} blank value ${v}`);
        const g = await p.$$eval('.part:not([hidden]) .sec', e => e.map(q => getComputedStyle(q).backgroundColor)); ok(g.every((c, i) => !i || c !== g[i - 1]), `${tag} ${k}: two sections in a row on the same ground ${g}`);
      }
      if (w !== 360) return p.context().close();
      ok(await p.locator('.refs li').count() === Object.keys(G.refs).length, tag + ' every source is listed');
      const late = new Set(); for (const k of G.links || []) { await p.click(`#lc [data-l="${k.id}"]`); (await p.$$eval('#ll .ref', e => e.map(x => x.dataset.r))).forEach(r => late.add(r)); }
      const nums = await p.$$eval('#page .ref', e => [...new Set(e.map(x => x.dataset.r))]); ok(new Set([...nums, ...late]).size === Object.keys(G.refs).length, `${tag} every source is used ${nums.length}`);
      const first = await p.$$eval('#page .ref', e => { const s = new Set(); return e.map(x => +x.textContent).filter(v => !s.has(v) && s.add(v)); }); ok(late.size || first.every((v, i) => v === i + 1), `${tag} the numbers follow the page: ${first.slice(0, 40)}`);
      for (const k of nums) { await p.evaluate(k => document.querySelector(`#page .ref[data-r="${k}"]`).click(), k); const q = await p.locator('#src').innerText(); ok(q.includes(G.refs[k][0]) && await p.locator('#src a').getAttribute('href') === G.refs[k][1], `${tag} source ${k}`); }
      await p.click('#src .x'); ok(await p.locator('#src').isHidden(), tag + ' source bar closes');
      for (const k of G.links || []) { await p.click(`#lc [data-l="${k.id}"]`); await p.waitForTimeout(60); const c = k.c ? T.circuits.find(c => c.id === k.c).st.filter(s => s[0] !== t.id).length : k.p.length; ok(await p.locator('#ll .row').count() === c, `${tag} connected ${k.id}`); ok(await p.locator('#lmap .pin:not(.off)').count() >= 1, `${tag} connected pins ${k.id}`); }
      const way = await p.$$eval('#s-trips .trip .more', e => e.map(a => { const q = new URL(a.href).searchParams; return [q.get('origin'), ...(q.get('waypoints')?.split('|') || []), q.get('destination')].join(' ') + ' ' + q.get('travelmode'); })), stop = s => (Array.isArray(s) ? s.slice(2) : s === t.id ? G.gate : T.temples.find(o => o.id === s).ll).join(','); (G.trips || []).forEach((r, i) => ok(way[i] === r.s.map(s => stop(s[0])).join(' ') + ' ' + r.mode, `${tag} trip ${i}: the map opens every stop in order ${way[i]}`));
      await p.click('.parts [data-k=at]');
      if (G.acts) { for (let i = 0; i < G.acts.p.length; i++) { await p.click(`.chip[data-a="${i}"]`); ok((await p.locator('#act').innerText()).includes(G.acts.p[i].n[L]), 'act ' + i); } await p.click('.dot[data-a="2"]'); ok((await p.locator('#act').innerText()).includes(G.acts.p[2].n[L]), 'tap the bronze'); }
      if (G.rahas) { await p.click('#cu'); ok(await p.locator('#stage.open').count() === 1, 'curtain opens'); await p.click('.parts [data-k=before]'); await p.click('.parts [data-k=at]'); ok(await p.locator('#stage.open').count() === 1, 'and stays open while another part is read'); await p.click('#stage'); ok(await p.locator('#stage.open').count() === 0, 'curtain closes'); }
      if (G.walk && !G.walk.path) { const o = await p.$$eval('#s-walk .stops.all > li', e => e.map(q => q.innerText.replace(/\s+/g, ' '))); ok(o.length === G.walk.s.length && G.walk.s.every((q, i) => o[i].includes(q.n[L].replace(/\s+/g, ' '))), `${tag} the order of worship: ${o.length}`); }
      if (G.walk?.path) {
        for (let i = 0; i < G.walk.s.length; i++) { ok((await p.locator('#stops [aria-expanded=true]').innerText()).includes(G.walk.s[i].n[L]), `${tag} walk stop ${i}`); ok(await p.locator('#plan .on').count() === (G.walk.s[i].b ? 1 : 0), `${tag} plan highlight ${i}`); await p.click('#wn'); }
        ok((await p.locator('#stops [aria-expanded=true]').innerText()).includes(G.walk.s[0].n[L]), tag + ' walk wraps'); const s = G.walk.s.slice(2).find(q => q.b);
        // a building can be a ring: press a point that is on it, not the middle of its outline
        const at = await p.$eval(`#plan [data-b="${s.b}"]`, e => {
          e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), on = (x, y) => document.elementFromPoint(x, y) === e;
          for (const c of [4, 2, 0]) for (let y = r.top + 1; y < r.bottom; y += 2) for (let x = r.left + 1; x < r.right; x += 2) if (on(x, y) && on(x - c, y) && on(x + c, y) && on(x, y - c) && on(x, y + c)) return [x, y];
          return null;
        });
        ok(at, `${tag} no part of ${s.b} can be pressed`); if (at) await p.mouse.click(...at); ok((await p.locator('#stops [aria-expanded=true]').innerText()).includes(G.walk.s.find(q => q.b === s.b).n[L]), `${tag} tap ${s.b} on the plan`);
      }
      const imgs = await p.$$eval('#page img', e => Promise.all(e.map(i => { i.loading = 'eager'; return i.decode().then(() => [i.naturalWidth, i.naturalHeight, +i.getAttribute('width'), +i.getAttribute('height'), i.matches('.th') ? i.getAttribute('alt') === '' : i.alt.length > 9]).catch(() => [0]); }))); // a list picture stands beside its name, so its description is empty on purpose
      imgs.forEach((i, j) => ok(i[0] > 0 && Math.abs(i[0] / i[1] - i[2] / i[3]) < .02 && i[4], `${tag} image ${j} ${i}`));
      for (const h of await p.$$eval('#page a[href]', e => e.map(a => a.getAttribute('href')))) if (h.startsWith('#')) ok(h === '#list' || ids.includes(h.slice(1)) || new RegExp(`^#${t.id}-[a-z]+$`).test(h) || /^#circuit-/.test(h), `${tag} link ${h}`); else ok(/^(https:\/\/|tel:)/.test(h), `${tag} link ${h}`);
      for (const s of Object.values(PARTS).flat().filter(s => !HAS[s] || G[HAS[s]])) { await p.evaluate(h => { location.hash = h; }, `${t.id}-${s}`); await p.waitForTimeout(60); const y = await p.evaluate(s => { const e = document.querySelector('#s-' + s), r = e.getBoundingClientRect(); return [r.top, r.height, scrollY + innerHeight >= document.documentElement.scrollHeight - 2]; }, s); ok(y[1] > 0 && (y[0] > -2 && y[0] < 70 || y[2]), `${tag} jump to ${s} ${y}`); }
      // the language switch keeps the part and the place
      const y0 = await p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = false; }); scrollTo(0, 900); return scrollY; }); await p.evaluate(() => document.querySelector('#lang').click()); await p.waitForTimeout(250); ok(await p.getAttribute('html', 'lang') === (L ? 'en' : 'ta') && await p.locator('.part:not([hidden])').getAttribute('data-part') === 'tales' && Math.abs(await p.evaluate(() => scrollY) - y0) < 120, `${tag} the language switch stays on the part and the place: ${await p.locator('.part:not([hidden])').getAttribute('data-part')} ${y0} ${await p.evaluate(() => scrollY)}`);
      await p.context().close();
    };
    await Promise.all([0, 1, 2].map(async () => { while (Q.length) { const [t, w] = Q.shift(); await one(t, w).catch(e => ok(false, `${t.id} ${w} ${e.message.slice(0, 300)}`)); } }));
    if (share === 1) { // a part keeps its place; pressed again it goes to its top; "back" leaves the guide, however many parts were opened
      const p = await mk({ l }); await p.goto(U + '#list'); await p.waitForSelector('#rows .row'); await p.evaluate(() => { location.hash = 'chidambaram'; }); await p.waitForSelector('.parts'); await p.waitForTimeout(100);
      const Y = () => p.evaluate(() => Math.round(scrollY)), to = async k => { await p.evaluate(k => document.querySelector(`.parts [data-k=${k}]`).click(), k); await p.waitForTimeout(80); }, down = async y => { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(80); }, top = await p.evaluate(() => Math.round(document.querySelector('.hero').getBoundingClientRect().bottom + scrollY));
      await down(200); await to('at'); ok(await Y() === 200, 'a part chosen from the top moves nothing'); await down(2500); await to('tales'); ok(Math.abs(await Y() - top) < 3, `a new part opens at its top ${await Y()} ${top}`); await down(top + 600); await to('at'); ok(Math.abs(await Y() - 2500) < 3, `and is found where it was left ${await Y()}`); await to('at'); ok(Math.abs(await Y() - top) < 3, 'pressed again, its top'); const b = await p.evaluate(() => document.querySelector('.parts').getBoundingClientRect().top); ok(Math.abs(b) < 1, 'the parts stay in sight ' + b);
      await p.goBack(); await p.waitForSelector('#rows .row', { state: 'visible' }); ok(await p.evaluate(() => location.hash) === '#list', 'one step back leaves the guide'); await p.context().close();
    }
    if (share === 1) for (const [at, want] of [['2026-12-28T02:00:00Z', L ? 'இப்போது திறந்துள்ளது, நண்பகல் 12 மணி வரை' : 'Open now, until 12 noon'], ['2026-12-28T08:00:00Z', L ? 'இப்போது மூடியுள்ளது, மாலை 5 மணிக்குத் திறக்கும்' : 'Closed now, opens at 5 pm'], ['2026-12-28T12:00:00Z', L ? 'இரவு 10 மணி வரை' : 'Open now, until 10 pm'], ['2026-12-28T17:00:00Z', L ? 'நாளை காலை 6 மணிக்குத் திறக்கும்' : 'Closed now, opens tomorrow at 6 am'], ['2026-12-27T23:00:00Z', L ? 'இப்போது மூடியுள்ளது, காலை 6 மணிக்குத் திறக்கும்' : 'Closed now, opens at 6 am'], ['2026-12-24T02:00:00Z', L ? 'திருவிழா' : 'Festival today']]) {
      const q = await mk({ l, at }); await q.goto(U + '#chidambaram'); await q.waitForSelector('.hero .state'); const t = (await q.locator('.hero .hrs').innerText()).replace(/\u00a0/g, ' '); ok(t.includes(want), `${at} -> ${t}`); await q.context().close();
    }
  }

  if (part === 'a11y') {
    const J = [0, 1].flatMap(dark => ['en', 'ta'].flatMap(l => ['', '#list', '#map', '#diary', '#chidambaram', '#chidambaram-at', '#chidambaram-tales', '#thirunallar', '#thirunallar-at', '#thirukkadaiyur-at', '#thanjavur'].map(u => [dark, l, u])));
    await Promise.all([0, 1, 2, 3, 4].map(async () => { while (J.length) {
      const [dark, l, u] = J.shift(), p = await mk({ dark, l, w: 390 }); if (u === '#diary') await p.addInitScript(require('./book.cjs')); await p.goto(U + u); await p.waitForSelector({ '': '#near .row', '#list': '#rows .row', '#map': '#smap .pin', '#diary': '#book li' }[u] || '#page h1'); await p.waitForTimeout(300);
      const look = () => p.evaluate(() => {
        const out = { small: [], tiny: [], con: [], noname: [] };
        document.querySelectorAll('details').forEach(d => { d.open = true; });
        const lum = c => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
        const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
        const bg = e => { let c = [], a = e; const L = []; while (a) { const q = rgb(getComputedStyle(a).backgroundColor); if (q.length === 3 || q[3] > 0) { L.push(q); if (q.length === 3 || q[3] === 1) break; } a = a.parentElement; } c = [255, 255, 255]; for (const q of L.reverse()) { const t = q[3] ?? 1; c = c.map((v, i) => v * (1 - t) + q[i] * t); } return c; };
        const seen = new Set();
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const t = w.currentNode, e = t.parentElement; if (!t.textContent.trim() || e.closest('svg,script,style,[hidden],option,.skip,.nw') || !e.getClientRects().length) continue;
          const s = getComputedStyle(e), z = parseFloat(s.fontSize); if (z < 13) out.tiny.push(e.className + ' ' + z);
          const f = rgb(s.color), b = bg(e), a = lum(f), c = lum(b), q = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); const need = z >= 24 || (z >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
          const k = (e.className || e.tagName) + s.color + b; if (q < need && !seen.has(k)) { seen.add(k); out.con.push((e.className || e.tagName) + ' ' + q.toFixed(2) + ' "' + t.textContent.trim().slice(0, 24) + '"'); }
        }
        for (const e of document.querySelectorAll('a,button,input,select,textarea,summary')) {
          if (e.closest('[hidden]')) continue; const r = e.getBoundingClientRect(); if (!r.width) continue;
          const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline'; if (r.height < 40 && !inline && !e.matches('.ref,.skip,.vh')) out.small.push((e.className || e.tagName) + ' ' + Math.round(r.height));
          if (!(e.textContent.trim() || e.getAttribute('aria-label') || e.labels?.length || e.querySelector('img')?.alt)) out.noname.push(e.outerHTML.slice(0, 60));
        }
        out.h1 = document.querySelectorAll('h1').length; const ids = [...document.querySelectorAll('[id]')].map(e => e.id); out.dup = ids.filter((x, i) => ids.indexOf(x) !== i); return out;
      });
      const R = [[u || 'today', await look()]]; if (u === '#diary') { await p.click('#book li .x'); R.push(['the sheet', await look()]); }
      for (const [name, r] of R) { const tag = `${dark ? 'dark' : 'light'} ${l} ${name}`;
      ok(!r.tiny.length, tag + ' text under 13px: ' + [...new Set(r.tiny)].slice(0, 5)); ok(!r.con.length, tag + ' contrast: ' + r.con.slice(0, 8).join(' | ')); ok(!r.small.length, tag + ' small targets: ' + [...new Set(r.small)].slice(0, 6)); ok(!r.noname.length, tag + ' unnamed: ' + r.noname); ok(!r.dup.length, tag + ' duplicate ids ' + r.dup); }
      await p.context().close();
    } }));
  }
  console.log(part, n - bad, 'passed', bad, 'failed');
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', part, e.message.slice(0, 400)); process.exit(1); });
