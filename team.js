/* Bar Play: bartender and manager features.
   Loaded before app.js; app.js calls SCX.init() once its helpers are on window.SC. */
{
const MV = ['team', 'menu', 'costing', 'prep', 'allergens'];
const BV = ['practice', 'training', 'mybook', 'shelf', 'events', 'profile'];
const NAV = {
  bar: [['drinks', 'Drinks'], ['techniques', 'Techniques'], ['quiz', 'Quiz'], ['practice', 'Practice'], ['freepour', 'Free pour'], ['training', 'Training'], ['mybook', 'My specs'], ['shelf', 'What can I make'], ['events', 'Events'], ['profile', 'Profile']],
  manager: [['team', 'Team'], ['menu', 'Menu'], ['costing', 'Costing'], ['prep', 'Prep'], ['allergens', 'Allergens'], ['freepour', 'Free pour'], ['drinks', 'Drinks']]
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const today = () => { const d = new Date(); return d.toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}); };
const money = n => '£' + (Math.round(n * 100) / 100).toFixed(2);
const uid = p => p + '-' + Math.random().toString(36).slice(2, 9);
let SC = null;

/* ---------- mode ---------- */
let mode = /manager(\.html)?$/i.test(location.pathname) ? 'manager' : 'bar';
const setMode = m => { mode = m; };

/* ---------- state ---------- */
const S = {specSwap: 1, menuIds: [], menuName: '', venue: '', gp: 75, vat: 20, sell: {}, allergens: {}};
let venueDrinks = [], prices = {}, scores = {}, signoffs = {};
const P = {book: [], shelf: null, profile: {}, event: null, prices: {}, course: {}};
let db = null, user = null, me = null, owner = null, names = {};
const status = {shared: 'Connecting…'};

/* ---------- private (per-person) store: device first, synced to the account when available ---------- */
const lget = (k, f) => { try { const v = localStorage.getItem('spec-p-' + k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
const lset = (k, v) => { try { localStorage.setItem('spec-p-' + k, JSON.stringify(v)); } catch (e) {} };
Object.keys(P).forEach(k => { P[k] = lget(k, P[k]); });
const pending = {}, busy = {};
const flush = async (path, key) => {
  if (busy[key]) return; busy[key] = true;
  try { while (pending[key]) { const v = pending[key]; pending[key] = null; await db.doc(path).set(v); } }
  catch (e) { console.warn('save failed', key, e); }
  busy[key] = false;
};
const timers = {};
const queue = (path, key, body, wait = 900) => {
  if (!db) return;
  pending[key] = body; clearTimeout(timers[key]); timers[key] = setTimeout(() => flush(path, key), wait);
};
const pset = (k, v) => { P[k] = v; lset(k, v); if (me) queue(`data/users/${me}/${k}`, 'p-' + k, {v}); };

/* ---------- drinks from the db and my book ---------- */
const clean = (d, src) => ({
  id: d.id, name: String(d.name || 'Untitled'), src, sec: src === 'venue' ? 'Venue' : 'Mine',
  glass: String(d.glass || ''), ice: String(d.ice || ''), method: String(d.method || 'Build'), garnish: String(d.garnish || ''),
  zero: !!d.zero, optional: String(d.optional || ''), ings: (Array.isArray(d.ings) ? d.ings : []).map(i => ({n: String(i.n || ''), a: String(i.a || '')})).filter(i => i.n),
  steps: [], notes: (Array.isArray(d.notes) ? d.notes : []).map(String).filter(Boolean), prep: [], twin: [], base: d.base || ''
});
/* Settings saved before the spec-book specs replaced the house drinks of the same name.
   Menu picks and prices move to the drink that stayed. Allergen ticks saved for the old
   house recipe are dropped, because the ingredients changed; they are worked out afresh. */
const moveSettings = x => {
  const moved = window.DRINK_MOVED || {};
  if (x.specSwap) return x;
  const o = {...x, specSwap: 1, sell: {...x.sell}, allergens: {...x.allergens}};
  o.menuIds = [...new Set((x.menuIds || []).map(id => moved[id] || id))];
  Object.entries(moved).forEach(([from, to]) => {
    if (o.sell[from] && !o.sell[to]) o.sell[to] = o.sell[from];
    delete o.sell[from];
    delete o.allergens[to];
    if (o.allergens[from]) o.allergens[to] = o.allergens[from];
    delete o.allergens[from];
  });
  return o;
};
const syncDrinks = () => {
  const {D, byId, prepD} = SC;
  for (let i = D.length - 1; i >= 0; i--) if (D[i].src === 'venue' || D[i].src === 'mine') { delete byId[D[i].id]; D.splice(i, 1); }
  [...venueDrinks.map(d => clean(d, 'venue')), ...P.book.map(d => clean(d, 'mine'))].forEach(d => { prepD(d); D.push(d); byId[d.id] = d; });
};
const refresh = () => { if (!SC) return; syncDrinks(); SC.renderList(); rerender(); };

/* ---------- ingredient maths ---------- */
const mlOf = i => {
  const a = (i.ml && /^\d/.test(i.ml) ? i.ml + 'ml' : i.a || '').toLowerCase();
  let m = /(\d+(?:\.\d+)?)\s*ml/.exec(a); if (m) return +m[1];
  m = /(\d+(?:\.\d+)?)\s*cl/.exec(a); if (m) return m[1] * 10;
  m = /(\d+(?:\.\d+)?)\s*oz/.exec(a); if (m) return m[1] * 29.6;
  m = /(\d+)\s*dash/.exec(a); if (m) return m[1] * 0.8;
  if (/dash|soak the cube/.test(a)) return /soak/.test(a) ? 1.6 : 0.8;
  if (/top|fill/.test(a)) return /prosecco|champagne|wine/i.test(i.n) ? 100 : 120;
  if (/^\s*50\s*%/.test(a)) return 75;                       // half of a 150ml flute (Mimosa)
  if (/¾ of glass/.test(a)) return 90;                       // three quarters of a 120ml fill
  if (/shot glass/.test(a)) return 50;                       // the fizz on the side
  m = /(\d+)?\s*shot/.exec(a); if (m) return (+m[1] || 1) * 25; // espresso
  if (/juice from 1\/2/.test(a)) return 12.5;
  if (/egg white/i.test(i.n) && /whole/.test(a)) return 30;
  if (/^egg$/i.test(i.n)) return 50;
  if (/ice cream/i.test(i.n)) { m = /(\d+)\s*scoop/.exec(a); if (m) return m[1] * 50; }
  m = /(\d+)?\s*bar\s*spoon/.exec(a); if (m) return (+m[1] || 1) * 5;
  return 0;
};
/* Strengths and allergens come from ingredients.js, one checked row for each ingredient. */
const ING = window.BPIng, abvOf = ING.abv;
const abv = d => {
  let vol = 0, alc = 0;
  d.ings.forEach(i => { if (/ only\b/i.test(i.a)) return; const v = mlOf(i); vol += v; alc += v * abvOf(i.n) / 100; });
  if (!vol) return null;
  const m = d.method.toLowerCase(), dil = /shake|blend/.test(m) ? .25 : /stir/.test(m) ? .2 : /build|pour/.test(m) && !/none/i.test(d.ice) ? .1 : 0;
  // One UK unit is 10ml of pure alcohol.
  return {abv: Math.round(alc / (vol * (1 + dil)) * 1000) / 10, units: Math.round(alc) / 10};
};
const ALL = ING.ALLERGENS.map(n => [n]);
const allergenLabel = n => n === 'Nuts' ? 'Tree nuts' : n;
/* What to tell a guest. A manager's own ticks win, but anything the recipe says that they left off is kept in view. */
const allergenInfo = d => {
  const auto = ING.allergens(d), set = S.allergens?.[d.id];
  if (!set) return {...auto, off: []};
  return {has: ALL.map(([n]) => n).filter(n => set.includes(n)), check: auto.check.filter(c => !set.includes(c.a)), unknown: [], off: auto.has.filter(a => !set.includes(a))};
};
const allergens = d => allergenInfo(d).has;
const checkText = x => [...x.check.map(c => `${allergenLabel(c.a)} (${c.why.join(', ')})`), ...x.unknown.map(n => `${n} (not on our list)`)].join('; ');

/* ---------- costing ---------- */
// Prices are saved under these keys, so names whose spelling was corrected keep their old key.
const OLD_KEY = [[/^(fruit|peach|raspberry|strawberry) purée$/, '$1 puree'], [/^kahlúa$/, 'kahlua'], [/^passoã$/, 'passoa'], [/^fraise des bois$/, 'fraise de bois']];
const slug = n => OLD_KEY.reduce((s, [a, b]) => s.replace(a, b), SC.norm(n).replace(/^fresh\s+/, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
// One key for each bottle, whatever the spec calls it: "Light Rum" and "White rum" share a price.
const pkey = n => slug(ING.nameOf(n));
/* Prices saved under another name for the same bottle still count. */
let aliasKeys = null;
const oldKeys = () => {
  if (aliasKeys) return aliasKeys;
  aliasKeys = {};
  ING.LIST.forEach(r => { const to = pkey(r.name); [r.name, ...r.also].forEach(a => { const k = slug(a); if (k !== to && !aliasKeys[k]) aliasKeys[k] = to; }); });
  ING.LIST.forEach(r => { delete aliasKeys[pkey(r.name)]; });
  return aliasKeys;
};
const mergePrices = t => { if (!SC) return t; Object.entries(oldKeys()).forEach(([from, to]) => { if (t[from] && !t[to]) t[to] = t[from]; }); return t; };
const forgetPrice = (t, k, drop) => { Object.entries(oldKeys()).forEach(([from, to]) => { if (to === k && t[from]) { delete t[from]; drop?.(from); } }); delete t[k]; drop?.(k); };
/* missing = no bottle price yet. loose = things not poured by the ml (fruit, mint, sugar cubes), which have no price here. */
const costOf = (d, table) => {
  let cost = 0; const missing = [], loose = [];
  d.ings.forEach(i => {
    if (/^(water|crushed ice)$/.test(ING.keyOf(i.n))) return;
    const ml = mlOf(i), p = table[pkey(i.n)], n = ING.nameOf(i.n);
    if (!ml) loose.push(n); else if (p && p.size > 0) cost += ml / p.size * p.cost; else missing.push(n);
  });
  if (d.garnish && !/^none/i.test(d.garnish)) loose.push('garnish');
  return {cost, missing, loose: [...new Set(loose)]};
};
const suggested = c => c / (1 - S.gp / 100) * (1 + S.vat / 100);
const gpAt = (c, sell) => sell > 0 ? (1 - c / (sell / (1 + S.vat / 100))) * 100 : null;

/* ---------- canonical ingredients for the shelf ---------- */
const CANON = [
  [/sloe gin/, 'Sloe gin'], [/damson gin/, 'Damson gin'], [/\bgin\b|beefeater|tanqueray|bombay/, 'Gin'], [/vanilla vodka/, 'Vanilla vodka'], [/vodka|absolut/, 'Vodka'],
  [/spiced rum/, 'Spiced rum'], [/dark rum|goslings|black rum/, 'Dark rum'], [/overproof|wray/, 'Overproof rum'], [/white rum|light rum|havana 3|bacardi/, 'White rum'], [/\brum\b|havana/, 'Aged rum'],
  [/tequila|el jimador|olmeca/, 'Tequila'], [/bourbon|wild turkey|jack daniel/, 'Bourbon'], [/\brye\b|rittenhouse/, 'Rye whiskey'], [/scotch|whisky/, 'Scotch whisky'],
  [/cognac|brandy|r[eé]my|martell/, 'Cognac or brandy'], [/cacha/, 'Cachaça'], [/cointreau|triple sec/, 'Triple sec'], [/sweet vermouth|rosso|punt e mes/, 'Sweet vermouth'], [/dry vermouth|noilly/, 'Dry vermouth'],
  [/sugar syrup|simple syrup|gomme/, 'Sugar syrup'], [/lemon juice/, 'Lemon juice'], [/lime juice/, 'Lime juice'], [/angostura/, 'Angostura bitters'], [/orange bitters/, 'Orange bitters'],
  [/egg white/, 'Egg white'], [/soda/, 'Soda water'], [/prosecco/, 'Prosecco'], [/champagne/, 'Champagne'], [/mint/, 'Mint'], [/kahl|coffee liqueur/, 'Coffee liqueur'], [/amaretto|disaronno/, 'Amaretto'],
  [/cranberry/, 'Cranberry juice'], [/pineapple juice/, 'Pineapple juice'], [/orange juice/, 'Orange juice'], [/coca.cola|\bcola\b|coke/, 'Cola'], [/ginger beer/, 'Ginger beer'], [/ginger ale/, 'Ginger ale'], [/tonic/, 'Tonic'],
  [/lime wedge|^limes?$/, 'Limes'], [/lemon wedge|^lemons?$/, 'Lemons'], [/espresso|coffee\b/, 'Espresso'], [/half & half|\bcream\b|double cream/, 'Cream'], [/milk/, 'Milk']
];
// Capitals at the start of each word; \b would also break words at accents and apostrophes ("CrèMe", "Rose'S").
const titled = s => s.replace(/(^|[\s/&(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Des) /g, m => m.toLowerCase()).replace(/ D'(\p{L})/gu, (m, a) => " d'" + a.toUpperCase()).replace(/\b(Dom|D\.o\.m)\b/, m => m.toUpperCase());
const canon = n => {
  const k = ING.find(n); if (k) return k.base;
  const s = n.toLowerCase(), r = CANON.find(([re]) => re.test(s)); return r ? r[1] : titled(SC.norm(n));
};
const BASICS = ['Sugar syrup', 'Lemon juice', 'Lime juice', 'Soda water', 'Angostura bitters', 'Egg white', 'Mint', 'Limes', 'Lemons', 'Citric', 'Water', 'Sugar', 'Ice'];

/* ---------- views ---------- */
const host = v => $('#v-' + v);
let cur = null;
const rerender = () => { if (cur && R[cur]) R[cur](); };
const gateMsg = () => `<div class="wrap pad"><h2>Manager tools</h2><p class="muted">These are for the venue's owner. Open the bartender app to train on the menu.</p><a class="btn" href="#bar">Open the bartender app</a></div>`;
const isManager = () => owner !== false;
const head = (t, p, extra = '') => `<div class="hero"><div class="wrap"><h2>${t}</h2><p>${p}</p>${extra}</div></div>`;
const drinkOpts = (sel, filter = () => true) => SC.D.filter(filter).slice().sort((a, b) => a.name.localeCompare(b.name)).map(d => `<option value="${esc(d.id)}" ${d.id === sel ? 'selected' : ''}>${esc(d.name)}${d.src === 'book' ? ' (book)' : d.src === 'venue' ? ' (venue)' : d.src === 'mine' ? ' (mine)' : ''}</option>`).join('');
const menuDrinks = () => { const ids = S.menuIds.filter(id => SC.byId[id]); return ids.length ? ids.map(id => SC.byId[id]) : SC.D.filter(d => d.src === 'house' || d.src === 'venue'); };
const menuLabel = () => S.menuIds.length ? (S.menuName || 'Current menu') : 'House menu';

const R = {};

/* ===== Practice: speed round and ticket rush ===== */
let PR = {kind: null};
const prPool = () => menuDrinks();
R.practice = () => {
  const best = P.course;
  host('practice').innerHTML = head('Speed rounds', 'Short timed drills on the ' + esc(menuLabel()).toLowerCase() + '. Good for trial shifts and competitions.') + `<div class="wrap pad">
   <div class="cards2">
    <article class="panel"><h3>Speed round</h3><p>As many quick questions as you can answer in 60 seconds: glass, ice, method, measures.</p><p class="muted">Best: <b>${best.speed || 0}</b> right</p><button class="btn" type="button" data-pr="speed">Start speed round</button></article>
    <article class="panel"><h3>Ticket rush</h3><p>Three tickets land at once. Call the glass, ice and method for each drink against the clock.</p><p class="muted">Best: <b>${best.rush ? best.rush.acc + '% in ' + best.rush.secs + 's' : 'not tried yet'}</b></p><button class="btn" type="button" data-pr="rush">Start ticket rush</button></article>
   </div><div id="prarea"></div></div>`;
  if (PR.kind) drawPR();
};
const prTick = () => {
  if (!PR.kind) return;
  const left = PR.kind === 'speed' ? Math.max(0, 60 - Math.floor((Date.now() - PR.t0) / 1000)) : Math.floor((Date.now() - PR.t0) / 1000);
  const o = $('#prclock'); if (o) o.textContent = PR.kind === 'speed' ? left + 's' : left + 's';
  if (PR.kind === 'speed' && left <= 0) endSpeed();
};
const startPR = k => {
  clearInterval(PR.iv);
  const pool = prPool();
  if (k === 'speed') PR = {kind: 'speed', t0: Date.now(), right: 0, done: 0, q: null};
  else { const ds = SC.shuffle(pool).slice(0, 3); PR = {kind: 'rush', t0: Date.now(), tickets: ds.map(d => ({d, parts: {glass: SC.choices(d.glass, pool.map(x => x.glass), 4, 'glass'), ice: SC.choices(d.ice || 'None', ['Cubed', 'Crushed', 'None', ...pool.map(x => x.ice)], 4, 'ice'), method: SC.choices(d.method, pool.map(x => x.method), 4, 'method')}, ans: {}}))}; }
  PR.iv = setInterval(prTick, 250);
  if (k === 'speed') nextSpeed(); else drawPR();
  $('#prarea')?.scrollIntoView({behavior: 'smooth', block: 'start'});
};
const nextSpeed = () => { const pool = prPool(), d = SC.shuffle(pool)[0]; const f = SC.QUICK[Math.floor(Math.random() * 4)]; PR.q = {d, qq: f(d, pool.filter(x => x !== d))}; drawPR(); };
const endSpeed = () => {
  clearInterval(PR.iv); const r = PR.right;
  const c = {...P.course}; if (r > (c.speed || 0)) c.speed = r; pset('course', c); pushScore();
  PR = {kind: null, last: `<div class="panel result"><h3>Time.</h3><p class="big">${r}</p><p>right out of ${PR.done} answered.${r >= 15 ? ' That passes the training target of 15.' : ' The training target is 15.'}</p><button class="btn" type="button" data-pr="speed">Go again</button></div>`};
  R.practice(); $('#prarea').innerHTML = PR.last;
};
const drawPR = () => {
  const a = $('#prarea'); if (!a) return;
  if (PR.kind === 'speed') {
    const {qq} = PR.q;
    a.innerHTML = `<div class="panel"><div class="prtop"><b id="prclock">60s</b><span>${PR.right} right</span></div><h3 class="q">${esc(qq.q)}</h3><div class="opts col">${qq.o.map((o, k) => `<button type="button" class="opt" data-sq="${k}">${esc(o)}</button>`).join('')}</div></div>`;
  } else if (PR.kind === 'rush') {
    a.innerHTML = `<div class="panel"><div class="prtop"><b id="prclock">0s</b><span>Tap one answer in each row, then send the tickets.</span></div><div class="tickets">${PR.tickets.map((t, ti) => `<div class="ticket"><b>${esc(t.d.name)}</b>${['glass', 'ice', 'method'].map(p => `<div class="trow"><span>${p[0].toUpperCase() + p.slice(1)}</span><div class="opts">${t.parts[p].map((o, k) => `<button type="button" class="opt sm" aria-pressed="${t.ans[p] === k}" data-tk="${ti}" data-p="${p}" data-k="${k}">${esc(o)}</button>`).join('')}</div></div>`).join('')}</div>`).join('')}</div><button class="btn" type="button" id="rushgo">Send the tickets</button></div>`;
  }
  prTick();
};
const endRush = () => {
  clearInterval(PR.iv);
  const secs = Math.round((Date.now() - PR.t0) / 1000); let right = 0, total = 0;
  const rows = PR.tickets.map(t => { const want = {glass: t.d.glass, ice: t.d.ice || 'None', method: t.d.method}; const r = ['glass', 'ice', 'method'].map(p => { total++; const ok = t.parts[p][t.ans[p]] === want[p]; if (ok) right++; return `<li class="${ok ? 'okc' : 'noc'}">${p}: ${esc(want[p])}${ok ? '' : ` <span class="muted">(you said ${esc(t.parts[p][t.ans[p]] ?? 'nothing')})</span>`}</li>`; }); SC.save(t.d, r.filter(x => x.startsWith('<li class="okc')).length / 3); return `<div class="ticket"><b><a href="#${esc(t.d.id)}">${esc(t.d.name)}</a></b><ul>${r.join('')}</ul></div>`; });
  const acc = Math.round(right / total * 100);
  const c = {...P.course}; const b = c.rush; if (!b || acc > b.acc || (acc === b.acc && secs < b.secs)) c.rush = {acc, secs}; pset('course', c); pushScore();
  PR = {kind: null};
  R.practice(); $('#prarea').innerHTML = `<div class="panel result"><h3>${acc}% in ${secs} seconds</h3><div class="tickets">${rows.join('')}</div>${acc >= 80 ? '<p>That passes the training target of 80%.</p>' : '<p>The training target is 80%.</p>'}<button class="btn" type="button" data-pr="rush">New tickets</button></div>`;
};
document.addEventListener('click', e => {
  const s = e.target.closest('[data-pr]'); if (s) return startPR(s.dataset.pr);
  const q = e.target.closest('[data-sq]');
  if (q && PR.kind === 'speed') { const ok = PR.q.qq.o[+q.dataset.sq] === PR.q.qq.a; PR.done++; if (ok) PR.right++; SC.save(PR.q.d, ok ? 1 : 0); q.classList.add(ok ? 'ok' : 'no'); setTimeout(() => PR.kind === 'speed' && nextSpeed(), ok ? 150 : 650); return; }
  const t = e.target.closest('[data-tk]');
  if (t && PR.kind === 'rush') { PR.tickets[+t.dataset.tk].ans[t.dataset.p] = +t.dataset.k; drawPR(); return; }
  if (e.target.id === 'rushgo' && PR.kind === 'rush') endRush();
});

/* ===== Training path ===== */
const STEPS = [
  {k: 'glass', t: 'Glassware, ice and the bar layout', p: 'Read the build, shake and stir cards so you know which glass and ice each method needs.', link: '#techniques', manual: true},
  {k: 'tech', t: 'Five core techniques', p: 'Shake, stir, build, muddle and float. Watch the demos on each card, then practise with water.', link: '#tech-shake', manual: true},
  {k: 'menu', t: 'Learn the menu specs', p: 'Score 90% or more on the full spec test for 9 out of 10 drinks on the menu.', link: '#quiz'},
  {k: 'speed', t: 'Speed round', p: 'Get 15 right in a 60-second speed round.', link: '#practice'},
  {k: 'rush', t: 'Ticket rush', p: 'Send a ticket rush with 80% or more right.', link: '#practice'},
  {k: 'sign', t: 'Manager sign-off', p: 'Your manager watches you make three drinks from the menu and signs you off in their app.'}
];
const progress = () => {
  const h = SC.hist(), md = menuDrinks(), mastered = md.filter(d => h[d.id]?.full >= .9).length;
  const c = P.course;
  return {
    glass: !!c.glass, tech: !!c.tech, menu: md.length && mastered / md.length >= .9, speed: (c.speed || 0) >= 15, rush: (c.rush?.acc || 0) >= 80, sign: !!(me && signoffs[me]),
    mastered, of: md.length
  };
};
R.training = () => {
  const pr = progress(), done = STEPS.filter(s => pr[s.k]).length, all = done === STEPS.length;
  const name = P.profile.name || '';
  host('training').innerHTML = head('Training path', `Six steps from first shift to signed off on the ${esc(menuLabel()).toLowerCase()}. ${done} of ${STEPS.length} done.`, `<div class="pbar"><i style="width:${done / STEPS.length * 100}%"></i></div>`) + `<div class="wrap pad">
   <ol class="path">${STEPS.map(s => `<li class="${pr[s.k] ? 'done' : ''}"><div><h3>${esc(s.t)}</h3><p>${esc(s.p)}${s.k === 'menu' ? ` <b>${pr.mastered} of ${pr.of}</b> so far.` : ''}${s.k === 'speed' ? ` Best: <b>${P.course.speed || 0}</b>.` : ''}${s.k === 'rush' && P.course.rush ? ` Best: <b>${P.course.rush.acc}%</b>.` : ''}</p>
     <div class="actions">${s.link ? `<a class="btn alt" href="${s.link}">Go</a>` : ''}${s.manual ? `<button class="btn ${pr[s.k] ? 'alt' : ''}" type="button" data-step="${s.k}">${pr[s.k] ? 'Done ✓' : 'Mark as done'}</button>` : ''}${s.k === 'sign' ? `<span class="muted">${pr.sign ? 'Signed off ✓' : me ? 'Waiting for your manager.' : 'Needs you signed in to the shared app.'}</span>` : ''}</div></div></li>`).join('')}</ol>
   ${all ? `<div class="cert" id="cert"><small>Certificate of completion</small><h2>${esc(name || 'Bartender')}</h2><p>has completed the ${esc(S.venue || 'house')} bar training path and is signed off on the ${esc(menuLabel()).toLowerCase()}.</p><p class="muted">${today()}</p></div><p class="muted">Take a screenshot to keep it. ${name ? '' : 'Add your name on the <a href="#profile">Profile</a> page to put it on the certificate.'}</p>` : '<p class="muted">Finish every step to unlock your certificate.</p>'}
  </div>`;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b) return; const c = {...P.course}; c[b.dataset.step] = !c[b.dataset.step]; pset('course', c); pushScore(); R.training(); });

/* ===== My spec book (also used by the manager's venue specs) ===== */
const formHTML = (d, who) => `<form class="panel specform" id="${who}form">
  <h3>${d.id && !d.base ? 'Edit spec' : d.base ? 'Your version of ' + esc(d.name) : 'New spec'}</h3>
  <div class="f2"><label>Name<input id="${who}-name" required value="${esc(d.name || '')}"></label>
  <label>Glass<input id="${who}-glass" list="glasses" value="${esc(d.glass || '')}"></label>
  <label>Ice<input id="${who}-ice" list="ices" value="${esc(d.ice || '')}"></label>
  <label>Method<input id="${who}-method" list="methods" value="${esc(d.method || '')}" placeholder="Shake & Fine Strain"></label>
  <label>Garnish<input id="${who}-garnish" value="${esc(d.garnish || '')}"></label></div>
  <label>Ingredients, one per line with the measure first<textarea id="${who}-ings" rows="6" placeholder="50ml Gin&#10;25ml Lemon juice&#10;12.5ml Sugar syrup&#10;Top Soda">${esc((d.ings || []).map(i => (i.a + ' ' + i.n).trim()).join('\n'))}</textarea></label>
  <label>Notes<textarea id="${who}-notes" rows="2">${esc((d.notes || []).join('\n'))}</textarea></label>
  ${who === 'vs' ? `<label class="tick"><input type="checkbox" id="vs-zero" ${d.zero ? 'checked' : ''}> Alcohol-free: every ingredient is 0.05% ABV or less</label>` : ''}
  <div class="actions"><button class="btn" type="submit">Save spec</button><a class="btn alt" href="#${who === 'mb' ? 'mybook' : 'menu'}">Cancel</a>${d.id && !d.base ? `<button class="btn alt danger" type="button" data-del="${who}" data-id="${esc(d.id)}">Delete</button>` : ''}</div>
</form>`;
const datalists = () => {
  const u = k => [...new Set(SC.D.map(d => d[k]).filter(Boolean))].sort();
  return `<datalist id="glasses">${u('glass').map(g => `<option value="${esc(g)}">`).join('')}</datalist><datalist id="ices">${u('ice').map(g => `<option value="${esc(g)}">`).join('')}</datalist><datalist id="methods">${u('method').map(g => `<option value="${esc(g)}">`).join('')}</datalist>`;
};
const readForm = who => {
  const v = k => document.getElementById(`${who}-${k}`).value.trim();
  const ings = v('ings').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = /^((?:\d+(?:[.,]\d+)?\s*(?:ml|cl|oz|dash(?:es)?|barspoons?|bsp|tsp|pcs?|leaves|wedges?|slices?)?)|top|fill|top up|splash|dash|pinch|handful)\s+(.+)$/i.exec(l);
    return m ? {a: m[1].replace(',', '.').replace(/^(\d+(?:\.\d+)?)\s+ml$/i, '$1ml'), n: m[2]} : {a: '', n: l};
  });
  return {name: v('name'), glass: v('glass'), ice: v('ice'), method: v('method') || 'Build', garnish: v('garnish'), ings, notes: v('notes').split('\n').map(s => s.trim()).filter(Boolean)};
};
let editing = null;
R.mybook = () => {
  const list = P.book.slice().sort((a, b) => a.name.localeCompare(b.name));
  host('mybook').innerHTML = head('My specs', 'Your own recipes and your tweaks to house specs. They stay private to you, and show up in Drinks, the quiz and events. Copy one to share it.') + `<div class="wrap pad">${datalists()}
   ${editing ? formHTML(editing, 'mb') : `<div class="actions"><a class="btn" href="#mybook-new">Add a spec</a><span class="muted">Or open any drink and tap “Save my version”.</span></div>`}
   <div class="grid">${list.map(d => { const x = SC.byId[d.id]; return x ? `<div class="card">${`<a href="#${esc(d.id)}" class="cardlink">${SC.pic(x)}<b>${esc(d.name)}</b></a>`}<small>${esc(x.method)} · ${esc(x.glass || 'No glass set')}</small><span class="row"><a href="#mybook-${esc(d.id)}">Edit</a> <button type="button" class="link" data-copy="${esc(d.id)}">Copy</button></span></div>` : ''; }).join('') || '<p class="muted">No specs yet.</p>'}</div>
  </div>`;
};
const specText = d => `${d.name}\nGlass: ${d.glass || '-'} | Ice: ${d.ice || '-'} | Method: ${d.method || '-'}\n${d.ings.map(i => `${i.a} ${i.n}`.trim()).join('\n')}\nGarnish: ${d.garnish || 'None'}${d.notes.length ? '\n' + d.notes.join('\n') : ''}`;
const copy = async (txt, btn) => { try { await navigator.clipboard.writeText(txt); btn.textContent = 'Copied'; } catch (e) { btn.textContent = 'Copy blocked: select and copy by hand'; } setTimeout(() => { btn.textContent = btn.dataset.label || 'Copy'; }, 2200); };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (c) { const d = SC.byId[c.dataset.copy]; if (d) copy(specText(d), c); }
  const x = e.target.closest('[data-del]');
  if (x) {
    if (x.dataset.armed !== '1') { x.dataset.armed = '1'; x.textContent = 'Tap again to delete'; return; }
    if (x.dataset.del === 'mb') { pset('book', P.book.filter(d => d.id !== x.dataset.id)); editing = null; refresh(); location.hash = 'mybook'; }
    else { venueDrinks = venueDrinks.filter(d => d.id !== x.dataset.id); db?.doc('menu/' + x.dataset.id).delete().catch(err => console.warn(err)); S.menuIds = S.menuIds.filter(i => i !== x.dataset.id); saveSettings(); vediting = null; refresh(); location.hash = 'menu'; }
  }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'mbform') {
    e.preventDefault(); const f = readForm('mb'); if (!f.name) return;
    const id = editing.id && !editing.base ? editing.id : uid('my');
    const rec = {...f, id, base: editing.base || ''};
    pset('book', [...P.book.filter(d => d.id !== id), rec]); editing = null; refresh(); location.hash = id;
  }
  if (e.target.id === 'vsform') {
    e.preventDefault(); const f = readForm('vs'); if (!f.name) return;
    const id = vediting.id && !vediting.base ? vediting.id : uid('venue');
    const rec = {...f, id, zero: !!document.getElementById('vs-zero')?.checked};
    venueDrinks = [...venueDrinks.filter(d => d.id !== id), rec];
    db?.doc('menu/' + id).set({...rec, at: Date.now()}).catch(err => { console.warn(err); flash('Could not save to the shared menu.'); });
    if (!S.menuIds.includes(id)) { S.menuIds = [...S.menuIds, id]; saveSettings(); }
    vediting = null; refresh(); location.hash = 'menu';
  }
});

/* ===== What can I make ===== */
let shelfQ = '';
const drinkNeeds = d => [...new Set(d.ings.filter(i => !/garnish/i.test(i.n)).map(i => canon(i.n)))];
// Ticks saved under an older spelling of a name still count.
const shelfSet = () => { const now = Object.fromEntries(SC.D.flatMap(drinkNeeds).map(n => [SC.fold(n), n])); return new Set((P.shelf || BASICS).map(n => now[SC.fold(n)] || n)); };
R.shelf = () => {
  const have = shelfSet();
  const counts = {}; SC.D.forEach(d => drinkNeeds(d).forEach(n => { counts[n] = (counts[n] || 0) + 1; }));
  const ings = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  const q = SC.fold(shelfQ), shown = ings.filter(n => !q || SC.fold(n).includes(q));
  const res = SC.D.map(d => ({d, miss: drinkNeeds(d).filter(n => !have.has(n))}));
  const ready = res.filter(r => !r.miss.length), one = res.filter(r => r.miss.length === 1);
  const extra = {}; one.forEach(r => { extra[r.miss[0]] = (extra[r.miss[0]] || 0) + 1; });
  const buy = Object.entries(extra).sort((a, b) => b[1] - a[1]).slice(0, 5);
  host('shelf').innerHTML = head('What can I make?', 'Tick the bottles and fresh stuff you have. Basics like citrus, sugar syrup and soda start ticked.') + `<div class="wrap pad split">
   <div class="panel"><div class="search"><input id="shelfq" type="search" placeholder="Find an ingredient" value="${esc(shelfQ)}" aria-label="Find an ingredient"></div>
    <p class="muted">${have.size} ticked · <button type="button" class="link" id="shelfclear">Clear all</button> · <button type="button" class="link" id="shelfbasics">Basics only</button></p>
    <div class="ticks">${shown.slice(0, 160).map(n => `<label class="tick"><input type="checkbox" data-ing="${esc(n)}" ${have.has(n) ? 'checked' : ''}> ${esc(n)} <small>${counts[n]}</small></label>`).join('')}</div></div>
   <div><h3>You can make ${ready.length}</h3><div class="mini">${ready.map(r => `<a href="#${esc(r.d.id)}">${esc(r.d.name)}</a>`).join('') || '<p class="muted">Nothing yet. Tick a spirit or two.</p>'}</div>
    ${buy.length ? `<h3>Best next bottle</h3><div class="bars">${buy.map(([n, c]) => `<div class="barrow"><span>${esc(n)}</span><i style="width:${c / buy[0][1] * 100}%"></i><b>+${c}</b></div>`).join('')}</div>` : ''}
    <h3>One ingredient short (${one.length})</h3><div class="mini">${one.slice(0, 60).map(r => `<a href="#${esc(r.d.id)}">${esc(r.d.name)} <small>needs ${esc(r.miss[0])}</small></a>`).join('')}</div></div>
  </div>`;
};
document.addEventListener('change', e => { const c = e.target.closest('[data-ing]'); if (!c) return; const h = shelfSet(); c.checked ? h.add(c.dataset.ing) : h.delete(c.dataset.ing); pset('shelf', [...h]); keepFocus(() => R.shelf(), '[data-ing="' + CSS.escape(c.dataset.ing) + '"]'); });
document.addEventListener('input', e => { if (e.target.id === 'shelfq') { shelfQ = e.target.value; keepFocus(() => R.shelf(), '#shelfq'); } });
document.addEventListener('click', e => { if (e.target.id === 'shelfclear') { pset('shelf', []); R.shelf(); } if (e.target.id === 'shelfbasics') { pset('shelf', [...BASICS]); R.shelf(); } });
const keepFocus = (fn, sel) => { const y = scrollY, a = document.activeElement, pos = a?.selectionStart; fn(); const n = document.querySelector(sel); if (n) { n.focus({preventScroll: true}); if (pos != null && n.setSelectionRange) try { n.setSelectionRange(pos, pos); } catch (e) {} } scrollTo(0, y); };

/* ===== Events (bartender) ===== */
const BOTTLE = n => /prosecco|champagne|wine|cava/i.test(n) ? 750 : /juice|syrup|cordial|soda|tonic|cola|lemonade|ginger|water|puree|purée|milk|cream|sprite/i.test(n) ? 1000 : 700;
const shopping = (items, perHead, guests) => {
  const totalServes = guests * perHead, each = items.length ? totalServes / items.length : 0, need = {}, garn = {};
  items.forEach(d => { d.ings.forEach(i => { const ml = mlOf(i); const k = canon(i.n); if (ml) need[k] = (need[k] || 0) + ml * each; else garn[k] = (garn[k] || 0) + Math.ceil(each); }); if (d.garnish && !/^none/i.test(d.garnish)) garn[d.garnish] = (garn[d.garnish] || 0) + Math.ceil(each); });
  return {each, totalServes, need, garn};
};
R.events = () => {
  const E = P.event || {name: 'Private party', guests: 40, hours: 4, perHead: 4, ids: menuDrinks().slice(0, 3).map(d => d.id), rate: 15, staff: 2, markup: 30};
  if (!P.event) P.event = E;
  const items = E.ids.map(id => SC.byId[id]).filter(Boolean);
  const sh = shopping(items, E.perHead, E.guests);
  const myP = mergePrices({...P.prices});
  let stock = 0; const rows = Object.entries(sh.need).sort((a, b) => b[1] - a[1]).map(([k, ml]) => { const p = myP[pkey(k)], size = p?.size || BOTTLE(k), bottles = Math.ceil(ml / size), c = p ? bottles * p.cost : 0; stock += c; return {k, ml, size, bottles, c, p}; });
  const labour = E.staff * E.hours * E.rate, quote = (stock + labour) * (1 + E.markup / 100);
  host('events').innerHTML = head('Event planner', 'Batch specs, a shopping list and a quote for private gigs. Bottle prices here are your own and stay private.') + `<div class="wrap pad split">
   <form class="panel" id="evform">
    <label>Event<input id="ev-name" value="${esc(E.name)}"></label>
    <div class="f3"><label>Guests<input id="ev-guests" type="number" min="1" value="${E.guests}"></label><label>Hours<input id="ev-hours" type="number" min="1" step="0.5" value="${E.hours}"></label><label>Drinks per guest<input id="ev-perHead" type="number" min="1" step="0.5" value="${E.perHead}"></label></div>
    <div class="f3"><label>Bartenders<input id="ev-staff" type="number" min="1" value="${E.staff}"></label><label>Rate per hour (£)<input id="ev-rate" type="number" min="0" step="0.5" value="${E.rate}"></label><label>Markup %<input id="ev-markup" type="number" min="0" value="${E.markup}"></label></div>
    <label>Add a drink<select id="ev-add"><option value="">Choose a drink…</option>${drinkOpts('', d => !E.ids.includes(d.id))}</select></label>
    <div class="chips wrapchips">${items.map(d => `<button type="button" class="chip" data-evdel="${esc(d.id)}" aria-label="Remove ${esc(d.name)}">${esc(d.name)} ✕</button>`).join('') || '<span class="muted">No drinks yet.</span>'}</div>
   </form>
   <div>
    <div class="stats"><div><b>${Math.round(sh.totalServes)}</b><span>drinks in total</span></div><div><b>${Math.round(sh.each)}</b><span>of each cocktail</span></div><div><b>${money(quote)}</b><span>quote, ${money(quote / Math.max(1, E.guests))} a head</span></div></div>
    <h3>Shopping list</h3>
    <table class="stack"><thead><tr><th>Ingredient</th><th>Needed</th><th>Buy</th><th>Bottle £</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.k)}</td><td>${(r.ml / 1000).toFixed(2)} L</td><td>${r.bottles} × ${r.size >= 1000 ? r.size / 1000 + 'L' : r.size / 10 + 'cl'}</td><td><input class="pin" type="number" min="0" step="0.01" aria-label="Price of ${esc(r.k)} bottle" data-myprice="${esc(pkey(r.k))}" data-size="${r.size}" value="${r.p ? r.p.cost : ''}" placeholder="£"></td></tr>`).join('')}</tbody></table>
    ${Object.keys(sh.garn).length ? `<p><b>Garnish and fresh:</b> ${Object.entries(sh.garn).map(([k, n]) => `${esc(k)} ×${n}`).join(', ')}</p>` : ''}
    <p><b>Ice:</b> about ${Math.ceil(E.guests * 1.5)} kg (1.5 kg a guest, more in summer).</p>
    <p class="muted">Stock ${money(stock)}${rows.some(r => !r.p) ? ' so far: add bottle prices to cost the rest' : ''} · Labour ${money(labour)} · Markup ${E.markup}%.</p>
    <div class="actions"><button class="btn" type="button" id="evcopy" data-label="Copy shopping list and quote">Copy shopping list and quote</button></div>
    <h3>Batch specs</h3>${items.map(d => `<div class="note"><b>${esc(d.name)} × ${Math.round(sh.each)}</b><br>${d.ings.map(i => { const ml = mlOf(i); return ml ? `${(ml * sh.each / 1000).toFixed(2)} L ${esc(i.n)}` : `${esc(i.a)} ${esc(i.n)} per drink`; }).join('<br>')}</div>`).join('')}
   </div></div>`;
  host('events').dataset.txt = `${E.name}: ${E.guests} guests, ${E.hours} hours\nDrinks: ${items.map(d => d.name).join(', ')} (${Math.round(sh.each)} of each)\n\nShopping list\n${rows.map(r => `${r.k}: ${r.bottles} x ${r.size}ml`).join('\n')}\nIce: ${Math.ceil(E.guests * 1.5)} kg\n\nQuote: ${money(quote)} (${money(quote / Math.max(1, E.guests))} a head)`;
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id?.startsWith('ev-') && t.id !== 'ev-add') { const E = {...P.event}; const k = t.id.slice(3); E[k] = t.type === 'number' ? Math.max(0, +t.value || 0) : t.value; pset('event', E); keepFocus(() => R.events(), '#' + t.id); }
  if (t.id === 'ev-add' && t.value) { const E = {...P.event, ids: [...P.event.ids, t.value]}; pset('event', E); R.events(); }
  if (t.dataset?.myprice) { const pr = {...P.prices}; if (t.value === '') forgetPrice(pr, t.dataset.myprice); else pr[t.dataset.myprice] = {cost: +t.value, size: +t.dataset.size}; pset('prices', pr); keepFocus(() => R.events(), `[data-myprice="${t.dataset.myprice}"]`); }
});
document.addEventListener('click', e => {
  const d = e.target.closest('[data-evdel]'); if (d) { pset('event', {...P.event, ids: P.event.ids.filter(i => i !== d.dataset.evdel)}); R.events(); }
  if (e.target.id === 'evcopy') copy(host('events').dataset.txt, e.target);
});

/* ===== Profile / CV ===== */
const badges = () => {
  const h = SC.hist(), pr = progress(), b = [];
  const right = Object.values(h).filter(x => x.full >= .9).length;
  if (pr.sign) b.push('Signed off by manager');
  if (pr.menu) b.push('Knows the full menu');
  if (right >= 25) b.push(right + ' specs mastered');
  if ((P.course.speed || 0) >= 15) b.push('Speed round: ' + P.course.speed + ' in 60s');
  if ((P.course.rush?.acc || 0) >= 80) b.push('Ticket rush ' + P.course.rush.acc + '%');
  if (P.book.length) b.push(P.book.length + ' own specs');
  return b;
};
R.profile = () => {
  const p = P.profile, sig = (p.sig || []).map(id => SC.byId[id]).filter(Boolean);
  host('profile').innerHTML = head('My profile', 'A one-page bar CV with your skills, signature drinks and badges earned in the app. Copy it into a job application or show it on your phone.') + `<div class="wrap pad split">
   <form class="panel" id="pfform">
    <label>Name<input id="pf-name" value="${esc(p.name || '')}" autocomplete="name"></label>
    <label>Headline<input id="pf-head" value="${esc(p.head || '')}" placeholder="Cocktail bartender, 3 years in high-volume bars"></label>
    <label>Bars worked<textarea id="pf-bars" rows="3" placeholder="One per line">${esc(p.bars || '')}</textarea></label>
    <label>Skills<textarea id="pf-skills" rows="2" placeholder="Free pour, flair, wine knowledge">${esc(p.skills || '')}</textarea></label>
    <label>Add a signature drink<select id="pf-sig"><option value="">Choose a drink…</option>${drinkOpts('', d => d.src === 'mine' || d.src === 'house' || d.src === 'venue')}</select></label>
    <div class="chips wrapchips">${sig.map(d => `<button type="button" class="chip" data-sigdel="${esc(d.id)}">${esc(d.name)} ✕</button>`).join('')}</div>
   </form>
   <article class="cv" id="cv"><h2>${esc(p.name || 'Your name')}</h2><p class="lead">${esc(p.head || 'Add a headline')}</p>
    <div class="badges">${badges().map(b => `<span>${esc(b)}</span>`).join('') || '<span class="muted">Badges appear as you train.</span>'}</div>
    ${p.bars ? `<h3>Experience</h3><ul>${p.bars.split('\n').filter(Boolean).map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    ${p.skills ? `<h3>Skills</h3><p>${esc(p.skills)}</p>` : ''}
    ${sig.length ? `<h3>Signature drinks</h3><div class="mini">${sig.map(d => `<a href="#${esc(d.id)}">${esc(d.name)}</a>`).join('')}</div>` : ''}
    <div class="actions"><button class="btn" type="button" id="cvcopy" data-label="Copy as text">Copy as text</button></div></article>
  </div>`;
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id?.startsWith('pf-') && t.id !== 'pf-sig') { pset('profile', {...P.profile, [t.id.slice(3)]: t.value}); keepFocus(() => R.profile(), '#' + t.id); }
  if (t.id === 'pf-sig' && t.value) { pset('profile', {...P.profile, sig: [...(P.profile.sig || []), t.value].slice(-6)}); R.profile(); }
});
document.addEventListener('click', e => {
  const s = e.target.closest('[data-sigdel]'); if (s) { pset('profile', {...P.profile, sig: (P.profile.sig || []).filter(i => i !== s.dataset.sigdel)}); R.profile(); }
  if (e.target.id === 'cvcopy') { const p = P.profile; copy([p.name, p.head, '', 'Badges: ' + badges().join(', '), p.bars ? '\nExperience\n' + p.bars : '', p.skills ? '\nSkills: ' + p.skills : '', (p.sig || []).length ? '\nSignature drinks: ' + p.sig.map(id => SC.byId[id]?.name).filter(Boolean).join(', ') : ''].filter(x => x != null).join('\n'), e.target); }
});

/* ===== Manager: team ===== */
R.team = () => {
  if (!isManager()) return host('team').innerHTML = gateMsg();
  const md = menuDrinks(), ids = Object.keys(scores);
  const rows = ids.map(id => {
    const s = scores[id], h = s.hist || {}, tried = md.filter(d => h[d.id]), mast = md.filter(d => h[d.id]?.full >= .9).length;
    const avg = tried.length ? Math.round(tried.reduce((a, d) => a + h[d.id].last, 0) / tried.length * 100) : 0;
    const weak = tried.filter(d => h[d.id].last < .7).sort((a, b) => h[a.id].last - h[b.id].last).slice(0, 3);
    const c = s.course || {}, steps = [c.glass, c.tech, md.length && mast / md.length >= .9, (c.speed || 0) >= 15, (c.rush?.acc || 0) >= 80, !!signoffs[id]].filter(Boolean).length;
    return {id, name: names[id] || s.name || 'Team member', mast, avg, weak, steps, at: s.at, signed: signoffs[id]};
  }).sort((a, b) => b.mast - a.mast);
  const teamWeak = md.map(d => { const v = ids.map(id => scores[id].hist?.[d.id]).filter(Boolean); return {d, n: v.length, avg: v.length ? v.reduce((a, x) => a + x.last, 0) / v.length : null}; }).filter(x => x.n).sort((a, b) => a.avg - b.avg).slice(0, 6);
  host('team').innerHTML = head('Staff progress', `How your staff are doing on the ${esc(menuLabel()).toLowerCase()} (${md.length} drink${md.length === 1 ? '' : 's'}). Scores update as they train.`, `<p class="muted">${esc(status.shared)}</p>`) + `<div class="wrap pad">
   <div class="stats"><div><b>${rows.length}</b><span>staff training</span></div><div><b>${rows.filter(r => r.signed).length}</b><span>signed off</span></div><div><b>${rows.length ? Math.round(rows.reduce((a, r) => a + r.mast, 0) / rows.length) : 0}/${md.length}</b><span>drinks mastered on average</span></div></div>
   ${rows.length ? `<table class="stack"><thead><tr><th>Name</th><th>Mastered</th><th>Last scores</th><th>Training</th><th>Needs work</th><th>Sign-off</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.name)}</b><br><small class="muted">${r.at ? 'Active ' + new Date(r.at).toLocaleDateString('en-GB') : ''}</small></td><td>${r.mast}/${md.length}</td><td>${r.avg}%</td><td>${r.steps}/6 steps</td><td>${r.weak.map(d => `<a href="#${esc(d.id)}">${esc(d.name)}</a>`).join(', ') || '<span class="muted">Nothing flagged</span>'}</td><td>${r.signed ? `Signed off ${new Date(r.signed.at).toLocaleDateString('en-GB')} <button type="button" class="link" data-unsign="${esc(r.id)}">Undo</button>` : `<button type="button" class="btn sm" data-sign="${esc(r.id)}">Sign off</button>`}</td></tr>`).join('')}</tbody></table>`
    : `<div class="panel"><h3>No scores yet</h3><p>Quiz scores land here as your staff train. Switch on team sync, then send them your invite link so their phones can share scores.</p><a class="btn" href="#settings">Set up team sync</a></div>`}
   ${teamWeak.length ? `<h3>Team's weakest drinks</h3><div class="bars">${teamWeak.map(x => `<div class="barrow"><a href="#${esc(x.d.id)}">${esc(x.d.name)}</a><i style="width:${Math.max(4, x.avg * 100)}%"></i><b>${Math.round(x.avg * 100)}%</b></div>`).join('')}</div><p class="muted">Average of each person's last score. Brief these at the next pre-shift.</p>` : ''}
  </div>`;
};
document.addEventListener('click', e => {
  const s = e.target.closest('[data-sign]'); if (s && db) { const v = {at: Date.now(), by: me || ''}; signoffs[s.dataset.sign] = v; db.doc('signoffs/' + s.dataset.sign).set(v).catch(err => flash('Sign-off did not save.')); R.team(); }
  const u = e.target.closest('[data-unsign]'); if (u && db) { delete signoffs[u.dataset.unsign]; db.doc('signoffs/' + u.dataset.unsign).delete().catch(() => {}); R.team(); }
});

/* ===== Manager: menu builder ===== */
let vediting = null, menuQ = '';
R.menu = () => {
  if (!isManager()) return host('menu').innerHTML = gateMsg();
  if (vediting && document.activeElement?.closest?.('#vsform')) return; // a save elsewhere must not wipe a spec being typed
  const on = new Set(S.menuIds), q = SC.fold(menuQ);
  const pool = SC.D.filter(d => d.src !== 'mine' && (!q || d.text.includes(q))).sort((a, b) => (on.has(b.id) - on.has(a.id)) || (a.src === 'venue' ? -1 : 0) - (b.src === 'venue' ? -1 : 0) || a.name.localeCompare(b.name));
  host('menu').innerHTML = head('Build the menu', 'Tick the drinks you serve, or add your own. Staff see changes straight away.') + `<div class="wrap pad">${datalists()}
   ${vediting ? formHTML(vediting, 'vs') : ''}
   <div class="panel"><div class="f2"><label>Venue name<input id="st-venue" value="${esc(S.venue)}" placeholder="Shown on training certificates"></label><label>Menu name<input id="st-menuName" value="${esc(S.menuName)}" placeholder="Winter menu"></label></div>
    <p><b>${on.size}</b> drink${on.size === 1 ? '' : 's'} on the menu. ${on.size ? '' : 'With none picked, staff train on the whole house menu.'} ${on.size ? '<button type="button" class="link" id="menuclear">Clear the menu</button>' : ''}</p>
    <div class="actions"><a class="btn" href="#menu-new">Add a venue spec</a></div></div>
   <div class="search"><input id="menuq" type="search" placeholder="Search drinks to add" value="${esc(menuQ)}" aria-label="Search drinks"></div>
   <div class="ticks wide">${pool.slice(0, 250).map(d => `<label class="tick"><input type="checkbox" data-menu="${esc(d.id)}" ${on.has(d.id) ? 'checked' : ''}> <span>${esc(d.name)} <small>${esc(SC.secLabel(d) || '')}</small></span>${d.src === 'venue' ? ` <a href="#menu-${esc(d.id)}">Edit</a>` : ''}</label>`).join('')}</div>
  </div>`;
};
const saveSettings = () => queue('settings/main', 'settings', {...S}, 600);
document.addEventListener('change', e => {
  const t = e.target;
  const m = t.closest?.('[data-menu]'); if (m) { const s = new Set(S.menuIds); m.checked ? s.add(m.dataset.menu) : s.delete(m.dataset.menu); S.menuIds = [...s]; saveSettings(); SC.renderList(); return; }
  if (t.id?.startsWith('st-')) { S[t.id.slice(3)] = t.type === 'number' ? +t.value : t.value; saveSettings(); if (cur !== 'menu') keepFocus(rerender, '#' + t.id); }
});
document.addEventListener('input', e => { if (e.target.id === 'menuq') { menuQ = e.target.value; keepFocus(() => R.menu(), '#menuq'); } });
document.addEventListener('click', e => { if (e.target.id === 'menuclear') { if (e.target.dataset.armed !== '1') { e.target.dataset.armed = '1'; e.target.textContent = 'Tap again to clear'; return; } S.menuIds = []; saveSettings(); R.menu(); SC.renderList(); } });

/* ===== Manager: costing ===== */
let costQ = '', costTab = 'bottles';
R.costing = () => {
  if (!isManager()) return host('costing').innerHTML = gateMsg();
  const md = menuDrinks(), need = {};
  md.forEach(d => d.ings.forEach(i => { if (mlOf(i)) { const k = pkey(i.n); need[k] = need[k] || ING.nameOf(i.n); } }));
  const keys = Object.keys(need).sort((a, b) => !!prices[a] - !!prices[b] || need[a].localeCompare(need[b]));
  const rows = md.map(d => { const c = costOf(d, prices), sell = +S.sell?.[d.id] || 0; return {d, ...c, sug: suggested(c.cost), sell, gp: c.cost ? gpAt(c.cost, sell) : null}; });
  const priced = keys.filter(k => prices[k]).length;
  host('costing').innerHTML = head('Costing', `Enter what you pay for each bottle to see what every drink on the ${esc(menuLabel()).toLowerCase()} costs you.`) + `<div class="wrap pad">
   <div class="panel f3"><label>Target GP %<input id="st-gp" type="number" min="0" max="95" value="${S.gp}"></label><label>VAT %<input id="st-vat" type="number" min="0" value="${S.vat}"></label><p class="muted">Suggested price = cost ÷ (1 − GP) plus VAT. Top and fill count as 100 to 120ml. Fruit, mint, sugar cubes and garnishes aren't costed, so leave a little room for them.</p></div>
   <div class="bp-seg two" role="tablist" aria-label="Costing"><button type="button" role="tab" data-costtab="bottles" aria-selected="${costTab === 'bottles'}">Bottle prices<small>${priced} of ${keys.length} priced</small></button><button type="button" role="tab" data-costtab="drinks" aria-selected="${costTab === 'drinks'}">Drink prices<small>${rows.filter(r => r.sell).length} of ${rows.length} set</small></button></div>
   ${costTab === 'bottles' ? `${window.SCX.costingExtra?.() || ''}
   <div class="search"><input id="costq" type="search" placeholder="Find an ingredient" value="${esc(costQ)}" aria-label="Find an ingredient"></div>
   <table class="stack cpt"><thead><tr><th>Ingredient</th><th>Bottle size (ml)</th><th>Cost ex VAT (£)</th><th>Per 25ml</th></tr></thead><tbody>${keys.filter(k => !costQ || SC.fold(need[k]).includes(SC.fold(costQ))).map(k => { const p = prices[k] || {}; return `<tr><td>${esc(need[k])}${window.SCX.priceNote?.(prices[k]) || ''}</td><td><input class="pin" type="number" min="1" data-psize="${esc(k)}" data-pname="${esc(need[k])}" value="${p.size || BOTTLE(need[k])}" aria-label="Size of ${esc(need[k])}"></td><td><input class="pin" type="number" min="0" step="0.01" data-pcost="${esc(k)}" data-pname="${esc(need[k])}" value="${p.cost ?? ''}" placeholder="£" aria-label="Cost of ${esc(need[k])}"></td><td>${p.cost ? money(25 / p.size * p.cost) : '–'}</td></tr>`; }).join('')}</tbody></table>` : `<table class="stack cpt"><thead><tr><th>Drink</th><th>Cost</th><th>Suggested</th><th>Your price</th><th>GP</th></tr></thead><tbody>${rows.map(r => `<tr><td><a href="#${esc(r.d.id)}">${esc(r.d.name)}</a>${r.missing.length ? `<br><small class="muted">No price yet: ${esc(r.missing.slice(0, 3).join(', '))}${r.missing.length > 3 ? '…' : ''}</small>` : ''}${r.loose.length ? `<br><small class="muted">Not in this cost: ${esc(r.loose.join(', ').toLowerCase())}</small>` : ''}</td><td>${r.cost ? money(r.cost) : '–'}</td><td>${r.cost ? money(Math.ceil(r.sug * 4) / 4) : '–'}</td><td><input class="pin" type="number" min="0" step="0.05" aria-label="Sale price of ${esc(r.d.name)}" data-sell="${esc(r.d.id)}" value="${r.sell || ''}" placeholder="£"></td><td>${r.gp == null ? '–' : `<b class="${r.gp >= S.gp ? 'okc' : 'noc'}">${Math.round(r.gp)}%</b>`}</td></tr>`).join('')}</tbody></table>`}
  </div>`;
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset?.sell) { S.sell = {...S.sell, [t.dataset.sell]: +t.value || 0}; saveSettings(); keepFocus(() => R.costing(), `[data-sell="${t.dataset.sell}"]`); }
  const k = t.dataset?.pcost || t.dataset?.psize;
  if (k) {
    const row = t.closest('tr'), cost = row.querySelector('[data-pcost]').value, size = +row.querySelector('[data-psize]').value || 700;
    if (cost === '') forgetPrice(prices, k, x => db?.doc('prices/' + x).delete().catch(() => {}));
    else { prices[k] = {name: t.dataset.pname, cost: +cost, size}; queue('prices/' + k, 'pr-' + k, prices[k], 300); }
    keepFocus(() => R.costing(), `[data-${t.dataset.pcost ? 'pcost' : 'psize'}="${k}"]`);
  }
});
document.addEventListener('click', e => { const t = e.target.closest('[data-costtab]'); if (t) { costTab = t.dataset.costtab; keepFocus(() => R.costing(), `[data-costtab="${costTab}"]`); } });
document.addEventListener('input', e => { if (e.target.id === 'costq') { costQ = e.target.value; keepFocus(() => R.costing(), '#costq'); } });

/* ===== Manager: prep and batching ===== */
const PREPRE = /syrup|cordial|puree|purée|foam|shrub|infus|citric|mix\b|juice|tea|oleo|sherbet|honey water|batch/i;
R.prep = () => {
  if (!isManager()) return host('prep').innerHTML = gateMsg();
  const md = menuDrinks(), B = S.batch || {id: md[0]?.id || SC.D[0].id, n: 20, dil: 20}, d = SC.byId[B.id] || md[0];
  const covers = S.covers || 10;
  const need = {}, garn = {};
  md.forEach(x => { x.ings.forEach(i => { const ml = mlOf(i); if (ml && PREPRE.test(i.n)) { const k = canon(i.n); need[k] = (need[k] || 0) + ml * covers; } }); if (x.garnish && !/^none/i.test(x.garnish)) garn[x.garnish] = (garn[x.garnish] || 0) + covers; });
  const par = S.par || {};
  host('prep').innerHTML = head('Prep and batching', 'Scale any spec into a batch, and get a prep list for the menu from the serves you expect.') + `<div class="wrap pad split">
   <div class="panel"><h3>Batch a spec</h3>
    <label>Drink<select id="bt-id">${drinkOpts(d?.id)}</select></label>
    <div class="f2"><label>Serves<input id="bt-n" type="number" min="1" value="${B.n}"></label><label>Add water for dilution %<input id="bt-dil" type="number" min="0" max="40" value="${B.dil}"></label></div>
    ${d ? `<table><tbody>${d.ings.map(i => { const ml = mlOf(i); return `<tr><td class="num">${ml ? (ml * B.n >= 1000 ? (ml * B.n / 1000).toFixed(2) + ' L' : Math.round(ml * B.n) + 'ml') : esc(i.a) + ' each'}</td><td>${esc(i.n)}</td></tr>`; }).join('')}${B.dil ? `<tr><td class="num">${Math.round(d.ings.reduce((a, i) => a + (/top|fill/i.test(i.a) ? 0 : mlOf(i)), 0) * B.n * B.dil / 100)}ml</td><td>Chilled water (dilution, leave out if you will shake or stir to serve)</td></tr>` : ''}</tbody></table>
    <p class="muted">Leave toppers (soda, prosecco) out of the batch and add them per drink. Fresh citrus batches last one shift.</p>` : ''}
   </div>
   <div class="panel"><h3>Prep list for the ${esc(menuLabel()).toLowerCase()}</h3>
    <label>Expected serves of each drink per shift<input id="pp-covers" type="number" min="1" value="${covers}"></label>
    <table class="stack"><thead><tr><th>Item</th><th>Needed</th><th>Par</th><th>Make</th></tr></thead><tbody>${Object.entries(need).sort((a, b) => b[1] - a[1]).map(([k, ml]) => { const p = +par[k] || 0; return `<tr><td>${esc(k)}</td><td>${(ml / 1000).toFixed(2)} L</td><td><input class="pin" type="number" min="0" step="0.1" data-par="${esc(k)}" value="${p || ''}" placeholder="L" aria-label="Par for ${esc(k)}"></td><td><b>${(Math.max(ml / 1000, p) * 1.1).toFixed(2)} L</b></td></tr>`; }).join('')}</tbody></table>
    <p><b>Garnish:</b> ${Object.entries(garn).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ×${n}`).join(', ') || 'none'}</p>
    <p class="muted">Make = the larger of the need and your par, plus 10%.</p>
   </div></div>`;
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id?.startsWith('bt-')) { const md = menuDrinks(); S.batch = {...(S.batch || {id: md[0]?.id, n: 20, dil: 20}), [t.id.slice(3)]: t.id === 'bt-id' ? t.value : +t.value}; saveSettings(); keepFocus(() => R.prep(), '#' + t.id); }
  if (t.id === 'pp-covers') { S.covers = +t.value || 1; saveSettings(); keepFocus(() => R.prep(), '#pp-covers'); }
  if (t.dataset?.par) { S.par = {...(S.par || {}), [t.dataset.par]: +t.value || 0}; saveSettings(); keepFocus(() => R.prep(), `[data-par="${t.dataset.par}"]`); }
});

/* ===== Manager: allergens and ABV ===== */
let algF = '';
R.allergens = () => {
  if (!isManager()) return host('allergens').innerHTML = gateMsg();
  const md = menuDrinks();
  const rows = md.map(d => ({d, i: allergenInfo(d), x: abv(d)})).map(r => ({...r, a: r.i.has})).filter(r => !algF || r.a.includes(algF) || r.i.check.some(c => c.a === algF) || r.i.off.includes(algF));
  host('allergens').innerHTML = head('Allergens and ABV', `All 14 UK allergens, worked out from each spec's ingredients. Brands and recipes change, so check your labels and tap a chip to correct it.`) + `<div class="wrap pad">
   <div class="chips" role="group" aria-label="Filter by allergen"><button type="button" class="chip" data-algf="" aria-pressed="${!algF}">All</button>${ALL.map(([n]) => `<button type="button" class="chip" data-algf="${esc(n)}" aria-pressed="${algF === n}">${esc(allergenLabel(n))}</button>`).join('')}</div>
   <table class="stack cpt al"><thead><tr><th>Drink</th><th>ABV approx.</th><th>UK units</th><th>Allergens</th></tr></thead><tbody>${rows.map(r => `<tr><td><a href="#${esc(r.d.id)}">${esc(r.d.name)}</a></td><td>${r.x ? r.x.abv + '%' : ''}</td><td>${r.x ? r.x.units : ''}</td><td><div class="achips">${ALL.map(([n]) => `<button type="button" class="ach" aria-pressed="${r.a.includes(n)}" data-aset="${esc(r.d.id)}" data-an="${esc(n)}">${esc(allergenLabel(n))}</button>`).join('')}</div>${checkText(r.i) ? `<p class="muted">Check the label: ${esc(checkText(r.i))}</p>` : ''}${r.i.off.length ? `<p class="muted"><b>The recipe suggests ${esc(r.i.off.map(allergenLabel).join(', '))}, which is ticked off here.</b></p>` : ''}${S.allergens?.[r.d.id] ? ' <button type="button" class="link" data-areset="' + esc(r.d.id) + '">Reset to auto</button>' : ''}</td></tr>`).join('')}</tbody></table>
   <p class="muted">ABV allows for dilution from shaking or stirring and assumes typical bottle strengths. UK units = ml × ABV ÷ 1000.</p>
  </div>`;
};
document.addEventListener('click', e => {
  const f = e.target.closest('[data-algf]'); if (f) { algF = f.dataset.algf; R.allergens(); }
  const a = e.target.closest('[data-aset]'); if (a) { const d = SC.byId[a.dataset.aset], s = new Set(allergens(d)); s.has(a.dataset.an) ? s.delete(a.dataset.an) : s.add(a.dataset.an); S.allergens = {...S.allergens, [d.id]: [...s]}; saveSettings(); R.allergens(); }
  const r = e.target.closest('[data-areset]'); if (r) { const x = {...S.allergens}; delete x[r.dataset.areset]; S.allergens = x; saveSettings(); R.allergens(); }
});


/* ===== Free pour lessons (both apps) ===== */
const PLAYLISTS = [
  ['Bartender BPM', '5JiRBdkPnfICbKlJz0dXcR'], ['Bartender Funk 90 BPM', '0jTZvfhxjIQYaQBNUsFTGc'], ['Bartender Hip Hop 90 BPM', '3AImFvnr3jCApCpEXH3D0J'],
  ['Reggae Bartender 90 BPM', '6MqxUJQB5N1xuG9VPS1AeZ'], ['Neo-Soul RnB Bartender Beat', '3nuBezbGs966cc05P3jP0w'], ['RnB Jazz Lofi Bartender Mix', '3kP0lrdeFWgf19ldf2SGac']
];
// Background music for the bar, not set to a pouring tempo.
const BAR_MUSIC = [['Cocktail bar playlist', '2JgNnrPnKwxI1cV2E9ZcyT']];
const playlistLinks = l => `<div class="plist">${l.map(([n, id]) => `<a href="https://open.spotify.com/playlist/${id}" target="_blank" rel="noopener"><b>${esc(n)}</b><span>Open in Spotify ›</span></a>`).join('')}</div>`;
const LESSONS = [
  ['Grip', 'Hold the bottle by the neck, index finger resting on the base of the pourer. It gives you control and lets you cut the pour cleanly.'],
  ['Angle', 'Flip straight to upside down in one confident move. A half-tilted bottle glugs and your count goes wrong.'],
  ['Count to the beat', 'Put on a 90 BPM playlist and count one number per beat while the liquid runs. The beat keeps your count steady when the bar gets busy.'],
  ['Cut', 'On the last count, snap the bottle upright with a little twist so the last drop stays in the pourer, not on the bar.'],
  ['Check', 'Pour into a jigger or measuring cylinder every time while practising. Over or under by more than 2ml? Pour again.'],
  ['Practise with water', 'Fill an empty bottle with water and the same pourer you use on shift. Ten pours of each measure a day for a week builds muscle memory.']
];
let met = null;
// iPhones mute web sounds in silent mode unless the page asks to play like a music app (iOS 17 and later).
const audioAs = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} };
const metStop = () => {
  if (met) { clearInterval(met.iv); try { met.ctx.close(); } catch (e) {} met = null; audioAs('auto'); }
  const b = $('#fpgo'); if (b) b.textContent = 'Start the click';
};
const metStart = bpm => {
  metStop();
  try {
    audioAs('playback');
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); let n = 0;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const beep = () => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = n % 4 ? 880 : 1320; g.gain.setValueAtTime(.35, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .08); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .09); const c = $('#fpcount'); if (c) c.textContent = (n % 4) + 1; n++; };
    met = {ctx, iv: setInterval(beep, 60000 / bpm)}; beep();
    const b = $('#fpgo'); if (b) b.textContent = 'Stop';
    if (!navigator.audioSession && /iPhone|iPad/.test(navigator.userAgent)) flash('No click? Turn off silent mode and turn the volume up.');
  } catch (e) { audioAs('auto'); flash('Sound is blocked here. Use a playlist instead.'); }
};
R.freepour = () => {
  const cal = P.course.pour4 || 30, perCount = cal / 4, bpm = P.course.bpm || 90;
  host('freepour').innerHTML = head('Free pour lessons', 'Learn to pour accurate measures without a jigger: a steady count, set by the beat of a 90 BPM playlist, checked against a jigger until it sticks.') + `<div class="wrap pad">
   <h3>Practice playlists</h3>
   ${playlistLinks(PLAYLISTS)}
   <h3>Music for the bar</h3>
   ${playlistLinks(BAR_MUSIC)}
   <div class="split">
    <div class="panel"><h3>Count along</h3><p>No music to hand? Use the click. The loud click is count one.</p>
     <div class="fpmet"><output id="fpcount">1</output><label>BPM<input id="fp-bpm" type="number" min="40" max="200" value="${bpm}"></label></div>
     <div class="actions"><button class="btn" type="button" id="fpgo">${met ? 'Stop' : 'Start the click'}</button></div></div>
    <div class="panel"><h3>Find your count</h3><p>Every pourer runs a little differently. Pour a four-count of water into a measuring jigger and enter what you got.</p>
     <label>A four-count gave me (ml)<input id="fp-pour4" type="number" min="5" max="80" step="0.5" value="${cal}"></label>
     <table><tbody>${[12.5, 25, 35, 37.5, 50].map(ml => `<tr><td class="num">${ml}ml</td><td>${(Math.round(ml / perCount * 2) / 2).toString()} counts</td></tr>`).join('')}</tbody></table>
     <p class="muted">At ${perCount.toFixed(1)}ml a count. Check it against the jigger again each week.</p></div>
   </div>
   <h3>The technique</h3>
   <ol class="steps">${LESSONS.map(([t, x]) => `<li><span><b>${esc(t)}</b><br>${esc(x)}</span></li>`).join('')}</ol>
   <p class="muted">Pour the house measures with a jigger on shift unless your manager says free pouring is fine. In the UK, gin, rum, vodka and whisky served on their own or with a mixer must be sold in 25ml or 35ml measures (or multiples of them), so use the jigger for those. Cocktails mixing three or more liquids are exempt.</p>
   <div class="techs"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent('bartender free pour count technique')}" target="_blank" rel="noopener">Watch free pour videos ›</a></div>
  </div>`;
};
document.addEventListener('click', e => { if (e.target.id === 'fpgo') { if (met) metStop(); else metStart(+$('#fp-bpm').value || 90); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'fp-pour4') { pset('course', {...P.course, pour4: Math.max(1, +t.value || 30)}); keepFocus(() => R.freepour(), '#fp-pour4'); }
  if (t.id === 'fp-bpm') { pset('course', {...P.course, bpm: Math.min(200, Math.max(40, +t.value || 90))}); if (met) metStart(P.course.bpm); }
});
addEventListener('hashchange', () => { if (location.hash !== '#freepour') metStop(); });
// iOS can leave the sound stuck after the app is in the background, so stop and let the next tap start afresh.
document.addEventListener('visibilitychange', () => { if (document.hidden) metStop(); });

/* ---------- scores to the team ---------- */
const pushScore = () => { if (!db || !me) return; queue('scores/' + me, 'score', {hist: SC.hist(), course: P.course, at: Date.now()}, 2500); };

/* ---------- toast ---------- */
const flash = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { t.hidden = true; }, 3500); };

/* ---------- connect to the shared store ---------- */
const connect = async () => {
  if (!window.claude?.use) { status.shared = 'Saved on this phone only.'; return; }
  try { user = await window.claude.use('user'); } catch (e) {}
  try { db = await window.claude.use('db'); } catch (e) {}
  if (user) { try { owner = !!(await user.isOwner()); me = await user.id(); } catch (e) {} }
  if (!db) { status.shared = 'Saved on this phone only.'; rerender(); return; }
  status.shared = window.claude.local ? 'Saved on this phone only.' : 'Loading team data…';
  const to = window.claude.local ? 0 : setTimeout(() => { status.shared = 'Team data cannot be reached yet.'; rerender(); }, 10000);
  db.collection('menu').onSnapshot(s => { venueDrinks = s.docs.map(x => ({...x.data(), id: x.id})); refresh(); }, () => {});
  db.doc('settings/main').onSnapshot(s => { if (!s.metadata.fromCache) { clearTimeout(to); status.shared = 'Live: changes reach every device.'; } if (s.exists && !pending.settings && !busy.settings) Object.assign(S, moveSettings(s.data())); refresh(); }, () => { clearTimeout(to); });
  db.collection('signoffs').onSnapshot(s => { signoffs = {}; s.docs.forEach(x => { signoffs[x.id] = x.data(); }); rerender(); }, () => {});
  if (owner !== false) {
    db.collection('prices').onSnapshot(s => { prices = {}; s.docs.forEach(x => { prices[x.id] = x.data(); }); mergePrices(prices); if (cur !== 'costing' || !document.activeElement?.closest('#v-costing')) rerender(); }, () => {});
    db.collection('scores').onSnapshot(async s => {
      scores = {}; s.docs.forEach(x => { scores[x.id] = x.data(); });
      try { const ps = await user.profiles(Object.keys(scores)); Object.keys(scores).forEach(id => { names[id] = ps?.[id]?.name || ''; }); } catch (e) {}
      rerender();
    }, () => {});
  }
  if (me) {
    for (const k of Object.keys(P)) {
      try { const s = await db.doc(`data/users/${me}/${k}`).get(); if (s.exists && !pending['p-' + k]) { P[k] = s.data().v ?? P[k]; lset(k, P[k]); } } catch (e) {}
    }
    refresh();
  }
};

/* ---------- shared helpers for add-on files (manager-tools.js) ---------- */
const api = {
  S, P, get db() { return db; }, get me() { return me; }, get owner() { return owner; }, get scores() { return scores; }, get signoffs() { return signoffs; },
  get names() { return names; }, get prices() { return prices; }, get status() { return status.shared; }, get cur() { return cur; }, get SC() { return SC; },
  $, esc, money, uid, today, head, gateMsg, isManager, host, flash, copy, keepFocus, pset, saveSettings, rerender, drinkOpts, menuDrinks, menuLabel,
  mlOf, abvOf, abv, allergenInfo, pkey, ingName: ING.nameOf, costOf, suggested, gpAt, canon, BOTTLE, PREPRE, progress
};
/* Add a view to one app's nav, or to both (m = 'both'). key needs no <section> in the HTML: one is made. */
const addView = (m, key, label, render, after) => {
  if (m !== 'both') (m === 'manager' ? MV : BV).push(key);
  for (const n of m === 'both' ? [NAV.bar, NAV.manager] : [NAV[m]]) {
    const i = after ? n.findIndex(([k]) => k === after) : -1;
    n.splice(i < 0 ? n.length : i + 1, 0, [key, label]);
  }
  R[key] = render; window.SCX.views.push(key);
  if (!document.getElementById('v-' + key)) { const s = document.createElement('section'); s.id = 'v-' + key; s.hidden = true; document.querySelector('main').appendChild(s); }
};

/* ---------- hooks used by app.js ---------- */
window.SCX = {
  api, addView,
  views: [...MV, ...BV, 'freepour'],
  menuIds: () => S.menuIds.filter(id => SC?.byId[id]),
  init() { SC = window.SC; syncDrinks(); connect(); },
  onScore() { pushScore(); },
  route(h) {
    if (h === 'manager') { setMode('manager'); history.replaceState(null, '', '#home'); h = 'home'; }
    if (h === 'bar') { setMode('bar'); history.replaceState(null, '', '#home'); h = 'home'; }
    if (MV.includes(h) || h.startsWith('menu-')) setMode('manager');
    else if (BV.includes(h) || h.startsWith('mybook-') || h.startsWith('tweak-')) setMode('bar');
    if (h === 'mybook-new') { editing = {}; h = 'mybook'; }
    else if (h.startsWith('mybook-')) { editing = P.book.find(d => d.id === h.slice(7)) || null; h = 'mybook'; }
    else if (h.startsWith('tweak-')) { const d = SC.byId[h.slice(6)]; editing = d ? {...d, ings: d.ings.map(i => ({n: i.n, a: SC.amt(i, 'ml')})), base: d.id, name: d.name + ' (my way)'} : {}; h = 'mybook'; }
    else if (h === 'mybook') editing = null;
    if (h === 'menu-new') { vediting = {}; h = 'menu'; }
    else if (h.startsWith('menu-copy-')) { const d = SC.byId[h.slice(10)]; vediting = d ? {...d, ings: d.ings.map(i => ({n: i.n, a: SC.amt(i, 'ml')})), base: d.id, zero: SC.isZero(d)} : {}; h = 'menu'; }
    else if (h.startsWith('menu-')) { vediting = venueDrinks.find(d => d.id === h.slice(5)) || null; h = 'menu'; }
    else if (h === 'menu') vediting = null;
    if (R[h]) { cur = h; R[h](); return h; }
    cur = null; return null;
  },
  nav(v) {
    const n = NAV[mode];
    $('#brand').textContent = mode === 'manager' ? 'Bar Play Manager' : 'Bar Play';
    $('#brand').href = '#home';
    document.documentElement.dataset.mode = mode;
    $('nav').innerHTML = n.map(([k, l]) => `<a href="#${k}" data-v="${k}">${l}</a>`).join('');
    const a = $(`nav a[data-v="${v === 'drink' ? 'drinks' : v}"]`); if (a) setTimeout(() => a.scrollIntoView({block: 'nearest', inline: 'center'}), 0);
  },
  drinkActions(d) {
    if (mode === 'manager') return d.src === 'venue' ? `<a class="btn alt" href="#menu-${esc(d.id)}">Edit venue spec</a>` : '';
    return d.src === 'mine' ? `<a class="btn alt" href="#mybook-${esc(d.id)}">Edit my spec</a>` : `<a class="btn alt" href="#tweak-${esc(d.id)}">Save my version</a>`;
  },
  drinkInfo(d) {
    const x = abv(d), inf = allergenInfo(d), a = inf.has.map(allergenLabel), ck = checkText(inf);
    let s = `<p class="info">${x ? `<span><b>${x.abv}%</b> ABV approx.</span><span><b>${x.units}</b> UK units</span>` : ''}<span>Allergens: <b>${a.length ? esc(a.join(', ')) : 'none flagged'}</b></span></p>${ck ? `<p class="info"><span>Check the label: <b>${esc(ck)}</b></span></p>` : ''}${inf.off.length ? `<p class="info"><span>The recipe suggests <b>${esc(inf.off.map(allergenLabel).join(', '))}</b>, but your manager has taken it off. Ask before you serve.</span></p>` : ''}`;
    if (mode === 'manager' && isManager()) { const c = costOf(d, prices), sell = +S.sell?.[d.id] || 0, gp = gpAt(c.cost, sell); s += `<p class="info"><span>Cost <b>${money(c.cost)}</b>${c.missing.length ? ' (some prices missing)' : c.loose.length ? ` (without ${esc(c.loose.join(', ').toLowerCase())})` : ''}</span><span>Suggested <b>${money(Math.ceil(suggested(c.cost) * 4) / 4)}</b></span>${gp != null ? `<span>GP <b>${Math.round(gp)}%</b> at ${money(sell)}</span>` : ''}</p>`; }
    return s;
  }
};
}
