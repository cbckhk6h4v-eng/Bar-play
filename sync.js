/* Spec coach team sync for the GitHub Pages apps.

   On claude.ai the page already has window.claude and this file does nothing.
   Anywhere else it provides the same window.claude.use('db') / use('user') calls
   that team.js uses, in one of two ways:

   - Device only: config.js has no Supabase details, or this phone has not joined
     a team. Everything saves to this browser's localStorage (key 'spec-localdb').
   - Team sync: config.js names a Supabase project and this phone has joined a
     venue with an invite code (or a manager signed in). Every write saves on the
     phone first, then goes to the shared database; changes from other phones arrive
     live. With no signal, writes wait in an outbox and go when the phone is back online.

   For other features, the store API is:
     const db = await window.claude.use('db');
     db.doc('announcements/abc').set({...}) / .get() / .delete() / .onSnapshot(fn)
     db.collection('announcements').get() / .onSnapshot(fn)   // fn gets {docs:[{id, data()}]}
   Who can read and write each collection is set in supabase/schema.sql (collection_rules).
   window.SpecSync has the team status, and SpecSync.open() shows the team panel. */
(() => {
  if (window.claude) return;

  const CFG = window.SPEC_SYNC || {};
  const ON = !!(CFG.url && CFG.key);
  const MGR_APP = /manager\.html$/i.test(location.pathname);

  const LS = {
    get(k, f) { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const parentOf = p => p.split('/').slice(0, -1).join('/');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  /* ---------- which store this page uses ---------- */
  const TEAM_KEY = 'spec-sync-team';
  let team = ON ? LS.get(TEAM_KEY, null) : null;  // {venue, venueName, role, name, uid}
  const synced = !!(team && team.venue && team.uid);
  const CK = synced ? 'spec-sync-cache-' + team.venue : 'spec-localdb';
  const OK = synced ? 'spec-sync-outbox-' + team.venue : '';
  const MK = synced ? 'spec-sync-members-' + team.venue : '';
  let store = LS.get(CK, {}) || {};
  let outbox = synced ? LS.get(OK, {}) || {} : {};
  let memberList = synced ? LS.get(MK, []) : [];
  let live = false, error = '', refused = 0;

  /* ---------- snapshots and listeners (same shape as Claude's db) ---------- */
  const listeners = new Set();
  const has = p => Object.prototype.hasOwnProperty.call(store, p);
  const docSnap = p => ({id: p.split('/').pop(), exists: has(p), data: () => clone(store[p]), metadata: {fromCache: !live}});
  const colSnap = c => {
    const docs = Object.keys(store).filter(p => parentOf(p) === c).sort().map(docSnap);
    return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: !live}};
  };
  const fire = l => { try { l.fn(l.kind === 'doc' ? docSnap(l.path) : colSnap(l.path)); } catch (e) { console.warn(e); } };
  const notify = paths => {
    coachNotify(paths);
    for (const l of listeners) {
      if (paths === '*' || paths.some(p => (l.kind === 'doc' ? l.path === p : l.path === parentOf(p)))) fire(l);
    }
  };
  const watch = (kind, path, fn) => {
    const l = {kind, path, fn};
    listeners.add(l);
    if (synced) start();
    setTimeout(() => { if (listeners.has(l)) fire(l); }, 0);
    return () => listeners.delete(l);
  };
  const saveStore = () => LS.set(CK, store);
  const saveOutbox = () => { if (synced) LS.set(OK, outbox); };

  const write = (p, v) => {
    if (v === undefined) delete store[p]; else store[p] = clone(v);
    saveStore();
    if (synced) { outbox[p] = {v: v === undefined ? null : clone(v), del: v === undefined, at: Date.now()}; saveOutbox(); kick(); }
    notify([p]);
    paint();
  };

  let loadedRes;
  const loaded = new Promise(r => { loadedRes = r; });
  const settle = () => (synced && !live ? Promise.race([loaded, new Promise(r => setTimeout(r, 4000))]) : null);

  const db = {
    doc: path => ({
      get: async () => { if (synced) { start(); await settle(); } return docSnap(path); },
      set: async v => write(path, v),
      delete: async () => write(path, undefined),
      onSnapshot: fn => watch('doc', path, fn)
    }),
    collection: path => ({
      get: async () => { if (synced) { start(); await settle(); } return colSnap(path); },
      onSnapshot: fn => watch('col', path, fn)
    })
  };

  /* ---------- Supabase client, loaded only when sync is switched on ---------- */
  let sb = null, lib = null;
  const client = () => lib || (lib = new Promise((res, rej) => {
    if (window.supabase) return res();
    const s = document.createElement('script');
    s.src = 'vendor/supabase.js';
    s.onload = res;
    s.onerror = () => { lib = null; rej(new Error('The sync library could not load.')); };
    document.head.appendChild(s);
  }).then(() => (sb = sb || window.supabase.createClient(CFG.url, CFG.key, {auth: {persistSession: true, autoRefreshToken: true, storageKey: 'spec-sync-auth'}}))));

  const isNetwork = e => !navigator.onLine || !e?.code || /fetch|network|load failed/i.test(e?.message || '');

  /* ---------- pull, push and live updates ---------- */
  const pull = async () => {
    const c = await client();
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const {data, error: e} = await c.from('docs').select('path,data').eq('venue_id', team.venue).order('path').range(from, from + 999);
      if (e) throw e;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    const next = {};
    rows.forEach(r => { next[r.path] = r.data; });
    for (const [p, o] of Object.entries(outbox)) { if (o.del) delete next[p]; else next[p] = o.v; }
    store = next; saveStore();
    live = true; error = ''; loadedRes();
    notify('*'); paint();
  };

  let flushing = false, retry = 0;
  const kick = () => { clearTimeout(kick.t); kick.t = setTimeout(flush, 400); };
  const flush = async () => {
    if (!synced || flushing || !Object.keys(outbox).length) return;
    flushing = true; paint();
    try {
      const c = await client();
      for (const [p, o] of Object.entries(outbox)) {
        const {error: e} = o.del
          ? await c.from('docs').delete().eq('venue_id', team.venue).eq('path', p)
          : await c.from('docs').upsert({venue_id: team.venue, path: p, data: o.v});
        if (e && isNetwork(e)) throw e;
        if (e) { refused++; console.warn('Team sync refused', p, e.message); }
        if (outbox[p] === o) delete outbox[p];
        saveOutbox();
      }
      error = '';
    } catch (e) {
      error = 'offline';
      clearTimeout(retry); retry = setTimeout(flush, 30000);
    }
    flushing = false; paint();
    if (Object.keys(outbox).length && !error) kick();
  };

  const onChange = ev => {
    const row = ev.eventType === 'DELETE' ? ev.old : ev.new;
    if (!row || !row.path || (row.venue_id && row.venue_id !== team.venue)) return;
    if (ev.eventType === 'DELETE' && !row.venue_id) return;
    if (outbox[row.path]) return;  // this phone has a newer change on its way
    if (ev.eventType === 'DELETE') delete store[row.path]; else store[row.path] = row.data;
    saveStore(); notify([row.path]);
  };

  let chan = null;
  const listen = async () => {
    if (chan) return;
    const c = await client();
    const f = 'venue_id=eq.' + team.venue;
    chan = c.channel('venue-' + team.venue)
      .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'docs', filter: f}, onChange)
      .on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'docs', filter: f}, onChange)
      .on('postgres_changes', {event: 'DELETE', schema: 'public', table: 'docs'}, onChange)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'members', filter: f}, () => checkMember().catch(() => {}))
      .subscribe(st => {
        if (st === 'SUBSCRIBED') pull().catch(() => {});  // catch anything missed while disconnected
        if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { error = 'offline'; paint(); }
      });
  };

  // Off the team: the team's recipes, menu and prices go from this phone. Unsent changes stay in the outbox.
  const forget = () => { LS.del(TEAM_KEY); LS.del(CK); LS.del(MK); };
  const lost = msg => {
    forget();
    LS.set('spec-sync-msg', msg);
    location.reload();
  };

  const checkMember = async () => {
    const c = await client();
    const {data, error: e} = await c.from('members').select('user_id,name,role,joined_at').eq('venue_id', team.venue).order('joined_at');
    if (e) throw e;
    memberList = data; LS.set(MK, data);
    const mine = data.find(m => m.user_id === team.uid);
    if (!mine) return lost('This phone is no longer on the team. Ask your manager for an invite code to join again.');
    const {data: v} = await c.from('venues').select('name').eq('id', team.venue).maybeSingle();
    const roleChanged = mine.role !== team.role;
    team = {...team, role: mine.role, name: mine.name, venueName: v?.name || team.venueName};
    LS.set(TEAM_KEY, team);
    if (roleChanged) location.reload();
    paint();
  };

  let started = false, connecting = false;
  const connect = async () => {
    if (connecting) return;
    connecting = true;
    try {
      if (!navigator.onLine) throw new Error('offline');
      const c = await client();
      const {data: {session}, error: se} = await c.auth.getSession();
      if (se) throw se;
      if (!session) return lost('Your team sign-in ended on this phone. Join again with your invite code or sign in.');
      if (session.user.id !== team.uid) return lost('A different account signed in on this phone. Join your team again.');
      await checkMember();
      await pull();
      listen();
      flush();
    } catch (e) {
      error = 'offline'; paint();
      clearTimeout(connect.t); connect.t = setTimeout(connect, 30000);
    } finally { connecting = false; }
  };
  function start() {
    if (started || !synced) return;
    started = true;
    addEventListener('online', () => { error = ''; live ? (flush(), pull().catch(() => {})) : connect(); paint(); });
    addEventListener('offline', paint);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !navigator.onLine) return;
      if (live) { flush(); pull().catch(() => {}); } else connect();
    });
    connect();
  }

  /* ---------- the user calls team.js makes ---------- */
  const userApi = {
    id: async () => team.uid,
    name: async () => team.name,
    isOwner: async () => team.role === 'manager',
    profiles: async ids => {
      const out = {};
      memberList.forEach(m => { if (!ids || ids.includes(m.user_id)) out[m.user_id] = {name: m.name, role: m.role}; });
      return out;
    }
  };

  window.claude = {
    local: !synced,
    use: async name => {
      if (name === 'db') { if (synced) start(); return db; }
      if (name === 'user' && synced) { start(); return userApi; }
      throw new Error(name + ' is not available outside Claude');
    }
  };

  /* ---------- joining, signing in and making a venue ---------- */
  const fail = e => { throw new Error(e?.message || String(e)); };
  const adopt = async (venue, role, name, venueName) => {
    const c = await client();
    const {data: {session}} = await c.auth.getSession();
    LS.set(TEAM_KEY, {venue, venueName: venueName || '', role, name: name || '', uid: session.user.id});
    LS.del('spec-sync-dismissed');
    location.reload();
  };
  const ensureAnon = async () => {
    const c = await client();
    const {data: {session}} = await c.auth.getSession();
    if (session) return session;
    const {data, error: e} = await c.auth.signInAnonymously();
    if (e) fail(/anonymous/i.test(e.message) ? {message: 'Anonymous sign-ins are switched off in Supabase (Authentication > Sign In / Providers).'} : e);
    return data.session;
  };
  // Signs in with email, or makes the account if it is new. Managers always use email.
  const ensureEmail = async (email, password) => {
    const c = await client();
    const {data: {session}} = await c.auth.getSession();
    if (session && !session.user.is_anonymous && (!email || session.user.email === email)) return session;
    if (!email || !password) fail({message: 'Manager codes need your email and a password, so only you can sign in as a manager.'});
    const r = await c.auth.signInWithPassword({email, password});
    if (!r.error) return r.data.session;
    const s = await c.auth.signUp({email, password});
    if (s.error) fail(s.error);
    if (!s.data.session) fail({message: 'Check your email and tap the link to confirm it, then come back and try again.'});
    return s.data.session;
  };
  const join = async (code, name, email, password) => {
    if (!navigator.onLine) fail({message: 'Joining needs a signal. Try again when you are online.'});
    if (email || MGR_APP) await ensureEmail(email, password); else await ensureAnon();
    const c = await client();
    const {data, error: e} = await c.rpc('join_venue', {code, member_name: name});
    if (e) fail(e);
    const r = data?.[0];
    if (!r) fail({message: 'That invite code is not right.'});
    await adopt(r.venue_id, r.role, name, r.venue_name);
  };
  const signIn = async (email, password) => {
    const c = await client();
    const {data, error: e} = await c.auth.signInWithPassword({email, password});
    if (e) fail(e);
    const {data: ms, error: e2} = await c.from('members').select('venue_id,role,name,joined_at').eq('user_id', data.user.id).order('joined_at', {ascending: false});
    if (e2) fail(e2);
    const m = ms.find(x => x.role === 'manager') || ms[0];
    if (!m) return false;
    const {data: v} = await c.from('venues').select('name').eq('id', m.venue_id).maybeSingle();
    await adopt(m.venue_id, m.role, m.name, v?.name);
    return true;
  };
  const createVenue = async (venueName, name, email, password) => {
    const c = await client();
    await ensureEmail(email, password);
    const {data: id, error: e} = await c.rpc('create_venue', {venue_name: venueName, member_name: name});
    if (e) fail(e);
    // Bring this phone's menu, settings, prices and sign-offs into the new venue.
    const local = LS.get('spec-localdb', {}) || {};
    const box = {};
    Object.entries(local).forEach(([p, v]) => { if (!p.startsWith('data/')) box[p] = {v, del: false, at: Date.now()}; });
    LS.set('spec-sync-outbox-' + id, box);
    LS.set('spec-sync-cache-' + id, Object.fromEntries(Object.entries(box).map(([p, o]) => [p, o.v])));
    await adopt(id, 'manager', name, venueName);
  };
  const leave = async () => {
    const c = await client().catch(() => null);
    // Staff accounts have no password, so keep the sign-in: joining again restores their scores.
    const {data} = c ? await c.auth.getSession() : {data: {}};
    if (c && data?.session && !data.session.user.is_anonymous) await c.auth.signOut().catch(() => {});
    forget();
    LS.set('spec-sync-dismissed', 1);
    location.reload();
  };
  const codes = async () => {
    const c = await client();
    const {data, error: e} = await c.rpc('venue_codes', {v: team.venue});
    if (e) fail(e);
    return data?.[0] || null;
  };
  const newCodes = async () => {
    const c = await client();
    const {data, error: e} = await c.rpc('new_codes', {v: team.venue});
    if (e) fail(e);
    return data?.[0] || null;
  };
  const removeMember = async uid => {
    const c = await client();
    const {error: e} = await c.from('members').delete().eq('venue_id', team.venue).eq('user_id', uid);
    if (e) fail(e);
    await checkMember();
  };
  const renameVenue = async name => {
    const c = await client();
    const {error: e} = await c.from('venues').update({name}).eq('id', team.venue);
    if (e) fail(e);
    await checkMember();
  };

  /* ---------- status ---------- */
  const status = () => {
    if (!ON) return {mode: 'off', label: 'This phone only'};
    if (!synced) return {mode: 'local', label: 'Join your team'};
    const pending = Object.keys(outbox).length;
    const mode = !navigator.onLine || error ? 'offline' : !live ? 'connecting' : pending || flushing ? 'syncing' : 'live';
    const label = {offline: 'Offline', connecting: 'Connecting', syncing: 'Saving', live: 'Synced'}[mode];
    return {mode, label, pending, refused, venue: team.venueName, role: team.role, name: team.name};
  };
  const subs = new Set();

  /* ---------- the team panel ---------- */
  const css = `
.sync-chip{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin-left:10px;border:1px solid var(--line,#ddd);background:var(--soft,#f6f6f6);color:var(--mute,#666);border-radius:999px;padding:4px 10px;min-height:30px;font:600 .75rem/1 var(--font);letter-spacing:0;text-transform:none}
.sync-chip i{width:8px;height:8px;border-radius:50%;background:var(--mute,#999)}
.sync-chip[data-mode=live] i{background:var(--ok,#0f7a43)}.sync-chip[data-mode=syncing] i,.sync-chip[data-mode=connecting] i{background:var(--zest,#ffcf3a)}
.sync-chip[data-mode=offline] i{background:var(--bad,#c0182f)}.sync-chip[data-mode=local]{color:var(--red,#b3122b);border-color:currentColor}
#sync-dlg{overflow:auto;border:0;border-radius:var(--r);padding:0;width:min(480px,94vw);max-height:90vh;background:var(--bg,#fff);color:var(--ink,#111);box-shadow:0 20px 60px #0006}
#sync-dlg::backdrop{background:#0008}
#sync-dlg.lock{box-shadow:none;border:1px solid var(--line,#ddd)}#sync-dlg.lock::backdrop{background:var(--soft,#f6f6f6)}
.bp-locked body>:not(dialog){visibility:hidden}
#sync-dlg .sd{padding:20px 20px 16px;display:grid;gap:14px}
#sync-dlg h2{font-size:1.875rem}#sync-dlg h3{font-size:1.25rem;margin-top:4px}
#sync-dlg p{margin:0;color:var(--mute,#666)}
#sync-dlg label{display:grid;gap:4px;font-weight:600;font-size:.875rem}
#sync-dlg input{min-height:var(--tap);border-radius:12px;border:1px solid var(--line,#ddd);background:var(--soft,#f6f6f6);padding:0 12px;font-size:1.0625rem}
#sync-dlg .code{font:800 1.875rem/1 var(--display);letter-spacing:4px;color:var(--red,#b3122b)}
#sync-dlg .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#sync-dlg .sbtn{min-height:var(--tap);border-radius:999px;border:0;background:var(--redbg,#b3122b);color:#fff;font-weight:700;padding:0 18px}
#sync-dlg .sbtn.alt{background:transparent;color:var(--ink,#111);border:1px solid var(--line,#ddd)}
#sync-dlg .err{color:var(--bad,#c0182f);font-weight:600}
#sync-dlg .box{border:1px solid var(--line,#ddd);border-radius:14px;padding:12px;display:grid;gap:8px}
#sync-dlg ul{list-style:none;margin:0;padding:0}#sync-dlg li{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#eee)}
#sync-dlg li span{margin-right:auto}#sync-dlg small{color:var(--mute,#666)}
#sync-dlg details summary{cursor:pointer;font-weight:600;color:var(--red,#b3122b);min-height:32px}
`;
  // The status sits beside the date on Home, which redraws, so home.js asks for it again each time.
  const placeChip = () => { const at = document.getElementById('hm-sync'); if (at && chip) at.appendChild(chip); };
  let dlg = null, chip = null, view = '', prefill = '';
  let wait = {msg: '', file: false};
  const locked = () => !!window.BPRecipes?.locked;  // no recipes on this phone (recipes.js)
  const base = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  const ui = () => {
    if (dlg || !document.body) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    dlg = document.createElement('dialog'); dlg.id = 'sync-dlg'; dlg.setAttribute('aria-label', 'Team sync');
    document.body.appendChild(dlg);
    window.BPSheet?.(dlg);
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('submit', onSubmit);
    // With the recipes locked there is no app behind this panel, so it stays open.
    dlg.addEventListener('cancel', e => { if (locked()) e.preventDefault(); });
    dlg.addEventListener('close', () => { if (locked()) return open(); if (ON && !synced) LS.set('spec-sync-dismissed', 1); });
    if (ON) {
      chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'sync-chip'; chip.setAttribute('aria-label', 'Team sync status');
      chip.addEventListener('click', () => open());
      placeChip();
    }
    paint();
  };
  function paint() {
    const s = status();
    subs.forEach(f => { try { f(s); } catch (e) {} });
    if (chip) { chip.dataset.mode = s.mode; chip.innerHTML = `<i></i>${esc(s.label)}`; chip.title = s.venue ? `${s.venue}: ${s.label}` : s.label; }
    if (dlg?.open && synced && (view === 'team' || view === 'wait')) render(view, true);
  }
  const msgBox = id => `<p class="err" id="${id}" role="alert" hidden></p>`;
  const showErr = (id, e) => { const el = dlg.querySelector('#' + id); if (el) { el.textContent = e.message || String(e); el.hidden = false; } };
  const busy = (form, on) => form.querySelectorAll('button,input').forEach(b => { b.disabled = on; });

  const joinForm = mgr => `
<form class="box" data-f="join">
 <h3>Join with ${mgr ? 'a manager' : 'an invite'} code</h3>
 <p>${mgr ? 'Another manager gives you a 12-character code. Managers sign in with email, so add yours and choose a password (at least 10 characters).' : 'Your manager gives you an 8-character code.'} On iPhone, add this app to your Home Screen first, then join from the Home Screen app.</p>
 <label>Invite code<input name="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" value="${esc(prefill)}"></label>
 <label>Your name<input name="name" required autocomplete="name" maxlength="40" value="${esc(window.SCX?.api?.myName?.() || '')}"></label>
 ${mgr ? `<label>Email<input name="email" type="email" required autocomplete="email"></label>
 <label>Password<input name="pw" type="password" required minlength="10" autocomplete="current-password"></label>` : ''}
 ${msgBox('e-join')}
 <div class="row"><button class="sbtn">Join team</button></div>
</form>`;
  const mgrForms = () => `
<form class="box" data-f="signin">
 <h3>Manager sign-in</h3>
 <label>Email<input name="email" type="email" required autocomplete="email"></label>
 <label>Password<input name="pw" type="password" required minlength="6" autocomplete="current-password"></label>
 ${msgBox('e-signin')}
 <div class="row"><button class="sbtn">Sign in</button></div>
</form>
<details><summary>New here? Set up your bar</summary>
<form class="box" data-f="create">
 <p>This makes a shared space for your bar. The menu, prices and sign-offs on this phone are copied into it.</p>
 <label>Bar name<input name="venue" required maxlength="60"></label>
 <label>Your name<input name="name" required autocomplete="name" maxlength="40" value="${esc(window.SCX?.api?.myName?.() || '')}"></label>
 <label>Email<input name="email" type="email" required autocomplete="email"></label>
 <label>Password<input name="pw" type="password" required minlength="10" autocomplete="new-password"></label>
 <p class="muted">Use at least 10 characters, and a password you don't use anywhere else.</p>
 ${msgBox('e-create')}
 <div class="row"><button class="sbtn">Create my bar</button></div>
</form></details>`;

  const render = async (v, quiet) => {
    view = v;
    const s = status();
    let h = '';
    if (v === 'off') {
      h = `<h2>Team sync</h2><p>Team sync is not switched on for this copy of the app yet, so everything saves on this phone only. The owner turns it on by adding the database details to config.js.</p>`;
    } else if (v === 'join') {
      const msg = LS.get('spec-sync-msg', ''); LS.del('spec-sync-msg');
      h = `<h2>Join your team</h2>${msg ? `<p class="err">${esc(msg)}</p>` : ''}<p>${locked() ? (MGR_APP ? 'Bar Play Manager is private to your bar. Sign in to open it.' : 'Bar Play is private to your bar. Enter the code from your manager to open it.') + ' You only do this once on each phone, and it then works with no signal.' : 'Joining shares your training scores with your manager and keeps the house menu up to date on this phone. It all still works with no signal.'}</p>`
        + (MGR_APP ? mgrForms() + `<details><summary>Got a manager invite code?</summary>${joinForm(true)}</details>` : joinForm(false) + `<details><summary>I'm a manager</summary>${mgrForms()}</details>`)
        + (locked() ? '' : `<div class="row"><button class="sbtn alt" type="button" data-a="close">Not now, use this phone only</button></div>`);
    } else if (v === 'wait') {
      const off = s.mode === 'offline';
      h = `<h2>${esc(team.venueName || 'Your team')}</h2><p role="status">${esc(wait.msg || (wait.file ? 'There are no recipes on your team yet. Load your recipes file to add them.' : off ? 'No signal. The recipes load when you are back online.' : 'Getting your recipes…'))}</p>
<div class="row">${wait.file ? window.BPRecipes.picker('Load a recipes file') : ''}<button class="sbtn alt" type="button" data-a="leave">Leave on this phone</button></div>`;
    } else if (v === 'team') {
      const mgr = team.role === 'manager';
      const people = memberList.map(m => `<li><span>${esc(m.name || 'No name')}${m.user_id === team.uid ? ' <small>(you)</small>' : ''}</span><small>${m.role === 'manager' ? 'Manager' : 'Staff'}</small>${mgr && m.user_id !== team.uid ? `<button class="sbtn alt" type="button" data-rm="${esc(m.user_id)}" data-n="${esc(m.name)}">Remove</button>` : ''}</li>`).join('');
      const words = {live: 'Synced. Changes reach every phone on the team.', syncing: `Saving ${s.pending} change${s.pending === 1 ? '' : 's'} to the team…`, connecting: 'Connecting to the team…', offline: `No signal. Everything still works, and ${s.pending ? s.pending + ' change' + (s.pending === 1 ? '' : 's') + ' will' : 'changes will'} sync when you are back online.`};
      h = `<h2>${esc(team.venueName || 'Your team')}</h2>
<p>You are <b>${esc(team.name || 'on the team')}</b>, ${mgr ? 'a manager' : 'staff'}.</p>
<p><b>${esc(words[s.mode] || '')}</b>${s.refused ? ` ${s.refused} change${s.refused === 1 ? ' was' : 's were'} not allowed for your role and stayed on this phone.` : ''}</p>
${mgr ? `<div class="box" id="sync-codes"><h3>Invite codes</h3><p>Loading…</p></div>` : ''}
<div class="box"><h3>Team (${memberList.length})</h3><ul>${people || '<li><span>Loading…</span></li>'}</ul></div>
${msgBox('e-team')}
<div class="row"><button class="sbtn" type="button" data-a="close">Done</button><button class="sbtn alt" type="button" data-a="leave">${mgr && !MGR_APP ? 'Sign out' : 'Leave on this phone'}</button></div>`;
    }
    const keep = quiet && dlg.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';
    if (keep) return;
    const codesHtml = dlg.querySelector('#sync-codes')?.innerHTML;
    dlg.innerHTML = `<div class="sd">${h}</div>`;
    if (v === 'team' && team.role === 'manager') {
      const box = dlg.querySelector('#sync-codes');
      if (quiet && codesHtml && !/Loading/.test(codesHtml)) box.innerHTML = codesHtml;
      else codes().then(showCodes).catch(e => { box.innerHTML = `<h3>Invite codes</h3><p>${navigator.onLine ? esc(e.message) : 'Codes show when you are online.'}</p>`; });
    }
  };
  const showCodes = c => {
    const box = dlg.querySelector('#sync-codes');
    if (!box || !c) return;
    box.innerHTML = `<h3>Invite codes</h3>
<p>Staff code. Share it, or send the link, and staff join from the bartender app.</p>
<div class="row"><span class="code">${esc(c.staff_code)}</span><button class="sbtn alt" type="button" data-copy="${esc(base() + '?join=' + c.staff_code + (CFG.share || ''))}">Copy staff link</button></div>
<details><summary>Manager code (gives full access)</summary><div class="row"><span class="code">${esc(c.manager_code)}</span><button class="sbtn alt" type="button" data-copy="${esc(base() + 'manager.html?join=' + c.manager_code + (CFG.share || ''))}">Copy manager link</button></div></details>
<div class="row"><button class="sbtn alt" type="button" data-a="newcodes">Make new codes</button><small>Old codes stop working. People already on the team stay.</small></div>`;
  };

  async function onSubmit(e) {
    e.preventDefault();
    const f = e.target, d = Object.fromEntries(new FormData(f)), k = f.dataset.f;
    busy(f, true);
    try {
      if (k === 'join') await join(d.code, d.name.trim(), (d.email || '').trim(), d.pw || '');
      if (k === 'signin' && !(await signIn(d.email.trim(), d.pw))) throw new Error('You are signed in, but not on a team yet. Set up your bar below, or join with a manager invite code.');
      if (k === 'create') await createVenue(d.venue.trim(), d.name.trim(), d.email.trim(), d.pw);
    } catch (err) { showErr('e-' + k, err); busy(f, false); }
  }
  async function onClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    try {
      if (t.dataset.a === 'close') dlg.close();
      if (t.dataset.a === 'leave' && await window.BPAsk(team.role === 'manager' ? 'Sign out of team sync on this phone?' : 'Leave the team on this phone? Join again with the invite code to get your scores back.', {ok: team.role === 'manager' ? 'Sign out' : 'Leave', bad: true})) await leave();
      if (t.dataset.a === 'newcodes' && await window.BPAsk('Make new invite codes? The old ones stop working.', {ok: 'Make new codes'})) showCodes(await newCodes());
      if (t.dataset.copy) {
        const url = t.dataset.copy;
        if (navigator.share) await navigator.share({title: 'Join ' + (team.venueName || 'the team'), text: 'Join our bar team in Bar Play', url}).catch(() => {});
        else { await navigator.clipboard.writeText(url); t.textContent = 'Copied'; }
      }
      if (t.dataset.rm && await window.BPAsk(`Remove ${t.dataset.n || 'this person'} from the team?`, {ok: 'Remove', bad: true})) { await removeMember(t.dataset.rm); render('team'); }
    } catch (err) { showErr('e-team', err); }
  }

  function open(v) {
    ui();
    if (!dlg) return;
    dlg.classList.toggle('lock', locked());
    render(v || (!ON ? 'off' : !synced ? 'join' : locked() ? 'wait' : 'team'));
    if (!dlg.open) {
      try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
      // Start on the heading, so the keyboard does not cover the panel before it is read.
      const h = dlg.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus(); }
    }
    if (synced && navigator.onLine) checkMember().catch(() => {});
  }

  window.SpecSync = {
    enabled: ON,
    joined: synced,
    status,
    onStatus: fn => { subs.add(fn); fn(status()); return () => subs.delete(fn); },
    team: () => (synced ? {venue: team.venue, venueName: team.venueName, role: team.role, name: team.name, id: team.uid} : null),
    placeChip,
    members: () => clone(memberList),
    flush: () => flush(),
    // A saved document, straight away. With onPhone, only what is really in this phone's storage.
    peek: (path, onPhone) => { const s = onPhone ? LS.get(CK, {}) || {} : store; return synced && s[path] ? clone(s[path]) : null; },
    // What the panel says while a locked phone waits for its recipes.
    waiting: (msg, file) => { wait = {msg: msg || '', file: !!file}; if (dlg?.open && view === 'wait') render('wait'); },
    open
  };

  /* ---------- coach features (coach-store.js): share them through the team store ---------- */
  // Team keys (shift sheet, videos, bar calls) live at coach/<key>; personal keys
  // (drill, pours, rush) at data/users/<id>/coach-<key>, private to that person.
  let coach = null;
  const coachPath = (key, scope) => (scope === 'team' ? 'coach/' + key : `data/users/${team.uid}/coach-${key}`);
  function coachNotify(paths) {
    if (!coach) return;
    if (paths === '*') return coach.receive('*', null);
    for (const p of paths) {
      const m = p.match(/^coach\/(.+)$/) || (p.startsWith(`data/users/${team.uid}/coach-`) && [p, p.split('/coach-').pop()]);
      if (m) coach.receive(m[1], clone(store[p]));
    }
  }
  const plugCoach = () => {
    const cs = window.CoachStore;
    if (!synced || !cs?.use || coach) return;
    coach = cs;
    const local = cs.localBackend;
    cs.use({
      name: 'team-sync',
      read: (key, scope) => { const p = coachPath(key, scope); return has(p) ? clone(store[p]) : local?.read(key, scope); },
      write: (key, value, scope) => { local?.write(key, value, scope); write(coachPath(key, scope), value); }
    });
    start();
  };

  /* ---------- start up ---------- */
  const boot = () => {
    ui();
    const q = new URLSearchParams(location.search);
    if (q.has('join')) {
      prefill = q.get('join').toUpperCase();
      q.delete('join');
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    }
    if (locked()) open();
    else if (ON && !synced && (prefill || LS.get('spec-sync-msg', '') || !LS.get('spec-sync-dismissed', 0))) open('join');
    if (synced) start();
    plugCoach();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  addEventListener('online', paint);
  addEventListener('offline', paint);

  /* ---------- offline mode ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline mode unavailable', e)));
  }
})();
