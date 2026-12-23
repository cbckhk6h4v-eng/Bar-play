/* Bar Play tour: a guided walk through every feature, with a spotlight on each one.
   Loaded after shell.js. Starts from the ? button in the header, from Settings, or
   from the welcome offer on a phone's first visit (one offer per app, then never
   again unless the user asks). Styles live in brand.css under "tour".
   Each step opens a tab by setting the hash, then rings what it is talking about.
   A step whose target is missing (a tab not built yet) still shows, centred. */
{
const X = window.SCX;
if (X && window.SC) {
const $ = s => document.querySelector(s);
const root = document.documentElement;
const mode = () => root.dataset.mode === 'manager' ? 'manager' : 'bar';
const SEEN = m => 'bp-tour-seen-' + m;
const seen = m => { try { return !!localStorage.getItem(SEEN(m)); } catch (e) { return true; } };
const markSeen = m => { try { localStorage.setItem(SEEN(m), new Date().toISOString()); } catch (e) {} };

/* ---------- the steps ----------
   go: hash to open (a function may pick one at run time), el: what to ring,
   title and text: what the card says. No el = a centred card. */
const firstDrink = () => ($('#list a.card')?.getAttribute('href') || '#drinks').slice(1);
const STEPS = {
  bar: [
    {go: 'home', title: 'Welcome to Bar Play', text: 'A quick tour of everything the app can do, about two minutes. Use Next and Back, or swipe the card. You can stop at any time, and replay the tour whenever you like.'},
    {go: 'home', el: '.hm-tiles', title: 'Home', text: "What you need right now: tonight's menu, today's drill, the checklist and shift mode, with a new drink of the day to learn."},
    {go: 'home', el: '.bp-tabs', title: 'Five sections', text: 'The bar at the bottom holds everything: <b>Home</b>, <b>Specs</b>, <b>Practice</b>, <b>Shift</b> and <b>More</b>. Tap one to see all its pages.'},
    {go: 'home', el: '.bp-find', title: 'Search from anywhere', text: 'Find any drink or any page. Try an ingredient, a glass, or a word like "checklist".'},
    {go: 's-specs', el: '#v-section a[href="#tonight"]', title: "Tonight's menu", text: "Your house menu first: tonight's drinks with prices, specials at the top, and anything 86'd crossed out, so you never sell what has run out."},
    {go: 'drinks', el: '#v-drinks .search', title: 'Find any drink', text: 'Search by name or by ingredient, glass or garnish, for example "egg white". Filter by base spirit or method.'},
    {go: 'drinks', el: '#secchips', title: 'House menu or classics', text: 'Switch between the full spec book, your current menu and venue specs.'},
    {go: firstDrink, el: '#v-drink .actions', title: 'Every spec, step by step', text: 'Each drink shows its spec, glass, ice, method and garnish. <b>Coach me through it</b> walks you through the build one step at a time, and <b>Quiz me on this</b> tests you on just this drink. <b>Save my version</b> keeps your own tweak in My specs.'},
    {go: 's-specs', el: '#v-section a[href="#zero"]', title: 'Alcohol-free', text: 'Proper drinks for guests who are not drinking, how to serve them, and a ten-question quiz. Ones marked <b>Suggested</b> are waiting for your manager to check them.'},
    {go: 's-specs', el: '#v-section a[href="#guides"]', title: 'Animated guides', text: 'Animated step-by-step guides for shaking, stirring, building, layering, muddling and garnishes. Each drink page links to the ones it needs.'},
    {go: 's-specs', el: '#v-section a[href="#techniques"]', title: 'Techniques', text: 'How shaking, stirring, building, muddling, layering and the rest should look, the mistakes that cost you a drink, and video demos.'},
    {go: 's-specs', el: '#v-section a[href="#mybook"]', title: 'My specs', text: 'Your own recipes and your tweaks to house specs. They stay private to you, and show up in Drinks, the quiz and events.'},
    {go: 's-specs', el: '#v-section a[href="#shelf"]', title: 'What can I make?', text: 'Tick the bottles you have, and see every drink you can make with them.'},
    {go: 's-practice', el: '#v-section a[href="#quiz"]', title: 'Spec quiz', text: 'Tests your ingredients, measures, glass, method and ice. Drinks you miss come back more often.'},
    {go: 's-practice', el: '#v-section a[href="#starter"]', title: 'Your first week', text: 'New here? Start with this: five shifts of house specs, techniques and service, then your manager signs you off.'},
    {go: 's-practice', el: '#v-section a[href="#drill"]', title: 'Daily drill', text: 'Five minutes a day on the menu. Keep your streak going, and set a phone reminder so you never miss one. A dot on Practice means a drill is due.'},
    {go: 's-practice', el: '#v-section a[href="#service"]', title: 'Service skills', text: 'Real guest situations for upselling, recommending drinks and handling complaints. Pick a reply and see why it works.'},
    {go: 's-practice', el: '#v-section a[href="#rush"]', title: 'Rush hour', text: 'Tickets keep printing like a busy shift. Call the glass, ice and method, pick the ingredients and send each drink before it runs out.'},
    {go: 's-practice', el: '#v-section a[href="#practice"]', title: 'Speed rounds', text: 'Short timed drills on the house menu, good for trial shifts and competitions.'},
    {go: 's-practice', el: '#v-section a[href="#training"]', title: 'Training path', text: 'Six steps from your first shift to signed off on the house menu. Your manager sees your progress.'},
    {go: 's-practice', el: '#v-section a[href="#courses"]', title: 'Courses', text: 'Get ready for the personal licence (APLH), City &amp; Guilds bartending or Spirits Level 1. Short lessons, practice questions, timed mock exams in the real format, and a readiness score that tells you when to book.'},
    {go: 's-practice', el: '#v-section a[href="#freepour"]', title: 'Free pour', text: 'Learn to pour accurate measures without a jigger, counting to the beat of a 90 BPM playlist.'},
    {go: 's-practice', el: '#v-section a[href="#pours"]', title: 'Pour log', text: 'Free pour into a jigger or cylinder and log what you got. Aim to land within 2ml every time.'},
    {go: 'shiftmode', el: '.sm-tabs', title: 'Shift mode', text: 'Big buttons and big type for wet hands: tonight\'s specs, batch maths for pre-mixes, syrup and juice maths, and the 86 list. The screen stays on while it is open.'},
    {go: 's-shift', el: '#v-section a[href="#shift"]', title: 'Shift sheet', text: 'What everyone on tonight needs to know before doors: specials, 86\'d items, events and notes.'},
    {go: 's-shift', el: '#v-section a[href="#checklists"]', title: 'Checklists', text: 'Opening and closing jobs. Tick each one as you go, and everyone sees what is left and who did what.'},
    {go: 's-shift', el: '#v-section a[href="#news"]', title: 'News', text: 'Spec changes and menu news from your manager. Tap <b>Got it</b> on each one so they know you have read it.'},
    {go: 's-shift', el: '#v-section a[href="#calls"]', title: 'Bar calls', text: 'What the shouts behind the bar mean, like "behind", "86" and "service", and when you would hear them.'},
    {go: 's-more', el: '#v-section a[href="#profile"]', title: 'My profile', text: 'A one-page bar CV with your skills, signature drinks and badges earned in the app.'},
    {go: 's-more', el: '#v-section a[href="#events"]', title: 'Event planner', text: 'Batch specs, a shopping list and a quote for private gigs, using your own bottle prices.'},
    {go: 'report', el: '#v-report form', title: 'Report a problem', text: 'Something wrong, a spec that is off, or an idea? Send it here and it goes straight to your manager.'},
    {go: 'settings', el: '#su-install', title: 'Install and team sync', text: 'In <b>More › Settings</b>: put Bar Play on your Home Screen so it works with no signal, and join your team.'},
    {go: 'settings', el: '#bp-look', title: 'Light or dark', text: 'Switch between light, dark and auto. Dark is easier on the eyes in a dim bar.'},
    {go: 'home', el: '.bp-help', title: 'Replay any time', text: 'That is everything. Tap this <b>?</b> whenever you want the tour again. It is in <b>More › Settings</b> too.'}
  ],
  manager: [
    {go: 'home', title: 'Welcome to Bar Play Manager', text: 'A quick tour of everything you can do for your team, about two minutes. Use Next and Back, or swipe the card. You can stop at any time, and replay the tour whenever you like.'},
    {go: 'home', el: '.hm-tiles', title: 'Home', text: 'Tonight at a glance: what is 86\'d, how the checklist is going and who is training. New bars get a short set-up list here too.'},
    {go: 'home', el: '.bp-tabs', title: 'Five sections', text: 'The bar at the bottom holds everything: <b>Home</b>, <b>Team</b>, <b>Menu</b>, <b>Shift</b> and <b>More</b>. Tap one to see all its pages. Stock and prep are under Shift.'},
    {go: 'home', el: '.bp-find', title: 'Search from anywhere', text: 'Find any drink or any page. Try "allergens", "order" or an ingredient.'},
    {go: 's-team', el: '#v-section a[href="#team"]', title: 'Staff progress', text: 'How each bartender is doing on the house menu: quiz scores, drinks mastered and sign-offs. Invite staff and manage codes from here.'},
    {go: 's-team', el: '#v-section a[href="#starters"]', title: 'New starters', text: 'Follow each starter through their first week, tick off what you have watched them do, and sign the week off. You choose which drinks they learn.'},
    {go: 's-team', el: '#v-section a[href="#reports"]', title: 'Training reports', text: 'Who has signed off which drinks. Save a report as a PDF for audits or a new starter\'s file.'},
    {go: 's-team', el: '#v-section a[href="#courses-team"]', title: 'Course readiness', text: 'How close each bartender is to passing their course: mock exam scores, the mock practical and whether they are ready to book.'},
    {go: 's-team', el: '#v-section a[href="#notices"]', title: 'Announcements', text: 'Tell the team about a new spec or menu change. It appears under News in the bartender app, and you can see who has read it.'},
    {go: 's-menu', el: '#v-section a[href="#menu"]', title: 'Build the menu', text: 'Pick the drinks on your current menu and add your own venue specs. Every bartender sees the change as soon as they open the app.'},
    {go: 's-menu', el: '#v-section a[href="#tonight"]', title: "Tonight's menu", text: "What your staff see first: tonight's drinks, prices from Costing and specials. Tap <b>86</b> on a drink and every phone shows it as out."},
    {go: 's-menu', el: '#v-section a[href="#drinks"]', title: 'All drinks', text: 'Every spec your staff see, with search, filters, photos and the step-by-step coach.'},
    {go: 's-menu', el: '#v-section a[href="#zero"]', title: 'Alcohol-free', text: 'Suggested specs to make and taste. Mark each one as checked, put it on the menu, or make your own version.'},
    {go: 's-menu', el: '#v-section a[href="#costing"]', title: 'Costing', text: 'Enter what you pay for each bottle and see the cost of every serve, its GP at your price, and a suggested price.'},
    {go: 's-menu', el: '#v-section a[href="#gp"]', title: 'Menu GP', text: 'Your best and worst margin drinks against your GP target, with price suggestions.'},
    {go: 's-menu', el: '#v-section a[href="#allergens"]', title: 'Allergens and ABV', text: 'Answer guest questions and build your allergen matrix. Flags come from each spec\'s ingredients, and you can correct them.'},
    {go: 's-shift', el: '#v-section a[href="#prep"]', title: 'Prep and batching', text: 'Scale any spec into a batch, and get a prep list from the serves you expect.'},
    {go: 's-shift', el: '#v-section a[href="#stock"]', title: 'Order stock', text: 'Order sheets and a daily prep list built from your expected covers. Pars and counts save for next time.'},
    {go: 's-shift', el: '#v-section a[href="#shift"]', title: 'Shift sheet', text: 'Set tonight\'s specials, 86\'d items and notes. Your bartenders see the same sheet in their app.'},
    {go: 'shiftmode', el: '.sm-tabs', title: 'Shift mode', text: 'Full-screen, big-button view for service: specs in large type, batch and syrup maths, and the 86 list.'},
    {go: 's-shift', el: '#v-section a[href="#checklists"]', title: 'Checklists', text: 'Change the opening and closing jobs to match your bar. Staff tick them off, and you see the last seven days.'},
    {go: 's-shift', el: '#v-section a[href="#calls"]', title: 'Bar calls', text: 'The shouts behind the bar and what they mean. Calls marked ⚑ vary between bars, so agree how your team uses them.'},
    {go: 's-more', el: '#v-section a[href="#freepour"]', title: 'Free pour', text: 'Free pour lessons with the team playlists.'},
    {go: 's-team', el: '#v-section a[href="#feedback"]', title: 'Feedback and trial mode', text: 'Problems, wrong specs and ideas from your team. Switch on <b>Trial mode</b> for a test shift and every bartender gets a Feedback button.'},
    {go: 'settings', el: '#su-sync', title: 'Switch on team sync', text: 'In <b>More › Settings</b>: paste your Supabase details once and the app checks them and switches sync on. Staff join from your invite link.'},
    {go: 'settings', el: '#bp-look', title: 'Light or dark', text: 'Switch between light, dark and auto.'},
    {go: 'home', el: '.bp-help', title: 'Replay any time', text: 'That is everything. Tap this <b>?</b> whenever you want the tour again. It is in <b>More › Settings</b> too.'}
  ]
};

/* ---------- overlay ---------- */
const box = document.createElement('div');
box.className = 'bp-tour'; box.hidden = true;
box.innerHTML = `<div class="bp-tour-shade"></div><div class="bp-tour-ring" aria-hidden="true"></div>
<div class="bp-tour-card" role="dialog" aria-modal="true" aria-labelledby="bp-tour-t" tabindex="-1">
 <div class="bp-tour-top"><span class="bp-tour-n"></span><button type="button" class="bp-tour-x" aria-label="Close the tour">✕</button></div>
 <h3 id="bp-tour-t"></h3><p class="bp-tour-p"></p>
 <div class="bp-tour-dots" aria-hidden="true"></div>
 <div class="bp-tour-btns"><button type="button" class="btn alt bp-tour-back">Back</button><button type="button" class="btn bp-tour-next">Next</button></div>
</div>`;
document.body.appendChild(box);
const ring = box.querySelector('.bp-tour-ring'), card = box.querySelector('.bp-tour-card');

let steps = [], i = 0, from = null, target = null, token = 0;
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

const place = () => {
  if (box.hidden) return;
  const vw = innerWidth, vh = innerHeight, pad = 6, gap = 12;
  const r = target && target.getClientRects().length ? target.getBoundingClientRect() : null;
  box.classList.toggle('bp-tour-free', !r);
  const cw = Math.min(380, vw - 24), ch = card.offsetHeight;
  card.style.width = cw + 'px';
  if (!r) { card.style.left = (vw - cw) / 2 + 'px'; card.style.top = Math.max(12, (vh - ch) / 2) + 'px'; return; }
  const t = Math.max(4, r.top - pad), l = Math.max(4, r.left - pad);
  const w = Math.min(vw - 8, r.right + pad) - l, h = Math.min(vh - 4, r.bottom + pad) - t;
  Object.assign(ring.style, {top: t + 'px', left: l + 'px', width: w + 'px', height: h + 'px'});
  const below = t + h + gap, above = t - gap - ch;
  let top = (vh - below >= ch + 12) ? below : (above >= 12 ? above : Math.max(12, vh - ch - 12));
  if (r.top > vh / 2 && above >= 12) top = above;
  card.style.top = top + 'px';
  card.style.left = Math.min(vw - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2)) + 'px';
};

const show = async n => {
  const my = ++token;
  i = Math.max(0, Math.min(steps.length - 1, n));
  const s = steps[i];
  const go = typeof s.go === 'function' ? s.go() : s.go;
  if (go && location.hash.slice(1) !== go) { location.hash = go; await frame(); }
  if (my !== token) return;
  target = s.el ? [...document.querySelectorAll(s.el)].find(e => e.getClientRects().length) || null : null;
  if (target) {
    // Bring it into view, away from the header and the bottom bar.
    target.scrollIntoView({block: target.closest('header, .bp-tabs') ? 'nearest' : 'center', inline: 'center'});
    await frame();
    if (my !== token) return;
  }
  card.querySelector('.bp-tour-n').textContent = `${i + 1} of ${steps.length}`;
  card.querySelector('h3').textContent = s.title;
  card.querySelector('.bp-tour-p').innerHTML = s.text;
  card.querySelector('.bp-tour-dots').innerHTML = steps.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
  card.querySelector('.bp-tour-back').hidden = i === 0;
  card.querySelector('.bp-tour-next').textContent = i === 0 ? 'Start the tour' : i === steps.length - 1 ? 'Done' : 'Next';
  place();
  card.focus({preventScroll: true});
};

const start = () => {
  steps = STEPS[mode()];
  from = location.hash.slice(1) || null;
  box.hidden = false; root.classList.add('bp-touring');
  hideOffer();
  show(0);
};
const end = () => {
  if (box.hidden) return;
  token++;
  box.hidden = true; root.classList.remove('bp-touring');
  markSeen(mode());
  if (from && location.hash.slice(1) !== from) location.hash = from;
  help.focus({preventScroll: true});
};
const next = () => i >= steps.length - 1 ? end() : show(i + 1);
const back = () => show(i - 1);

box.addEventListener('click', e => {
  if (e.target.closest('.bp-tour-x')) end();
  else if (e.target.closest('.bp-tour-next')) next();
  else if (e.target.closest('.bp-tour-back')) back();
});
addEventListener('keydown', e => {
  if (box.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); end(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
  else if (e.key === 'Tab') { // keep focus inside the card
    const f = [...card.querySelectorAll('button:not([hidden])')];
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === card)) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});
// Swipe the card left or right to move on or back.
let sx = null, sy = 0;
card.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive: true});
card.addEventListener('touchend', e => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? next() : (i > 0 && back());
}, {passive: true});
addEventListener('resize', place);
addEventListener('scroll', place, {passive: true});

/* ---------- ways in: the ? button, Settings, and a first-visit offer ---------- */
const help = document.createElement('button');
help.type = 'button'; help.className = 'bp-help';
help.setAttribute('aria-label', 'Take the tour'); help.title = 'Take the tour';
help.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg>';
$('header .wrap').appendChild(help);
help.addEventListener('click', start);

// Settings: add a Tour panel each time shell.js draws the page.
const settingsSec = $('#v-settings');
const addPanel = () => {
  if (!settingsSec || settingsSec.querySelector('.bp-tour-panel')) return;
  const p = document.createElement('div');
  p.className = 'panel bp-tour-panel';
  p.innerHTML = `<h3>Tour</h3><p class="muted">A two-minute walk through every feature of ${mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play'}.</p><button type="button" class="btn" data-bptour>Take the tour</button>`;
  const pad = settingsSec.querySelector('.pad');
  if (pad) pad.insertBefore(p, pad.children[1] || null);
};
if (settingsSec) new MutationObserver(addPanel).observe(settingsSec, {childList: true});
document.addEventListener('click', e => { if (e.target.closest('[data-bptour]')) start(); });

// First visit: a small offer above the bottom bar, once per app on this phone.
const offer = document.createElement('div');
offer.className = 'bp-tour-offer'; offer.hidden = true; offer.setAttribute('role', 'region'); offer.setAttribute('aria-label', 'Tour');
document.body.appendChild(offer);
function hideOffer() { if (!offer.hidden) { offer.hidden = true; markSeen(mode()); } }
offer.addEventListener('click', e => {
  if (e.target.closest('[data-bptour]')) return; // handled above
  if (e.target.closest('.bp-tour-later')) { hideOffer(); flashTip(); }
});
const flashTip = () => { const t = $('#toast'); if (!t) return; t.textContent = 'Tap ? at the top whenever you want the tour'; t.hidden = false; clearTimeout(flashTip.t); flashTip.t = setTimeout(() => { t.hidden = true; }, 3200); };
const maybeOffer = () => {
  const m = mode();
  if (seen(m) || /[?&]notour\b/.test(location.search)) return;
  offer.innerHTML = `<p><b>New to ${m === 'manager' ? 'Bar Play Manager' : 'Bar Play'}?</b> Take a two-minute tour of everything it does.</p><div><button type="button" class="btn alt bp-tour-later">Not now</button><button type="button" class="btn" data-bptour>Take the tour</button></div>`;
  offer.hidden = false;
};
setTimeout(maybeOffer, 600);

// Anyone can open the tour with a link: …/index.html#tour or …/manager.html#tour.
const oRoute = X.route;
X.route = h => {
  if (h === 'tour') { setTimeout(() => { history.replaceState(null, '', '#home'); window.SC.route(); start(); }, 0); return oRoute('home'); }
  return oRoute(h);
};
if (location.hash === '#tour') window.SC.route();

window.BPTour = {start, end};
}
}
