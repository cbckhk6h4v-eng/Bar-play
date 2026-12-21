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
