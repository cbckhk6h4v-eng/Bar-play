/* Coach training features for the bartender (and manager) app:
   daily drill, rush hour, pour log, shift sheet, bar calls and video clips.
   Loaded after team.js and before app.js. It adds its views by wrapping
   window.SCX, so app.js and team.js need no changes.
   All data goes through window.CoachStore (coach-store.js). */
{
const CS = window.CoachStore;
const X = window.SCX;
if (CS && X) {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const mode = () => document.documentElement.dataset.mode || 'bar';
const pad2 = n => String(n).padStart(2, '0');
// A shift runs past midnight, so the day (and the streak) rolls over at 5am, like the checklists.
const dayKey = (t = new Date(Date.now() - 5 * 36e5)) => `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
const when = t => new Date(t).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
let SC = null;
const head = (t, p, extra = '') => `<div class="hero"><div class="wrap"><h2>${t}</h2><p>${p}</p>${extra}</div></div>`;
const menuDrinks = () => { const ids = X.menuIds?.() || []; const ds = ids.map(id => SC.byId[id]).filter(Boolean); return ds.length ? ds : SC.D.filter(d => d.src === 'house' || d.src === 'venue'); };
const toast = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3500); };

// Team data (shift sheet, clips, house calls): on a shared team only managers may write it;
// saved on this phone only, anyone can.
const teamEdit = () => !window.SpecSync?.joined || mode() === 'manager';

/* ---------- views and routing ---------- */
const VR = {};
const BAR_ONLY = new Set(['drill', 'rush', 'pours']);
let cur = null;
const host = v => $('#v-' + v);
const main = document.querySelector('main');
for (const v of ['drill', 'rush', 'pours', 'shift', 'calls']) {
  if (!host(v)) { const s = document.createElement('section'); s.id = 'v-' + v; s.hidden = true; main.appendChild(s); }
}
const rerender = () => {
  if (!cur || !VR[cur]) return;
  const a = document.activeElement;
  if (a && host(cur)?.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox') return;
  VR[cur]();
};

const orig = {route: X.route, nav: X.nav, init: X.init, drinkInfo: X.drinkInfo};
X.views = [...(X.views || []), 'drill', 'rush', 'pours', 'shift', 'calls'];
X.route = h => {
  if (h !== 'rush') stopRush();
  if (VR[h]) {
    if (BAR_ONLY.has(h) && mode() === 'manager') orig.route('bar');
    cur = h; VR[h](); return h;
  }
  cur = null;
  return orig.route(h);
};
const ADD = {
  bar: [['drinks', 'shift', 'Shift'], ['quiz', 'drill', 'Daily drill'], ['freepour', 'calls', 'Bar calls']],
  manager: [['team', 'shift', 'Shift'], ['freepour', 'calls', 'Bar calls']]
};
X.nav = v => {
  orig.nav(v);
  const nav = $('header nav');
  for (const [after, k, label] of ADD[mode()] || []) {
    if (nav.querySelector(`a[data-v="${k}"]`)) continue;
    const a = document.createElement('a'); a.href = '#' + k; a.dataset.v = k; a.textContent = label;
    const ref = nav.querySelector(`a[data-v="${after}"]`);
    ref ? ref.after(a) : nav.appendChild(a);
  }
  const dl = nav.querySelector('a[data-v="drill"]'); if (dl) dl.classList.toggle('cx-due', !drillDoneToday());
  const shown = v === 'drink' ? 'drinks' : v;
  nav.querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.dataset.v === shown ? 'page' : 'false'));
  const on = nav.querySelector(`a[data-v="${shown}"]`); if (on) setTimeout(() => on.scrollIntoView({block: 'nearest', inline: 'center'}), 0);
};
X.init = () => {
  orig.init();
  SC = window.SC;
  decorateTechniques();
  watchFor('practice', '.cx-more', el => el.insertAdjacentHTML('afterbegin', `<a class="panel cx-more" href="#rush"><b>Rush hour</b><span>Tickets keep printing while you work. Build glass, ice, method and ingredients before each ticket runs out.</span><i>Start ›</i></a>`));
  watchFor('freepour', '.cx-more', el => el.insertAdjacentHTML('afterbegin', `<a class="panel cx-more" href="#pours"><b>Pour log</b><span>Record each test pour into the jigger and see how close you get over time.</span><i>Open ›</i></a>`));
};
// Add a link panel to a team.js view, and put it back each time that view redraws.
const watchFor = (view, sel, add) => {
  const s = host(view); if (!s) return;
  const fix = () => { const w = s.querySelector('.wrap.pad'); if (w && !w.querySelector(sel)) add(w); };
  new MutationObserver(fix).observe(s, {childList: true});
  fix();
};
// Above the spec: what staff need to know before they make it.
X.drinkTop = d => {
  let s = '';
  const sh = shift(), hit = window.BPIng.outFor(d, sh.out), out = hit && (hit.drink || hit.ing);
  const outText = hit?.drink ? "86'd this shift" : hit ? `Out of ${hit.ing.item}${hit.garnish ? ' for the garnish' : hit.prep ? ' for the prep' : ''}` : '';
  const sp = sh.specials.find(o => o.drink === d.id);
  if (out || sp) s += `<p class="cx-flags">${out ? `<a class="cx-flag out" href="#shift">${esc(outText)}${out.note ? ': ' + esc(out.note) : ''}</a>` : ''}${sp ? `<a class="cx-flag sp" href="#shift">Special this week${sp.note ? ': ' + esc(sp.note) : ''}</a>` : ''}</p>`;
  return s;
};
// Below everything: a clip, when there is one. Managers can add one here.
X.drinkMore = d => {
  if (!videos()['drink:' + d.id] && mode() !== 'manager') return '';
  setTimeout(hydrateSlots, 0);
  return `<div class="cx-dvid"><h3>Video</h3>${slotHTML('drink:' + d.id, d.name)}</div>`;
};
CS.onChange(key => {
  if (key === 'videos' || key === '*') { refreshSlots(); decorateTechniques(); }
  if (key === 'drill' || key === '*') { const dl = $('header nav a[data-v="drill"]'); if (dl) dl.classList.toggle('cx-due', !drillDoneToday()); }
  rerender();
});

/* =================================================================
   Video clips: one slot per technique and per signature serve
   ================================================================= */
const videos = () => CS.get('videos', {});
const ytId = u => (/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u) || [])[1];
const safeUrl = u => /^(https?:\/\/|\.?\/?[\w-]+\/)/i.test(u) && !/^\s*(javascript|data):/i.test(u);
const player = (slot, c) => {
  if (c.local) return `<video class="cx-video" data-local="${esc(slot)}" controls playsinline preload="metadata"></video>`;
  const u = c.url || '';
  let m = ytId(u);
  if (m) return `<div class="cx-frame"><iframe src="https://www.youtube-nocookie.com/embed/${m}?playsinline=1&rel=0" title="${esc(c.title || 'Video')}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u))) return `<div class="cx-frame"><iframe src="https://player.vimeo.com/video/${m[1]}" title="${esc(c.title || 'Video')}" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  if ((m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(u))) return `<div class="cx-frame"><iframe src="https://drive.google.com/file/d/${m[1]}/preview" title="${esc(c.title || 'Video')}" allow="fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  if (/^https:\/\/([\w-]+\.)*(instagram|tiktok|facebook)\.com\//i.test(u)) return `<a class="btn alt" href="${esc(u)}" target="_blank" rel="noopener">Watch the clip ›</a>`;
  if (!safeUrl(u)) return `<p class="muted">This clip link is not a web address the app can play.</p>`;
  return `<video class="cx-video" src="${esc(u)}" controls playsinline preload="metadata"></video>`;
};
const slotHTML = (slot, label) => {
  const c = videos()[slot];
  if (c) return `<div class="cx-vslot" data-slot="${esc(slot)}" data-label="${esc(label)}">${player(slot, c)}
    <p class="cx-vcap"><span>${esc(c.title || label)}${c.local ? ' <small class="muted">(on this phone only)</small>' : ''}</span>
    ${teamEdit() ? '<button type="button" class="cx-link" data-cxv="edit">Change</button><button type="button" class="cx-link" data-cxv="remove">Remove</button>' : ''}</p></div>`;
  if (!teamEdit()) return `<div class="cx-vslot empty" data-slot="${esc(slot)}" data-label="${esc(label)}"><p class="muted">No clip yet. Your manager can add one.</p></div>`;
  return `<div class="cx-vslot empty" data-slot="${esc(slot)}" data-label="${esc(label)}"><button type="button" class="cx-addv" data-cxv="edit"><b>+ Add a clip</b><span>Film it on your phone, or paste a YouTube, Vimeo or Google Drive link.</span></button></div>`;
};
const formHTML = (slot, label) => { const c = videos()[slot] || {}; return `<form class="cx-vform" data-slot="${esc(slot)}" data-label="${esc(label)}">
  <label>Clip link<input name="url" type="url" inputmode="url" placeholder="https://youtu.be/… or videos/shake.mp4" value="${esc(c.local ? '' : c.url || '')}"></label>
  <label>Title<input name="title" type="text" placeholder="${esc(label)}" value="${esc(c.title || '')}"></label>
  <div class="actions"><button class="btn" type="submit">Save link</button>
  <label class="btn alt cx-file">Film or pick a video<input type="file" accept="video/*" data-cxv="file" hidden></label>
  <button class="btn alt" type="button" data-cxv="cancel">Cancel</button></div>
  <p class="muted">A video filmed or picked here stays on this phone. A link is lighter and will reach every phone once team sync is switched on.</p></form>`; };
const urls = {};
const hydrateSlots = () => {
  document.querySelectorAll('video[data-local]:not([src])').forEach(async v => {
    const slot = v.dataset.local;
    try {
      if (!urls[slot]) { const b = await CS.media.get('clip:' + slot); if (b) urls[slot] = URL.createObjectURL(b); }
      if (urls[slot]) v.src = urls[slot]; else v.replaceWith(Object.assign(document.createElement('p'), {className: 'muted', textContent: 'This clip was added on another phone.'}));
    } catch (e) {}
  });
};
const refreshSlots = () => {
  document.querySelectorAll('.cx-vslot').forEach(el => { el.outerHTML = slotHTML(el.dataset.slot, el.dataset.label); });
  hydrateSlots();
};
const setClip = (slot, c) => CS.update('videos', {}, v => { if (c) v[slot] = c; else delete v[slot]; return v; });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-cxv]'); if (!b || b.dataset.cxv === 'file') return;
  const box = b.closest('.cx-vslot, .cx-vform'); if (!box) return;
  const {slot, label} = box.dataset;
  if (b.dataset.cxv === 'edit') { box.outerHTML = formHTML(slot, label); document.querySelector(`.cx-vform[data-slot="${CSS.escape(slot)}"] input`)?.focus(); }
  if (b.dataset.cxv === 'cancel') { box.outerHTML = slotHTML(slot, label); hydrateSlots(); }
  if (b.dataset.cxv === 'remove') {
    if (videos()[slot]?.local) { try { await CS.media.delete('clip:' + slot); } catch (er) {} if (urls[slot]) { URL.revokeObjectURL(urls[slot]); delete urls[slot]; } }
    setClip(slot, null); toast('Clip removed.');
  }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('.cx-vform'); if (!f) return; e.preventDefault();
  const url = f.url.value.trim(), title = f.title.value.trim();
  if (!url) return toast('Paste a link, or film or pick a video.');
  if (!safeUrl(url)) return toast('That link does not look right. It should start with https://');
  f.querySelector('button[type=submit]').focus();
  setClip(f.dataset.slot, {url, title, at: Date.now()}); f.outerHTML = slotHTML(f.dataset.slot, f.dataset.label); toast('Clip saved.');
});
document.addEventListener('change', async e => {
  const i = e.target; if (i.dataset?.cxv !== 'file' || !i.files?.[0]) return;
  const f = i.closest('.cx-vform'), slot = f.dataset.slot, file = i.files[0];
  try {
    await CS.media.put('clip:' + slot, file);
    if (urls[slot]) URL.revokeObjectURL(urls[slot]); delete urls[slot];
    setClip(slot, {local: true, title: f.title.value.trim() || file.name.replace(/\.[^.]+$/, ''), at: Date.now()});
    if (f.isConnected) f.outerHTML = slotHTML(slot, f.dataset.label); hydrateSlots();
    toast('Clip saved on this phone.');
  } catch (er) { toast('This phone could not save the video. Try a shorter clip or paste a link.'); }
});
const decorateTechniques = () => {
  document.querySelectorAll('#tlist .tcard').forEach(card => {
    const k = card.id.replace(/^tech-/, ''), t = SC.TECH[k]; if (!t || card.querySelector('.cx-vslot')) return;
    if (mode() !== 'manager' && !videos()['tech:' + k]) return; // staff only see a clip slot with a clip in it
    card.querySelector('.in .watch')?.insertAdjacentHTML('beforebegin', slotHTML('tech:' + k, t.t));
  });
  const sigs = SC.D.filter(d => d.sec === 'Signature' && (mode() === 'manager' || videos()['drink:' + d.id]));
  if (sigs.length && !$('#cx-sigvids')) {
    $('#tlist').insertAdjacentHTML('afterend', `<div id="cx-sigvids"><h2>Signature serves</h2><p class="muted">One clip for each house signature, so everyone serves it the same way: the build, the garnish and how it goes down on the table.</p><div class="cx-vgrid">${sigs.map(d => `<article class="panel"><h3><a href="#${esc(d.id)}">${esc(d.name)}</a></h3>${slotHTML('drink:' + d.id, d.name + ' serve')}</article>`).join('')}</div></div>`);
  }
  hydrateSlots();
};

/* =================================================================
   Daily drill: five minutes a day, spaced repetition, streaks
   ================================================================= */
const GAPS = [0, 1, 2, 4, 7, 14, 30];  // days until a drink comes back, by box
const NEW_PER_DAY = 4, MAX_CARDS = 12, DRILL_SECS = 300;
const drill = () => CS.get('drill', {cards: {}, days: {}, remind: '17:00', best: 0});
const drillDoneToday = () => !!drill().days?.[dayKey()]?.done;
const streakOf = days => {
  let k = dayKey(); if (!days[k]?.done) k = addDays(k, -1);
  let n = 0; while (days[k]?.done) { n++; k = addDays(k, -1); }
  return n;
};
// For Home: is today's drill done, and the streak.
window.BPDrill = () => { const st = drill(); return {done: drillDoneToday(), streak: streakOf(st.days), started: Object.keys(st.days).length > 0}; };
const plan = () => {
  const st = drill(), today = dayKey(), pool = menuDrinks();
  const due = pool.filter(d => st.cards[d.id] && st.cards[d.id].due <= today).sort((a, b) => st.cards[a.id].due.localeCompare(st.cards[b.id].due) || st.cards[a.id].box - st.cards[b.id].box);
  const fresh = pool.filter(d => !st.cards[d.id]).slice(0, NEW_PER_DAY);
  let list = [...due.slice(0, MAX_CARDS - fresh.length), ...fresh];
  if (list.length < 6) list = list.concat(SC.shuffle(pool.filter(d => !list.includes(d))).sort((a, b) => (st.cards[a.id]?.box || 0) - (st.cards[b.id]?.box || 0)).slice(0, 6 - list.length));
  return {list, due: due.length, fresh: fresh.length};
};
let DR = null;
const askFor = d => { const pool = menuDrinks().length > 6 ? menuDrinks() : SC.D; const f = SC.QUICK[Math.floor(Math.random() * SC.QUICK.length)]; return f(d, pool.filter(x => x !== d)); };
const startDrill = () => {
  const p = plan(), st = drill();
  DR = {t0: Date.now(), queue: p.list.map(d => ({d, isNew: !st.cards[d.id], retry: false})), i: 0, right: 0, answered: 0, wrong: [], q: null, ans: null, learn: false, end: false};
  nextCard();
  clearInterval(drillTick); drillTick = setInterval(() => { if (!DR || DR.end) return clearInterval(drillTick); const o = $('#cx-dclock'); const left = DRILL_SECS - Math.floor((Date.now() - DR.t0) / 1000); if (o) o.textContent = `${Math.floor(Math.max(0, left) / 60)}:${pad2(Math.max(0, left) % 60)}`; if (left <= 0 && DR.ans === null && !DR.learn) finishDrill(); }, 500);
};
let drillTick = null;
const nextCard = () => {
  if (DR.i >= DR.queue.length || Date.now() - DR.t0 > DRILL_SECS * 1000) return finishDrill();
  const c = DR.queue[DR.i]; DR.ans = null; DR.learn = c.isNew && !c.retry; DR.q = askFor(c.d);
  VR.drill();
};
const grade = (d, ok, retry) => {
  CS.update('drill', drill(), st => {
    const today = dayKey(), c = st.cards[d.id] || {box: 0, right: 0, wrong: 0};
    // SC.save has already counted the miss (tonight.js), so only the box and the date change here.
    if (!ok) { c.box = 1; c.due = addDays(today, 1); c.last = today; }
    else if (!retry) { c.box = Math.min(GAPS.length - 1, (c.box || 0) + 1); c.right++; c.due = addDays(today, GAPS[c.box]); c.last = today; }
    st.cards[d.id] = c; return st;
  });
};
const finishDrill = () => {
  if (!DR || DR.end) return;
  DR.end = true; clearInterval(drillTick);
  const today = dayKey(), done = DR.answered >= Math.min(5, DR.queue.length);
  CS.update('drill', drill(), st => { const prev = st.days[today] || {}; st.days[today] = {answered: (prev.answered || 0) + DR.answered, right: (prev.right || 0) + DR.right, done: !!(prev.done || done)}; st.best = Math.max(st.best || 0, streakOf(st.days)); return st; });
  VR.drill();
};
const boxes = () => {
  const st = drill(), pool = menuDrinks(), out = {New: 0, Learning: 0, Known: 0, Mastered: 0};
  for (const d of pool) { const b = st.cards[d.id]?.box || 0; out[b === 0 ? 'New' : b <= 2 ? 'Learning' : b <= 4 ? 'Known' : 'Mastered']++; }
  return out;
};
const week = st => { const out = []; for (let i = 6; i >= 0; i--) { const k = addDays(dayKey(), -i); const [y, m, d] = k.split('-').map(Number); out.push({k, done: !!st.days[k]?.done, label: new Date(y, m - 1, d).toLocaleDateString('en-GB', {weekday: 'narrow'})}); } return out; };
VR.drill = () => {
  const st = drill(), streak = streakOf(st.days), today = st.days[dayKey()];
  if (DR && !DR.end) {
    const c = DR.queue[DR.i], d = c.d;
    const top = `<div class="prtop"><b id="cx-dclock">5:00</b><span>Drink ${Math.min(DR.i + 1, DR.queue.length)} of ${DR.queue.length} · ${DR.right} right</span></div><div class="pbar"><i style="width:${DR.i / DR.queue.length * 100}%"></i></div>`;
    let body;
    if (DR.learn) body = `<div class="cx-learn"><p class="tag">New drink: read it, then get tested</p><h3>${esc(d.name)}</h3>${SC.specTable(d)}<div class="actions"><button class="btn" type="button" data-dr="test">Got it, test me</button></div></div>`;
    else {
      const qq = DR.q, done = DR.ans !== null;
      body = `<h3 class="q">${esc(qq.q)}</h3><div class="opts col">${qq.o.map((o, k) => `<button type="button" class="opt ${done ? (o === qq.a ? 'ok' : k === DR.ans ? 'no' : '') : ''}" data-dra="${k}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${done ? `<p>${qq.o[DR.ans] === qq.a ? '<b class="mark ok">Correct.</b> It comes back in a few days.' : `<b class="mark no">Not quite.</b> It's ${esc(qq.a)}. This one comes back at the end and again tomorrow.`} <a href="#${esc(d.id)}">See the spec</a></p><div class="actions"><button class="btn" type="button" data-dr="next">Next</button></div>` : ''}`;
    }
    host('drill').innerHTML = head('Daily drill', 'Five minutes on the menu. Drinks you miss come back sooner; drinks you know come back less often.') + `<div class="wrap pad"><div class="panel cx-drill">${top}${body}</div><button class="cx-link" type="button" data-dr="stop">Stop and save</button></div>`;
    return;
  }
  const p = plan(), bx = boxes(), total = Object.values(bx).reduce((a, b) => a + b, 0) || 1;
  const result = DR?.end ? `<div class="panel result"><h3>${DR.answered ? `${DR.right} of ${DR.answered} right` : 'Saved'}</h3><p>${today?.done ? `Today's drill is done. ${streak > 1 ? `That's ${streak} days in a row.` : 'Day one of your streak. Come back tomorrow to keep it going.'}` : 'Answer at least five to count today towards your streak.'}</p>${DR.wrong.length ? `<p>Worth another look: ${DR.wrong.map(d => `<a href="#${esc(d.id)}">${esc(d.name)}</a>`).join(', ')}.</p>` : ''}</div>` : '';
  host('drill').innerHTML = head('Daily drill', 'Five minutes on the menu. Drinks you miss come back sooner; drinks you know come back less often.') + `<div class="wrap pad">
   ${result}
   <div class="cards2">
    <article class="panel cx-streak"><div class="cx-big"><b>${streak}</b><span>day streak${streak ? ' 🔥' : ''}</span></div>
     <div class="cx-week">${week(st).map(w => `<span class="${w.done ? 'on' : ''}" title="${w.k}${w.done ? ': done' : ''}">${w.label}<i>${w.done ? '✓' : ''}</i></span>`).join('')}</div>
     <p class="muted">Best streak: ${Math.max(st.best || 0, streak)} days.</p>
     <div class="actions"><button class="btn" type="button" data-dr="start">${today?.done ? 'Drill again' : "Start today's drill"}</button></div>
     <p class="muted">${p.list.length} drinks today: ${p.due} due for review, ${p.fresh} new.</p></article>
    <article class="panel"><h3>How well you know the ${esc(menuDrinks().length)} menu drinks</h3>
     <div class="cx-stack" role="img" aria-label="${Object.entries(bx).map(([k, v]) => `${k} ${v}`).join(', ')}">${Object.entries(bx).map(([k, v]) => v ? `<i class="b-${k.toLowerCase()}" style="flex:${v}"></i>` : '').join('')}</div>
     <ul class="cx-legend">${Object.entries(bx).map(([k, v]) => `<li><i class="b-${k.toLowerCase()}"></i>${k} <b>${v}</b></li>`).join('')}</ul>
     <p class="muted">Each right answer moves a drink up and spaces it out: tomorrow, then 2, 4, 7, 14 and 30 days. A miss sends it back to tomorrow.</p></article>
    <article class="panel"><h3>Daily reminder</h3><p>Add a 5-minute event to your phone's calendar that repeats every day and alerts you at this time.</p>
     <label>Remind me at<input id="cx-remind" type="time" value="${esc(st.remind || '17:00')}"></label>
     <div class="actions"><button class="btn alt" type="button" data-dr="ics">Add to my calendar</button></div></article>
   </div>
   ${window.BPMenuPick?.needed() ? `<p class="cx-hint">No menu picked yet, so the drill covers all ${menuDrinks().length} house drinks. <a href="#pickmenu">Pick your venue's menu</a> to learn those first.</p>` : ''}
   <p class="muted">Want more? Try <a href="#rush">Rush hour</a>, the <a href="#practice">speed round</a> or your <a href="#pours">pour log</a>.</p>
  </div>`;
};
const ics = () => {
  const st = drill(), [hh, mm] = (st.remind || '17:00').split(':'), now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const start = dayKey().replace(/-/g, '') + `T${hh}${mm}00`, url = location.href.split('#')[0] + '#drill';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bar Play//Daily drill//EN', 'BEGIN:VEVENT', `UID:spec-drill-${now.getTime()}@bar-play`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Bar Play: 5-minute drill', `DESCRIPTION:Keep your streak going. ${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:Bar Play: 5-minute drill', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], {type: 'text/calendar'})); a.download = 'bar-play-daily-drill.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dr]');
  if (b) {
    const k = b.dataset.dr;
    if (k === 'start') startDrill();
    if (k === 'test') { DR.learn = false; VR.drill(); }
    if (k === 'next') { DR.i++; nextCard(); }
    if (k === 'stop') finishDrill();
    if (k === 'ics') ics();
    return;
  }
  const o = e.target.closest('[data-dra]');
  if (o && DR && !DR.end && DR.ans === null) {
    const c = DR.queue[DR.i], ok = DR.q.o[+o.dataset.dra] === DR.q.a;
    DR.ans = +o.dataset.dra; DR.answered++; if (ok) DR.right++;
    if (!ok && !c.retry) { DR.queue.push({d: c.d, retry: true}); DR.wrong.push(c.d); }
    SC.save(c.d, ok ? 1 : 0);
    grade(c.d, ok, c.retry);
  }
});
document.addEventListener('change', e => { if (e.target.id === 'cx-remind') CS.update('drill', drill(), st => { st.remind = e.target.value || '17:00'; return st; }); });

/* =================================================================
   Rush hour: tickets keep printing; build each one before it expires
   ================================================================= */
const LEVELS = {
  steady: {t: 'Steady', n: 4, gap: 12, life: 60, p: '4 tickets, one every 12 seconds, 60 seconds each'},
  busy: {t: 'Busy Friday', n: 6, gap: 9, life: 45, p: '6 tickets, one every 9 seconds, 45 seconds each'},
  slammed: {t: 'Slammed', n: 8, gap: 6, life: 35, p: '8 tickets, one every 6 seconds, 35 seconds each'}
};
let RH = null, rushIv = null;
const rushData = () => CS.get('rush', {best: {}, level: 'busy'});
const stopRush = () => { clearInterval(rushIv); rushIv = null; if (RH && !RH.end) RH = null; };
const ingNames = d => [...new Set(d.ings.filter(i => !/garnish/i.test(i.n)).map(i => i.n))];
const makeTicket = (d, pool, i, L) => {
  const right = ingNames(d), set = new Set(right.map(SC.norm));
  const extra = SC.shuffle([...new Set(pool.filter(x => x !== d).flatMap(ingNames))].filter(n => !set.has(SC.norm(n)) && !right.some(x => window.BPIng.same.ing(x, n)))).slice(0, Math.max(3, Math.min(5, 9 - right.length)));
  return {d, no: 101 + i, at: i * L.gap * 1000, glass: SC.choices(d.glass, pool.map(x => x.glass), 4, 'glass'), ice: SC.choices(d.ice || 'None', ['Cubed', 'Crushed', 'None', ...pool.map(x => x.ice)], 4, 'ice'), method: SC.choices(d.method, pool.map(x => x.method), 4, 'method'), ingOpts: SC.shuffle([...right, ...extra]), ans: {}, picked: new Set(), status: 'waiting'};
};
const startRush = lv => {
  const L = LEVELS[lv] || LEVELS.busy, pool = menuDrinks().length >= 4 ? menuDrinks() : SC.D;
  CS.update('rush', rushData(), r => { r.level = lv; return r; });
  const picks = []; while (picks.length < L.n) picks.push(...SC.shuffle(pool)); // repeats allowed on a small menu, like a real rush
  RH = {lv, L, t0: Date.now(), tickets: picks.slice(0, L.n).map((d, i) => makeTicket(d, pool, i, L)), active: 0, end: false};
  clearInterval(rushIv); rushIv = setInterval(rushTick, 250); rushTick(); VR.rush();
};
const rushTick = () => {
  if (!RH || RH.end) return;
  const now = Date.now() - RH.t0; let changed = false;
  RH.tickets.forEach((t, i) => {
    if (t.status === 'waiting' && now >= t.at) { t.status = 'open'; changed = true; if (RH.tickets[RH.active]?.status !== 'open') RH.active = i; }
    if (t.status === 'open' && now - t.at > RH.L.life * 1000) { t.status = 'missed'; t.score = 0; t.points = 0; changed = true; if (RH.active === i) RH.active = RH.tickets.findIndex(x => x.status === 'open'); }
  });
  if (RH.tickets.every(t => t.status === 'sent' || t.status === 'missed')) return endRush();
  if (changed) return VR.rush();
  const clock = $('#cx-rclock'); if (clock) clock.textContent = Math.floor(now / 1000) + 's';
  RH.tickets.forEach((t, i) => { const el = document.querySelector(`[data-rt="${i}"] .cx-life`); if (el && t.status === 'open') { const left = Math.max(0, RH.L.life - (now - t.at) / 1000); el.style.width = left / RH.L.life * 100 + '%'; el.parentElement.parentElement.classList.toggle('late', left < 10); const s = el.parentElement.nextElementSibling; if (s) s.textContent = Math.ceil(left) + 's'; } });
};
const scoreTicket = t => {
  const d = t.d; let parts = 0;
  if (t.glass[t.ans.glass] === d.glass) parts++;
  if (t.ice[t.ans.ice] === (d.ice || 'None')) parts++;
  if (t.method[t.ans.method] === d.method) parts++;
  const want = new Set(ingNames(d).map(SC.norm)), got = new Set([...t.picked].map(k => SC.norm(t.ingOpts[k])));
  const inter = [...got].filter(x => want.has(x)).length, union = new Set([...want, ...got]).size || 1;
  return (parts + inter / union) / 4;
};
const sendTicket = i => {
  const t = RH.tickets[i]; if (!t || t.status !== 'open') return;
  t.status = 'sent'; t.took = (Date.now() - RH.t0 - t.at) / 1000; t.score = scoreTicket(t);
  t.points = Math.round(t.score * 100 + (t.score >= .75 ? Math.max(0, (RH.L.life - t.took) / RH.L.life) * 50 : 0));
  SC.save(t.d, t.score);
  const next = RH.tickets.findIndex(x => x.status === 'open'); RH.active = next;
  rushTick(); if (!RH.end) VR.rush();
};
const endRush = () => {
  clearInterval(rushIv); rushIv = null; RH.end = true;
  const ts = RH.tickets, pts = ts.reduce((a, t) => a + (t.points || 0), 0), acc = Math.round(ts.reduce((a, t) => a + (t.score || 0), 0) / ts.length * 100), sent = ts.filter(t => t.status === 'sent').length;
  RH.result = {pts, acc, sent};
  CS.update('rush', rushData(), r => { const b = r.best[RH.lv]; if (!b || pts > b.pts) { r.best[RH.lv] = {pts, acc, sent, of: ts.length, at: Date.now()}; RH.result.record = true; } return r; });
  // The training path asks for 80% on any level.
  const A = X.api, best = A.P.course.rush;
  if (!best || acc > best.acc) A.pset('course', {...A.P.course, rush: {acc, secs: Math.round((Date.now() - RH.t0) / 1000)}});
  X.onScore?.();
  VR.rush();
};
VR.rush = () => {
  const r = rushData();
  if (RH && !RH.end) {
    const now = Date.now() - RH.t0, t = RH.tickets[RH.active];
    const rail = RH.tickets.map((x, i) => x.status === 'waiting' ? '' : `<button type="button" class="cx-tk ${x.status} ${i === RH.active ? 'on' : ''}" data-rt="${i}" ${x.status !== 'open' ? 'disabled' : ''}><small>#${x.no}</small><b>${esc(x.d.name)}</b>${x.status === 'open' ? `<span class="cx-bar"><i class="cx-life" style="width:${Math.max(0, RH.L.life - (now - x.at) / 1000) / RH.L.life * 100}%"></i></span><em></em>` : `<em>${x.status === 'sent' ? 'Sent ✓' : 'Missed'}</em>`}</button>`).join('');
    const waiting = RH.tickets.filter(x => x.status === 'waiting').length;
    const work = t && t.status === 'open' ? `<div class="ticket cx-work"><b>#${t.no} ${esc(t.d.name)}</b>
      ${['glass', 'ice', 'method'].map(p => `<div class="trow"><span>${p[0].toUpperCase() + p.slice(1)}</span><div class="opts">${t[p].map((o, k) => `<button type="button" class="opt sm" aria-pressed="${t.ans[p] === k}" data-rp="${p}" data-k="${k}">${esc(o)}</button>`).join('')}</div></div>`).join('')}
      <div class="trow"><span>Ingredients: tap every one that goes in</span><div class="opts">${t.ingOpts.map((o, k) => `<button type="button" class="opt sm" aria-pressed="${t.picked.has(k)}" data-ri="${k}">${esc(o)}</button>`).join('')}</div></div>
      <div class="actions" style="margin-top:12px"><button class="btn" type="button" data-rs="${RH.active}">Send ticket #${t.no}</button></div></div>` : `<div class="panel"><p>${waiting ? 'Next ticket is printing…' : 'All sent.'}</p></div>`;
    host('rush').innerHTML = head('Rush hour', LEVELS[RH.lv].t + ': ' + LEVELS[RH.lv].p + '.') + `<div class="wrap pad"><div class="prtop"><b id="cx-rclock">${Math.floor(now / 1000)}s</b><span>${waiting ? waiting + ' still to print' : 'Last tickets on the rail'}</span></div><div class="cx-rail">${rail}</div>${work}<button class="cx-link" type="button" data-rx="quit">Give up this round</button></div>`;
    return;
  }
  const res = RH?.end ? (() => { const x = RH.result; return `<div class="panel result"><h3>${x.pts} points</h3><p>${x.sent} of ${RH.tickets.length} tickets sent, ${x.acc}% accurate.${x.record ? ' A new best for this level.' : ''}</p><div class="tickets">${RH.tickets.map(t => `<div class="ticket"><b><a href="#${esc(t.d.id)}">#${t.no} ${esc(t.d.name)}</a></b><ul>${t.status === 'missed' ? '<li class="noc">Ran out of time</li>' : `<li class="${t.glass[t.ans.glass] === t.d.glass ? 'okc' : 'noc'}">Glass: ${esc(t.d.glass)}</li><li class="${t.ice[t.ans.ice] === (t.d.ice || 'None') ? 'okc' : 'noc'}">Ice: ${esc(t.d.ice || 'None')}</li><li class="${t.method[t.ans.method] === t.d.method ? 'okc' : 'noc'}">Method: ${esc(t.d.method)}</li><li>${esc(ingNames(t.d).join(', '))}</li><li class="muted">${Math.round(t.score * 100)}% in ${Math.round(t.took)}s, ${t.points} points</li>`}</ul></div>`).join('')}</div></div>`; })() : '';
  host('rush').innerHTML = head('Rush hour', 'Tickets keep printing while you work, like a busy shift. For each one, call the glass, ice and method and pick the ingredients, then send it before it runs out. The faster and more accurate you are, the more you score. Get 80% right on any level to pass this step of your training.') + `<div class="wrap pad">${res}
   <div class="cards2">${Object.entries(LEVELS).map(([k, L]) => { const b = r.best[k]; return `<article class="panel"><h3>${esc(L.t)}</h3><p>${esc(L.p)}.</p><p class="muted">Best: <b>${b ? `${b.pts} points, ${b.acc}%` : 'not tried yet'}</b></p><button class="btn ${k === r.level ? '' : 'alt'}" type="button" data-rx="${k}">Start ${esc(L.t)}</button></article>`; }).join('')}</div></div>`;
};
document.addEventListener('click', e => {
  const x = e.target.closest('[data-rx]'); if (x) { if (x.dataset.rx === 'quit') { stopRush(); VR.rush(); } else startRush(x.dataset.rx); return; }
  if (!RH || RH.end) return;
  const tk = e.target.closest('[data-rt]'); if (tk) { RH.active = +tk.dataset.rt; VR.rush(); return; }
  const t = RH.tickets[RH.active]; if (!t || t.status !== 'open') return;
  const p = e.target.closest('[data-rp]'); if (p) { t.ans[p.dataset.rp] = +p.dataset.k; VR.rush(); return; }
  const ig = e.target.closest('[data-ri]'); if (ig) { const k = +ig.dataset.ri; t.picked.has(k) ? t.picked.delete(k) : t.picked.add(k); VR.rush(); return; }
  const s = e.target.closest('[data-rs]'); if (s) sendTicket(+s.dataset.rs);
});

/* =================================================================
   Pour log: test pours against the jigger, tracked over time
   ================================================================= */
const MEASURES = [12.5, 25, 35, 37.5, 50];
const pours = () => CS.get('pours', {entries: [], target: 25});
const fmt = n => (Math.round(n * 10) / 10).toString();
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
const pourChart = es => {
  const pts = es.slice(-30); if (pts.length < 2) return '';
  const W = 400, H = 200, L = 34, R = 8, T = 12, B = 24;
  const errs = pts.map(e => e.actual - e.target), lim = Math.max(6, Math.ceil(Math.max(...errs.map(Math.abs)) + 1));
  const x = i => L + (W - L - R) * (pts.length === 1 ? .5 : i / (pts.length - 1)), y = v => T + (H - T - B) * (lim - v) / (2 * lim);
  const ticks = [-lim, -Math.round(lim / 2), 0, Math.round(lim / 2), lim];
  const path = errs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return `<figure class="cx-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Error of your last ${pts.length} pours in ml; the band shows within 2ml">
    <rect x="${L}" y="${y(2)}" width="${W - L - R}" height="${y(-2) - y(2)}" class="band"/>
    ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="${t === 0 ? 'zero' : 'grid'}"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t > 0 ? '+' + t : t}</text>`).join('')}
    <text x="${W - R - 4}" y="${y(2) - 4}" text-anchor="end" class="bl">within 2ml</text>
    <path d="${path}" class="ln"/>
    ${errs.map((v, i) => `<g class="pt"><circle cx="${x(i)}" cy="${y(v)}" r="10" class="hit"/><circle cx="${x(i)}" cy="${y(v)}" r="4.5" class="dot ${Math.abs(v) <= 2 ? 'in' : 'out'}"/><title>${esc(when(pts[i].at))}: ${pts[i].actual}ml for ${pts[i].target}ml (${sign(v)}ml)</title></g>`).join('')}
    <text x="${L}" y="${H - 8}">older</text><text x="${W - R}" y="${H - 8}" text-anchor="end">latest</text>
   </svg><figcaption class="muted">Over (+) or under (−) the measure, in ml, for your last ${pts.length} pours. Hover or tap a dot for the pour.</figcaption></figure>`;
};
VR.pours = () => {
  const P = pours(), es = P.entries, last = es.slice(-10);
  const avg = last.length ? last.reduce((a, e) => a + Math.abs(e.actual - e.target), 0) / last.length : 0;
  const within = last.length ? Math.round(last.filter(e => Math.abs(e.actual - e.target) <= 2).length / last.length * 100) : 0;
  const bias = last.length ? last.reduce((a, e) => a + (e.actual - e.target), 0) / last.length : 0;
  const by = MEASURES.concat([...new Set(es.map(e => e.target))].filter(t => !MEASURES.includes(t))).map(t => { const g = es.filter(e => e.target === t); return g.length ? {t, n: g.length, avg: g.reduce((a, e) => a + Math.abs(e.actual - e.target), 0) / g.length, bias: g.reduce((a, e) => a + e.actual - e.target, 0) / g.length} : null; }).filter(Boolean);
  host('pours').innerHTML = head('Pour log', 'Free pour into a jigger or measuring cylinder, then log what you got. Aim to land within 2ml every time.') + `<div class="wrap pad">
   <form class="panel cx-pourform" id="cx-pour"><h3>Log a test pour</h3>
    <div class="cx-row"><label>I was aiming for<select name="target">${MEASURES.map(m => `<option value="${m}" ${m === P.target ? 'selected' : ''}>${m}ml</option>`).join('')}</select></label>
    <label>The jigger showed (ml)<input name="actual" type="number" inputmode="decimal" min="0" max="200" step="0.5" required placeholder="${P.target}"></label>
    <label>Note (optional)<input name="note" type="text" placeholder="e.g. 4-count, new pourer"></label></div>
    <div class="actions"><button class="btn" type="submit">Log it</button></div></form>
   ${es.length ? `<div class="stats"><div><b>${es.length}</b><span>pours logged</span></div><div><b>${fmt(avg)}ml</b><span>average miss, last ${last.length}</span></div><div><b>${within}%</b><span>within 2ml, last ${last.length}</span></div><div><b>${sign(bias)}ml</b><span>${bias > .5 ? 'you tend to pour over' : bias < -.5 ? 'you tend to pour under' : 'no lean either way'}</span></div></div>
   ${pourChart(es)}
   <div class="cards2"><div class="panel"><h3>By measure</h3><table><thead><tr><th>Measure</th><th>Pours</th><th>Average miss</th><th>Lean</th></tr></thead><tbody>${by.map(b => `<tr><td class="num">${b.t}ml</td><td>${b.n}</td><td>${fmt(b.avg)}ml</td><td>${sign(b.bias)}ml</td></tr>`).join('')}</tbody></table>
    ${by.some(b => Math.abs(b.bias) > 2 && b.n >= 3) ? `<p class="muted">Leaning one way on a measure usually means your count is off for this pourer. Re-check it on the <a href="#freepour">free pour</a> page.</p>` : ''}</div>
   <div class="panel"><h3>Recent pours</h3><table><thead><tr><th>When</th><th>Aim</th><th>Got</th><th></th></tr></thead><tbody>${es.slice(-20).reverse().map(e => `<tr><td>${esc(when(e.at))}${e.note ? `<br><small class="muted">${esc(e.note)}</small>` : ''}</td><td>${e.target}ml</td><td><b class="${Math.abs(e.actual - e.target) <= 2 ? 'okc' : 'noc'}">${e.actual}ml</b> <small>${sign(e.actual - e.target)}</small></td><td><button type="button" class="cx-link" data-pdel="${esc(e.id)}" aria-label="Delete this pour">Delete</button></td></tr>`).join('')}</tbody></table></div></div>` : '<p class="muted">Your pours will show here with a chart once you have logged two or more.</p>'}
  </div>`;
};
document.addEventListener('submit', e => {
  if (e.target.id !== 'cx-pour') return; e.preventDefault();
  const f = e.target, target = +f.target.value, actual = +f.actual.value;
  if (!(actual >= 0) || f.actual.value === '') return toast('Enter what the jigger showed.');
  f.querySelector('button').focus();
  CS.update('pours', pours(), P => { P.target = target; P.entries.push({id: uid('p'), at: Date.now(), target, actual, note: f.note.value.trim()}); if (P.entries.length > 1000) P.entries = P.entries.slice(-1000); return P; });
  const miss = actual - target; toast(Math.abs(miss) <= 2 ? `Nice: ${sign(miss)}ml.` : `${sign(miss)}ml. Go again.`);
  setTimeout(() => $('#cx-pour [name=actual]')?.focus(), 0);
});
document.addEventListener('click', e => { const b = e.target.closest('[data-pdel]'); if (b) CS.update('pours', pours(), P => { P.entries = P.entries.filter(x => x.id !== b.dataset.pdel); return P; }); });

/* =================================================================
   Shift cheat sheet: specials, 86'd items, prep and notes
   ================================================================= */
const shift = () => { const s = CS.get('shift', {}); return {specials: s.specials || [], out: window.BPIng.liveOut(s), prep: s.prep || [], notes: s.notes || '', updated: s.updated || 0}; };
const saveShift = fn => CS.update('shift', shift(), s => { fn(s); s.updated = Date.now(); return s; });
const canEdit = teamEdit;
VR.shift = () => {
  const s = shift(), ed = canEdit(), prepDone = s.prep.filter(p => p.done).length;
  const opts = SC.D.slice().sort((a, b) => a.name.localeCompare(b.name)).map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
  host('shift').innerHTML = head('Shift sheet', `What everyone on tonight needs to know before doors.${s.updated ? ` Updated ${esc(when(s.updated))}.` : ''}`) + `<div class="wrap pad"><div class="cx-shift">
   <section class="panel"><h3>This week's specials</h3>
    ${s.specials.length ? `<ul class="cx-list">${s.specials.map(x => { const d = SC.byId[x.drink]; return `<li><span><b>${d ? `<a href="#${esc(d.id)}">${esc(d.name)}</a>` : esc(x.name || x.drink)}</b>${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</span>${ed ? `<button type="button" class="cx-x" data-sdel="specials:${esc(x.id)}" aria-label="Remove">✕</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="muted">No specials set.</p>'}
    ${ed ? `<form class="cx-add" data-sadd="specials"><select name="drink" aria-label="Drink"><option value="">Pick a drink…</option>${opts}</select><input name="note" placeholder="Price or note, e.g. £8 all week" aria-label="Note"><button class="btn alt" type="submit">Add</button></form>` : ''}</section>
   <section class="panel cx-86"><h3>86'd: we're out of</h3>
    ${s.out.length ? `<ul class="cx-list">${s.out.map(x => `<li><span><b>${esc(x.item)}</b>${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</span>${ed ? `<button type="button" class="cx-x" data-sdel="out:${esc(x.id)}" aria-label="Back in stock">✕</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">Nothing 86\'d. Everything is on.</p>'}
    ${ed ? `<form class="cx-add" data-sadd="out"><input name="item" list="cx-items" placeholder="Drink or ingredient, e.g. Passoã" aria-label="Item" required><input name="note" placeholder="Swap or note, e.g. offer the Pornstar instead" aria-label="Note"><button class="btn" type="submit">86 it</button></form><datalist id="cx-items">${window.BPIng.pickList(SC.D).map(n => `<option value="${esc(n)}">`).join('')}</datalist>${window.BPOut?.last() || ''}` : ''}</section>
   <section class="panel"><h3>Prep and batch list <small class="muted">${prepDone}/${s.prep.length} done</small></h3>
    ${s.prep.length ? `<ul class="cx-list cx-prep">${s.prep.map(x => `<li><label><input type="checkbox" data-sprep="${esc(x.id)}" ${x.done ? "checked" : ""} ${ed ? "" : "disabled"}> <span>${esc(x.task)}</span></label>${ed ? `<button type="button" class="cx-x" data-sdel="prep:${esc(x.id)}" aria-label="Remove">✕</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">No prep listed.</p>'}
    ${ed ? `<form class="cx-add" data-sadd="prep"><input name="task" placeholder="e.g. Batch 2L sugar syrup, juice 30 limes" aria-label="Prep task" required><button class="btn alt" type="submit">Add</button></form>` : ''}</section>
   <section class="panel"><h3>Notes for the team</h3>
    ${ed ? `<textarea id="cx-snotes" rows="5" placeholder="Bookings, events, VIPs, a new spec to learn…">${esc(s.notes)}</textarea><p class="muted">Saves as you type.</p>` : s.notes ? `<p class="cx-notes">${esc(s.notes)}</p>` : '<p class="muted">No notes.</p>'}</section>
  </div>
  ${ed ? `<div class="actions"><button class="btn alt" type="button" data-snew>Start a new shift</button></div><p class="muted">Starting a new shift unticks the prep list and clears the 86 list. Specials and notes stay.${window.SpecSync?.joined ? '' : ' Not on a team yet, so this sheet is saved on this phone only.'}</p>` : ''}</div>`;
};
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-sadd]'); if (!f) return; e.preventDefault();
  const k = f.dataset.sadd, val = n => f[n]?.value.trim() || '';
  if (k === 'specials' && !val('drink')) return toast('Pick a drink first.');
  f.querySelector('button').focus();
  saveShift(s => {
    if (k === 'specials') s.specials.push({id: uid('s'), drink: val('drink'), note: val('note')});
    if (k === 'out') s.out.push({id: uid('o'), item: val('item'), note: val('note'), at: Date.now()});
    if (k === 'prep') s.prep.push({id: uid('t'), task: val('task'), done: false});
  });
});
document.addEventListener('click', e => {
  const d = e.target.closest('[data-sdel]'); if (d) { const [k, id] = d.dataset.sdel.split(':'); saveShift(s => { s[k] = s[k].filter(x => x.id !== id); }); return; }
  if (e.target.closest('[data-snew]')) { saveShift(s => { s.out = []; s.prep.forEach(p => { p.done = false; }); }); toast('Ready for a new shift.'); }
});
document.addEventListener('change', e => { const c = e.target.closest('[data-sprep]'); if (c) saveShift(s => { const p = s.prep.find(x => x.id === c.dataset.sprep); if (p) p.done = c.checked; }); });
let notesT = null;
document.addEventListener('input', e => { if (e.target.id !== 'cx-snotes') return; clearTimeout(notesT); const v = e.target.value; notesT = setTimeout(() => saveShift(s => { s.notes = v; }), 600); });

/* =================================================================
   Bar calls: what the shouts behind the bar mean
   ================================================================= */
const CALLS = [
  {g: 'Number calls', items: [
    {c: '86', m: "We're out of it, or that person isn't being served any more.", w: 'Call it the moment a product, garnish or drink runs out ("86 the mint") so nobody sells it, and tell the floor. "86 him" means a guest has been cut off or asked to leave.', v: 'Used across the UK, US and beyond, and the most widely understood call on this page.'},
    {c: '85', m: 'Running low: nearly out.', w: 'Call it when a bottle, garnish or batch is down to the last few serves, so someone fetches back-up before it becomes an 86.', v: 'Less common than 86. Plenty of bars never use it and just say "low on…" instead. Some use it to mean "restock this first".'},
    {c: 'No fly', m: "Don't rush to restock it.", w: 'Said straight after an 86: "86 the mint, no fly." Finish what you\'re doing, then fetch more. The opposite of on the fly.', v: 'Not used everywhere.'},
    {c: '50', m: 'Heads up, bottle coming your way: catch.', w: 'Used where a colleague asks for a bottle from your station and it gets passed or flipped over to them.', v: 'Comes from flair bartending. Many bars ban throwing bottles, so here it may just mean "pass me that bottle". Check your house rules.'},
    {c: '68', m: "Back on: the opposite of 86.", w: 'A new bottle or delivery has arrived and the item can be sold again.', v: 'Rare and not universal. Some bars also use 68 to ask for a restock, so check before you rely on it.'},
    {c: '81', m: 'Water refill.', w: 'A table or the whole room needs topping up with water: "81 on table 4", or "round of 81s" for everyone.', v: 'Not widely used, and some venues have their own word for it.'},
    {c: '95', m: 'Walk-out: a guest is leaving without paying.', w: 'Called with the table, "95 on 12", so someone can catch it. It\'s often a guest who has had a few and forgotten the bill, so stay polite.', v: 'Varies from bar to bar. Follow your venue\'s policy on walk-outs.'},
    {c: '100', m: 'Clean-up needed.', w: 'Usually when a guest has just left and their spot needs clearing and wiping: "100 on table 6".', v: 'Varies from bar to bar.'},
    {c: '200', m: 'A guest is waiting to be served.', w: 'Often called with where they are: "200 on the door" or "200 on 9".', v: 'Varies from bar to bar.'},
    {c: '600s', m: "I'm going on a break.", w: 'The last digit says why: 601 and 602 are toilet breaks, 603 a smoke break, 608 a meal break and 630 a half-hour meal break.', v: 'Varies from bar to bar. Check which ones your team uses, if any.'},
    {c: '700', m: 'An attractive guest is at the bar.', w: "Know what it means, but don't use it. It's disrespectful to the guest and unfair on everyone else waiting.", v: 'Some bars treat using it as misconduct.'},
    {c: 'Other numbers', m: 'House codes.', w: 'Some teams invent their own numbers for things that come up often on their shifts.', v: 'These vary from bar to bar. Your venue\'s own calls are listed below once your manager adds them.'}
  ]},
  {g: 'Moving behind the bar', items: [
    {c: 'Behind / backs', m: "I'm walking behind you.", w: 'Every time you pass behind someone, so they don\'t step back into you with a tray or a tin. Add what you\'re carrying if it matters: "Backs, hot!"'},
    {c: 'Corner', m: "I'm coming round a blind corner.", w: 'At the end of the bar, a hatch or a door where you can\'t see who\'s coming.'},
    {c: 'Hot', m: "I'm carrying something hot.", w: 'A fresh glasswasher rack, a kettle, a hot toddy or tea service. Glasses straight out of the washer count.'},
    {c: 'Sharp / knife', m: "I'm carrying a knife.", w: 'Moving with a knife or anything sharp. Hold it point down by your side.'},
    {c: 'Glass down / broken glass', m: 'A glass has broken.', w: 'Everyone stops reaching into that area. If it broke near the ice well, burn the ice (see below).'},
    {c: 'Burn the ice', m: 'Empty and melt the ice well.', w: 'After glass breaks in or near the ice, melt it with hot water, clear it fully and refill with fresh ice. Never scoop through it to find the pieces.'},
    {c: 'Heard / copy / yes chef', m: 'Got it.', w: 'Reply to every call so the person knows you heard. A call with no answer may not have landed.'}
  ]},
  {g: 'Tickets and pace', items: [
    {c: 'Order in / ticket', m: 'A new order has printed.', w: 'When a ticket comes through from the floor or the till.'},
    {c: 'All day', m: 'The total across every open ticket.', w: '"Four mojitos all day" means four mojitos are needed in total, so you can make them in one batch.'},
    {c: 'On the fly / OTF', m: 'Needed right now.', w: 'A drink was missed or remade and has to jump the queue.'},
    {c: 'Hands', m: 'I need help finishing this round.', w: 'The drinks are built and need another person to help shake and stir them, so they all go out together.', v: 'Varies. In kitchens and some bars it means "someone carry this out".'},
    {c: 'G&Gs', m: 'Glassware and garnishes.', w: 'Asks someone to set out the glasses and garnishes for a round while you make the drinks.', v: 'Used in some bars, not all.'},
    {c: 'In the weeds', m: "I'm swamped.", w: 'Say it early so someone can jump on your station, glass up or run drinks. Asking for help is part of the job.'},
    {c: 'Back-up', m: 'Restock this.', w: 'Ask for more of something before it runs out: ice, limes, glasses or a spirit.'},
    {c: 'Last orders', m: 'Final chance to order.', w: 'Called before the end of the licensed hours, often with a bell.', v: 'UK. The time is set by the venue\'s premises licence, so it differs from place to place.'},
    {c: 'Time', m: 'Service has stopped.', w: 'Called at the end of licensed hours. Guests then have drinking-up time to finish.', v: 'UK. How long drinking-up time lasts depends on the venue\'s licence.'}
  ]},
  {g: 'What guests ask for', items: [
    {c: 'Neat', m: 'Straight from the bottle: no ice, no mixer.', w: '"Whisky, neat."'},
    {c: 'On the rocks', m: 'Over ice.', w: '"Bourbon on the rocks."'},
    {c: 'Up', m: 'Shaken or stirred with ice, then strained into a stemmed glass with no ice in it.', w: '"A Martini, up."'},
    {c: 'Straight up', m: 'Either "up" or "neat", depending on who\'s asking.', w: 'Always check which one the guest means.', v: 'Means different things to different people.'},
    {c: 'Double', m: 'Two measures of the spirit.', w: 'Charge for the double.', v: 'In the UK that\'s 50ml or 70ml, depending on whether the house measure is 25ml or 35ml.'},
    {c: 'Dry / wet / perfect / dirty', m: 'Martini styles: less vermouth / more vermouth / equal sweet and dry vermouth / with olive brine.', w: '"A dirty vodka Martini."'},
    {c: 'Twist', m: 'A strip of citrus peel, oils expressed over the drink.', w: '"Gin Martini with a twist."'},
    {c: 'Back / chaser', m: 'A second small drink served on the side.', w: '"Whisky with a water back."'}
  ]},
  {g: 'Safety', items: [
    {c: 'Ask for Angela', m: 'The guest feels unsafe and needs discreet help.', w: 'Someone asking "Is Angela working?" may be on a date that has gone wrong or being bothered by someone. Stay calm, take them somewhere safe, offer to call them a taxi or a friend, and tell your manager. Don\'t confront the other person.', v: 'A UK scheme run with councils and police. Check your venue takes part and follow its policy.'},
    {c: 'Angel shot', m: 'A guest asking for help, in code.', w: 'Neat: walk me to my car. With ice: call me a taxi. With lime: call the police.', v: 'Mainly a US scheme, and only works where the bar advertises it. UK venues use Ask for Angela.'},
    {c: 'Challenge 25', m: 'Ask for ID if someone looks under 25.', w: 'Before serving alcohol. Accept only valid photo ID with a hologram, such as a passport or photocard driving licence.', v: 'The law in Scotland; most other UK venues use Challenge 25 or 21 as a licence condition. Check your venue\'s policy.'}
  ]}
];
const houseCalls = () => CS.get('calls', []);
VR.calls = () => {
  const house = houseCalls(), mgr = mode() === 'manager';
  const card = (x, del) => `<article class="cx-call"><b class="cx-code">${esc(x.c)}</b><div><p class="cx-m">${esc(x.m)}</p>${x.w ? `<p><span class="muted">When:</span> ${esc(x.w)}</p>` : ''}${x.v ? `<p class="cx-var">⚑ ${esc(x.v)}</p>` : ''}${del ? `<button type="button" class="cx-link" data-cdel="${esc(x.id)}">Remove</button>` : ''}</div></article>`;
  host('calls').innerHTML = head('Bar calls', 'What the shouts behind the bar mean and when you\'d hear them. Calls marked ⚑ change from bar to bar, so check with your manager how your team uses them.') + `<div class="wrap pad">
   <p class="cx-jump">${CALLS.map((g, i) => `<a href="#calls" data-cjump="${i}">${esc(g.g)}</a>`).join('')}${house.length || mgr ? '<a href="#calls" data-cjump="house">Our calls</a>' : ''}</p>
   ${CALLS.map((g, i) => `<h3 id="cx-cg-${i}">${esc(g.g)}</h3><div class="cx-calls">${g.items.map(x => card(x)).join('')}</div>`).join('')}
   ${house.length || mgr ? `<h3 id="cx-cg-house">Our calls</h3>${house.length ? `<div class="cx-calls">${house.map(x => card(x, mgr)).join('')}</div>` : '<p class="muted">No house calls yet.</p>'}` : ''}
   ${mgr ? `<form class="panel cx-callform" id="cx-calladd"><h3>Add a house call</h3><label>Call<input name="c" required placeholder="e.g. 300"></label><label>What it means<input name="m" required placeholder="e.g. The ice machine needs emptying"></label><label>When it's called<input name="w" placeholder="Optional"></label><div class="actions"><button class="btn" type="submit">Add</button></div></form>` : ''}
  </div>`;
};
document.addEventListener('click', e => {
  const j = e.target.closest('[data-cjump]'); if (j) { e.preventDefault(); document.getElementById('cx-cg-' + j.dataset.cjump)?.scrollIntoView({behavior: 'smooth'}); return; }
  const d = e.target.closest('[data-cdel]'); if (d) CS.set('calls', houseCalls().filter(x => x.id !== d.dataset.cdel));
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'cx-calladd') return; e.preventDefault();
  const f = e.target; f.querySelector('button').focus();
  CS.set('calls', [...houseCalls(), {id: uid('c'), c: f.c.value.trim(), m: f.m.value.trim(), w: f.w.value.trim()}]);
});
}
}
