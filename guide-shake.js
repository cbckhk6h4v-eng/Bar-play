/* Drawing kit for the technique guides, and the artwork for Shake and strain:
   one drink followed from the first measure to the garnish, with hands, glass,
   metal and liquid that stays level. The other guides are in guide-art.js and
   use the same parts and moves through window.BPKit.
   Every step is a function of time that returns the whole picture, and each step
   starts exactly where the one before it ends. guides.js plays them through
   window.BPArt[guide id]: still(step, label) returns SVG text for thumbnails and
   reduced motion, live(host, step, label) returns {dur, draw(t)}. */
{
const W = 360, H = 240, F = 204; // F is the height of the counter objects stand on
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a + (b - a) * k;
const lin = (t, a, b) => clamp((t - a) / (b - a));
const ease = (t, a, b) => { const k = lin(t, a, b); return k * k * (3 - 2 * k); };
// Goes 0 to 1 between a and b, back to 0 between c and d.
const bump = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d);
const mixPt = (p, q, k) => [mix(p[0], q[0], k), mix(p[1], q[1], k)];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixCol = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], k))).join()})`; };
const r1 = v => Math.round(v * 10) / 10;

/* ---------- a small picture tree, so a frame only touches what changed ---------- */
const n = (tag, at = {}, ...kids) => ({tag, at, kids: kids.flat(9).filter(k => k || k === 0)});
const g = (at, ...kids) => n('g', at, ...kids);
const path = (d, at) => n('path', {d, ...at});
const escA = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const str = v => typeof v !== 'object' ? escA(v) : `<${v.tag}${Object.entries(v.at).map(([k, x]) => ` ${k}="${escA(x)}"`).join('')}>${v.kids.map(str).join('')}</${v.tag}>`;
const make = v => {
  if (typeof v !== 'object') return document.createTextNode(v);
  const e = document.createElementNS('http://www.w3.org/2000/svg', v.tag);
  for (const k in v.at) e.setAttribute(k, v.at[k]);
  v.kids.forEach(k => e.appendChild(make(k)));
  return e;
};
const patch = (e, a, b) => {
  if (typeof b !== 'object' || typeof a !== 'object' || a.tag !== b.tag) { if (a !== b) e.replaceWith(make(b)); return; }
  for (const k in b.at) if (a.at[k] !== b.at[k]) e.setAttribute(k, b.at[k]);
  for (const k in a.at) if (!(k in b.at)) e.removeAttribute(k);
  const c = [...e.childNodes];
  b.kids.forEach((k, i) => i < a.kids.length ? patch(c[i], a.kids[i], k) : e.appendChild(make(k)));
  for (let i = b.kids.length; i < a.kids.length; i++) c[i].remove();
};

/* ---------- vessels and the liquid in them ---------- */
// Shapes are drawn upright round the middle of their base: wt/wb are half widths at the top and base.
const BIG = {h: 96, wt: 32, wb: 22}, SMALL = {h: 66, wt: 27, wb: 19}, GLASS = {h: 54, wt: 28, wb: 24};
const MIX = {h: 84, wt: 31, wb: 28}, HIGH = {h: 100, wt: 25, wb: 21}, SHOT = {h: 46, wt: 17, wb: 13};
// A coupe holds its drink in the bowl only, so it has its own inside shape.
const COUPE = {h: 76, wt: 32, poly: Array.from({length: 13}, (_, i) => { const a = i / 12 * Math.PI; return [29.5 * Math.cos(a), -75 + 27 * Math.sin(a)]; })};
const turn = (p, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
// A pose is {x, y, r}: where the middle of the vessel is, and its turn in degrees.
const at = (v, pose, p) => { const q = turn([p[0], p[1] + v.h / 2], pose.r); return [pose.x + q[0], pose.y + q[1]]; };
const standing = (v, x) => ({x, y: F - v.h / 2, r: 0});
const place = (v, pose) => `translate(${r1(pose.x)} ${r1(pose.y)}) rotate(${r1(pose.r)}) translate(0 ${v.h / 2})`;
const inner = (v, pose, base = 3) => (v.poly || [[-v.wt + 2, -v.h + 1], [v.wt - 2, -v.h + 1], [v.wb - 2, -base], [-v.wb + 2, -base]]).map(p => at(v, pose, p));
const area = ps => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// The part of a shape below the line y = lvl + slope * x.
const below = (ps, lvl, slope, cx) => {
  const f = p => p[1] - lvl - slope * (p[0] - cx), out = [];
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) out.push(mixPt(p, q, a / (a - b)));
  });
  return out;
};
const fill = (v, pose, part, slope = 0) => {
  const ps = inner(v, pose), want = area(ps) * part;
  let lo = Math.min(...ps.map(p => p[1])) - 30, hi = Math.max(...ps.map(p => p[1])) + 30;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; area(below(ps, m, slope, pose.x)) > want ? lo = m : hi = m; }
  return {ps: part > .004 ? below(ps, lo, slope, pose.x) : [], y: lo};
};
const liquid = (f, col, slope = 0) => {
  if (f.ps.length < 3) return g({});
  const top = f.ps.filter(p => Math.abs(p[1] - f.y) < 1.5).map(p => p[0]);
  return g({}, path('M' + f.ps.map(p => p.map(r1).join(' ')).join('L') + 'Z', {fill: col, opacity: .93}),
    !slope && top.length > 1 && n('ellipse', {cx: r1((Math.min(...top) + Math.max(...top)) / 2), cy: r1(f.y), rx: r1((Math.max(...top) - Math.min(...top)) / 2), ry: 3, fill: '#fff', opacity: .32}));
};
/* The drink inside the two sealed tins. pull is how hard the stroke throws it along the tins:
   above 0 towards the base of the big tin, below 0 up into the small one. Both tins share one surface.
   shine: how much of the usual highlight to show on the surface, for when the drink is still. */
const thrown = (big, cap, part, pull, col, shine = 0) => {
  if (part <= .004) return g({});
  const ax = turn([0, 1], big.r), d = [ax[0] * pull, 1 + ax[1] * pull], len = Math.hypot(...d), a = Math.atan2(-d[0] / len, d[1] / len) * 180 / Math.PI;
  // Turn the picture so that the pull points straight down, level the drink, then turn it back.
  const boxes = [inner(BIG, big), inner(SMALL, cap)].map(ps => ps.map(q => turn(q, -a))), want = area(boxes[0]) * part, ys = boxes.flat().map(q => q[1]);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; boxes.reduce((sum, ps) => sum + area(below(ps, m, 0, 0)), 0) > want ? lo = m : hi = m; }
  const wet = boxes.map(ps => below(ps, lo, 0, 0)).filter(ps => ps.length > 2), top = (wet[0] || []).filter(q => Math.abs(q[1] - lo) < 1.5).map(q => q[0]), x0 = Math.min(...top), x1 = Math.max(...top), mid = turn([(x0 + x1) / 2, lo], a);
  return g({}, wet.map(ps => path('M' + ps.map(q => turn(q, a).map(r1).join(' ')).join('L') + 'Z', {fill: col, opacity: .93})),
    shine > 0 && top.length > 1 && n('ellipse', {cx: r1(mid[0]), cy: r1(mid[1]), rx: r1((x1 - x0) / 2), ry: 3, fill: '#fff', opacity: r1(.32 * shine)}));
};
const cube = (x, y, r = 0, s = 17, o = 1) => g({transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(r)})`, opacity: r1(o)},
  n('rect', {x: -s / 2, y: -s / 2, width: s, height: s, rx: 3.5, fill: 'url(#U-ice)', stroke: '#fff', 'stroke-opacity': .75, 'stroke-width': .9}),
  path(`M${-s / 2 + 3} ${s / 2 - 5}V${-s / 2 + 3}H${s / 2 - 6}`, {fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .8}));

const outline = (v, q) => `M${-v.wt} ${-v.h}L${-v.wb} -3Q0 ${q} ${v.wb} -3L${v.wt} ${-v.h}`;
// Tins are drawn a little see-through, so you can follow what is inside.
const tinBack = (v, pose) => g({transform: place(v, pose)}, path(outline(v, 4) + 'Z', {fill: '#23262b', opacity: .92}), n('ellipse', {cx: 0, cy: -v.h, rx: v.wt, ry: 5, fill: '#0f1114'}));
const tinFront = (v, pose, frost = 0, metal = .44) => g({transform: place(v, pose)},
  path(outline(v, 4) + `Q0 ${-v.h + 9} ${-v.wt} ${-v.h}Z`, {fill: 'url(#U-metal)', opacity: r1(metal * 10) / 10}),
  path(`M${-v.wt + 7} ${-v.h + 9}L${-v.wb + 5} -9`, {stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .5}),
  path(`M${v.wt - 5} ${-v.h + 9}L${v.wb - 3.5} -9`, {stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .4}),
  path(`M${-v.wb - 1} -10Q0 -3 ${v.wb + 1} -10`, {stroke: '#fff', 'stroke-width': 1, fill: 'none', opacity: .35}),
  g({opacity: r1(frost)}, path(outline(v, 4) + 'Z', {fill: 'url(#U-frost)'}),
    [[-19, -20], [-8, -34], [6, -16], [15, -30], [-14, -50], [1, -47], [18, -52], [-20, -66], [-4, -62], [10, -68], [-12, -12], [12, -8]].filter(p => -p[1] < v.h - 6).map(([x, y], i) => n('circle', {cx: x, cy: y, r: 1.1 + i % 3 * .5, fill: '#fff', opacity: .8}))),
  n('ellipse', {cx: 0, cy: -v.h, rx: v.wt, ry: 5, fill: 'none', stroke: '#eef2f5', 'stroke-width': 2}),
  path(`M${-v.wt} ${-v.h}Q0 ${-v.h + 10} ${v.wt} ${-v.h}`, {fill: 'none', stroke: '#eef2f5', 'stroke-width': 2.2}));
const glassB = (v, pose) => g({transform: place(v, pose)}, path(outline(v, 1) + 'Z', {fill: '#cfe3ea', opacity: .13}), n('ellipse', {cx: 0, cy: -v.h, rx: v.wt, ry: 4.5, fill: 'none', stroke: '#fff', 'stroke-width': 1.2, opacity: .55}));
const glassF = (v, pose) => g({transform: place(v, pose)},
  path(`M${-v.wb} -8Q0 -4 ${v.wb} -8L${v.wb - .5} -2Q0 3 ${-v.wb + .5} -2Z`, {fill: '#e9f5fa', opacity: .5}),
  path(outline(v, 1), {fill: 'none', stroke: '#fff', 'stroke-width': 1.6, opacity: .8}),
  path(`M${-v.wt} ${-v.h}Q0 ${-v.h + 9} ${v.wt} ${-v.h}`, {fill: 'none', stroke: '#fff', 'stroke-width': 1.8, opacity: .9}),
  path(`M${-v.wt + 6.5} ${-v.h + 10}L${-v.wb + 5.5} -13`, {stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .5}),
  path(`M${v.wt - 6} ${-v.h + 10}L${v.wb - 4.5} -20`, {stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .5}));
const glassBack = pose => glassB(GLASS, pose), glassFront = pose => glassF(GLASS, pose);
const BOWL = 'M-32 -76C-31 -57 -17 -47 0 -46C17 -47 31 -57 32 -76';
const coupeBack = pose => g({transform: place(COUPE, pose)}, path(BOWL + 'Z', {fill: '#cfe3ea', opacity: .14}), n('ellipse', {cx: 0, cy: -76, rx: 32, ry: 4.5, fill: 'none', stroke: '#fff', 'stroke-width': 1.2, opacity: .55}));
const coupeFront = (pose, frost = 0) => g({transform: place(COUPE, pose)},
  path('M-2.2 -46.5L-1.6 -6Q-3 -3 -19 -1.5Q0 2.5 19 -1.5Q3 -3 1.6 -6L2.2 -46.5Z', {fill: '#e9f5fa', opacity: .55, stroke: '#fff', 'stroke-width': 1}),
  path(BOWL, {fill: 'url(#U-frost)', opacity: r1(frost)}),
  path(BOWL, {fill: 'none', stroke: '#fff', 'stroke-width': 1.6, opacity: .85}),
  path('M-32 -76Q0 -67 32 -76', {fill: 'none', stroke: '#fff', 'stroke-width': 1.8, opacity: .9}),
  path('M-25 -70Q-22 -58 -12 -52.5', {fill: 'none', stroke: '#fff', 'stroke-width': 3.4, 'stroke-linecap': 'round', opacity: .5}));
// A drink with a head of foam: the foam takes the top of the fill.
const foamy = (v, pose, part, thick, col, foamCol, slope = 0) => g({}, thick > .004 && liquid(fill(v, pose, part, slope), foamCol, slope), liquid(fill(v, pose, Math.max(0, part - thick), slope), col, slope || thick > .004));
const shade = (x, w, o = .5) => n('ellipse', {cx: r1(x), cy: F + 1, rx: w, ry: 5, fill: '#000', opacity: r1(o)});

/* ---------- hands ---------- */
const SKIN = '#c98d68', SKIN_D = '#8d5638', SKIN_L = '#e2ad8a';
// A hand holding something at (x, y), with the arm coming from (ax, ay). back goes behind the object, front over it.
const hand = (x, y, ax, ay, {s = 1, reach = 16, fingers = 4, tilt = 0} = {}) => {
  const left = ax < x ? -1 : 1, wr = turn([left * 34 * s, 4 * s], tilt), wx = x + wr[0], wy = y + wr[1], d = Math.hypot(ax - wx, ay - wy) || 1;
  const on = k => [r1(wx + (ax - wx) / d * k), r1(wy + (ay - wy) / d * k)];
  const cuff = on(34 * s), edge = on(41 * s);
  const line = (a, b, w, c) => path(`M${a.join(' ')}L${b.join(' ')}`, {stroke: c, 'stroke-width': r1(w), 'stroke-linecap': 'butt', fill: 'none'});
  const far = [r1(ax + (ax - wx) / d * 60), r1(ay + (ay - wy) / d * 60)];
  const flip = `translate(${r1(x)} ${r1(y)}) rotate(${r1(tilt)}) scale(${left * s} ${s})`;
  const F4 = Array.from({length: fingers}, (_, i) => ({y: (i - (fingers - 1) / 2) * 10.4, x: -reach + [3, 0, 1, 5][i % 4]}));
  return {
    back: g({},
      path(`M${on(-8 * s).join(' ')}L${on(40 * s).join(' ')}`, {stroke: SKIN_D, 'stroke-width': r1(25 * s), 'stroke-linecap': 'round'}),
      path(`M${on(-8 * s).join(' ')}L${on(40 * s).join(' ')}`, {stroke: 'url(#U-skin)', 'stroke-width': r1(22.5 * s), 'stroke-linecap': 'round'}),
      line(cuff, far, 34 * s, '#0b0709'), line(cuff, far, 31 * s, '#2b2227'), line(cuff, edge, 35 * s, '#b3122b'),
      g({transform: flip}, path('M10 -24Q30 -26 38 -10Q42 4 34 18Q24 28 10 23Q0 0 10 -24Z', {fill: SKIN, stroke: SKIN_D, 'stroke-width': 1.3}),
        path(`M20 -20Q4 -34 ${-reach + 10} -${fingers * 5.2 + 7}`, {stroke: SKIN_D, 'stroke-width': 12, 'stroke-linecap': 'round', fill: 'none'}),
        path(`M20 -20Q4 -34 ${-reach + 10} -${fingers * 5.2 + 7}`, {stroke: SKIN, 'stroke-width': 9.6, 'stroke-linecap': 'round', fill: 'none'}))),
    front: g({transform: flip}, F4.map(f => g({},
      path(`M27 ${r1(f.y * .9)}Q14 ${r1(f.y - 1.5)} ${f.x} ${r1(f.y)}`, {stroke: SKIN_D, 'stroke-width': 11.6, 'stroke-linecap': 'round', fill: 'none'}),
      path(`M27 ${r1(f.y * .9)}Q14 ${r1(f.y - 1.5)} ${f.x} ${r1(f.y)}`, {stroke: SKIN, 'stroke-width': 9.2, 'stroke-linecap': 'round', fill: 'none'}),
      path(`M20 ${r1(f.y - 3)}Q12 ${r1(f.y - 4)} ${f.x + 7} ${r1(f.y - 2.6)}`, {stroke: SKIN_L, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none', opacity: .8}),
      n('rect', {x: f.x - 4, y: r1(f.y - 3), width: 5.5, height: 6, rx: 2.6, fill: '#f0c9b0', opacity: .9}))))
  };
};

/* ---------- pouring ---------- */
// The front of a stream falls from the lip at t = a; the tail leaves the lip at t = b.
const FALL = .22;
const stream = (t, a, b, from, to, col, w = 4) => {
  const head = lin(t, a, a + FALL), tail = lin(t, b, b + FALL);
  if (head <= 0 || tail >= 1) return g({});
  const P = k => [mix(from[0], to[0], 1 - (1 - k) ** 1.7) + Math.sin(t * 17 + k * 5) * .7 * k, mix(from[1], to[1], k * k * .55 + k * .45)];
  const pts = Array.from({length: 9}, (_, i) => P(mix(tail, head, i / 8)));
  const d = 'M' + pts.map(p => p.map(r1).join(' ')).join('L'), hit = head >= 1;
  return g({}, path(d, {stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none'}),
    path(d, {stroke: '#fff', 'stroke-width': w * .3, 'stroke-linecap': 'round', fill: 'none', opacity: .55}),
    hit && [0, 1, 2].map(i => { const k = (t * 2.6 + i / 3) % 1; return n('circle', {cx: r1(to[0] + (i - 1) * 9 * k), cy: r1(to[1] - Math.sin(k * Math.PI) * 8), r: 1.4, fill: col, opacity: r1(1 - k)}); }),
    hit && n('ellipse', {cx: r1(to[0]), cy: r1(to[1]), rx: r1(5 + Math.sin(t * 20) * 1.5), ry: 1.6, fill: '#fff', opacity: .5}));
};

/* ---------- things that stay the same all the way through ---------- */
const JUICE = '#f1e08a', SYRUP = '#efd98f', SPIRIT = '#d98f2e', MIXED = '#e8b04a', SHAKEN = '#f0c25e';
const X = {glass: 72, big: 176, small: 272};
const IN_SMALL = .5, ICED = .74, IN_BIG = .4, IN_GLASS = .74;
const TIN_ICE = [[-9, -14, 8], [10, -13, -14], [-13, -31, -20], [5, -32, 12], [15, -46, 30], [-6, -49, 4], [-17, -62, 18]];
const SMALL_ICE = [[-8, -13, 8], [9, -13, -14], [-10, -29, -20], [8, -30, 12], [12, -46, 30], [-6, -46, 4], [2, -62, 18]];
const STEEL = .7; // tins look more solid once the drink is being poured
const GLASS_ICE = [[-10, -17, 10], [10, -18, -12], [-2, -36, 22]];
const FROST = .35; // how frosted the tins are after the shake
const CAP = {x: X.big + 4, y: F - BIG.h - 17, r: -174}; // the small tin sitting mouth down in the big one, at a slight angle
const CAP_ON_BIG = [CAP.x - X.big, CAP.y - (F - BIG.h / 2)];
const capOn = big => { const q = turn(CAP_ON_BIG, big.r); return {x: big.x + q[0], y: big.y + q[1], r: CAP.r + big.r}; }; // the small tin, wherever the big one goes
const tinIce = (pose, k = 1, dx = () => 0, dy = () => 0) => TIN_ICE.map(([x, y, r], i) => { const p = at(BIG, pose, [x + dx(i), y + dy(i)]); return cube(p[0], p[1], r + pose.r + dx(i) * 4, 17, k); });
const chip = (text, o = 1) => g({opacity: r1(o)}, n('rect', {x: 14, y: 14, width: text.length * 7.4 + 22, height: 26, rx: 13, fill: '#000', opacity: .45}), n('text', {x: 25, y: 31.5, fill: '#fff', 'font-size': 13.5, 'font-weight': 600, 'font-family': 'Inter,system-ui,sans-serif'}, text));
const backdrop = () => [
  n('rect', {x: -80, y: -80, width: W + 160, height: 270, fill: 'url(#U-wall)'}),
  [[40, 50, 30], [118, 28, 20], [226, 46, 34], [318, 26, 24], [170, 92, 16], [338, 96, 20], [12, 116, 18]].map(([x, y, r]) => n('circle', {cx: x, cy: y, r, fill: 'url(#U-bokeh)'})),
  n('rect', {x: -80, y: 178, width: W + 160, height: 160, fill: 'url(#U-bar)'}),
  n('rect', {x: -80, y: 178, width: W + 160, height: 1.6, fill: '#f0b98a', opacity: .45})];
const defs = () => {
  const lg = (id, x2, y2, ...st) => n('linearGradient', {id: 'U-' + id, x1: 0, y1: 0, x2, y2}, st.map(([o, c, a = 1]) => n('stop', {offset: o, 'stop-color': c, 'stop-opacity': a})));
  return n('defs', {},
    lg('metal', 1, 0, [0, '#79828b'], [.18, '#eef2f5'], [.34, '#a9b2ba'], [.62, '#d8dee3'], [.82, '#7d8790'], [1, '#c6ced5']),
    lg('ice', 1, 1, [0, '#ffffff', .85], [.5, '#cfeaf4', .5], [1, '#8fc4d8', .6]),
    lg('frost', 0, 1, [0, '#e8f7fc', .25], [.5, '#e8f7fc', .75], [1, '#ffffff', .9]),
    lg('wall', 0, 1, [0, '#241017'], [.6, '#3d1a22'], [1, '#54242a']),
    lg('bar', 0, 1, [0, '#5b3325'], [.12, '#3f2119'], [.5, '#22110e']),
    n('linearGradient', {id: 'U-skin', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 240}, n('stop', {offset: 0, 'stop-color': SKIN_L}), n('stop', {offset: 1, 'stop-color': '#b97c58'})),
    n('radialGradient', {id: 'U-bokeh'}, n('stop', {offset: 0, 'stop-color': '#ffb36b', 'stop-opacity': .34}), n('stop', {offset: .7, 'stop-color': '#ff9a56', 'stop-opacity': .16}), n('stop', {offset: 1, 'stop-color': '#ff9a56', 'stop-opacity': 0})));
};

const strainer = (T, lift = 0, o = 1, v = BIG) => g({transform: place(v, T) + ` translate(0 ${r1(lift - v.h)})`, opacity: r1(o)},
  path('M-30 3' + Array.from({length: 10}, (_, i) => 'q3 7 6 0').join(''), {stroke: '#eef2f5', 'stroke-width': 1.8, fill: 'none'}),
  n('ellipse', {cx: 0, cy: 0, rx: 34, ry: 5.5, fill: 'url(#U-metal)', stroke: '#fff', 'stroke-width': 1}),
  [-14, -5, 5, 14].map(x => n('ellipse', {cx: x, cy: 0, rx: 2.4, ry: 1.2, fill: '#3a4047'})), path('M32 -1L52 -4', {stroke: '#c6ced5', 'stroke-width': 5.5, 'stroke-linecap': 'round'}));
const emptyGlass = () => [shade(X.glass, 32), glassBack(standing(GLASS, X.glass)), glassFront(standing(GLASS, X.glass))];

/* ---------- tools ---------- */
// One jigger measure, in and out within `beat` seconds, poured into something whose rim is at (x, top).
const jigger = (u, x, top, to, col, beat = 2.45) => {
  const e = beat - 2.45, inn = ease(u, .1, .6), tip = bump(u, .65, 1, 1.75, 2), out = ease(u, 1.95 + e, 2.45 + e);
  const jx = mix(mix(410, x + 27, inn), 410, out), jy = mix(mix(top - 98, top - 46, inn), top - 98, out), r = -82 * tip;
  const cup = {h: 19, wt: 13, wb: 4}, jp = {x: jx + turn([0, -9.5], r)[0], y: jy + turn([0, -9.5], r)[1], r};
  const h = hand(jx + 3, jy + 5, 420, 20, {s: .74, reach: 11, fingers: 2}), lip = [jx + turn([-13, -19], r)[0], jy + turn([-13, -19], r)[1]];
  return {stream: stream(u, 1, 1.72, lip, to, col, 3.6), tool: [h.back, liquid(fill(cup, jp, .86 * (1 - lin(u, .98, 1.75))), col),
    g({transform: `translate(${r1(jx)} ${r1(jy)}) rotate(${r1(r)})`}, path('M-13 -19L-3.5 0L-11 19H11L3.5 0L13 -19Z', {fill: 'url(#U-metal)', opacity: .82}), path('M-13 -19H13M-11 19H11', {stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round'})), h.front]};
};
// A scoop tips ice into a vessel. ice: [x, y, turn] for each piece once it has settled.
const scoop = (t, v, pose, ice, {every = .28, size = 17, piece = cube, xOff = 28, up = 78} = {}) => {
  const last = 1.3 + ice.length * every, end = Math.max(3.7, last + .1), top = pose.y - v.h / 2;
  const inn = ease(t, .2, 1), out = ease(t, end + .3, end + 1.1), tip = bump(t, .9, 1.5, end, end + .5);
  const sx = mix(mix(440, pose.x + xOff, inn), 440, out), sy = mix(mix(20, top - up, inn), 20, out), r = -46 * tip;
  const hq = turn([50, -7], r), h = hand(sx + hq[0], sy + hq[1], 430, 10, {s: .8, reach: 9, fingers: 3, tilt: r * .4});
  const on = p => { const q = turn(p, r); return [sx + q[0], sy + q[1]]; };
  const across = size > 12 ? 4 : 7, gap = 40 / across;
  const gone = clamp(Math.floor((t - 1.3) / every) + 1, 0, ice.length); // the rest settle down into the scoop
  return {ice: ice.map(([x, y, a], i) => {
    const t0 = 1.3 + i * every, q = at(v, pose, [x, y]), j = Math.max(0, i - gone), p = on([-24 + (j % across + .4) * gap, -4 - Math.floor(j / across) * gap * .9]);
    if (t < t0) return inn > 0 && piece(p[0], p[1], a + r, size * .88);
    const s = on([-30, -4]), k = lin(t, t0, t0 + .42), hop = k >= 1 ? Math.abs(Math.sin((t - t0 - .42) * 14)) * 5 * Math.exp(-(t - t0 - .42) * 7) : 0;
    return piece(mix(s[0], q[0], Math.sqrt(k)), mix(s[1], q[1], k * k) - hop, a + (1 - k) * 150, size);
  }), tool: [h.back,
    g({transform: `translate(${r1(sx)} ${r1(sy)}) rotate(${r1(r)})`}, path('M-32 -8Q-30 13 -6 13H16Q24 11 24 -8Z', {fill: 'url(#U-metal)', opacity: .72, stroke: '#eef2f5', 'stroke-width': 1.3}), path('M23 -4L56 -8', {stroke: '#a9b2ba', 'stroke-width': 7, 'stroke-linecap': 'round'}), path('M-26 -3Q-22 8 -8 8', {stroke: '#fff', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round', opacity: .8})), h.front], part: lin(t, 1.7, last)};
};
const knockMarks = (x, y, o) => g({opacity: r1(o)}, [[-34, 6, -47, 0], [-38, 20, -53, 21], [36, 6, 49, 0]].map(([a, b, e, d]) => path(`M${r1(x + a)} ${r1(y + b)}L${r1(x + e)} ${r1(y + d)}`, {stroke: '#ffcf3a', 'stroke-width': 3.2, 'stroke-linecap': 'round'})));
const sparkle = (pts, o) => g({opacity: r1(o)}, pts.map(([x, y, s]) => path(`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`, {fill: '#fff3c9'})));

/* ---------- the moves every shaken drink shares ---------- */
// set: what stands on the left. mixed, shaken: the drink before and after the shake.
// cam: [x, y, zoom] the view moves to during the step, starting at camAt seconds.
const shakenMoves = ({set = emptyGlass, pours, mixed = MIXED, shaken = SHAKEN, beat = 2.45}) => ({
  measure: {dur: pours.length * beat + .65, cam: [190, 122, 1.03], still: (pours.length - 1) * beat + 1.2, draw: t => {
    const k = clamp(Math.floor(t / beat), 0, pours.length - 1), u = t - k * beat, small = standing(SMALL, X.small), [name, col, amt, after] = pours[k];
    const v = pours.slice(0, k).reduce((s, p) => s + p[2], 0) + amt * lin(u, 1.1, 1.95), f = fill(SMALL, small, v), j = jigger(u, X.small, F - SMALL.h, [X.small, f.y], col, beat);
    return [set(), shade(X.big, 34), tinBack(BIG, standing(BIG, X.big)), tinFront(BIG, standing(BIG, X.big)),
      shade(X.small, 30), tinBack(SMALL, small), liquid(f, k ? mixCol(pours[k - 1][3], after, lin(u, 1.1, 1.9)) : after), j.stream, tinFront(SMALL, small), j.tool,
      {over: chip(`${k + 1}. ${name}`, bump(u, .1, .35, beat - .25, beat - .01))}];
  }},
  ice: {dur: 6.8, cam: [204, 110, 1.03], still: 4.9, draw: (t, {col = mixed, foam = 0, foamCol = '#fff'} = {}) => {
    const big = standing(BIG, X.big), small = standing(SMALL, X.small), sc = scoop(t, SMALL, small, SMALL_ICE);
    return [set(), shade(X.big, 34), tinBack(BIG, big), tinFront(BIG, big), shade(X.small, 30), tinBack(SMALL, small), foamy(SMALL, small, mix(IN_SMALL, ICED, sc.part) + foam, foam, col, foamCol), sc.ice, tinFront(SMALL, small), sc.tool];
  }},
  // opts.foam: how much of the drink is foam. opts.iced: false leaves the ice out. opts.tap: false skips the tap, for playing the move backwards.
  seal: {dur: 8.1, cam: [198, 108, 1.05], still: 2.4, draw: (t, {iced = true, tap: taps = true, col = mixed, foam = 0, foamCol = '#fff'} = {}) => {
    const home = standing(BIG, X.big), S0 = standing(SMALL, X.small), over = turn(CAP_ON_BIG, 174);
    // The big tin lifts, turns mouth down, drops over the small one and gets a tap. Then the pair is turned over.
    const lift = ease(t, .5, 1.3), down = ease(t, 2, 2.7), knock = ease(t, 3.4, 3.5), flip = ease(t, 4.4, 5.6), sealed = t >= 2.7;
    const on = {x: S0.x - over[0], y: S0.y - over[1]};
    const c = sealed ? {x: mix(on.x, home.x, flip), y: mix(on.y - 2 * (1 - knock), home.y, flip) - 26 * Math.sin(flip * Math.PI), r: 174 * (1 - flip)}
      : {x: mix(home.x, on.x, ease(t, .8, 2)), y: mix(mix(home.y, 62, lift), on.y - 2, down), r: 174 * ease(t, .9, 1.9)};
    const S = flip > 0 ? capOn(c) : S0, moved = lin(flip, .3, .8), k = moved * moved * (3 - 2 * moved);
    const ice = iced && SMALL_ICE.map(([x, y, r], i) => { const to = TIN_ICE[6 - i], j = clamp(k * 1.9 - (6 - i) * .15), p = mixPt(at(SMALL, S, [x, y]), at(BIG, c, to), j); return cube(p[0], p[1], mix(r + (S.r > -90 ? S.r : S.r + 180), to[2] + c.r, j)); });
    // Left hand works the big tin, the right hand steadies the small one for the turn.
    const tap = -18 * bump(t, 2.9, 3.2, 3.36, 3.48), hold = at(BIG, c, [0, -44]), top = {x: c.x, y: on.y - 52 + tap};
    const toTop = taps ? bump(t, 2.7, 3.05, 3.7, 4.2) : 0, inn = ease(t, 0, .5) - ease(t, 5.8, 6.5);
    const L = hand(mix(-90, mix(hold[0], top.x, toTop), inn), mix(120, mix(hold[1], top.y, toTop), inn), -60, mix(110, 70, lift), {s: .92, reach: 19});
    const rIn = ease(t, taps ? 3.7 : 2.7, taps ? 4.3 : 3.3) - ease(t, 5.8, 6.5), grip = at(SMALL, S, [0, -22]), R = hand(mix(450, grip[0], rIn), mix(70, grip[1], rIn), 430, 60, {s: .9, reach: 15});
    const mark = taps ? bump(t, 3.44, 3.54, 3.8, 4.15) : 0;
    return [set(), shade(mix(X.small, X.big, flip), 32), shade(X.big, 34, .5 * (1 - lift)), L.back, R.back,
      tinBack(BIG, c), tinBack(SMALL, S), foamy(BIG, c, (IN_BIG + foam) * k, foam * k, col, foamCol), foamy(SMALL, S, ((iced ? ICED : IN_SMALL) + foam) * (1 - k), foam * (1 - k), col, foamCol), ice, tinFront(SMALL, S), tinFront(BIG, c), L.front, R.front,
      knockMarks(c.x, on.y - 48, mark)];
  }},
  // foam: [from, to] how much of the drink is foam.
  shake: {dur: 7.5, cam: [180, 112, 1.06], still: 4.24, draw: (t, {iced = true, from = mixed, to = shaken, secs = 12, foam = [0, 0], foamCol = '#fff', label = x => `${x} sec`} = {}) => {
    const up = bump(t, .5, 1.3, 6.1, 7), go = bump(t, 1.2, 1.6, 5.7, 6.1), w = (t - 1.2) * 11, sh = Math.sin(w) * go, frost = iced ? ease(t, 2, 5.6) : 0;
    const axis = turn([0, 1], 62), c = {x: mix(X.big, 172, up) - axis[0] * sh * 20, y: mix(F - BIG.h / 2, 122, up) - axis[1] * sh * 20, r: 62 * up + sh * 4};
    // At the end of each stroke the tins stop and the drink carries on, a moment behind the hands.
    const late = Math.sin(w - .45) * go, pull = -late * 3, cap = capOn(c), head = mix(...foam, ease(t, 1.4, 5)), col = mixCol(from, to, ease(t, 1.4, 5));
    const base = at(BIG, c, [0, -4]), top = turn([0, -25], c.r), near = ease(t, .1, .55) - ease(t, 6.95, 7.4);
    const L = hand(mix(-60, base[0] - 6, near), mix(150, base[1], near), -50, 190, {s: .9, reach: 13, tilt: -28 * up}), R = hand(mix(430, cap.x + top[0] + 6, near), mix(60, cap.y + top[1], near), 420, 20, {s: .9, reach: 12, tilt: -28 * up});
    const ice = iced && TIN_ICE.map(([x, y, a], i) => {
      const [sx, sy, sa] = SMALL_ICE[6 - i], k = ease(Math.sin(w - .35 - i * .12), -.5, .7) * go, p = mixPt(at(BIG, c, [x, y]), at(SMALL, cap, [sx, sy]), k), jolt = Math.sin(w * 2 + i * 2) * go * 1.6;
      return cube(p[0] + jolt, p[1] - jolt, mix(a + c.r, sa + c.r + 60, k), 17);
    });
    const spray = go > 0 && Array.from({length: 7}, (_, i) => { const u = Math.sin(w - .1 - i * .05), p = at(BIG, c, [(i * 11 % 34) - 17, mix(-18, -118, (u + 1) / 2) - (i * 7 % 13)]); return n('circle', {cx: r1(p[0]), cy: r1(p[1]), r: 1.3 + i % 3 * .5, fill: col, opacity: r1(go * (1 - u * u))}); });
    const swish = (dx, o) => path(`M${124 + dx} ${62 + dx * .6}l34 -18`, {stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round', fill: 'none', opacity: r1(o)}), fast = go * Math.abs(Math.cos(w));
    return [set(), shade(X.big, 34, .5 - .3 * up), L.back, R.back, tinBack(BIG, c), tinBack(SMALL, cap),
      head > .004 && thrown(c, cap, IN_BIG + head, pull, foamCol, 1 - go), thrown(c, cap, IN_BIG, pull, col, head > .004 ? 0 : 1 - go), spray, ice, tinFront(SMALL, cap, frost * FROST, mix(.44, .3, go)), tinFront(BIG, c, frost * FROST, mix(.44, .34, go)),
      L.front, R.front, go > 0 && [swish(0, fast * .6), swish(-11, fast * .35)],
      {over: [chip(label(Math.round(1 + (secs - 1) * lin(t, 1.3, 5.9))), bump(t, 1.1, 1.4, 6.3, 6.7))]}];
  }},
});

/* A tin or mixing glass gets its strainer, is lifted, tips over a glass on the left and comes back.
   The lip stays at `to` while it pours. The hand goes round it and turns with it, with the first
   finger holding the strainer in place. */
const decant = (t, v, part, to) => {
  const on = ease(t, 1.9, 2.5), over = bump(t, 2.7, 3.5, 7.3, 8.3), out = lin(t, 3.95, 6.7), tip = over * mix(62, 104, ease(t, 3.5, 6.8));
  const lip = mixPt([X.big - v.wt, F - v.h], to, over), q = turn([-v.wt, -v.h / 2], -tip), T = {x: lip[0] - q[0], y: lip[1] - q[1], r: -tip};
  const grab = ease(t, 2.1, 2.7), off = ease(t, 8.3, 8.9), up = v.h - BIG.h, hp = at(v, T, [3, -58 - up]);
  const h = hand(mix(mix(440, hp[0], grab), 440, off), mix(mix(100, hp[1], grab), 100, off), 430, mix(100, to[1] - 88, over), {s: .95, reach: 21, fingers: 3, tilt: -tip});
  const press = ease(t, 2.6, 2.9) - ease(t, 8, 8.3), fp = (x, y) => at(v, T, [x, y - up]).map(r1).join(' '), tipX = mix(24, 6, press), tipY = mix(-84, -102, press);
  const finger = grab >= 1 && press > 0 && g({}, [[11.5, SKIN_D], [9, SKIN]].map(([w, col]) => path(`M${fp(31, -70)}Q${fp(mix(28, 38, press), mix(-80, -103, press))} ${fp(tipX, tipY)}`, {stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none'})));
  return {T, lip, on, over, out, steel: mix(.44, STEEL, on), back: h.back, front: [finger, h.front]};
};

/* ---------- Shake and strain ---------- */
const M = shakenMoves({pours: [['Juice', JUICE, .17, JUICE], ['Syrup', SYRUP, .1, '#f0dd8c'], ['Spirit', SPIRIT, IN_SMALL - .27, MIXED]]});
const STEPS = [M.measure, M.ice, M.seal, M.shake,
  {dur: 9, cam: [160, 118, 1.08], still: 5.2, draw: t => {
    const sHome = standing(SMALL, X.small), gl = standing(GLASS, X.glass);
    // The small tin comes off and goes back to its place.
    const a = ease(t, .3, .9), b = ease(t, .8, 1.6), S = {x: mix(CAP.x, X.small, b), y: mix(mix(CAP.y, 46, a), sHome.y, b), r: mix(CAP.r, 0, b)};
    const d = decant(t, BIG, IN_BIG, [84, 112]), {T, lip, out, over} = d, f = fill(BIG, T, IN_BIG * (1 - out)), fg = fill(GLASS, gl, IN_GLASS * out);
    const h1 = hand(mix(mix(440, S.x + 2, ease(t, 0, .35)), 440, ease(t, 1.6, 2.2)), S.y, 430, 90, {s: .92, reach: 17});
    return [shade(X.big, 34, .5 - .35 * over), shade(X.glass, 32), glassBack(gl), liquid(fg, SHAKEN), GLASS_ICE.map(([x, y, r], i) => { const t0 = .5 + i * .35, k = lin(t, t0, t0 + .4), p = at(GLASS, gl, [x, y]); return k > 0 && cube(p[0], mix(-30, p[1], k * k), r + (1 - k) * 120, 18); }),
      stream(t, 3.85, 6.55, lip, [X.glass + 2, Math.min(fg.y, F - 14)], SHAKEN, 4.6), glassFront(gl),
      shade(X.small, 30, .5 * b), d.back, tinBack(BIG, T), liquid(f, SHAKEN), tinIce(T), h1.back, tinBack(SMALL, S), tinFront(SMALL, S, FROST), tinFront(BIG, T, FROST, d.steel), h1.front,
      strainer(T, mix(-120, 0, d.on), d.on), d.front];
  }},
  {dur: 7.5, cam: [180, 156, 1.5], camAt: 1.5, still: 6.4, draw: t => {
    const clear = ease(t, 0, .9), nap = ease(t, .5, 1.2), slide = ease(t, 1.5, 2.3), x = mix(X.glass, 180, slide), lift = 16 * bump(t, 1.4, 1.7, 2.1, 2.4), gl = {...standing(GLASS, x), y: F - GLASS.h / 2 - lift};
    const T = standing(BIG, X.big + clear * 270), S = standing(SMALL, X.small + clear * 240);
    const h1in = ease(t, .8, 1.35), h1out = ease(t, 2.5, 3.1), h1 = hand(mix(mix(-80, x - 2, h1in), -110, h1out), gl.y + 17, -60, 236, {s: .8, reach: 13, fingers: 3});
    const inn = ease(t, 3.1, 4.1), rest = ease(t, 4, 4.5), away = ease(t, 4.6, 5.3), rim = [x + 25, F - GLASS.h - 2], w = [mix(380, rim[0], inn), mix(40, rim[1] - 16 * (1 - rest), inn)];
    const h2 = hand(mix(w[0] + 24, 420, away), mix(w[1] - 10, 20, away), 420, 10, {s: .7, reach: 13, fingers: 2});
    const shine = bump(t, 5.2, 5.6, 6.2, 6.9);
    return [shade(X.big + clear * 270, 34), shade(X.small + clear * 240, 30), tinBack(SMALL, S), tinFront(SMALL, S, FROST), tinBack(BIG, T), tinIce(T), tinFront(BIG, T, FROST, STEEL), strainer(T),
      g({transform: `translate(0 ${r1(60 * (1 - nap))})`, opacity: r1(nap)}, path(`M142 ${F - 5}L214 ${F - 7}L222 ${F + 11}L138 ${F + 13}Z`, {fill: '#f6ecee'}), path(`M147 ${F - 2}L211 ${F - 4}L217 ${F + 8}L144 ${F + 10}Z`, {fill: 'none', stroke: '#b3122b', 'stroke-width': 1, opacity: .6})),
      shade(x, 29, .32), h1.back, glassBack(gl), liquid(fill(GLASS, gl, IN_GLASS), SHAKEN), GLASS_ICE.map(([a, b, r]) => { const p = at(GLASS, gl, [a, b]); return cube(p[0], p[1], r, 18); }), glassFront(gl), h1.front,
      h2.back, inn > 0 && g({transform: `translate(${r1(w[0])} ${r1(w[1])}) rotate(${r1(mix(-20, 28, rest))})`}, path('M-15 -4A15 15 0 0 0 15 -4Z', {fill: '#6fae35', stroke: '#4b7d1f', 'stroke-width': 1}), path('M-12.5 -4A12.5 12.5 0 0 0 12.5 -4Z', {fill: '#eef7cf'}), path('M-10.5 -3.5A10.5 10.5 0 0 0 10.5 -3.5Z', {fill: '#b5dc6c'}), path('M0 -3.5V7M0 -3.5L-7.5 3.500M0 -3.5L7.5 3.500', {stroke: '#eef7cf', 'stroke-width': 1.3})),
      h2.front, g({opacity: r1(shine)}, [[-38, -58, 7], [44, -34, 5], [-30, -14, 4]].map(([a, b, s]) => path(`M${x + a} ${F + b - s}Q${x + a} ${F + b} ${x + a + s} ${F + b}Q${x + a} ${F + b} ${x + a} ${F + b + s}Q${x + a} ${F + b} ${x + a - s} ${F + b}Q${x + a} ${F + b} ${x + a} ${F + b - s}Z`, {fill: '#fff3c9'})))];
  }}
];
const frame = (steps, i, t, loops = 0, chips = true) => {
  const s = steps[i], from = steps[i && !s.apart ? i - 1 : i].cam, k = ease(t, s.camAt || 0, (s.camAt || 0) + 1), [cx, cy, z] = s.cam.map((v, j) => mix(from[j], v, loops && !s.camAt ? 1 : k));
  const kids = s.draw(t).flat(9), over = kids.filter(x => x?.over).map(x => x.over), body = kids.filter(x => x && !x.over);
  return [defs(), g({transform: `translate(${W / 2} ${H / 2}) scale(${Math.round(z * 1000) / 1000}) translate(${r1(-cx)} ${r1(-cy)})`}, backdrop(), body), g({}, chips && over),
    // a repeated step dips to dark instead of jumping back to its start
    n('rect', {width: W, height: H, fill: '#1d0f13', opacity: loops ? r1(1 - lin(t, 0, .35)) : 0})];
};
let uid = 0;
const own = (v, id) => typeof v !== 'object' ? v : {tag: v.tag, at: Object.fromEntries(Object.entries(v.at).map(([k, x]) => [k, typeof x === 'string' && (k === 'id' || x.startsWith('url(')) ? x.replace('U-', id) : x])), kids: v.kids.map(k => own(k, id))};
const wrap = (kids, label) => n('svg', {class: 'gd-svg', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': label}, kids);
// apart: true on a step means it does not carry on from the one before.
const art = steps => ({
  apart: i => !!steps[i].apart,
  still: (i, label, t = steps[i].still) => str(own(wrap(frame(steps, i, t, 0, false), label), `a${++uid}-`)),
  live: (host, i, label) => {
    const id = `a${++uid}-`;
    let was = own(wrap(frame(steps, i, 0), label), id);
    const el = make(was); host.replaceChildren(el);
    return {el, dur: steps[i].dur * 1000, t: 0, loops: 0, draw(ms, loops = 0) { const now = own(wrap(frame(steps, i, ms / 1000, loops), label), id); patch(el, was, now); was = now; }};
  }
});
window.BPArt = {...window.BPArt, shake: art(STEPS)};
window.BPKit = {F, X, clamp, mix, lin, ease, bump, mixPt, mixCol, r1, n, g, path, turn, at, standing, place, fill, liquid, foamy, cube, shade, hand, stream, chip, jigger, scoop, sparkle, knockMarks,
  BIG, SMALL, GLASS, MIX, HIGH, SHOT, COUPE, tinBack, tinFront, glassB, glassF, coupeBack, coupeFront, strainer, tinIce, shakenMoves, decant, art, CAP, IN_BIG, IN_SMALL, ICED, FROST, STEEL, GLASS_ICE, SKIN, SKIN_D};
}
