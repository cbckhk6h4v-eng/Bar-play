/* Spec coach: data access for the manager tools (manager-tools.js).
   Every read and write the new tools make goes through window.TeamStore, so a
   shared sync layer can replace this one file. Today it uses the same db object
   as team.js: Claude's shared database on claude.ai, or local-db.js (this phone's
   localStorage) on GitHub Pages.

   Paths used:
     announcements/{id}     {title, body, drink, at, by}            manager writes
     reads/{personId}       {name, ids: {announcementId: time}}     each person writes their own
     drinksignoffs/{pid}    {drinkId: {at, by}}                     manager writes
     trainees/{id}          {name, start}                           manager writes (people added by hand)
     prices/{ingredient}    {name, cost, size, src, product, at, est, url}  manager writes (wholesale.js fills)
     starters/{personId}    {name, start, checks, done}             manager writes (starter.js)
     checklists/main        {open: [{id, t, g}], close: [...]}       manager writes (checklists.js)
     checks/{personId}      {days: {day: {open, close}}}            each person writes their own, everyone reads
     settings/main          .stock (covers, mix, pars, on hand)    via team.js settings
*/
(() => {
  let dbp = null;
  const db = () => dbp || (dbp = (async () => {
    if (!window.claude?.use) return null;
    try { return await window.claude.use('db'); } catch (e) { return null; }
  })());
  const asMap = s => { const o = {}; s.docs.forEach(x => { o[x.id] = x.data(); }); return o; };
  const watchCol = (col, fn) => {
    let stop = null, dead = false;
    db().then(d => { if (d && !dead) stop = d.collection(col).onSnapshot(s => fn(asMap(s)), () => {}); });
    return () => { dead = true; if (stop) stop(); };
  };
  const put = async (path, v) => { const d = await db(); if (!d) throw new Error('No database'); return d.doc(path).set(v); };
  const del = async path => { const d = await db(); if (d) return d.doc(path).delete(); };

  /* A stable id for whoever is using this phone, for read receipts when there is no sign-in. */
  const deviceId = () => {
    try { let id = localStorage.getItem('spec-device-id'); if (!id) { id = 'dev-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('spec-device-id', id); } return id; }
    catch (e) { return 'dev-anon'; }
  };

  window.TeamStore = {
    deviceId,
    announcements: {
      watch: fn => watchCol('announcements', fn),
      save: (id, a) => put('announcements/' + id, a),
      remove: id => del('announcements/' + id)
    },
    reads: {
      watch: fn => watchCol('reads', fn),
      save: (personId, r) => put('reads/' + personId, r)
    },
    drinkSignoffs: {
      watch: fn => watchCol('drinksignoffs', fn),
      save: (personId, map) => put('drinksignoffs/' + personId, map)
    },
    /* Bottle prices (ex VAT). team.js also writes these when a price is typed in Costing. */
    prices: {
      save: (key, p) => put('prices/' + key, p)
    },
    trainees: {
      watch: fn => watchCol('trainees', fn),
      save: (id, t) => put('trainees/' + id, t),
      remove: id => del('trainees/' + id)
    },
    starters: {
      watch: fn => watchCol('starters', fn),
      save: (personId, r) => put('starters/' + personId, r),
      remove: personId => del('starters/' + personId)
    },
    checklists: {
      watch: fn => watchCol('checklists', m => fn(m.main || null)),
      save: v => put('checklists/main', v)
    },
    checks: {
      watch: fn => watchCol('checks', fn),
      save: (personId, c) => put('checks/' + personId, c)
    },
    /* Stock settings live in the venue settings doc, which team.js already syncs. */
    stock: {
      get: () => window.SCX.api.S.stock || {},
      set: v => { window.SCX.api.S.stock = v; window.SCX.api.saveSettings(); }
    }
  };
})();
