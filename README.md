# Bar-play

Spec coach team apps, hosted on GitHub Pages.

- Bartender app: `index.html` (opens on `#bar`, red shaker Home Screen icon)
- Manager app: `manager.html` (opens on `#manager`, dark MGR shaker icon)

On iPhone, open a link in Safari, tap Share, then **Add to Home Screen**.

Outside claude.ai there is no shared team database, so `local-db.js` saves the
venue menu, settings, prices, sign-offs and each person's own data on that
phone only. Staff scores do not reach the manager app from here.

## Coach training features

`coach.js` (with `coach.css`) adds to the bartender app, without changing `app.js` or `team.js`:

- **Daily drill** (`#drill`): a 5-minute session on the menu with spaced repetition
  (misses come back tomorrow, known drinks after 2, 4, 7, 14 and 30 days), a day streak,
  and a button that adds a repeating daily reminder to the phone's calendar.
- **Rush hour** (`#rush`, linked from Practice): tickets keep printing on a timer; call the
  glass, ice, method and ingredients and send each before it expires. Three levels.
- **Pour log** (`#pours`, linked from Free pour): log test pours against the jigger and track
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
