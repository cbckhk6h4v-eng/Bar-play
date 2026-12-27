/* Artwork for the other technique guides: double strain, dry shake, stir, build,
   muddle, layer and garnishes. Parts and shared moves come from guide-shake.js
   (window.BPKit). A guide id here must match one in guides.js, with the same
   number of steps. */
if (window.BPKit) {
const K = window.BPKit;
const {F, X, clamp, mix, lin, ease, bump, mixCol, r1, n, g, path, turn, at, standing, fill, liquid, foamy, cube, shade, hand, stream, chip, jigger, scoop, sparkle,
  BIG, SMALL, GLASS, MIX, HIGH, SHOT, COUPE, tinBack, tinFront, glassB, glassF, coupeBack, coupeFront, strainer, tinIce, shakenMoves, decant, art, CAP, IN_BIG, IN_SMALL, FROST, SKIN, SKIN_D} = K;

/* ---------- more things to hold ---------- */
const pts = ps => ps.map(p => p.map(r1).join(' ')).join('L');
const rod = (a, b, col, w) => path(`M${pts([a, b])}`, {stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none'});
// A twisted barspoon from its top to its bowl.
const barspoon = (top, tip, spin = 0) => {
  const a = Math.atan2(tip[1] - top[1], tip[0] - top[0]) * 180 / Math.PI - 90;
  return g({}, rod(top, tip, '#707a83', 4), rod(top, tip, '#eef2f5', 2.2), path(`M${pts([top, tip])}`, {stroke: '#707a83', 'stroke-width': 2.2, 'stroke-dasharray': '2 5', 'stroke-dashoffset': r1(spin), fill: 'none'}),
    n('ellipse', {cx: 0, cy: 5, rx: 5.5, ry: 8.5, transform: `translate(${pts([tip])}) rotate(${r1(a)})`, fill: 'url(#U-metal)', stroke: '#fff', 'stroke-width': .8}));
};
/* A bottle comes in from the right, tips over so its mouth sits at `to`, and goes back.
   tm: [arrive, tipped, start back, gone]. The hand goes round it and turns with it. */
const BOTTLE = {h: 100, wt: 5, wb: 15};
const bottle = (t, tm, to, {col = '#3b6b4a', label = '#f6ecee', s = 1, r: full = -104} = {}) => {
  const [a, b, c, d] = tm, inn = ease(t, a, a + (b - a) * .55), tip = ease(t, a + (b - a) * .4, b) - ease(t, c, c + (d - c) * .6), out = ease(t, c + (d - c) * .3, d);
  if (inn <= 0 || out >= 1) return {tool: [], on: 0};
  const r = full * tip, mx = mix(mix(440, to[0], inn), 440, out) + 26 * (1 - tip) * inn, my = to[1] - 40 * (1 - tip);
  const body = p => { const q = turn([p[0] * s, p[1] * s], r); return [mx + q[0], my + q[1]]; }; // measured from the mouth
  const hp = body([2, 70]), h = hand(hp[0], hp[1], 430, mix(120, 20, tip), {s: .88 * Math.max(s, .85), reach: 15, fingers: 4, tilt: r});
  return {tool: [h.back, g({transform: `translate(${r1(mx)} ${r1(my)}) rotate(${r1(r)}) scale(${s})`},
    path('M-5 0H5V22Q6 32 15 38V97Q15 100 12 100H-12Q-15 100 -15 97V38Q-6 32 -5 22Z', {fill: col, stroke: '#0b0709', 'stroke-width': 1}),
    n('rect', {x: -6, y: -1.5, width: 12, height: 5, rx: 1.5, fill: '#e8e2d5'}), n('rect', {x: -15, y: 50, width: 30, height: 30, fill: label}), path('M-9 60H9M-9 66H6', {stroke: '#b3122b', 'stroke-width': 1.6}),
    path('M-10 42V94', {stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .35})), h.front]};
};
const limeWedge = (x, y, r = 0, s = 1, o = 1) => g({transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(r)}) scale(${s})`, opacity: r1(o)},
  path('M-15 -4A15 15 0 0 0 15 -4Z', {fill: '#6fae35', stroke: '#4b7d1f', 'stroke-width': 1}), path('M-12.5 -4A12.5 12.5 0 0 0 12.5 -4Z', {fill: '#eef7cf'}), path('M-10.5 -3.5A10.5 10.5 0 0 0 10.5 -3.5Z', {fill: '#b5dc6c'}), path('M0 -3.5V7M0 -3.5L-7.5 3.5M0 -3.5L7.5 3.5', {stroke: '#eef7cf', 'stroke-width': 1.3}));
const mint = (x, y, r, s = 1) => g({transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(r)}) scale(${s})`}, path('M0 0Q5 -8 0 -16Q-5 -8 0 0Z', {fill: '#4f9d45', stroke: '#2f6b2b', 'stroke-width': .8}), path('M0 -1V-13', {stroke: '#9bd48c', 'stroke-width': .8}));
const shard = (x, y, r = 0, s = 9) => path(`M${pts([[-.55, -.1], [-.15, -.55], [.5, -.35], [.35, .4], [-.3, .5]].map(p => { const q = turn([p[0] * s, p[1] * s], r); return [x + q[0], y + q[1]]; }))}Z`, {fill: 'url(#U-ice)', stroke: '#fff', 'stroke-width': .8, 'stroke-opacity': .8});
const jug = (t, a, b, to, col) => { // water from a small jug, from the right
  const inn = ease(t, a, a + .7), tip = bump(t, a + .5, a + 1, b, b + .5), out = ease(t, b + .3, b + 1);
  if (inn <= 0 || out >= 1) return {tool: [], stream: g({})};
  const v = {h: 58, wt: 19, wb: 17}, lip = [mix(mix(440, to[0], inn), 440, out) + 14 * (1 - tip), to[1]], r = -64 * tip, q = turn([-v.wt, -v.h / 2], r), T = {x: lip[0] - q[0], y: lip[1] - q[1], r};
  const hp = at(v, T, [4, -26]), h = hand(hp[0], hp[1], 430, 30, {s: .82, reach: 15, fingers: 3, tilt: r * .9});
  return {tool: [h.back, glassB(v, T), liquid(fill(v, T, mix(.72, .3, lin(t, a + 1, b))), col), glassF(v, T), h.front], lip};
};
const WATER = '#a9d3e2';

/* ---------- a chilled coupe, on the left ---------- */
const COUPE_ICE = [[-11, -58, 14], [6, -56, -16], [-2, -70, 30], [15, -69, 8]];
const pose0 = standing(COUPE, X.glass);
const coupe = ({water = 0, ice = 0, frost = 0, drink, pose = pose0} = {}) => [coupeBack(pose), water > 0 && liquid(fill(COUPE, pose, water), WATER), ice > 0 && COUPE_ICE.map(([x, y, r]) => { const p = at(COUPE, pose, [x, y]); return cube(p[0], p[1], r + pose.r, 14); }), drink, coupeFront(pose, frost)];
const chilled = () => [shade(X.glass, 24), coupe({water: .74, ice: 1, frost: .8})];
const chillStep = beside => ({dur: 7.5, cam: [168, 102, 1.03], still: 6.6, draw: t => {
  const sc = scoop(t, COUPE, pose0, COUPE_ICE, {size: 14, up: 70}), a = 3.3, b = 5.3, to = [X.glass + 14, F - 100], j = jug(t, a, b, to, WATER), w = .74 * lin(t, a + 1.15, b), f = fill(COUPE, pose0, w), frost = .8 * ease(t, 4.6, 6.6);
  return [beside(), shade(X.glass, 24), coupeBack(pose0), liquid(f, WATER), sc.ice, stream(t, a + .95, b, to, [X.glass + 4, w > .02 ? f.y : F - 54], WATER, 4), coupeFront(pose0, frost), sc.tool, j.tool, sparkle([[32, 118, 6], [112, 142, 5], [40, 168, 4]], bump(t, 5.9, 6.3, 6.8, 7.4))];
}});
// The iced water is thrown away: the left hand takes the coupe off and brings it back empty and frosted.
const emptied = t => {
  const away = bump(t, .5, 1, 1.25, 1.85), near = ease(t, 0, .45) - ease(t, 1.85, 2.4), full = t < 1.12, pose = {...pose0, x: X.glass - 170 * away, y: pose0.y - 10 * bump(t, .4, .6, 1.7, 1.85)};
  const h = hand(mix(-80, pose.x - 3, near), pose.y + 22, -110, 190, {s: .72, reach: 11, fingers: 2});
  return {pose, back: [shade(pose.x, 24, .5 * (1 - bump(t, .4, .6, 1.7, 1.85))), h.back], front: h.front, full};
};

/* ---------- double strain ---------- */
const mesh = (x, y, tapY, near) => { // the tea strainer, held from the left
  const h = hand(x - 58, y + tapY, -80, 130, {s: .74, reach: 10, fingers: 3});
  return near > 0 && {back: h.back, bowl: g({transform: `translate(${r1(x)} ${r1(y + tapY)})`}, rod([-19, 0], [-62, 0], '#a9b2ba', 5), path('M-19 0Q-15 17 0 19Q15 17 19 0Z', {fill: '#c6ced5', opacity: .55, stroke: '#eef2f5', 'stroke-width': 1}),
    path('M-14 3L6 18M-6 1L13 13M3 1L17 8M14 3L-6 18M6 1L-13 13M-3 1L-17 8', {stroke: '#5d6770', 'stroke-width': .7, opacity: .9}), n('ellipse', {cx: 0, cy: 0, rx: 19.5, ry: 3.6, fill: 'none', stroke: '#eef2f5', 'stroke-width': 2.2})), front: h.front};
};
const fineStrain = ({drink, foam = 0, foamCol = '#fff', finish, extra = 0}) => ({dur: 9.4 + extra, cam: [150, 106, 1.06], still: 5.6 + (extra ? 5.8 : 0), draw: t => {
  const a = ease(t, .3, .9), b = ease(t, .8, 1.6), sHome = standing(SMALL, X.small), S = {x: mix(CAP.x, X.small, b), y: mix(mix(CAP.y, 46, a), sHome.y, b), r: mix(CAP.r, 0, b)};
  const h1 = hand(mix(mix(440, S.x + 2, ease(t, 0, .35)), 440, ease(t, 1.6, 2.2)), S.y, 430, 90, {s: .92, reach: 17});
  const d = decant(t, BIG, IN_BIG, [X.glass + 14, 84]), {T, lip, out} = d, e = emptied(t), part = .84 * lin(t, 4.4, 7.05);
  const m = ease(t, 2.4, 3.1) - ease(t, 7.7, 8.4), tapY = -2.5 * Math.abs(Math.sin(t * 9)) * bump(t, 4.4, 4.6, 6.9, 7.1), M = mesh(mix(-90, X.glass + 2, m), 108, tapY, m);
  const f = fill(COUPE, e.pose, part), foamNow = foam * lin(t, 4.6, 7.4), inMesh = bump(t, 4.1, 4.4, 6.7, 7.1);
  return [shade(X.big, 34, .5 - .35 * d.over), e.back, coupe({pose: e.pose, water: e.full ? .74 : 0, ice: e.full ? 1 : 0, frost: mix(.8, .22, out), drink: part > 0 && (foam ? foamy(COUPE, e.pose, part, foamNow, drink, foamCol) : liquid(f, drink))}), e.front,
    M && M.back, M && stream(t, 4.15, 7, [X.glass + 2, 126 + tapY], [X.glass + 2, part > .03 ? f.y : F - 52], drink, 2.8), stream(t, 3.85, 6.55, lip, [X.glass + 5, 109 + tapY], drink, 4.4),
    M && [M.bowl, inMesh > 0 && path(`M${X.glass - 12} ${r1(110 + tapY)}Q${X.glass + 2} ${r1(123 + tapY)} ${X.glass + 16} ${r1(110 + tapY)}Z`, {fill: drink, opacity: r1(inMesh * .75)}), M.front],
    shade(X.small, 30, .5 * b), d.back, tinBack(BIG, T), foam ? foamy(BIG, T, (IN_BIG + HEAD) * (1 - out), HEAD * (1 - out), drink, foamCol) : liquid(fill(BIG, T, IN_BIG * (1 - out)), drink), tinIce(T), h1.back, tinBack(SMALL, S), tinFront(SMALL, S, FROST), tinFront(BIG, T, FROST, d.steel), h1.front,
    strainer(T, mix(-120, 0, d.on), d.on), d.front, finish && finish(t, f)];
}});
// Ice goes in and the tins are sealed, in one step.
const iceAndSeal = (m, a = 4.9) => ({dur: a + 6.4, cam: m.ice.cam, still: 3.6, draw: t => t < a ? m.ice.draw(t) : m.seal.draw((t - a) * 1.25)});
const PINK = '#e58a9b', PINK_S = '#f0a5b2';
const F1 = shakenMoves({set: chilled, mixed: PINK, shaken: PINK_S, pours: [['Juice', '#f3e6a2', .15, '#f3e6a2'], ['Syrup', '#d8516a', .11, '#eb9a97'], ['Spirit', '#e9eef0', IN_SMALL - .26, PINK]]});
const FINE = [chillStep(() => [shade(X.big, 34), tinBack(BIG, standing(BIG, X.big)), tinFront(BIG, standing(BIG, X.big)), shade(X.small, 30), tinBack(SMALL, standing(SMALL, X.small)), tinFront(SMALL, standing(SMALL, X.small))]),
  F1.measure, iceAndSeal(F1), F1.shake, fineStrain({drink: PINK_S})];

/* ---------- dry shake ---------- */
const SOUR = '#e6b652', WHIP = '#eccb83', CREAM = '#f7ecd0', RAW = '#f0c56a';
const D1 = shakenMoves({set: chilled, mixed: RAW, shaken: WHIP, beat: 2.3, pours: [['Juice', '#f3e6a2', .13, '#f3e6a2'], ['Syrup', '#efd98f', .08, '#f0dd8c'], ['Spirit', '#d98f2e', .19, SOUR], ['Egg white', '#f4f1e4', IN_SMALL - .4, RAW]]});
const HEAD = .14; // how much of the shaken drink is foam
const SEALED = 4.6; // seconds the seal takes here
const DRY = [D1.measure,
  {dur: SEALED + 6.4, cam: D1.shake.cam, still: SEALED + 3.2, draw: t => t < SEALED ? D1.seal.draw(t / SEALED * 8, {iced: false, col: RAW}) : D1.shake.draw((t - SEALED) * 7.5 / 6.4, {iced: false, from: RAW, to: WHIP, foam: [0, HEAD], foamCol: CREAM, secs: 10, label: x => `No ice: ${x} sec`})},
  {dur: 12.6, cam: D1.ice.cam, still: 7.2, draw: t => {
    // The seal played backwards, ice into the small tin, then sealed again.
    if (t < 3) return D1.seal.draw(6.5 * (1 - t / 3), {iced: false, tap: false, col: WHIP, foam: HEAD, foamCol: CREAM});
    if (t < 7.8) return D1.ice.draw(t - 3, {col: WHIP, foam: HEAD, foamCol: CREAM});
    return D1.seal.draw((t - 7.8) * 8 / 4.8, {col: WHIP, foam: HEAD, foamCol: CREAM});
  }},
  {...D1.shake, draw: t => D1.shake.draw(t, {from: WHIP, to: WHIP, foam: [HEAD, HEAD], foamCol: CREAM, secs: 10})},
  fineStrain({drink: WHIP, foam: .3, foamCol: CREAM, extra: 3.2, finish: (t, f) => {
    // Three drops of bitters on the foam.
    const b = bottle(t, [8.9, 9.7, 11.3, 12.1], [X.glass + 5, 92], {col: '#4a1a12', s: .8, r: -140}), D = i => 9.8 + i * .5, ps = [-11, 0, 11];
    return [ps.map((x, i) => { const k = lin(t, D(i), D(i) + .25); return k > 0 && (k < 1 ? n('circle', {cx: X.glass + 5 + (x - 5) * k, cy: r1(mix(94, f.y, k * k)), r: 1.8, fill: '#8d2416'}) : n('ellipse', {cx: X.glass + x, cy: r1(f.y + .3), rx: r1(2.2 + 1.2 * lin(t, D(i) + .25, D(i) + .7)), ry: 1.1, fill: '#8d2416'})); }), b.tool];
  }})];

/* ---------- stir ---------- */
const AMBER = '#c9702a', mixAt = standing(MIX, X.big);
const MIX_ICE = [[-14, -13, 8], [5, -14, -12], [19, -15, 20], [-17, -31, 16], [1, -32, -8], [17, -34, 10], [-10, -49, -14], [9, -51, 18]];
const emptyMix = () => [shade(X.big, 34), glassB(MIX, mixAt), glassF(MIX, mixAt)];
const mixIce = (T, a = 0) => MIX_ICE.map(([x, y, r], i) => {
  const ph = i * 2.4, R = 15, k = Math.min(1, Math.abs(a) / 2), q = [mix(x, R * Math.cos(ph + a), k), mix(y, y + 3 * Math.sin(ph + a), k)], p = at(MIX, T, q);
  return cube(p[0], p[1], r + T.r + 14 * Math.sin(ph + a) * k, 16);
});
const STIR_POURS = [['Vermouth', '#a8322c', .14, '#a8322c'], ['Bourbon', '#cf7f2c', .22, AMBER]];
// One full swirl of the ice counts as 2 pi; the stir starts and ends at rest.
const STIR = [chillStep(emptyMix),
  {dur: 11.2, cam: [180, 100, 1.02], still: 9.4, draw: t => {
    const L = 2.45, a = 2 * L, k = clamp(Math.floor(t / L), 0, 1), u = t - k * L, sc = t > a && scoop(t - a, MIX, mixAt, MIX_ICE, {size: 16, up: 68}), [name, col, amt, after] = STIR_POURS[k];
    const v = t < a ? (k ? .14 : 0) + amt * lin(u, 1.1, 1.95) : mix(.36, .66, sc.part), f = fill(MIX, mixAt, v), j = t < a && jigger(u, X.big, F - MIX.h, [X.big, f.y], col);
    return [chilled(), shade(X.big, 34), glassB(MIX, mixAt), liquid(f, k ? mixCol('#a8322c', after, lin(u, 1.1, 1.9)) : after), sc && sc.ice, j && j.stream, glassF(MIX, mixAt), j && j.tool, sc && sc.tool, {over: chip(`${k + 1}. ${name}`, t < a ? bump(u, .1, .35, 2.2, 2.44) : 0)}];
  }},
  {dur: 8.5, cam: [170, 116, 1.16], still: 4, draw: t => {
    const inn = ease(t, .1, .9), out = ease(t, 7.3, 8.2), here = inn - out, spin = ease(t, 1, 2) * (t - 1) * 5.2, stopAt = 6.8, w = t < stopAt ? spin : (stopAt - 1) * 5.2 + .8 * ease(t, stopAt, 7.2), lively = bump(t, 1, 1.6, 6.6, 7.2);
    const a = w * lively, tip = [X.big + 22 * Math.cos(w) * lively, F - 13 + 3 * Math.sin(w) * lively - 240 * (1 - here)], top = [X.big + 4 + 3 * Math.cos(w) * lively, 26 - 240 * (1 - here)];
    const hold = [mix(top[0], tip[0], .2), mix(top[1], tip[1], .2)], h = hand(hold[0] + 9, hold[1], 430, 20, {s: .8, reach: 11, fingers: 3}), spoon = barspoon(top, tip, -w * 6), behind = Math.sin(w) < 0;
    const f = fill(MIX, mixAt, .66), ice = mixIce(mixAt, a);
    return [chilled(), shade(X.big, 34), glassB(MIX, mixAt), liquid(f, AMBER), h.back, behind && spoon, ice, !behind && spoon,
      lively > 0 && path(`M${X.big - 20} ${r1(f.y + 1)}Q${X.big} ${r1(f.y + 7 * lively)} ${X.big + 20} ${r1(f.y + 1)}`, {stroke: '#fff', 'stroke-width': 1.6, fill: 'none', opacity: r1(.5 * lively)}),
      glassF(MIX, mixAt), coupeFrost(MIX, .35 * ease(t, 2, 6.5)), h.front, {over: chip(`${Math.round(1 + 24 * lin(t, 1.2, 6.8))} sec`, bump(t, 1, 1.3, 7, 7.4))}];
  }},
  {dur: 9.4, cam: [156, 110, 1.07], still: 5.4, draw: t => {
    const d = decant(t, MIX, .42, [X.glass + 10, 100]), e = emptied(t), {T, out} = d, part = .8 * out, f = fill(COUPE, e.pose, part);
    return [shade(X.big, 34, .5 - .35 * d.over), e.back, coupe({pose: e.pose, water: e.full ? .74 : 0, ice: e.full ? 1 : 0, frost: mix(.8, .22, out), drink: liquid(f, AMBER)}), e.front, stream(t, 3.85, 6.55, d.lip, [X.glass + 2, part > .03 ? f.y : F - 52], AMBER, 4.2),
      d.back, glassB(MIX, T), liquid(fill(MIX, T, mix(.66, .4, d.over) * (1 - out)), AMBER), mixIce(T), glassF(MIX, T), coupeFrost(MIX, .35, T), julep(T, mix(-110, 0, d.on), d.on), d.front];
  }},
  twistStep({cx: X.glass, cam: [X.glass + 14, 130, 1.55], drink: AMBER, frost: .22, start: t => { const k = ease(t, 0, .9); return k < 1 && g({transform: `translate(${r1(k * 250)} 0)`}, shade(X.big, 34), glassB(MIX, mixAt), mixIce(mixAt), glassF(MIX, mixAt), coupeFrost(MIX, .35), julep(mixAt)); }})];
function coupeFrost(v, o, T = mixAt) { return g({transform: `translate(${r1(T.x)} ${r1(T.y)}) rotate(${r1(T.r)}) translate(0 ${v.h / 2})`, opacity: r1(o)}, path(`M${-v.wt} ${-v.h * .8}L${-v.wb} -3Q0 1 ${v.wb} -3L${v.wt} ${-v.h * .8}Z`, {fill: 'url(#U-frost)'})); }
function julep(T, lift = 0, o = 1) {
  return g({transform: `translate(${r1(T.x)} ${r1(T.y)}) rotate(${r1(T.r)}) translate(0 ${r1(MIX.h / 2 + lift - MIX.h)})`, opacity: r1(o)}, path('M-27 0Q0 17 27 0Z', {fill: 'url(#U-metal)', opacity: .85, stroke: '#fff', 'stroke-width': .8}), [[-14, 3], [-5, 3], [5, 3], [14, 3], [-8, 6], [0, 7], [8, 6]].map(([x, y]) => n('circle', {cx: x, cy: y, r: 1.3, fill: '#3a4047'})),
    n('ellipse', {cx: 0, cy: 0, rx: 27, ry: 4.2, fill: 'none', stroke: '#eef2f5', 'stroke-width': 1.8}), path('M26 -1L50 -8', {stroke: '#c6ced5', 'stroke-width': 5, 'stroke-linecap': 'round'}));
}
/* A strip of peel is squeezed over the drink, run round the rim and dropped in. */
function twistStep({cx, cam, drink, frost = 0, start, apart}) {
  return {dur: 8.5, cam, apart, still: 2.75, draw: t => {
    const pose = standing(COUPE, cx), f = fill(COUPE, pose, .8), rimY = F - COUPE.h, inn = ease(t, .7, 1.5), sq = bump(t, 1.9, 2.4, 2.9, 3.3), wipe = ease(t, 3.4, 3.9), run = lin(t, 3.9, 5.4), drop = ease(t, 5.7, 6.2), gone = ease(t, 6, 6.8), leftGone = ease(t, 3.2, 3.9);
    const rim = Math.sin(run * Math.PI * 2 - Math.PI / 2), px = mix(cx, mix(cx + 30 * rim, cx - 4, ease(t, 5.4, 5.7)), wipe), py = mix(mix(mix(-110, rimY - 34, inn), rimY - 3 + 3.5 * Math.cos(run * Math.PI * 2 - Math.PI / 2) * (run > 0 && run < 1 ? 1 : 0), wipe) - 12 * bump(t, 5.4, 5.7, 5.7, 6), f.y - 1, drop);
    const wd = mix(17, 11, sq), bow = mix(3, 15, sq), r = drop * 24;
    const peel = g({transform: `translate(${r1(px)} ${r1(py)}) rotate(${r1(r)})`}, path(`M${-wd} -4Q0 ${r1(-4 - bow)} ${wd} -4L${wd} 4Q0 ${r1(4 - bow)} ${-wd} 4Z`, {fill: '#f6c52e', stroke: '#b98a10', 'stroke-width': .9}), path(`M${-wd + 1} -3.4Q0 ${r1(-3.6 - bow)} ${wd - 1} -3.4`, {stroke: '#fff6d8', 'stroke-width': 1.6, fill: 'none'}));
    const L = hand(mix(px - wd - 11, -120, leftGone), mix(py - 2, 30, leftGone), -110 - 200 * (1 - inn), 40, {s: .56, reach: 12, fingers: 2}), R = hand(mix(px + wd + 11, 330, gone), mix(Math.min(py - 2, rimY + 2), 30, gone), 330 + 200 * (1 - inn), 30, {s: .56, reach: 12, fingers: 2});
    const mist = Array.from({length: 22}, (_, i) => { const at0 = 2.05 + (i * 7 % 11) * .06, k = lin(t, at0, at0 + .7), a = (i * 19 % 45) - 22; return k > 0 && k < 1 && n('circle', {cx: r1(cx + a * (.35 + k * .85)), cy: r1(mix(py + 2, f.y, k)), r: 1 + i % 3 * .35, fill: '#ffe36b', opacity: r1(1 - k * .6)}); });
    const sheen = ease(t, 2.6, 3.4);
    const under = drop > 0;
    return [start && start(t), shade(cx, 24), coupeBack(pose), liquid(f, drink), g({opacity: r1(sheen * .8)}, [[-12, 0], [3, 1], [13, -.4], [-4, -1.2]].map(([x, y]) => n('ellipse', {cx: cx + x, cy: r1(f.y + y), rx: 3, ry: 1, fill: '#ffe36b'}))), under && peel, coupeFront(pose, frost), L.back, R.back, !under && peel, mist, L.front, R.front,
      run > 0 && run < 1 && path(`M${cx - 32} ${rimY}Q${cx} ${rimY + 9} ${cx + 32} ${rimY}`, {stroke: '#ffe36b', 'stroke-width': 2.4, fill: 'none', opacity: .55}), sparkle([[cx - 40, rimY - 8, 5], [cx + 42, rimY + 14, 4]], bump(t, 6.8, 7.2, 7.7, 8.3))];
  }};
}

/* ---------- build a highball ---------- */
const HX = 180, high = standing(HIGH, HX);
const HIGH_ICE = [[-9, -14, 6], [9, -15, -10], [-10, -32, -14], [9, -33, 12], [-9, -50, 18], [10, -51, -6], [-11, -68, 4], [9, -69, 20], [-10, -86, -12], [10, -87, 8]];
const highIce = (dy = 0) => HIGH_ICE.map(([x, y, r], i) => cube(HX + x, F + y + dy * (i % 3 ? 1 : .6), r + dy, 17));
const fizz = (t, top, o = 1) => Array.from({length: 16}, (_, i) => { const k = (t * (.45 + i % 4 * .09) + i * .37) % 1; return n('circle', {cx: r1(HX - 16 + (i * 13 % 33) + Math.sin(k * 9 + i) * 1.2), cy: r1(mix(F - 8, top, k)), r: r1(1 + i % 3 * .45), fill: '#fff', opacity: r1(o * .85 * Math.min(1, (1 - k) * 6))}); });
// The wedge comes in from the right in a hand and sits on the rim.
const putWedge = (t, t0, rim) => {
  const inn = ease(t, t0, t0 + 1), rest = ease(t, t0 + .9, t0 + 1.4), away = ease(t, t0 + 1.5, t0 + 2.2), w = [mix(400, rim[0], inn), mix(10, rim[1] - 16 * (1 - rest), inn)], h = hand(mix(w[0] + 24, 430, away), mix(w[1] - 10, 0, away), 430, -10, {s: .7, reach: 13, fingers: 2});
  return inn > 0 && [h.back, limeWedge(w[0], w[1], mix(-20, 28, rest)), h.front];
};
const GIN = '#e4eef0', TONIC = '#dfeaea';
const BUILD = [
  {dur: 7, cam: [190, 94, .98], still: 6.2, draw: t => { const sc = scoop(t, HIGH, high, HIGH_ICE, {every: .27, up: 62}); return [shade(HX, 28), glassB(HIGH, high), sc.ice, glassF(HIGH, high), sc.tool]; }},
  {dur: 4.8, cam: [186, 112, 1.08], still: 1.45, draw: t => { const u = t - .5, f = fill(HIGH, high, .2 * lin(u, 1.1, 1.95)), j = jigger(u, HX, F - HIGH.h, [HX + 1, F - 92], GIN); return [shade(HX, 28), glassB(HIGH, high), liquid(f, GIN), highIce(), j.stream, glassF(HIGH, high), j.tool, {over: chip('Spirit', bump(u, .1, .35, 2.2, 2.44))}]; }},
  {dur: 8, cam: [180, 108, 1.06], still: 3.9, draw: t => {
    const here = ease(t, .2, 1) - ease(t, 6.7, 7.5), top = [118, 40 - 240 * (1 - here)], tip = [HX - 6, F - 28 - 240 * (1 - here)], part = mix(.2, .88, lin(t, 2.3, 5.4)), f = fill(HIGH, high, part), hp = [mix(top[0], tip[0], .16), mix(top[1], tip[1], .16)];
    const h = hand(hp[0] - 9, hp[1], -60, 60, {s: .76, reach: 11, fingers: 3}), k = .37, on = [mix(top[0], tip[0], k) + 1, mix(top[1], tip[1], k)], b = bottle(t, [.9, 2, 5.3, 6.6], [on[0] + 14, on[1] - 26], {col: '#cfe3ea', label: '#fff3c9', s: .94});
    const run = lin(t, 2.2, 2.45) - lin(t, 5.45, 5.7);
    return [shade(HX, 28), h.back, glassB(HIGH, high), liquid(f, TONIC), highIce(), barspoon(top, tip), run > 0 && path(`M${pts([on, [mix(top[0], tip[0], .9), Math.min(f.y, tip[1])]])}`, {stroke: '#eaf6fa', 'stroke-width': 4.4, 'stroke-linecap': 'round', opacity: r1(run * .8), fill: 'none'}), fizz(t, f.y, ease(t, 2.6, 3.4)), glassF(HIGH, high), stream(t, 2, 5.25, [on[0] + 14, on[1] - 25], on, '#dff0f5', 4), h.front, b.tool];
  }},
  {dur: 7.5, cam: [182, 116, 1.12], still: 6.4, draw: t => {
    const here = ease(t, .1, .9) - ease(t, 2.3, 3), lift = bump(t, 1.1, 1.6, 1.7, 2.2), top = [150, 24 - 240 * (1 - here) - 14 * lift], tip = [HX - 8, F - 14 - 240 * (1 - here) - 14 * lift], hp = [mix(top[0], tip[0], .16), mix(top[1], tip[1], .16)], h = hand(hp[0] - 9, hp[1], -60, 40, {s: .76, reach: 11, fingers: 3}), f = fill(HIGH, high, .88);
    return [shade(HX, 28), h.back, glassB(HIGH, high), liquid(f, TONIC), highIce(-5 * lift), here > 0 && barspoon(top, tip), fizz(t + 8, f.y), glassF(HIGH, high), h.front, putWedge(t, 3, [HX + 22, F - HIGH.h - 2]), sparkle([[HX - 40, F - 96, 6], [HX + 44, F - 70, 5], [HX - 34, F - 40, 4]], bump(t, 5.6, 6, 6.6, 7.2))];
  }}];

/* ---------- muddle and churn ---------- */
const LIMES = [[-9, -10, 12], [9, -11, -160], [-7, -23, -30], [10, -24, 24]], MINTS = [[-8, -29, -38], [3, -30, 10], [8, -31, 42], [-3, -36, -20]];
const fruit = (t0 = 99, press = 0, jit = 0) => [LIMES.map(([x, y, r], i) => { const k = lin(t0, i * .16, i * .16 + .4); return k > 0 && limeWedge(HX + x + jit * (i % 2 ? 2 : -2), mix(-20, F + y + press * (4 + i), k * k), r + press * (i % 2 ? 9 : -9), .78); }),
  MINTS.map(([x, y, r], i) => { const k = lin(t0, .7 + i * .13, 1.15 + i * .13); return k > 0 && mint(HX + x + jit * (i % 2 ? -2 : 2), mix(-20, F + y + press * 7, k * k), r + press * 14, .85); })];
const CRUSH = Array.from({length: 34}, (_, i) => { const row = Math.floor(i / 5), w = 32 + row * .9; return [-w / 2 + (i % 5 + .5) * w / 5 + (row % 2 ? 1.6 : -1.6), -22 - row * 8.4 + (i * 7 % 5 - 2) * .7, i * 53 % 90]; });
const DOME = Array.from({length: 26}, (_, i) => { const row = i < 7 ? 0 : i < 14 ? 1 : i < 20 ? 2 : i < 24 ? 3 : 4, c = [7, 7, 6, 4, 2][row], j = i - [0, 7, 14, 20, 24][row], w = [40, 42, 34, 24, 10][row]; return [-w / 2 + (j + .5) * w / c, -82 - row * 7.6, i * 41 % 90]; });
const crushed = (list, jig = () => [0, 0]) => list.map(([x, y, r], i) => { const [a, b] = jig(i); return shard(HX + x + a, F + y + b, r + a * 9, 10); });
const RUM = '#ece3c4', MOJ = '#cfdd9c', JUICED = '#dbe8a0';
const MUD_POURS = [['Rum', RUM, .28, '#dfe3b0'], ['Syrup', '#f3ecd2', .14, MOJ]];
const MUDDLE = [
  {dur: 7.5, cam: [184, 112, 1.1], still: 4.2, draw: t => {
    const here = ease(t, 1.5, 2.2) - ease(t, 6.1, 6.9), P = t > 2.3 && t < 6 ? (1 - Math.cos((t - 2.3) / 3.7 * 8 * Math.PI)) / 2 : 0, y = F - 40 + 18 * P - 260 * (1 - here), twist = 7 * P, juice = .1 * lin(t, 2.6, 5.8);
    const h = hand(HX + 4, y - 74, 430, 30, {s: .95, reach: 17, tilt: twist}), stick = g({transform: `rotate(${r1(twist * .35)} ${HX} ${r1(y)})`}, n('rect', {x: HX - 6.5, y: r1(y - 108), width: 13, height: 100, rx: 6, fill: '#b98452', stroke: '#6b4322', 'stroke-width': 1.2}), n('rect', {x: HX - 11, y: r1(y - 14), width: 22, height: 17, rx: 4, fill: '#241d1f', stroke: '#0b0709', 'stroke-width': 1}), path(`M${HX - 2.5} ${r1(y - 102)}V${r1(y - 20)}`, {stroke: '#e3b685', 'stroke-width': 2.2, 'stroke-linecap': 'round'}));
    return [shade(HX, 28), glassB(HIGH, high), liquid(fill(HIGH, high, juice), JUICED), fruit(t, P), h.back, here > 0 && stick, P > .7 && [-1, 1].map(s => n('circle', {cx: HX + s * 15, cy: r1(F - 34 - 8 * P), r: 1.7, fill: JUICED})), glassF(HIGH, high), h.front];
  }},
  {dur: 6.8, cam: [190, 94, .98], still: 5.6, draw: t => { const sc = scoop(t, HIGH, high, CRUSH, {every: .07, size: 10, piece: shard, up: 62}); return [shade(HX, 28), glassB(HIGH, high), liquid(fill(HIGH, high, .1), JUICED), sc.ice, fruit(), glassF(HIGH, high), sc.tool]; }},
  {dur: 5.5, cam: [186, 112, 1.08], still: 1.4, draw: t => {
    const L = 2.45, k = clamp(Math.floor(t / L), 0, 1), u = t - k * L, [name, col, amt, after] = MUD_POURS[k], f = fill(HIGH, high, (k ? .38 : .1) + amt * lin(u, 1.1, 1.95)), j = jigger(u, HX, F - HIGH.h, [HX + 1, F - 76], col);
    return [shade(HX, 28), glassB(HIGH, high), liquid(f, mixCol(k ? MUD_POURS[0][3] : JUICED, after, lin(u, 1.1, 1.9))), crushed(CRUSH), fruit(), j.stream, glassF(HIGH, high), j.tool, {over: chip(`${k + 1}. ${name}`, bump(u, .1, .35, 2.2, 2.44))}];
  }},
  {dur: 10.5, cam: [190, 92, .98], still: 2.6, draw: t => {
    const here = ease(t, .1, .9) - ease(t, 4.7, 5.4), go = bump(t, 1, 1.3, 4.4, 4.7), rub = Math.sin(t * 11) * go, rise = 26 * (.5 - .5 * Math.cos((t - 1) * 1.7)) * go, top = [HX, 14 - 260 * (1 - here) - rise], tip = [HX, F - 16 - 260 * (1 - here) - rise], y = 62 - 260 * (1 - here) - rise * .5;
    // Two flat palms, one in front of the spoon and one behind, rubbing past each other.
    const L = hand(HX - 7 + rub * 8, y, -60, 80, {s: .8, reach: 9}), R = hand(HX + 7 - rub * 8, y + 2, 430, 80, {s: .8, reach: 9}), jig = i => [rub * (i % 2 ? 1.8 : -1.8), -rise * .16 * (i % 3)];
    const sc = t > 5.2 && scoop(t - 5.2, HIGH, high, DOME, {every: .07, size: 10, piece: shard, up: 62});
    return [shade(HX, 28), R.back, L.back, glassB(HIGH, high), liquid(fill(HIGH, high, mix(.52, .66, lin(t, 7, 8.6))), MOJ), here > 0 && barspoon(top, tip, rub * 14), crushed(CRUSH, jig), fruit(99, 0, rub), sc && sc.ice, glassF(HIGH, high), coupeFrost(HIGH, .4 * ease(t, 1.5, 4.6), high), here > 0 && [R.front, L.front], sc && sc.tool, sparkle([[HX - 42, F - 104, 6], [HX + 44, F - 78, 5]], bump(t, 9.4, 9.7, 10, 10.4))];
  }}];

/* ---------- layer ---------- */
const LAYERS = [['Kahlúa', '#3a1a10', .3], ['Baileys', '#d8b78e', .3], ['Grand Marnier', '#e0862a', .3]];
const LAYER = [{dur: 12, cam: [190, 142, 1.5], still: 9, draw: t => {
  const L = 3.6, k = clamp(Math.floor(t / L), 0, 2), u = t - k * L, v = standing(SHOT, 180), [name, col, amt] = LAYERS[k], done = k * .3 + amt * lin(u, 1.5, 2.8), near = ease(t, 3.4, 4.2) - ease(t, 11, 11.7);
  const f = fill(SHOT, v, done), y = Math.max(F - SHOT.h - 6, f.y - 5), bowl = [186, y - 80 * (1 - near)], top = [bowl[0] - 74, bowl[1] - 56], h = hand(bowl[0] - 66, bowl[1] - 49, -60, 40, {s: .66, reach: 11, fingers: 3});
  const lip = [196, 118], onto = k ? [188, y - 4] : [182, f.y], b = bottle(u, [.1, 1.2, 2.6, 3.5], lip, {col: ['#4a1a12', '#3d2a1e', '#8a4513'][k], label: ['#f1c84b', '#efe3cf', '#f6ecee'][k], s: .72, r: -106});
  const flow = k ? lin(u, 1.45, 1.6) - lin(u, 2.8, 2.95) : 0;
  return [shade(180, 21), glassB(SHOT, v), [2, 1, 0].filter(i => i <= k).map(i => liquid(fill(SHOT, v, i < k ? (i + 1) * .3 : done), LAYERS[i][1], i < k ? 1e-6 : 0)), h.back, near > 0 && [rod(top, bowl, '#707a83', 4), rod(top, bowl, '#eef2f5', 2.2), path(`M${pts([top, bowl])}`, {stroke: '#707a83', 'stroke-width': 2.2, 'stroke-dasharray': '2 5', fill: 'none'}), path(`M${r1(bowl[0] - 9)} ${r1(bowl[1] + 2)}Q${r1(bowl[0] - 1)} ${r1(bowl[1] - 8)} ${r1(bowl[0] + 9)} ${r1(bowl[1] + 2)}Z`, {fill: 'url(#U-metal)', stroke: '#fff', 'stroke-width': .8})],
    flow > 0 && path(`M${r1(onto[0])} ${r1(onto[1])}Q${r1(bowl[0] + 9)} ${r1(bowl[1] - 1)} ${r1(bowl[0] + 8.5)} ${r1(f.y)}`, {stroke: col, 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round', opacity: r1(flow)}), stream(u, 1.25, 2.6, lip, onto, col, 3), glassF(SHOT, v), h.front, b.tool, sparkle([[152, 158, 5], [212, 172, 4]], bump(t, 11, 11.3, 11.6, 11.95)), {over: chip(`${k + 1}. ${name}`, bump(u, .2, .5, 3.2, 3.5))}];
}}];

/* ---------- garnishes: three separate drinks ---------- */
const GX = 238, wedgeGlass = standing(HIGH, GX);
const GARNISH = [twistStep({cx: 180, cam: [186, 128, 1.45], drink: AMBER, frost: .1, apart: true}),
  {dur: 8, apart: true, cam: [186, 118, 1.14], still: 7, draw: t => {
    // Cut into the flesh on a board, then sit it on the rim.
    const bx = 112, by = F - 14, kn = ease(t, .2, 1) - ease(t, 2.6, 3.3), cut = bump(t, 1.2, 1.8, 2.1, 2.5), kx = mix(500, bx + 4, kn), ky = mix(60, by - 34 + 25 * cut, kn), kh = hand(kx + 62, ky - 6, 430, 60, {s: .8, reach: 11, tilt: -8});
    const grab = ease(t, 3.2, 3.9), move = ease(t, 4.2, 5.2), rest = ease(t, 5.2, 5.7), away = ease(t, 5.9, 6.6), rim = [GX - 23, F - HIGH.h - 1], w = [mix(bx, rim[0], move), mix(by, rim[1] - 16 * (1 - rest), move) - 34 * Math.sin(move * Math.PI)], wh = hand(mix(mix(-80, w[0] - 23, grab), -100, away), mix(mix(110, w[1] - 8, grab), 40, away), -70, 90, {s: .7, reach: 13, fingers: 2});
    const f = fill(HIGH, wedgeGlass, .84), slit = ease(t, 1.5, 1.8), turnW = mix(180, -28, move);
    return [path(`M52 ${F - 5}H166L174 ${F + 8}H44Z`, {fill: '#a87443'}), path(`M44 ${F + 8}H174V${F + 13}H44Z`, {fill: '#7a5029'}), path(`M62 ${F - 1}H150M58 ${F + 4}H160`, {stroke: '#c9955f', 'stroke-width': 1, opacity: .6}), limeWedge(142, F - 4, 168, .8), shade(GX, 28), glassB(HIGH, wedgeGlass), liquid(f, '#dbe9c0'), HIGH_ICE.slice(0, 8).map(([x, y, r]) => cube(GX + x, F + y, r, 17)), glassF(HIGH, wedgeGlass), wh.back,
      limeWedge(w[0], w[1], turnW), slit > 0 && (() => { const q = p => { const z = turn(p, turnW); return [w[0] + z[0], w[1] + z[1]]; }; return path(`M${pts([q([0, -4]), q([0, -4 + 11 * slit])])}`, {stroke: '#33521a', 'stroke-width': 1.8, 'stroke-linecap': 'round'}); })(), wh.front,
      kh.back, g({transform: `translate(${r1(kx)} ${r1(ky)}) rotate(-8)`}, path('M-26 4Q-20 -8 0 -9H46V4Z', {fill: 'url(#U-metal)', stroke: '#fff', 'stroke-width': .8}), n('rect', {x: 44, y: -9, width: 42, height: 11, rx: 4, fill: '#241d1f', stroke: '#0b0709'})), kh.front, sparkle([[GX + 34, F - 92, 6], [GX - 44, F - 74, 5]], bump(t, 6.6, 7, 7.3, 7.9))];
  }},
  {dur: 9.5, apart: true, cam: [180, 126, 1.2], still: 6.2, draw: t => {
    // Lime round the outside of the rim, then the outside edge is rolled in salt.
    const px = 246, wipeOn = ease(t, .4, 1.1) - ease(t, 2.9, 3.5), run = lin(t, 1.2, 2.8), over = bump(t, 3.5, 4.4, 6.6, 7.5), salted = lin(t, 4.5, 6.5), home = standing(GLASS, 122), rol = t > 4.5 && t < 6.5 ? t - 4.5 : 0;
    const G = {x: mix(home.x, px - 27, over), y: mix(home.y, F - 47 + Math.abs(Math.sin(rol * 6)) * -1.5, over) - 16 * Math.sin(over * Math.PI), r: 122 * over + 5 * Math.sin(rol * 6)};
    const hp = at(GLASS, G, [-1, -20]), hold = ease(t, 0, .5) - ease(t, 7.7, 8.4), h = hand(mix(-90, hp[0], hold), mix(130, hp[1], hold), -70, mix(140, 60, over), {s: .82, reach: 15, fingers: 3, tilt: G.r * .62});
    const a = Math.PI * (1.1 * run * 2 - .05), wx = home.x + 31 * Math.cos(Math.PI - a), wy = F - GLASS.h + 3 + 5 * Math.sin(a), w = [mix(400, wx, wipeOn), mix(30, wy, wipeOn)], lh = hand(w[0] + 24, w[1] - 8, 430, 20, {s: .7, reach: 13, fingers: 2});
    const rimPts = Array.from({length: 30}, (_, i) => { const u = i / 29 * 2 - 1; return [u * 28.6, -GLASS.h + 1 + 4.4 * (1 - u * u) + (i * 5 % 7) * .55, i]; });
    const crust = rimPts.filter(p => (p[2] * 7 % 30) / 30 < salted).map(([x, y, i]) => { const q = at(GLASS, G, [x, y]); return n('circle', {cx: r1(q[0]), cy: r1(q[1]), r: 1.5 + i % 2 * .5, fill: '#fff'}); });
    const wet = run > 0 && (() => { const q = rimPts.slice(0, Math.max(2, Math.round(30 * Math.min(1, run * 1.6)))).map(([x]) => at(GLASS, G, [x, -GLASS.h + 1 + 4.4 * (1 - (x / 28.6) ** 2)])); return path(`M${pts(q)}`, {stroke: '#cfe88a', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', opacity: r1(.75 * (1 - salted))}); })();
    return [shade(px, 50), n('ellipse', {cx: px, cy: F - 1, rx: 50, ry: 8, fill: '#e9e3e0', stroke: '#b9aeb0', 'stroke-width': 1}), n('ellipse', {cx: px, cy: F - 4, rx: 40, ry: 5.5, fill: '#fff'}), Array.from({length: 16}, (_, i) => n('circle', {cx: px - 34 + i * 4.5, cy: F - 5 + (i * 5 % 4) - 1.5, r: 1.1, fill: '#d8d2d4'})),
      shade(home.x, 32, .5 * (1 - over)), h.back, glassB(GLASS, G), glassF(GLASS, G), wet, crust, h.front, wipeOn > 0 && [lh.back, limeWedge(w[0], w[1], 90, .9), lh.front], sparkle([[home.x - 42, F - 60, 6], [home.x + 42, F - 38, 5]], bump(t, 8.2, 8.5, 8.9, 9.4))];
  }}];

window.BPArt = {...window.BPArt, fine: art(FINE), dry: art(DRY), stir: art(STIR), build: art(BUILD), muddle: art(MUDDLE), layer: art(LAYER), garnish: art(GARNISH)};
}
