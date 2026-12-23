/* Opening and closing checklists (#checklists, both apps).
   Staff tick jobs off and everyone sees who did what and when. Managers change the lists and
   see the last seven days. A new day starts at 5am, so closing after midnight stays with the
   shift it belongs to.
   Data (team-store.js): checklists/main {open: [{id, t, g}], close: [...]} (managers write);
   checks/{personId} {days: {day: {open: {jobId: {at, by}}, close: {...}}}}. Each person writes
   only their own ticks, so two phones ticking at once never overwrite each other. In Supabase
   that is the 'shared' rule in supabase/schema.sql.
   Loaded after team-store.js and before app.js. */
{
const A = window.SCX?.api, X = window.SCX, TS = window.TeamStore;
if (A && TS?.checklists) {
const {esc} = A;
const NAMES = {open: 'Opening', close: 'Closing'}, KEEP = 14, NEWDAY = 5;
const make = (p, groups) => groups.flatMap(([g, l], a) => l.map((t, b) => ({id: `${p}${a}${b}`, t, g})));
const STANDARD = {
  open: make('o', [
    ['Safety', ['Walk the floor: exits clear, no spills or broken glass', 'Fridges at 5°C or below, and written in the temperature log', 'First aid box and spill kit in place', 'Allergen information behind the bar and up to date']],
    ['Bar set-up', ['Wash hands, then wipe down and sanitise the bar top and stations', 'Fill ice wells and set out scoops', 'Set out tins, strainers, jiggers, spoons and muddler', 'Glasses polished, no chips, coupes and martinis in the fridge', 'Glasswasher on, filled and tested']],
    ['Stock and prep', ['Restock fridges, oldest dates to the front', 'Check spirits and back-ups against the menu', 'Juice citrus, then label it with today\'s date', 'Check syrups and purées: smell, date and level', 'Cut garnishes and cover them', 'Update the 86 list and tell the team']],
    ['Front of house', ['Menus clean and correct', 'Till float counted, card machines charged and tested', 'Lights, music and toilets checked', 'Team briefing done: specials, bookings and 86 list']]]),
  close: make('c', [
    ['Bar', ['Last orders called, all tabs closed', 'Throw away cut fruit and today\'s juice', 'Label, date and chill syrups and purées', 'Wash tins, strainers, jiggers and mats, and leave to dry', 'Clean pourers and speed rail, and cap the bottles', 'Empty and wipe the ice wells', 'Clean sinks, drains and coffee machine', 'Empty, clean and switch off the glasswasher']],
    ['Stock', ['Restock fridges for tomorrow', 'Write down what is low or has run out', 'Lock away spirits']],
    ['Floor', ['Wipe tables and stools, sweep and mop', 'Bins and glass recycling out', 'Toilets checked, nobody left inside']],
    ['Lock up', ['Cash up and put the float in the safe', 'Candles out, equipment and lights off', 'Fridges shut and running', 'Windows and doors locked, alarm set']]])
};

let lists = null, checks = {}, tab = new Date().getHours() >= 17 || new Date().getHours() < NEWDAY ? 'close' : 'open', editing = false;
const joined = () => !!window.SpecSync?.joined;
const mgr = () => document.documentElement.dataset.mode === 'manager' && A.isManager();
const canEdit = () => mgr() || !joined();
const me = () => window.SpecSync?.team?.()?.id || A.me || TS.deviceId();
const dayOf = (t = Date.now()) => { const d = new Date(t); d.setHours(d.getHours() - NEWDAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const time = t => new Date(t).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
const items = k => lists?.[k] || STANDARD[k];
// Everyone's ticks for one list on one day: {jobId: {at, by, pid}}. The first tick counts.
const ticks = (day, k) => {
  const out = {};
  Object.entries(checks).forEach(([pid, c]) => Object.entries(c?.days?.[day]?.[k] || {}).forEach(([id, x]) => { if (!out[id] || x.at < out[id].at) out[id] = {...x, pid}; }));
  return out;
};
const teamName = () => window.SpecSync?.team?.()?.name || '';
const tickName = () => { if (teamName()) return teamName(); try { return localStorage.getItem('bp-tick-name') ?? A.P.profile?.name ?? ''; } catch (e) { return A.P.profile?.name || ''; } };
const groups = l => [...new Set(l.map(i => i.g || ''))];
const typing = h => { const a = document.activeElement; return !!(a && h.contains(a) && a.type === 'text'); };

const listHTML = () => {
  const l = items(tab), t = ticks(dayOf(), tab), n = l.filter(i => t[i.id]).length, last = Math.max(0, ...l.map(i => t[i.id]?.at || 0));
  if (!l.length) return `<div class="panel"><p>Nothing on this list yet.${canEdit() ? ' Tap <b>Change this list</b> to add jobs.' : ''}</p></div>`;
  return `<div class="panel"><div class="prtop"><h3>${n === l.length ? `${NAMES[tab]} done at ${time(last)} ✓` : `${n} of ${l.length} done`}</h3></div><div class="pbar"><i style="width:${n / l.length * 100}%"></i></div>
   ${teamName() ? '' : `<label class="fl-gap">Your name, shown on what you tick<input type="text" id="cl-name" value="${esc(tickName())}" autocomplete="name" maxlength="60"></label>`}
   ${groups(l).map(g => `${g ? `<h4>${esc(g)}</h4>` : ''}<div class="fl-checks">${l.filter(i => (i.g || '') === g).map(i => { const x = t[i.id], lock = x && x.pid !== me() && !canEdit(); return `<label class="tick ${x ? 'on' : ''}"><input type="checkbox" data-cl="${esc(i.id)}" ${x ? 'checked' : ''} ${lock ? 'disabled' : ''}> <span>${esc(i.t)}${x ? ` <small>${esc(x.by || 'Someone')}, ${time(x.at)}</small>` : ''}</span></label>`; }).join('')}</div>`).join('')}
   <p class="muted">Ticks clear at ${NEWDAY}am for the new day.${joined() && !mgr() ? ' Ticked by someone else? Only they or a manager can untick it.' : ''}</p></div>`;
};
const editHTML = () => {
  const l = items(tab), gs = groups(l);
  return `<div class="panel"><h3>Change the ${NAMES[tab].toLowerCase()} list</h3><p class="muted">Changes save as you go${joined() ? ' and reach every phone' : ''}.</p>
   <datalist id="cl-groups">${gs.filter(Boolean).map(g => `<option value="${esc(g)}">`).join('')}</datalist>
   ${gs.map(g => `${g ? `<h4>${esc(g)}</h4>` : ''}<ul class="fl-edit">${l.filter(i => (i.g || '') === g).map((i, n, all) => `<li><input type="text" value="${esc(i.t)}" data-cltext="${esc(i.id)}" aria-label="Job" maxlength="160">
     <button type="button" data-clmove="${esc(i.id)}:-1" aria-label="Move up: ${esc(i.t)}" ${n ? '' : 'disabled'}>↑</button><button type="button" data-clmove="${esc(i.id)}:1" aria-label="Move down: ${esc(i.t)}" ${n < all.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-cldel="${esc(i.id)}" aria-label="Delete: ${esc(i.t)}">✕</button></li>`).join('')}</ul>`).join('')}
   <form id="cl-add"><h4>Add a job</h4><div class="f2"><label>Job<input type="text" id="cl-new" required maxlength="160" autocomplete="off"></label><label>Section<input type="text" id="cl-newg" list="cl-groups" maxlength="40" value="${esc(gs[gs.length - 1] || '')}" autocomplete="off"></label></div><button class="btn" type="submit">Add</button></form>
   <p class="fl-gap"><button type="button" class="link" data-clreset>Put back the standard ${NAMES[tab].toLowerCase()} list</button></p></div>`;
};
const historyHTML = () => {
  const days = [...Array(7)].map((_, i) => dayOf(Date.now() - i * 864e5));
  const cell = (d, k) => { const l = items(k), t = ticks(d, k), all = Object.values(t), n = l.filter(i => t[i.id]).length; if (!all.length) return '<span class="muted">Not started</span>';
    const miss = l.filter(i => !t[i.id]), who = [...new Set(all.map(x => x.by || 'Someone'))];
    return `<b class="${miss.length ? 'noc' : 'okc'}">${miss.length ? `${n} of ${l.length}` : `✓ Done ${time(Math.max(...all.map(x => x.at)))}`}</b><br><small class="muted">${esc(who.join(', '))}</small>${miss.length && miss.length <= 8 ? `<br><small>Missed: ${miss.map(i => esc(i.t)).join('; ')}</small>` : ''}`; };
  return `<h3>Last seven days</h3><table class="stack"><thead><tr><th>Day</th><th>Opening</th><th>Closing</th></tr></thead><tbody>${days.map((d, i) => `<tr><td>${i ? new Date(d + 'T12:00').toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'}) : 'Today'}</td><td>${cell(d, 'open')}</td><td>${cell(d, 'close')}</td></tr>`).join('')}</tbody></table><p class="muted">Counted against the lists as they are now.</p>`;
};
const render = force => {
  const h = A.host('checklists'); if (force !== true && typing(h)) return;
  if (!canEdit()) editing = false;
  h.innerHTML = A.head('Checklists', 'Opening and closing jobs. Tick each one as you finish it, and the team can see what is left.') + `<div class="wrap pad">
   <div class="fl-tabs" role="group" aria-label="Checklist">${Object.entries(NAMES).map(([k, l]) => `<button type="button" class="chip" data-cltab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}
   ${canEdit() ? `<button type="button" class="btn alt sm" data-cledit>${editing ? 'Finish editing' : 'Change this list'}</button>` : ''}</div>
   ${editing ? editHTML() : listHTML()}${mgr() && !editing ? historyHTML() : ''}</div>`;
};
// For Home: how far along the list due now is.
window.BPChecks = () => { const l = items(tab), t = ticks(dayOf(), tab); return {name: NAMES[tab], done: l.filter(i => t[i.id]).length, total: l.length}; };
X.addView('both', 'checklists', 'Checklists', () => render(), '');

/* ---------- saving ---------- */
const fail = e => { console.warn(e); A.flash('That did not save. Try again.'); };
const redraw = sel => { if (A.cur !== 'checklists') return; sel ? A.keepFocus(() => render(true), sel) : render(true); };
// Our own saves come straight back here. Redrawing for those would swallow the tap that ended the typing.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
TS.checklists.watch(v => { const skip = same(v, lists); lists = v; if (!skip && (A.cur === 'checklists' || A.cur === 'home')) A.cur === 'home' ? A.rerender() : render(); });
TS.checks.watch(m => { const skip = same(m, checks); checks = m; if (!skip && (A.cur === 'checklists' || A.cur === 'home')) A.cur === 'home' ? A.rerender() : render(); });
const saveList = fn => { const next = {open: [...items('open')], close: [...items('close')]}; next[tab] = fn(next[tab].map(i => ({...i}))); lists = next; TS.checklists.save(next).catch(fail); };
const writeTicks = (pid, fn) => {
  const c = JSON.parse(JSON.stringify(checks[pid] || {})); c.days ||= {};
  const d = c.days[dayOf()] ||= {}; fn(d[tab] ||= {});
  Object.keys(c.days).sort().slice(0, -KEEP).forEach(k => delete c.days[k]);
  checks = {...checks, [pid]: c}; TS.checks.save(pid, c).catch(fail);
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset?.cl) {
    const id = t.dataset.cl;
    if (t.checked) writeTicks(me(), l => { l[id] = {at: Date.now(), by: tickName()}; });
    else Object.keys(checks).filter(pid => checks[pid]?.days?.[dayOf()]?.[tab]?.[id]).forEach(pid => { if (pid === me() || canEdit()) writeTicks(pid, l => { delete l[id]; }); });
    redraw(`[data-cl="${id}"]`);
  }
  if (t.dataset?.cltext) { const v = t.value.trim(), id = t.dataset.cltext; if (!v) { t.value = t.defaultValue; return; } t.defaultValue = t.value; saveList(l => l.map(i => i.id === id ? {...i, t: v} : i)); }
});
document.addEventListener('input', e => { if (e.target.id === 'cl-name') try { localStorage.setItem('bp-tick-name', e.target.value.trim()); } catch (er) {} });
document.addEventListener('submit', e => {
  if (e.target.id !== 'cl-add') return; e.preventDefault();
  const t = A.$('#cl-new').value.trim(), g = A.$('#cl-newg').value.trim(); if (!t) return;
  saveList(l => { const at = l.map(i => i.g || '').lastIndexOf(g); l.splice(at < 0 ? l.length : at + 1, 0, {id: A.uid('j'), t, g}); return l; });
  redraw('#cl-new'); A.$('#cl-newg').value = g;
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cltab],[data-cledit],[data-clmove],[data-cldel],[data-clreset]'); if (!t) return;
  const d = t.dataset;
  if (d.cltab) { tab = d.cltab; return redraw(`[data-cltab="${tab}"]`); }
  if ('cledit' in d) { editing = !editing; return redraw('[data-cledit]'); }
  if (d.clmove) {
    const [id, n] = d.clmove.split(':');
    // Swap with the neighbour in the same section.
    saveList(l => { const a = l.findIndex(i => i.id === id), same = l.map((i, k) => k).filter(k => (l[k].g || '') === (l[a].g || '')), b = same[same.indexOf(a) + +n]; if (b !== undefined) [l[a], l[b]] = [l[b], l[a]]; return l; });
    return redraw(`[data-clmove="${id}:${n}"]`);
  }
  if (d.cldel) { if (d.armed !== '1') { d.armed = '1'; t.textContent = 'Sure?'; return; } saveList(l => l.filter(i => i.id !== d.cldel)); return redraw(); }
  if ('clreset' in d) { if (d.armed !== '1') { d.armed = '1'; t.textContent = 'Tap again: this removes your changes'; return; } saveList(() => STANDARD[tab].map(i => ({...i}))); redraw(); }
});
}
}
