// The names on the town maps and temple plans of every full guide: inside the drawing, clear of one another and of the dots. Run by tools/test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const IDS = JSON.parse(fs.readFileSync(__dirname + '/../../data/temples.json', 'utf8')).temples.filter(t => t.guide).map(t => t.id);
let bad = 0, n = 0, maps = 0;
(async () => {
  const b = await chromium.launch(), jobs = [320, 360, 390, 740].flatMap(w => ['en', 'ta'].map(l => [w, l]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (jobs.length) {
      const [w, l] = jobs.shift(), c = await b.newContext({ viewport: { width: w, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' }); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      const p = await c.newPage(); await p.addInitScript(l => localStorage.setItem('kt-lang', l), l); await p.goto(process.env.KOVIL + '#today'); await p.evaluate(() => document.fonts.ready);
      for (const id of IDS) for (const [sel, part] of [['#town', ''], ['#plan', '-at']]) {
        await p.evaluate(h => { location.hash = h; }, id + part); await p.waitForSelector('.parts [aria-current]'); await p.waitForTimeout(90);
        const r = await p.evaluate(sel => {
          const g = document.querySelector(sel + ' svg'), B = g?.getBoundingClientRect(); if (!B?.width) return null;
          const T = [...g.querySelectorAll('text')].map(e => ({ n: e.textContent.trim(), b: e.getBoundingClientRect() })).filter(t => t.n && t.b.width), C = sel === '#town' ? [...g.querySelectorAll('circle')].map(e => e.getBoundingClientRect()) : [];
          const over = (a, b) => [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)], R = [];
          T.forEach((t, i) => {
            if (t.b.left < B.left || t.b.right > B.right || t.b.top < B.top - 4 || t.b.bottom > B.bottom + 4) R.push(t.n + ' runs over the edge');
            T.slice(i + 1).forEach(u => { const [x, y] = over(t.b, u.b); if (x > 2 && y > 5) R.push(`${t.n} on ${u.n}`); });
            C.forEach(q => { const [x, y] = over(t.b, q); if (x > 1 && y > 2.5) R.push(t.n + ' on a dot'); });
          });
          return { n: T.length, R };
        }, sel);
        if (r) { maps++; n += r.n; bad += r.R.length; r.R.forEach(m => console.log('FAIL', id, w, l, sel, m)); }
      }
      await c.close();
    }
  }));
  if (maps < IDS.length * 4) { bad++; console.log('FAIL only', maps, 'maps were seen'); }
  console.log('maps', n, 'names on', maps, 'drawings,', bad, 'in the way'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
