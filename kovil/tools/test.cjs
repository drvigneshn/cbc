// Opens the site in a real browser and checks it, about three minutes:  node tools/test.cjs   (needs Playwright; a word after it runs only the parts with that word)
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..');
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2' };
const server = http.createServer((q, r) => {
  let f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(e ? 'not found' : b); });
});
const only = process.argv.slice(2), jobs = ['guide.cjs guide-en 1/2', 'guide.cjs guide-en 2/2', 'guide.cjs guide-ta 1/2', 'guide.cjs guide-ta 2/2', 'floor.cjs names', 'floor.cjs words', 'guide.cjs a11y', 'guide.cjs home', 'guide.cjs pages-en', 'guide.cjs pages-ta', 'labels.cjs', 'maps.cjs', 'phone.cjs touch', 'phone.cjs offline', 'phone.cjs framed', 'newguide.cjs', 'hours.cjs', 'places.cjs', 'diary.cjs', 'floor.cjs shift', 'floor.cjs text', 'floor.cjs first', 'floor.cjs focus', 'floor.cjs states'].filter(j => !only.length || only.some(o => j.includes(o)));
server.listen(0, '127.0.0.1', async () => {
  const U = `http://127.0.0.1:${server.address().port}/`; let failed = 0;
  const run = j => new Promise(done => { const [f, ...a] = j.split(' '), c = spawn(process.execPath, [path.join(__dirname, 'tests', f), ...a], { env: { ...process.env, KOVIL: U }, stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; c.stdout.on('data', d => o += d); c.on('close', k => { if (k) failed++; process.stdout.write(o); done(); }); });
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await run(jobs.shift()); }));
  server.close(); console.log(failed ? `${failed} part(s) FAILED` : 'All parts passed'); process.exit(failed ? 1 : 0);
});
