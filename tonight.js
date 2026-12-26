/* Tonight's menu, shift mode and quiz misses into the daily drill.
   - Tonight (#tonight, both apps): the drinks on tonight's menu with their prices,
     specials first, 86'd drinks and drinks that use an 86'd ingredient flagged.
     Managers can 86 a drink, or put it back, with one tap.
   - Shift mode (#shiftmode, both apps): a full-screen, wet-hand friendly view with
     big buttons: tonight's specs in large type, batch maths for pre-mixes, syrup
     and juice maths, and the 86 list. Keeps the screen awake while open.
   - Quiz misses: a drink missed in any quiz comes back in tomorrow's daily drill.
   Loaded after coach.js and courses.js, before app.js. Data goes through
   window.CoachStore (shift sheet, drill) and SCX.api (menu, prices). */
{
const X = window.SCX, CS = window.CoachStore;
if (X && CS) {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const mode = () => document.documentElement.dataset.mode || 'bar';
const pad2 = n => String(n).padStart(2, '0');
const dayKey = (t = new Date(Date.now() - 5 * 36e5)) => // the day rolls over at 5am, as in coach.js
  `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
const head = (t, p, extra = '') => `<div class="hero"><div class="wrap"><h2>${t}</h2><p>${p}</p>${extra}</div></div>`;
const toast = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3000); };
const A = () => X.api || {};
const SC = () => window.SC;
const money = n => '£' + (Math.round(n * 100) / 100).toFixed(2);
const r1 = n => Math.round(n * 10) / 10;
const teamEdit = () => !window.SpecSync?.joined || mode() === 'manager';

/* ---------- data ---------- */
const menu = () => { const a = A(); if (a.menuDrinks && SC()) try { return a.menuDrinks(); } catch (e) {} const ids = X.menuIds?.() || []; return ids.map(id => SC().byId[id]).filter(Boolean); };
const menuName = () => { try { return A().menuLabel?.() || 'House menu'; } catch (e) { return 'House menu'; } };
const priceOf = d => +(A().S?.sell?.[d.id]) || 0;
const shift = () => { const s = CS.get('shift', {}); return {specials: s.specials || [], out: window.BPIng.liveOut(s), prep: s.prep || [], notes: s.notes || '', updated: s.updated || 0}; };
const saveShift = fn => CS.update('shift', shift(), s => { s.specials ||= []; s.out ||= []; s.prep ||= []; fn(s); s.updated = Date.now(); return s; });
const norm = s => (SC()?.norm ? SC().fold(SC().norm(s)) : String(s).toLowerCase()).trim();
// Is this drink 86'd, or does it use something that is? Ingredients are matched in ingredients.js.
const outFor = (d, out = shift().out) => window.BPIng.outFor(d, out);
const noText = o => `No ${esc(o.ing.item)}${o.garnish ? ' for garnish' : o.prep ? ' for the prep' : ''}`;
/* The 86 list clears at 5am. What was on it last shift is offered back, so nothing that is still out gets forgotten. */
const lastOut = () => {
  const l = window.BPIng.lastOut(CS.get('shift', {})); if (!l.length) return '';
  return `<div class="panel tn-last"><b>86'd last shift. Still out?</b><ul>${l.map(o => `<li><span>${esc(o.item)}</span><button type="button" class="btn sm alt" data-stillout="${esc(o.id)}" aria-label="${esc(o.item)} is still out">Still out</button></li>`).join('')}</ul><button type="button" class="link" data-allback>Everything is back in</button></div>`;
};
window.BPOut = {last: lastOut};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-stillout]');
  if (b) saveShift(s => { const o = s.out.find(x => x.id === b.dataset.stillout); if (o) o.at = Date.now(); });
  else if (e.target.closest('[data-allback]')) saveShift(s => { s.out = window.BPIng.liveOut(s); });
});
const specialFor = (d, sp = shift().specials) => sp.find(x => x.drink === d.id);
const thumb = d => { try { return SC().pic(d); } catch (e) { return ''; } };
const ml = i => { const f = A().mlOf; if (f) return f(i); const m = /(\d+(?:\.\d+)?)\s*ml/i.exec(i.a || ''); return m ? +m[1] : 0; };

/* ---------- views and routing (same pattern as coach.js) ---------- */
const VR = {};
let cur = null;
const host = v => $('#v-' + v);
const main = document.querySelector('main');
for (const v of ['tonight', 'shiftmode']) {
  if (!host(v)) { const s = document.createElement('section'); s.id = 'v-' + v; s.hidden = true; main.appendChild(s); }
}
const orig = {route: X.route, nav: X.nav, drinkTop: X.drinkTop, onScore: X.onScore};
X.views = [...(X.views || []), 'tonight', 'shiftmode'];
X.route = h => {
  if (h !== 'shiftmode') leaveShiftMode();
  if (VR[h]) { cur = h; VR[h](); return h; }
  cur = null;
  return orig.route(h);
};
const ADD = {
  bar: [['drinks', 'tonight', "Tonight", true], ['shift', 'shiftmode', 'Shift mode', true]],
  manager: [['menu', 'tonight', "Tonight"], ['shift', 'shiftmode', 'Shift mode', true]]
};
X.nav = v => {
  orig.nav(v);
  const nav = $('header nav');
  for (const [ref, k, label, before] of ADD[mode()] || []) {
    if (nav.querySelector(`a[data-v="${k}"]`)) continue;
    const a = document.createElement('a'); a.href = '#' + k; a.dataset.v = k; a.textContent = label;
    const r = nav.querySelector(`a[data-v="${ref}"]`);
    r ? (before ? r.before(a) : r.after(a)) : nav.appendChild(a);
  }
  nav.querySelectorAll('a').forEach(a => { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); });
};
const rerender = () => {
  if (!cur || !VR[cur]) return;
  const a = document.activeElement;
  if (a && host(cur)?.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox') return;
  VR[cur]();
};
CS.onChange(key => { if (key === 'shift' || key === '*') rerender(); });

/* =================================================================
   Tonight's menu
   ================================================================= */
let tonightQ = '';
const tRow = (d, sp, out, ed) => {
  const p = priceOf(d);
  const flag = out ? (out.drink ? `<span class="tn-flag out">86'd${out.drink.note ? ': ' + esc(out.drink.note) : ''}</span>` : `<span class="tn-flag low">${noText(out)}${out.ing.note ? ': ' + esc(out.ing.note) : ''}</span>`) : '';
  return `<li class="tn-row${out?.drink ? ' is-out' : ''}">
   <a class="tn-main" href="#${esc(d.id)}"><span class="tn-pic">${thumb(d)}</span>
    <span class="tn-txt"><b>${esc(d.name)}</b><small>${esc([d.glass, d.method].filter(Boolean).join(' · '))}</small>${sp ? `<span class="tn-flag sp">Special${sp.note ? ': ' + esc(sp.note) : ''}</span>` : ''}${flag}</span>
    <span class="tn-price">${p ? money(p) : ''}</span></a>
   ${ed ? `<button type="button" class="tn-86${out?.drink ? ' on' : ''}" data-t86="${esc(d.id)}" aria-pressed="${!!out?.drink}" aria-label="${out?.drink ? `Put ${esc(d.name)} back on` : `86 ${esc(d.name)}`}">${out?.drink ? 'Back on' : '86'}</button>` : ''}</li>`;
};
VR.tonight = () => {
  const s = shift(), ed = teamEdit(), all = menu();
  const found = tonightQ.trim() && new Set(window.BPFind.filter([...all, ...s.specials.map(x => SC().byId[x.drink]).filter(Boolean)], tonightQ, d => d.text).list);
  const match = d => !found || found.has(d);
  const specials = s.specials.map(x => SC().byId[x.drink]).filter(Boolean);
  const rest = all.filter(d => !specials.includes(d));
  const on = rest.filter(d => !outFor(d, s.out)?.drink), off = rest.filter(d => outFor(d, s.out)?.drink);
  const priced = all.some(priceOf);
  const ingOuts = s.out.filter(o => !all.some(d => norm(d.name) === norm(o.item)));
  const list = arr => arr.filter(match).map(d => tRow(d, specialFor(d, s.specials), outFor(d, s.out), ed)).join('');
  host('tonight').innerHTML = head("Tonight's menu", `${esc(menuName())}: ${all.length} drink${all.length === 1 ? '' : 's'}${s.out.length ? `, ${s.out.length} item${s.out.length > 1 ? 's' : ''} 86'd` : ''}.${s.updated ? ` Updated ${new Date(s.updated).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}.` : ''}`,
    `<div class="actions"><a class="btn" href="#shiftmode">Open shift mode</a>${mode() === 'bar' ? '<a class="btn alt" href="#drill">Drill this menu</a>' : '<a class="btn alt" href="#menu">Change the menu</a>'}</div>`) + `<div class="wrap pad tn">
   <input class="tn-search" type="search" placeholder="Find a drink or ingredient" aria-label="Find a drink on tonight's menu" value="${esc(tonightQ)}" data-tq>
   ${ingOuts.length ? `<div class="panel tn-outs"><b>86'd tonight:</b> ${ingOuts.map(o => `<span class="tn-flag out">${esc(o.item)}${o.note ? ': ' + esc(o.note) : ''}</span>`).join(' ')}</div>` : ''}
   ${ed ? lastOut() : ''}
   ${specials.length ? `<h3>Specials</h3><ul class="tn-list">${list(specials)}</ul>` : ''}
   <h3>${specials.length ? 'Menu' : 'Drinks'}</h3><ul class="tn-list">${list(on) || '<li class="muted">No drinks match.</li>'}</ul>
   ${off.length ? `<h3>86'd</h3><ul class="tn-list">${list(off)}</ul>` : ''}
   <p class="muted">${priced ? 'Prices come from Costing in Bar Play Manager.' : mode() === 'manager' ? 'Add selling prices in <a href="#costing">Costing</a> and they show here for the team.' : 'Prices show here once your manager adds them.'}${ed ? " Tap 86 when a drink runs out; it is flagged on every phone and on the drink's page." : ''}</p>
  </div>`;
};
const toggle86 = id => {
  const d = SC().byId[id]; if (!d) return;
  const was = outFor(d)?.drink;
  saveShift(s => { if (was) s.out = s.out.filter(o => o.id !== was.id); else s.out.push({id: uid('o'), item: d.name, drink: d.id, note: '', at: Date.now()}); });
  toast(was ? `${d.name} is back on.` : `${d.name} is 86'd.`);
};
document.addEventListener('input', e => { if (e.target.matches?.('[data-tq]')) { tonightQ = e.target.value; const pos = e.target.selectionStart; VR.tonight(); const n = $('[data-tq]'); n.focus(); n.setSelectionRange(pos, pos); } });

/* =================================================================
   Shift mode: big buttons, large type, batch and syrup maths
   ================================================================= */
let SMtab = 'menu', SMdrink = null, wake = null;
const BT = {drink: '', serves: 20, dil: 20, bottle: 700};
const keepAwake = async () => { try { if ('wakeLock' in navigator && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) { wake = null; } };
document.addEventListener('visibilitychange', () => { if (cur === 'shiftmode') keepAwake(); });
addEventListener('hashchange', () => { if (location.hash !== '#shiftmode') leaveShiftMode(); });
function leaveShiftMode() { document.documentElement.classList.remove('bp-shiftmode'); if (wake) { wake.release().catch(() => {}); wake = null; } }
const exitTo = () => mode() === 'manager' ? '#shift' : '#tonight';

const TABS = [['menu', 'Menu'], ['batch', 'Batch'], ['syrup', 'Syrups & juice'], ['out', "86 list"]];
VR.shiftmode = () => {
  document.documentElement.classList.add('bp-shiftmode');
  keepAwake();
  const body = SMdrink ? smSpec(SC().byId[SMdrink]) : ({menu: smMenu, batch: smBatch, syrup: smSyrup, out: smOut}[SMtab] || smMenu)();
  host('shiftmode').innerHTML = `<div class="sm">
   <div class="sm-top"><a class="sm-exit" href="${exitTo()}" aria-label="Leave shift mode">✕ Exit</a><b>Shift mode</b><span class="sm-awake">${wake ? 'Screen stays on' : ''}</span></div>
   <div class="sm-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${!SMdrink && SMtab === k}" data-smtab="${k}">${l}</button>`).join('')}</div>
   <div class="sm-body">${body}</div></div>`;
};
const smMenu = () => {
  const s = shift(), ds = menu(), sp = s.specials.map(x => SC().byId[x.drink]).filter(Boolean);
  const all = [...sp, ...ds.filter(d => !sp.includes(d)).sort((a, b) => a.name.localeCompare(b.name))];
  const cats = [...new Set(all.flatMap(d => d.sp || []))].sort((a, b) => all.filter(d => d.sp.includes(b)).length - all.filter(d => d.sp.includes(a)).length);
  if (SMcat && !cats.includes(SMcat)) SMcat = '';
  return `<input class="sm-find" type="search" data-smq placeholder="Find a drink" aria-label="Find a drink or ingredient" value="${esc(SMq)}" autocomplete="off" autocorrect="off" spellcheck="false">
   <div class="sm-cats" role="group" aria-label="Spirit">${['', ...cats].map(c => `<button type="button" data-smcat="${esc(c)}" aria-pressed="${SMcat === c}">${esc(c ? c.replace(' and Champagne', '').replace(' and cognac', '') : 'All')}</button>`).join('')}</div>
   <div id="sm-list">${smTiles(all, s, sp)}</div>`;
};
let SMq = '', SMcat = '';
const smTiles = (all, s, sp) => {
  const f = window.BPFind.filter(all.filter(d => !SMcat || d.sp.includes(SMcat)), SMq, d => d.text), list = f.list;
  if (!list.length) return `<p class="sm-big">No match on tonight's menu${SMcat ? ` under ${esc(SMcat)}` : ''}.</p>`;
  return `<div class="sm-grid">${list.map(d => { const o = outFor(d, s.out); return `<button type="button" class="sm-tile${o?.drink ? ' out' : o ? ' low' : ''}${sp.includes(d) ? ' sp' : ''}" data-smd="${esc(d.id)}"><b>${esc(d.name)}</b><small>${o?.drink ? "86'd" : o ? noText(o) : esc(d.glass || '')}</small></button>`; }).join('')}</div>`;
};
const smRedraw = () => {
  const s = shift(), sp = s.specials.map(x => SC().byId[x.drink]).filter(Boolean), l = $('#sm-list'); if (!l) return;
  l.innerHTML = smTiles([...sp, ...menu().filter(d => !sp.includes(d)).sort((a, b) => a.name.localeCompare(b.name))], s, sp);
};
document.addEventListener('input', e => { if (e.target.matches?.('[data-smq]')) { SMq = e.target.value; smRedraw(); } });
const smSpec = d => {
  if (!d) { SMdrink = null; return smMenu(); }
  const o = outFor(d);
  const steps = (d.steps || []).length ? d.steps : [];
  return `<button type="button" class="sm-back" data-smback>‹ All drinks</button>
   <h2 class="sm-name">${esc(d.name)}</h2>
   ${o ? `<p class="sm-warn">${o.drink ? "86'd tonight" : noText(o)}${(o.drink || o.ing).note ? ': ' + esc((o.drink || o.ing).note) : ''}</p>` : ''}
   <div class="sm-facts"><span><small>Glass</small>${esc(d.glass || '-')}</span><span><small>Ice</small>${esc(d.ice || '-')}</span><span><small>Method</small>${esc(d.method || '-')}</span></div>
   <ul class="sm-ings">${d.ings.map(i => `<li><b>${esc(SC().amt(i, 'ml'))}</b><span>${esc(i.n)}</span></li>`).join('')}</ul>
   <p class="sm-garnish"><small>Garnish</small>${esc(d.garnish || 'None')}</p>
   ${steps.length ? `<ol class="sm-steps">${steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
   ${guideLink(d)}`;
};
const guideLink = d => { const g = window.BPGuides?.forDrink?.(d) || []; return g.length ? `<p class="sm-guides">${g.map(x => `<a class="sm-btn alt" href="#guide-${esc(x.id)}">How to ${esc(x.t.toLowerCase())}</a>`).join('')}</p>` : ''; };

// Batch maths: ingredients that keep go in the batch; citrus, egg, dairy and fizz are added per serve.
const FRESH = /juice|egg|cream|milk|soda|tonic|cola|lemonade|ginger (ale|beer)|prosecco|champagne|cava|sparkling|wine|top|fill|mint|puree|purée|aquafaba|foam|coffee|espresso|fruit|berr|cucumber|basil|lime\b|lemon\b/i;
const batchable = d => d && d.ings.some(i => ml(i) > 0 && !FRESH.test(i.n + ' ' + i.a));
const smBatch = () => {
  const ds = menu().concat(SC().D.filter(d => !menu().includes(d))).filter(batchable);
  if (!BT.drink || !SC().byId[BT.drink]) BT.drink = ds[0]?.id || '';
  const d = SC().byId[BT.drink];
  const inB = d ? d.ings.filter(i => ml(i) > 0 && !FRESH.test(i.n + ' ' + i.a)) : [];
  const perServe = d ? d.ings.filter(i => !inB.includes(i)) : [];
  const spirit = inB.reduce((t, i) => t + ml(i), 0) * BT.serves, water = spirit * BT.dil / 100, total = spirit + water;
  const bottles = total / BT.bottle, perPour = (total / Math.max(1, BT.serves));
  const step = (k, v, lab, min, max, inc) => `<div class="sm-step"><span>${lab}</span><button type="button" data-smstep="${k}:${-inc}" aria-label="Less">−</button><output>${v}${k === 'dil' ? '%' : ''}</output><button type="button" data-smstep="${k}:${inc}" aria-label="More">+</button></div>`;
  return `<label class="sm-label">Drink<select data-bt="drink">${ds.map(x => `<option value="${esc(x.id)}" ${x.id === BT.drink ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
   ${step('serves', BT.serves, 'Serves', 1, 500, BT.serves >= 50 ? 10 : 5)}
   ${step('dil', BT.dil, 'Water (dilution)', 0, 40, 5)}
   <div class="sm-seg">${[[700, '70cl'], [1000, '1 litre'], [500, '50cl']].map(([v, l]) => `<button type="button" aria-pressed="${BT.bottle === v}" data-btbottle="${v}">${l} bottles</button>`).join('')}</div>
   ${d ? `<table class="sm-table"><tbody>${inB.map(i => `<tr><td>${esc(i.n)}</td><td><b>${r1(ml(i) * BT.serves)} ml</b></td><td>${(ml(i) * BT.serves / BT.bottle).toFixed(2)} btl</td></tr>`).join('')}
    ${water ? `<tr><td>Water (for dilution)</td><td><b>${Math.round(water)} ml</b></td><td></td></tr>` : ''}
    <tr class="sm-total"><td>Total batch</td><td><b>${Math.round(total)} ml</b></td><td>${bottles.toFixed(1)} btl</td></tr></tbody></table>
   <p class="sm-big">Pour <b>${Math.round(perPour)} ml</b> of batch per drink${perServe.length ? `, then add fresh: ${perServe.map(i => `${esc(SC().amt(i, 'ml'))} ${esc(i.n)}`).join(', ')}` : ''}.</p>
   <p class="muted">${BT.dil ? 'Water stands in for the melt from shaking or stirring, so a batched stirred drink can go straight over ice or into a chilled glass. Shaken drinks: set water to 0, as the shake adds it.' : 'No water added: shake or stir each serve as normal.'} Label the bottle with the name, date and your initials, and keep it in the fridge.</p>` : '<p>No batchable drinks on the menu.</p>'}`;
};
// Sugar dissolves to about 0.63 ml per gram, so a 1:1 syrup made with 1 kg sugar and 1 litre water gives about 1.63 litres.
const SYRUPS = [
  {k: 'simple', n: 'Sugar syrup 1:1', r: 1, s: 'white caster sugar', how: 'Stir into hot (not boiling) water until clear. Cool, bottle, label. Fridge: 4 weeks.'},
  {k: 'rich', n: 'Rich syrup 2:1', r: 2, s: 'white sugar', how: 'Warm gently and stir until fully clear. Fridge: 6 weeks.'},
  {k: 'demerara', n: 'Demerara syrup 2:1', r: 2, s: 'demerara sugar', how: 'For Old Fashioneds and tiki. Warm gently until clear. Fridge: 6 weeks.'},
  {k: 'honey', n: 'Honey syrup 3:1', r: 3, s: 'honey', vol: true, how: 'Three parts honey to one part warm water by volume. Stir until loose. Fridge: 4 weeks.'},
  {k: 'agave', n: 'Agave syrup 1:1', r: 1, s: 'agave nectar', vol: true, how: 'Equal parts agave and warm water by volume. Fridge: 4 weeks.'},
  {k: 'saline', n: 'Saline 20%', r: 0.25, s: 'fine sea salt', how: 'Dissolve the salt in the water. Use a dash or two. Keeps for months.'}
];
const JUICE = [['Limes', 25], ['Lemons', 35], ['Oranges', 70], ['Pink grapefruit', 150]];
const SY = {k: 'simple', vol: 1000, juice: 500};
const smSyrup = () => {
  const y = SYRUPS.find(x => x.k === SY.k) || SYRUPS[0];
  let water, other;
  if (y.vol) { other = SY.vol * y.r / (y.r + 1); water = SY.vol - other; }
  else if (y.k === 'saline') { water = SY.vol / 1.07; other = water * y.r; }
  else { water = SY.vol / (1 + 0.63 * y.r); other = water * y.r; }
  const unit = y.vol ? 'ml' : 'g';
  return `<h3>Syrups</h3><div class="sm-seg wrapit">${SYRUPS.map(x => `<button type="button" aria-pressed="${x.k === SY.k}" data-sy="${x.k}">${esc(x.n)}</button>`).join('')}</div>
   <div class="sm-step"><span>Make</span><button type="button" data-systep="vol:-250" aria-label="Less">−</button><output>${SY.vol >= 1000 ? r1(SY.vol / 1000) + ' L' : SY.vol + ' ml'}</output><button type="button" data-systep="vol:250" aria-label="More">+</button></div>
   <p class="sm-big"><b>${Math.round(other)} ${unit}</b> ${esc(y.s)} + <b>${Math.round(water)} ml</b> water</p><p class="muted">${esc(y.how)}</p>
   <h3>Fresh juice</h3><div class="sm-step"><span>Juice needed</span><button type="button" data-systep="juice:-250" aria-label="Less">−</button><output>${SY.juice >= 1000 ? r1(SY.juice / 1000) + ' L' : SY.juice + ' ml'}</output><button type="button" data-systep="juice:250" aria-label="More">+</button></div>
   <table class="sm-table"><tbody>${JUICE.map(([n, y]) => `<tr><td>${n}</td><td><b>${Math.ceil(SY.juice / y)}</b></td><td>about ${y} ml each</td></tr>`).join('')}</tbody></table>
   <p class="muted">Yields are averages for fruit at room temperature: roll each one on the board before cutting. Juice the same day; citrus tastes flat after about 24 hours.</p>`;
};
const smOut = () => {
  const s = shift(), ed = teamEdit();
  return `<h3>86'd tonight</h3>${s.out.length ? `<ul class="sm-outs">${s.out.map(o => `<li><span><b>${esc(o.item)}</b>${o.note ? `<small>${esc(o.note)}</small>` : ''}</span>${ed ? `<button type="button" class="sm-btn alt" data-smon="${esc(o.id)}">Back on</button>` : ''}</li>`).join('')}</ul>` : '<p class="sm-big">Nothing 86\'d. Everything is on.</p>'}
   ${ed ? `<form class="sm-add" data-smadd><input name="item" list="sm-items" placeholder="Drink or ingredient" aria-label="What ran out" required><button class="sm-btn" type="submit">86 it</button></form><datalist id="sm-items">${window.BPIng.pickList(menu()).map(n => `<option value="${esc(n)}">`).join('')}</datalist>${lastOut()}` : '<p class="muted">Only your manager can change the 86 list once you are on a team. Shout it, and they will add it.</p>'}`;
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-t86],[data-smcat],[data-smtab],[data-smd],[data-smback],[data-smstep],[data-btbottle],[data-sy],[data-systep],[data-smon]'); if (!t) return;
  const ds = t.dataset;
  if (ds.t86) return toggle86(ds.t86);
  if ('smcat' in ds) { SMcat = SMcat === ds.smcat ? '' : ds.smcat; document.querySelectorAll('[data-smcat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.smcat === SMcat)); smRedraw(); return; }
  if (ds.smtab) { SMtab = ds.smtab; SMdrink = null; SMq = ''; SMcat = ''; }
  else if (ds.smd) { SMdrink = ds.smd; }
  else if ('smback' in ds) SMdrink = null;
  else if (ds.smstep) { const [k, n] = ds.smstep.split(':'); BT[k] = Math.max(k === 'dil' ? 0 : 1, Math.min(k === 'dil' ? 40 : 500, BT[k] + +n)); }
  else if (ds.btbottle) BT.bottle = +ds.btbottle;
  else if (ds.sy) SY.k = ds.sy;
  else if (ds.systep) { const [k, n] = ds.systep.split(':'); SY[k] = Math.max(250, Math.min(20000, SY[k] + +n)); }
  else if (ds.smon) saveShift(s => { s.out = s.out.filter(o => o.id !== ds.smon); });
  if (cur === 'shiftmode') { VR.shiftmode(); if (ds.smd || 'smback' in ds || ds.smtab) host('shiftmode').scrollTop = 0, scrollTo(0, 0); }
});
document.addEventListener('change', e => { if (e.target.matches?.('[data-bt="drink"]')) { BT.drink = e.target.value; VR.shiftmode(); } });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-smadd]'); if (!f) return; e.preventDefault();
  const item = f.item.value.trim(); if (!item) return;
  const d = SC().D.find(x => norm(x.name) === norm(item));
  saveShift(s => { s.out.push({id: uid('o'), item: d?.name || item, drink: d?.id, note: '', at: Date.now()}); });
  toast(`${item} is 86'd.`);
});

/* ---------- drink page: a link to tonight's price ---------- */
X.drinkTop = d => {
  let s = orig.drinkTop ? orig.drinkTop(d) : '';
  const p = priceOf(d);
  if (p && menu().includes(d)) s = `<p class="tn-onmenu">On tonight's menu at <b>${money(p)}</b></p>` + s;
  return s;
};

/* =================================================================
   Quiz misses come back in the daily drill
   ================================================================= */
// SC.save(d, score 0..1) calls SCX.onScore after every quiz on a drink.
X.onScore = (d, sc, hist) => {
  try { orig.onScore?.call(X, d, sc, hist); } catch (e) { console.warn(e); }
  if (!d || typeof sc !== 'number' || sc >= 0.8) return;
  CS.update('drill', {cards: {}, days: {}, remind: '17:00', best: 0}, st => {
    st.cards ||= {};
    const c = st.cards[d.id] || {box: 0, right: 0, wrong: 0};
    c.box = Math.min(c.box || 0, 1); c.wrong = (c.wrong || 0) + 1; c.due = dayKey(); c.missed = dayKey();
    st.cards[d.id] = c; return st;
  });
};
// A "Trouble drinks" panel on the drill page: the drinks this person misses most.
const troublePanel = () => {
  const st = CS.get('drill', {cards: {}}), sc = SC(); if (!sc) return '';
  const rows = Object.entries(st.cards || {}).map(([id, c]) => ({d: sc.byId[id], c})).filter(x => x.d && x.c.wrong > 0 && (x.c.box || 0) < 3)
    .sort((a, b) => b.c.wrong - a.c.wrong || (a.c.box || 0) - (b.c.box || 0)).slice(0, 8);
  if (!rows.length) return '';
  return `<div class="panel tn-trouble"><h3>Your trouble drinks</h3><p class="muted">The drinks you miss most, in the drill and in any quiz. They keep coming back until you get them right a few days running.</p>
   <ul>${rows.map(({d, c}) => `<li><a href="#${esc(d.id)}">${esc(d.name)}</a><small>missed ${c.wrong}×${c.due && c.due <= dayKey() ? ', due today' : ''}</small></li>`).join('')}</ul></div>`;
};
const dh = host('drill');
if (dh) {
  const fix = () => { const w = dh.querySelector('.wrap.pad'); if (!w || w.querySelector('.tn-trouble') || w.querySelector('.prtop')) return; const p = troublePanel(); if (p) w.insertAdjacentHTML('beforeend', p); };
  new MutationObserver(fix).observe(dh, {childList: true});
}
}
}
