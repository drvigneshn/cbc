// Every name on the map: does it stand beside its own pin, and is that pin in view? Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const T = JSON.parse(fs.readFileSync(__dirname + '/../../data/temples.json', 'utf8'));
const M = JSON.parse(fs.readFileSync(__dirname + '/../../data/map.json', 'utf8'));
let bad = 0, n = 0, shown = 0;
(async () => {
  const b = await chromium.launch();
  await Promise.all([[390, 844], [360, 740], [768, 1000], [1280, 860]].flatMap(([w, h]) => ['en', 'ta'].map(async l => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const p = await c.newPage(); await p.addInitScript(l => localStorage.setItem('kt-lang', l), l); await p.goto(process.env.KOVIL + '#map'); await p.waitForSelector('#smap .pin'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    const L = l === 'ta' ? 1 : 0;
    for (const z of ['', ...T.circuits.map(c => c.id), 'zoom']) {
      if (z === 'zoom') { await p.click('#chips [data-c=""]'); await p.click('#smap [data-z="1.700"]'); await p.click('#smap [data-z="1.700"]'); } else await p.click(`#chips [data-c="${z}"]`);
      await p.waitForTimeout(120);
      const r = await p.evaluate(() => { const m = document.querySelector('#smap svg').getBoundingClientRect(), g = document.querySelector('#smap .g').getAttribute('transform').match(/-?[\d.]+/g).map(Number); return { m: [m.width, m.height], g, l: [...document.querySelectorAll('#smap .lbl')].map(e => { const q = e.getBoundingClientRect(); return [e.textContent, q.left - m.left, q.top - m.top, q.right - m.left, q.bottom - m.top]; }), pn: [...document.querySelectorAll('#smap .pn > g')].map(e => e.getAttribute('transform').match(/-?[\d.]+/g).map(Number)) }; });
      const circ = T.circuits.find(c => c.id === z), hot = circ ? new Set([...circ.st.map(s => s[0]), circ.star].filter(Boolean)) : null;
      const pins = T.temples.filter(t => !hot || hot.has(t.id)).map(t => ({ t, x: (t.ll[1] - M.lon0) * M.sx * r.g[2] + r.g[0], y: (M.lat1 - t.ll[0]) * M.sy * r.g[2] + r.g[1] })).map(q => { const m = r.pn.slice().sort((u, v) => Math.hypot(u[0] - q.x, u[1] - q.y) - Math.hypot(v[0] - q.x, v[1] - q.y))[0]; return { ...q, k: m && Math.hypot(m[0] - q.x, m[1] - q.y) < 2 ? m[2] : .8 }; });
      const d = (q, a) => Math.hypot(Math.max(a[1] - q.x - 7 * q.k, 0, q.x - 7 * q.k - a[3]), Math.max(a[2] - q.y, 0, q.y - 18 * q.k - a[4]));
      for (const a of r.l) {
        n++; shown++; const own = pins.filter(q => a[0].startsWith(q.t.m[L]) || (circ && circ.st.some(s => s[0] === q.t.id && (s[L + 1] || '') === a[0].trim())));
        if (!own.length) { bad++; console.log('no owner', w, l, z, a[0]); continue; }
        const same = q => own.some(z => Math.hypot(z.x - q.x, z.y - q.y) < 12), o = own.sort((u, v) => d(u, a) - d(v, a))[0], near = pins.filter(q => !same(q) || own.includes(q)).sort((u, v) => d(u, a) - d(v, a))[0];
        if (o.x < 0 || o.y < 4 || o.x > r.m[0] || o.y > r.m[1]) { bad++; console.log('pin out of view', w, l, z || 'all', a[0]); }
        if (d(near, a) + 3 < d(o, a)) { bad++; console.log('nearer to another pin', w, l, z || 'all', a[0], '->', near.t.m[0], d(near, a).toFixed(1), 'own', d(o, a).toFixed(1)); }
      }
    }
    await c.close();
  })));
  console.log('labels', n - bad, 'fine', bad, 'doubtful of', shown); await b.close(); process.exit(bad > shown * .04 ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
