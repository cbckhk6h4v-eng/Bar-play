# Bar-play

Bar Play and Bar Play Manager, hosted on GitHub Pages.

- Bartender app: `index.html` (opens on `#bar`, red shaker Home Screen icon)
- Manager app: `manager.html` (opens on `#manager`, dark MGR shaker icon)

On iPhone, open a link in Safari, tap Share, then **Add to Home Screen**.

## Offline mode

`sw.js` saves the apps, specs and photos on the phone on the first visit, so they
open behind the bar with no signal. Team changes made offline wait on the phone
and sync when the signal comes back.

## Team sync (Supabase)

With `config.js` empty, each phone saves to itself only. To share staff scores,
the menu, prices and sign-offs between phones:

1. Make a free project at [supabase.com](https://supabase.com).
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and press **Run**.
3. **Authentication > Sign In / Providers**: switch on **Allow anonymous sign-ins**
   (staff join with an invite code, no email needed). Optionally switch off
   **Confirm email** so managers can start straight away.
4. **Authentication > URL Configuration**: set **Site URL** to
   `https://cbckhk6h4v-eng.github.io/Bar-play/`.
5. **Project Settings > API Keys**: copy the project URL and the publishable
   (anon) key into `config.js`. Both are safe to publish.

Then the manager opens the manager app, taps **Set up your bar**, and shares the
staff invite code (or link) from the team panel. Staff open the bartender app,
add it to the Home Screen, and join with the code.

### For developers: the store API

`sync.js` gives every page the same calls the claude.ai version uses:

```js
const db = await window.claude.use('db');
db.doc('announcements/abc').set({...});        // saves on the phone, then syncs
db.doc('announcements/abc').get();             // {exists, data()}
db.doc('announcements/abc').delete();
db.collection('announcements').onSnapshot(s => s.docs.map(d => d.data()));
const user = await window.claude.use('user');  // only when on a team
await user.id(); await user.isOwner(); await user.profiles(ids);
window.SpecSync.status();                       // {mode: off|local|connecting|live|syncing|offline, ...}
window.SpecSync.open();                         // the team panel
```

Who may read and write each top-level collection is set in the
`collection_rules` table in `supabase/schema.sql`:

- `team` (default for any new collection): everyone reads, managers write
- `manager`: managers only (`prices`)
- `own`: `<collection>/<user id>` is written by that person and read by them and
  managers (`scores`, `reads`, `pours`, `drills`)
- `data/users/<user id>/...` is always private to that person

When `coach-store.js` is on the page, `sync.js` plugs into `CoachStore.use()`:
team keys (shift sheet, videos, bar calls) sync at `coach/<key>` (everyone reads,
managers write) and personal keys (drill, pours, rush) at
`data/users/<id>/coach-<key>`. Video files kept on the phone are not uploaded.

## Manager tools (`manager-tools.js`)

- **Reports**: who has signed off which drinks, per person or for the whole team, with Export PDF (print sheet, then Save as PDF).
- **Announcements**: post a spec or menu change; staff see it under **News** in the bartender app, tap Got it, and the manager sees who has read it.
- **GP**: best and worst margin drinks against the target GP, with one-tap price suggestions. Uses the prices from Costing.
- **Stock**: order sheet with pars, on-hand counts and order cost, plus a daily prep and garnish list, from expected covers and sales mix.

All their reads and writes go through `team-store.js` (`window.TeamStore`), and that db is the shared team store from `sync.js`, so they sync with everything else. Read receipts (`reads/<person>`) are written by each person; announcements, sign-offs and trainees by managers.

## Wholesale starting prices (`wholesale.js`)

Costing has a **Starting prices from a wholesaler** panel: pick Inn Express, Booker, Bestway or Costco and fill empty bottle prices (or replace them). Each filled price shows its source and date, and stays editable. Inn Express and some Costco prices are real online listings (December 2026); Booker and Bestway hide prices behind a trade login, so theirs are marked as estimates.
