/* Alcohol-free section (#zero, both apps): the drinks from zero-data.js together with the
   alcohol-free ones already in the app, how to serve them, and a ten-question quiz.
   Managers mark each suggested spec as checked, and copy one to make their own version.
   Loaded after team.js and coach-store.js, before app.js.
   Data: S.zeroOk {drinkId: time} in the venue settings (managers write); CoachStore 'zero'
   {best, n, last} for each person. */
{
const A = window.SCX?.api, X = window.SCX, CS = window.CoachStore;
if (A && CS) {
const {esc} = A;
const SC = () => A.SC;
const mgr = () => document.documentElement.dataset.mode === 'manager';
const okd = d => !!A.S.zeroOk?.[d.id];
const list = () => SC().D.filter(SC().isZero);
const ROUND = 10, PASS = 80;
let Z = null; // the quiz being taken

const card = d => `<div class="fl-zcard"><a class="card" href="#${esc(d.id)}">${SC().pic(d)}<span><b>${esc(d.name)}</b><small>${esc(d.glass.split(/[\/(,]/)[0].trim())} · ${esc(d.method)}</small></span></a>
  ${d.src === 'zero' ? (okd(d) ? '<span class="fl-pill ok">✓ Checked</span>' : '<span class="fl-pill">Suggested</span>') : `<span class="fl-pill plain">${esc(SC().secLabel(d))}</span>`}
  ${mgr() ? `<label class="tick"><input type="checkbox" data-zmenu="${esc(d.id)}" ${A.S.menuIds.includes(d.id) ? 'checked' : ''}> On the menu</label>${d.src === 'zero' ? `<button type="button" class="link" data-zok="${esc(d.id)}">${okd(d) ? 'Undo check' : 'Mark as checked'}</button>` : ''}` : ''}</div>`;

const buildRound = () => {
  const s = SC(), ds = list(), sh = s.shuffle, own = ds.filter(d => d.src === 'zero');
  // Glass, method, measure and "which drink is this" questions, then service ones.
  const kinds = sh([0, 2, 3, 4, 3, 4]);
  const spec = sh(own.length >= 6 ? own : ds).slice(0, 6).map((d, i) => { const q = s.QUICK[kinds[i]](d, ds.filter(x => x !== d)); return {q: q.q, a: q.a, o: q.o, d}; });
  const serve = sh(window.ZERO_QUIZ).slice(0, ROUND - spec.length).map(k => ({q: k.q, a: k.a, o: sh([k.a, ...k.w]), why: k.why}));
  return sh([...spec, ...serve]);
};
const quizHTML = () => {
  if (Z.i >= Z.qs.length) {
    const pct = Math.round(Z.right / Z.qs.length * 100);
    return `<div class="panel result"><h3>${pct >= PASS ? 'Passed' : 'Nearly there'}</h3><p class="big">${pct}%</p><p>${Z.right} of ${Z.qs.length} right. The pass mark is ${PASS}%.</p>
     ${Z.wrong.length ? `<p><b>Look at these again:</b></p><ul>${Z.wrong.map(w => `<li>${esc(w.q)} <b>${esc(w.a)}</b>${w.d ? ` <a href="#${esc(w.d.id)}">Open the spec</a>` : ''}</li>`).join('')}</ul>` : ''}
     <div class="actions"><button type="button" class="btn" data-zq="start">Go again</button><button type="button" class="btn alt" data-zq="stop">Back to the drinks</button></div></div>`;
  }
  const q = Z.qs[Z.i], done = Z.ans !== null, ok = done && q.o[Z.ans] === q.a;
  return `<div class="panel"><div class="prtop"><span>Question ${Z.i + 1} of ${Z.qs.length}</span><span>${Z.right} right</span></div><h3 class="q">${esc(q.q)}</h3>
   <div class="opts col">${q.o.map((o, k) => `<button type="button" class="opt ${done ? (o === q.a ? 'ok' : k === Z.ans ? 'no' : '') : ''}" data-za="${k}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
   ${done ? `<p role="status">${ok ? '<b class="mark ok">Correct.</b>' : '<b class="mark no">Not quite.</b>'} ${q.why ? esc(q.why) : ok ? '' : `It's ${esc(q.a)}.`} ${q.d ? `<a href="#${esc(q.d.id)}">See the spec</a>` : ''}</p><button type="button" class="btn" data-zq="next">${Z.i < Z.qs.length - 1 ? 'Next' : 'See my score'}</button>` : ''}
   <p><button type="button" class="link" data-zq="stop">Stop the quiz</button></p></div>`;
};
const render = () => {
  const h = A.host('zero'), ds = list(), mine = ds.filter(d => d.src === 'zero'), rest = ds.filter(d => d.src !== 'zero'), best = CS.get('zero', {}).best || 0;
  const checked = mine.filter(okd).length;
  h.innerHTML = A.head('Alcohol-free', mgr() ? `Suggested specs for guests who are not drinking. Make and taste each one, mark it as checked, then put it on the menu. ${checked} of ${mine.length} checked.` : 'Proper drinks for guests who are not drinking, with their own specs and quiz.',
    mgr() ? '' : `<div class="actions"><button type="button" class="btn" data-zq="start">Take the quiz</button>${best ? `<span class="muted">Best: <b>${best}%</b></span>` : ''}</div>`) + `<div class="wrap pad">
   ${Z && !mgr() ? quizHTML() : `
   <details class="panel fl-how" ${mgr() ? '' : 'open'}><summary>How to serve them</summary><ul>
    <li><b>Never ask why.</b> Ask what they like instead: sharp, sweet, bitter or creamy.</li>
    <li><b>Keep it clean.</b> Wash the tins, strainer and jigger first, so no spirit gets in.</li>
    <li><b>No bitters.</b> Cocktail bitters are strong alcohol, even by the dash.</li>
    <li><b>Know the number.</b> Many "alcohol-free" beers and spirits are 0.5%. Read the label and tell the guest.</li>
    <li><b>Same care.</b> Good glass, fresh garnish, and say its name when you put it down.</li></ul></details>
   <h3>Bar Play specs</h3>
   <p class="muted">Suggested specs, written for this app. ${mgr() ? 'To change one, open it and tap <b>Make our version</b>.' : 'Ones marked Suggested have not been checked by your manager yet, so ask before you serve them.'}</p>
   <div class="grid">${mine.map(card).join('')}</div>
   ${rest.length ? `<h3>Also alcohol-free in your specs</h3><div class="grid">${rest.map(card).join('')}</div>` : ''}`}
  </div>`;
};
X.addView('both', 'zero', 'Alcohol-free', render, 'drinks');

document.addEventListener('click', e => {
  const ok = e.target.closest('[data-zok]');
  if (ok) { const m = {...(A.S.zeroOk || {})}; if (m[ok.dataset.zok]) delete m[ok.dataset.zok]; else m[ok.dataset.zok] = Date.now(); A.S.zeroOk = m; A.saveSettings(); if (A.cur === 'zero') A.keepFocus(render, `[data-zok="${ok.dataset.zok}"]`); else window.SC.route(); return; }
  const b = e.target.closest('[data-zq]');
  if (b) {
    if (b.dataset.zq === 'start') Z = {qs: buildRound(), i: 0, ans: null, right: 0, wrong: []};
    if (b.dataset.zq === 'stop') Z = null;
    if (b.dataset.zq === 'next') {
      Z.i++; Z.ans = null;
      if (Z.i === Z.qs.length) { const pct = Math.round(Z.right / Z.qs.length * 100); CS.update('zero', {best: 0, n: 0}, s => { s.best = Math.max(s.best || 0, pct); s.n = (s.n || 0) + 1; s.last = Date.now(); return s; }); }
    }
    render(); scrollTo(0, 0); return;
  }
  const a = e.target.closest('[data-za]');
  if (a && Z && Z.ans === null) {
    const q = Z.qs[Z.i], good = q.o[+a.dataset.za] === q.a; Z.ans = +a.dataset.za;
    if (good) Z.right++; else Z.wrong.push(q);
    if (q.d) SC().save(q.d, good ? 1 : 0);
    A.keepFocus(render, '[data-zq="next"]');
  }
});
document.addEventListener('change', e => {
  const m = e.target.closest?.('[data-zmenu]'); if (!m) return;
  const id = m.dataset.zmenu;
  // With nothing picked, staff train on the whole house menu. Adding one drink would replace all of that, so start from it.
  const ids = new Set(A.S.menuIds.length ? A.S.menuIds : A.menuDrinks().map(d => d.id));
  m.checked ? ids.add(id) : ids.delete(id);
  A.S.menuIds = [...ids]; A.saveSettings(); SC().renderList(); A.keepFocus(render, `[data-zmenu="${id}"]`);
});

/* ---------- on the drink page ---------- */
const oInfo = X.drinkInfo, oAct = X.drinkActions;
X.drinkInfo = d => (d.src !== 'zero' ? '' : okd(d) ? '<p class="fl-note ok">✓ Checked by your manager</p>'
  : `<p class="fl-note"><b>Suggested spec.</b> ${mgr() ? 'Make it and taste it, then mark it as checked.' : 'Check with your manager before you serve it.'}</p>`) + oInfo.call(X, d);
X.drinkActions = d => (mgr() && d.src === 'zero' ? `<button type="button" class="btn alt" data-zok="${esc(d.id)}">${okd(d) ? 'Undo check' : 'Mark as checked'}</button><a class="btn alt" href="#menu-copy-${esc(d.id)}">Make our version</a>` : '') + oAct.call(X, d);
}
}
