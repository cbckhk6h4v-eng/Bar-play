# Bar-play

Bar Play and Bar Play Manager, hosted on GitHub Pages.

- Bartender app: `index.html` (opens on `#bar`, red shaker Home Screen icon)
- Manager app: `manager.html` (opens on `#manager`, dark MGR shaker icon)

On iPhone, open a link in Safari, tap Share, then **Add to Home Screen**.

## Drink specs (`data.js`)

Where the house menu and the spec book had a drink of the same name, there is one
entry: it keeps the house id (`h-…`) and section, and holds the spec-book spec (`page`
is the book page). `DRINK_MOVED` maps each retired spec-book id to that entry, so old
links, menus, prices and quiz scores still work.

Entries marked `"from":"cheat"` come from the cocktail and mocktail cheat sheets, where 1 is a 25ml shot. Only drinks the
app did not already have were added.

`ingredients.js` is the one table of ingredients: strength, allergens, the names the 86 list matches and the
names used for prices. Add a new ingredient there first.

`search.js` is the drink search used everywhere (other names, common misspellings and small typos).
`start.js` holds **Pick your menu** (`#pickmenu`), for a phone that is not on a team, and the backup file in
**More › Settings**.

## Finding your way around (`home.js`, `home.css`, `shell.js`)

- **Home** (`#home`) opens first in both apps: tonight's menu, checklist, drill and drink of the day for
  bartenders; the 86 list, checklist, staff and a four-step set-up list for managers.
- **Bottom bar**: Home, Specs, Practice, Shift, More in Bar Play; Home, Team, Menu, Shift, More in Bar Play
  Manager. Each opens a page listing everything in that section (`#s-specs` and so on). Wide screens also show
  a row of tabs. To place a new tab, add it to `SECTIONS` in `shell.js`, and give it a name and icon in `PAGES`.
- **Search** (the magnifier) finds drinks and pages from any screen.
- **Back** at the top left names where it goes and returns to the same place in the list.
- Light, dark or auto is in **More › Settings**.

## iPhone and Android (`platform.css`, `platform.js`, `boot.js`)

One set of pages, finished two ways. `boot.js` marks the page as `data-os="ios"`, `"android"` or `"web"`, and
`platform.css` (loaded last) holds the differences: font, touch size, corners, bottom bar, back button, dialogs,
sheets and messages. The table is in `brand.html`. Add `?os=ios` or `?os=android` to a link to preview either one.

- **Text sizes are in rem**, so they follow the phone's text size setting. Write new sizes the same way, never in px.
- **Touch targets** use `min-height:var(--tap)`: 44px on iPhone, 48px on Android.
- **Back**: the link at the top and the phone's own Back are the same step (`follow` in `shell.js`).
- **Questions** use `await BPAsk('…', {ok: 'Remove', bad: true})`, never `confirm()`. Anything that opens over the page
  calls `BPOver(close)`, so Android's Back closes it first.
- The headline font is in `fonts/`, so nothing loads from Google.

## Feature tour

`tour.js` walks a new user through every feature with a spotlight on each one:
34 steps in Bar Play, 27 in Bar Play Manager. The first visit on a phone offers
it once. After that anyone can replay it from the **?** button at the top, from
**More › Settings › Take the tour**, or with a link ending in `#tour`
(for example `manager.html#tour`). When a tab is added, add a step to `STEPS`.

## First week, service skills, alcohol-free and checklists (`floor.css`)

- **First week** (`starter.js`; `#starter`, `#starters` for managers): five shifts covering 16 house
  specs (easiest builds first, four a day), techniques and service, then 11 practical checks and a
  manager sign-off. Specs tick off at 80% in any quiz. Managers choose the drinks and sign off in
  Team › New starters; on a phone with no team, the manager signs on the starter's phone.
- **Service skills** (`service.js`, `service-data.js`; `#service`): upselling, recommending and
  complaints. Six guest situations a round, plus "match the drink" questions made from the current
  menu, then one to say out loud. The pass mark is 80%. Upselling teaches eight named techniques (`tech` in
  the data); each situation practises one of them, and a round mixes six different ones.
- **Alcohol-free** (`zero.js`, `zero-data.js`; `#zero`, both apps): 12 suggested specs written for this
  app, how to serve them and a ten-question quiz. They show as **Suggested** until a manager marks
  them as checked. A drink is only ever listed as alcohol-free by hand (`zero-data.js`, or the tick box
  on a venue spec), never guessed from its ingredients.
- **Checklists** (`checklists.js`; `#checklists`, both apps): opening and closing jobs with who ticked
  what and when. Managers edit the lists and see the last seven days. The day rolls over at 5am.

If your Supabase project was set up before this, run `supabase/schema.sql` again (it is safe to
re-run). It adds the `shared` rule that lets staff tick checklists; without it their ticks do not sync.

## Courses (`courses.js`, `courses-data.js`)

**Practice › Courses** in Bar Play prepares bartenders for three qualifications:
the personal licence (APLH), City & Guilds 7106 Professional Bartending and
Spirits Level 1. Each course has short lessons, ten-question practice rounds with
spaced repetition, a timed mock exam in the real format (40 questions, 28 to pass,
60 minutes for the APLH; 30 questions, 21 to pass, 45 minutes for Spirits), a
readiness score and a printable certificate. City & Guilds 7106 adds a timed mock
practical that a manager or colleague ticks off on the bartender's phone, and a
free-pour check from the pour log. A first visit asks what the person is working
towards and suggests a plan.

Bar Play Manager has **Team › Courses**: each bartender's readiness, best mock and
practical result (once team sync is on).

All lessons and questions live in `courses-data.js`, apart from the code. Write
questions fresh from the public syllabus, never copied from a provider, and review
each course against the current specification once a year. Bar Play is
independent prep and is not endorsed by any awarding body.

**Plans:** `window.BarPlan` in `courses.js` decides what the free plan holds (one
mock per course; Pro gets unlimited mocks and the certificate). `ENFORCE` is
`false`, so everything is open and nothing is charged. Staff on a venue team always
count as Pro.

## Tonight, shift mode, guides and roll-out (`tonight.js`, `guides.js`, `setup.js`, `extras.css`)

- **Tonight's menu** (`#tonight`, first in Specs; Menu › Tonight for managers): the current
  menu with prices from Costing, specials first, 86'd drinks crossed out and drinks that use an
  86'd ingredient flagged. Managers 86 a drink with one tap (it lands in the shift sheet's 86 list).
- **Shift mode** (`#shiftmode`, first in Shift): full screen, dark, big buttons for wet hands,
  and the screen stays on. Tonight's specs in large type, batch maths (serves, dilution, bottles;
  citrus, egg and fizz are listed as "add per serve"), syrup and juice maths, and the 86 list.
- **Technique guides** (`#guides`, `#guide-<id>`): drawn, animated step-by-step guides for shake,
  double strain, dry shake, stir, build, muddle and churn, layering and garnishes. Linked from each
  technique card, each drink page ("How to make it") and shift mode. Animations stop when the phone
  asks for reduced motion.
  Steps change only after a whole movement. The words are in `guides.js`. The drawing parts and
  **Shake and strain** are in `guide-shake.js`, the other seven guides in `guide-art.js`.
- **Spaced repetition from every quiz**: a drink scored under 80% in any quiz goes back into
  tomorrow's daily drill, and the drill page lists each person's trouble drinks.
- **Install**: Settings › Install shows the Install button (Android, desktop) or the Safari steps
  (iPhone), and whether the offline copy is saved. iPhone splash screens are in `icons/splash/`;
  the manifests have Home Screen shortcuts and a maskable icon.
- **Team sync from the app**: Bar Play Manager › Settings › Team sync takes the Supabase URL and
  publishable key, checks the key, anonymous sign-ins and the schema, and switches sync on for that
  phone. Invite links then carry the project (`?join=CODE&sb=<project>&sk=<key>`), so staff phones
  switch on and join in one tap. A link never replaces a project a phone already has. Paste the two
  lines it shows into `config.js` to make it permanent for everyone.
- **Feedback** (`#report` in both apps, Team › Feedback for managers): staff send problems, wrong
  specs and ideas with the screen they were on. **Trial mode** adds a Feedback button to every screen
  of the bartender app for a test shift. See `TESTING.md` for the trial plan. Stored at
  `feedback/<person>` (`own` rule) and `feedbackstatus/main` (team). If your Supabase project was set
  up before this, run `supabase/schema.sql` again (it is safe to re-run) to add the feedback rule.

## App Store and Google Play (when you are ready to charge)

The apps already install from the browser with no store. To list them in the stores:

- **Google Play**: wrap the site with PWABuilder (pwabuilder.com, free) as a Trusted Web Activity.
  Needs a Google Play developer account ($25 one-off) and a Digital Asset Links file in this repo.
- **App Store**: wrap it with Capacitor (recommended for both stores) or PWABuilder's iOS package and build it on a Mac with Xcode.
  Needs the Apple Developer Program ($99 a year). Apple expects app-like features beyond a website;
  offline mode, Home Screen shortcuts and notifications help.
- Payments inside store apps go through Apple or Google billing, so decide the price plan first
  (`window.BarPlan` in `courses.js`).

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

### Private recipes (`recipes.js`)

While `data.js` is in the site, anyone with the link can read the recipes. A manager's phone on the team copies
them to the private database (`recipes/pack`), which only phones on the team can read. To lock the app:

1. Check **Settings > Recipes** on a manager's phone says the team has a private copy, and tap **Save a copy**.
2. Delete `data.js`, its `<script>` tag in both pages and its line in `sw.js`, and bump `VERSION` there.

Phones that have not joined then see only the join screen. After that, change recipes by loading an edited
recipes file in **Settings > Recipes**. Older versions of `data.js` stay in this repository's history, so they
are only private if the repository is.

### Keeping it secure

- Only the **publishable (anon)** key goes in `config.js`. Never paste the
  **secret / service_role** key anywhere in this repo: it skips every rule.
- **Authentication > Sign In / Providers > Email**: set the minimum password length
  to 10 or more, and keep **Confirm email** on once you are set up.
- **Authentication > Rate Limits**: keep the anonymous sign-in limit low (the default
  30 an hour is fine). Each anonymous account gets 10 wrong invite codes an hour.
- Staff codes are 8 characters; manager codes are 12 and only work for someone
  signed in with an email. Tap **Make new codes** when someone leaves, and remove
  them from the team list.
- Turn on two-factor sign-in for your GitHub and Supabase accounts.
- The pages carry a Content-Security-Policy: scripts only load from this site, and
  data only goes to `*.supabase.co`. Keep new code in `.js` files (no inline
  `<script>` or `onclick=`), or the policy will block it.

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
- `shared`: like `own`, but everyone on the team can read it (`checks`)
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

## Coach training features

`coach.js` (with `coach.css`) adds these to Bar Play, without changing `app.js` or `team.js`. `shell.js` puts them in the bottom bar: drill, rush hour and pour log under Practice, shift and bar calls under Shift.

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
