/* Getting started, and not losing it all.
   - Pick your menu (#pickmenu, bartender app): someone who is not on a team ticks the drinks their
     venue serves, so the drill, quizzes and first week cover those and not the whole house list.
     Saved in the same place as the manager's menu (S.menuIds). On a team, the manager picks it.
   - Backup (Settings, both apps): saves everything the app keeps on this phone to a file, and puts
     it back on this phone or a new one. Team sync details and sign-ins are left out, and so are
     videos filmed on the phone.
   Loaded after setup.js and before app.js. */
{
const X = window.SCX, A = X?.api;
if (A) {
const {esc} = A, $ = s => document.querySelector(s);
const mode = () => document.documentElement.dataset.mode === 'manager' ? 'manager' : 'bar';

/* ---------- pick your menu ---------- */
const needed = () => mode() === 'bar' && !A.S.menuIds.length && !window.SpecSync?.joined;
window.BPMenuPick = {needed};
let q = '';
const open = new Set();
const pool = () => A.SC.D.filter(d => d.src !== 'mine');
const groups = () => A.SC.SECTIONS.filter(([k]) => !['all', 'menu', 'mine'].includes(k)).map(([k, l, f]) => ({k, l, ds: pool().filter(d => f(d) && (k === 'zero' || !A.SC.isZero(d)))})).filter(g => g.ds.length);
const tick = d => `<label class="tick"><input type="checkbox" data-pm="${esc(d.id)}" ${A.S.menuIds.includes(d.id) ? 'checked' : ''}> <span>${esc(d.name)}</span></label>`;
const listHTML = () => {
  if (q.trim()) { const l = window.BPFind.filter(pool(), q, d => d.text).list; return l.length ? `<div class="ticks wide">${l.slice(0, 60).map(tick).join('')}</div>` : '<p class="muted">Nothing matches. If your venue has its own drinks, add them in <a href="#mybook">My specs</a>.</p>'; }
  return groups().map(g => { const n = g.ds.filter(d => A.S.menuIds.includes(d.id)).length, all = n === g.ds.length; return `<details class="skcat" data-pmg="${g.k}" ${open.has(g.k) ? 'open' : ''}><summary><b>${esc(g.l)}</b><span>${n} of ${g.ds.length}</span></summary><button type="button" class="btn alt sm pm-all" data-pmall="${g.k}">${all ? 'Untick all' : 'Tick all'}</button><div class="ticks wide">${g.ds.map(tick).join('')}</div></details>`; }).join('');
};
const barHTML = () => { const n = A.S.menuIds.length; return `<p>${n ? `<b>${n}</b> drink${n === 1 ? '' : 's'} picked` : 'None picked yet'}</p><a class="btn${n ? '' : ' alt'}" href="#${n ? 'drill' : 'home'}">${n ? 'Done, start learning' : 'Not now'}</a>`; };
const render = () => {
  if (window.SpecSync?.joined) { A.host('pickmenu').innerHTML = A.head('Your menu', 'Your manager picks the menu for your team, so there is nothing to do here.') + '<div class="wrap pad"><a class="btn" href="#tonight">See tonight\'s menu</a></div>'; return; }
  A.host('pickmenu').innerHTML = A.head('Pick your menu', 'Tick the drinks your venue serves. The daily drill, quizzes and your first week will cover these. You can change it at any time.') + `<div class="wrap pad">
   <div class="search"><input type="search" id="pm-q" placeholder="Find a drink" aria-label="Find a drink" value="${esc(q)}"></div>
   <div id="pm-list">${listHTML()}</div><div class="pm-bar" id="pm-bar">${barHTML()}</div></div>`;
};
X.addView('bar', 'pickmenu', 'Pick your menu', render);
const setMenu = ids => { A.S.menuIds = ids; A.saveSettings(); A.SC.renderList(); $('#pm-bar').innerHTML = barHTML(); };
document.addEventListener('input', e => { if (e.target.id === 'pm-q') { q = e.target.value; $('#pm-list').innerHTML = listHTML(); } });
document.addEventListener('toggle', e => { const k = e.target.dataset?.pmg; if (k) e.target.open ? open.add(k) : open.delete(k); }, true);
document.addEventListener('change', e => {
  const id = e.target.dataset?.pm; if (!id) return;
  const s = new Set(A.S.menuIds); e.target.checked ? s.add(id) : s.delete(id); setMenu([...s]);
  document.querySelectorAll('[data-pmg]').forEach(el => { const g = groups().find(x => x.k === el.dataset.pmg), n = g.ds.filter(d => s.has(d.id)).length; el.querySelector('summary span').textContent = `${n} of ${g.ds.length}`; el.querySelector('[data-pmall]').textContent = n === g.ds.length ? 'Untick all' : 'Tick all'; });
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pmall]'); if (!b) return;
  const g = groups().find(x => x.k === b.dataset.pmall), s = new Set(A.S.menuIds), all = g.ds.every(d => s.has(d.id));
  g.ds.forEach(d => all ? s.delete(d.id) : s.add(d.id)); setMenu([...s]); $('#pm-list').innerHTML = listHTML(); $(`[data-pmall="${g.k}"]`)?.focus();
});

/* ---------- backup ---------- */
// What goes in: this app's own saved data. What stays out: sign-ins, the shared team copy and this phone's id.
const MINE = /^(spec|bp)-/, KEEP_OUT = /^spec-sync-|^spec-device-id$|^bp-sync-config$/;
const ours = k => MINE.test(k) && !KEEP_OUT.test(k);
const collect = () => { const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (ours(k)) data[k] = localStorage.getItem(k); } return data; };
const LAST = 'bp-backup-at';
const day = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
let ready = null; // a file that has been read and is waiting for a yes
const panel = () => {
  let at = 0; try { at = +localStorage.getItem(LAST) || 0; } catch (e) {}
  return `<div class="panel" id="bk"><h3>Backup</h3>
   <p>${window.SpecSync?.joined ? 'Your team\'s data is kept safe by team sync. This saves the rest of what is on this phone.' : 'Everything you add stays on this phone. Save a copy now and then, so a lost phone or cleared browser doesn\'t take it with it.'}</p>
   ${ready ? `<div class="fl-note"><p><b>Restore the backup from ${esc(day(ready.at))}?</b> It replaces what is on this phone now: ${esc(ready.what)}.</p><div class="actions"><button type="button" class="btn" data-bk="yes">Restore it</button><button type="button" class="btn alt" data-bk="no">Cancel</button></div></div>`
   : `<div class="actions"><button type="button" class="btn alt" data-bk="save">Save a backup</button><label class="btn alt">Restore a backup<input type="file" accept="application/json,.json" id="bk-file" class="hm-vh"></label></div>`}
   <p class="muted">${at ? `Last saved ${esc(day(at))}. ` : 'No backup saved from this phone yet. '}Keep the file in Files, iCloud Drive or an email to yourself. Videos filmed in the app are not included.</p></div>`;
};
const redraw = () => { const el = $('#bk'); if (el) el.outerHTML = panel(); };
const save = async () => {
  const at = Date.now(), name = `bar-play-backup-${new Date(at).toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify({app: 'bar-play', v: 1, at, data: collect()})], name, {type: 'application/json'});
  try {
    if (navigator.canShare?.({files: [file]}) && /iPhone|iPad|Android/.test(navigator.userAgent)) await navigator.share({files: [file], title: 'Bar Play backup'});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  } catch (e) { if (e.name !== 'AbortError') A.flash('That did not save. Try again.'); return; }
  try { localStorage.setItem(LAST, at); } catch (e) {}
  A.flash('Backup saved.'); redraw();
};
const read = async file => {
  try {
    if (file.size > 2e7) throw 0;
    const b = JSON.parse(await file.text());
    if (b?.app !== 'bar-play' || b.v !== 1 || typeof b.data !== 'object' || !b.data) throw 0;
    const data = Object.fromEntries(Object.entries(b.data).filter(([k, v]) => { if (!ours(k) || typeof v !== 'string') return false; if (!k.startsWith('spec-')) return true; try { JSON.parse(v); return true; } catch (e) { return false; } }));
    if (!Object.keys(data).length) throw 0;
    ready = {at: +b.at || Date.now(), data, what: 'scores, streak, menu, prices, your specs, checklists and settings'}; redraw(); $('[data-bk=yes]')?.focus();
  } catch (e) { A.flash('That is not a Bar Play backup file.'); }
};
const restore = () => {
  const before = collect();
  try {
    Object.keys(before).forEach(k => localStorage.removeItem(k));
    Object.entries(ready.data).forEach(([k, v]) => localStorage.setItem(k, v));
  } catch (e) { // not enough room, so put back what was there
    Object.keys(collect()).forEach(k => localStorage.removeItem(k)); Object.entries(before).forEach(([k, v]) => localStorage.setItem(k, v));
    ready = null; redraw(); return A.flash('There was not enough room to restore it. Nothing has changed.');
  }
  location.hash = 'home'; location.reload();
};
document.addEventListener('click', e => {
  const k = e.target.closest('[data-bk]')?.dataset.bk; if (!k) return;
  if (k === 'save') save(); else if (k === 'yes') restore(); else { ready = null; redraw(); }
});
document.addEventListener('change', e => { if (e.target.id === 'bk-file' && e.target.files[0]) read(e.target.files[0]); });
window.BP_SETTINGS = [...(window.BP_SETTINGS || []), panel];
}
}
