/* Spec coach manager tools: training reports, announcements, menu GP and stock.
   Loaded after team.js and team-store.js, before app.js. Adds its views through
   SCX.addView and keeps all data access in TeamStore (team-store.js). */
{
const A = window.SCX.api, TS = window.TeamStore;
const {esc, money, $} = A;
const SC = () => A.SC;

/* ---------- data from the store ---------- */
let ann = {}, reads = {}, dso = {}, trainees = {};
const mine = ['reports', 'notices', 'gp', 'stock', 'news'];
const changed = () => { if (mine.includes(A.cur)) A.rerender(); badge(); };
TS.announcements.watch(m => { ann = m; changed(); greet(); });
TS.reads.watch(m => { reads = m; changed(); });
TS.drinkSignoffs.watch(m => { dso = m; changed(); });
TS.trainees.watch(m => { trainees = m; changed(); });
const fail = what => err => { console.warn(what, err); A.flash(what + ' did not save. Check your connection and try again.'); };

/* ---------- people on the team ---------- */
const people = () => {
  const ids = new Set([...Object.keys(A.scores), ...Object.keys(A.signoffs), ...Object.keys(dso), ...Object.keys(trainees), ...Object.keys(reads)]);
  return [...ids].map(id => ({
    id, name: A.names[id] || trainees[id]?.name || reads[id]?.name || A.scores[id]?.name || 'Team member',
    start: trainees[id]?.start || '', hist: A.scores[id]?.hist || {}, course: A.scores[id]?.course || {}, at: A.scores[id]?.at
  })).sort((a, b) => a.name.localeCompare(b.name));
};
const pct = x => x == null ? '' : Math.round(x * 100) + '%';
const dstr = t => t ? new Date(t).toLocaleDateString('en-GB') : '';
const myName = () => A.P.profile?.name || '';
const nicePrice = p => p <= 0 ? 0 : p < 10 ? Math.ceil(p * 4 - 1e-9) / 4 : Math.ceil(p * 2 - 1e-9) / 2;

/* ---------- print to PDF ---------- */
const printPDF = name => {
  const t = document.title; document.title = name;
  document.documentElement.classList.add('printing');
  setTimeout(() => { window.print(); document.title = t; document.documentElement.classList.remove('printing'); }, 50);
};
const pdfBtn = (id, label = 'Export PDF') => `<button type="button" class="btn alt noprint" id="${id}">${label}</button>`;
const pdfHint = '<p class="muted noprint">Export opens the print sheet. Choose <b>Save as PDF</b> (on iPhone, tap Share in the print preview, then Save to Files).</p>';
const printHead = title => `<div class="printonly phead"><b>${esc(A.S.venue || 'Bar Play')}</b><span>${esc(title)} · ${esc(A.today())}</span></div>`;

/* ===================================================================== */
/* ===== Training reports ===== */
let rpWho = '', rpAdd = false;
const drinkState = (p, d) => {
  const h = p.hist[d.id], s = dso[p.id]?.[d.id];
  return {h, s, mastered: h?.full >= .9};
};
const personSummary = (p, md) => {
  let signed = 0, mast = 0, tried = 0, sum = 0;
  md.forEach(d => { const x = drinkState(p, d); if (x.s) signed++; if (x.mastered) mast++; if (x.h) { tried++; sum += x.h.last; } });
  return {signed, mast, tried, avg: tried ? sum / tried : null, overall: A.signoffs[p.id]};
};
const teamReport = (ps, md) => `
  <div class="stats"><div><b>${ps.length}</b><span>people</span></div><div><b>${ps.filter(p => A.signoffs[p.id]).length}</b><span>fully signed off</span></div><div><b>${md.length}</b><span>drinks on the ${esc(A.menuLabel()).toLowerCase()}</span></div></div>
  <table class="stack"><thead><tr><th>Name</th><th>Drinks signed off</th><th>Mastered (90%+ on a full test)</th><th>Average last score</th><th>Menu sign-off</th><th>Last trained</th></tr></thead><tbody>${ps.map(p => { const s = personSummary(p, md); return `<tr><td><button type="button" class="link" data-rpwho="${esc(p.id)}">${esc(p.name)}</button>${p.start ? `<br><small class="muted">Started ${esc(dstr(p.start))}</small>` : ''}</td><td>${s.signed}/${md.length}</td><td>${s.mast}/${md.length}</td><td>${s.avg == null ? '<span class="muted">Not started</span>' : pct(s.avg)}</td><td>${s.overall ? 'Yes, ' + dstr(s.overall.at) : 'Not yet'}</td><td>${dstr(p.at)}</td></tr>`; }).join('')}</tbody></table>
  <h3>Sign-offs by drink</h3>
  <div class="scroll"><table class="matrix"><thead><tr><th>Drink</th>${ps.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${md.map(d => `<tr><td><a href="#${esc(d.id)}">${esc(d.name)}</a></td>${ps.map(p => { const x = drinkState(p, d); return `<td class="${x.s ? 'ms' : ''}">${x.s ? '✓ Signed' : x.h?.full != null ? pct(x.h.full) : x.h ? 'Practising' : '–'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="muted">✓ Signed = the manager has signed the drink off. A percentage is the person's best full spec test; Practising means quick questions only; – means not tried yet.</p>`;
const personReport = (p, md) => {
  const s = personSummary(p, md), c = p.course, sig = dso[p.id] || {};
  const steps = [['Glassware', c.glass], ['Techniques', c.tech], ['Menu mastered', md.length && s.mast / md.length >= .9], ['Speed round 15+', (c.speed || 0) >= 15], ['Ticket rush 80%+', (c.rush?.acc || 0) >= 80], ['Manager sign-off', !!s.overall]];
  return `
  <div class="panel">
   <h3>${esc(p.name)}</h3>
   <p class="muted">${p.start ? 'Started ' + esc(dstr(p.start)) + ' · ' : ''}${esc(A.menuLabel())} · ${md.length} drink${md.length === 1 ? '' : 's'}${A.S.venue ? ' · ' + esc(A.S.venue) : ''}</p>
   <div class="stats"><div><b>${s.signed}/${md.length}</b><span>drinks signed off</span></div><div><b>${s.mast}/${md.length}</b><span>mastered (90%+)</span></div><div><b>${s.avg == null ? '–' : pct(s.avg)}</b><span>average last score</span></div></div>
   <p>${steps.map(([n, ok]) => `<span class="stepchip ${ok ? 'on' : ''}">${ok ? '✓' : '○'} ${n}</span>`).join(' ')}</p>
   <div class="actions noprint">
    ${s.overall ? `<span>Menu signed off ${esc(dstr(s.overall.at))}</span>` : ''}
    <button type="button" class="btn sm alt" data-rpbulk="${esc(p.id)}">Sign off every mastered drink</button>
    ${trainees[p.id] ? `<button type="button" class="link" data-rpdel="${esc(p.id)}">Remove ${esc(p.name)}</button>` : ''}
   </div>
  </div>
  <table class="stack"><thead><tr><th>Drink</th><th>Best full test</th><th>Last score</th><th>Attempts</th><th>Signed off</th></tr></thead><tbody>${md.map(d => { const x = drinkState(p, d), so = sig[d.id]; return `<tr><td><a href="#${esc(d.id)}">${esc(d.name)}</a></td><td>${x.h?.full != null ? pct(x.h.full) : '–'}</td><td>${x.h ? pct(x.h.last) : '–'}</td><td>${x.h?.n || 0}</td><td>${so ? `✓ ${esc(dstr(so.at))}${so.by ? ' by ' + esc(so.by) : ''} <button type="button" class="link noprint" data-rpun="${esc(p.id)}|${esc(d.id)}">Undo</button>` : `<button type="button" class="btn sm noprint" data-rpsign="${esc(p.id)}|${esc(d.id)}">Sign off</button><span class="printonly">Not yet</span>`}</td></tr>`; }).join('')}</tbody></table>
  <div class="sigs"><div><span>Trainer</span><i></i><span>Date</span><i></i></div><div><span>Team member</span><i></i><span>Date</span><i></i></div></div>`;
};
const reports = () => {
  const h = A.host('reports');
  if (!A.isManager()) return h.innerHTML = A.gateMsg();
  const md = A.menuDrinks(), ps = people(), p = ps.find(x => x.id === rpWho);
  if (rpWho && !p) rpWho = '';
  h.innerHTML = A.head('Training reports', `Who has signed off which drinks on the ${esc(A.menuLabel()).toLowerCase()}. Export a report as a PDF for audits or a new starter's file.`, `<p class="muted noprint">${esc(A.status)}</p>`) + `<div class="wrap pad">
   <div class="panel noprint f3">
    <label>Report for<select id="rp-who"><option value="">Whole team</option>${ps.map(x => `<option value="${esc(x.id)}" ${x.id === rpWho ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Your name, shown as trainer<input id="rp-me" value="${esc(myName())}" placeholder="Manager" autocomplete="name"></label>
    <div class="actions">${pdfBtn('rp-pdf')}<button type="button" class="btn alt" id="rp-addbtn">Add a person</button></div>
   </div>
   ${rpAdd ? `<form class="panel noprint f3" id="rp-addform"><label>Name<input id="rp-name" required autocomplete="off"></label><label>Start date<input id="rp-start" type="date"></label><div class="actions"><button class="btn" type="submit">Add</button></div><p class="muted">For people who train on paper or on a shared phone. Staff who use the bartender app appear here on their own.</p></form>` : ''}
   ${printHead(p ? 'Training record: ' + p.name : 'Team training report')}
   ${!ps.length ? `<div class="panel"><h3>No one yet</h3><p>Staff appear here once they train in the bartender app with sync on, or once you add them with <b>Add a person</b>.</p></div>` : p ? personReport(p, md) : teamReport(ps, md)}
   ${pdfHint}
  </div>`;
};
const signDrink = (pid, did, on) => {
  const m = {...(dso[pid] || {})};
  if (on) m[did] = {at: Date.now(), by: myName() || 'Manager'}; else delete m[did];
  dso = {...dso, [pid]: m}; TS.drinkSignoffs.save(pid, m).catch(fail('Sign-off')); reports();
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'rp-who') { rpWho = t.value; reports(); }
  if (t.id === 'rp-me') A.pset('profile', {...A.P.profile, name: t.value.trim()});
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'rp-addform') return; e.preventDefault();
  const name = $('#rp-name').value.trim(); if (!name) return;
  const id = A.uid('t'), v = {name, start: $('#rp-start').value ? new Date($('#rp-start').value).getTime() : Date.now()};
  trainees = {...trainees, [id]: v}; TS.trainees.save(id, v).catch(fail('New person')); rpAdd = false; rpWho = id; reports();
});
document.addEventListener('click', e => {
  const t = e.target;
  if (t.id === 'rp-pdf') { const p = people().find(x => x.id === rpWho); printPDF(p ? `Training record - ${p.name}` : 'Team training report'); }
  if (t.id === 'rp-addbtn') { rpAdd = !rpAdd; reports(); if (rpAdd) $('#rp-name')?.focus(); }
  const w = t.closest('[data-rpwho]'); if (w) { rpWho = w.dataset.rpwho; reports(); scrollTo(0, 0); }
  const s = t.closest('[data-rpsign]'); if (s) { const [p, d] = s.dataset.rpsign.split('|'); signDrink(p, d, true); }
  const u = t.closest('[data-rpun]'); if (u) { const [p, d] = u.dataset.rpun.split('|'); signDrink(p, d, false); }
  const b = t.closest('[data-rpbulk]'); if (b) {
    const p = people().find(x => x.id === b.dataset.rpbulk), m = {...(dso[p.id] || {})}; let n = 0;
    A.menuDrinks().forEach(d => { if (p.hist[d.id]?.full >= .9 && !m[d.id]) { m[d.id] = {at: Date.now(), by: myName() || 'Manager'}; n++; } });
    if (!n) { A.flash('No new mastered drinks to sign off.'); return; }
    dso = {...dso, [p.id]: m}; TS.drinkSignoffs.save(p.id, m).catch(fail('Sign-off')); A.flash(`Signed off ${n} drink${n > 1 ? 's' : ''}.`); reports();
  }
  const r = t.closest('[data-rpdel]'); if (r) {
    if (r.dataset.armed !== '1') { r.dataset.armed = '1'; r.textContent = 'Tap again to remove'; return; }
    const x = {...trainees}; delete x[r.dataset.rpdel]; trainees = x; TS.trainees.remove(r.dataset.rpdel).catch(() => {}); rpWho = ''; reports();
  }
});

/* ===================================================================== */
/* ===== Announcements: manager ===== */
const annList = () => Object.entries(ann).map(([id, a]) => ({id, ...a})).sort((a, b) => (b.at || 0) - (a.at || 0));
const readers = id => Object.entries(reads).filter(([, r]) => r.ids?.[id]).map(([pid, r]) => ({pid, name: A.names[pid] || r.name || 'Team member', at: r.ids[id]}));
const notices = () => {
  const h = A.host('notices');
  if (!A.isManager()) return h.innerHTML = A.gateMsg();
  const list = annList(), ps = people();
  h.innerHTML = A.head('Announcements', 'Tell the team about a new spec or a menu change. It shows in the bartender app under News, and you can see who has read it.') + `<div class="wrap pad split">
   <form class="panel" id="an-form">
    <h3>New announcement</h3>
    <label>Headline<input id="an-title" required maxlength="120" placeholder="New spec: Winter Old Fashioned" autocomplete="off"></label>
    <label>Message<textarea id="an-body" rows="5" placeholder="What changed, from when, and anything to prep"></textarea></label>
    <label>Link a drink (optional)<select id="an-drink"><option value="">No drink</option>${A.drinkOpts('')}</select></label>
    <div class="actions"><button class="btn" type="submit">Post to the team</button></div>
   </form>
   <div>${list.length ? list.map(a => { const rd = readers(a.id), rset = new Set(rd.map(x => x.pid)), not = ps.filter(p => !rset.has(p.id)), d = a.drink && SC().byId[a.drink]; return `<article class="panel ann">
     <small class="muted">${esc(dstr(a.at))}${a.by ? ' · ' + esc(a.by) : ''}</small>
     <h3>${esc(a.title)}</h3>${a.body ? `<p class="pre">${esc(a.body)}</p>` : ''}${d ? `<p><a href="#${esc(d.id)}">Open the ${esc(d.name)} spec</a></p>` : ''}
     <p><b>Read by ${rd.length}${ps.length ? ' of ' + Math.max(ps.length, rd.length) : ''}</b></p>
     ${rd.length ? `<p class="muted">✓ ${rd.map(x => `${esc(x.name)} <small>(${esc(dstr(x.at))})</small>`).join(', ')}</p>` : ''}
     ${not.length ? `<p class="muted">Not yet: ${not.map(p => esc(p.name)).join(', ')}</p>` : ''}
     <button type="button" class="link" data-andel="${esc(a.id)}">Delete</button></article>`; }).join('') : '<div class="panel"><h3>Nothing posted yet</h3><p>Your announcements and their read receipts will appear here.</p></div>'}</div>
  </div>`;
};
document.addEventListener('submit', e => {
  if (e.target.id !== 'an-form') return; e.preventDefault();
  const title = $('#an-title').value.trim(); if (!title) return;
  const id = A.uid('an'), a = {title, body: $('#an-body').value.trim(), drink: $('#an-drink').value, at: Date.now(), by: myName()};
  ann = {...ann, [id]: a}; TS.announcements.save(id, a).then(() => A.flash('Posted to the team.')).catch(fail('Announcement')); notices();
});
document.addEventListener('click', e => {
  const d = e.target.closest('[data-andel]'); if (!d) return;
  if (d.dataset.armed !== '1') { d.dataset.armed = '1'; d.textContent = 'Tap again to delete'; return; }
  const x = {...ann}; delete x[d.dataset.andel]; ann = x; TS.announcements.remove(d.dataset.andel).catch(() => {}); notices();
});

/* ===== Announcements: bartender ===== */
const whoAmI = () => A.me || TS.deviceId();
const unread = () => { const r = reads[whoAmI()]?.ids || {}; return annList().filter(a => !r[a.id]); };
const news = () => {
  const h = A.host('news'), list = annList(), r = reads[whoAmI()]?.ids || {};
  h.innerHTML = A.head('News', 'Spec changes and menu news from your manager. Tap Got it once you have read each one, so they know.') + `<div class="wrap pad">
   ${!A.me ? `<div class="panel"><label>Your name, so your manager knows who has read it<input id="nw-name" value="${esc(myName())}" placeholder="First and last name" autocomplete="name"></label></div>` : ''}
   ${list.length ? list.map(a => { const d = a.drink && SC().byId[a.drink], seen = r[a.id]; return `<article class="panel ann ${seen ? '' : 'unread'}">
     <small class="muted">${esc(dstr(a.at))}${a.by ? ' · ' + esc(a.by) : ''}${seen ? '' : ' · <b class="newtag">New</b>'}</small>
     <h3>${esc(a.title)}</h3>${a.body ? `<p class="pre">${esc(a.body)}</p>` : ''}${d ? `<p><a class="btn alt sm" href="#${esc(d.id)}">Open the ${esc(d.name)} spec</a></p>` : ''}
     ${seen ? `<p class="muted">✓ Read ${esc(dstr(seen))}</p>` : `<button type="button" class="btn" data-nwread="${esc(a.id)}">Got it</button>`}</article>`; }).join('') : '<div class="panel"><h3>No news</h3><p>Announcements from your manager will show here.</p></div>'}
  </div>`;
};
document.addEventListener('change', e => { if (e.target.id === 'nw-name') { A.pset('profile', {...A.P.profile, name: e.target.value.trim()}); const me = reads[whoAmI()]; if (me) { const v = {...me, name: e.target.value.trim()}; reads = {...reads, [whoAmI()]: v}; TS.reads.save(whoAmI(), v).catch(() => {}); } } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-nwread]'); if (!b) return;
  if (!A.me && !myName()) { A.flash('Add your name first, so your manager knows who read it.'); $('#nw-name')?.focus(); return; }
  const id = whoAmI(), cur = reads[id] || {ids: {}}, v = {name: myName() || cur.name || '', ids: {...cur.ids, [b.dataset.nwread]: Date.now()}};
  reads = {...reads, [id]: v}; TS.reads.save(id, v).catch(fail('Read receipt')); news(); badge();
});
/* unread count on the News tab, and one nudge per visit */
window.BPUnread = () => unread().length;
const badge = () => { const a = $('nav a[data-v="news"]'); if (a) { const n = unread().length; a.textContent = n ? `News (${n})` : 'News'; } };
let greeted = false;
const greet = () => {
  if (greeted || document.documentElement.dataset.mode !== 'bar' || location.hash === '#news') return;
  const n = unread().length; if (!n) return;
  greeted = true; A.flash(`${n} new announcement${n > 1 ? 's' : ''} from your manager. See News.`);
};
const navOrig = window.SCX.nav;
window.SCX.nav = v => { navOrig(v); badge(); };

/* ===================================================================== */
/* ===== Stock, pars, prep list and order sheet ===== */
const ST = () => ({covers: 300, dpc: 1.5, days: 6, buf: 20, mix: {}, par: {}, onhand: {}, ...TS.stock.get()});
const setST = patch => TS.stock.set({...ST(), ...patch});
/* fresh fruit: juice yield per fruit (ml) and garnish pieces per fruit */
const FRUIT = [['Limes', /lime/, 25, 8], ['Lemons', /lemon/, 35, 10], ['Oranges', /orange/, 60, 8], ['Grapefruit', /grapefruit/, 120, 8]];
const fruitOf = n => FRUIT.find(([, re]) => re.test(n.toLowerCase()));
const freshJuice = n => /juice/i.test(n) && /fresh|lime|lemon/i.test(n) && !/cordial/i.test(n);
const cat = n => {
  const l = n.toLowerCase(), a = A.abvOf(n);
  if (/prosecco|champagne|cava|wine|cr[eé]mant|port\b|sherry|vermouth|noilly|lillet|punt e mes|cocchi|dubonnet/.test(l)) return 'Wine, fizz and fortified';
  if (/beer|lager|cider|ale\b|stout/.test(l)) return 'Beer and cider';
  if (a >= 30) return 'Spirits';
  if (a > 0) return 'Liqueurs and aperitifs';
  if (A.PREPRE.test(n)) return 'Syrups, juices and purées';
  return 'Mixers and other';
};
const CATS = ['Spirits', 'Liqueurs and aperitifs', 'Wine, fizz and fortified', 'Beer and cider', 'Mixers and other', 'Syrups, juices and purées', 'Fresh fruit'];
const weekly = () => {
  const st = ST(), md = A.menuDrinks(), w = md.map(d => Math.max(0, st.mix[d.id] ?? 1)), tw = w.reduce((a, x) => a + x, 0) || 1;
  const serves = {}; md.forEach((d, i) => { serves[d.id] = st.covers * st.dpc * w[i] / tw; });
  const items = {}, prep = {}, garn = {}, fruit = {};
  md.forEach(d => {
    const n = serves[d.id]; if (!n) return;
    d.ings.forEach(i => {
      const ml = A.mlOf(i); if (!ml) return;
      if (freshJuice(i.n)) { const f = fruitOf(i.n); if (f) fruit[f[0]] = (fruit[f[0]] || 0) + ml * n / f[2]; prep[i.n] = (prep[i.n] || 0) + ml * n; return; }
      if ((A.PREPRE.test(i.n) && !/juice|monin|giffard|grenadine|rose's|bottled/i.test(i.n)) || /house|homemade|infus/i.test(i.n)) prep[i.n] = (prep[i.n] || 0) + ml * n;
      else { const k = A.pkey(i.n); items[k] = items[k] || {name: A.ingName(i.n), ml: 0}; items[k].ml += ml * n; }
    });
    if (d.garnish && !/^none/i.test(d.garnish)) { garn[d.garnish] = (garn[d.garnish] || 0) + n; const f = fruitOf(d.garnish); if (f) fruit[f[0]] = (fruit[f[0]] || 0) + n / f[3]; }
  });
  return {st, md, serves, items, prep, garn, fruit};
};
const orderRows = W => {
  const {st} = W, rows = Object.entries(W.items).map(([k, it]) => {
    const p = A.prices[k], size = p?.size || A.BOTTLE(it.name), use = it.ml / size;
    const par = st.par[k] ?? Math.ceil(use * (1 + st.buf / 100)), on = st.onhand[k] ?? null, order = Math.max(0, Math.ceil(par - (on || 0)));
    return {k, name: it.name, cat: cat(it.name), size, use, par, parSet: st.par[k] != null, on, order, cost: p?.cost ? order * p.cost : null};
  });
  Object.entries(W.fruit).forEach(([n, q]) => { const k = 'fruit-' + n.toLowerCase(), par = st.par[k] ?? Math.ceil(q * (1 + st.buf / 100)), on = st.onhand[k] ?? null; rows.push({k, name: n, cat: 'Fresh fruit', size: 0, use: q, par, parSet: st.par[k] != null, on, order: Math.max(0, Math.ceil(par - (on || 0))), cost: null, unit: 'fruit'}); });
  return rows.sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat) || b.use - a.use);
};
const unitTxt = (r, q) => r.unit === 'fruit' ? `${Math.ceil(q)}` : `${(Math.round(q * 10) / 10).toFixed(1)} × ${r.size >= 1000 ? r.size / 1000 + 'L' : r.size + 'ml'}`;
const stock = () => {
  const h = A.host('stock');
  if (!A.isManager()) return h.innerHTML = A.gateMsg();
  const W = weekly(), st = W.st, rows = orderRows(W), total = rows.reduce((a, r) => a + (r.cost || 0), 0), unpriced = rows.filter(r => r.order && r.cost == null && r.unit !== 'fruit').length;
  const perDay = 1 / Math.max(1, st.days);
  const servesWk = Math.round(st.covers * st.dpc);
  h.innerHTML = A.head('Order stock', `Order sheets and a daily prep list for the ${esc(A.menuLabel()).toLowerCase()}, built from the covers you expect. Pars and counts save for next time.`) + `<div class="wrap pad">
   <div class="panel f3 noprint">
    <label>Covers a week<input id="sk-covers" type="number" min="0" value="${st.covers}"></label>
    <label>Cocktails per cover<input id="sk-dpc" type="number" min="0" step="0.1" value="${st.dpc}"></label>
    <label>Days open a week<input id="sk-days" type="number" min="1" max="7" value="${st.days}"></label>
    <label>Safety stock %<input id="sk-buf" type="number" min="0" max="200" value="${st.buf}"></label>
   </div>
   <p class="muted noprint">About <b>${servesWk}</b> cocktails a week, ${Math.round(servesWk * perDay)} a day. <a href="#costing">Bottle sizes and prices</a> come from Costing.</p>
   <details class="panel noprint"><summary><b>Sales mix</b>: how each drink sells compared with the rest</summary>
    <p class="muted">1 = average. Put 2 on a drink that sells twice as much, 0 on one you will not sell this week.</p>
    <div class="ticks wide">${W.md.map(d => `<label class="tick"><span>${esc(d.name)} <small>${Math.round(W.serves[d.id])}/wk</small></span><input class="pin mixin" type="number" min="0" step="0.5" data-skmix="${esc(d.id)}" value="${st.mix[d.id] ?? 1}" aria-label="Sales mix for ${esc(d.name)}"></label>`).join('')}</div>
   </details>

   <div class="prtop"><h3 id="sk-order-h">Order sheet</h3><div class="actions noprint"><button type="button" class="btn alt sm" id="sk-copy" data-label="Copy order">Copy order</button>${pdfBtn('sk-pdf', 'Export PDF')}<button type="button" class="link" id="sk-clear">Clear counts</button></div></div>
   ${printHead('Order sheet and prep list')}
   <p class="muted">Par = what you want on the shelf at the start of the week. Count what you have, and Order fills the gap. Pars start at one week's use plus safety stock until you set your own.</p>
   <table class="stack cpt order"><thead><tr><th>Item</th><th>Use a week</th><th>Par</th><th>On hand</th><th>Order</th><th>Cost</th></tr></thead><tbody>${CATS.map(c => { const rs = rows.filter(r => r.cat === c); return rs.length ? `<tr class="cathead"><th colspan="6">${esc(c)}</th></tr>` + rs.map(r => `<tr><td>${esc(r.name)}</td><td>${unitTxt(r, r.use)}</td><td><input class="pin" type="number" min="0" step="1" data-skpar="${esc(r.k)}" value="${r.parSet ? r.par : ''}" placeholder="${r.par}" aria-label="Par for ${esc(r.name)}"></td><td><input class="pin" type="number" min="0" step="0.5" data-skon="${esc(r.k)}" value="${r.on ?? ''}" placeholder="0" aria-label="On hand ${esc(r.name)}"></td><td><b>${r.order}</b> ${r.unit === 'fruit' ? '' : '<small class="muted">bottles</small>'}</td><td>${r.cost == null ? '' : money(r.cost)}</td></tr>`).join('') : ''; }).join('')}</tbody>
    <tfoot><tr><th colspan="5">Order total ex VAT${unpriced ? ` <small class="muted">(${unpriced} item${unpriced > 1 ? 's' : ''} not priced)</small>` : ''}</th><th>${money(total)}</th></tr></tfoot></table>

   <h3>Daily prep list</h3>
   <p class="muted">For one day of ${Math.round(servesWk * perDay)} cocktails, plus 10%. Fresh citrus juice keeps one shift. For batching a spec, use <a href="#prep">Prep</a>.</p>
   <table class="stack"><thead><tr><th>Make</th><th>Amount</th></tr></thead><tbody>${Object.entries(W.prep).sort((a, b) => b[1] - a[1]).map(([n, ml]) => { const v = ml * perDay * 1.1; return `<tr><td>${esc(n)}</td><td><b>${v >= 1000 ? (v / 1000).toFixed(2) + ' L' : Math.ceil(v / 10) * 10 + 'ml'}</b></td></tr>`; }).join('') || '<tr><td colspan="2" class="muted">Nothing to prep for this menu.</td></tr>'}</tbody></table>
   <h3>Garnish for the day</h3>
   <table class="stack"><thead><tr><th>Garnish</th><th>Pieces</th></tr></thead><tbody>${Object.entries(W.garn).sort((a, b) => b[1] - a[1]).map(([n, q]) => `<tr><td>${esc(n)}</td><td><b>${Math.ceil(q * perDay * 1.1)}</b></td></tr>`).join('') || '<tr><td colspan="2" class="muted">No garnishes on this menu.</td></tr>'}</tbody></table>
   ${pdfHint}
  </div>`;
};
const orderText = () => {
  const rows = orderRows(weekly()).filter(r => r.order > 0);
  return [`Order for ${A.S.venue || 'the bar'}, ${A.today()}`, '', ...CATS.flatMap(c => { const rs = rows.filter(r => r.cat === c); return rs.length ? [c.toUpperCase(), ...rs.map(r => `${r.order} × ${r.name}${r.unit === 'fruit' ? '' : ' (' + r.size + 'ml)'}`), ''] : []; })].join('\n');
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id?.startsWith('sk-')) { setST({[t.id.slice(3)]: Math.max(0, +t.value || 0)}); A.keepFocus(stock, '#' + t.id); }
  const m = t.dataset?.skmix; if (m) { setST({mix: {...ST().mix, [m]: Math.max(0, +t.value || 0)}}); A.keepFocus(stock, `[data-skmix="${m}"]`); }
  const p = t.dataset?.skpar; if (p) { const x = {...ST().par}; t.value === '' ? delete x[p] : x[p] = +t.value; setST({par: x}); A.keepFocus(stock, `[data-skpar="${p}"]`); }
  const o = t.dataset?.skon; if (o) { const x = {...ST().onhand}; t.value === '' ? delete x[o] : x[o] = +t.value; setST({onhand: x}); A.keepFocus(stock, `[data-skon="${o}"]`); }
});
document.addEventListener('click', e => {
  const t = e.target;
  if (t.id === 'sk-copy') A.copy(orderText(), t);
  if (t.id === 'sk-pdf') printPDF('Order sheet ' + new Date().toLocaleDateString('en-GB').replace(/\//g, '-'));
  if (t.id === 'sk-clear') { if (t.dataset.armed !== '1') { t.dataset.armed = '1'; t.textContent = 'Tap again to clear counts'; return; } setST({onhand: {}}); stock(); }
});

/* ===================================================================== */
/* ===== Menu GP dashboard ===== */
const gpRows = () => {
  const W = weekly(), S = A.S;
  return A.menuDrinks().map(d => {
    const c = A.costOf(d, A.prices), sell = +S.sell?.[d.id] || 0, gp = A.gpAt(c.cost, sell), net = sell / (1 + S.vat / 100);
    return {d, cost: c.cost, missing: c.missing, loose: c.loose, sell, gp, cash: sell ? net - c.cost : null, sug: nicePrice(A.suggested(c.cost)), wk: W.serves[d.id] || 0};
  });
};
const advice = r => {
  const S = A.S;
  if (!r.cost) return {t: 'Add bottle prices in Costing to cost this drink.'};
  if (!r.sell) return {t: `No sale price yet. ${money(r.sug)} hits your ${S.gp}% target.`, p: r.sug};
  if (r.gp < S.gp) return {t: `Below target. Raise to ${money(r.sug)} for ${Math.round(A.gpAt(r.cost, r.sug))}% GP.`, p: r.sug, up: (r.sug - r.sell) / (1 + S.vat / 100) * r.wk};
  if (r.gp >= S.gp + 10) { const lo = nicePrice(A.suggested(r.cost) + .01); return lo < r.sell ? {t: `Well above target. You could run it at ${money(lo)} as an offer and still make ${S.gp}%.`} : {t: 'Strong margin.'}; }
  return {t: 'On target.'};
};
const gp = () => {
  const h = A.host('gp');
  if (!A.isManager()) return h.innerHTML = A.gateMsg();
  const S = A.S, rows = gpRows(), live = rows.filter(r => r.gp != null && r.cost > 0);
  const avg = live.length ? live.reduce((a, r) => a + r.gp, 0) / live.length : null;
  const wsum = live.reduce((a, r) => a + r.wk * r.sell / (1 + S.vat / 100), 0), wcost = live.reduce((a, r) => a + r.wk * r.cost, 0);
  const mixGP = wsum ? (1 - wcost / wsum) * 100 : null;
  const below = live.filter(r => r.gp < S.gp), extra = rows.reduce((a, r) => a + (advice(r).up || 0), 0);
  const byGP = live.slice().sort((a, b) => b.gp - a.gp), byCash = live.slice().sort((a, b) => b.cash - a.cash);
  const max = Math.max(100, ...live.map(r => r.gp));
  h.innerHTML = A.head('Menu GP', `Your best and worst margin drinks on the ${esc(A.menuLabel()).toLowerCase()}, against your ${S.gp}% target, with price suggestions. Costs and prices come from <a href="#costing">Costing</a>.`) + `<div class="wrap pad">
   <div class="stats">
    <div><b>${avg == null ? '–' : Math.round(avg) + '%'}</b><span>average GP across ${live.length} priced drinks</span></div>
    <div><b>${mixGP == null ? '–' : Math.round(mixGP) + '%'}</b><span>GP weighted by your sales mix</span></div>
    <div><b>${below.length}</b><span>below your ${S.gp}% target</span></div>
    <div><b>${extra > 0 ? money(extra) : '–'}</b><span>extra GP a week if you take the raises</span></div>
   </div>
   ${live.length ? `<h3>GP by drink</h3>
   <div class="gpchart" role="img" aria-label="GP percentage for each priced drink, highest first. The table below has the same numbers.">
    <div class="gptarget" style="left:calc(10em + 10px + (100% - 10em - 4.5em - 20px) * ${S.gp / max})"><span>${S.gp}% target</span></div>
    ${byGP.map(r => `<div class="barrow gprow ${r.gp < S.gp ? 'under' : ''}" title="${esc(r.d.name)}: cost ${money(r.cost)}, sells ${money(r.sell)}, margin ${money(r.cash)} a drink"><a href="#${esc(r.d.id)}">${esc(r.d.name)}</a><i style="width:${Math.max(1, r.gp / max * 100)}%"></i><b>${Math.round(r.gp)}%${r.gp < S.gp ? ' <small>below</small>' : ''}</b></div>`).join('')}
   </div>
   <div class="cards2">
    <div class="panel"><h3>Best margins</h3><ol class="rank">${byCash.slice(0, 5).map(r => `<li><a href="#${esc(r.d.id)}">${esc(r.d.name)}</a> <span>${money(r.cash)} a drink · ${Math.round(r.gp)}%</span></li>`).join('')}</ol></div>
    <div class="panel"><h3>Worst margins</h3><ol class="rank">${byCash.slice(-5).reverse().map(r => `<li><a href="#${esc(r.d.id)}">${esc(r.d.name)}</a> <span>${money(r.cash)} a drink · ${Math.round(r.gp)}%</span></li>`).join('')}</ol></div>
   </div>` : `<div class="panel"><h3>Nothing to chart yet</h3><p>Enter bottle prices and your sale prices in <a href="#costing">Costing</a> and this page fills in.</p></div>`}
   ${rows.some(r => r.cost) ? `<h3>Price suggestions</h3>
   ${rows.some(r => !r.cost) ? `<p class="muted">${rows.filter(r => !r.cost).length === 1 ? '1 drink is left out until its' : rows.filter(r => !r.cost).length + ' drinks are left out until their'} bottles are priced.</p>` : ''}
   <table class="stack"><thead><tr><th>Drink</th><th>Cost</th><th>Price now</th><th>GP</th><th>Margin a drink</th><th>Suggestion</th></tr></thead><tbody>${rows.filter(r => r.cost).sort((a, b) => (a.gp ?? -1) - (b.gp ?? -1)).map(r => { const a = advice(r); return `<tr><td><a href="#${esc(r.d.id)}">${esc(r.d.name)}</a>${r.missing.length && r.cost ? `<br><small class="muted">Some bottle prices missing</small>` : ''}${r.loose.length ? `<br><small class="muted">Without ${esc(r.loose.join(', ').toLowerCase())}</small>` : ''}</td><td>${r.cost ? money(r.cost) : ''}</td><td>${r.sell ? money(r.sell) : ''}</td><td>${r.gp == null || !r.cost ? '' : `<b class="${r.gp >= S.gp ? 'okc' : 'noc'}">${Math.round(r.gp)}%</b>`}</td><td>${r.cash == null || !r.cost ? '' : money(r.cash)}</td><td>${esc(a.t)}${a.p && a.p !== r.sell ? ` <button type="button" class="btn sm alt" data-gpset="${esc(r.d.id)}" data-p="${a.p}">Use ${money(a.p)}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>` : ''}
   ${Object.values(A.prices).some(p => p?.est) ? '<p class="muted"><b class="estt">Some bottle costs are wholesaler estimates.</b> Check them in <a href="#costing">Costing</a> before you change menu prices.</p>' : ''}
   <p class="muted">Suggested prices round up to the next 25p (50p above £10) and include ${S.vat}% VAT. Weekly figures use the covers and sales mix from <a href="#stock">Stock</a>.</p>
  </div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gpset]'); if (!b) return;
  A.S.sell = {...A.S.sell, [b.dataset.gpset]: +b.dataset.p}; A.saveSettings(); A.flash('Price updated. Staff see it in the drink cards.'); gp();
});

/* ---------- register the views ---------- */
window.SCX.addView('manager', 'reports', 'Reports', reports, 'team');
window.SCX.addView('manager', 'notices', 'Announcements', notices, 'reports');
window.SCX.addView('manager', 'gp', 'GP', gp, 'costing');
window.SCX.addView('manager', 'stock', 'Stock', stock, 'prep');
window.SCX.addView('bar', 'news', 'News', news, 'drinks');

/* ---------- styles for these views ---------- */
const css = document.createElement('style');
css.textContent = `
.printonly{display:none}
.matrix{font-size:14px;min-width:100%}.matrix th,.matrix td{white-space:nowrap;text-align:center}.matrix td:first-child,.matrix th:first-child{text-align:left;position:sticky;left:0;background:var(--bg)}
.matrix td.ms{font-weight:700;color:var(--ok)}
.stepchip{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:3px 10px;margin:2px 0;font-size:14px;color:var(--mute)}.stepchip.on{color:var(--ink);font-weight:600}
.actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.sigs{display:none}
.ann h3{margin:4px 0 6px}.pre{white-space:pre-wrap}.ann.unread{border-left:6px solid var(--redbg)}
.newtag{color:var(--red)}
.order .cathead th{background:var(--soft);color:var(--ink);font-size:15px;padding-top:14px}
.order tfoot th{font-size:16px;color:var(--ink);border-top:2px solid var(--ink)}
.tick input.mixin{width:84px;height:auto;flex:none;margin-left:auto}
.gpchart{position:relative;display:grid;gap:6px;margin-bottom:24px;padding-top:26px}
.gprow{grid-template-columns:minmax(0,10em) minmax(0,1fr) 4.5em}
.gprow i{border-radius:0 4px 4px 0;max-width:100%}
.gprow.under i{background:var(--mute)}
.gprow b small{font-weight:600;color:var(--bad)}
.gptarget{position:absolute;top:0;bottom:0;border-left:2px dashed var(--ink);pointer-events:none}
.gptarget span{position:absolute;top:0;left:6px;font-size:13px;font-weight:600;white-space:nowrap;color:var(--mute)}
ol.rank{padding-left:22px;margin:0}ol.rank li{padding:6px 0;border-bottom:1px solid var(--line)}ol.rank span{display:block;color:var(--mute);font-size:14px}
@media(max-width:600px){.gprow{grid-template-columns:minmax(0,7.5em) minmax(0,1fr) 4.5em}.gptarget{display:none}.order .cathead{display:block}.order .cathead th{display:block}}
@media print{
 @page{size:A4;margin:12mm}
 html,body{background:#fff!important;color:#000!important;font-size:11pt}
 header,#toast,#coach,.noprint,.hero,.credits{display:none!important}
 .printonly{display:block}span.printonly{display:inline}
 .phead{display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:12px;font-size:12pt}
 .wrap{max-width:none;padding:0}.pad{padding:0}
 .panel{border:1px solid #999;break-inside:avoid}
 table{width:100%;font-size:10pt}tr{break-inside:avoid}td,th{padding:4px 6px;border-bottom:1px solid #bbb;color:#000}
 .stack thead{display:table-header-group!important}.stack tr{display:table-row!important}.stack td{display:table-cell!important;padding:4px 6px!important}.stack td::before{display:none!important}
 .scroll{overflow:visible}.matrix{font-size:8pt}.matrix th{white-space:normal}
 a{color:#000;text-decoration:none}.pin{border:0;background:none;padding:0;min-height:0}
 .sigs{display:grid;gap:18px;margin-top:28px}.sigs div{display:grid;grid-template-columns:auto 1fr auto 8em;gap:8px;align-items:end}.sigs i{border-bottom:1px solid #000;height:22px}
 h3{font-size:14pt;margin:14px 0 6px}
}`;
document.head.appendChild(css);
}
