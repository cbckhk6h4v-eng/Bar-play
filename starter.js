/* New starter path: a first-week plan of five shifts (#starter in the bartender app) and the
   manager's side of it (#starters in Bar Play Manager).
   - House specs: 16 drinks from the menu, easiest builds first, four a day. A manager can pick
     which drinks. A drink ticks itself off at 80% or more in any quiz.
   - Techniques, app features and service skills: a mix of self-ticked and automatic tasks.
   - Manager sign-off: 11 practical checks, then the week as a whole.
   On a team, only a manager can tick the checks, from their own app. On one phone with no
   team, the manager ticks them on the starter's phone with their name.
   Data: CoachStore 'starter' {start, ticks} for each person; TeamStore.starters
   {personId: {name, start, checks: {id: {at, by}}, done: {at, by}}} (managers write);
   S.starterIds in the venue settings; P.course.starter = summary for the manager.
   Loaded after service.js and before app.js. */
{
const A = window.SCX?.api, X = window.SCX, CS = window.CoachStore, TS = window.TeamStore;
if (A && CS && TS) {
const {esc} = A;
const SC = () => A.SC;
const PASS = .8, PER_DAY = 4, SPEC_DAYS = 4, MAX = 24, SPEED = 10;
const dstr = t => t ? new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) : '';

/* ---------- which drinks ---------- */
// Used when the manager has not picked any. Drinks not on the current menu are left out.
const COMMON = ['h-aperol-spritz', 'h-moscow-mule', 'h-dark-stormy', 'h-tequila-sunrise', 'h-tom-collins', 'h-long-island-iced-tea', 'h-daiquiri', 'h-margarita', 'h-cosmopolitan', 'h-espresso-martini', 'h-pornstar-martini', 'h-french-martini', 'h-negroni', 'h-old-fashioned', 'h-mojito', 'h-whisky-sour', 'h-amaretto-sour', 'h-bramble'];
const LIMIT = PER_DAY * SPEC_DAYS;
const hard = d => { const m = d.method.toLowerCase(); return /dry shake|blitz|blend/.test(m) ? 4 : /muddle|churn|soak/.test(m) ? 3 : /shake/.test(m) ? 1 : /stir|roll/.test(m) && !/build/.test(m) ? 2 : 0; };
const drinks = () => {
  const menu = A.menuDrinks(), picked = (A.S.starterIds || []).map(id => SC().byId[id]).filter(Boolean);
  let ds = [...new Set(picked)];
  if (!ds.length) { const common = COMMON.map(id => menu.find(d => d.id === id)).filter(Boolean); ds = [...common, ...menu.filter(d => !common.includes(d))].slice(0, LIMIT); }
  return ds.sort((a, b) => hard(a) - hard(b));
};
const forDay = (ds, i) => { const n = Math.ceil(ds.length / SPEC_DAYS); return i < SPEC_DAYS ? ds.slice(i * n, i * n + n) : []; };

/* ---------- the plan ----------
   Each task: k = saved key, t = text, go = where to do it. auto = the app ticks it. */
const svc = id => (CS.get('service', {})[id]?.best || 0) >= 80;
const DAYS = [
  {t: 'Find your feet', p: 'Learn where things live, how the bar talks, and the drinks you build in the glass.', tasks: [
    {k: 'tour', t: 'Walk the bar with your buddy: glasses, ice, fridges, first aid box and fire exits'},
    {k: 'open', t: 'Do the opening checklist with your buddy', go: '#checklists'},
    {k: 'calls', t: 'Learn the bar calls', go: '#calls'},
    {k: 'g-build', t: 'Watch "Build a highball", then make one with water', go: '#guide-build'}]},
  {t: 'Shake and strain', p: 'Most of the menu is shaken. Get the shake and the strain right and the rest follows.', tasks: [
    {k: 'g-shake', t: 'Watch "Shake and strain", then practise with water and ice', go: '#guide-shake'},
    {k: 'g-fine', t: 'Watch "Double (fine) strain" and try it', go: '#guide-fine'},
    {k: 'jigger', t: 'Pour 25ml and 50ml with a jigger, five times each, no spills'},
    {k: 'allergen', t: 'Ask your manager where the allergen information is kept', go: ''}]},
  {t: 'Stir, garnish and look after everyone', p: 'Stirred drinks, clean garnishes, and proper drinks for guests who are not drinking.', tasks: [
    {k: 'g-stir', t: 'Watch "Stir and strain" and practise with water', go: '#guide-stir'},
    {k: 'g-garnish', t: 'Watch "Garnishes", then cut a twist, a wedge and a wheel', go: '#guide-garnish'},
    {k: 'zero', t: 'Score 80% in the alcohol-free quiz', go: '#zero', auto: () => (CS.get('zero', {}).best || 0) >= 80},
    {k: 's-recommend', t: 'Pass "Recommending drinks" in Service skills', go: '#service', auto: () => svc('recommend')}]},
  {t: 'Muddle, foam and tricky moments', p: 'The slower builds, and what to do when a guest is not happy.', tasks: [
    {k: 'g-muddle', t: 'Watch "Muddle and churn" and practise', go: '#guide-muddle'},
    {k: 'g-dry', t: 'Watch "Dry shake for egg white" and practise', go: '#guide-dry'},
    {k: 's-complaints', t: 'Pass "Handling complaints" in Service skills', go: '#service', auto: () => svc('complaints')},
    {k: 'age', t: 'Talk through ID checks and refusing service with your manager'}]},
  {t: 'Put it together', p: 'Speed, selling and closing down. Then your manager watches you work and signs you off.', tasks: [
    {k: 'speed', t: `Get ${SPEED} right in a speed round`, go: '#practice', auto: () => (A.P.course.speed || 0) >= SPEED},
    {k: 's-upsell', t: 'Pass "Upselling" in Service skills', go: '#service', auto: () => svc('upsell')},
    {k: 'close', t: 'Do the closing checklist with your buddy', go: '#checklists'},
    {k: 'again', t: 'Make any three of your drinks from memory, start to finish'}]}
];
const CHECKS = [
  ['Techniques', [['build', 'Builds a highball: full glass of ice, right order, gentle stir'], ['shake', 'Shakes hard and strains clean, single and double'], ['stir', 'Stirs a drink until it is ice cold, without splashing'], ['muddle', 'Muddles without shredding the mint, and churns crushed ice'], ['garnish', 'Cuts a clean twist, wedge and wheel']]],
  ['House specs', [['jigger', 'Measures to the line with a jigger, every time'], ['three', 'Makes three starter drinks to spec, from memory']]],
  ['Service and safety', [['age', 'Checks ID and knows when to refuse a sale'], ['allergen', 'Finds the allergen information and never guesses'], ['guest', 'Greets, recommends a drink and handles a small complaint'], ['station', 'Sets up, keeps and closes down a clean station']]]
];
const ALLCHECKS = CHECKS.flatMap(([, l]) => l.map(([k]) => k));

/* ---------- state ---------- */
let recs = {}, open = null, who = '', picking = false, pickQ = '', adding = false;
const me = () => window.SpecSync?.team?.()?.id || A.me || TS.deviceId();
const mine = () => CS.get('starter', {start: 0, ticks: {}});
const myName = () => A.myName();
const joined = () => !!window.SpecSync?.joined;
const nChecks = r => ALLCHECKS.filter(k => r?.checks?.[k]).length;
const progress = () => {
  const st = mine(), h = SC().hist(), ds = drinks();
  const days = DAYS.map((d, i) => {
    const specs = forDay(ds, i), known = specs.filter(x => h[x.id]?.full >= PASS);
    const tasks = d.tasks.map(t => ({...t, done: t.auto ? t.auto() : !!st.ticks?.[t.k]}));
    const of = specs.length + tasks.length, done = known.length + tasks.filter(t => t.done).length;
    return {...d, i, specs, known, tasks, of, done, full: done >= of};
  });
  return {days, done: days.reduce((a, d) => a + d.done, 0), of: days.reduce((a, d) => a + d.of, 0), start: st.start};
};
// The manager sees this next to the training scores.
const summarise = () => {
  if (!mine().start) return false;
  const p = progress(), s = {start: p.start, done: p.done, of: p.of, days: p.days.map(d => d.full ? 1 : 0)};
  if (JSON.stringify(A.P.course.starter) === JSON.stringify(s)) return false;
  A.pset('course', {...A.P.course, starter: s}); return true;
};
const oScore = X.onScore;
X.onScore = (...a) => { try { summarise(); } catch (e) { console.warn(e); } return oScore.apply(X, a); };
const push = () => { if (summarise()) oScore.call(X); };

/* ---------- bartender: my first week ---------- */
const checksHTML = (r, edit, pid) => CHECKS.map(([g, l]) => `<h4>${esc(g)}</h4><div class="fl-checks">${l.map(([k, t]) => { const c = r?.checks?.[k]; const note = c ? `<small>${esc(c.by || 'Manager')}, ${esc(dstr(c.at))}</small>` : '';
  return edit ? `<label class="tick"><input type="checkbox" data-stcheck="${esc(pid)}|${k}" ${c ? 'checked' : ''}> <span>${esc(t)} ${note}</span></label>`
    : `<p class="tick ${c ? 'on' : ''}"><b aria-label="${c ? 'Signed off' : 'Not yet'}">${c ? '✓' : '○'}</b> <span>${esc(t)} ${note}</span></p>`; }).join('')}</div>`).join('');
const doneHTML = (r, edit, pid) => r?.done ? `<p class="fl-note ok"><b>Week one signed off</b> by ${esc(r.done.by || 'Manager')}, ${esc(dstr(r.done.at))}.${edit ? ` <button type="button" class="link" data-stdone="${esc(pid)}|0">Undo</button>` : ''}</p>`
  : edit ? `<button type="button" class="btn" data-stdone="${esc(pid)}|1" ${nChecks(r) < ALLCHECKS.length ? 'disabled' : ''}>Sign off week one</button>${nChecks(r) < ALLCHECKS.length ? `<p class="muted">${ALLCHECKS.length - nChecks(r)} check${ALLCHECKS.length - nChecks(r) === 1 ? '' : 's'} to go first.</p>` : ''}` : '';
const render = force => {
  const h = A.host('starter'); if (force !== true && typing(h)) return;
  const p = progress(), r = recs[me()];
  if (!p.start) {
    h.innerHTML = A.head('Your first week', 'New behind the bar? Five shifts, one step at a time: house specs, techniques and service, then your manager signs you off.') + `<div class="wrap pad"><div class="panel">
     <h3>What you will do</h3><ol class="fl-plan">${DAYS.map(d => `<li><b>${esc(d.t)}</b><br><span class="muted">${esc(d.p)}</span></li>`).join('')}</ol>
     ${window.BPMenuPick?.needed() ? `<p class="fl-note"><b>First, pick your venue's menu.</b> Then you learn the drinks you will really make, not all ${A.menuDrinks().length} on the house list. <a href="#pickmenu">Pick your menu</a></p>` : ''}
     <button type="button" class="btn" data-st="start">Start my first week</button></div></div>`;
    return;
  }
  push();
  const cur = p.days.find(d => !d.full)?.i ?? DAYS.length, show = open === null ? cur : open;
  const edit = !joined();
  h.innerHTML = A.head('Your first week', r?.done ? 'Signed off. Nice work.' : p.done >= p.of ? 'Every task is done. Ask your manager to finish your sign-off.' : `${p.done} of ${p.of} tasks done, ${nChecks(r)} of ${ALLCHECKS.length} manager checks.`, `<div class="pbar"><i style="width:${p.done / p.of * 100}%"></i></div>`) + `<div class="wrap pad">
   ${r?.done ? `<div class="panel">${doneHTML(r)}<p>Next: the <a href="#training">Training path</a> takes you through the rest of the menu, then your certificate.</p></div>` : ''}
   ${p.days.map(d => { const next = d.specs.find(x => !d.known.includes(x)); return `<section class="panel fl-day${d.full ? ' done' : ''}">
    <button type="button" class="fl-dayh" data-stday="${d.i}" aria-expanded="${show === d.i}"><span class="fl-n">${d.full ? '✓' : d.i + 1}</span><span><b>Day ${d.i + 1}: ${esc(d.t)}</b><small>${d.done} of ${d.of} done${d.i === cur ? ' · You are here' : ''}</small></span></button>
    ${show === d.i ? `<div class="fl-dayb"><p>${esc(d.p)}</p>
     ${d.specs.length ? `<h4>Today's specs</h4><p class="muted">Read each spec, then score 80% or more in its quiz.</p><div class="mini">${d.specs.map(x => `<a href="#${esc(x.id)}" class="${d.known.includes(x) ? 'fl-known' : ''}">${d.known.includes(x) ? '✓ ' : ''}${esc(x.name)}</a>`).join('')}</div>${next ? `<a class="btn" href="#quiz-${esc(next.id)}">Quiz me: ${esc(next.name)}</a>` : ''}` : ''}
     <h4>To do</h4><div class="fl-checks">${d.tasks.map(t => t.auto ? `<p class="tick ${t.done ? 'on' : ''}"><b aria-label="${t.done ? 'Done' : 'Not yet'}">${t.done ? '✓' : '○'}</b> <span>${esc(t.t)} <small>Ticks itself</small></span>${t.go ? `<a href="${t.go}">Open</a>` : ''}</p>`
       : `<label class="tick"><input type="checkbox" data-sttask="${t.k}" ${t.done ? 'checked' : ''}> <span>${esc(t.t)}</span>${t.go ? `<a href="${t.go}">Open</a>` : ''}</label>`).join('')}</div></div>` : ''}
   </section>`; }).join('')}
   <section class="panel" id="st-sign"><h3>Manager sign-off</h3>
    ${edit ? `<p>Your manager watches you do each one, then ticks it here.</p><label>Manager's name<input id="st-by" value="${esc(CS.get('starterBy', ''))}" autocomplete="off" placeholder="Needed before ticking"></label>` : '<p>Your manager ticks these in their app once they have seen you do them.</p>'}
    ${checksHTML(r, edit, me())}${edit || r?.done ? doneHTML(r, edit, me()) : ''}</section>
   <p><button type="button" class="link" data-st="reset">Start the week again</button></p></div>`;
};
// A change from another phone must not redraw the page under someone who is typing.
const typing = h => { const a = document.activeElement; return !!(a && h.contains(a) && /^(text|search)$/.test(a.type || '')); };

/* ---------- manager: starters ---------- */
const people = () => {
  const ids = new Set([...Object.keys(recs), ...Object.keys(A.scores).filter(id => A.scores[id]?.course?.starter)]);
  return [...ids].map(id => ({id, r: recs[id], s: A.scores[id]?.course?.starter, name: A.names[id] || recs[id]?.name || A.scores[id]?.name || 'Team member'})).sort((a, b) => !!a.r?.done - !!b.r?.done || a.name.localeCompare(b.name));
};
const pickHTML = () => {
  const on = new Set(A.S.starterIds || []), q = SC().fold(pickQ), menu = A.menuDrinks(), pool = [...menu, ...[...on].map(id => SC().byId[id]).filter(d => d && !menu.includes(d))].filter(d => !q || d.text.includes(q)).sort((a, b) => on.has(b.id) - on.has(a.id) || a.name.localeCompare(b.name));
  return `<p class="muted">Tick up to ${MAX}. They are shared out over the first four days, easiest first. With none ticked, starters get ${LIMIT} common drinks from the ${esc(A.menuLabel()).toLowerCase()}.</p>
   <div class="search"><input id="st-q" type="search" placeholder="Find a drink" aria-label="Find a drink" value="${esc(pickQ)}"></div>
   <div class="ticks">${pool.map(d => `<label class="tick"><input type="checkbox" data-stpick="${esc(d.id)}" ${on.has(d.id) ? 'checked' : ''}> ${esc(d.name)}</label>`).join('')}</div>`;
};
const manage = force => {
  const h = A.host('starters');
  if (!A.isManager()) return h.innerHTML = A.gateMsg();
  if (force !== true && typing(h)) return;
  const ps = people(), p = ps.find(x => x.id === who);
  const ds = drinks();
  h.innerHTML = A.head('New starters', 'The first-week plan: what each starter has done, and your practical sign-off.', `<p class="muted">${esc(A.status)}</p>`) + `<div class="wrap pad">
   ${p ? `<div class="panel"><button type="button" class="link" data-stwho="">‹ All starters</button><h3>${esc(p.name)}</h3>
     <p class="muted">${p.s ? `Started ${esc(dstr(p.s.start))}. ${p.s.done} of ${p.s.of} tasks done in the app. Days finished: ${p.s.days.map((d, i) => d ? i + 1 : 0).filter(Boolean).join(', ') || 'none yet'}.` : 'No activity from their app yet. You can still tick what you see them do.'}</p>
     ${myName() ? '' : '<label>Your name, shown on the sign-off<input id="st-by" autocomplete="name"></label>'}
     ${checksHTML(p.r, true, p.id)}${doneHTML(p.r, true, p.id)}
     ${p.r && !p.s ? `<p><button type="button" class="link" data-stdel="${esc(p.id)}">Remove ${esc(p.name)}</button></p>` : ''}</div>`
   : `${ps.length ? `<table class="stack"><thead><tr><th>Name</th><th>Tasks</th><th>Days finished</th><th>Your checks</th><th>Week one</th></tr></thead><tbody>${ps.map(x => `<tr><td><button type="button" class="link" data-stwho="${esc(x.id)}">${esc(x.name)}</button></td><td>${x.s ? `${x.s.done} of ${x.s.of}` : '–'}</td><td>${x.s ? `${x.s.days.filter(Boolean).length} of ${DAYS.length}` : '–'}</td><td>${nChecks(x.r)} of ${ALLCHECKS.length}</td><td>${x.r?.done ? `✓ ${esc(dstr(x.r.done.at))}` : 'In progress'}</td></tr>`).join('')}</tbody></table>`
     : `<div class="panel"><h3>No starters yet</h3><p>When someone taps <b>Start my first week</b> in Bar Play › Practice, they appear here${joined() ? '' : ' once team sync is on'}. You can add someone yourself too.</p></div>`}
   <div class="actions fl-gap"><button type="button" class="btn alt" data-st="add" aria-expanded="${adding}">Add a starter</button></div>
   ${adding ? '<form class="panel f3" id="st-add"><label>Name<input id="st-name" required maxlength="60" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Add</button></div><p class="muted">For someone who is not using the app on their own phone.</p></form>' : ''}`}
   ${p ? '' : `<div class="panel fl-gap"><h3>First-week drinks</h3><p>${ds.map(d => esc(d.name)).join(', ')}.</p><button type="button" class="btn alt" data-st="pick" aria-expanded="${picking}">${picking ? 'Done' : 'Change the drinks'}</button>${picking ? pickHTML() : ''}</div>`}
  </div>`;
};
X.addView('bar', 'starter', 'First week', render, 'quiz');
X.addView('manager', 'starters', 'New starters', manage, 'team');

/* ---------- saving ---------- */
const redraw = sel => { const fn = A.cur === 'starters' ? manage : A.cur === 'starter' ? render : null; if (fn) sel ? A.keepFocus(() => fn(true), sel) : fn(true); };
const quiet = () => { if (A.cur === 'starters') manage(); else if (A.cur === 'starter') render(); };
const save = (pid, fn) => {
  const r = JSON.parse(JSON.stringify(recs[pid] || {})); r.checks ||= {};
  r.name ||= pid === me() ? myName() : A.names[pid] || ''; r.start ||= Date.now();
  fn(r); recs = {...recs, [pid]: r};
  TS.starters.save(pid, r).catch(e => { console.warn(e); A.flash('That did not save. Try again.'); });
};
const by = () => {
  // In the manager app it is the manager's own name. On a starter's phone the manager types theirs.
  if (A.cur === 'starters' && myName()) return myName();
  const i = A.$('#v-' + A.cur + ' #st-by'), n = (i?.value || '').trim();
  if (!n) { i?.focus(); A.flash(A.cur === 'starters' ? 'Add your name first.' : 'Add the manager\'s name first.'); return ''; }
  if (A.cur === 'starters') A.setName(n); else CS.set('starterBy', n);
  return n;
};
TS.starters.watch(m => { const skip = JSON.stringify(m) === JSON.stringify(recs); recs = m; if (!skip) quiet(); });
CS.onChange(k => { if (k === 'starter' || k === '*') quiet(); });

document.addEventListener('change', e => {
  const t = e.target, c = t.dataset?.stcheck;
  if (c) {
    const [pid, k] = c.split('|'), n = by(); if (!n) { t.checked = !t.checked; return; }
    save(pid, r => { if (t.checked) r.checks[k] = {at: Date.now(), by: n}; else { delete r.checks[k]; delete r.done; } });
    return redraw(`[data-stcheck="${c}"]`);
  }
  if (t.dataset?.sttask) { const k = t.dataset.sttask, y = t.checked; CS.update('starter', mine(), s => { s.ticks ||= {}; if (y) s.ticks[k] = Date.now(); else delete s.ticks[k]; return s; }); redraw(`[data-sttask="${k}"]`); }
  if (t.dataset?.stpick) {
    const s = new Set(A.S.starterIds || []); t.checked ? s.add(t.dataset.stpick) : s.delete(t.dataset.stpick);
    if (s.size > MAX) { t.checked = false; return A.flash(`${MAX} is plenty for a first week.`); }
    A.S.starterIds = [...s]; A.saveSettings(); redraw(`[data-stpick="${CSS.escape(t.dataset.stpick)}"]`);
  }
});
document.addEventListener('input', e => { if (e.target.id === 'st-q') { pickQ = e.target.value; A.keepFocus(() => manage(true), '#st-q'); } if (e.target.id === 'st-by' && A.cur !== 'starters') CS.set('starterBy', e.target.value.trim()); });
document.addEventListener('submit', e => {
  if (e.target.id !== 'st-add') return; e.preventDefault();
  const name = A.$('#st-name').value.trim(); if (!name) return;
  const id = A.uid('t'), start = Date.now();
  TS.trainees.save(id, {name, start}).catch(() => {});
  save(id, r => { r.name = name; r.start = start; });
  adding = false; who = id; manage(true); scrollTo(0, 0);
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-st],[data-stday],[data-stdone],[data-stwho],[data-stdel]'); if (!t) return;
  const ds = t.dataset;
  if (ds.stday) { const i = +ds.stday, was = t.getAttribute('aria-expanded') === 'true'; open = was ? -1 : i; return redraw(`[data-stday="${i}"]`); }
  if (ds.stdone) { const [pid, on] = ds.stdone.split('|'); if (on === '1') { const n = by(); if (!n) return; save(pid, r => { r.done = {at: Date.now(), by: n}; }); A.flash('Week one signed off.'); } else save(pid, r => { delete r.done; }); return redraw(); }
  if (ds.stwho !== undefined) { who = ds.stwho; manage(true); return scrollTo(0, 0); }
  if (ds.stdel) {
    if (ds.armed !== '1') { ds.armed = '1'; t.textContent = 'Tap again to remove'; return; }
    recs = {...recs}; delete recs[ds.stdel]; TS.starters.remove(ds.stdel).catch(() => {}); who = ''; return manage(true);
  }
  if (ds.st === 'start') { CS.set('starter', {start: Date.now(), ticks: {}}); open = 0; render(true); push(); return scrollTo(0, 0); }
  if (ds.st === 'reset') { if (ds.armed !== '1') { ds.armed = '1'; t.textContent = 'Tap again to clear your ticks'; return; } CS.set('starter', {start: Date.now(), ticks: {}}); open = null; render(true); return scrollTo(0, 0); }
  if (ds.st === 'add') { adding = !adding; manage(true); A.$('#st-name')?.focus(); }
  if (ds.st === 'pick') { picking = !picking; pickQ = ''; manage(true); }
});
}
}
