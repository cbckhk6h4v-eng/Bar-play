/* Bar Play shell: bottom-bar navigation, dark mode and the brand header.
   Loaded last, after app.js. It groups whatever tabs the other scripts put in the
   header <nav> into five sections, each with its own page of links (#s-specs and so on).
   A tab this file does not know lands in More; give it a name and an icon in PAGES. Styles live in brand.css. */
{
const X = window.SCX, SC = window.SC;
if (X && SC) {
const $ = s => document.querySelector(s);
const root = document.documentElement;

/* ---------- theme: auto (follows the phone), light or dark ---------- */
const THEMES = ['auto', 'light', 'dark'];
const getTheme = () => { try { const t = localStorage.getItem('bp-theme'); return THEMES.includes(t) ? t : 'auto'; } catch (e) { return 'auto'; } };
const dark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
const paintMeta = () => {
  // The strip behind the phone's clock matches whatever is at the top of the page.
  const bg = root.classList.contains('bp-shiftmode') ? '#0d0708' : root.dataset.mode === 'manager' ? (dark() ? '#0d0507' : '#2b0a12') : getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', bg));
};
const setTheme = t => {
  try { localStorage.setItem('bp-theme', t); } catch (e) {}
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  paintMeta(); if (cur === 'settings') settings();
};
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', paintMeta);

/* ---------- icons (24px, drawn with currentColor) ---------- */
const I = {
  glass: '<path d="M4 4h16l-8 9z"/><path d="M12 13v7M8 20h8"/><path d="M15.5 4l2-2"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  jigger: '<path d="M6 3h12l-4.5 8.5h-3z"/><path d="M10.5 11.5h3L18 21H6z"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  dots: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><path d="M15.5 4.9a3.2 3.2 0 0 1 0 6.2M17.5 14.3c2 .8 3.5 2.8 3.5 5.7"/>',
  menu: '<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z"/><path d="M5 18a3 3 0 0 1 3-3h11M9 7h6M9 10.5h4"/>',
  box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  home: '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12.2l2.8 2.8L16.2 9.5"/>',
  leaf: '<path d="M5 19C4 10 10 4.5 20 4c.5 10-5 16-13 14"/><path d="M4 21c2-5 5.5-8.5 10-11"/>',
  play: '<circle cx="12" cy="12" r="8.5"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>',
  shaker: '<path d="M7 9h10l-1.5 12h-7zM8.5 9l1-4h5l1 4M10.5 5V3h3v2"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
  bottle: '<path d="M10 2.5h4V8l2.5 3v10.5h-9V11L10 8z"/><path d="M7.5 14h9"/>',
  path: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>',
  flame: '<path d="M12 3c1 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-4 2.5-5 .5 1.5 1 2 2 2.5C11 9 10.5 6 12 3z"/>',
  chat: '<path d="M4 5h16v11h-9l-4.5 4v-4H4z"/>',
  cap: '<path d="M12 5L2.5 9.5 12 14l9.5-4.5z"/><path d="M6.5 11.5V16c3 2.5 8 2.5 11 0v-4.5M21.5 9.5V15"/>',
  clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  ticket: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  music: '<circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/><path d="M9.5 18V6l10-2v12"/>',
  chart: '<path d="M4 20h16M7 20v-7M12 20V6M17 20v-10"/>',
  news: '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18 9.5a4 4 0 0 1 0 5M8 14l1 5.5h2.5l-1-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-4 3-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
  cal: '<rect x="4" y="5" width="16" height="15.5" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  flag: '<path d="M5 21V4h13l-2.5 4.5L18 13H5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M5.600 18.400l2.200-2.200M16.200 7.800l2.200-2.200"/>',
  pound: '<path d="M16.5 7.5A3.700 3.700 0 0 0 9.5 9c0 3 1 5-1.5 10h9.5M7.5 13h6.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 5-3.5 8-7.5 9.5-4-1.5-7.5-4.5-7.5-9.5V6z"/><path d="M12 8.5v4M12 15.5v.1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'
};
const icon = (k, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
// The Bar Play mark: a Boston shaker, as on the Home Screen icons.
const MARK = `<svg class="bp-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--bp-mark-bg)"/><g transform="rotate(-12 16 17)" stroke="#1b0c10" stroke-width="1.6" stroke-linejoin="round"><path d="M12.5 5h7l1 9.5h-9z" fill="#dff2f8"/><path d="M12.7 9.6h6.6l.5 4.4h-7.6z" fill="#e0455c" stroke="none"/><path d="M10.3 14h11.4l-1.5 13.2q-4.2 1-8.4 0z" fill="#d9dfe4"/><path d="M13 15.6l.9 10.4" stroke="#fff" stroke-width="1.6"/></g><path d="M26 5.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#ffcf3a" stroke="#1b0c10" stroke-width=".8"/></svg>`;

/* ---------- sections ---------- */
// groups: [heading, [tabs]]. The first group shows as big tiles, the rest as rows.
// '*' marks where tabs nobody listed go.
const SECTIONS = {
  bar: [
    {id: 'home', label: 'Home', icon: 'home', groups: [['', ['home']]]},
    {id: 'specs', label: 'Specs', icon: 'glass', groups: [['', ['tonight', 'drinks']], ['How to make them', ['techniques']], ['More drinks', ['zero', 'mybook', 'shelf']]]},
    {id: 'practice', label: 'Practice', icon: 'target', groups: [['', ['drill', 'quiz']], ['Against the clock', ['practice', 'rush']], ['Free pouring', ['freepour', 'pours']], ['Learn the job', ['training', 'service', 'courses']]]},
    {id: 'shift', label: 'Shift', icon: 'clip', groups: [['', ['shiftmode', 'checklists']], ['Before doors', ['shift', 'news', 'calls']]]},
    {id: 'more', label: 'More', icon: 'dots', groups: [['', ['profile', 'events']], ['App', ['*', 'report', 'settings']]]}
  ],
  manager: [
    {id: 'home', label: 'Home', icon: 'home', groups: [['', ['home']]]},
    {id: 'team', label: 'Team', icon: 'team', groups: [['', ['team', 'notices']], ['Training', ['starters', 'reports', 'courses-team']], ['From your staff', ['feedback']]]},
    {id: 'menu', label: 'Menu', icon: 'menu', groups: [['', ['menu', 'tonight']], ['Prices and margins', ['costing', 'gp']], ['Drinks', ['drinks', 'zero', 'allergens']]]},
    {id: 'shift', label: 'Shift', icon: 'clip', groups: [['', ['shiftmode', 'checklists']], ['Before doors', ['shift', 'calls']], ['Stock and prep', ['stock', 'prep']]]},
    {id: 'more', label: 'More', icon: 'dots', groups: [['', ['techniques', 'freepour']], ['App', ['*', 'report', 'settings']]]}
  ]
};
for (const m of Object.values(SECTIONS)) for (const s of m) s.tabs = s.groups.flatMap(g => g[1]);
// Every page: [name, what it is for, icon, extra words for search]. A page with no entry uses its tab's own name.
const PAGES = {
  tonight: ["Tonight's menu", "What's on, prices and what's 86'd", 'menu', '86 out of stock specials'],
  drinks: ['All drinks', 'Every spec, with photos', 'glass', 'cocktails recipes spec book classics allergens allergies abv units'],
  techniques: ['Techniques', 'Animated steps and what good looks like', 'play', 'guides shake stir build muddle blend layer strain garnish how to'],
  zero: ['Alcohol-free', 'Proper drinks for guests not drinking', 'leaf', 'mocktails non alcoholic zero'],
  mybook: ['My specs', 'Your own recipes and tweaks', 'book', 'recipe book'],
  shelf: ['What can I make?', 'Tick your bottles, see your drinks', 'bottle', 'shelf ingredients'],
  drill: ['Daily drill', 'Five minutes to keep the menu fresh', 'flame', 'streak revise'],
  quiz: ['Spec quiz', 'Ingredients, glass, ice and method', 'target', 'test flashcards'],
  practice: ['Speed round', 'As many as you can in 60 seconds', 'clock', 'practice timed'],
  rush: ['Rush hour', 'Tickets keep coming, like a Friday', 'ticket', 'game ticket rush'],
  freepour: ['Free pour lessons', 'Count to the beat, no jigger', 'music', 'spotify playlist cocktail bar music'],
  pours: ['Pour log', 'See how close your pours land', 'jigger', 'accuracy'],
  starter: ['Your first week', 'Five shifts, one step at a time', 'path', ''],
  training: ['Training path', 'Your first week, then signed off', 'path', 'certificate first week new starter onboarding'],
  service: ['Service skills', 'Upselling, recommending, complaints', 'chat', 'guests customers'],
  courses: ['Courses', 'Personal licence, City & Guilds, Spirits', 'cap', 'aplh exam mock qualification'],
  shiftmode: ['Shift mode', 'Big buttons for service', 'bolt', 'batch syrup wet hands'],
  checklists: ['Checklists', 'Opening and closing jobs', 'check', 'open close'],
  shift: ['Shift sheet', "Tonight's specials, 86 list and prep", 'clip', 'cheat sheet notes'],
  news: ['News', 'Changes from your manager', 'news', 'announcements'],
  calls: ['Bar calls', 'What the shouts mean', 'chat', '86 behind service words codes 81 95 100 200 600 700'],
  profile: ['My profile', 'Your bar CV and badges', 'user', 'cv job'],
  events: ['Event planner', 'Batches, shopping list and a quote', 'cal', 'party private gig'],
  report: ['Report a problem', 'A wrong spec, a bug or an idea', 'flag', 'feedback'],
  settings: ['Settings', 'Dark mode, install, team sync, tour', 'gear', 'theme light offline home screen'],
  team: ['Staff progress', 'Scores, weak drinks and sign-off', 'team', 'team quiz results'],
  notices: ['Announcements', 'Post news and see who has read it', 'news', 'message'],
  starters: ['New starters', 'First-week progress and sign-off', 'path', 'onboarding'],
  reports: ['Training reports', 'Who knows what, ready to print', 'clip', 'pdf export audit'],
  'courses-team': ['Course readiness', 'Who is ready to book an exam', 'cap', 'aplh licence'],
  feedback: ['Staff feedback', 'Problems and ideas, and trial mode', 'flag', 'reports'],
  menu: ['Build the menu', 'Pick drinks, add your own specs', 'book', 'venue spec edit'],
  costing: ['Costing', 'Bottle prices and cost per serve', 'pound', 'wholesaler price gp'],
  gp: ['Menu GP', 'Best and worst margins', 'chart', 'profit'],
  allergens: ['Allergens and ABV', 'Answer a guest, build your matrix', 'shield', 'nuts egg milk units'],
  stock: ['Order stock', 'Pars, counts and an order sheet', 'box', 'stock pars'],
  prep: ['Prep and batching', 'Scale a spec, plan the prep', 'jigger', 'batch']
};
const page = k => PAGES[k] || [linkFor(k)?.textContent || k, '', 'dots'];
// Views reached from inside another tab, given a tab of their own here when they exist.
const EXTRA = {bar: [['rush', 'Rush hour'], ['pours', 'Pour log']], manager: []};
const ALIAS = {drink: 'drinks', guides: 'techniques', starter: 'training'};
// Pages reached from another page, so they get no tab or search result of their own.
const INSIDE = ['starter', 'pickmenu'];
const OTHER = {bar: 'Home', manager: 'Home', guides: 'Techniques', starter: 'Your first week', pickmenu: 'Pick your menu', tour: 'Home'};
const PREFIX = [['guide-', 'Guide'], ['tech-', 'Techniques'], ['quiz', 'Spec quiz'], ['menu', 'Build the menu'], ['mybook', 'My specs'], ['tweak-', 'My specs'], ['course', 'Courses']];
const mode = () => root.dataset.mode === 'manager' ? 'manager' : 'bar';
const secOf = (m, k) => { const S = SECTIONS[m]; return S.find(s => s.tabs.includes(k)) || S.find(s => s.tabs.includes('*')); };
const rank = (s, k) => { const i = s.tabs.indexOf(k); return i < 0 ? s.tabs.indexOf('*') : i; };

/* ---------- bottom bar ---------- */
const bar = document.createElement('nav');
bar.className = 'bp-tabs'; bar.setAttribute('aria-label', 'Main');
document.body.appendChild(bar);

// A section's own page. Home is a page already; the rest list what is in them (#s-specs).
const hub = s => s.id === 'home' ? 'home' : 's-' + s.id;
const linkFor = k => $(`header nav a[data-v="${k}"]`);
const drawBar = here => {
  const m = mode();
  bar.innerHTML = SECTIONS[m].map(s => {
    const links = [...document.querySelectorAll('header nav a')].filter(a => a.dataset.sec === s.id);
    if (!links.length) return '';
    return `<a href="#${hub(s)}" data-sec="${s.id}"${s.id === here.id ? ' aria-current="page"' : ''}><span class="bp-ic">${icon(s.icon)}</span><span>${s.label}</span></a>`;
  }).join('');
  dots();
};
// A dot on a section that holds something new (a News count or a drill due today).
const dots = () => {
  bar.querySelectorAll('a').forEach(b => {
    const due = b.dataset.sec !== 'home' && [...document.querySelectorAll(`header nav a[data-sec="${b.dataset.sec}"]`)].some(a => a.classList.contains('cx-due') || /\(\d+\)/.test(a.textContent));
    b.classList.toggle('bp-dot', due);
  });
};

/* ---------- header: logo, back link, search; sub-tabs on wide screens ---------- */
const brand = () => {
  const b = $('#brand'); if (!b) return;
  b.innerHTML = `${MARK}<span class="bp-word">Bar Play</span>${mode() === 'manager' ? '<small class="bp-tag">Manager</small>' : ''}`;
  b.setAttribute('aria-label', mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play');
};
const BACK = {
  ios: '<svg viewBox="0 0 12 20" width="12" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>',
  android: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11.5 5L4.500 12l7 7"/></svg>'
};
// Back link: shown on every page except Home and the section pages.
const backLink = document.createElement('a');
backLink.className = 'bp-back'; backLink.hidden = true;
$('header .wrap').prepend(backLink);
const sbtn = document.createElement('button');
sbtn.type = 'button'; sbtn.className = 'bp-find'; sbtn.dataset.bpsearch = '';
sbtn.setAttribute('aria-label', 'Search drinks and pages'); sbtn.title = 'Search';
sbtn.innerHTML = icon('search', 22);
$('header .wrap').appendChild(sbtn);

/* ---------- settings view ---------- */
const sec = document.createElement('section');
sec.id = 'v-settings'; sec.hidden = true;
$('main').appendChild(sec);
function settings() {
  const t = getTheme();
  sec.innerHTML = `<div class="hero"><div class="wrap"><h2>Settings</h2><p>Light or dark, installing the app and your team.</p></div></div>
  <div class="wrap pad"><div class="panel" id="bp-look"><h3>Appearance</h3><p class="muted">Dark is easier on the eyes in a dim bar and saves battery on most iPhones. Auto follows your phone's setting.</p>
  <div class="bp-seg" role="radiogroup" aria-label="Theme">${THEMES.map(k => `<button type="button" role="radio" aria-checked="${k === t}" data-bptheme="${k}">${icon(k === 'auto' ? 'auto' : k === 'dark' ? 'moon' : 'sun', 20)}<span>${{auto: 'Auto', light: 'Light', dark: 'Dark'}[k]}</span></button>`).join('')}</div></div>
  ${(window.BP_SETTINGS || []).map(f => { try { return f(mode()); } catch (e) { console.warn(e); return ''; } }).join('')}
  <div class="panel"><h3>About</h3><p>${mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play'}. Specs, practice and shift tools for the bar team.</p><p><a class="bp-solo" href="brand.html">See the Bar Play brand kit</a></p></div></div>`;
}
sec.addEventListener('click', e => { const b = e.target.closest('[data-bptheme]'); if (b) setTheme(b.dataset.bptheme); });

/* ---------- section pages: everything in a section, by name, with no sideways scrolling ---------- */
const hubSec = document.createElement('section');
hubSec.id = 'v-section'; hubSec.hidden = true;
$('main').appendChild(hubSec);
const badgeOf = k => { const a = linkFor(k), n = a && /\((\d+)\)/.exec(a.textContent); return n ? n[1] : a?.classList.contains('cx-due') ? 'Due' : ''; };
const drawHub = s => {
  const has = new Set([...document.querySelectorAll(`header nav a[data-sec="${s.id}"]`)].map(a => a.dataset.v));
  const listed = new Set(s.tabs), stray = [...has].filter(k => !listed.has(k));
  const badge = k => { const b = badgeOf(k); return b ? `<span class="hb-badge">${b}</span>` : ''; };
  const tile = (k, i) => { const [l, d, ic] = page(k); return `<a class="hb-tile${i || s.id === 'more' ? '' : ' first'}" href="#${k}"><span class="hb-ic">${icon(ic, 26)}</span>${badge(k)}<b>${l}</b><small>${d}</small></a>`; };
  const row = k => { const [l, d, ic] = page(k); return `<a class="hb-row" href="#${k}"><span class="hb-ic">${icon(ic, 22)}</span><span class="hb-tx"><b>${l}</b><small>${d}</small></span>${badge(k)}<span class="hb-go" aria-hidden="true">›</span></a>`; };
  hubSec.innerHTML = `<div class="wrap hb"><h2>${s.label}</h2>${s.groups.map(([h, ks], i) => {
    const l = ks.flatMap(k => k === '*' ? stray : has.has(k) ? [k] : []);
    if (!l.length) return '';
    return i ? `<h3>${h}</h3><div class="hb-list">${l.map(row).join('')}</div>` : `<div class="hb-tiles">${l.map(tile).join('')}</div>`;
  }).join('')}</div>`;
};

/* ---------- wrap routing and nav ---------- */
let cur = null, hubOpen = null, here = null, hash = null;
/* The Back link and the phone's own Back (button or swipe) are the same step. Each entry in the phone's history
   carries its number and the page it was opened from: {bp, from}. */
let at = 0;       // where we are in that history
const pos = [];   // how far down each entry was, so Back returns to the same place
const came = [];  // the page each entry was opened from
let swap = false; // the next page takes this one's place in the history
const tops = h => h === 'home' || h.startsWith('s-');
try { history.scrollRestoration = 'manual'; } catch (e) {}
addEventListener('scroll', () => { if (location.hash.slice(1) === hash) pos[at] = scrollY; }, {passive: true});

const oRoute = X.route, oNav = X.nav;
X.route = h => {
  cur = null; hubOpen = null;
  if (h === 'settings') { cur = 'settings'; settings(); return 'settings'; }
  if (h.startsWith('s-')) { hubOpen = SECTIONS[mode()].find(s => hub(s) === h) || null; if (hubOpen) return 'section'; }
  return oRoute(h);
};
const nameOf = h => {
  const d = SC.byId[h]; if (d) return d.name;
  if (h.startsWith('s-')) return SECTIONS[mode()].find(s => hub(s) === h)?.label || 'Home';
  return h === 'home' ? 'Home' : PAGES[h]?.[0] || OTHER[h] || PREFIX.find(([p]) => h.startsWith(p))?.[1] || 'Home';
};
// Works out where Back goes and whether this visit is a step back.
const follow = v => {
  const h = location.hash.slice(1) || 'drinks', first = hash === null, moved = h !== hash;
  let up = 0;
  if (moved) {
    const st = history.state, was = hash;
    hash = h;
    if (Number.isInteger(st?.bp)) { at = st.bp; came[at] = st.from; up = pos[at] || 0; } // the phone's Back or Forward, or a reload
    else if (!first && !swap && at > 0 && came[at] === h) { at--; up = pos[at] || 0; history.go(-2); } // a link to the page just behind: step back to it
    else { if (!first && !swap) { at++; came[at] = was; } pos[at] = 0; history.replaceState({bp: at, from: came[at]}, ''); }
    swap = false;
  }
  const own = ALIAS[v] || v, to = came[at] || (own !== h ? own : hub(secOf(mode(), own)));
  backLink.hidden = tops(h);
  backLink.href = '#' + to;
  backLink.innerHTML = `${BACK[root.dataset.os === 'android' ? 'android' : 'ios']}<span class="bp-bt"></span><span class="bp-ttl" aria-hidden="true"></span>`;
  backLink.querySelector('.bp-bt').textContent = nameOf(to);
  backLink.setAttribute('aria-label', 'Back to ' + nameOf(to));
  root.classList.toggle('bp-sub', !tops(h));
  watchTitle(); paintMeta();
  if (!moved) return;
  const name = heading()?.textContent.trim() || nameOf(h), app = mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play';
  document.title = h === 'home' ? app : `${name} · ${app}`;
  // app.js scrolls every page to the top once this returns, so go back down after it.
  if (up) setTimeout(() => scrollTo(0, up), 0);
  // Screen readers start each page at its heading. A page that has put the cursor in a field keeps it there.
  if (!first) setTimeout(() => {
    const t = heading(), on = document.activeElement;
    if (!t || document.querySelector('.bp-tour:not([hidden]),dialog[open]') || on?.closest('main') && on.matches('input,textarea,select')) return;
    t.tabIndex = -1; t.focus({preventScroll: true});
  }, 0);
};
backLink.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if (at > 0 && came[at]) history.back();
  else { swap = true; location.replace(backLink.getAttribute('href')); }
});

// The page's name moves into the header once its heading has scrolled away.
const heading = () => document.querySelector('main>section:not([hidden]) h2');
const titleWatch = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  const e = es[es.length - 1], gone = !e.isIntersecting && e.boundingClientRect.top < 80;
  const t = backLink.querySelector('.bp-ttl'); if (t) t.textContent = e.target.textContent;
  root.classList.toggle('bp-scrolled', gone && !backLink.hidden);
}, {rootMargin: '-56px 0px 0px'}) : null;
let watching = null;
const watchTitle = () => {
  const t = heading();
  if (t === watching && t?.isConnected) return;
  titleWatch?.disconnect(); root.classList.remove('bp-scrolled'); watching = t;
  if (t) titleWatch?.observe(t);
};
// Pages redraw themselves as they are used, which replaces the heading.
new MutationObserver(() => { if (watching && !watching.isConnected) watchTitle(); }).observe($('main'), {childList: true, subtree: true});
X.nav = v => {
  oNav(v);
  const m = mode(), nav = $('header nav');
  for (const [k, l] of EXTRA[m]) if (document.getElementById('v-' + k) && !linkFor(k)) { const a = document.createElement('a'); a.href = '#' + k; a.dataset.v = k; a.textContent = l; nav.appendChild(a); }
  if (!linkFor('settings')) { const a = document.createElement('a'); a.href = '#settings'; a.dataset.v = 'settings'; nav.appendChild(a); }
  INSIDE.forEach(k => linkFor(k)?.remove());
  const shown = ALIAS[v] || v;
  here = hubOpen || secOf(m, shown);
  const links = [...nav.querySelectorAll('a')];
  links.forEach(a => {
    const k = a.dataset.v, s = secOf(m, k), n = /\(\d+\)$/.exec(a.textContent);
    if (PAGES[k]) a.textContent = PAGES[k][0] + (n ? ' ' + n[0] : '');
    a.dataset.sec = s.id; a.dataset.rank = rank(s, k); a.hidden = s.id !== here.id;
  });
  links.filter(a => !a.hidden).sort((a, b) => a.dataset.rank - b.dataset.rank).forEach(a => nav.appendChild(a));
  nav.classList.toggle('bp-one', links.filter(a => !a.hidden).length < 2);
  nav.setAttribute('aria-label', here.label);
  sec.hidden = v !== 'settings';
  hubSec.hidden = v !== 'section';
  if (hubOpen) drawHub(hubOpen);
  root.dataset.section = here.id;
  brand(); drawBar(here); follow(v);
  // app.js marks every 'nav a' after this runs, the bottom bar's too, so mark it again after.
  queueMicrotask(() => bar.querySelectorAll('a').forEach(a => { if (a.dataset.sec === here.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }));
};
new MutationObserver(dots).observe($('header nav'), {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class']});

// For home.js: every page in this app that search can open.
window.BPNav = {icon, pages: () => SECTIONS[mode()].flatMap(s => { const all = [...document.querySelectorAll(`header nav a[data-sec="${s.id}"]`)].map(a => a.dataset.v); return all.sort((a, b) => rank(s, a) - rank(s, b)); }).filter(k => k !== 'home').map(k => { const [label, desc, ic, words] = page(k); return {k, label, desc, icon: ic, words}; })};

paintMeta();
SC.route();
}
}
