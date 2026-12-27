/* The recipes, and who can see them.

   Recipes load from one of two places:
   - data.js, while it is still part of the site. Anyone who opens the site gets them.
   - The team's private database, at recipes/pack. Only phones that joined with an invite code can
     read it (supabase/schema.sql), and each keeps a copy so it works with no signal.

   While data.js is here, a manager's phone copies it to the team, so the team always has the latest.
   Delete data.js and its script tags to lock the app: a phone that has not joined then sees only the
   join screen (sync.js). Later changes go in with a recipes file, in Settings on a manager's phone.

   Load this after sync.js and data.js, and before zero-data.js, which adds to window.DRINKS. */
(() => {
  const PATH = 'recipes/pack', APP = 'bar-play-recipes';
  const Sync = window.SpecSync;
  const bundled = Array.isArray(window.DRINKS) && window.DRINKS.length > 0;
  const okDrink = d => d && typeof d.id === 'string' && typeof d.name === 'string' && Array.isArray(d.ings) && Array.isArray(d.notes) && Array.isArray(d.steps) && Array.isArray(d.prep);
  const okPack = p => !!p && Array.isArray(p.drinks) && p.drinks.length > 0 && p.drinks.every(okDrink);

  const saved = bundled ? {drinks: window.DRINKS, moved: window.DRINK_MOVED || {}} : Sync?.peek?.(PATH);
  const pack = okPack(saved) ? {drinks: saved.drinks.slice(), moved: saved.moved || {}} : null;
  if (pack && !bundled) { window.DRINKS = pack.drinks.slice(); window.DRINK_MOVED = pack.moved; }
  const locked = !pack;
  if (locked) document.documentElement.classList.add('bp-locked');

  const isManager = () => Sync?.team?.()?.role === 'manager';
  // The database does not keep the order of an object's keys, so sort them before comparing.
  const flat = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
  const same = (a, b) => flat([a.drinks, a.moved || {}]) === flat([b.drinks, b.moved || {}]);
  const send = async p => (await window.claude.use('db')).doc(PATH).set({drinks: p.drinks, moved: p.moved || {}, at: Date.now()});

  let told = false;
  const arrived = async snap => {
    const team = snap.exists ? snap.data() : null;
    if (bundled) {
      if (isManager() && Sync.status().mode === 'live' && !(okPack(team) && same(team, pack))) await send(pack);
    } else if (locked && okPack(team)) {
      // Open the app with them, once they are safely on this phone.
      if (okPack(Sync.peek(PATH, true))) location.reload();
      else Sync.waiting('This phone has no room to save the recipes. Free up some space, then open the app again.');
    } else if (locked && Sync.status().mode === 'live') {
      Sync.waiting(isManager() ? '' : 'Your manager has not added the recipes yet. They will show here as soon as they do.', isManager());
    } else if (!locked && okPack(team) && !same(team, pack) && !told) {
      told = true; window.SCX?.api?.flash?.('The recipes have changed. Close and reopen the app to see them.');
    }
  };
  if (Sync?.joined) {
    (async () => {
      const doc = (await window.claude.use('db')).doc(PATH);
      doc.onSnapshot(s => { arrived(s).catch(e => console.warn(e)); });
    })().catch(e => console.warn(e));
  }

  /* ---------- the recipes file ---------- */
  const load = async file => {
    let p = null;
    try { p = JSON.parse(await file.text()); } catch (e) {}
    if (p?.app !== APP || !okPack(p)) throw new Error('That is not a Bar Play recipes file.');
    if (JSON.stringify(p).length > 480000) throw new Error('That recipes file is too big.');
    await send(p);
    return p.drinks.length;
  };
  const save = async () => {
    const name = `bar-play-recipes-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify({app: APP, v: 1, at: Date.now(), ...pack})], name, {type: 'application/json'});
    if (navigator.canShare?.({files: [file]}) && /iPhone|iPad|Android/.test(navigator.userAgent)) { await navigator.share({files: [file], title: 'Bar Play recipes'}); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  const picker = label => `<label class="btn alt">${label}<input type="file" accept="application/json,.json" data-rcfile class="hm-vh"></label>`;
  const panel = () => (!Sync?.joined || !isManager() || !pack ? '' : `<div class="panel"><h3>Recipes</h3>
   <p>${bundled ? `Your team has a private copy of all ${pack.drinks.length} recipes. They are also still on the public site.` : `Your ${pack.drinks.length} recipes are private to your team. Staff need the invite code to see them.`}</p>
   <div class="actions"><button type="button" class="btn alt" data-rcsave>Save a copy</button>${bundled ? '' : picker('Load a recipes file')}</div>
   <p class="muted">${bundled ? 'Keep a copy somewhere safe, such as Files or iCloud Drive.' : 'Loading a file replaces the recipes for the whole team. Specs you wrote in the app are not changed.'}</p></div>`);
  window.BP_SETTINGS = [...(window.BP_SETTINGS || []), panel];

  document.addEventListener('click', e => {
    if (e.target.closest('[data-rcsave]')) save().catch(err => { if (err.name !== 'AbortError') window.SCX?.api?.flash?.('That did not save. Try again.'); });
  });
  document.addEventListener('change', async e => {
    const t = e.target;
    if (!t.matches?.('[data-rcfile]') || !t.files[0]) return;
    const say = m => (locked ? Sync.waiting(m, true) : window.SCX?.api?.flash?.(m));
    if (!locked && !await window.BPAsk('Replace the recipes for the whole team with this file?', {ok: 'Replace', bad: true})) { t.value = ''; return; }
    try { const n = await load(t.files[0]); told = true; say(`${n} recipes loaded. Close and reopen the app to see them.`); } catch (err) { say(err.message); }
    t.value = '';
  });

  window.BPRecipes = {locked, bundled, picker};
})();
