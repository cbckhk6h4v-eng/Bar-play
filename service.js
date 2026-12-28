/* Service skills (#service, bartender app): practice for upselling, recommending drinks and
   handling complaints. Each round has six guest situations, plus three "match the drink"
   questions made from the current menu for Recommending, then one to say out loud.
   Lessons and situations are in service-data.js. Loaded before app.js.
   Data: CoachStore 'service' {moduleId: {best, n, last}} for each person; a summary goes to
   the manager in P.course.service with the training scores. */
{
const A = window.SCX?.api, X = window.SCX, CS = window.CoachStore, MODS = window.SERVICE;
if (A && CS && MODS) {
const {esc} = A;
const SC = () => A.SC;
const PASS = 80;
let open = null, R = null; // the skill being read, and the round being played

/* ---------- match the drink: a guest's wish, answered from the menu's own specs ---------- */
const has = (d, re) => d.ings.some(i => re.test(i.n));
const spirit = (n, say) => ({say, ok: d => d.sp.includes(n), why: d => n.toLowerCase() + '-based'});
const TRAITS = {
  spirit: [spirit('Gin', 'I love gin'), spirit('Vodka', 'I\'m a vodka drinker'), spirit('Rum', 'I like rum'), spirit('Tequila', 'I\'m in the mood for tequila'), spirit('Whisky', 'I like whisky or bourbon')],
  style: [
    {say: 'I want something long', ok: d => /highball|sling|hurricane|tall/i.test(d.glass), why: d => `served long (${d.glass.split(/[\/(,]/)[0].trim().toLowerCase()})`},
    {say: 'I want something short, with no ice in the glass', ok: d => /^none$|^-?$/i.test((d.ice || '').trim()) && /coup|martini/i.test(d.glass), why: () => 'served up, with no ice'},
    {say: 'I like egg white sours with a foam on top', ok: d => has(d, /egg white|aquafaba/i), why: () => 'has a foam'},
    {say: 'I\'d like some fizz in it', ok: d => has(d, /prosecco|champagne|soda|tonic|ginger (beer|ale)|cola|lemonade|sprite/i), why: () => 'has fizz'},
    {say: 'I like coffee', ok: d => has(d, /coffee|espresso|kahl/i), why: () => 'has coffee in it'}
  ]
};
const FREE = {say: 'I\'m not drinking alcohol tonight', ok: d => SC().isZero(d), why: () => 'alcohol-free'};
const matchQ = used => {
  const s = SC(), menu = A.menuDrinks(), zero = menu.filter(s.isZero), pool = menu.filter(d => !s.isZero(d));
  if (!used.has('free') && Math.random() < .3) {
    const right = s.shuffle(zero.length ? zero : s.D.filter(d => d.src === 'zero'))[0], wrong = s.shuffle(pool).slice(0, 2);
    if (right && wrong.length === 2) { used.add('free'); return ask([FREE], right, wrong); }
  }
  for (const a of s.shuffle(TRAITS.spirit)) for (const b of s.shuffle(TRAITS.style)) {
    if (used.has(a.say + b.say)) continue;
    const right = pool.filter(d => a.ok(d) && b.ok(d)), near = pool.filter(d => a.ok(d) !== b.ok(d));
    if (!right.length || near.length < 2) continue;
    used.add(a.say + b.say);
    return ask([a, b], s.shuffle(right)[0], s.shuffle(near).slice(0, 2));
  }
  return null;
};
const ask = (ts, right, wrong) => {
  const missing = d => ts.filter(t => !t.ok(d)).map(t => t.say.replace(/^I'm /, 'they are ').replace(/^I'd /, 'they would ').replace(/^I /, 'they said they '));
  return {menu: true, g: `A guest says: "${ts.map((t, i) => i ? t.say.replace(/^I(?='| )/, 'and I') : t.say).join(', ')}." What do you recommend from the menu?`,
    o: [[right.name, 2, `It is ${ts.map(t => t.why(right)).join(' and ')}.`, right.id], ...wrong.map(d => [d.name, 0, `Does not fit: ${missing(d).join(', and ')}.`, d.id])]};
};

/* six situations, taking a different technique each time while there are enough to go round */
const pick = m => {
  const seen = new Set(), all = SC().shuffle(m.s), first = [], rest = [];
  all.forEach(q => { if (q.k && seen.has(q.k)) rest.push(q); else { seen.add(q.k); first.push(q); } });
  return m.tech ? [...first, ...rest].slice(0, 6) : all.slice(0, 6);
};
const techHTML = m => m.tech ? `<h4>${m.tech.length} techniques to try</h4><ol class="fl-tech">${m.tech.map(t => `<li><b>${esc(t.t)}</b><p>${esc(t.how)}</p><p class="fl-say">"${esc(t.say)}"</p></li>`).join('')}</ol><h4>Every time</h4>` : '';

const start = id => {
  const m = MODS.find(x => x.id === id), s = SC(), used = new Set();
  const match = m.menu ? [1, 2, 3].map(() => matchQ(used)).filter(Boolean) : [];
  R = {m, i: 0, ans: null, marks: 0, qs: [...pick(m), ...match].map(q => ({...q, o: s.shuffle(q.o)})), say: s.shuffle(m.say)[0], shown: false, end: false};
};
const finish = () => {
  R.end = true; R.pct = Math.round(R.marks / (R.qs.length * 2) * 100);
  const all = CS.update('service', {}, v => { const b = v[R.m.id] || {best: 0, n: 0}; v[R.m.id] = {best: Math.max(b.best, R.pct), n: b.n + 1, last: Date.now()}; return v; });
  A.pset('course', {...A.P.course, service: Object.fromEntries(MODS.map(m => [m.id, all[m.id]?.best || 0]))});
  X.onScore?.();
};

const roundHTML = () => {
  const n = R.qs.length;
  if (R.end) return `<div class="panel result"><h3>${esc(R.m.t)}: ${R.pct >= PASS ? 'passed' : 'keep practising'}</h3><p class="big">${R.pct}%</p><p>${R.pct >= PASS ? 'Now use it on your next shift.' : `The pass mark is ${PASS}%. Read the key points, then try again.`}</p><div class="actions"><button type="button" class="btn" data-sv="start:${R.m.id}">Go again</button><button type="button" class="btn alt" data-sv="home">All service skills</button></div></div>`;
  if (R.i >= n) return `<div class="panel"><p class="tag">Say it out loud</p><h3 class="q">${esc(R.say[0])}</h3><p class="muted">Say your answer, then compare. This one is not marked.</p>
    ${R.shown ? `<div class="note"><b>For example.</b> ${esc(R.say[1])}</div><p><button type="button" class="btn" data-sv="finish">See my score</button></p>` : '<button type="button" class="btn" data-sv="show">Show an example</button>'}</div>`;
  const q = R.qs[R.i], done = R.ans !== null;
  const best = q.o.find(o => o[1] === 2);
  const got = done ? q.o[R.ans] : null;
  const tech = q.k && R.m.tech?.find(t => t.k === q.k);
  return `<div class="panel"><div class="prtop"><span>${esc(R.m.t)}: ${R.i + 1} of ${n}</span></div><div class="pbar"><i style="width:${R.i / n * 100}%"></i></div>
   <h3 class="q fl-q">${esc(q.g)}</h3>${q.menu ? '' : '<p class="muted">What do you do?</p>'}
   <div class="opts col">${q.o.map((o, k) => `<button type="button" class="opt ${done ? (o[1] === 2 ? 'ok' : k === R.ans ? (o[1] ? 'mid' : 'no') : '') : ''}" data-svo="${k}" ${done ? 'disabled' : ''}>${esc(o[0])}</button>`).join('')}</div>
   ${done ? `<div role="status"><p><b class="mark ${got[1] === 2 ? 'ok' : got[1] ? '' : 'no'}">${got[1] === 2 ? (q.menu ? 'Good match.' : 'Best answer.') : got[1] ? 'Not bad.' : 'Not this one.'}</b> ${esc(got[2])}</p>${got[1] === 2 ? '' : `<p><b>Better:</b> ${esc(best[0])} <span class="muted">${esc(best[2])}</span></p>`}${best[3] ? `<p><a href="#${esc(best[3])}">See the ${esc(best[0])} spec</a></p>` : ''}${tech ? `<p class="fl-tip"><b>Technique: ${esc(tech.t)}.</b> ${esc(tech.how)}</p>` : ''}</div><button type="button" class="btn" data-sv="next">Next</button>` : ''}
   <p><button type="button" class="link" data-sv="home">Stop this round</button></p></div>`;
};
const render = () => {
  const h = A.host('service'), st = CS.get('service', {});
  const next = (MODS.find(m => (st[m.id]?.best || 0) < PASS) || MODS[0]).id; // the one red button: what to do next
  if (R) { h.innerHTML = A.head('Service skills', esc(R.m.blurb)) + `<div class="wrap pad">${roundHTML()}</div>`; return; }
  h.innerHTML = A.head('Service skills', 'Real guest situations, a few minutes at a time. Pick the best reply, see why it works, then say one out loud.') + `<div class="wrap pad"><div class="fl-mods">${MODS.map(m => { const b = st[m.id]?.best || 0; return `<article class="panel"><h3>${esc(m.t)}</h3><p>${esc(m.blurb)}</p>
    <p class="muted">${st[m.id] ? `Best: <b>${b}%</b>${b >= PASS ? ' <span class="okc">✓ Passed</span>' : ` (pass is ${PASS}%)`}` : 'Not tried yet'}</p>
    <div class="actions"><button type="button" class="btn${m.id === next ? '' : ' alt'}" data-sv="start:${m.id}">Practise</button><button type="button" class="btn alt" data-sv="read:${m.id}" aria-expanded="${open === m.id}">Key points</button></div>
    ${open === m.id ? `${techHTML(m)}<ul class="fl-points">${m.points.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}</article>`; }).join('')}</div>
   <p class="muted">Your venue's own rules on refunds, allergies and refusing service come first. Ask your manager if you are not sure.</p></div>`;
};
X.addView('bar', 'service', 'Service skills', render, 'practice');

document.addEventListener('click', e => {
  const o = e.target.closest('[data-svo]');
  if (o && R && R.ans === null) { R.ans = +o.dataset.svo; R.marks += R.qs[R.i].o[R.ans][1]; return A.keepFocus(render, '[data-sv="next"]'); }
  const b = e.target.closest('[data-sv]'); if (!b) return;
  const [k, id] = b.dataset.sv.split(':');
  if (k === 'read') { open = open === id ? null : id; return A.keepFocus(render, `[data-sv="read:${id}"]`); }
  if (k === 'start') start(id);
  if (k === 'home') R = null;
  if (k === 'next') { R.i++; R.ans = null; }
  if (k === 'show') { R.shown = true; return A.keepFocus(render, '[data-sv="finish"]'); }
  if (k === 'finish') finish();
  render(); scrollTo(0, 0);
});
}
}
