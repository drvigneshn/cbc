# How Kovil Thunai should look and behave

Read this before changing anything a person sees. The rules came out of a walk through every page on 24 December 2026,
at phone, tablet and desktop widths, in both languages. Each one names the page that showed the need for it, as it was then.

## What it is
- **For whom, and when:** a family planning a drive the night before, or someone at a gopuram in the sun with one hand
  free, asking "where shall we go, is it open, what am I looking at?"
- **What it is:** a field guide with a few tools in it. Reverent, sure of its ground, local. Not a directory, not a
  travel site.
- **At its best:** the small, well-made book sold at the temple's own stall, except that it knows the time and the way.

## Rules
| Rule | The page that showed it |
|---|---|
| **Threshold, then calm.** The temple-wall stripe stands at the way in (title bar) and at the end (footer). Never between sections. | Short pages carried three stripes |
| **One thing leads on each screen.** On a temple's page it is the line that says whether it is open. | Short pages gave four facts the same weight, and no hours |
| **Photos carry the mood, colour carries meaning.** A photo runs to the edge and has no frame, tint or shadow. | Every short page set its photo in a yellow slab |
| **Turmeric means "the full guide" or "a festival".** Not decoration. | 57 short pages looked as grand as the one full guide |
| **Two equal scripts.** Tamil is not a translation squeezed into English boxes. Check it first: it is longer and taller. | `#vaitheeswaran` broke its own name in the middle of a word |
| **Answer first.** What was asked for stands before what we have to tell. | First page on a phone: a map and seven circuits stood above the search box |
| **Sources are footnotes.** Always there, never loud. A number stays on the line of the word it proves. | The guide left source numbers alone on a line |
| **One of each.** One chip, one button, one tag. | The full guide had six styles of nearly the same button |
| **Say what helps the person act.** Do not explain how the app works. | The first page explained what a full guide is |
| **One place, one question.** Today says what to do now, the map says where, the list says which, the diary says where I have been. On a phone each has the whole screen. | The first page on a phone held all three: the first temple of the list began at 852 px, below the screen |
| **What the thumb needs stands at the bottom.** On a phone the bar there holds the places of the app, and on a temple's page what to do there: the way, a call, the diary. | Directions and Call scrolled away with the top of `#srirangam`, and stood near the top, where one hand does not reach |
| **Read it where you need it.** A full guide has three parts: what helps at home, what helps on the spot, and what is good to read any time. One of them is open. | On a phone `#chidambaram` was 21 screens long, with the plan of the temple on the tenth |
| **What a person writes is theirs.** It stays on the device, and the app says so in plain words. A press that would lose it asks to be repeated. | The diary: one careless Escape would have thrown away a page of notes |
| **Two columns as soon as they fit.** | The full guide on a tablet held upright was the phone's page, stretched: the plan alone was 990 px tall |
| **Say how sure we are.** Where sources differ, show the part they share and offer the rest. | Opening hours: for 49 of the 61 temples the sources differ |
| **Not everyone can stand out.** On the map of the whole state only Chidambaram is drawn large. The other full guides are from five times closer, or inside a circuit where at most half of the temples have one. | `#map` with 16 full guides: their large towers were one red lump in the corner, and their names lay on it |
| **The answer fits the first screen.** Name, open or not, the way there, then the rest. The photo takes the height that this leaves. | On a small phone in Tamil "open or not" lay below the first screen for 54 of the 58 temples |

## Colour
Tokens at the top of `index.html`; dark values beside them. Use the token, not the value.

| Token | Means |
|---|---|
| `--wall` red, `--white` | the temple wall: title bar, the main button, the chosen chip, the big festival dates |
| `--gold` with `--ongold` | turmeric: the full guide, a festival, a puja, a stop with a temple, the place you are looking at on a map |
| `--link` teal | anything that takes you somewhere |
| `--leaf` green | open. Nothing else is green |
| `--sea`, `--water` | water on maps and plans, the temple tank |
| `--soft` | a quiet ground: every other section, a chip, a list picture that is missing |

Never by colour alone. Open is a full dot, closed a ring, uncertain a half dot. The chosen chip also says so to a screen
reader.

## Type
Seven steps, in rem, so that the reader's own text size counts. `--t3` (17 px) is the text.

| Step | Use |
|---|---|
| `--t1` 13.6 px | photo credits, tags, the kind of a source |
| `--t2` 15 px | the second line of a list row, notes, labels |
| `--t3` 17 px | text, names in a list |
| `--t4` 19 px | the first sentence of a page |
| `--t5` 24 px | open or closed, headings inside a section |
| `--t6` 28 to 40 px | section headings |
| `--t7` 32 to 52 px | the name of the page |

- Anek Tamil for both scripts. Tiro Tamil only for verse.
- Tamil is set at 97% with taller lines (`html[lang=ta]`), so that both languages look the same size.
- A temple's name never breaks inside a word, and a long one steps down until it takes three lines. `fitted()` measures
  it, `.nm` sets the size: 24 px at the least on a phone of 360 px.
- The card on the map holds to the same rule: there the name steps down first (15 px at the least), then the picture.
- No word of a guide is cut at 320 px. The mark of a story goes under its title, and a distance bar under the name of its
  town, where there is no room beside them.
- Names drawn on maps and plans stay in px. They belong to the drawing. A name that must cover another temple's sign takes
  the side where it covers least of it. Beside its pin a name may stand a little higher or lower; above or below it, it
  slides in from the edge of the map. A long one that finds no room in one line is tried in two. It keeps off the red route
  lines where another place is free, unless a temple would lose its name by that.
- The letters on a town map and a temple plan are 14 px, 12 at the least on the narrowest phones. A name that would run over
  the edge moves in: `hold()` does both. `tools/tests/maps.cjs` finds a name that is cut, or lies on another or on a dot.
- A hill on a town map lies under everything else, in a few faint steps of the colour of the buildings, without lines or
  figures: enough to see why the streets bend, and where the steps go up. On the plan of Palani it is the same. There the
  winch, the rope car and the elephant path are quiet lines, and only the walk has a colour.
- A Tamil ending stays on the line of its number, as in 14-ஆவது, and so does a unit, as in 1.5 km: `tie()` sees to it.
  A long word that would be cut in the narrow column of `.facts` is written another way.
- A line of verse that has to wrap goes on a little further in, so that the poem's own lines can still be counted.

## Space, corners, depth
- Space: `--s1` 4, `--s2` 8, `--s3` 12, `--s4` 18 (the page's side margin), `--s5` 28, `--s6` 48 px (between sections).
- Corners: `--r` 8 px, `--rs` 4 px for small things, round for dots and the ends of the day bar. Nothing else.
- A shadow only on what floats: the map's buttons and card, the source note. A thing has a border, or a ground, or a
  shadow. Never two of them.

## Parts
One of each. Before adding a look, use one of these.

| Part | Use |
|---|---|
| `.btn` | what to do next. One filled button on a screen, the others `.line` |
| `.chip` | a choice (`aria-pressed`) or a jump. Its ground comes from `--chip`, so it sits right on white, tint or turmeric |
| `.tag` | a few words that are not a button |
| `.more` | a link out, with its icon |
| `.bar`, `.nav` | the places of the app: on a phone in the bar at the bottom, from 740 px in the title bar. The same words, the same order |
| `.bar.do`, `.btns.wide` | what to do at a temple: on a phone in the bar, from 740 px under the name. The main one is a `.btn`, the others are `.tab`, a drawing over a word |
| `.row` in `.list` | one temple, everywhere the same. `.row` alone is a temple; the loading rows are `.skr` |
| `.facts` | name and value, one to a line. With `.week` the names are the days of the week, and today carries a `.tag` |
| `.state`, `.inw`, `.day`, `.why` | the hours: open or not, the hours in words, the day drawn, the sources |
| `.shot` | a photo with its credit |
| `.ref` | the number of a source |
| `.sheet` | the one form of the app: from the bottom on a phone, in the middle from 740 px. Save and Cancel stay in reach |
| `.pics` | a person's own photos, in rows of one height, each in its own shape. `.zoom` shows one on the whole screen |
| `.been` | "Visited", "You were here": quiet, never a badge |
| `.x` | a small button that is only a drawing: close, take out, change |
| `.rail` | places in order, on the train line or a trip: the name, then the distance at the end of the line, as in `.row` |

## Pages
One breakpoint, **740 px**: below it one column, from it two, so that the smallest tablet held upright gets two.
(360, 390, 480 and 1100 px only tune small things.)

**Places.** Today is where the app opens. Every place keeps its own scroll position; pressed again, it goes to its top.
"Back" on a temple's page names the place it goes to.
- **Today:** the festival of the day on turmeric (of several, the one that began last; of those that begin together, the
  greater one, then the one of the better-known temple; on other days the next one), the date with the day's planet and its
  temple, where from, five temples (the open ones within 50 km first), the next four festivals, a story that changes every
  day.
- **Map:** on a phone it fills the screen between the title and the bar, and one finger moves it. A circuit brings a card
  with its name, its list and its route. A temple that is tapped brings its own card in the same spot.
- **List:** how many are open, search, where from and which month, the circuits, then the list. While something is typed
  the circuits step aside. A circuit's own words sit above its list: nothing above the finger moves when it is chosen.
- **Diary:** the count, "Add a visit", the visits with the newest first, the circuits begun and how far, where it is kept,
  the copy. The visits use the festival list (`.cal`).
- From 740 px map and list are one place, "Temples": words and list on the left, circuits and map on the right, and the
  map stays. There one finger scrolls the page, until the reader zooms in. A search or a circuit holds in both.

**A temple's page.** On a phone the way back stands in the title bar, in place of the app's name, and the actions stand in
the bar at the bottom. From 740 px both stand with the name of the temple.

**Short page.** Phone: photo, name, open or not, the day, one sentence, facts, what it belongs to, sources, nearby. From
740 px the photo and the facts take the right half. No photo: the map stands in its place.

**Full guide.** The picture, then the turmeric with the name, open or not, what it is. Then the three parts, which stay in
sight:
- **Before you go:** at a glance, when to go, getting there, trips from here.
- **At the temple:** the walk, what makes it special, and what belongs to one temple alone: the bronze that is read by
  touch, the curtain.
- **Stories:** the verse, legend and history, connected temples, "Is it true?", the sources.

A part opens at its top, or where it was left; pressed again, it goes to its top. "Back" leaves the guide, however many
parts were opened. The jumps to the sections of a part scroll away on a phone; from 740 px they stand beside the parts, and
the one in view is marked, and none while the reader is above the first. White and tint take turns; red, turmeric and black grounds are for the verse, the bronze and the
curtain, or the drawing that stands in its place, only. The bronze of Chidambaram rises behind the name without a frame; other guides show a photo there.

A guide shows only what it has: no plan, no verse, no drawing is ever hinted at. A walk without a plan is a numbered
list, the order of worship. A drawing that changes at a press tells one story, needs no words inside it, and stays in
the colours above. Its last picture also tells the story standing still, for those who have asked for less motion. A
single trip fills the width of a phone; two or more slide, with the edge of the next in sight.

## States
Every page has all of these, and `tools/tests/floor.cjs` looks at them.
- **Loading:** the words that need no data at once, then grey rows of the size of the real ones. Nothing jumps
  (layout shift under 0.1).
- **Could not load:** what happened, and "Try again".
- **Nothing found:** what to try, and "Clear search".
- **No photo saved, no signal:** the photo is left out, credit and all.
- **Nothing written yet:** what the diary is for, and "Add a visit".
- **Cannot keep a diary here** (a private window, a page inside another page): the diary says so, the rest works.
- **Can keep it, but not save a copy** (a preview inside another page): it says so and offers no copy.
- **Cannot be used now:** "Back" at the first stop is dimmed and says so; it is not hidden.
- **A long row:** the edge that has more fades.

## Reach
- Touch targets are 44 px; links inside a line of text at least 24 px.
- Text at twice the size: nothing cut off, nothing wider than the screen, nothing on top of anything else, no word cut in
  two. What stands beside a name (a distance, a tag, a small picture) goes under it or steps aside when a line holds few
  words: `flex-wrap` first, `@container` in rem where that is not enough. The stories showed the need: in Tamil, at twice
  the size, a title stood two letters wide beside its tag.
- The focus is always seen, and never lost: a new page puts it on the name, "back" on the row that was opened, a closed
  note on the number that opened it.
- Motion only where it shows something: the path of a circuit, the curtain, the flight of the map. Off when the phone
  asks for less.

## Undoing a larger change
The places, the bar at the bottom, the three parts of a guide and the diary came a day later, each as one commit marked
`(L3)`. They build on each other: undo the newest first.

Five changes made on the day this was written moved whole parts of a page: one chip, the first page, the short page, the
tablet columns, and the answer on the first screen. Each is one commit, marked `(L2)`, that `git revert` undoes by itself,
with its lines in this file. The last one builds on the short page: to undo the short page, undo that one first.
Raise `CACHE` in `sw.js` afterwards.

## Checks
`node tools/check.mjs` also reads the styles: a type size, a corner or a breakpoint that is not on the lists above is an
error. `node tools/test.cjs` runs the rest in about three minutes. Then look at the page yourself, in Tamil, on a phone.
