# Kovil Thunai (கோயில் துணை)

A free Tamil and English guide to the temples of Tamil Nadu, for the owner's own use first.
It grows area by area. Chidambaram has the first full guide; the other temples are short entries.

This folder is a complete website. It has **nothing to do with Code Blue Companion**: do not bump that app's
version for changes here, and do not publish this folder on cbc.pediaos.com. That app's offline worker covers the
whole site and would get in the way. Its proper home is its own repository, as was done for the ER app.

Plain HTML, CSS and JavaScript. No build step, no libraries, no accounts, no tracking.

## What is where
| File | Holds |
|---|---|
| `index.html` | The app. No temple is written into it. |
| `data/temples.json` | Every temple's short entry, the areas, circuits, start towns and festival dates |
| `data/<id>.json` | One full guide |
| `data/<id>-plan.json` | Its drawings to scale: temple plan and town map, in metres from the temple's centre |
| `data/map.json` | The state map |
| `sw.js` | Offline copy. `FILES` lists what is kept |
| `tools/check.mjs`, `tools/test.cjs` | The checks |

## Adding or changing a temple
1. **Short entry**: one line in `temples.json`. `n` name, `m` name on the map, `s` one sentence, `d` deity, `a` area,
   `ll` latitude and longitude, `stn` nearest main station and km, `wiki` exact article title, `rk` which name wins
   when the map is crowded, `k` other spellings people type.
2. **Full guide**: copy `data/chidambaram.json`, change `id`, and set `"guide": true` on its line in `temples.json`.
   Leave out any part the temple does not need (`acts`, `verse`, `rahas`, `walk`, `stories`, `links`, `trips`,
   `checks`, `plan`): that section then simply does not appear.
3. Festival dates go in `events` in `temples.json`, in date order.
4. Add new files to `FILES` in `sw.js`, and raise the number in `CACHE` there with **every** change to any file.
   That number is what sends the update to phones.
5. Run `node tools/check.mjs`, then `node tools/test.cjs`. Look at the page on a phone width in both languages.

Shapes used throughout: text is always `["English", "தமிழ்"]`; `r` lists source keys; `m` lists links to watch or read.
A story has `g` legend or history, and `k`: `trad` tradition, `rec` on record, `diff` accounts differ.

## Rules for the content
- **Every fact has a source.** Prefer government pages, court records, museums, scholars and inscriptions, then
  newspapers. Mark a blog as a blog. If only a weak source has it, leave it out or say who says it.
- **Legend is told as legend**, respectfully. History is told as history. Where accounts differ, say so.
- Popular claims that measurements or records do not support go under "Is it true?", without mockery.
- On disputes over who runs a temple, give only what a court ordered and when. Take no side.
- **Crisp**: one to three short sentences an item. Both languages must carry the same facts.
- Quote a Tamil text only after checking it against a reliable edition.
- Timings, trains and dates go stale. Update `checked`, and say in `srcnote` how the sources were read.
- Photos: his own, public domain, or Creative Commons with name, licence and link. Follow the temple's own rules on
  photography; the sanctum and the Rahasyam are never shown.

## Still to do for Chidambaram
- The sources were read through web search summaries, not opened page by page. Open them and correct the guide.
- The videos were chosen by title and channel, not watched.
- The Tamil needs a native reader's proofreading.
- Festival dates from 2027 on were worked out from the star and moon positions. Replace them with the temple's own
  dates when they are announced.

## Next areas, in this order
Rest of Chidambaram and Sirkazhi, Kumbakonam and Thanjavur, Tiruchirappalli, Chennai with Kanchipuram and
Tiruvannamalai, Madurai with Palani, Rameswaram and the far south, Coimbatore.

## Credits that must stay
- Map data © OpenStreetMap contributors and Overture Maps Foundation, under the Open Database License. The files made
  from it (`data/map.json`, `data/*-plan.json`) are offered under the same licence. Coastline: Natural Earth, public domain.
- Fonts: Anek Tamil and Tiro Tamil, SIL Open Font License (`fonts/OFL.txt`).
- `photos/nataraja.webp` (object 39328) and `photos/sambandar.jpg` (object 75960): The Metropolitan Museum of Art, public domain.
