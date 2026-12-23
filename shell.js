/* Bar Play shell: bottom-bar navigation, dark mode and the brand header.
   Loaded last, after app.js. It groups whatever tabs the other scripts put in the
   header <nav> into five sections, so new tabs need no change here: a tab this file
   does not know lands in More. Styles live in brand.css. */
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
  const bg = getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', bg));
};
const setTheme = t => {
  try { localStorage.setItem('bp-theme', t); } catch (e) {}
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  paintMeta(); drawThemeBtn(); if (cur === 'settings') settings();
};
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { paintMeta(); drawThemeBtn(); });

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
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'
};
const icon = (k, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
// The Bar Play mark: a Boston shaker, as on the Home Screen icons.
const MARK = `<svg class="bp-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--bp-mark-bg)"/><g transform="rotate(-12 16 17)" stroke="#1b0c10" stroke-width="1.6" stroke-linejoin="round"><path d="M11.5 5h9l-1 9.5h-7z" fill="#dff2f8"/><path d="M12.3 9.6h7.4l-.4 3.6h-6.6z" fill="#e0455c" stroke="none"/><path d="M10.3 14h11.4l-1.5 13.2q-4.2 1-8.4 0z" fill="#d9dfe4"/><path d="M13 15.6l.9 10.4" stroke="#fff" stroke-width="1.6"/></g><path d="M26 5.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#ffcf3a" stroke="#1b0c10" stroke-width=".8"/></svg>`;

/* ---------- sections ---------- */
// '*' marks where tabs nobody listed go.
const SECTIONS = {
  bar: [
    {id: 'specs', label: 'Specs', icon: 'glass', tabs: ['tonight', 'drinks', 'zero', 'techniques', 'guides', 'mybook', 'shelf']},
    {id: 'practice', label: 'Practice', icon: 'target', tabs: ['quiz', 'starter', 'drill', 'service', 'courses', 'practice', 'rush', 'training']},
    {id: 'pour', label: 'Pour', icon: 'jigger', tabs: ['freepour', 'pours']},
    {id: 'shift', label: 'Shift', icon: 'clip', tabs: ['shiftmode', 'shift', 'checklists', 'news', 'calls']},
    {id: 'more', label: 'More', icon: 'dots', tabs: ['profile', 'events', '*', 'report', 'settings']}
  ],
  manager: [
    {id: 'team', label: 'Team', icon: 'team', tabs: ['team', 'starters', 'reports', 'courses-team', 'notices', 'feedback']},
    {id: 'menu', label: 'Menu', icon: 'menu', tabs: ['menu', 'tonight', 'drinks', 'zero', 'costing', 'gp', 'allergens']},
    {id: 'stock', label: 'Stock', icon: 'box', tabs: ['prep', 'stock']},
    {id: 'shift', label: 'Shift', icon: 'clip', tabs: ['shiftmode', 'shift', 'checklists', 'calls']},
    {id: 'more', label: 'More', icon: 'dots', tabs: ['freepour', 'guides', '*', 'report', 'settings']}
  ]
};
// Views reached from inside another tab, given a tab of their own here when they exist.
const EXTRA = {bar: [['rush', 'Rush hour'], ['pours', 'Pour log']], manager: []};
const ALIAS = {drink: 'drinks'};
const mode = () => root.dataset.mode === 'manager' ? 'manager' : 'bar';
const secOf = (m, k) => { const S = SECTIONS[m]; return S.find(s => s.tabs.includes(k)) || S.find(s => s.tabs.includes('*')); };
const rank = (s, k) => { const i = s.tabs.indexOf(k); return i < 0 ? s.tabs.indexOf('*') : i; };
const last = {};
try { Object.assign(last, JSON.parse(sessionStorage.getItem('bp-last') || '{}')); } catch (e) {}

/* ---------- bottom bar ---------- */
const bar = document.createElement('nav');
bar.className = 'bp-tabs'; bar.setAttribute('aria-label', 'Main');
document.body.appendChild(bar);

const linkFor = k => $(`header nav a[data-v="${k}"]`);
const drawBar = here => {
  const m = mode();
  bar.innerHTML = SECTIONS[m].map(s => {
    const links = [...document.querySelectorAll('header nav a')].filter(a => a.dataset.sec === s.id);
    if (!links.length) return '';
    const go = s.id === here.id ? links[0].dataset.v : (last[m + s.id] && linkFor(last[m + s.id]) ? last[m + s.id] : links[0].dataset.v);
    return `<a href="#${go}" data-sec="${s.id}"${s.id === here.id ? ' aria-current="page"' : ''}><span class="bp-ic">${icon(s.icon)}</span><span>${s.label}</span></a>`;
  }).join('');
  dots();
};
// A dot on a section that holds something new (a News count or a drill due today).
const dots = () => {
  bar.querySelectorAll('a').forEach(b => {
    const due = [...document.querySelectorAll(`header nav a[data-sec="${b.dataset.sec}"]`)].some(a => a.classList.contains('cx-due') || /\(\d+\)/.test(a.textContent));
    b.classList.toggle('bp-dot', due);
  });
};

/* ---------- header: logo, theme button, sub-tabs of this section ---------- */
const brand = () => {
  const b = $('#brand'); if (!b) return;
  b.innerHTML = `${MARK}<span class="bp-word">Bar Play</span>${mode() === 'manager' ? '<small class="bp-tag">Manager</small>' : ''}`;
  b.setAttribute('aria-label', mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play');
};
const tbtn = document.createElement('button');
tbtn.type = 'button'; tbtn.className = 'bp-theme';
$('header .wrap').appendChild(tbtn);
function drawThemeBtn() {
  const t = getTheme(), name = {auto: 'Auto', light: 'Light', dark: 'Dark'}[t];
  tbtn.innerHTML = icon(t === 'auto' ? 'auto' : t === 'dark' ? 'moon' : 'sun', 22);
  tbtn.setAttribute('aria-label', `Theme: ${name}${t === 'auto' ? (dark() ? ', dark now' : ', light now') : ''}. Tap to change.`);
  tbtn.title = `Theme: ${name}`;
}
tbtn.addEventListener('click', () => { const t = getTheme(); setTheme(THEMES[(THEMES.indexOf(t) + 1) % 3]); flash(`Theme: ${{auto: 'Auto, follows your phone', light: 'Light', dark: 'Dark'}[getTheme()]}`); });
const flash = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { t.hidden = true; }, 2200); };

/* ---------- settings view ---------- */
const sec = document.createElement('section');
sec.id = 'v-settings'; sec.hidden = true;
$('main').appendChild(sec);
function settings() {
  const t = getTheme();
  sec.innerHTML = `<div class="hero"><div class="wrap"><h2>Settings</h2><p>How Bar Play looks on this phone.</p></div></div>
  <div class="wrap pad"><div class="panel"><h3>Appearance</h3><p class="muted">Dark is easier on the eyes in a dim bar and saves battery on most iPhones. Auto follows your phone's setting.</p>
  <div class="bp-seg" role="radiogroup" aria-label="Theme">${THEMES.map(k => `<button type="button" role="radio" aria-checked="${k === t}" data-bptheme="${k}">${icon(k === 'auto' ? 'auto' : k === 'dark' ? 'moon' : 'sun', 20)}<span>${{auto: 'Auto', light: 'Light', dark: 'Dark'}[k]}</span></button>`).join('')}</div></div>
  ${(window.BP_SETTINGS || []).map(f => { try { return f(mode()); } catch (e) { console.warn(e); return ''; } }).join('')}
  <div class="panel"><h3>About</h3><p>${mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play'}. Specs, practice and shift tools for the bar team.</p><p><a href="brand.html">See the Bar Play brand kit</a></p></div></div>`;
}
sec.addEventListener('click', e => { const b = e.target.closest('[data-bptheme]'); if (b) setTheme(b.dataset.bptheme); });

/* ---------- wrap routing and nav ---------- */
let cur = null;
const oRoute = X.route, oNav = X.nav;
X.route = h => {
  if (h === 'settings') { cur = 'settings'; settings(); return 'settings'; }
  cur = null; return oRoute(h);
};
X.nav = v => {
  oNav(v);
  const m = mode(), nav = $('header nav');
  for (const [k, l] of EXTRA[m]) if (document.getElementById('v-' + k) && !linkFor(k)) { const a = document.createElement('a'); a.href = '#' + k; a.dataset.v = k; a.textContent = l; nav.appendChild(a); }
  if (!linkFor('settings')) { const a = document.createElement('a'); a.href = '#settings'; a.dataset.v = 'settings'; a.textContent = 'Settings'; nav.appendChild(a); }
  const shown = ALIAS[v] || v, here = secOf(m, shown);
  const links = [...nav.querySelectorAll('a')];
  links.forEach(a => { const s = secOf(m, a.dataset.v); a.dataset.sec = s.id; a.dataset.rank = rank(s, a.dataset.v); a.hidden = s.id !== here.id; });
  links.filter(a => !a.hidden).sort((a, b) => a.dataset.rank - b.dataset.rank).forEach(a => nav.appendChild(a));
  nav.classList.toggle('bp-one', links.filter(a => !a.hidden).length < 2);
  nav.setAttribute('aria-label', here.label);
  sec.hidden = v !== 'settings';
  if (linkFor(shown)) { last[m + here.id] = shown; try { sessionStorage.setItem('bp-last', JSON.stringify(last)); } catch (e) {} }
  root.dataset.section = here.id;
  brand(); drawBar(here);
  // app.js marks every 'nav a' after this runs, the bottom bar's too, so mark it again after.
  queueMicrotask(() => bar.querySelectorAll('a').forEach(a => { if (a.dataset.sec === here.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }));
};
new MutationObserver(dots).observe($('header nav'), {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class']});

drawThemeBtn(); paintMeta();
SC.route();
}
}
