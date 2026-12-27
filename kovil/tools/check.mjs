// Checks the data files and the styles. Run after every change:  node tools/check.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const D = new URL('..', import.meta.url).pathname, read = f => JSON.parse(readFileSync(D + f, 'utf8'));
const bad = [], ok = (c, m) => c || bad.push(m);
const isTa = s => /[\u0b80-\u0bff]/.test(s), str = v => typeof v === 'string';
const list = read('data/temples.json'), html = readFileSync(D + 'index.html', 'utf8'), sw = readFileSync(D + 'sw.js', 'utf8');
const ids = new Set(list.temples.map(t => t.id)), circ = new Set(list.circuits.map(c => c.id)), areas = new Set(list.areas.map(a => a.id));
const keysOf = name => new Set([...html.match(new RegExp(`const ${name}=\\{(.*?)\\};`))[1].matchAll(/(\w+):\[/g)].map(m => m[1]));
const deity = keysOf('DEITY'), type = keysOf('TYPE');

const pair = (v, at) => ok(Array.isArray(v) && v.length === 2 && v.every(s => str(s) && s.trim()) && isTa(v[1]) && !isTa(v[0]), `${at}: needs [English, Tamil]`);
// Every [English, Tamil] pair must have both, the right way round
const TEXT = new Set('t x n a b c v k by cap alt lead nav festlead festnote srcnote'.split(' '));
function pairs(v, at) {
  if (Array.isArray(v)) {
    if (v.length === 2 && v.every(str) && (isTa(v[0]) || isTa(v[1]))) { ok(v[0].trim() && !isTa(v[0]), `${at}: the first text should be English: ${v[0]}`); ok(isTa(v[1]), `${at}: the second text should be Tamil: ${v[1]}`); }
    v.forEach((x, i) => pairs(x, `${at}[${i}]`));
  } else if (v && typeof v === 'object') for (const k in v) { if (TEXT.has(k) && Array.isArray(v[k]) && v[k].every(str)) pair(v[k], `${at}.${k}`); pairs(v[k], `${at}.${k}`); }
  else if (str(v)) ok(!/TODO|\?\?\?|lorem/i.test(v), `${at}: unfinished text`);
}
// Photos: only licences that allow reuse, with the photographer, a link and the licence. Public domain museum pictures may say it in the caption instead.
const LIC = /^(CC0|Public domain|CC BY(-SA)? \d\.\d)$/;
const pic = (q, at) => {
  ok(existsSync(D + q.src), `${at}: ${q.src} is missing`); ok(q.w > 0 && q.h > 0, `${at}: photo needs w and h`); ok(q.alt, `${at}: photo needs alt`); ok(q.y === undefined || (Number.isInteger(q.y) && q.y > 0 && q.y <= 100), `${at}: y is the height in the photo that must stay when it is cut, 1 (top) to 100 (bottom)`);
  ok(q.by ? /^https:\/\//.test(q.u) && LIC.test(q.lic) : q.cap, `${at}: photo needs by, u and lic (CC0, Public domain, CC BY 4.0, CC BY-SA 4.0 and the like)`);
};
const day = (d, at) => ok(/^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)), `${at}: bad date ${d}`);

pairs(list, 'temples.json');
ok(ids.size === list.temples.length, 'two temples share an id');
for (const t of list.temples) {
  const at = `temple ${t.id}`;
  ok(/^[a-z0-9-]+$/.test(t.id), `${at}: id must be small letters, digits and hyphens`);
  for (const k of ['n', 'm', 's', 'dist']) pair(t[k], `${at}.${k}`);
  ok(deity.has(t.d), `${at}: unknown deity ${t.d}`); ok(areas.has(t.a), `${at}: unknown area ${t.a}`);
  ok(t.ll[0] > 7.9 && t.ll[0] < 14.2 && t.ll[1] > 76 && t.ll[1] < 80.6, `${at}: ${t.ll} is outside the map`);
  ok(t.stn?.length === 4 && t.stn[3] >= 0, `${at}: station should be [English, Tamil, code, km]`);
  (t.f || []).forEach((f, i) => { pair(f.n, `${at}.f${i}`); if (f.x) pair(f.x, `${at}.f${i}.x`); ok(!f.m || f.m.every(m => Number.isInteger(m) && m > 0 && m < 13), `${at}: festival months are numbers from 1 to 12`); ok(f.m || f.x, `${at}: a festival needs its months, or a note on when it comes`); });
  if (t.guide) ok(!t.src, `${at}: a full guide names its sources in its own refs, so src can go`); else { ok(t.src?.length, `${at}: every short entry needs at least one source in src`);
    for (const q of t.src || []) if (q === 'wiki') ok(t.wiki, `${at}: src says wiki, but there is no article`); else ok(q?.length === 3 && /^https:\/\/\S+$/.test(q[1]) && type.has(q[2]), `${at}: a source is [name, https address, type]: ${JSON.stringify(q)}`); }
  if (t.img) { pic(t.img, at); pair(t.img.alt, at + '.img.alt'); ok(existsSync(D + `photos/s/${t.id}.webp`), `${at}: the small list picture photos/s/${t.id}.webp is missing`); }
  ok(![...ids].some(o => o !== t.id && o.startsWith(t.id + '-')), `${at}: another id starts with it, so its links would clash`);
}
// Opening hours: one record for each source, [who, address, hours, {d: hours on other weekdays, s: [from, to, hours] in a season}].
// The app calls a temple open only in the hours that all its sources share, so there must be some, on every day of the week, in and out of Margazhi.
const span = (h, at) => h.split(' ').map((p, i, A) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)-(?:([01]\d|2[0-3]):([0-5]\d))?$/.exec(p); if (!m) { bad.push(`${at}: hours should look like 06:00-12:30 16:00-21:00, not ${h}`); return [0, 1440]; }
  const a = m[1] * 60 + +m[2], next = A[i + 1] ? A[i + 1].slice(0, 2) * 60 + +A[i + 1].slice(3, 5) : 1440, b = m[3] ? m[3] * 60 + +m[4] : next;
  ok(a < b && b <= next, `${at}: hours out of order: ${h}`); return [a, b]; });
const both = (A, B) => A.flatMap(p => B.map(q => [Math.max(p[0], q[0]), Math.min(p[1], q[1])])).filter(p => p[1] > p[0]);
day(list.hours.checked, 'hours.checked'); for (const k in list.hours.by) { const [n, t] = list.hours.by[k]; pair(n, `hours.by.${k}`); ok(type.has(t), `hours.by.${k}: unknown type ${t}`); }
const usedBy = new Set();
for (const t of list.temples) {
  const at = `temple ${t.id}: opening hours`, o = t.o; if (!o?.h?.length) { bad.push(`${at} are missing`); continue; }
  for (const [k, u, h, v = {}] of o.h) {
    usedBy.add(k); ok(list.hours.by[k], `${at}: no source called ${k} in hours.by`); ok(/^https:\/\/\S+$/.test(u), `${at}: ${k} needs an https address`); span(h, at);
    for (const d in v.d || {}) { ok(/^[0-6]+$/.test(d), `${at}: weekdays are digits, Sunday is 0`); span(v.d[d], at); }
    if (v.s) { ok(v.s.length === 3 && v.s.slice(0, 2).every(x => /^\d\d-\d\d$/.test(x)), `${at}: a season is [from, to, hours], as in ["12-16", "01-14", "05:00-12:30"]`); span(v.s[2], at); }
  }
  for (const season of [0, 1]) for (const d of '0123456') ok(o.h.map(([, , h, v = {}]) => span(season && v.s ? v.s[2] : Object.entries(v.d || {}).find(([k]) => k.includes(d))?.[1] || h, at)).reduce(both).length, `${at}: the sources share no hours on weekday ${d}`);
  ok(!o.tel || /^0\d{2,4} \d{6,8}$/.test(o.tel), `${at}: tel should be the temple office's landline, as in 04144 222552`);
  if (o.x) pair(o.x, at); if (o.vary) o.vary.forEach(d => day(d, at)); if (o.on) day(o.on, at);
}
for (const k in list.hours.by) ok(usedBy.has(k), `hours.by.${k} is never used`);
for (const c of list.circuits) { pair(c.n, `circuit ${c.id}`); for (const i of [...c.st.map(s => s[0]), ...c.path, ...(c.star ? [c.star] : [])]) ok(ids.has(i), `circuit ${c.id}: no temple ${i}`); }
list.events.forEach((e, i) => { day(e.d, e.n[0]); if (e.d2) day(e.d2, e.n[0]); if (e.on) { e.on.forEach(d => day(d, e.n[0])); ok(e.on[0] === e.d && e.on.at(-1) === e.d2 && e.on.every((d, j) => !j || d > e.on[j - 1]), `event ${e.n[0]}: `+'`on` runs from `d` to `d2`, in order'); } ok(!i || e.d >= list.events[i - 1].d, `events must be in date order: ${e.n[0]}`); ok([undefined, 1, 2].includes(e.big), `event ${e.n[0]}: ` + '`big` is 1 or 2'); ok(list.temples.find(t => t.id === e.t)?.guide, `event ${e.n[0]}: ${e.t} has no full guide to link to`); });

// The look (DESIGN.md): type sizes, corners and breakpoints come from short lists, so that they do not drift apart again
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>')), SIZES = ['97%', '16px', '24px', 'min(1.375rem,7.4vw - 8px)', 'min(1.375rem,7.4vw - 8px,(100cqi - 40px)/9.2)', 'max(13px,.8125rem)'], CORNERS = ['var(--r)', 'var(--rs)', '50%', '99px', '0'];
// widths: 740 px is where one column becomes two; the others only tune small things
const WIDTHS = `740 739.98
  1100 1099
  480 389.98 359`.split(/\s+/);
const each = (re, good, why) => { for (const [, v] of css.matchAll(re)) ok(good(v.trim()), `index.html: ${v.trim()} ${why}`); };
each(/font-size:([^;}]+)/g, v => /var\(--t[1-7]\)/.test(v) || SIZES.includes(v), 'is not one of the seven type sizes, --t1 to --t7');
each(/border-radius:([^;}]+)/g, v => v.split(/\s+/).every(q => CORNERS.includes(q)), 'is not one of the corners, --r, --rs or round');
each(/@media[^{]*?width:([\d.]+)px/g, v => WIDTHS.includes(v), 'px is a new breakpoint: use 740 px, where one column becomes two');
ok(!/style="[^"]*(font-size|border-radius|margin|padding|color)\s*:/.test(html), 'index.html: a size, a space or a colour is written into the page instead of the styles');

// the main railway line, shared by the guides that say "line": "main"
list.rail.line.forEach((s, i, A) => { pair(s.slice(0, 2), `rail.line ${s[0]}`); ok(!i || s[2] > A[i - 1][2], `rail.line ${s[0]}: the distances go up`); ok(!s[4] || ids.has(s[4]), `rail.line: no temple ${s[4]}`); });
const files = ['data/temples.json', 'data/map.json'], ties = {}, scenes = new Set([...html.slice(html.indexOf('const SCENE={'), html.indexOf('function theCurtain')).matchAll(/^ (\w+)\(\)\{/gm)].map(m => m[1]));
for (const t of list.temples.filter(t => t.guide)) {
  const f = `data/${t.id}.json`; if (!existsSync(D + f)) { bad.push(`${f} is missing`); continue; }
  const g = read(f), used = new Set(); files.push(f); pairs(g, t.id); ok(g.id === t.id, `${f}: id is ${g.id}`); day(g.checked, `${f}.checked`);
  // "plan": true is this temple's own drawing; a temple's id shares the town map of that temple
  let plan; if (g.plan) { const q = `data/${g.plan === true ? t.id : g.plan}-plan.json`; if (existsSync(D + q)) { if (!files.includes(q)) files.push(q); plan = read(q); pairs(plan, q); (plan.town?.lab || []).forEach(l => { const i = l[7] || (str(l[2]) && l[2]); ok(!i || ids.has(i), `${q}: no temple ${i}`); }); if (g.plan !== true) ok(plan.town?.lab.some(l => (l[7] || l[2]) === t.id) || g.gate + '' === read(`data/${g.plan}.json`).gate + '' || t.id === 'govindaraja', `${f}: ${t.id} is not on the map it shares`); } else bad.push(`${q} is missing`); }
  for (const k of ['gate', 'lead', 'facts', 'tips', 'festlead', 'srcnote', 'special', 'reach', 'refs', 'more']) ok(g[k], `${f}: "${k}" is missing`);
  ok(!g.puja === !g.pujar, `${f}: puja times and their source (pujar) go together`); for (const p of g.puja || []) ok(/^([01]\d|2[0-3]):[0-5]\d$/.test(p), `${f}: puja time ${p}`);
  for (const b of g.tips) if (b.w) { ok(b.w.length === 7, `${f}: ${b.t[0]}: seven spans, Sunday first`); b.w.forEach(h => span(h, `${f}: ${b.t[0]}`)); }
  for (const b of g.tips) if (b.d) b.d.forEach((d, i) => { day(d, `${f}: ${b.t[0]}`); ok(!i || d > b.d[i - 1], `${f}: ${b.t[0]}: dates in order`); });
  ok(!g.rahas?.k || scenes.has(g.rahas.k), `${f}: no drawing called ${g.rahas?.k}`);
  // sources: each number on the page has one, and none is listed without being used
  const src = (v, at) => { for (const k in v || {}) { const x = v[k]; if (['r', 'pujar', 'festr', 'tr'].includes(k) && Array.isArray(x) && x.every(str)) x.forEach(r => { used.add(r); ok(g.refs[r], `${at}: no source called ${r}`); }); else if (x && typeof x === 'object' && k !== 'refs') src(x, at); } };
  src(g, f); list.events.filter(e => e.t === t.id).forEach(e => src(e, `event ${e.n[0]}`));
  for (const r in g.refs) { const [n, u, k] = g.refs[r]; ok(used.has(r), `${f}: source ${r} is never used`); ok(/^https:\/\//.test(u), `${f}: source ${r} needs an https link`); ok(n && type.has(k), `${f}: source ${r} has unknown type ${k}`); }
  const need = (v, at) => v.forEach((s, i) => ok(s.r?.length, `${f}: ${at} ${i + 1} has no source`));
  need(g.facts, 'fact'); need(g.year || [], 'festival of the year'); need(g.special, 'special'); need(g.stories || [], 'story'); need(g.checks || [], 'check');
  for (const s of g.stories || []) { ok(['legend', 'history'].includes(s.g) && ['trad', 'rec', 'diff'].includes(s.k), `${f}: story ${s.t[0]} needs g legend|history and k trad|rec|diff`); (s.go || []).forEach(i => ok(ids.has(i), `${f}: story links to ${i}`)); }
  for (const l of g.links || []) { ok(l.c ? circ.has(l.c) : l.p?.length, `${f}: connected group ${l.id}`); (l.p || []).forEach(p => ok(ids.has(p[0]), `${f}: connected temple ${p[0]}`)); }
  // a walk is drawn on the plan along its path, or it is a list, the order of worship, with a source
  for (const s of g.walk?.s || []) ok(g.walk.path ? g.walk.path[s.i] && plan?.b && (!s.b || plan.b[s.b] || s.b === 'tank') : s.r?.length || g.walk.r?.length, `${f}: walk stop ${s.n[0]}`);
  const line = g.reach.rail.line; if (line === 'main') ok(list.rail.line.some(s => s[4] === t.id || t.stn[0].startsWith(s[0])), `${f}: its station is not on the main line`); else for (const s of line || []) ok(!s[4] || ids.has(s[4]), `${f}: line stop ${s[0]}`);
  // the photos of the first guide are there from the start, those of the others once the guide has been opened
  (function img(v) { for (const k in v || {}) if (v[k] && typeof v[k] === 'object') { if (v[k].src && v[k].w) { if (t.id === 'chidambaram') files.push(v[k].src); pic(v[k], f); } img(v[k]); } })(g);
  const told = new Set([...(g.links || []).flatMap(l => (l.p || []).map(p => p[0])), ...(g.stories || []).flatMap(s => s.go)]); list.temples.forEach(o => { if (!o.guide && told.has(o.id)) (ties[o.id] ??= []).push(t.id); });
}
// which full guides mention a temple with a short entry: its page loads only those
ok(JSON.stringify(Object.entries(list.ties).sort()) === JSON.stringify(Object.entries(ties).sort()), `temples.json: "ties" should be ${JSON.stringify(ties)}`);
// the large photo of a short entry is kept once it has been seen; the small ones are kept from the start
list.temples.forEach(t => t.img && files.push(`photos/s/${t.id}.webp`));
readdirSync(D + 'fonts').filter(f => f.endsWith('.woff2')).forEach(f => files.push('fonts/' + f));
for (const f of files) ok(sw.includes(`'${f}'`), `sw.js: add ${f} to FILES, or it will not open offline`);
for (const [, f] of sw.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([\w./-]+\.\w+)'/g)) ok(existsSync(D + f), `sw.js lists ${f}, which is not there`);

console.log(bad.length ? bad.map(m => '  ' + m).join('\n') + `\n${bad.length} to fix` : `All good: ${list.temples.length} temples, ${files.filter(f => /^data\/(?!temples|map)/.test(f) && !f.includes('-plan')).length} full guide(s), ${list.circuits.length} circuits, ${list.events.length} festival dates.`);
process.exit(bad.length ? 1 : 0);
