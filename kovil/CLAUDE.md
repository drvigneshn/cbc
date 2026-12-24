# Kovil Thunai (கோயில் துணை)

A free Tamil and English guide to the temples of Tamil Nadu, for the owner's own use first.
It grows area by area. Chidambaram has the first full guide; the other temples are short entries.

This folder is a complete website. It has **nothing to do with Code Blue Companion**: do not bump that app's
version for changes here, and do not publish this folder on cbc.pediaos.com. That app's offline worker covers the
whole site and would get in the way. Its proper home is its own repository, as was done for the ER app.

Plain HTML, CSS and JavaScript. No build step, no libraries, no accounts, no tracking.

**Read `DESIGN.md` before changing anything a person sees.**

## What is where
| File | Holds |
|---|---|
| `index.html` | The app. No temple is written into it. Its addresses: `#today`, `#map`, `#list`, `#diary`, `#circuit-<id>`, `#<temple>`, `#<temple>-<part>` and `#<temple>-<section>` (`PARTS`). No element may have one of these as its `id`: the browser would scroll to it |
| `DESIGN.md` | How it should look and behave, and why |
| `data/temples.json` | Every temple's short entry with its opening hours, the areas, circuits, start towns and festival dates |
| `data/<id>.json` | One full guide |
| `data/<id>-plan.json` | Its drawings to scale: temple plan and town map, in metres from the temple's centre |
| `data/map.json` | The state map |
| `sw.js` | Offline copy. `FILES` lists what is kept |
| `tools/check.mjs`, `tools/test.cjs` | The checks |

## Adding or changing a temple
1. **Short entry**: one line in `temples.json`. `n` name, `m` name on the map, `s` one sentence, `d` deity, `a` area,
   `ll` latitude and longitude, `stn` nearest main station and km, `o` the opening hours, `f` the big festivals, `src` the
   sources (all three below), `wiki` the exact article titles `[English, Tamil]` (one string if there is only an English article),
   `img` a photo (see below), `rk` which name wins when the map is crowded, `k` other spellings people type.
2. **Full guide**: copy `data/chidambaram.json`, change `id`, and set `"guide": true` on its line in `temples.json`.
   It needs `puja`, the times of the pujas, and `pujar`, their sources; its hours stay in `temples.json`.
   Leave out any part the temple does not need (`acts`, `verse`, `rahas`, `walk`, `stories`, `links`, `trips`,
   `checks`, `plan`): that section then simply does not appear.
3. Festival dates go in `events` in `temples.json`, in date order.
4. Add new files to `FILES` in `sw.js`, and raise the number in `CACHE` there with **every** change to any file.
   That number is what sends the update to phones.
5. Run `node tools/check.mjs`, then `node tools/test.cjs`. Words after the second run only some parts: `hours`, `floor`
   (loading, double text, focus, names, first screen), `guide`, `phone`. Look at the page on a phone width in both languages.

### The diary
A visitor's own notes and photos. They are kept in the browser (IndexedDB `kovil-thunai`, stores `visits` and `photos`) and
never sent; the shape is written above `const books` in `index.html`. Do not rename the database or change the shape
without a step that carries the old visits over: they exist nowhere else.
**A browser keeps them for one web address only.** If the site moves to another address, everyone who has a diary must
first press "Save a copy" at the old address and then "Bring back a copy" at the new one.

### Opening hours
Every temple has them, the full guides too: `"o": {"h": [[who, address, hours, more], ...], "tel", "x", "vary"}`.
- **One record for each source, with the hours exactly as that source gives them.** Never an average, never a guess.
  `who` is a key of `hours.by` at the top of `temples.json`, which names the source and its kind. `address` is the page read.
- **How to be sure of them.** First the official page: the temple's own site, its page at the HR&CE Department
  (`tid=` in the address), the Archaeological Survey, Incredible India. Then a second source that did not copy the first,
  usually the Dinamalar directory. Private travel sites only when there is nothing better, and marked `blog`.
- `hours` is `06:00-12:30 16:00-21:00` in 24 hours. `more` is only for days or seasons that differ:
  `{"d": {"4": "06:00-21:00"}}` for weekdays (0 Sunday to 6 Saturday), `{"s": ["12-16", "01-14", "05:00-12:30 16:00-20:30"]}`
  for a season from one day to another.
- The app compares the sources by itself. It says **open** only in the hours that all of them give, and "may be closed"
  in the hours that only some give. It shows every source with its own hours, and whether it is official.
- `tel` is the temple office's landline from an official page. `x` is a short note `[en, ta]`, only if needed.
  `vary` is `[from, to]`, dates between which the hours change daily (Srirangam). **Renew those dates every year.**
- When hours are read again, change `hours.checked`, the date shown beside them. If a visit or a call shows that a
  source is wrong, take that record out.

### Festivals and sources of a short entry
- `f` is a list of one to three festivals: `{"n": [en, ta], "m": [3, 4], "x": [en, ta]}`. `m` holds the English months
  (1 to 12) the festival can fall in, in order; December to January is `[12, 1]`. `x` is a short note, only if needed.
  A festival without fixed months, such as Sani Peyarchi, has `x` and no `m`. The "Festival in" menu over the
  list is built from `m`, and so is the count beside each month.
- `src` lists where the entry's facts come from, and the page shows it under "Sources": `"wiki"` stands for the English
  article named in `wiki`; anything else is `[name, https address, type]`, with a type from `TYPE` in `index.html`
  (`gov`, `news`, `press`, `ency`, `blog` ...). A short entry without `src` does not pass the checks.
- A festival's months come from the Tamil month a source names, or from the dates it was held on in recent years.
  They are a guide for planning. The exact date moves every year, so the temple's own calendar decides.

### Photos
- `photos/<id>.webp`, 960 pixels on the longer side, for the temple's page. `photos/s/<id>.webp`, a 152 pixel square, for
  the list. The small ones belong in `FILES`. A phone keeps the big ones after they are first seen.
- The record: `"img": {"src", "w", "h", "alt": [en, ta], "cap": [en, ta] if it needs one, "by", "lic", "u", "crop": 1 if cut}`.
  `by` is the photographer, `lic` the licence, `u` the photo's own page on Wikimedia Commons. The app shows all three.
  A small phone cuts the photo to about half its height and keeps the top, which suits a tower. If something else must
  stay, add `y`, how far down it is, from 1 (top) to 100 (bottom).
- A full guide can also have `view`, the photo beside the facts, and `img` on any item of `special`, `tips`, `stories` and
  the stops of `walk`.
- Only the owner's own photos, CC0, public domain, CC BY and CC BY-SA. Look at the photo and its page before using it.
  A photo under CC BY-SA stays under that licence after it is cut or resized.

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
- Follow the temple's own rules on photography. The sanctum and the Rahasyam are never shown, and no recognisable
  person is the subject of a photo.

## Still to do
- The Wikipedia articles, for the guide and for every short entry, were opened and read in full on 24 December 2026.
  The other sources were read through web search summaries. Open them and correct the texts.
- Opening hours: the HR&CE Department's site refuses automated visits, so its hours were read through web search. Open
  each page and compare. Twelve temples have no official source yet: thillai-kali, ilamaiyakkinar, thirunaraiyur,
  melakadambur, srimushnam, sirkazhi, thiruppunkur, keezhaperumpallam, suriyanar, kanjanur, avudaiyarkoil, kudumiyanmalai.
  A call to the temple office settles them.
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
- Photos from Wikimedia Commons: photographer, licence and link are in each `img` record and shown under the photo.
- `photos/nataraja.webp` (object 39328) and `photos/sambandar.jpg` (object 75960): The Metropolitan Museum of Art, public domain.
