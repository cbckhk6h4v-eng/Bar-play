/* Technique guides: drawn, animated step-by-step guides for each technique
   (shaking, stirring, building, layering, muddling and garnishing), until real
   video clips are filmed. They head the Techniques page (#techniques), #guide-<id> plays one.
   Linked from each technique card, each drink page and shift mode.
   The words are here; the pictures are in guide-shake.js and guide-art.js (window.BPArt).
   Held still when the phone asks for reduced motion. Loaded after coach.js, before app.js. */
{
const X = window.SCX;
if (X) {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const head = (t, p) => `<div class="hero"><div class="wrap"><h2>${t}</h2><p>${p}</p></div></div>`;

/* ---------- the guides ---------- */
// Each step's title and text. The pictures are in guide-shake.js and guide-art.js, under the same guide id.
const S = (t, d) => ({t, d});
const GUIDES = [
  {id: 'shake', t: 'Shake and strain', tech: ['shake', 'strain', 'dirty'], blurb: 'For drinks with citrus, syrup or liqueur that need chilling, diluting and air.', steps: [
    S('Measure into the small tin', 'Jigger each ingredient in, cheapest first (juice, syrup), spirits last, so a mistake costs less.'),
    S('Fill the small tin with ice', 'Straight onto the ingredients, full of fresh, hard cubed ice. More ice means colder and less watery, not more.'),
    S('Seal at a slight angle', 'Big tin over the top at an angle, one firm tap, then turn them over. One side of the tins should run in a straight line.'),
    S('Shake hard, 10 to 12 seconds', 'Small tin towards you, over the shoulder, long hard strokes. Stop when the tin frosts.'),
    S('Break the seal and strain', 'Tap the big tin where the two tins meet. Hawthorne on, strain onto fresh ice, never the shaking ice.'),
    S('Garnish and serve', 'Garnish as the spec says, napkin down, glass by the base.')]},
  {id: 'fine', thumb: 4, t: 'Double (fine) strain', tech: ['fine'], blurb: 'Every drink served up in a coupe or martini glass: no ice chips, no pulp.', steps: [
    S('Chill the glass first', 'Fill the coupe with ice and water while you build. Tip it out just before you strain.'),
    S('Build in the small tin', 'Measure each ingredient into the small tin.'),
    S('Ice and seal', 'Fill the small tin with ice, then seal the big tin over it at an angle.'),
    S('Shake hard', '10 to 12 seconds, until the tin is too cold to hold for long.'),
    S('Strain through both', 'Hawthorne on the tin, fine tea strainer over the glass. Tap the strainer to clear it as you pour.')]},
  {id: 'dry', thumb: 4, t: 'Dry shake for egg white', tech: ['dry'], blurb: 'A thick, stable foam on sours, Clover Club and Pisco Sour.', steps: [
    S('Egg white in last', 'Measure the drink into the small tin, then the egg white (or aquafaba). Check the egg is fresh.'),
    S('Dry shake, no ice', 'Seal and shake hard for 10 seconds with no ice. This whips the foam.'),
    S('Now add ice', 'Open carefully (the foam pushes the seal) with the drink in the small tin. Fill the small tin with ice and seal again.'),
    S('Shake again on ice', 'Another 10 seconds to chill and dilute.'),
    S('Fine strain', 'Double strain into a chilled glass. Let the foam settle, then garnish (bitters drops or a twist).')]},
  {id: 'stir', t: 'Stir and strain', tech: ['stir', 'julep', 'rinse'], blurb: 'For spirit-only drinks (Martini, Manhattan, Negroni) you want silky and clear.', steps: [
    S('Chill the glass', 'Ice and water in the glass, or a frozen glass from the freezer.'),
    S('Ice the mixing glass', 'Build in the mixing glass, then fill it with cubed ice to just above the liquid.'),
    S('Stir 20 to 30 seconds', 'Barspoon between your fingers, back of the bowl against the glass. Spin it round the inside edge: the ice turns, nothing splashes.'),
    S('Strain', 'Julep or Hawthorne strainer, one smooth pour into the chilled glass.'),
    S('Express the twist', 'Peel skin side down over the drink, squeeze to mist the oils, wipe the rim, then drop in or discard as the spec says.')]},
  {id: 'build', t: 'Build a highball', tech: ['build'], blurb: 'Made in the glass it is served in: G&T, Cuba Libre, Moscow Mule.', steps: [
    S('Glass full of ice', 'Fill right to the top with cubed ice. A full glass of ice melts more slowly and the drink stays fizzy.'),
    S('Spirit first', 'Measure the spirit (and any juice or syrup) over the ice.'),
    S('Top with the mixer', 'Pour the mixer down the barspoon or the side of the glass to keep the bubbles.'),
    S('Garnish', 'Lift gently once with the barspoon if the spec says stir, then garnish.')]},
  {id: 'muddle', t: 'Muddle and churn', tech: ['muddle', 'churn', 'soak', 'blend'], blurb: 'Mojito, Caipirinha and swizzles: fresh fruit and crushed ice.', steps: [
    S('Muddle', 'Press and twist to get the juice and oils. Limes: press firmly. Mint: press gently, never shred it.'),
    S('Crushed ice', 'Fill the glass about two-thirds with crushed ice.'),
    S('Add the spirit and syrup', 'Measure over the ice.'),
    S('Churn', 'Barspoon to the bottom, spin it between your palms as you lift. Cap with more crushed ice so it domes.')]},
  {id: 'layer', t: 'Layer and float', tech: ['float', 'sink'], blurb: 'B52 and other layered shots, cream floats and sinks.', steps: [
    S('Pour over the back of a spoon', 'Heaviest first. Rest the spoon just above the surface, tip side touching the glass, and pour slowly so each layer sits on the last.')]},
  {id: 'garnish', t: 'Garnishes', tech: [], blurb: 'Twists, wedges and rims done the same way every time.', steps: [
    S('Twist', 'Cut a wide peel with little white pith. Squeeze skin side down over the drink, run it round the rim.'),
    S('Wedge or wheel', 'Cut into the flesh and sit it on the rim, or drop a squeezed wedge in.'),
    S('Salt or sugar rim', 'Run a lime wedge round the outside of the rim, then roll the outside edge in salt. Keep it off the inside so it does not fall into the drink.')]}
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
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ART = window.BPArt || {};
const still = (g, i) => ART[g.id]?.still(i, g.steps[i].t) || '';
// The guides sit at the top of the Techniques page.
const drawList = () => {
  const box = $('#tguides'); if (!box || box.children.length) return;
  box.innerHTML = `<div class="gd-grid">${GUIDES.map(g => `<a class="gd-card" href="#guide-${g.id}"><span class="gd-thumb">${still(g, g.thumb ?? Math.min(g.steps.length - 1, 3))}</span><b>${esc(g.t)}</b><small>${esc(g.blurb)}</small><i>${g.steps.length} step${g.steps.length > 1 ? 's' : ''} ›</i></a>`).join('')}</div>`;
};
/* The player. auto: steps change by themselves. frozen: the drawing is held still.
   Tapping a step, Next, Back or swiping stops auto but the drawing keeps moving. */
let P = {g: null, i: 0, auto: true, frozen: false, raf: 0, live: null};
const stop = () => { cancelAnimationFrame(P.raf); };
const go = i => { P.i = i; drawStep(); };
const run = () => {
  stop();
  if (P.frozen || reduced()) return;
  const {g, i} = P, n = g.steps.length, next = () => { if (location.hash === '#guide-' + g.id) go((i + 1) % n); };
  if (!P.live) return;
  const live = P.live, dur = live.dur;
  let last = performance.now();
  const tick = now => {
    if (!live.el.isConnected) return;
    live.t += Math.min(100, now - last); last = now;
    if (live.t >= dur) { if (P.auto && n > 1) { live.draw(dur); return next(); } live.t %= dur; live.loops++; }
    live.draw(live.t, live.loops);
    P.raf = requestAnimationFrame(tick);
  };
  P.raf = requestAnimationFrame(tick);
};
const drawStep = first => {
  const {g, i} = P, n = g.steps.length, s = g.steps[i], stage = $('.gd-stage');
  stop();
  const old = [...stage.children], pic = document.createElement('div');
  pic.className = 'gd-pic'; pic.innerHTML = still(g, i);
  stage.appendChild(pic);
  P.live = ART[g.id] && !reduced() ? ART[g.id].live(pic, i, s.t) : null;
  // Artwork carries on from the last frame, so it only fades when the step is not the next one.
  const flows = P.live && P.auto && !first && i > 0 && !ART[g.id].apart(i);
  if (first || flows || reduced()) old.forEach(o => o.remove());
  else { pic.classList.add('in'); setTimeout(() => old.forEach(o => o.remove()), 260); }
  host.querySelectorAll('[data-gdgo]').forEach((b, k) => b.setAttribute('aria-current', k === i));
  host.querySelectorAll('.gd-txt>div').forEach((e, k) => e.classList.toggle('on', k === i));
  $('.gd-n').textContent = `Step ${i + 1} of ${n}`;
  if (!first && !P.auto) $('.gd-say').textContent = `Step ${i + 1} of ${n}. ${s.t}. ${s.d}`;
  $('[data-gd=prev]').disabled = !i;
  $('[data-gd=next]').textContent = i < n - 1 ? 'Next ›' : 'Done';
  controls(); run();
};
const controls = () => {
  $('.gd-player').classList.toggle('paused', P.frozen);
  const b = $('[data-gd=play]'); if (b) b.textContent = P.auto ? 'Pause' : P.frozen ? 'Play' : 'Play all';
};
const drawGuide = () => {
  const g = P.g, n = g.steps.length;
  host.innerHTML = head(esc(g.t), esc(g.blurb)) + `<div class="wrap pad"><div class="gd-player">
   <div class="gd-swipe"><div class="gd-stage"></div>
   <div class="gd-pos"><div class="gd-dots">${n > 1 ? g.steps.map((_, k) => `<button type="button" data-gdgo="${k}" aria-label="Step ${k + 1}"></button>`).join('') : ''}</div><p class="gd-n"></p></div>
   <div class="gd-txt">${g.steps.map(s => `<div><h3>${esc(s.t)}</h3><p class="gd-d">${esc(s.d)}</p></div>`).join('')}</div></div>
   <p class="gd-say" aria-live="polite"></p>
   <div class="gd-ctl"><button type="button" class="btn alt" data-gd="prev">‹ Back</button>${reduced() ? '' : '<button type="button" class="btn alt" data-gd="play"></button>'}<button type="button" class="btn" data-gd="next"></button></div></div>
   <p class="muted"><a class="bp-solo" href="#techniques">All techniques</a>${g.tech[0] ? ` · <a class="bp-solo" href="#tech-${g.tech[0]}">Notes and common mistakes</a>` : ''}</p></div>`;
  drawStep(true);
};
const byHand = i => { P.auto = false; P.frozen = false; go(i); };
host.addEventListener('click', e => {
  const b = e.target.closest('[data-gd],[data-gdgo]'); if (!b || !P.g) return;
  const n = P.g.steps.length;
  if (b.dataset.gdgo) byHand(+b.dataset.gdgo);
  else if (b.dataset.gd === 'prev') byHand(Math.max(0, P.i - 1));
  else if (b.dataset.gd === 'next') { if (P.i >= n - 1) location.hash = 'techniques'; else byHand(P.i + 1); }
  else { P.frozen = P.auto; P.auto = !P.auto; controls(); run(); }
});
// Swipe left or right on the picture or the words to change step.
let from = null;
host.addEventListener('pointerdown', e => { from = e.isPrimary && P.g && e.target.closest('.gd-swipe') ? {x: e.clientX, y: e.clientY} : null; });
host.addEventListener('pointercancel', () => { from = null; });
host.addEventListener('pointerup', e => {
  if (!from) return;
  const dx = e.clientX - from.x, dy = e.clientY - from.y; from = null;
  if (Math.abs(dx) < 45 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
  const i = P.i + (dx < 0 ? 1 : -1);
  if (i >= 0 && i < P.g.steps.length) byHand(i);
});

const orig = {route: X.route, nav: X.nav, drinkMore: X.drinkMore};
X.views = [...(X.views || []), 'guides'];
X.route = h => {
  if (h === 'guides' || h === 'techniques' || h.startsWith('tech-')) { stop(); P.g = null; drawList(); orig.route(h); return 'techniques'; }
  if (h && h.startsWith('guide-') && byId[h.slice(6)]) { const g = byId[h.slice(6)]; stop(); if (P.g !== g) P = {g, i: 0, auto: true, frozen: false}; drawGuide(); return 'guides'; }
  stop();
  return orig.route(h);
};
X.nav = v => {
  orig.nav(v);
  const nav = $('header nav');
  let a = nav.querySelector('a[data-v="techniques"]');
  if (!a) { a = document.createElement('a'); a.href = '#techniques'; a.dataset.v = 'techniques'; a.textContent = 'Techniques'; nav.appendChild(a); }
  if (v === 'guides') a.setAttribute('aria-current', 'page');
};
X.drinkMore = d => {
  let s = orig.drinkMore ? orig.drinkMore(d) : '';
  const g = forDrink(d);
  if (g.length) s = `<div class="gd-for"><h3>How to make it</h3><div class="gd-links">${g.map(x => `<a href="#guide-${x.id}">${still(x, 0)}<span>${esc(x.t)}</span></a>`).join('')}</div></div>` + s;
  return s;
};
// A "Watch the guide" link on each technique card.
const tv = $('#v-techniques');
if (tv) {
  const fix = () => tv.querySelectorAll('details.tcard[id^="tech-"]').forEach(a => {
    if (a.querySelector('.gd-tlink')) return;
    const k = a.id.slice(5), g = GUIDES.find(x => x.tech.includes(k)); if (!g) return;
    (a.querySelector('.in') || a).insertAdjacentHTML('beforeend', `<a class="gd-tlink btn alt" href="#guide-${g.id}">Watch the step-by-step guide</a>`);
  });
  new MutationObserver(fix).observe(tv, {childList: true, subtree: true});
}
}
}
