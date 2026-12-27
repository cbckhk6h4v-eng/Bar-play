{
const D = window.DRINKS || [];
const byId = Object.fromEntries(D.map(d => [d.id, d]));
// Old links and saved data can still name a spec-book entry that has replaced a house drink.
const MOVED = window.DRINK_MOVED || {};
Object.entries(MOVED).forEach(([from, to]) => { if (byId[to]) byId[from] = byId[to]; });
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, f) { try { const v = localStorage.getItem('spec-' + k); return v ? JSON.parse(v) : f; } catch (e) { return f; } },
  set(k, v) { try { localStorage.setItem('spec-' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- classification ---------- */
// Alcohol-free is only ever set by hand (zero-data.js, or the tick box on a venue spec), never guessed.
const isZero = d => d.src === 'zero' || d.sec === 'Mocktail' || !!d.zero || (window.ZERO_IDS || []).includes(d.id);
const SECTIONS = [
  ['all', 'All drinks', d => true],
  ['menu', 'Current menu', d => (window.SCX?.menuIds() || []).includes(d.id)],
  ['venue', 'Venue specs', d => d.src === 'venue'],
  ['mine', 'My spec book', d => d.src === 'mine'],
  ['sig', 'House signatures', d => d.sec === 'Signature'],
  ['pro', 'Prosecco cocktails', d => d.sec === 'Prosecco'],
  ['hc', 'House classics', d => d.sec === 'House Classic'],
  ['shot', 'Shots and mocktails', d => d.sec === 'Shot' || d.sec === 'Mocktail'],
  ['zero', 'Alcohol-free', d => isZero(d)],
  ['book', 'Spec book', d => d.src === 'book']
];
const SPIRITS = [
  ['Gin', /\bgin\b|beefeater|tanqueray|sloe/i],
  ['Vodka', /vodka|absolut|kurant/i],
  ['Rum', /\brum\b|havana|goslings|wray|old j|tiki fire|malibu|cacha|jaloviina/i],
  ['Tequila', /tequila|el jimador|olmeca/i],
  ['Whisky', /whisk|bourbon|\brye\b|\bscotch|wild turkey|jack daniel|rittenhouse/i],
  ['Brandy and cognac', /brandy|cognac|calvados|martell|pisco|xant/i],
  ['Prosecco and Champagne', /prosecco|champagne/i],
  ['Liqueur-led', /./]
];
const spirits = d => {
  if (isZero(d)) return ['Alcohol-free'];
  const names = d.ings.map(i => i.n).join(' | ');
  const hit = SPIRITS.slice(0, -1).filter(([, r]) => r.test(names)).map(([n]) => n);
  if (!hit.length) return /juice|tea|lemonade|grenadine|cordial/i.test(names) && !/liqueur|schnapps|passo[aã]|kahl|amaretto|disaronno|baileys|campari|aperol|chartreuse|j.germeister|vermouth|cr.me|midori|pisang|chambord|drambuie|galliano|licor|b.n.dictine|framboise|st germain|coquelicot|pamplemousse|mandarine|fraise|briottet/i.test(names) ? ['Alcohol-free'] : ['Liqueur-led'];
  return hit;
};
const mtags = d => {
  const m = (d.method + ' ' + d.ings.map(i => i.n).join(' ')).toLowerCase();
  const t = [];
  if (/shake|blitz/.test(d.method.toLowerCase())) t.push('shake');
  if (/stir|roll/.test(d.method.toLowerCase())) t.push('stir');
  if (/build|pour/.test(d.method.toLowerCase())) t.push('build');
  if (/muddle|bash/.test(d.method.toLowerCase())) t.push('muddle');
  if (/blend/.test(d.method.toLowerCase())) t.push('blend');
  if (/layer|float|sink/.test(d.method.toLowerCase()) || d.ings.some(i => /float|sink|crown/i.test(i.n + i.a))) t.push('layer');
  if (/egg white|foam/.test(m) || d.prep.some(p => /foam/i.test(p))) t.push('egg');
  return t;
};
// Lower case without accents or apostrophes, so "creme" finds "crème" and "baileys" finds "Bailey's".
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '');
const prepD = d => { d.sp = spirits(d); d.mt = mtags(d); d.text = (d.name + ' ' + d.glass + ' ' + d.method + ' ' + d.garnish + ' ' + d.ice + ' ' + d.ings.map(i => i.n).join(' ')).toLowerCase(); d.text += ' ' + fold(d.text); };
D.forEach(prepD);

/* ---------- glass drawing ---------- */
const COLORS = [
  [/tomato/i, '#b8321f'], [/espresso|coffee|kahl|cola|jallu|black russian/i, '#3a1d12'],
  [/milk|cream|half|baileys|egg\b|ice cream|cacao blanc/i, '#efe1c6'],
  [/blue cura/i, '#3f9fd8'], [/menthe/i, '#7fd1a6'], [/midori|melon|sour apple|sourz|kiwi|pisang|apple liqueur/i, '#93c83e'],
  [/cranberry|grenadine|raspberr|strawberr|campari|cassis|hibiscus|chambord|framboise|blackberr|m[uû]re|cerise|heering|cherry brandy|lingonberry|coquelicot|blueberry/i, '#c4182f'],
  [/aperol|orange juice|blood/i, '#f2901d'], [/violette/i, '#b7a5dc'],
  [/pineapple|passion|peach|mango|banana|galliano|lemonade|ginger ale|ginger beer|pamplemousse/i, '#f1c84b'],
  [/bourbon|rye|whisk|\bscotch|brandy|cognac|calvados|port|vermouth|punt|dark rum|goslings|amaretto|disaronno|drambuie|j.germeister|turkey|sherry|tea/i, '#b5651d'],
  [/chartreuse|lime cordial|st germain|elderflower/i, '#d9e27a']
];
const liquid = d => {
  const ordered = [...d.ings].sort((a, b) => (parseFloat(b.ml || b.a) || 0) - (parseFloat(a.ml || a.a) || 0));
  for (const i of ordered) for (const [r, c] of COLORS) if (r.test(i.n)) return c;
  return '#e7eef0';
};
const gtype = g => {
  g = g.toLowerCase().split('+')[0]; // "Coupette + shot glass" is drawn as the coupette
  if (/teapot|teacup|cup and saucer|^cup/.test(g)) return 'cup';
  if (/pineapple/.test(g)) return 'pine';
  if (/flask/.test(g)) return 'flask';
  if (/urn/.test(g)) return 'urn';
  if (/julep/.test(g)) return 'julep';
  if (/tiki/.test(g)) return 'tiki';
  if (/mug|handled/.test(g)) return 'mug';
  if (/balloon/.test(g)) return 'balloon';
  if (/hurricane/.test(g)) return 'hurricane';
  if (/flute/.test(g)) return 'flute';
  if (/shooter|shot glass/.test(g)) return 'shot';
  if (/martini/.test(g)) return 'martini';
  if (/coup/.test(g)) return 'coupe';
  if (/wine|fsd|goblet/.test(g)) return 'wine';
  if (/sling/.test(g)) return 'sling';
  if (/highball|tall|pint|hi-ball/.test(g)) return 'high';
  return 'rocks';
};
// each shape: outline path, liquid clip path, ice area [x,y,w,h]
const SHAPES = {
  rocks:  {o:'M22 40 L26 112 Q27 118 33 118 L87 118 Q93 118 94 112 L98 40 Z', l:'M24 62 L26 112 Q27 118 33 118 L87 118 Q93 118 94 112 L96 62 Z', ice:[30,56,60,50]},
  high:   {o:'M30 14 L34 114 Q35 120 41 120 L79 120 Q85 120 86 114 L90 14 Z', l:'M31 34 L34 114 Q35 120 41 120 L79 120 Q85 120 86 114 L89 34 Z', ice:[36,28,48,84]},
  sling:  {o:'M36 8 L38 116 Q39 121 44 121 L76 121 Q81 121 82 116 L84 8 Z', l:'M37 28 L38 116 Q39 121 44 121 L76 121 Q81 121 82 116 L83 28 Z', ice:[41,22,38,92]},
  coupe:  {o:'M18 34 Q20 72 60 74 Q100 72 102 34 Z M58 74 L58 112 L40 118 L80 118 L62 112 L62 74', l:'M21 40 Q24 70 60 72 Q96 70 99 40 Z', ice:null},
  martini:{o:'M14 28 L60 78 L106 28 Z M58 78 L58 112 L40 118 L80 118 L62 112 L62 78', l:'M22 36 L60 76 L98 36 Z', ice:null},
  flute:  {o:'M46 8 Q44 60 52 78 Q60 86 68 78 Q76 60 74 8 Z M58 84 L58 112 L44 118 L76 118 L62 112 L62 84', l:'M47 22 Q46 60 53 76 Q60 84 67 76 Q74 60 73 22 Z', ice:null},
  wine:   {o:'M32 16 Q26 58 46 72 Q60 80 74 72 Q94 58 88 16 Z M58 78 L58 112 L42 118 L78 118 L62 112 L62 78', l:'M30 40 Q30 62 47 71 Q60 78 73 71 Q90 62 90 40 Z', ice:[40,40,40,28]},
  shot:   {o:'M40 56 L44 116 L76 116 L80 56 Z', l:'M41 68 L44 116 L76 116 L79 68 Z', ice:null},
  balloon:{o:'M38 22 Q14 60 36 84 Q60 98 84 84 Q106 60 82 22 Z M58 94 L58 112 L42 118 L78 118 L62 112 L62 94', l:'M24 60 Q22 76 38 86 Q60 96 82 86 Q98 76 96 60 Z', ice:null},
  hurricane:{o:'M38 10 Q30 30 40 50 Q48 64 40 84 Q38 96 52 100 L52 110 L40 118 L80 118 L68 110 L68 100 Q82 96 80 84 Q72 64 80 50 Q90 30 82 10 Z', l:'M36 28 Q32 40 40 50 Q48 64 40 84 Q38 96 52 100 L68 100 Q82 96 80 84 Q72 64 80 50 Q88 40 84 28 Z', ice:null},
  mug:    {o:'M34 30 L36 108 Q37 116 44 116 L76 116 Q83 116 84 108 L86 30 Z M86 48 Q104 50 102 70 Q100 88 84 88', l:'M35 52 L36 108 Q37 116 44 116 L76 116 Q83 116 84 108 L85 52 Z', ice:null},
  cup:    {o:'M26 56 Q28 100 60 102 Q92 100 94 56 Z M94 64 Q110 66 106 80 Q102 90 90 88 M16 108 Q60 120 104 108', l:'M28 66 Q32 98 60 100 Q88 98 92 66 Z', ice:[38,64,44,24]},
  julep:  {o:'M28 26 L32 110 Q33 118 40 118 L80 118 Q87 118 88 110 L92 26 Z', l:'M29 40 L32 110 Q33 118 40 118 L80 118 Q87 118 88 110 L91 40 Z', ice:[34,34,52,78], metal:true},
  tiki:   {o:'M34 18 L36 116 L84 116 L86 18 Z M44 44 h10 v8 h-10z M66 44 h10 v8 h-10z M46 74 h28 v8 h-28z', l:'M35 30 L36 116 L84 116 L85 30 Z', ice:null, metal:true},
  pine:   {o:'M34 40 Q20 80 40 114 Q60 124 80 114 Q100 80 86 40 Z M44 40 L36 10 L54 32 L60 4 L66 32 L84 10 L76 40', l:'M32 54 Q22 82 40 112 Q60 122 80 112 Q98 82 88 54 Z', ice:null, metal:true},
  flask:  {o:'M50 10 L50 46 L24 106 Q22 116 32 116 L88 116 Q98 116 96 106 L70 46 L70 10 Z', l:'M40 72 L24 106 Q22 116 32 116 L88 116 Q98 116 96 106 L80 72 Z', ice:null},
  urn:    {o:'M30 30 Q24 74 34 112 L86 112 Q96 74 90 30 Z M90 44 Q106 50 102 70 Q98 86 88 86 M50 30 L50 20 L70 20 L70 30', l:'M29 50 Q26 80 34 110 L86 110 Q94 80 91 50 Z', ice:[36,48,48,56], metal:true}
};
let gid = 0;
const glassSVG = (d, big) => {
  const t = gtype(d.glass), s = SHAPES[t], c = liquid(d), id = 'g' + (gid++);
  const ice = (d.ice || '').toLowerCase();
  let iceMarks = '';
  if (s.ice && !/^none|^-/.test(ice) && ice) {
    const [x, y, w, h] = s.ice;
    if (/crush/.test(ice)) { for (let i = 0; i < 22; i++) { const px = x + (i * 37 % w), py = y + (i * 23 % h); iceMarks += `<circle cx="${px}" cy="${py}" r="3.2" fill="#fff" opacity=".55"/>`; } }
    else { for (let i = 0; i < 4; i++) { const px = x + (i % 2) * (w / 2.2) + 4, py = y + Math.floor(i / 2) * (h / 2.4) + 2; iceMarks += `<rect x="${px}" y="${py}" width="${Math.min(22, w / 2.3)}" height="${Math.min(20, h / 2.6)}" rx="4" fill="#fff" opacity=".45" stroke="#fff" stroke-opacity=".8"/>`; } }
  }
  const glassFill = s.metal ? '#c98a4b' : 'rgba(255,255,255,.18)';
  const shadow = `<ellipse cx="60" cy="122" rx="38" ry="4" fill="#000" opacity=".18"/>`;
  return `<svg viewBox="0 0 120 128" role="img" aria-label="${esc(d.glass)}">${shadow}<defs><clipPath id="${id}"><path d="${s.l}"/></clipPath><linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".78"/></linearGradient></defs>
  <path d="${s.o}" fill="${glassFill}" stroke="${big ? '#fff' : 'currentColor'}" stroke-opacity="${big ? .9 : .45}" stroke-width="2.2" stroke-linejoin="round"/>
  ${s.metal ? '' : `<path d="${s.l}" fill="url(#${id}l)"/><g clip-path="url(#${id})">${iceMarks}<rect x="0" y="0" width="30" height="128" fill="#fff" opacity=".12" transform="skewX(-8)"/></g>`}
  </svg>`;
};

/* ---------- photos ---------- */
const PH = window.PHOTOS || {}, PFOR = window.PHOTO_FOR || {};
const photoOf = d => PH[PFOR[d.id]];
const pic = (d, opts = {}) => {
  const p = photoOf(d);
  const tag = opts.tag ? `<span class="tag">${esc(opts.tag)}</span>` : '';
  if (p) return `<div class="ph"><img src="${esc(p.f)}" alt="${esc(d.name)}" loading="${opts.eager ? 'eager' : 'lazy'}" decoding="async">${tag}</div>`;
  return `<div class="ph" style="--tint:color-mix(in srgb,${liquid(d)} 14%,var(--soft))">${glassSVG(d)}${tag}</div>`;
};
const credit = d => {
  const p = photoOf(d);
  return p ? `<p class="credit">Photo: <a href="${esc(p.src)}" target="_blank" rel="noopener">${esc(p.by || 'Wikimedia Commons')}</a>, ${esc(p.lic)}${p.alt ? ', ' + esc(p.alt) : ''}</p>` : '';
};

/* ---------- amounts ---------- */
const ozOf = i => {
  if (i.oz) return i.oz + ' oz';
  const m = /^(\d+(?:\.\d+)?)ml/.exec(i.a || '');
  if (m) { const q = Math.round(parseFloat(m[1]) / 29.57 * 4) / 4; const w = Math.floor(q), f = q - w; const fr = {0:'',.25:'¼',.5:'½',.75:'¾'}[f]; return (w ? w : '') + (fr || (w ? '' : '0')) + ' oz'; }
  return i.a;
};
const amt = (i, u) => {
  if (u === 'oz') return /\d+(\.\d+)?ml/.test(i.a) || i.oz ? ozOf(i) : i.a;
  if (u === 'cl') { if (i.cl) return i.cl + ' cl'; const m = /^(\d+(?:\.\d+)?)ml/.exec(i.a || ''); return m ? (Math.round(parseFloat(m[1]) / 10 * 100) / 100) + ' cl' : i.a; }
  if (i.ml) return /^\d/.test(i.ml) ? i.ml + 'ml' : i.ml;
  return i.a;
};

/* ---------- techniques ---------- */
const TECH = {
  shake: {t:'Shake', how:['Build in the small tin, cheapest ingredients first, spirits last.','Fill the small tin with fresh cubed ice, then seal the big tin over it at a slight angle.','Shake hard over your shoulder for 10 to 12 seconds, until the tin frosts.','Break the seal with the heel of your hand where the tins meet.'], miss:['Shaking with too little ice gives a watery drink.','Never shake fizz: top it after straining.'], q:'how to shake a cocktail boston shaker', pic:'shake'},
  dry: {t:'Dry shake and blitz', how:['Used for egg white drinks to build a thick foam.','Dry shake: shake hard with no ice for about 10 seconds, then add ice to the small tin and shake again.','Blitz (house way): blend everything for 3 seconds, pour into the small tin, add ice to it, then shake.','Fine strain so the foam sits smooth and tight.'], miss:['Use pasteurised egg white and check guest allergies.','Ice in the first shake kills the foam.'], q:'dry shake egg white cocktail technique', pic:'shake'},
  stir: {t:'Stir', how:['For spirit-only drinks you want silky and clear.','Add ingredients to a chilled mixing glass and fill with cubed ice.','Hold the barspoon between your fingers and spin it around the inside edge; the ice should turn, not splash.','20 to 30 seconds is usual; the house short stirs (Negroni, Godfather) stop at 5 seconds over an ice ball.'], miss:['Over-stirring drowns the drink: it should keep a bite.','Never shake a drink the spec says to stir.'], q:'how to stir a cocktail barspoon technique', pic:'stir'},
  julep: {t:'Julep strain', how:['Sit the julep strainer, bowl down, inside the mixing glass.','Hold it in with your index finger and pour in one smooth stream.'], miss:['Tipping too fast lets ice slip past.'], q:'julep strainer how to use', pic:'strain'},
  fine: {t:'Fine strain', how:['Hawthorne strainer on the tin, a fine tea strainer held over the glass.','Catches ice shards, pulp, herbs and fruit seeds.','Used for every drink served up in a coupe or martini glass.'], miss:['Forgetting it leaves ice chips floating on the surface.'], q:'double strain fine strain cocktail', pic:'strain'},
  strain: {t:'Strain', how:['Hawthorne strainer on the tin, spring facing the glass.','Pour over fresh ice in the serving glass, never the shaking ice.'], miss:['Gate the strainer closed with a finger to stop ice slipping through.'], q:'hawthorne strainer technique', pic:'strain'},
  dirty: {t:'Dirty pour', how:['Pour the whole tin, shaking ice and all, straight into the glass.','Top up with fresh ice (crushed if the spec says) so the glass looks full.'], miss:['Only for drinks specced that way, since the ice is already part-melted.'], q:'dirty dump cocktail pour', pic:'pour'},
  build: {t:'Build', how:['Make the drink in the glass it is served in.','Fill the glass with ice first, then add spirits, then mixers.','Give it a gentle lift with the barspoon if the spec says stir.'], miss:['Too little ice melts fast and leaves a flat, short drink.'], q:'how to build a highball cocktail', pic:'pour'},
  muddle: {t:'Muddle and bash', how:['Press fruit or sugar firmly with a twist to release juice and oils.','With mint, press gently: you want the oils, not torn green shreds.','Bash means a firmer press for limes in a Mojito or Caipirinha.'], miss:['Shredding mint makes the drink bitter.'], q:'how to muddle mint and lime cocktail', pic:'muddle'},
  churn: {t:'Churn', how:['Fill the glass with crushed ice over the base.','Push the barspoon to the bottom and spin it between your palms while lifting.','Cap with more crushed ice so it domes over the rim.'], miss:['Not churning leaves the sugar and spirit at the bottom.'], q:'swizzle churn crushed ice cocktail', pic:'stir'},
  float: {t:'Float, crown and layer', how:['Pour slowly over the back of a barspoon held just above the surface.','Heavier, sweeter liquids sink; lighter spirits and cream sit on top.','Layered shots (B52) go in order from heaviest to lightest.'], miss:['Pouring too fast punches through the layer.'], q:'how to layer a shot barspoon float', pic:'layer'},
  sink: {t:'Sink and bleed', how:['Pour heavy syrups like grenadine or a liqueur straight in last.','They fall through the drink and settle, giving the sunrise or bleed effect.'], miss:['Stirring after the sink ruins the look.'], q:'tequila sunrise grenadine sink technique', pic:'layer'},
  blend: {t:'Blend', how:['Add ingredients, then cover the liquid with crushed ice.','Blend about 15 seconds until smooth with no chunks.','Pour into a chilled goblet or hurricane glass.'], miss:['Too much ice makes it too thick to pour; too little makes it watery.'], q:'frozen daiquiri blender technique', pic:'blend'},
  roll: {t:'Roll', how:['Pour the drink back and forth between two tins 4 or 5 times.','Mixes and chills tomato drinks without making them frothy.'], miss:['Shaking tomato juice turns it thin and foamy.'], q:'rolling a bloody mary technique', pic:'pour'},
  rinse: {t:'Rinse', how:['Coat the inside of the glass with absinthe, crushed ice and cold water while you mix.','Throw out the ice and liquid before straining the drink in.'], miss:['Leaving the rinse liquid in overpowers the drink.'], q:'absinthe rinse sazerac', pic:'pour'},
  soak: {t:'Soak', how:['Sit the sugar cube on a napkin and dash bitters on until it is soaked through.','Drop it into the glass, then build or muddle as the spec says.'], miss:['Soaking in your hand makes a mess and a sticky glass.'], q:'champagne cocktail sugar cube bitters', pic:'layer'},
  flame: {t:'Flambé and lit garnish', how:['Merry Gang: torch the citrus discs, bitters, sugar and cinnamon in the pan, then cool with the Disaronno.','Tiki garnishes: a little overproof rum in a passion fruit shell, lit at the table.'], miss:['Keep the torch away from bottles and hair, and never leave a flame unattended.'], q:'flaming garnish cocktail safety', pic:'flame'},
  smoke: {t:'Smoke and dry ice', how:['Smoked Old Fashioned: fill the flask with smoke from the gun and stopper it to serve.','Fudged Up: dry ice with a splash of boiling water in the outer glass makes fog.'], miss:['Dry ice must never touch skin or go in the drink the guest sips.'], q:'cocktail smoking gun technique', pic:'flame'},
  foam: {t:'Foams and the cream siphon', how:['Mix the foam base, pour it into the siphon, charge with N2O chargers and shake.','Spiral it on top of the finished drink from the outside in.'], miss:['Over-charging splits the foam; keep the siphon cold.'], q:'cocktail foam cream siphon egg white', pic:'layer'},
  rim: {t:'Salt and sugar rims', how:['Wipe the outside rim with a citrus wedge.','Roll the outside edge in salt or sugar; keep it off the inside of the glass.','Half rims let the guest choose.'], miss:['Dipping the whole rim straight down puts salt in the drink.'], q:'how to rim a glass with salt cocktail', pic:'pour'}
};
const techFor = d => {
  const m = d.method.toLowerCase(), all = (m + ' ' + d.ings.map(i => i.n + ' ' + i.a).join(' ') + ' ' + d.garnish + ' ' + d.prep.join(' ')).toLowerCase();
  const t = [];
  if (/dry shake|blitz/.test(m)) t.push('dry');
  if (/shake/.test(m)) t.push('shake');
  if (/stir/.test(m)) t.push('stir');
  if (/julep strain/.test(m)) t.push('julep');
  if (/fine strain/.test(m)) t.push('fine'); else if (/strain/.test(m)) t.push('strain');
  if (/dirty/.test(m)) t.push('dirty');
  if (/build|pour/.test(m)) t.push('build');
  if (/muddle|bash/.test(m)) t.push('muddle');
  if (/churn/.test(m)) t.push('churn');
  if (/float|layer|crown/.test(m + all)) t.push('float');
  if (/sink|bleed|bled/.test(all)) t.push('sink');
  if (/blend/.test(m)) t.push('blend');
  if (/roll/.test(m)) t.push('roll');
  if (/rinse/.test(all)) t.push('rinse');
  if (/soak/.test(m + all)) t.push('soak');
  if (/flamb|lit|on fire|flamed/.test(all)) t.push('flame');
  if (/smok|dry ice/.test(all)) t.push('smoke');
  if (/foam/.test(all)) t.push('foam');
  if (/rim/.test(d.garnish.toLowerCase())) t.push('rim');
  return [...new Set(t)];
};

/* tech pictures */
const TPIC = {
  shake: `<svg viewBox="0 0 120 140"><g class="anim-shake"><path d="M44 20 L40 70 L80 70 L76 20 Z" fill="#c9ccd1" stroke="currentColor" stroke-width="2"/><path d="M38 66 L34 126 Q34 130 38 130 L82 130 Q86 130 86 126 L82 66 Z" fill="#e3e5e8" stroke="currentColor" stroke-width="2"/><path d="M40 80 h40" stroke="#fff" stroke-width="4" opacity=".7"/></g></svg>`,
  stir: `<svg viewBox="0 0 120 140"><path d="M30 40 L34 126 Q35 132 42 132 L78 132 Q85 132 86 126 L90 40 Z" fill="rgba(180,200,210,.3)" stroke="currentColor" stroke-width="2"/><g opacity=".7"><rect x="42" y="78" width="16" height="15" rx="3" fill="#fff"/><rect x="62" y="96" width="16" height="15" rx="3" fill="#fff"/><rect x="44" y="104" width="14" height="14" rx="3" fill="#fff"/></g><path d="M44 74 Q60 82 76 74 L76 126 L44 126 Z" fill="#b5651d" opacity=".5"/><g class="anim-stir"><line x1="62" y1="8" x2="60" y2="122" stroke="currentColor" stroke-width="3"/><circle cx="62" cy="8" r="4" fill="currentColor"/></g></svg>`,
  strain: `<svg viewBox="0 0 120 140"><g transform="rotate(-35 60 50)"><path d="M40 10 L36 70 L84 70 L80 10 Z" fill="#e3e5e8" stroke="currentColor" stroke-width="2"/><path d="M34 70 Q60 80 86 70" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="3 3"/></g><g class="anim-drip"><circle cx="70" cy="92" r="3" fill="#c4182f"/><circle cx="66" cy="100" r="2.5" fill="#c4182f"/></g><path d="M36 104 Q38 124 60 126 Q82 124 84 104 Z" fill="rgba(196,24,47,.35)" stroke="currentColor" stroke-width="2"/></svg>`,
  pour: `<svg viewBox="0 0 120 140"><g transform="rotate(-50 40 30)"><rect x="26" y="6" width="22" height="56" rx="6" fill="#3a7d52" stroke="currentColor" stroke-width="2"/><rect x="32" y="-10" width="10" height="18" fill="#3a7d52" stroke="currentColor" stroke-width="2"/></g><g class="anim-drip"><rect x="63" y="50" width="4" height="22" rx="2" fill="#f1c84b"/></g><path d="M40 60 L44 130 L86 130 L90 60 Z" fill="rgba(241,200,75,.3)" stroke="currentColor" stroke-width="2"/><rect x="50" y="80" width="14" height="14" rx="3" fill="#fff" opacity=".7"/><rect x="66" y="96" width="14" height="14" rx="3" fill="#fff" opacity=".7"/></svg>`,
  muddle: `<svg viewBox="0 0 120 140"><g class="anim-down"><rect x="54" y="4" width="12" height="70" rx="6" fill="#b5651d" stroke="currentColor" stroke-width="2"/><rect x="50" y="70" width="20" height="14" rx="4" fill="#8a4a14"/></g><path d="M30 60 L34 128 L86 128 L90 60 Z" fill="rgba(147,200,62,.18)" stroke="currentColor" stroke-width="2"/><path d="M42 118 q8 -10 16 0 q8 -10 16 0" fill="#3f8f3a"/><path d="M46 124 h28" stroke="#93c83e" stroke-width="6" stroke-linecap="round"/></svg>`,
  layer: `<svg viewBox="0 0 120 140"><path d="M38 40 L44 128 L76 128 L82 40 Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M42 100 L44 128 L76 128 L78 100 Z" fill="#3a1d12"/><path d="M40 72 L42 100 L78 100 L80 72 Z" fill="#efe1c6"/><path d="M39 56 L40 72 L80 72 L81 56 Z" fill="#f2901d" opacity=".85"/><g class="anim-drip"><line x1="64" y1="18" x2="64" y2="34" stroke="#f2901d" stroke-width="3"/></g><path d="M50 40 q14 -10 28 0" fill="none" stroke="currentColor" stroke-width="3"/></svg>`,
  blend: `<svg viewBox="0 0 120 140"><path d="M36 14 L42 92 L78 92 L84 14 Z" fill="rgba(196,24,47,.3)" stroke="currentColor" stroke-width="2"/><g class="anim-spin"><path d="M50 84 L70 84 M60 74 L60 94" stroke="currentColor" stroke-width="4"/></g><rect x="34" y="92" width="52" height="34" rx="6" fill="#555" stroke="currentColor" stroke-width="2"/><circle cx="60" cy="110" r="6" fill="#ffcf3a"/></svg>`,
  flame: `<svg viewBox="0 0 120 140"><path d="M34 96 Q60 120 86 96 Z" fill="#f1c84b" stroke="currentColor" stroke-width="2"/><g class="anim-flick"><path d="M60 92 Q44 70 58 50 Q56 66 66 60 Q62 44 72 34 Q70 58 78 70 Q80 88 60 92 Z" fill="#ff8a1f"/><path d="M60 90 Q52 76 60 66 Q62 76 68 74 Q70 86 60 90 Z" fill="#ffcf3a"/></g></svg>`
};
const techPic = k => TPIC[TECH[k]?.pic] || TPIC.pour;

/* ---------- steps ---------- */
const TOPRE = /top|fill|float|sink|crown|shot glass/i;
const isTop = i => TOPRE.test(i.a) || /\((float|sink|top)\)/i.test(i.n);
const secsFor = s => /blitz/i.test(s) ? 3 : /dry shake/i.test(s) ? 10 : /shake/i.test(s) ? 12 : /blend/i.test(s) ? 15 : /stir/i.test(s) && !/gently|5 seconds/i.test(s) ? 25 : /5 seconds/i.test(s) ? 5 : 0;
const line = i => `${amt(i, 'ml')} ${i.n}`.trim();
// The glass as it reads in a sentence: "Chilled Martini / Coupe" is "martini glass".
const glassWord = s => s.split(/[\/(,]/)[0].trim().toLowerCase().replace(/^chilled /, '').replace(' + ', ' and ')
  .replace(/(martini|rocks|sling|hurricane|fsd)$/, '$1 glass').replace(/\b(irish|dalek)\b/, w => w[0].toUpperCase() + w.slice(1)).replace('fsd', 'FSD');
const genSteps = d => {
  const m = d.method.toLowerCase(), g = glassWord(d.glass), ice = d.ice.toLowerCase();
  const up = /^none|^-/.test(ice) || !ice;
  const S = [];
  const hot = up && /mug/.test(g);
  S.push(hot ? {s: `Warm the ${g}`, tip: 'Fill it with hot water while you get the rest ready, then tip it out just before you pour.'} : up ? {s: `Chill the ${g}`, tip: 'Fill it with ice and water while you build, then tip it out just before you pour.'} : {s: `Grab a ${g}`, tip: `It will be served on ${ice.split('/')[0].trim()} ice.`});
  const base = d.ings.filter(i => !isTop(i));
  const tops = d.ings.filter(isTop);
  if (/soak/.test(m)) { S.push({s: 'Soak the sugar cube with the bitters', tip: 'On a napkin, until it is soaked through.', tech: 'soak'}); }
  if (/rinse/.test(m)) S.push({s: 'Rinse the glass with absinthe', tip: 'Absinthe, crushed ice and cold water in the glass while you mix; discard before straining.', tech: 'rinse'});
  if (/muddle|bash/.test(m)) {
    const mud = base.filter(i => /wedge|leaves|mint|fruit|berr|sugar|cucumber|pur[eé]e|strawberr|raspberr/i.test(i.n));
    S.push({s: `Muddle ${mud.map(i => i.n.toLowerCase()).join(', ') || 'the fruit'}`, tip: 'Firm twist for limes, gentle press for mint.', tech: 'muddle'});
  }
  if (/blend/.test(m) && !/shake/.test(m)) {
    S.push({s: 'Add to the blender', list: base.map(line)});
    S.push({s: 'Blend until smooth', tip: 'Cover the liquid with crushed ice and blend about 15 seconds.', t: 15, tech: 'blend'});
    S.push({s: `Pour into the ${g}`});
  } else if (/shake/.test(m)) {
    S.push({s: 'Build in the small tin', list: base.map(line), tip: 'Cheapest first, spirits last, so a mistake costs less.'});
    if (/dry shake|blitz/.test(m)) S.push({s: 'Dry shake, no ice', tip: 'About 10 seconds to whip the egg white. House way: blitz 3 seconds in the blender.', t: 10, tech: 'dry'});
    S.push({s: 'Add ice to the small tin and shake hard', tip: 'Fill the small tin with cubed ice, seal the big tin over it, then shake until the tin frosts.', t: 12, tech: 'shake'});
    if (/dirty/.test(m)) S.push({s: 'Dirty pour everything into the glass', tip: 'Ice and all, then top with fresh ice.', tech: 'dirty'});
    else if (/fine strain/.test(m)) S.push({s: up ? 'Fine strain into the chilled glass' : 'Fine strain over fresh ice', tip: 'Hawthorne on the tin, tea strainer over the glass.', tech: 'fine'});
    else S.push({s: up ? 'Strain into the chilled glass' : 'Strain over fresh ice', tech: 'strain'});
  } else if (/stir|roll/.test(m) && !/build/.test(m)) {
    S.push({s: 'Add to the mixing glass', list: base.map(line)});
    if (/roll/.test(m)) S.push({s: 'Roll between two tins', tip: '4 or 5 times, gently. Do not shake.', tech: 'roll'});
    else S.push({s: 'Fill with ice and stir', tip: 'Smooth and quiet, until ice cold. Keep a bite; do not drown it.', t: 25, tech: 'stir'});
    S.push({s: /julep/.test(m) ? 'Julep strain into the glass' : (up ? 'Strain into the chilled glass' : 'Strain over fresh ice'), tech: /julep/.test(m) ? 'julep' : 'strain'});
  } else {
    if (!up) S.push({s: `Fill the glass with ${/crush/.test(ice) ? 'crushed' : 'cubed'} ice`});
    if (/layer/.test(m)) S.push({s: 'Layer in this order', list: base.map(line), tip: 'Over the back of a barspoon, slowly.', tech: 'float'});
    else S.push({s: 'Pour into the glass', list: base.map(line)});
    if (/churn/.test(m)) S.push({s: 'Churn', tip: 'Spin the barspoon from the bottom up, then cap with crushed ice.', tech: 'churn'});
    if (/stir/.test(m)) S.push({s: /gently|slowly/.test(m) ? 'Stir gently' : 'Stir', tip: hot ? 'A few turns to mix.' : 'A few turns to mix and chill.', tech: 'stir'});
  }
  tops.forEach(i => {
    const fl = /float|crown/i.test(i.n + i.a), sk = /sink/i.test(i.n + i.a);
    const n = i.n.replace(/\s*\((float|sink|top)\)/i, '');
    S.push({s: /shot glass/i.test(i.a) ? `Serve ${n} alongside` : `${fl ? 'Float' : sk ? 'Sink' : 'Top with'} ${n}`, tip: /shot glass/i.test(i.a) ? 'Pour it into the shot glass.' : (/^\d/.test(i.a) ? amt(i, 'ml') : ''), tech: fl ? 'float' : sk ? 'sink' : ''});
  });
  if (/churn/.test(m) && !S.some(x => x.tech === 'churn')) S.push({s: 'Churn and cap with crushed ice', tech: 'churn'});
  S.push({s: d.garnish && !/^none/i.test(d.garnish) ? `Garnish: ${d.garnish}` : 'Serve', tip: d.garnish && !/^none/i.test(d.garnish) ? 'Then serve.' : 'No garnish on this one.'});
  return S;
};
const sheetSteps = d => {
  const parts = d.steps.join(' ').split(/(?<=\.)\s+/).filter(Boolean);
  return [{s: 'Gather the spec', list: d.ings.map(line)}, ...parts.map(p => ({s: p.replace(/\.$/, ''), tip: /\bshake\b/i.test(p) ? 'Ice goes in the small tin with the ingredients. Seal the big tin over it.' : '', t: secsFor(p), tech: techFor({method: p, ings: [], garnish: '', prep: []})[0] || ''}))];
};
const stepsOf = d => d.steps.length ? sheetSteps(d) : genSteps(d);

/* ---------- views ---------- */
let sec = store.get('sec', 'all');
const secChips = $('#secchips');
secChips.innerHTML = SECTIONS.map(([k, l]) => `<button class="chip" type="button" data-s="${k}" aria-pressed="${k === sec}">${l}</button>`).join('');
$('#fspirit').innerHTML += [...SPIRITS.map(s => s[0]), 'Alcohol-free'].map(s => `<option>${s}</option>`).join('');
const sOrder = {Venue: -1, Mine: 6, Signature: 0, Prosecco: 1, 'House Classic': 2, Shot: 3, Mocktail: 4, 'Alcohol-free': 4.5, 'Spec book': 5};
const secLabel = d => d.src === 'venue' ? 'Venue spec' : d.src === 'mine' ? 'My spec book' : d.src === 'zero' ? 'Alcohol-free' : d.src === 'book' ? `Spec book p.${d.page}` : ({Signature: 'House signature', Prosecco: 'House prosecco', 'House Classic': 'House classic', Shot: 'House shot', Mocktail: 'House mocktail'}[d.sec]);
let shown = [], most = 24, asked = '';
const PAGE = 24;
const renderList = () => {
  const q = $('#q').value.trim(), sp = $('#fspirit').value, me = $('#fmethod').value;
  const f = (SECTIONS.find(s => s[0] === sec) || SECTIONS[0])[2];
  if (!SECTIONS.some(s => s[0] === sec)) sec = 'all';
  // Changing what is asked for goes back to the first page; anything else keeps the drinks already on screen.
  const ask = [sec, q, sp, me].join('|'); if (ask !== asked) { asked = ask; most = PAGE; }
  const found = window.BPFind.filter(D.filter(d => f(d) && (!sp || d.sp.includes(sp)) && (!me || d.mt.includes(me))), q, d => d.text);
  shown = [...found.list].sort((a, b) => (sOrder[a.sec] - sOrder[b.sec]) || (a.src === 'book' && b.src === 'book' ? a.page - b.page : 0));
  $('#count').textContent = `${shown.length} drink${shown.length === 1 ? '' : 's'}${found.close && shown.length ? ', closest matches' : ''}`;
  $('#list').innerHTML = shown.slice(0, most).map(d => `<a class="card" href="#${d.id}">${pic(d)}<span><b>${esc(d.name)}</b><small>${esc(d.glass.split(/[\/(,]/)[0].trim())} · ${esc(d.method)}</small><small>${esc(secLabel(d))}</small></span></a>`).join('') || '<p class="muted">Nothing matches. Try fewer words or another collection.</p>';
  const left = shown.length - most;
  $('#more').innerHTML = left > 0 ? `<button type="button" class="btn alt" id="showmore">Show ${Math.min(PAGE * 2, left)} more</button>` : '';
};
$('#list').insertAdjacentHTML('afterend', '<div id="more" class="more"></div>');
$('#more').addEventListener('click', e => { if (!e.target.closest('button')) return; const from = most; most += PAGE * 2; renderList(); $('#list').children[from]?.focus({preventScroll: true}); });
secChips.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sec = b.dataset.s; store.set('sec', sec); secChips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderList(); });
['#q', '#fspirit', '#fmethod'].forEach(s => $(s).addEventListener('input', renderList));
{
  const used = {};
  D.forEach(d => { const k = PFOR[d.id]; if (k && PH[k]) (used[k] = used[k] || []).push(d.name); });
  $('#credits').innerHTML = Object.keys(used).sort().map(k => { const p = PH[k]; return `<li>${esc(k)}: <a href="${esc(p.src)}" target="_blank" rel="noopener">${esc(p.by || 'Wikimedia Commons')}</a>, ${esc(p.lic)}</li>`; }).join('') || '<li>No photos yet.</li>';
}
addEventListener('claude:export', e => e.detail.setRows('#list', D.map(d => ({Drink: d.name, Collection: secLabel(d), Glass: d.glass, Ice: d.ice, Method: d.method, Ingredients: d.ings.map(line).join('; '), Garnish: d.garnish, Notes: d.notes.join(' ')}))));

let unit = store.get('unit', 'ml');
// Notes comparing the two versions of the house spec sheets are for managers, not for service.
const INTERNAL = /Cardiff|\brevised\b|the sheet (gives only|says)/i;
const notesFor = d => document.documentElement.dataset.mode === 'manager' ? d.notes : d.notes.filter(n => !INTERNAL.test(n));
const renderDrink = d => {
  const steps = stepsOf(d), techs = techFor(d);
  const twin = d.twin.map(id => byId[id]).filter(Boolean);
  const units = d.page ? ['ml', 'cl', 'oz'] : ['ml', 'oz'];
  if (!units.includes(unit)) unit = 'ml';
  const v = $('#v-drink');
  v.innerHTML = `<div class="dhead"><div class="wrap"><div>${pic(d, {eager: true})}</div><div>
   <div class="tag">${esc(secLabel(d))}</div>
   <h2>${esc(d.name)}</h2>
   <div class="facts"><div><span>Glass</span><b>${esc(d.glass)}</b></div><div><span>Ice</span><b>${esc(d.ice || 'None')}</b></div><div><span>Method</span><b>${esc(d.method)}</b></div><div><span>Garnish</span><b>${esc(d.garnish || 'None')}</b></div></div>
   ${window.SCX?.drinkTop?.(d) || ''}
   <h3>Spec <span class="units" role="group" aria-label="Units">${units.map(u => `<button type="button" data-u="${u}" aria-pressed="${u === unit}">${u}</button>`).join('')}</span></h3>
   <table><tbody>${d.ings.map(i => `<tr><td class="num">${esc(amt(i, unit))}</td><td>${esc(i.n)}</td></tr>`).join('')}</tbody></table>
   ${d.src === 'house' && !d.page && unit === 'oz' ? '<p class="src">Ounces are rounded from the house ml spec; pour the ml.</p>' : ''}
   <div class="actions"><button class="btn" type="button" id="coachme">Coach me through it</button><a class="btn alt" href="#quiz-${d.id}">Quiz me on this</a>${window.SCX?.drinkActions(d) || ''}</div>
  </div></div></div>
  <div class="wrap dbody"><div>
   <h3>Method</h3>
   <ol class="steps">${steps.map(s => `<li><span><b>${esc(s.s)}</b>${s.list ? `<br>${s.list.map(esc).join('<br>')}` : ''}${s.tip ? `<br><span class="muted">${esc(s.tip)}</span>` : ''}</span></li>`).join('')}</ol>
   ${techs.length ? `<div class="techs">${techs.map(k => `<a href="#tech-${k}">${esc(TECH[k].t)}</a>`).join('')}</div>` : ''}
  </div><div>
   ${window.SCX?.drinkInfo(d) || ''}
   ${d.optional ? `<div class="note"><b>Variations.</b> ${esc(d.optional)}</div>` : ''}
   ${d.prep.map(p => `<div class="note"><b>Prep.</b> ${esc(p)}</div>`).join('')}
   ${notesFor(d).map(p => `<div class="note"><b>${INTERNAL.test(p) ? 'Spec history, managers only.' : 'Spec note.'}</b> ${esc(p)}</div>`).join('')}
   ${twin.length ? `<div class="note"><b>Also in the ${d.src === 'book' ? 'house menu' : 'spec book'}:</b> ${twin.map(t => `<a href="#${t.id}">${esc(t.name)}${t.page ? ' (p.' + t.page + ')' : ''}</a>`).join(', ')}. ${d.src === 'book' ? 'Behind the bar, serve the house spec.' : 'Compare the two so you know the difference.'}</div>` : ''}
   <p class="src">${d.src === 'venue' ? 'Venue spec added in the manager app.' : d.src === 'mine' ? 'Your own spec. Only you can see it.' : d.page ? `From the spec book, page ${d.page}.` : d.from === 'cheat' ? 'From the house cheat sheet (1 shot = 25ml).' : 'From the house spec sheets.'}</p>
   ${credit(d)}
   ${window.SCX?.drinkMore?.(d) || ''}
  </div></div>`;
  if (d.src === 'zero') v.querySelector('p.src:last-of-type').textContent = 'A suggested alcohol-free spec, written for Bar Play.';
  v.querySelector('#coachme').addEventListener('click', () => openCoach(d));
  v.querySelector('.units').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (!b) return; unit = b.dataset.u; store.set('unit', unit); renderDrink(d); });
};

/* ---------- coach ---------- */
let cs = null;
/* Opening the coach adds a step to the phone's history, so Back closes it and stays on the drink.
   Everything behind it is inert while it is open: focus and screen readers stay in the coach. */
const BEHIND = () => [...document.body.children].filter(e => e.id !== 'coach' && e.id !== 'toast' && !/^(SCRIPT|LINK|STYLE)$/.test(e.tagName));
const openCoach = d => {
  cs = {d, steps: stepsOf(d), i: 0}; $('#coach').classList.add('on'); $('#cname').textContent = d.name;
  BEHIND().forEach(e => { if (!e.inert) { e.inert = true; e.dataset.coachInert = ''; } });
  history.pushState({...history.state, coach: true}, ''); drawCoach(); $('#cnext').focus();
};
const shutCoach = () => {
  if (!cs) return;
  $('#coach').classList.remove('on'); stopTimer(); cs = null;
  document.querySelectorAll('[data-coach-inert]').forEach(e => { e.inert = false; delete e.dataset.coachInert; });
  $('#coachme')?.focus({preventScroll: true});
};
const closeCoach = () => { if (!cs) return; shutCoach(); if (history.state?.coach) history.back(); };
addEventListener('popstate', shutCoach);
addEventListener('hashchange', shutCoach);
let tick = null;
const stopTimer = () => { clearInterval(tick); tick = null; };
// Three short beeps and a buzz when the time is up. The sound has to be set up on a tap, or phones block it.
// iPhones mute web sounds in silent mode unless the page asks to play like a music app. It can pause other
// music, so ask only while the beeps play.
let sound = null;
const playAs = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} };
const readySound = () => { try { sound ||= new (window.AudioContext || window.webkitAudioContext)(); if (sound.state !== 'running') sound.resume(); } catch (e) { sound = null; } };
const chime = () => {
  try { navigator.vibrate?.([200, 100, 200, 100, 400]); } catch (e) {}
  if (!sound) return;
  playAs('playback'); setTimeout(() => playAs('auto'), 1200);
  if (sound.state !== 'running') sound.resume().catch(() => {});
  [0, .25, .5].forEach((at, i) => {
    const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + at;
    o.frequency.value = i === 2 ? 1320 : 990; o.type = 'triangle';
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .2);
    o.connect(g).connect(sound.destination); o.start(t); o.stop(t + .22);
  });
};
const drawCoach = () => {
  stopTimer();
  const s = cs.steps[cs.i], n = cs.steps.length;
  $('#cbar').style.width = ((cs.i + 1) / n * 100) + '%';
  $('#cnum').textContent = `Step ${cs.i + 1} of ${n}`;
  $('#csay').textContent = s.s;
  $('#ctip').innerHTML = (s.list ? s.list.map(esc).join('<br>') + (s.tip ? '<br><br>' : '') : '') + esc(s.tip || '');
  $('#cpic').innerHTML = s.tech && TECH[s.tech] ? techPic(s.tech) : (photoOf(cs.d) ? pic(cs.d) : glassSVG(cs.d, true));
  const tm = $('#ctimer'); tm.hidden = !s.t; $('#ct').textContent = s.t || 0; $('#cgo').textContent = 'Start timer';
  $('#cprev').disabled = cs.i === 0;
  $('#cnext').textContent = cs.i === n - 1 ? 'Done' : 'Next';
};
$('#cgo').addEventListener('click', () => {
  const s = cs.steps[cs.i]; if (tick) { stopTimer(); $('#cgo').textContent = 'Start timer'; return; }
  readySound();
  const end = Date.now() + s.t * 1000; $('#ct').textContent = s.t; $('#cgo').textContent = 'Stop';
  tick = setInterval(() => {
    const left = Math.ceil((end - Date.now()) / 1000); $('#ct').textContent = Math.max(left, 0);
    if (left <= 0) { stopTimer(); $('#cgo').textContent = 'Again'; $('#ct').textContent = 'Done'; chime(); }
  }, 200);
});
$('#cnext').addEventListener('click', () => { if (cs.i < cs.steps.length - 1) { cs.i++; drawCoach(); } else closeCoach(); });
$('#cprev').addEventListener('click', () => { if (cs.i > 0) { cs.i--; drawCoach(); } });
$('#cclose').addEventListener('click', closeCoach);
addEventListener('keydown', e => { if (!cs) return; if (e.key === 'ArrowRight') $('#cnext').click(); if (e.key === 'ArrowLeft') $('#cprev').click(); if (e.key === 'Escape') closeCoach(); });

/* ---------- techniques view ---------- */
const users = k => D.filter(d => techFor(d).includes(k));
$('#tlist').innerHTML = Object.entries(TECH).map(([k, t]) => {
  const u = users(k), house = u.filter(d => d.src === 'house').slice(0, 6), more = u.length - house.length;
  return `<details class="tcard" id="tech-${k}"><summary><span class="pic">${techPic(k)}</span><h3>${esc(t.t)}</h3></summary><div class="in">
  <ul>${t.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
  <p><b>Watch out:</b> ${t.miss.map(esc).join(' ')}</p>
  <a class="watch" href="https://www.youtube.com/results?search_query=${encodeURIComponent(t.q)}" target="_blank" rel="noopener">Search YouTube for demos ›</a>
  ${u.length ? `<p class="muted" style="margin:6px 0 0">Used in ${house.map(d => `<a href="#${d.id}">${esc(d.name)}</a>`).join(', ')}${more > 0 ? `${house.length ? ' and ' : ''}${more} more` : ''}.</p>` : ''}
  </div></details>`;
}).join('');

/* ---------- quiz ---------- */
const DECKS = [['menu', 'Current menu', d => (window.SCX?.menuIds() || []).includes(d.id)], ['house', 'House menu', d => d.src === 'house' || d.src === 'venue'], ['mine', 'My spec book', d => d.src === 'mine'], ['sig', 'House signatures', d => d.sec === 'Signature'], ['pro', 'House prosecco', d => d.sec === 'Prosecco'], ['hc', 'House classics', d => d.sec === 'House Classic'], ['zero', 'Alcohol-free', d => isZero(d)], ['book', 'Spec book', d => d.src === 'book'], ['all', 'Everything', d => true]];
$('#qdeck').innerHTML = DECKS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
$('#qdeck').value = store.get('deck', 'menu');
$('#qmode').value = store.get('mode', 'full');
let hist = store.get('hist', {});
Object.entries(MOVED).forEach(([from, to]) => {
  const a = hist[from], b = hist[to]; if (!a) return;
  hist[to] = b ? {n: a.n + b.n, best: Math.max(a.best, b.best), last: b.last, full: Math.max(a.full || 0, b.full || 0)} : a;
  delete hist[from];
});
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deck = () => { const r = D.filter((DECKS.find(x => x[0] === $('#qdeck').value) || DECKS[1])[2]); return r.length ? r : D.filter(DECKS[1][2]); };
const pick = () => {
  const ds = deck();
  const w = ds.map(d => { const h = hist[d.id]; return h ? 1 + 4 * (1 - h.best) + (h.n ? 0 : 2) : 3; });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ds.length; i++) { r -= w[i]; if (r <= 0) return ds[i]; }
  return ds[0];
};
const norm = s => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
// Leaves out any wrong answer that could fairly be called right ("Coupe" and "Chilled Martini / Coupe").
const SAME = window.BPIng.same;
const choices = (right, pool, n = 4, kind = '') => {
  const same = SAME[kind] || (() => false);
  const seen = new Set([norm(right)]), out = [right];
  for (const p of shuffle(pool)) { if (out.length >= n) break; const k = norm(p); if (!seen.has(k) && p && !out.some(o => same(o, p))) { seen.add(k); out.push(p); } }
  return shuffle(out);
};
const AMTS = ['5ml', '7.5ml', '10ml', '12.5ml', '15ml', '20ml', '25ml', '30ml', '37.5ml', '40ml', '50ml', '60ml', '62.5ml', '75ml', '100ml', '150ml', '200ml', 'Top', 'Fill', '1 Dash', '2 Dashes', '3 dashes', '1 Barspoon'];
const amtChoices = a => {
  const m = /^(\d+(?:\.\d+)?)ml/.exec(a);
  if (m) { const v = parseFloat(m[1]); const near = AMTS.filter(x => /ml$/.test(x) && x !== a).sort((p, q) => Math.abs(parseFloat(p) - v) - Math.abs(parseFloat(q) - v)).slice(0, 3); return shuffle([a, ...near]); }
  return choices(a, AMTS.filter(x => !/ml$/.test(x)).concat(['Soak the cube', 'Handful', '8-12 leaves', '4 pcs', '1 cube']), 4, 'amount');
};
const qamt = i => i.ml && /^\d/.test(i.ml) ? i.ml + 'ml' : (i.ml || i.a);
let Q = null;
const MYSTERY = '<svg viewBox="0 0 120 128" role="img" aria-label="Hidden glass"><circle cx="60" cy="62" r="46" fill="none" stroke="currentColor" stroke-opacity=".3" stroke-width="3" stroke-dasharray="6 6"/><text x="60" y="80" text-anchor="middle" font-size="52" font-weight="800" fill="currentColor" opacity=".45">?</text></svg>';
const statLine = () => {
  const ids = deck().map(d => d.id), seen = ids.filter(id => hist[id]), avg = seen.length ? Math.round(seen.reduce((a, id) => a + hist[id].last, 0) / seen.length * 100) : 0;
  const mastered = ids.filter(id => hist[id]?.full >= .9).length;
  $('#qstats').innerHTML = `<div><b>${seen.length}/${ids.length}</b><span>drinks tried</span></div><div><b>${mastered}</b><span>mastered (90% on a full test)</span></div><div><b>${avg}%</b><span>average last score</span></div>`;
};
// full = a whole spec test. Only those count as mastered: one lucky quick question does not.
const save = (d, sc, full = false) => { const h = hist[d.id] || {n: 0, best: 0, last: 0}; h.n++; h.last = sc; h.best = Math.max(h.best, sc); if (full) h.full = Math.max(h.full || 0, sc); hist[d.id] = h; store.set('hist', hist); statLine(); window.SCX?.onScore(d, sc, hist); };

const newQ = forced => {
  store.set('deck', $('#qdeck').value); store.set('mode', $('#qmode').value);
  const mode = $('#qmode').value, d = forced || pick(), pool = deck().length > 8 ? deck() : D;
  statLine();
  if (mode === 'flash') return flash(d);
  if (mode === 'quick') return quick(pool);
  const others = pool.filter(x => x !== d);
  const ingNames = d.ings.map(i => i.n);
  const lowerSet = new Set(ingNames.map(norm));
  const distract = shuffle([...new Set(others.flatMap(x => x.ings.map(i => i.n)))].filter(n => !lowerSet.has(norm(n)) && !ingNames.some(x => SAME.ing(x, n)))).slice(0, Math.max(4, Math.ceil(ingNames.length * .8)));
  Q = {d, done: false, glass: choices(d.glass, others.map(x => x.glass), 4, 'glass'), ice: choices(d.ice || 'None', ['Cubed', 'Crushed', 'None', 'Ice ball', 'Cubed, crushed on top', ...others.map(x => x.ice)], 4, 'ice'), method: choices(d.method, others.map(x => x.method), 4, 'method'), pool: shuffle([...ingNames, ...distract]), sel: {}, picked: new Set(), amts: {}};
  drawQ();
};
const drawQ = () => {
  const {d} = Q, done = Q.done;
  const opt = (part, v) => {
    let cls = '';
    if (done) { const right = part === 'ice' ? (d.ice || 'None') : d[part]; cls = v === right ? (Q.sel[part] === v ? 'ok' : 'miss') : (Q.sel[part] === v ? 'no' : ''); }
    return `<button type="button" class="opt ${cls}" data-p="${part}" data-v="${esc(v)}" aria-pressed="${Q.sel[part] === v}" ${done ? 'disabled' : ''}>${esc(v)}</button>`;
  };
  const right = new Set(d.ings.map(i => i.n));
  const chip = n => { let cls = ''; if (done) cls = right.has(n) ? (Q.picked.has(n) ? 'ok' : 'miss') : (Q.picked.has(n) ? 'no' : ''); return `<button type="button" class="opt ${cls}" data-i="${esc(n)}" aria-pressed="${Q.picked.has(n)}" ${done ? 'disabled' : ''}>${esc(n)}</button>`; };
  const measured = d.ings.filter(i => Q.picked.has(i.n) || done);
  const m = (part, label) => done ? `<span class="mark ${Q.res[part] ? 'ok' : 'no'}">${Q.res[part] ? 'Right' : 'Wrong'}</span>` : '';
  $('#qarea').innerHTML = `<div class="qcard"><div>${done ? pic(d) : MYSTERY}<p class="muted">${esc(secLabel(d))}</p>${done ? `<p class="score">${Q.score}%</p><p>${Q.got} of ${Q.of} marks</p><p><a href="#${d.id}">Open the full spec</a></p>` : ''}</div>
  <div><h2>${esc(d.name)}</h2>
   <div class="qpart"><h3>Glass ${m('glass')}</h3><div class="opts">${Q.glass.map(v => opt('glass', v)).join('')}</div></div>
   <div class="qpart"><h3>Ice ${m('ice')}</h3><div class="opts">${Q.ice.map(v => opt('ice', v)).join('')}</div></div>
   <div class="qpart"><h3>Method ${m('method')}</h3><div class="opts">${Q.method.map(v => opt('method', v)).join('')}</div></div>
   <div class="qpart"><h3>Ingredients ${done ? `<span class="mark ${Q.res.ings ? 'ok' : 'no'}">${Q.res.ingsTxt}</span>` : ''}</h3><p class="muted" style="margin:0 0 8px">Tap every ingredient that goes in. ${done ? 'Dashed outline means you missed it.' : ''}</p><div class="opts" id="ipool">${Q.pool.map(chip).join('')}</div></div>
   <div class="qpart"><h3>Measures ${done ? `<span class="mark ${Q.res.amts ? 'ok' : 'no'}">${Q.res.amtsTxt}</span>` : ''}</h3>
    ${measured.length ? measured.map((i, k) => { const ch = Q.amtOpts?.[i.n] || (Q.amtOpts = Q.amtOpts || {}, Q.amtOpts[i.n] = amtChoices(qamt(i))); const val = Q.amts[i.n] || ''; const ok = val === qamt(i); return `<div class="mrow"><span>${esc(i.n)}</span><select data-a="${esc(i.n)}" aria-label="Measure for ${esc(i.n)}" class="${done ? (ok ? 'ok' : 'no') : ''}" ${done ? 'disabled' : ''}><option value="">Measure…</option>${ch.map(c => `<option ${c === val ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>${done && !ok ? `<em>${esc(qamt(i))}</em>` : ''}</div>`; }).join('') : '<p class="muted">Pick the right ingredients above and their measures appear here.</p>'}
   </div>
   <div class="actions" style="margin-top:20px">${done ? `<button class="btn" type="button" id="qnext">Next drink</button><button class="btn alt" type="button" id="qagain">Try this one again</button>` : `<button class="btn" type="button" id="qcheck">Check my answers</button><button class="btn alt" type="button" id="qskip">Skip</button>`}</div>
  </div></div>`;
};
const check = () => {
  const {d} = Q, right = new Set(d.ings.map(i => i.n));
  const res = {glass: Q.sel.glass === d.glass, ice: Q.sel.ice === (d.ice || 'None'), method: Q.sel.method === d.method};
  const hits = [...Q.picked].filter(n => right.has(n)).length, wrong = [...Q.picked].filter(n => !right.has(n)).length;
  const ingScore = Math.max(0, hits - wrong);
  const amtOk = d.ings.filter(i => Q.amts[i.n] === qamt(i)).length;
  res.ings = hits === right.size && !wrong; res.ingsTxt = `${hits} of ${right.size} found${wrong ? `, ${wrong} wrong` : ''}`;
  res.amts = amtOk === d.ings.length; res.amtsTxt = `${amtOk} of ${d.ings.length} right`;
  Q.got = (res.glass ? 1 : 0) + (res.ice ? 1 : 0) + (res.method ? 1 : 0) + ingScore + amtOk;
  Q.of = 3 + right.size * 2; Q.score = Math.round(Q.got / Q.of * 100); Q.res = res; Q.done = true;
  save(d, Q.got / Q.of, true); drawQ();
};
$('#qarea').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'qcheck') return check();
  if (t.id === 'qskip' || t.id === 'qnext' || t.id === 'qagain') { newQ(t.id === 'qagain' ? Q.d : undefined); if ($('#qarea').getBoundingClientRect().top < 0) $('#qarea').scrollIntoView(); return; }
  if (t.id === 'qflip') { Q.flip = !Q.flip; return flash(Q.d, true); }
  if (t.id === 'qknow' || t.id === 'qnot') { save(Q.d, t.id === 'qknow' ? 1 : 0); return newQ(); }
  if (t.dataset.qq !== undefined) return answerQuick(+t.dataset.qq);
  if (!Q || Q.done) return;
  if (t.dataset.p) { Q.sel[t.dataset.p] = t.dataset.v; drawQ(); }
  if (t.dataset.i) { const n = t.dataset.i; Q.picked.has(n) ? Q.picked.delete(n) : Q.picked.add(n); drawQ(); }
});
$('#qarea').addEventListener('change', e => { const s = e.target.closest('select[data-a]'); if (s && Q && !Q.done) Q.amts[s.dataset.a] = s.value; });

const specTable = d => `<table><tbody>${d.ings.map(i => `<tr><td class="num">${esc(amt(i, 'ml'))}</td><td>${esc(i.n)}</td></tr>`).join('')}</tbody></table><p><b>Glass</b> ${esc(d.glass)} · <b>Ice</b> ${esc(d.ice || 'None')} · <b>Method</b> ${esc(d.method)} · <b>Garnish</b> ${esc(d.garnish || 'None')}</p>`;
const flash = (d, keep) => {
  if (!keep) Q = {d, flip: false, flashMode: true};
  $('#qarea').innerHTML = `<button type="button" class="flash" id="qflip" aria-label="Flip card">${Q.flip ? `<div class="spec"><h2 style="font-size:2.25rem;margin-bottom:10px">${esc(d.name)}</h2>${specTable(d)}</div>` : `<div><h2>${esc(d.name)}</h2><p>Say the glass, ice, method and spec out loud, then tap to flip.</p></div>`}</button>
  <div class="actions" style="margin-top:16px">${Q.flip ? `<button class="btn" type="button" id="qknow">I knew it</button><button class="btn alt" type="button" id="qnot">Not yet</button>` : ''}</div>`;
};
const QUICK = [
  (d, pool) => ({q: `Which glass is the ${d.name} served in?`, a: d.glass, o: choices(d.glass, pool.map(x => x.glass), 4, 'glass')}),
  (d, pool) => ({q: `What ice goes in the ${d.name}?`, a: d.ice || 'None', o: choices(d.ice || 'None', ['Cubed', 'Crushed', 'None', 'Ice ball', ...pool.map(x => x.ice)], 4, 'ice')}),
  (d, pool) => ({q: `What is the method for the ${d.name}?`, a: d.method, o: choices(d.method, pool.map(x => x.method), 4, 'method')}),
  (d, pool) => { const i = d.ings.find(x => /^\d/.test(qamt(x))) || d.ings[0]; return {q: `How much ${i.n} goes in the ${d.name}?`, a: qamt(i), o: amtChoices(qamt(i))}; },
  (d, pool) => ({q: `Which drink is this? ${d.ings.map(i => i.n).join(', ')}`, a: d.name, o: choices(d.name, pool.map(x => x.name), 4, 'drink')}),
  (d, pool) => { const odd = shuffle(pool.flatMap(x => x.ings.map(i => i.n))).find(n => !d.ings.some(i => norm(i.n) === norm(n) || SAME.ing(i.n, n))); const opts = shuffle([odd, ...shuffle(d.ings.map(i => i.n)).slice(0, 3)]); return {q: `Which of these is NOT in the ${d.name}?`, a: odd, o: opts}; }
];
const quick = pool => {
  const d = pick(); const f = QUICK[Math.floor(Math.random() * QUICK.length)];
  Q = {d, qq: f(d, pool.filter(x => x !== d)), quick: true, ans: null};
  drawQuick();
};
const drawQuick = () => {
  const {qq} = Q, done = Q.ans !== null;
  $('#qarea').innerHTML = `<div class="qcard"><div>${done ? glassSVG(Q.d) : MYSTERY}</div><div><h2 style="font-size:clamp(1.625rem,4vw,2.375rem)">${esc(qq.q)}</h2><div class="opts" style="margin-top:16px;flex-direction:column">${qq.o.map((o, k) => `<button type="button" class="opt ${done ? (o === qq.a ? 'ok' : (k === Q.ans ? 'no' : '')) : ''}" data-qq="${k}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
  ${done ? `<p>${qq.o[Q.ans] === qq.a ? '<b class="mark ok">Correct.</b>' : `<b class="mark no">Not quite.</b> It's ${esc(qq.a)}.`} <a href="#${Q.d.id}">See the ${esc(Q.d.name)} spec</a></p><div class="actions"><button class="btn" type="button" id="qnext">Next question</button></div>` : ''}</div></div>`;
};
const answerQuick = k => { if (Q.ans !== null) return; Q.ans = k; save(Q.d, Q.qq.o[k] === Q.qq.a ? 1 : 0); drawQuick(); };
$('#qstart').addEventListener('click', () => newQ());
$('#qmode').addEventListener('change', () => newQ());
$('#qdeck').addEventListener('change', () => newQ());

/* ---------- keep the place ----------
   Quizzes and drills redraw after every tap, which drops keyboard and screen reader focus to the
   top of the page. Put it back on the same button, or on the next thing to press. */
document.addEventListener('click', e => {
  const b = e.target.closest?.('main button'), sec = b?.closest('main>section'); if (!sec) return;
  const same = b.id ? '#' + CSS.escape(b.id) : [...b.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  setTimeout(() => {
    if (b.isConnected || sec.hidden || (document.activeElement && document.activeElement !== document.body)) return;
    const to = (same && sec.querySelector(`button${same}:not(:disabled)`)) || sec.querySelector('#qnext,[data-dr=next],.qcard button:not(:disabled),.panel button:not(:disabled)');
    to?.focus({preventScroll: true});
  }, 0);
}, true);

/* ---------- routing ---------- */
const VIEWS = ['drinks', 'drink', 'techniques', 'quiz', ...(window.SCX?.views || [])];
const route = () => {
  const h = location.hash.slice(1) || 'drinks';
  let v = 'drinks';
  const xv = window.SCX?.route(h);
  if (xv) v = xv;
  else if (byId[h]) { v = 'drink'; renderDrink(byId[h]); }
  else if (h.startsWith('tech-') || h === 'techniques') v = 'techniques';
  else if (h === 'quiz' || h.startsWith('quiz-')) { v = 'quiz'; const d = byId[h.slice(5)]; if (d) { $('#qmode').value = 'full'; newQ(d); } else if (!Q) newQ(); }
  VIEWS.forEach(x => $('#v-' + x).hidden = x !== v);
  window.SCX?.nav(v);
  document.querySelectorAll('nav a').forEach(a => a.setAttribute('aria-current', a.dataset.v === (v === 'drink' ? 'drinks' : v) ? 'page' : 'false'));
  if (h.startsWith('tech-')) { const t = document.getElementById(h); if (t) { t.open = true; setTimeout(() => t.scrollIntoView(), 0); } } else scrollTo(0, 0);
};
addEventListener('hashchange', route);
window.SC = {isZero, D, byId, esc, store, amt, line, pic, glassSVG, prepD, renderList, route, secLabel, techFor, TECH, shuffle, norm, fold, choices, QUICK, qamt, amtChoices, specTable, save, hist: () => hist, MYSTERY, SECTIONS};
window.SCX?.init();
renderList();
route();
}
