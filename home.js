/* Bar Play Home screen and search (both apps).
   - Home (#home): the first screen. What tonight needs, one tap away. Bartenders get tonight's
     menu, the drill, checklists and a drink of the day; managers get a short set-up list, the 86
     list and the day's jobs.
   - Search: the magnifier in the header, on every screen. Finds drinks (by name, ingredient,
     glass or garnish) and any page in the app.
   Loaded after checklists.js and before app.js. Page names, descriptions and icons come from
   shell.js through window.BPNav. Styles live in home.css. */
{
const X = window.SCX, A = X?.api, CS = window.CoachStore;
if (A && CS) {
const $ = s => document.querySelector(s);
const {esc} = A;
const mode = () => document.documentElement.dataset.mode === 'manager' ? 'manager' : 'bar';
const icon = (k, n) => window.BPNav?.icon(k, n) || '';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const get = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } };

/* ---------- drinks opened lately, on this phone ---------- */
const RECENT = 'bp-recent';
const recent = () => get(RECENT, []).map(id => A.SC.byId[id]).filter(Boolean);
const remember = id => {
  if (!A.SC?.byId[id]) return;
  try { localStorage.setItem(RECENT, JSON.stringify([id, ...get(RECENT, []).filter(x => x !== id)].slice(0, 8))); } catch (e) {}
};
addEventListener('hashchange', () => remember(location.hash.slice(1)));

/* ---------- pieces ---------- */
const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Late one' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const firstName = () => (window.SpecSync?.team?.()?.name || A.P.profile?.name || '').trim().split(/\s+/)[0];
const tile = (go, ic, title, sub, cls = '', bar = null) => `<a class="hm-tile ${cls}" href="#${go}"><span class="hm-ic">${icon(ic, 24)}</span><b>${title}</b><small>${sub}</small>${bar == null ? '' : `<span class="hm-bar"><i style="width:${Math.round(bar * 100)}%"></i></span>`}</a>`;
const row = (go, ic, title, sub, badge = '') => `<a class="hb-row" href="#${go}"><span class="hb-ic">${icon(ic, 22)}</span><span class="hb-tx"><b>${title}</b><small>${sub}</small></span>${badge ? `<span class="hb-badge">${badge}</span>` : ''}<span class="hb-go" aria-hidden="true">›</span></a>`;
const strip = (title, ds) => ds.length ? `<h3 class="hm-h">${title}</h3><div class="hm-strip">${ds.map(d => `<a href="#${esc(d.id)}">${A.SC.pic(d)}<span>${esc(d.name)}</span></a>`).join('')}</div>` : '';
const outs = () => window.BPIng.liveOut(CS.get('shift', {}));
const outPanel = () => { const o = outs(); return o.length ? `<a class="hm-out" href="#tonight"><b>86'd tonight</b><span>${o.map(x => esc(x.item)).join(', ')}</span></a>` : ''; };
const checkTile = () => { const c = window.BPChecks?.(); return c && c.total ? tile('checklists', 'check', `${c.name} list`, c.done === c.total ? 'All done' : `${c.done} of ${c.total} done`, '', c.done / c.total) : ''; };
const searchBox = ph => `<button type="button" class="hm-search" data-bpsearch>${icon('search', 20)}<span>${ph}</span></button>`;
const top = ph => `<div class="hm-top"><div class="hm-date"><p>${new Date().toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})}</p><span id="hm-sync" style="display:contents"></span></div><h2>${greeting()}${firstName() ? ', ' + esc(firstName()) : ''}</h2>${searchBox(ph)}</div>`;

// The same drink all day for everyone: picked by date from the menu drinks that have a photo.
const drinkOfDay = () => {
  const has = d => A.SC.pic(d).includes('<img');
  let pool = A.menuDrinks().filter(has); if (!pool.length) pool = A.SC.D.filter(has);
  const t = new Date(), day = Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5);
  return pool.length ? pool[day * 7 % pool.length] : null;
};
const hero = () => {
  const d = drinkOfDay(); if (!d) return '';
  return `<a class="hm-hero" href="#${esc(d.id)}">${A.SC.pic(d, {eager: true})}<span class="hm-cap"><small>Drink of the day</small><b>${esc(d.name)}</b><span>${esc(d.glass.split(/[/(,]/)[0].trim())} · ${esc(d.method)}</span></span></a>`;
};

/* ---------- bartender ---------- */
const barHome = () => {
  const dr = window.BPDrill?.() || {}, n = A.menuDrinks().length, news = window.BPUnread?.() || 0, isNew = !dr.started && !CS.get('starter', {}).start;
  return `<div class="wrap hm">${top('Search drinks, ingredients or pages')}
   ${outPanel()}
   ${news ? row('news', 'news', plural(news, 'new announcement'), 'From your manager', news) : ''}
   ${window.BPMenuPick?.needed() ? row('pickmenu', 'menu', 'Pick the drinks on your menu', `You are learning all ${n} house drinks until you do`) : ''}
   ${isNew ? row('starter', 'path', 'New here? Start your first week', 'Five shifts, one step at a time') : ''}
   ${hero()}
   <div class="hm-tiles">
    ${tile('shiftmode', 'bolt', 'Shift mode', 'Big buttons for service', 'dark')}
    ${tile('tonight', 'menu', "Tonight's menu", plural(n, 'drink'))}
    ${tile('drill', 'target', 'Daily drill', dr.done ? `Done today${dr.streak > 1 ? `, ${dr.streak} days running` : ''}` : dr.streak ? `Keep your ${dr.streak}-day streak going` : 'Five minutes, due today', dr.done ? '' : 'due')}
    ${checkTile()}
   </div>
   ${strip('Opened lately', recent())}
  </div>`;
};

/* ---------- manager ---------- */
const setup = () => {
  if (get('bp-setup-hidden', false)) return '';
  const S = A.S, steps = [
    [S.menuIds.length > 0, 'menu', 'Pick the drinks on your menu', 'Staff train on these first'],
    [Object.keys(A.prices).length > 0, 'costing', 'Add bottle prices', 'Fill them from a wholesaler in one tap'],
    [Object.values(S.sell || {}).some(v => +v > 0), 'costing', 'Set your selling prices', "They show on tonight's menu"],
    [!!window.SpecSync?.joined, 'settings', 'Switch on team sync', 'So staff phones share scores and the menu']
  ], done = steps.filter(s => s[0]).length;
  if (done === steps.length) return '';
  return `<div class="panel hm-setup"><div class="hm-sh"><h3>Get set up</h3><span>${done} of ${steps.length}</span></div><span class="hm-bar"><i style="width:${done / steps.length * 100}%"></i></span>
   ${steps.map(([ok, go, t, s]) => ok ? `<p class="hm-done"><i aria-hidden="true">✓</i>${t}<span class="hm-vh"> (done)</span></p>` : `<a class="hm-todo" href="#${go}"><i aria-hidden="true"></i><span><b>${t}</b><small>${s}</small></span><span class="hb-go" aria-hidden="true">›</span></a>`).join('')}
   <button type="button" class="link" data-hmhide>Hide this list</button></div>`;
};
const mgrHome = () => {
  if (!A.isManager()) return A.gateMsg();
  const o = outs().length, staff = Object.keys(A.scores).length;
  return `<div class="wrap hm">${top('Search drinks, prices or pages')}
   ${outPanel()}
   <div class="hm-tiles">
    ${tile('tonight', 'menu', 'Tonight and 86', o ? `${o} off the menu` : 'Everything is on')}
    ${checkTile()}
    ${tile('team', 'team', 'Staff progress', staff ? `${staff} training` : 'No scores yet')}
    ${tile('shiftmode', 'bolt', 'Shift mode', 'Big buttons for service', 'dark')}
   </div>
   ${setup()}
   <h3 class="hm-h">Jobs</h3><div class="hb-list">
    ${row('shift', 'clip', 'Write the shift sheet', 'Specials, 86 list and prep for tonight')}
    ${row('notices', 'news', 'Tell the team something', 'Post a spec or menu change')}
    ${row('stock', 'box', 'Order stock', 'Pars, counts and an order sheet')}
    ${row('gp', 'chart', 'Check your margins', 'Best and worst GP on the menu')}
    ${row('allergens', 'shield', 'Answer an allergen question', 'Allergens and ABV for every drink')}
   </div>
   ${strip('Opened lately', recent())}
  </div>`;
};
const render = () => { if (A.SC) A.host('home').innerHTML = mode() === 'manager' ? mgrHome() : barHome(); window.SpecSync?.placeChip?.(); };
X.addView('both', 'home', 'Home', render);
CS.onChange(() => { if (A.cur === 'home') render(); });
document.addEventListener('click', e => {
  if (e.target.closest('[data-hmhide]')) { try { localStorage.setItem('bp-setup-hidden', 'true'); } catch (er) {} render(); }
  if (e.target.closest('[data-bpsearch]')) open();
});

/* ---------- search ---------- */
const box = document.createElement('div');
box.className = 'fs'; box.hidden = true;
box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Search');
box.innerHTML = `<div class="fs-top"><input type="search" id="fs-q" placeholder="Drink, ingredient or page" aria-label="Search drinks and pages" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="fs-x">Cancel</button></div><div class="fs-out"></div>`;
document.body.appendChild(box);
const q = box.querySelector('input'), out = box.querySelector('.fs-out');
let back = null, unwatch = null;
const MAX = 40;
const drinkRow = d => `<a class="fs-d" href="#${esc(d.id)}">${A.SC.pic(d)}<span><b>${esc(d.name)}</b><small>${esc(d.glass.split(/[/(,]/)[0].trim())} · ${esc(d.method)}</small></span></a>`;
const find = () => {
  const F = window.BPFind, m = F.make(q.value), words = m.words, pages = window.BPNav?.pages() || [];
  if (!words.length) {
    const r = recent();
    return `${r.length ? `<h3>Opened lately</h3>${r.slice(0, 5).map(drinkRow).join('')}` : ''}<h3>All pages</h3><div class="hb-list">${pages.map(p => row(p.k, p.icon, p.label, p.desc)).join('')}</div>`;
  }
  const name = d => F.text(d.name), whole = (t, w) => (' ' + t + ' ').includes(' ' + w + ' ');
  // Names that start with the search come first, then names that contain it, then ingredients.
  const score = d => whole(name(d), words[0]) || (name(d).startsWith(words[0]) && words[0].length > 3) ? 0 : m.hit(d.name) || m.close(d.name) ? 1 : words.every(w => whole(F.text(d.text), w)) ? 2 : 3;
  const got = F.filter(A.SC.D, q.value, d => d.name + ' ' + d.text), ds = got.list.map(d => [score(d), d]).sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).map(x => x[1]);
  const pageText = p => `${p.label} ${p.desc} ${p.words || ''}`, exact = pages.filter(p => m.hit(pageText(p)));
  const ps = exact.length || (ds.length && !got.close) ? exact : pages.filter(p => m.close(pageText(p)));
  const P = ps.length ? `<h3>Pages</h3><div class="hb-list">${ps.slice(0, 6).map(p => row(p.k, p.icon, p.label, p.desc)).join('')}</div>` : '';
  const D = ds.length ? `<h3>${got.close ? 'Closest matches' : plural(ds.length, 'drink')}</h3>${ds.slice(0, MAX).map(drinkRow).join('')}${ds.length > MAX ? `<p class="muted">Showing the first ${MAX}. Add a word to narrow it down.</p>` : ''}` : '';
  if (!P && !D) return `<div class="fs-none"><p>Nothing matches “${esc(q.value.trim())}”. Check the spelling, or try one word from the name or an ingredient, like “gin” or “lime”.</p><p><a href="#drinks">See all drinks</a></p></div>`;
  return ps.some(p => F.text(p.label).startsWith(words[0])) ? P + D : D + P;
};
const draw = () => { out.innerHTML = find(); out.scrollTop = 0; };
function open() { back = document.activeElement; box.hidden = false; document.documentElement.classList.add('fs-on'); q.value = ''; draw(); q.focus(); unwatch = window.BPOver(() => close(true)); }
const close = refocus => { if (box.hidden) return; box.hidden = true; unwatch?.(); unwatch = null; document.documentElement.classList.remove('fs-on'); if (refocus) back?.focus?.({preventScroll: true}); };
q.addEventListener('input', draw);
box.addEventListener('click', e => { const a = e.target.closest('a'); if (a) close(false); else if (e.target.closest('.fs-x')) close(true); });
box.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); close(true); }
  else if (e.key === 'Enter' && e.target === q) { const a = out.querySelector('a'); if (a && q.value.trim()) { e.preventDefault(); a.click(); } }
  else if (e.key === 'Tab') { // keep focus inside
    const f = [...box.querySelectorAll('input,button,a')], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); f[0].focus(); }
  }
});
addEventListener('hashchange', () => close(false));
window.BPSearch = {open};
}
}
