/* Technique guides: drawn, animated step-by-step guides for each technique
   (shaking, stirring, building, layering, muddling and garnishing), until real
   video clips are filmed. #guides lists them, #guide-<id> plays one.
   Linked from each technique card, each drink page and shift mode.
   All drawings are SVG, animated with CSS in extras.css (paused when the phone
   asks for reduced motion). Loaded after coach.js, before app.js. */
{
const X = window.SCX;
if (X) {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const head = (t, p) => `<div class="hero"><div class="wrap"><h2>${t}</h2><p>${p}</p></div></div>`;

/* ---------- drawing parts (viewBox 0 0 200 160) ---------- */
const INK = 'stroke="#1b0c10" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const ice = (x, y, s = 14, c = '') => `<rect class="${c}" x="${x}" y="${y}" width="${s}" height="${s}" rx="3" fill="#dff2f8" ${INK} stroke-width="1.5"/>`;
const tin = (x, y, h = 70, liquid = '', c = '') => `<g class="${c}"><path d="M${x - 24} ${y}h48l-6 ${h}h-36z" fill="#d9dfe4" ${INK}/>${liquid}<path d="M${x - 14} ${y + 6}l3 ${h - 14}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`;
const smallTin = (x, y, c = '') => `<g class="${c}"><path d="M${x - 18} ${y}h36l-5 44h-26z" fill="#dff2f8" ${INK}/></g>`;
const coupe = (x, y, fill = '', c = '') => `<g class="${c}"><path d="M${x - 30} ${y}q30 34 60 0z" fill="#ffffff" fill-opacity=".5" ${INK}/>${fill}<path d="M${x} ${y + 17}v34M${x - 18} ${y + 52}h36" ${INK} fill="none"/></g>`;
const rocks = (x, y, c = '') => `<path class="${c}" d="M${x - 28} ${y}h56l-4 50h-48z" fill="#ffffff" fill-opacity=".45" ${INK}/>`;
const highball = (x, y, c = '') => `<path class="${c}" d="M${x - 22} ${y}h44l-3 84h-38z" fill="#ffffff" fill-opacity=".45" ${INK}/>`;
const mixGlass = (x, y) => `<path d="M${x - 28} ${y}h56l-4 70q-24 6-48 0z" fill="#ffffff" fill-opacity=".45" ${INK}/><path d="M${x - 28} ${y}l-6-4" ${INK}/>`;
const shot = (x, y) => `<path d="M${x - 16} ${y}h32l-4 44h-24z" fill="#ffffff" fill-opacity=".4" ${INK}/>`;
const bottle = (x, y, col = '#7a3b1d', c = '') => `<g class="${c}"><path d="M${x - 9} ${y}h18v18l10 12v56h-38v-56l10-12z" fill="${col}" ${INK}/><rect x="${x - 15}" y="${y + 44}" width="30" height="22" rx="2" fill="#f6ecee" ${INK} stroke-width="1.5"/></g>`;
const jigger = (x, y, c = '') => `<g class="${c}"><path d="M${x - 14} ${y}h28l-11 18h-6z" fill="#d9dfe4" ${INK}/><path d="M${x - 3} ${y + 18}h6l11 20h-28z" fill="#d9dfe4" ${INK}/></g>`;
const spoon = (x, y, len = 110, c = '') => `<g class="${c}"><path d="M${x} ${y}v${len}" stroke="#8b949c" stroke-width="3.5" stroke-linecap="round"/><path d="M${x} ${y}v${len}" stroke="#d9dfe4" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="3 3"/><ellipse cx="${x}" cy="${y + len + 4}" rx="5" ry="7" fill="#d9dfe4" ${INK} stroke-width="1.5"/></g>`;
const liquidRect = (x, y, w, h, col, c = 'g-fill') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}" opacity=".85"/>`;
const stream = (d, col = '#e9a23b', c = 'g-stream') => `<path class="${c}" d="${d}" stroke="${col}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const lime = (x, y, c = '') => `<g class="${c}"><path d="M${x - 12} ${y}a12 12 0 0 0 24 0z" fill="#9bd45a" ${INK} stroke-width="1.5"/><path d="M${x - 7} ${y + 1}a7 7 0 0 0 14 0z" fill="#d8f2a8"/></g>`;
const svg = (inner, label) => `<svg class="gd-svg" viewBox="0 0 200 160" role="img" aria-label="${esc(label)}">${inner}</svg>`;
const floor = '<path d="M10 150h180" stroke="#c9d1d8" stroke-width="2" stroke-linecap="round"/>';
const frost = (x, y) => `<g class="g-frost">${[0, 1, 2, 3].map(i => `<circle cx="${x + i * 9}" cy="${y + (i % 2) * 8}" r="1.8" fill="#bfe6f2"/>`).join('')}</g>`;

/* ---------- scenes ---------- */
const SCENES = {
  chill: () => floor + coupe(100, 70, `<g class="g-drop">${ice(86, 66, 10)}${ice(100, 64, 10)}</g>`) + `<g class="g-twinkle">${frost(60, 60)}${frost(118, 52)}</g>`,
  measure: (col = '#e9a23b') => floor + tin(126, 70, 78, liquidRect(106, 120, 40, 26, col)) + jigger(70, 34, 'g-tilt') + stream('M86 52q20 6 32 40', col),
  iceTin: () => floor + tin(100, 66, 82, liquidRect(80, 124, 40, 22, '#e9a23b', '')) + `<g class="g-drop">${ice(84, 104)}${ice(102, 108)}${ice(92, 86)}</g>`,
  seal: () => floor + tin(100, 76, 72) + `<g class="g-seal">${smallTin(100, 40)}</g>` + '<path class="g-tap" d="M150 58l12-6M150 66h14" stroke="#ffcf3a" stroke-width="3" stroke-linecap="round"/>',
  shake: (noIce) => `<g class="g-shake"><g transform="rotate(-70 100 80)">${smallTin(100, 36)}${tin(100, 70, 62)}</g></g>` + (noIce ? '<text x="100" y="150" text-anchor="middle" class="gd-tag">no ice</text>' : `<g class="g-twinkle">${frost(140, 110)}${frost(40, 40)}</g>`),
  strain: () => floor + rocks(70, 98, '') + `<g>${ice(52, 120, 12)}${ice(70, 124, 12)}</g>` + liquidRect(46, 126, 48, 20, '#e9a23b') + `<g transform="rotate(-50 140 60)">${tin(140, 30, 70)}<path d="M114 30h52" stroke="#8b949c" stroke-width="4"/><path d="M118 34q4 4 8 0q4 4 8 0q4 4 8 0q4 4 8 0q4 4 8 0" stroke="#8b949c" stroke-width="1.5" fill="none"/></g>` + stream('M106 70q-14 20-30 48'),
  fine: () => floor + coupe(66, 92, '<path class="g-fill" d="M42 96q24 22 48 0z" fill="#f0b6c0" opacity=".9"/>') + `<g transform="rotate(-50 150 54)">${tin(150, 24, 70)}<path d="M124 24h52" stroke="#8b949c" stroke-width="4"/></g>` + '<path d="M52 62h28l-14 18z" fill="#d9dfe4" stroke="#1b0c10" stroke-width="1.5"/><path d="M80 62h22" stroke="#1b0c10" stroke-width="2.5" stroke-linecap="round"/>' + stream('M118 62q-20 2-44 4', '#f0b6c0') + stream('M66 82v12', '#f0b6c0'),
  stirIce: () => floor + mixGlass(100, 70) + `<g class="g-drop">${ice(80, 112)}${ice(98, 116)}${ice(108, 96)}${ice(86, 92)}</g>`,
  stir: () => floor + mixGlass(100, 70) + liquidRect(76, 104, 48, 36, '#c06a2b', '') + `<g>${ice(80, 96)}${ice(98, 90)}${ice(110, 104)}${ice(86, 114)}</g>` + spoon(100, 10, 112, 'g-stir'),
  julep: () => floor + coupe(66, 92, '<path class="g-fill" d="M42 96q24 22 48 0z" fill="#c06a2b" opacity=".9"/>') + `<g transform="rotate(-55 146 60)">${mixGlass(146, 30)}<ellipse cx="146" cy="36" rx="22" ry="6" fill="#d9dfe4" stroke="#1b0c10" stroke-width="1.5"/></g>` + stream('M110 62q-24 4-40 28', '#c06a2b'),
  buildIce: (crushed) => floor + highball(100, 62) + `<g class="g-drop">${crushed ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${84 + (i % 4) * 10}" cy="${70 + Math.floor(i / 4) * 14 + (i % 2) * 4}" r="5" fill="#dff2f8" stroke="#1b0c10" stroke-width="1.2"/>`).join('') : ice(84, 108) + ice(102, 112) + ice(90, 90) + ice(106, 80)}</g>`,
  buildPour: (col = '#e9a23b') => floor + highball(120, 62) + `<g>${ice(104, 108)}${ice(120, 112)}${ice(108, 90)}</g>` + liquidRect(100, 110, 40, 36, col) + bottle(56, 18, '#3b6b4a', 'g-tilt') + stream('M70 30q30 8 46 70', col),
  top: () => floor + highball(120, 62) + `<g>${ice(104, 108)}${ice(120, 112)}${ice(108, 90)}</g>` + liquidRect(100, 86, 40, 60, '#f3e5b5') + '<path class="g-tilt" d="M44 30l22 8-6 10-22-8z" fill="#c9d1d8" stroke="#1b0c10" stroke-width="2"/>' + stream('M64 44q30 6 52 40', '#e8f4f8') + `<g class="g-bubbles">${[0, 1, 2, 3, 4].map(i => `<circle cx="${108 + i * 6}" cy="${140 - i * 9}" r="2" fill="#fff" stroke="#bfe6f2"/>`).join('')}</g>`,
  layer: () => floor + shot(100, 100) + '<rect x="87" y="132" width="26" height="10" fill="#5a2a14"/><rect class="g-l2" x="86" y="122" width="28" height="10" fill="#e8d6b8"/><rect class="g-l3" x="85" y="112" width="30" height="10" fill="#f0a020"/>' + '<g transform="rotate(30 100 104)">' + spoon(100, 30, 70) + '</g>' + bottle(56, 4, '#f0a020', 'g-tilt') + stream('M70 18q16 10 28 82', '#f0a020'),
  muddle: () => floor + rocks(100, 92) + lime(90, 128) + lime(110, 132) + '<g class="g-press"><rect x="94" y="10" width="12" height="96" rx="5" fill="#c8a06a" stroke="#1b0c10" stroke-width="2"/><rect x="90" y="100" width="20" height="16" rx="4" fill="#1b0c10"/></g>',
  churn: () => floor + highball(100, 62) + liquidRect(80, 96, 40, 50, '#f6f0d4', '') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<circle cx="${84 + (i % 4) * 10}" cy="${74 + Math.floor(i / 4) * 22}" r="5" fill="#dff2f8" stroke="#1b0c10" stroke-width="1.2"/>`).join('') + '<g class="g-churn">' + spoon(100, 6, 128) + '</g>' + '<path class="g-tap" d="M60 90a40 10 0 0 0 80 0" stroke="#ffcf3a" stroke-width="2.5" fill="none" stroke-dasharray="6 6"/>',
  twist: () => floor + coupe(100, 92, '<path d="M76 96q24 22 48 0z" fill="#e9a23b" opacity=".85"/>') + '<g class="g-squeeze"><path d="M76 40q24-16 48 0q-24 10-48 0z" fill="#ffcf3a" stroke="#1b0c10" stroke-width="2"/></g>' + `<g class="g-mist">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${84 + i * 6}" cy="${58 + (i % 3) * 8}" r="1.6" fill="#ffcf3a"/>`).join('')}</g>`,
  wedge: () => floor + highball(100, 62) + liquidRect(80, 80, 40, 66, '#f3e5b5', '') + `${ice(84, 108)}${ice(100, 112)}${ice(90, 88)}` + '<g class="g-slide"><path d="M104 44a16 16 0 0 0 30 10z" fill="#9bd45a" stroke="#1b0c10" stroke-width="1.8"/><path d="M110 46a10 10 0 0 0 18 6z" fill="#d8f2a8"/></g>',
  rim: () => floor + '<ellipse cx="100" cy="140" rx="52" ry="8" fill="#f6ecee" stroke="#1b0c10" stroke-width="2"/>' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<circle cx="${62 + i * 9}" cy="${138 + (i % 2) * 3}" r="1.6" fill="#fff" stroke="#9aa"/>`).join('') + '<g class="g-dip"><path d="M72 120h56l-4-50h-48z" fill="#ffffff" fill-opacity=".5" stroke="#1b0c10" stroke-width="2"/><path d="M72 120h56" stroke="#fff" stroke-width="5" stroke-dasharray="2 3"/></g>' + lime(150, 40)
};
const scene = (k, label, ...a) => svg((SCENES[k] || SCENES.chill)(...a), label);

/* ---------- the guides ---------- */
const S = (k, t, d, ...a) => ({k, t, d, a});
const GUIDES = [
  {id: 'shake', t: 'Shake and strain', tech: ['shake', 'strain', 'dirty'], blurb: 'For drinks with citrus, syrup or liqueur that need chilling, diluting and air.', steps: [
    S('measure', 'Measure into the small tin', 'Jigger each ingredient in, cheapest first (juice, syrup), spirits last, so a mistake costs less.'),
    S('iceTin', 'Fill the big tin with ice', 'Two-thirds full of fresh, hard cubed ice. More ice means colder and less watery, not more.'),
    S('seal', 'Seal at a slight angle', 'Small tin in at an angle, one firm tap on top. One side of the tins should run in a straight line.'),
    S('shake', 'Shake hard, 10 to 12 seconds', 'Small tin towards you, over the shoulder, long hard strokes. Stop when the tin frosts.'),
    S('strain', 'Break the seal and strain', 'Tap the big tin where the two tins meet. Hawthorne on, strain onto fresh ice, never the shaking ice.'),
    S('wedge', 'Garnish and serve', 'Garnish as the spec says, napkin down, glass by the base.')]},
  {id: 'fine', t: 'Double (fine) strain', tech: ['fine'], blurb: 'Every drink served up in a coupe or martini glass: no ice chips, no pulp.', steps: [
    S('chill', 'Chill the glass first', 'Fill the coupe with ice and water while you build. Tip it out just before you strain.'),
    S('measure', 'Build in the small tin', 'Measure each ingredient into the small tin.', '#f0b6c0'),
    S('iceTin', 'Ice and seal', 'Two-thirds ice in the big tin, seal at an angle.'),
    S('shake', 'Shake hard', '10 to 12 seconds, until the tin is too cold to hold for long.'),
    S('fine', 'Strain through both', 'Hawthorne on the tin, fine tea strainer over the glass. Tap the strainer to clear it as you pour.')]},
  {id: 'dry', t: 'Dry shake for egg white', tech: ['dry'], blurb: 'A thick, stable foam on sours, Clover Club and Pisco Sour.', steps: [
    S('measure', 'Egg white in last', 'Measure the drink into the small tin, then the egg white (or aquafaba). Check the egg is fresh.', '#f6f0d4'),
    S('shake', 'Dry shake, no ice', 'Seal and shake hard for 10 seconds with no ice. This whips the foam.', true),
    S('iceTin', 'Now add ice', 'Open carefully (the foam pushes the seal), add ice and seal again.'),
    S('shake', 'Shake again on ice', 'Another 10 seconds to chill and dilute.'),
    S('fine', 'Fine strain', 'Double strain into a chilled glass. Let the foam settle, then garnish (bitters drops or a twist).')]},
  {id: 'stir', t: 'Stir and strain', tech: ['stir', 'julep', 'rinse'], blurb: 'For spirit-only drinks (Martini, Manhattan, Negroni) you want silky and clear.', steps: [
    S('chill', 'Chill the glass', 'Ice and water in the glass, or a frozen glass from the freezer.'),
    S('stirIce', 'Ice the mixing glass', 'Build in the mixing glass, then fill it with cubed ice to just above the liquid.'),
    S('stir', 'Stir 20 to 30 seconds', 'Barspoon between your fingers, back of the bowl against the glass. Spin it round the inside edge: the ice turns, nothing splashes.'),
    S('julep', 'Strain', 'Julep or Hawthorne strainer, one smooth pour into the chilled glass.'),
    S('twist', 'Express the twist', 'Peel skin side down over the drink, squeeze to mist the oils, wipe the rim, then drop in or discard as the spec says.')]},
  {id: 'build', t: 'Build a highball', tech: ['build'], blurb: 'Made in the glass it is served in: G&T, Cuba Libre, Moscow Mule.', steps: [
    S('buildIce', 'Glass full of ice', 'Fill right to the top with cubed ice. A full glass melts slower and the drink stays fizzy.'),
    S('buildPour', 'Spirit first', 'Measure the spirit (and any juice or syrup) over the ice.'),
    S('top', 'Top with the mixer', 'Pour the mixer down the barspoon or the side of the glass to keep the bubbles.'),
    S('wedge', 'Garnish', 'Lift gently once with the barspoon if the spec says stir, then garnish.')]},
  {id: 'muddle', t: 'Muddle and churn', tech: ['muddle', 'churn', 'soak', 'blend'], blurb: 'Mojito, Caipirinha and swizzles: fresh fruit and crushed ice.', steps: [
    S('muddle', 'Muddle', 'Press and twist to get the juice and oils. Limes: press firmly. Mint: press gently, never shred it.'),
    S('buildIce', 'Crushed ice', 'Fill the glass about two-thirds with crushed ice.', true),
    S('buildPour', 'Add the spirit and syrup', 'Measure over the ice.', '#f6f0d4'),
    S('churn', 'Churn', 'Barspoon to the bottom, spin it between your palms as you lift. Cap with more crushed ice so it domes.')]},
  {id: 'layer', t: 'Layer and float', tech: ['float', 'sink'], blurb: 'B-52 and other layered shots, cream floats and sinks.', steps: [
    S('layer', 'Pour over the back of a spoon', 'Heaviest first. Rest the spoon just above the surface, tip side touching the glass, and pour slowly so each layer sits on the last.')]},
  {id: 'garnish', t: 'Garnishes', tech: [], blurb: 'Twists, wedges and rims done the same way every time.', steps: [
    S('twist', 'Twist', 'Cut a wide peel with little white pith. Squeeze skin side down over the drink, run it round the rim.'),
    S('wedge', 'Wedge or wheel', 'Cut into the flesh and sit it on the rim, or drop a squeezed wedge in.'),
    S('rim', 'Salt or sugar rim', 'Run a lime wedge round the outside of the rim, then roll the outside edge in salt. Keep it off the inside so it does not fall into the drink.')]}
];
const byId = Object.fromEntries(GUIDES.map(g => [g.id, g]));
const forDrink = d => {
  const ks = window.SC?.techFor ? window.SC.techFor(d) : [];
  const out = GUIDES.filter(g => g.tech.some(k => ks.includes(k)));
  if (/twist|zest|peel|salt|sugar rim|wedge|wheel/i.test(d.garnish || '') && !out.includes(byId.garnish)) out.push(byId.garnish);
  return out;
};
window.BPGuides = {list: GUIDES, forDrink};

/* ---------- views ---------- */
let host = $('#v-guides');
if (!host) { host = document.createElement('section'); host.id = 'v-guides'; host.hidden = true; document.querySelector('main').appendChild(host); }
let P = {g: null, i: 0, play: true, t: null};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 4500;
const drawList = () => {
  host.innerHTML = head('Technique guides', 'Drawn, step-by-step guides for each technique behind the bar. Tap one to play it. Real video clips sit on each technique card once they are filmed.') + `<div class="wrap pad"><div class="gd-grid">${GUIDES.map(g => `<a class="gd-card" href="#guide-${g.id}"><span class="gd-thumb">${scene(g.steps[Math.min(g.steps.length - 1, 3)].k, g.t, ...g.steps[Math.min(g.steps.length - 1, 3)].a)}</span><b>${esc(g.t)}</b><small>${esc(g.blurb)}</small><i>${g.steps.length} step${g.steps.length > 1 ? 's' : ''} ›</i></a>`).join('')}</div></div>`;
};
const drawGuide = () => {
  const g = P.g, s = g.steps[P.i], n = g.steps.length;
  host.innerHTML = head(esc(g.t), esc(g.blurb)) + `<div class="wrap pad"><div class="gd-player${P.play && !reduced() ? '' : ' paused'}">
   <div class="gd-stage" aria-live="polite">${scene(s.k, s.t, ...s.a)}</div>
   <div class="gd-dots">${g.steps.map((_, k) => `<button type="button" data-gdgo="${k}" aria-label="Step ${k + 1}" aria-current="${k === P.i}"></button>`).join('')}</div>
   <p class="gd-n">Step ${P.i + 1} of ${n}</p><h3>${esc(s.t)}</h3><p class="gd-d">${esc(s.d)}</p>
   <div class="gd-ctl"><button type="button" class="btn alt" data-gd="prev" ${P.i ? '' : 'disabled'}>‹ Back</button>${n > 1 ? `<button type="button" class="btn alt" data-gd="play">${P.play ? 'Pause' : 'Play'}</button>` : ''}<button type="button" class="btn" data-gd="next">${P.i < n - 1 ? 'Next ›' : 'Done'}</button></div></div>
   <p class="muted"><a href="#guides">All guides</a>${g.tech[0] ? ` · <a href="#tech-${g.tech[0]}">Technique notes and video</a>` : ''}</p></div>`;
  clearTimeout(P.t);
  if (P.play && !reduced() && n > 1) P.t = setTimeout(() => { if (location.hash !== '#guide-' + g.id) return; P.i = (P.i + 1) % n; drawGuide(); }, STEP_MS);
};
host.addEventListener('click', e => {
  const b = e.target.closest('[data-gd],[data-gdgo]'); if (!b || !P.g) return;
  const n = P.g.steps.length;
  if (b.dataset.gdgo) { P.i = +b.dataset.gdgo; P.play = false; }
  else if (b.dataset.gd === 'prev') { P.i = Math.max(0, P.i - 1); P.play = false; }
  else if (b.dataset.gd === 'next') { if (P.i >= n - 1) { location.hash = 'guides'; return; } P.i++; P.play = false; }
  else if (b.dataset.gd === 'play') P.play = !P.play;
  drawGuide();
});

const orig = {route: X.route, nav: X.nav, drinkInfo: X.drinkInfo};
X.views = [...(X.views || []), 'guides'];
X.route = h => {
  if (h === 'guides') { clearTimeout(P.t); P.g = null; drawList(); return 'guides'; }
  if (h && h.startsWith('guide-') && byId[h.slice(6)]) { const g = byId[h.slice(6)]; if (P.g !== g) P = {g, i: 0, play: true, t: P.t}; drawGuide(); return 'guides'; }
  clearTimeout(P.t);
  return orig.route(h);
};
X.nav = v => {
  orig.nav(v);
  const nav = $('header nav');
  if (!nav.querySelector('a[data-v="guides"]')) {
    const a = document.createElement('a'); a.href = '#guides'; a.dataset.v = 'guides'; a.textContent = 'Guides';
    const r = nav.querySelector('a[data-v="techniques"]'); r ? r.after(a) : nav.appendChild(a);
  }
  if (v === 'guides') nav.querySelector('a[data-v="guides"]').setAttribute('aria-current', 'page');
};
X.drinkInfo = d => {
  let s = orig.drinkInfo ? orig.drinkInfo(d) : '';
  const g = forDrink(d);
  if (g.length) s += `<div class="gd-for"><h3>How to make it</h3><div class="gd-links">${g.map(x => `<a href="#guide-${x.id}">${scene(x.steps[0].k, x.t, ...x.steps[0].a)}<span>${esc(x.t)}</span></a>`).join('')}</div></div>`;
  return s;
};
// A "Watch the guide" link on each technique card.
const tv = $('#v-techniques');
if (tv) {
  const fix = () => tv.querySelectorAll('article.tcard[id^="tech-"]').forEach(a => {
    if (a.querySelector('.gd-tlink')) return;
    const k = a.id.slice(5), g = GUIDES.find(x => x.tech.includes(k)); if (!g) return;
    (a.querySelector('.in') || a).insertAdjacentHTML('beforeend', `<a class="gd-tlink btn alt" href="#guide-${g.id}">Watch the step-by-step guide</a>`);
  });
  new MutationObserver(fix).observe(tv, {childList: true, subtree: true});
}
}
}
