# Bar-play

Bar Play and Bar Play Manager, hosted on GitHub Pages.

- Bartender app: `index.html` (opens on `#bar`, red shaker Home Screen icon)
- Manager app: `manager.html` (opens on `#manager`, dark MGR shaker icon)

On iPhone, open a link in Safari, tap Share, then **Add to Home Screen**.

Outside claude.ai there is no shared team database, so `local-db.js` saves the
venue menu, settings, prices, sign-offs and each person's own data on that
phone only. Staff scores do not reach the manager app from here.

## Manager tools (`manager-tools.js`)

- **Reports**: who has signed off which drinks, per person or for the whole team, with Export PDF (print sheet, then Save as PDF).
- **Announcements**: post a spec or menu change; staff see it under **News** in the bartender app, tap Got it, and the manager sees who has read it.
- **GP**: best and worst margin drinks against the target GP, with one-tap price suggestions. Uses the prices from Costing.
- **Stock**: order sheet with pars, on-hand counts and order cost, plus a daily prep and garnish list, from expected covers and sales mix.

All their reads and writes go through `team-store.js` (`window.TeamStore`), so a shared sync layer only needs to replace that file (or the db it uses).

## Wholesale starting prices (`wholesale.js`)

Costing has a **Starting prices from a wholesaler** panel: pick Inn Express, Booker, Bestway or Costco and fill empty bottle prices (or replace them). Each filled price shows its source and date, and stays editable. Inn Express and some Costco prices are real online listings (December 2026); Booker and Bestway hide prices behind a trade login, so theirs are marked as estimates.

## Coach training features

`coach.js` (with `coach.css`) adds these to Bar Play, without changing `app.js` or `team.js`. `shell.js` puts them in the bottom bar: drill and rush hour under Practice, pour log under Pour, shift and bar calls under Shift.

- **Daily drill** (`#drill`): a 5-minute session on the menu with spaced repetition
  (misses come back tomorrow, known drinks after 2, 4, 7, 14 and 30 days), a day streak,
  and a button that adds a repeating daily reminder to the phone's calendar.
- **Rush hour** (`#rush`): tickets keep printing on a timer; call the
  glass, ice, method and ingredients and send each before it expires. Three levels.
- **Pour log** (`#pours`): log test pours against the jigger and track
  the miss, the lean (over or under) and the trend.
- **Shift cheat sheet** (`#shift`, both apps): this week's specials, 86'd items (flagged on
  the drink page), prep and batch list, and team notes.
- **Bar calls** (`#calls`, both apps): 86, 85, 50 and the other calls behind the bar, with
  regional and venue differences flagged. Managers can add house calls.
- **Video clips**: a slot on every technique card, every drink page and each signature serve
  (Techniques page). Paste a YouTube, Vimeo or Google Drive link, a path to a clip in this
  repo (for example `videos/shake.mp4`), or film one on the phone.

All of it reads and writes through `CoachStore` in `coach-store.js`, which saves to
localStorage today. To share it between phones, give it a backend with
`CoachStore.use({read, write})` and call `CoachStore.receive(key, value)` on remote changes;
each key is marked `team` or `me` there. Clips filmed on a phone sit in IndexedDB on that phone.
