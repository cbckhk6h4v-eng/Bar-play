/* Course pathways: prep for the personal licence (APLH), City & Guilds 7106 bartending
   and Spirits Level 1. Lessons, spaced practice, timed mock exams in the real format,
   a mock practical signed by an assessor, a readiness score and a certificate.
   Manager app: a Courses tab showing each person's readiness.

   Loaded after coach.js and before data.js. Content lives in courses-data.js.
   Learner data goes through window.CoachStore under the key 'courses' (one copy per
   person). A short summary also rides on the person's training scores (P.course.paths)
   so the manager sees it once team sync is on.

   Plans: window.BarPlan says whether this person has Pro. ENFORCE is false, so every
   feature stays open and nothing is charged. When payments exist, set ENFORCE to true
   and set the plan from the account (see isPro). */
{
const X = window.SCX, A = X?.api, CS = window.CoachStore, COURSES = window.BP_COURSES;
if (X && A && CS && COURSES) {
const $ = s => document.querySelector(s);
const esc = A.esc;
const pad2 = n => String(n).padStart(2, '0');
const dayKey = (t = new Date(Date.now() - 5 * 36e5)) => // the day rolls over at 5am, as in coach.js
  `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
const dstr = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const byId = Object.fromEntries(COURSES.map(c => [c.id, c]));

/* ---------- plans: free or Pro (no payments yet) ---------- */
const BarPlan = window.BarPlan = {
  ENFORCE: false,
  FREE_MOCKS: 1,  // mock exams per course on the free plan
  plan() { try { return localStorage.getItem('bp-plan') || 'free'; } catch (e) { return 'free'; } },
  // Pro when: not enforcing yet, or this phone has Pro, or the person is on a venue team (the venue pays).
  isPro() { return !this.ENFORCE || this.plan() === 'pro' || !!window.SpecSync?.joined; }
};

/* ---------- learner data ---------- */
const blank = () => ({goal: '', read: {}, cards: {}, mocks: {}, practical: [], certs: {}});
const st = () => ({...blank(), ...CS.get('courses', {})});
const save = fn => { const s = CS.update('courses', blank(), v => { v = {...blank(), ...v}; fn(v); return v; }); summarise(s); return s; };

/* ---------- questions ---------- */
const GAPS = [0, 1, 2, 4, 7, 14, 30];
const qKey = (c, m, i) => `${c.id}:${m.id}:${i}`;
const bank = c => c.modules.flatMap(m => m.q.map((q, i) => ({key: qKey(c, m, i), mod: m, q: q[0], a: q[1], o: shuffle(q.slice(1, 5)), why: q[5]})));
const grade = (s, key, ok) => {
  const t = dayKey(), c = s.cards[key] || {box: 0, r: 0, w: 0};
  if (ok) { c.box = Math.min(GAPS.length - 1, c.box + 1); c.r++; } else { c.box = 1; c.w++; }
  c.due = addDays(t, ok ? GAPS[c.box] : 1); s.cards[key] = c;
};
// Ten for a practice round: due first, then unseen, then the weakest.
const practiceSet = (c, modId) => {
  const s = st(), t = dayKey(), all = bank(c).filter(q => !modId || q.mod.id === modId);
  const due = all.filter(q => s.cards[q.key] && s.cards[q.key].due <= t);
  const fresh = shuffle(all.filter(q => !s.cards[q.key]));
  const rest = shuffle(all.filter(q => s.cards[q.key] && s.cards[q.key].due > t)).sort((a, b) => s.cards[a.key].box - s.cards[b.key].box);
  return [...shuffle(due), ...fresh, ...rest].slice(0, 10);
};
// A mock in the real exam's shape: each module gives its weight in questions.
// Questions from the last mock go to the back, so two mocks in a row are different papers.
const mockSet = c => {
  const last = new Set(st().lastMock?.[c.id] || []), all = bank(c);
  return shuffle(c.modules.flatMap(m => shuffle(all.filter(q => q.mod.id === m.id)).sort((a, b) => last.has(a.key) - last.has(b.key)).slice(0, m.weight)));
};

/* ---------- readiness ---------- */
const MARGIN = .05;  // aim a little above the pass mark before booking
const readiness = (c, s = st()) => {
  const qs = bank(c), known = qs.filter(q => (s.cards[q.key]?.box || 0) >= 2).length;
  const read = c.modules.filter(m => s.read[c.id + ':' + m.id]).length;
  const mocks = s.mocks[c.id] || [], last2 = mocks.slice(-2);
  const passFrac = c.exam.pass / c.exam.questions;
  const mockAvg = last2.length ? last2.reduce((a, m) => a + m.score / m.of, 0) / last2.length : 0;
  const prac = c.practical ? (s.practical || []).filter(p => p.course === c.id) : [];
  const pracOk = !c.practical || prac.some(p => p.pass);
  let score = .15 * (read / c.modules.length) + .35 * (known / qs.length) + .5 * Math.min(1, mockAvg / (passFrac + MARGIN));
  if (c.practical) score = score * .8 + (pracOk ? .2 : 0);
  const ready = last2.length === 2 && last2.every(m => m.score / m.of >= passFrac + MARGIN) && known / qs.length >= .7 && pracOk;
  return {pct: Math.round(score * 100), ready, known, of: qs.length, read, mods: c.modules.length, mocks, best: mocks.reduce((a, m) => Math.max(a, m.score), 0), passFrac, prac, pracOk};
};
const verdict = r => r.ready ? 'Ready to book' : r.pct >= 70 ? 'Nearly there' : r.pct >= 30 ? 'Building up' : r.pct ? 'Just started' : 'Not started';

// A short summary for the manager, on the person's training scores.
const summarise = s => {
  const paths = {};
  for (const c of COURSES) {
    const r = readiness(c, s); if (!r.pct && !r.mocks.length) continue;
    const lastP = r.prac[r.prac.length - 1];
    paths[c.id] = {pct: r.pct, ready: r.ready, best: r.best, of: c.exam.questions, mocks: r.mocks.length, practical: lastP ? {pass: lastP.pass, by: lastP.assessor, at: lastP.at} : null, cert: s.certs[c.id] || null};
  }
  try { A.pset('course', {...A.P.course, paths, goal: s.goal || ''}); X.onScore?.(); } catch (e) {}
};

/* ---------- views ---------- */
let V = {course: null, screen: 'home'};
let Q = null;  // a running quiz: {c, kind: 'mock'|'practice', items, i, picks, done, t0, mins}
let tick = null;
const render = () => {
  const h = A.host('courses'); if (!h) return;
  if (Q && !Q.done && V.course === Q.c.id && V.screen === 'quiz') return quizView(h);
  if (Q && Q.done && V.course === Q.c.id && V.screen === 'result') return resultView(h);
  const c = byId[V.course];
  if (c && V.screen === 'practical' && c.practical) return practicalView(h, c);
  if (c && V.screen === 'cert') return certView(h, c);
  if (c) return courseView(h, c);
  hubView(h);
};

const GOALS = [
  ['starter', 'Learning the ropes', 'New behind the bar: learn the house menu, the methods and the basics of serving safely.'],
  ['exam', 'Passing a course', 'Booked on, or thinking about, the personal licence, City & Guilds bartending or a spirits course.'],
  ['manager', 'Training my team', 'You run the bar and want to see how your staff are doing.']
];
const proChip = () => BarPlan.ENFORCE && !BarPlan.isPro() ? ' <span class="cp-pro">Pro</span>' : '';
const hubView = h => {
  const s = st(), g = s.goal;
  const plan = g === 'starter' ? `<div class="panel cp-plan"><h3>Your plan</h3><ol class="steps"><li><span><b>Learn the menu.</b> Do the <a href="#drill">daily drill</a> every day: five minutes.</span></li><li><span><b>Learn the methods.</b> Read <a href="#techniques">Techniques</a> and watch the clips.</span></li><li><span><b>Follow the <a href="#training">training path</a></b> to get signed off on the house menu.</span></li><li><span><b>Then try a course:</b> City &amp; Guilds 7106 below is the natural next step.</span></li></ol></div>`
    : g === 'manager' ? `<div class="panel cp-plan"><h3>Your plan</h3><p>See every bartender's course readiness in the manager app, under <b>Team › Courses</b>.</p><div class="actions"><a class="btn" href="manager.html#courses-team">Open Bar Play Manager</a></div></div>`
    : g === 'exam' ? `<div class="panel cp-plan"><h3>Your plan</h3><ol class="steps"><li><span><b>Pick your course</b> below and read each lesson.</span></li><li><span><b>Practise ten questions a day.</b> Ones you miss come back sooner.</span></li><li><span><b>Sit a mock exam</b> in the real format. Book the real exam when you pass two mocks in a row with a little to spare.</span></li></ol></div>` : '';
  h.innerHTML = A.head('Courses', 'Get ready for the qualifications bar staff take: lessons, practice questions and mock exams in the real format.') + `<div class="wrap pad">
   ${g ? '' : `<div class="panel cp-goal"><h3>What are you working towards?</h3><p class="muted">We will suggest where to start. You can change this any time.</p><div class="cp-goals">${GOALS.map(([k, t, p]) => `<button type="button" class="cp-gbtn" data-cpgoal="${k}"><b>${t}</b><span>${p}</span></button>`).join('')}</div></div>`}
   ${plan}
   <div class="cp-cards">${COURSES.map(c => { const r = readiness(c, s); return `<a class="panel cp-card${r.ready ? ' ready' : ''}" href="#course-${c.id}">
     <span class="tag">${esc(c.short)}</span><h3>${esc(c.name)}</h3><p class="muted">${esc(c.exam.note.split('. ')[0])}.</p>
     <div class="cp-meter" role="img" aria-label="Readiness ${r.pct}%"><i style="width:${r.pct}%"></i></div>
     <p class="cp-ver"><b>${r.pct}%</b> ${verdict(r)}</p></a>`; }).join('')}</div>
   ${g ? `<p class="muted"><button type="button" class="cx-link" data-cpgoal="">Change what I'm working towards</button></p>` : ''}
   <p class="muted cp-indep">Bar Play is independent exam prep. It is not written or endorsed by WSET, City &amp; Guilds, BIIAB or any licensing authority. Always check the latest specification with your course provider.</p>
  </div>`;
};

const courseView = (h, c) => {
  const s = st(), r = readiness(c, s), mocksLeft = BarPlan.isPro() ? Infinity : Math.max(0, BarPlan.FREE_MOCKS - r.mocks.length);
  const pours = (CS.get('pours', {entries: []}).entries || []).slice(-10), within = pours.filter(e => Math.abs(e.actual - e.target) <= 2).length;
  const lastP = r.prac[r.prac.length - 1];
  const certOk = r.read === r.mods && r.mocks.some(m => m.score >= c.exam.pass) && r.pracOk;
  h.innerHTML = A.head(esc(c.name), esc(c.body), `<p><a class="cp-back" href="#courses">‹ All courses</a></p>`) + `<div class="wrap pad">
   <div class="cards2">
    <article class="panel cp-ready${r.ready ? ' ready' : ''}"><h3>Readiness</h3>
     <div class="cx-big"><b>${r.pct}%</b><span>${verdict(r)}</span></div>
     <div class="cp-meter"><i style="width:${r.pct}%"></i></div>
     <ul class="cp-parts"><li>Lessons read <b>${r.read} of ${r.mods}</b></li><li>Questions known <b>${r.known} of ${r.of}</b></li><li>Mock exams <b>${r.mocks.length ? `${r.mocks.length}, best ${r.best}/${c.exam.questions}` : 'none yet'}</b></li>${c.practical ? `<li>Mock practical <b>${lastP ? (lastP.pass ? 'passed' : 'not yet passed') : 'not tried'}</b></li>` : ''}</ul>
     <p class="muted">${r.ready ? 'You have passed your last two mocks with room to spare. Book the real thing.' : `Ready to book when your last two mocks are both ${Math.ceil(c.exam.questions * (r.passFrac + MARGIN))}/${c.exam.questions} or better and you know 70% of the questions${c.practical ? ', with a mock practical passed' : ''}.`}</p></article>
    <article class="panel"><h3>The exam</h3><p>${esc(c.exam.note)}</p>
     <div class="actions"><button class="btn" type="button" data-cpgo="mock" ${mocksLeft ? '' : 'disabled'}>Start a mock exam${proChip()}</button><button class="btn alt" type="button" data-cpgo="practice">Practise 10 questions</button></div>
     ${mocksLeft === 0 ? '<p class="muted">You have used your free mock for this course. Pro gives unlimited mocks.</p>' : `<p class="muted">The mock is timed (${c.exam.minutes} minutes) and marks you at the end, like the real exam.</p>`}</article>
   </div>
   ${c.practical ? `<div class="cards2">
    <article class="panel"><h3>Mock practical</h3><p>${esc(c.practical.brief)}</p><p class="muted">${c.practical.minutes} minutes. Hand your phone to your manager or a colleague: they tick what they see.</p>
     <div class="actions"><button class="btn" type="button" data-cpgo="practical">Start the mock practical</button></div>
     ${r.prac.length ? `<p class="muted">Last try ${esc(dstr(lastP.at))}${lastP.assessor ? `, assessed by ${esc(lastP.assessor)}` : ''}: <b>${lastP.score}/${lastP.of}</b>${lastP.pass ? ', passed' : ''}.</p>` : ''}</article>
    <article class="panel"><h3>Free-pour check</h3><p>For the free-pouring option, aim to land within 2ml every time.</p>
     ${pours.length ? `<div class="cx-big"><b>${pct(within, pours.length)}%</b><span>of your last ${pours.length} pours within 2ml</span></div>` : '<p class="muted">No test pours logged yet.</p>'}
     <div class="actions"><a class="btn alt" href="#pours">Open the pour log</a><a class="btn alt" href="#freepour">Find your count</a></div></article>
   </div>
   <article class="panel"><h3>Technique clips</h3><p>Watch how each method should look before your practical: shake, stir, build, muddle, layer and double strain. The clips sit with each technique.</p><div class="actions"><a class="btn alt" href="#techniques">Watch technique clips</a></div></article>` : ''}
   <h2 class="cp-h">Lessons</h2>
   <div class="cp-mods">${c.modules.map((m, i) => { const rd = !!s.read[c.id + ':' + m.id], kn = m.q.filter((_, k) => (s.cards[qKey(c, m, k)]?.box || 0) >= 2).length; return `<details class="panel cp-mod${rd ? ' read' : ''}"${!rd && i === r.read ? ' open' : ''}>
     <summary><span class="cp-n">${rd ? '✓' : i + 1}</span><span><b>${esc(m.title)}</b><small>${kn} of ${m.q.length} questions known · about ${m.weight} in the exam</small></span></summary>
     <ul class="cp-points">${m.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
     <div class="actions">${rd ? '' : `<button class="btn" type="button" data-cpread="${m.id}">I've read this</button>`}<button class="btn alt" type="button" data-cpgo="practice" data-cpmod="${m.id}">Practise this topic</button></div></details>`; }).join('')}</div>
   ${r.mocks.length ? `<h2 class="cp-h">Mock results</h2><div class="panel"><table><thead><tr><th>Date</th><th>Score</th><th>Time</th><th>Result</th></tr></thead><tbody>${r.mocks.slice().reverse().slice(0, 10).map(m => `<tr><td>${esc(dstr(m.at))}</td><td>${m.score}/${m.of}</td><td>${Math.round(m.secs / 60)} min</td><td><b class="${m.score >= c.exam.pass ? 'okc' : 'noc'}">${m.score >= c.exam.pass ? 'Pass' : 'Not yet'}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
   <div class="cards2">
    <article class="panel"><h3>Certificate</h3><p>${certOk ? 'You have finished the Bar Play pathway for this course.' : `Read every lesson and pass a mock exam${c.practical ? ' and the mock practical' : ''} to unlock your Bar Play certificate.`}</p>
     <div class="actions"><button class="btn alt" type="button" data-cpgo="cert" ${certOk ? '' : 'disabled'}>View certificate${proChip()}</button></div></article>
    <article class="panel"><h3>Book the real exam</h3><ul class="cp-links">${c.book.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ›</a></li>`).join('')}</ul>
     <h3>Free study</h3><ul class="cp-links">${c.free.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ›</a></li>`).join('')}</ul></article>
   </div>
   <p class="muted cp-indep">${esc(c.intro)} Bar Play is independent prep and is not endorsed by the awarding body.</p>
  </div>`;
};

/* ---------- quiz: practice (feedback each time) or mock (marked at the end) ---------- */
const startQuiz = (c, kind, modId) => {
  const items = kind === 'mock' ? mockSet(c) : practiceSet(c, modId);
  if (!items.length) return;
  Q = {c, kind, items, i: 0, picks: items.map(() => null), done: false, t0: Date.now(), mins: kind === 'mock' ? c.exam.minutes : 0, mod: modId};
  V.screen = 'quiz'; render();
  clearInterval(tick);
  if (kind === 'mock') tick = setInterval(() => {
    if (!Q || Q.done) return clearInterval(tick);
    const left = Q.mins * 60 - Math.floor((Date.now() - Q.t0) / 1000), o = $('#cp-clock');
    if (o) o.textContent = `${Math.floor(Math.max(0, left) / 60)}:${pad2(Math.max(0, left) % 60)}`;
    if (left <= 0) finishQuiz(true);
  }, 500);
};
const quizView = h => {
  const it = Q.items[Q.i], pick = Q.picks[Q.i], mock = Q.kind === 'mock', shown = !mock && pick !== null;
  const answered = Q.picks.filter(p => p !== null).length;
  h.innerHTML = A.head(mock ? `Mock exam: ${esc(Q.c.short)}` : `Practice: ${esc(Q.c.short)}`, mock ? `${Q.items.length} questions. Pass mark ${Q.c.exam.pass}. You can go back and change answers until you hand in.` : 'Ten questions. Ones you miss come back sooner.') + `<div class="wrap pad"><div class="panel cp-quiz">
   <div class="prtop">${mock ? `<b id="cp-clock">${Q.mins}:00</b>` : `<b>${Q.i + 1}</b>`}<span>Question ${Q.i + 1} of ${Q.items.length}${mock ? ` · ${answered} answered` : ''}</span></div>
   <div class="pbar"><i style="width:${(Q.i + 1) / Q.items.length * 100}%"></i></div>
   <p class="tag">${esc(it.mod.title)}</p>
   <h3 class="q">${esc(it.q)}</h3>
   <div class="opts col">${it.o.map((o, k) => `<button type="button" class="opt ${shown ? (o === it.a ? 'ok' : k === pick ? 'no' : '') : ''}" data-cpans="${k}" aria-pressed="${mock && pick === k}" ${shown ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
   ${shown ? `<p>${it.o[pick] === it.a ? '<b class="mark ok">Correct.</b>' : `<b class="mark no">Not quite.</b> It's ${esc(it.a)}.`} ${esc(it.why || '')}</p>` : ''}
   <div class="actions">
    ${mock && Q.i > 0 ? '<button class="btn alt" type="button" data-cpq="back">Back</button>' : ''}
    ${Q.i < Q.items.length - 1 ? `<button class="btn" type="button" data-cpq="next" ${!mock && !shown ? 'disabled' : ''}>Next</button>` : `<button class="btn" type="button" data-cpq="finish" ${!mock && !shown ? 'disabled' : ''}>${mock ? 'Hand in' : 'Finish'}</button>`}
   </div>
   ${mock ? `<div class="cp-grid" aria-label="Jump to a question">${Q.items.map((_, k) => `<button type="button" class="${Q.picks[k] !== null ? 'on' : ''}${k === Q.i ? ' cur' : ''}" data-cpjump="${k}">${k + 1}</button>`).join('')}</div>` : ''}
  </div><button class="cx-link" type="button" data-cpq="quit">${mock ? 'Stop without marking' : 'Stop and save'}</button></div>`;
};
const finishQuiz = timeUp => {
  if (!Q || Q.done) return;
  clearInterval(tick);
  Q.done = true; Q.timeUp = !!timeUp;
  Q.score = Q.items.filter((it, k) => Q.picks[k] !== null && it.o[Q.picks[k]] === it.a).length;
  const secs = Math.round((Date.now() - Q.t0) / 1000);
  save(s => {
    Q.items.forEach((it, k) => { if (Q.picks[k] !== null) grade(s, it.key, it.o[Q.picks[k]] === it.a); });
    if (Q.kind === 'mock') { (s.mocks[Q.c.id] = s.mocks[Q.c.id] || []).push({at: Date.now(), score: Q.score, of: Q.items.length, secs}); s.mocks[Q.c.id] = s.mocks[Q.c.id].slice(-30); s.lastMock = {...s.lastMock, [Q.c.id]: Q.items.map(x => x.key)}; }
  });
  V.screen = 'result'; render();
};
const resultView = h => {
  const c = Q.c, mock = Q.kind === 'mock', pass = Q.score >= Math.round(c.exam.pass / c.exam.questions * Q.items.length);
  const wrong = Q.items.map((it, k) => ({it, p: Q.picks[k]})).filter(x => x.p === null || x.it.o[x.p] !== x.it.a);
  const byMod = c.modules.map(m => { const its = Q.items.map((it, k) => ({it, k})).filter(x => x.it.mod.id === m.id); return {m, n: its.length, ok: its.filter(x => Q.picks[x.k] !== null && x.it.o[Q.picks[x.k]] === x.it.a).length}; }).filter(x => x.n);
  const r = readiness(c);
  h.innerHTML = A.head(mock ? 'Mock exam result' : 'Practice done', esc(c.name)) + `<div class="wrap pad">
   <div class="panel result"><h3>${mock ? (pass ? 'Pass' : 'Not yet') : 'Score'}</h3><p class="big">${Q.score}/${Q.items.length}</p>
    <p>${mock ? (pass ? `The pass mark is ${c.exam.pass}. ${Q.score >= Math.ceil(c.exam.questions * (r.passFrac + MARGIN)) ? 'A comfortable pass.' : 'Close: aim for a little more room before you book.'}` : `The pass mark is ${c.exam.pass}. Look at the topics below, practise them, then try again.`) : 'Every answer has updated when each question comes back.'}${Q.timeUp ? ' Time ran out, so unanswered questions count as wrong.' : ''}</p>
    <p>Readiness is now <b>${r.pct}%</b>: ${verdict(r).toLowerCase()}.</p></div>
   ${mock ? `<div class="panel"><h3>By topic</h3><table><tbody>${byMod.map(x => `<tr><td>${esc(x.m.title)}</td><td class="num"><b class="${x.ok / x.n >= .7 ? 'okc' : 'noc'}">${x.ok}/${x.n}</b></td><td>${x.ok / x.n < .7 ? `<button type="button" class="btn sm alt" data-cpgo="practice" data-cpmod="${x.m.id}">Practise</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
   ${wrong.length ? `<div class="panel"><h3>Worth another look</h3><ol class="cp-review">${wrong.map(x => `<li><b>${esc(x.it.q)}</b><br>${x.p === null ? 'Not answered.' : `You said ${esc(x.it.o[x.p])}.`} The answer is <b>${esc(x.it.a)}</b>. <span class="muted">${esc(x.it.why || '')}</span></li>`).join('')}</ol></div>` : ''}
   <div class="actions"><button class="btn" type="button" data-cpgo="home">Back to ${esc(c.short)}</button><button class="btn alt" type="button" data-cpgo="${Q.kind}" ${Q.mod ? `data-cpmod="${Q.mod}"` : ''}>${mock ? 'Another mock' : 'Ten more'}</button></div>
  </div>`;
};

/* ---------- mock practical (City & Guilds 7106) ---------- */
let PR = null;
const practicalView = (h, c) => {
  const P = c.practical;
  if (!PR || PR.course !== c.id) PR = {course: c.id, t0: 0, setup: {}, ticks: {}, assessor: '', notes: ''};
  const drinks = PR.drinks || (PR.drinks = pickDrinks());
  const running = PR.t0 && !PR.end, el = PR.t0 ? Math.floor(((PR.end || Date.now()) - PR.t0) / 1000) : 0;
  h.innerHTML = A.head('Mock practical', esc(c.name), `<p><button type="button" class="cp-back" data-cpgo="home">‹ Back to ${esc(c.short)}</button></p>`) + `<div class="wrap pad">
   <div class="panel"><h3>The brief</h3><p>${esc(P.brief)}</p>
    ${drinks.length ? `<p>Your three drinks:</p><ul class="cp-drinks">${drinks.map(d => `<li><a href="#${esc(d.id)}" target="_blank">${esc(d.name)}</a> <small class="muted">${esc(d.method || '')}</small></li>`).join('')}</ul><button type="button" class="cx-link" data-cpp="redraw">Pick three different drinks</button>` : ''}
    <div class="prtop"><b id="cp-pclock">${Math.floor(el / 60)}:${pad2(el % 60)}</b><span>of ${P.minutes} minutes</span></div>
    <div class="actions">${running ? '<button class="btn" type="button" data-cpp="stop">Stop the clock</button>' : `<button class="btn" type="button" data-cpp="start">${PR.t0 ? 'Start again' : 'Start the clock'}</button>`}</div></div>
   <form class="panel cp-assess" id="cp-assess"><h3>For the assessor</h3><p class="muted">Tick only what you saw. Be honest: this is practice, and it shows what to work on.</p>
    <fieldset><legend>Station set-up</legend>${P.setup.map((t, i) => `<label class="tick"><input type="checkbox" name="s${i}" ${PR.setup[i] ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</fieldset>
    <fieldset><legend>The drinks and service</legend>${P.criteria.map(([t, x], i) => `<label class="tick"><input type="checkbox" name="c${i}" ${PR.ticks[i] ? 'checked' : ''}><span><b>${esc(t)}</b><br><small>${esc(x)}</small></span></label>`).join('')}</fieldset>
    <label>Notes for the bartender<textarea name="notes" rows="3" placeholder="What went well, what to work on">${esc(PR.notes)}</textarea></label>
    <label>Assessor's name<input name="assessor" type="text" autocomplete="name" required value="${esc(PR.assessor)}" placeholder="Who watched?"></label>
    <div class="actions"><button class="btn" type="submit">Save the result</button></div></form>
  </div>`;
};
const pickDrinks = () => {
  const SC = window.SC; if (!SC) return [];
  const ids = X.menuIds?.() || [], pool = (ids.length ? ids.map(id => SC.byId[id]) : SC.D).filter(Boolean);
  const by = m => shuffle(pool.filter(d => new RegExp(m, 'i').test(d.method || '')))[0];
  return [by('shake'), by('stir'), by('build')].filter(Boolean);
};
let ptick = null;
const pclock = () => { clearInterval(ptick); ptick = setInterval(() => { const o = $('#cp-pclock'); if (!PR?.t0 || PR.end || !o) return clearInterval(ptick); const el = Math.floor((Date.now() - PR.t0) / 1000); o.textContent = `${Math.floor(el / 60)}:${pad2(el % 60)}`; o.classList.toggle('noc', el > byId[PR.course].practical.minutes * 60); }, 500); };

/* ---------- certificate ---------- */
const certView = (h, c) => {
  const s = st(), r = readiness(c, s), name = A.P.profile?.name || '';
  const at = s.certs[c.id] || Date.now();
  if (!s.certs[c.id]) save(v => { v.certs[c.id] = at; });
  h.innerHTML = A.head('Certificate', esc(c.name), `<p class="noprint"><button type="button" class="cp-back" data-cpgo="home">‹ Back to ${esc(c.short)}</button></p>`) + `<div class="wrap pad">
   <div class="cert cp-cert"><small>Bar Play certificate of completion</small><h2>${esc(name || 'Bartender')}</h2>
    <p>has completed the Bar Play preparation pathway for the <b>${esc(c.body)}</b>${A.S.venue ? ` at ${esc(A.S.venue)}` : ''}.</p>
    <p>Best mock exam: <b>${r.best}/${c.exam.questions}</b> (pass mark ${c.exam.pass}). Readiness ${r.pct}%.${c.practical && r.prac.some(p => p.pass) ? ` Mock practical passed, assessed by ${esc(r.prac.filter(p => p.pass).pop().assessor)}.` : ''}</p>
    <p class="muted">${esc(dstr(at))}</p>
    <p class="muted cp-small">This records preparation in Bar Play. It is not the qualification itself, which is awarded only by the awarding body after its own exam.</p></div>
   ${name ? '' : '<p class="muted noprint">Add your name on the <a href="#profile">Profile</a> page to put it on the certificate.</p>'}
   <div class="actions noprint"><button class="btn" type="button" data-cpgo="print">Save as PDF</button></div>
   <p class="muted noprint">Save opens the print sheet. Choose <b>Save as PDF</b> (on iPhone, tap Share in the print preview, then Save to Files).</p>
  </div>`;
};

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-cpgoal],[data-cpgo],[data-cpread],[data-cpans],[data-cpq],[data-cpjump],[data-cpp]');
  if (!t || !t.closest('#v-courses')) return;
  const c = byId[V.course] || Q?.c;
  if ('cpgoal' in t.dataset) { save(s => { s.goal = t.dataset.cpgoal; }); return render(); }
  if (t.dataset.cpread) { save(s => { s.read[c.id + ':' + t.dataset.cpread] = Date.now(); }); A.flash('Lesson marked as read.'); return render(); }
  const go = t.dataset.cpgo;
  if (go === 'mock' || go === 'practice') return startQuiz(c, go, t.dataset.cpmod);
  if (go === 'home') { if (Q?.done) Q = null; V.screen = 'home'; render(); return scrollTo(0, 0); }
  if (go === 'practical') { V.screen = 'practical'; return render(); }
  if (go === 'cert') { V.screen = 'cert'; return render(); }
  if (go === 'print') { const tt = document.title; document.title = `Bar Play certificate - ${c.short}`; setTimeout(() => { window.print(); document.title = tt; }, 50); return; }
  if ('cpans' in t.dataset && Q && !Q.done) {
    const k = +t.dataset.cpans;
    if (Q.kind === 'practice' && Q.picks[Q.i] !== null) return;
    Q.picks[Q.i] = k;
    if (Q.kind === 'mock' && Q.i < Q.items.length - 1) { Q.i++; }
    return render();
  }
  if ('cpjump' in t.dataset && Q) { Q.i = +t.dataset.cpjump; return render(); }
  const q = t.dataset.cpq;
  if (q === 'next' && Q) { Q.i = Math.min(Q.items.length - 1, Q.i + 1); return render(); }
  if (q === 'back' && Q) { Q.i = Math.max(0, Q.i - 1); return render(); }
  if (q === 'finish') {
    const left = Q.picks.filter(p => p === null).length;
    const mock = Q;
    if (mock.kind === 'mock' && left) { window.BPAsk(`${left} question${left > 1 ? 's are' : ' is'} not answered. Hand in anyway?`, {ok: 'Hand in'}).then(yes => { if (yes && Q === mock && !Q.done) finishQuiz(false); }); return; }
    return finishQuiz(false);
  }
  if (q === 'quit') {
    if (Q.kind === 'practice') { const n = Q.picks.filter(p => p !== null).length; if (n) { save(s => { Q.items.forEach((it, k) => { if (Q.picks[k] !== null) grade(s, it.key, it.o[Q.picks[k]] === it.a); }); }); } }
    clearInterval(tick); Q = null; V.screen = 'home'; return render();
  }
  const p = t.dataset.cpp;
  if (p === 'start') { PR.t0 = Date.now(); PR.end = 0; render(); return pclock(); }
  if (p === 'stop') { PR.end = Date.now(); return render(); }
  if (p === 'redraw') { PR.drinks = pickDrinks(); return render(); }
});
document.addEventListener('change', e => {
  const f = e.target.closest('#cp-assess'); if (!f || !PR) return;
  const n = e.target.name;
  if (/^s\d+$/.test(n)) PR.setup[n.slice(1)] = e.target.checked;
  if (/^c\d+$/.test(n)) PR.ticks[n.slice(1)] = e.target.checked;
});
document.addEventListener('input', e => { const f = e.target.closest('#cp-assess'); if (!f || !PR) return; if (e.target.name === 'notes') PR.notes = e.target.value; if (e.target.name === 'assessor') PR.assessor = e.target.value; });
document.addEventListener('submit', e => {
  if (e.target.id !== 'cp-assess') return; e.preventDefault();
  const c = byId[PR.course], P = c.practical;
  const setup = P.setup.filter((_, i) => PR.setup[i]).length, crit = P.criteria.filter((_, i) => PR.ticks[i]).length;
  const secs = PR.t0 ? Math.round(((PR.end || Date.now()) - PR.t0) / 1000) : 0;
  const inTime = !PR.t0 || secs <= P.minutes * 60;
  const score = setup + crit, of = P.setup.length + P.criteria.length;
  // Pass: the whole set-up, 8 of the 10 service points, and inside the time.
  const pass = setup === P.setup.length && crit >= P.criteria.length - 2 && inTime;
  save(s => { s.practical = [...(s.practical || []), {course: c.id, at: Date.now(), assessor: PR.assessor.trim(), notes: PR.notes.trim(), score, of, secs, pass, missed: P.criteria.filter((_, i) => !PR.ticks[i]).map(x => x[0]).concat(P.setup.filter((_, i) => !PR.setup[i]))}].slice(-20); });
  A.flash(pass ? 'Mock practical passed. Nice work.' : `Saved: ${score}/${of}. Have another go when you are ready.`);
  PR = null; V.screen = 'home'; render();
});

/* ---------- manager: each person's readiness ---------- */
const teamView = () => {
  const h = A.host('courses-team'); if (!h) return;
  if (!A.isManager()) { h.innerHTML = A.gateMsg(); return; }
  const sc = A.scores || {}, people = Object.keys(sc).filter(id => sc[id]?.course?.paths);
  h.innerHTML = A.head('Course readiness', 'How close each bartender is to passing their course, from their mock exams and practice in Bar Play.', `<p class="muted noprint">${esc(A.status)}</p>`) + `<div class="wrap pad">
   ${people.length ? `<div class="panel scroll"><table class="stack"><thead><tr><th>Bartender</th>${COURSES.map(c => `<th>${esc(c.short)}</th>`).join('')}</tr></thead><tbody>${people.map(id => { const p = sc[id].course.paths; return `<tr><td data-l="Name"><b>${esc(A.names[id] || 'Team member')}</b></td>${COURSES.map(c => { const x = p[c.id]; return `<td data-l="${esc(c.short)}">${x ? `<b class="${x.ready ? 'okc' : ''}">${x.pct}%</b> ${x.ready ? 'ready to book' : ''}<br><small class="muted">Best mock ${x.best}/${x.of} · ${x.mocks} tried${x.practical ? ` · practical ${x.practical.pass ? 'passed' : 'not yet'}` : ''}</small>` : '<span class="muted">–</span>'}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>`
   : `<div class="panel"><h3>No course activity yet</h3><p>When your bartenders practise in <b>Bar Play › Practice › Courses</b>, their readiness shows here.</p><p class="muted">Scores reach this page once team sync is on and staff have joined with your invite code. Until then, each phone keeps its own progress.</p></div>`}
   <div class="panel"><h3>The courses</h3><ul>${COURSES.map(c => `<li><b>${esc(c.name)}</b>: ${esc(c.exam.note.split('. ')[0])}.</li>`).join('')}</ul>
   <p class="muted">A bartender is "ready to book" after two mock passes in a row with a 5% margin, knowing 70% of the question bank, and (for City &amp; Guilds 7106) a passed mock practical. The mock practical asks you, or a senior colleague, to tick what you saw on their phone.</p></div>
  </div>`;
};

/* ---------- wire up ---------- */
X.addView('bar', 'courses', 'Courses', render, 'training');
X.addView('manager', 'courses-team', 'Courses', teamView, 'reports');
const oRoute = X.route;
X.route = h => {
  if (h.startsWith('course-') && byId[h.slice(7)]) {
    const id = h.slice(7);
    if (V.course !== id || !['quiz', 'result'].includes(V.screen) || !Q) V = {course: id, screen: Q && !Q.done && Q.c.id === id ? 'quiz' : 'home'};
    return oRoute('courses');
  }
  if (h === 'courses') { V = {course: null, screen: 'home'}; }
  return oRoute(h);
};
// Leaving a view mid-quiz keeps it: coming back to the course picks it up again.
CS.onChange(k => { if ((k === 'courses' || k === '*') && A.cur === 'courses' && V.screen === 'home') render(); });
// Push the summary once at start, so the manager sees progress from before this version.
setTimeout(() => summarise(st()), 1500);
}
}
