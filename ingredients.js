/* The ingredient list: one entry for every ingredient in the built-in specs, so strengths,
   allergens, prices, the shelf and the 86 list all read the same checked facts instead of
   guessing from words in a name.

   Each row: [name, ABV %, allergens in it, allergens to check on the label, other names, made from, families]
   - name: the one name used for prices and the 86 list. "Fresh ..." and "(...)" are ignored when matching.
   - ABV is the usual UK bottling. A venue's own bottles can differ, so the app says "approx".
   - "made from" is the plain bottle it counts as in What can I make? (Beefeater is a gin).
   - families: 86 the family and this goes too (86 "Limes" and lime juice is flagged).
   Checked December 2026 against product and retailer pages. Look at the label when a brand or recipe changes.

   Add a row when a spec uses something new. Anything not listed (a venue's own drinks) falls back
   to a cautious guess and is shown as "not checked". Loaded before team.js. */
window.BPIng = (() => {
const EGG = 'Egg', MILK = 'Milk', NUTS = 'Nuts', SO2 = 'Sulphites', GLU = 'Cereals (gluten)', CEL = 'Celery', FISH = 'Fish', SOYA = 'Soya';
const ROWS = [
  // spirits
  ['Gin', 40], ['Beefeater', 40, '', '', '', 'Gin'], ['Tanqueray', 43.1, '', '', '', 'Gin'], ['Basil-infused gin', 40, '', '', '', 'Gin'],
  ['Sloe gin', 26], ['Damson gin', 26],
  ['Vodka', 40], ['Absolut', 40, '', '', 'Absolut Blue', 'Vodka'], ['Vanilla vodka', 38, '', '', 'Absolut Vanilla', '', 'Flavoured vodka'], ['Citron vodka', 38, '', '', 'Absolut Citron', '', 'Flavoured vodka'],
  ['Pear vodka', 38, '', '', 'Absolut Pears', '', 'Flavoured vodka'], ['Toffee vodka', 29.9, '', MILK, '', '', 'Flavoured vodka'], ['Absolut Kurant', 38, '', '', '', '', 'Flavoured vodka'],
  ['Gin or vodka', 40, '', '', '', 'Gin', 'Gin;Vodka'],
  ['White rum', 40, '', '', 'Light rum;Bacardi', '', 'Rum'], ['Havana 3yr', 40, '', '', 'Havana Club 3 Year Old;Havana 3', 'White rum', 'Rum'],
  ['Dark rum', 40, '', '', '', '', 'Rum'], ['Goslings', 40, '', '', 'Goslings Black;Goslings Black Seal;Dark Rum (Goslings Black)', 'Dark rum', 'Rum'], ['Aged rum', 40, '', '', 'Dark / Aged Rum', '', 'Rum'],
  ['Old J spiced rum', 35, '', '', 'Old J;Spiced rum', 'Spiced rum', 'Rum'], ['Bacardi Oakheart', 35, '', '', 'Spiced rum (Bacardi Oakheart);Oakheart', 'Spiced rum', 'Rum'], ['Tiki Fire', 75.5, '', '', 'Tiki Fire rum;Old J Tiki Fire', '', 'Rum'],
  ['Wray & Nephew', 63, '', '', 'Overproof rum', 'Overproof rum', 'Rum'], ['Fudge rum', 37, MILK, SOYA, '', '', 'Rum'],
  ['Malibu', 21, '', '', 'Malibu / Coconut Liqueur;Coconut liqueur'], ['Coconut schnapps', 17], ['Cachaça', 40], ['Pisco', 40],
  ['Tequila', 38], ['Olmeca Altos Tequila', 38, '', '', 'Olmeca', 'Tequila'], ['Thyme-infused tequila', 38, '', '', '', 'Tequila'], ['Mezcal', 40],
  ['Bourbon', 40, '', '', 'Bourbon or Rye;Bourbon (Vodka UK)'], ['Wild Turkey', 40.5, '', '', 'Wild Turkey Bourbon', 'Bourbon'], ["Jack Daniel's", 40, '', '', '', '', 'Whisky'],
  ['Wild Turkey Rye', 40.5, '', '', '', 'Rye whiskey'], ['Rittenhouse Rye', 50, '', '', '', 'Rye whiskey'], ['Rye whiskey', 40, '', '', 'Rye'],
  ['Scotch whisky', 40, '', '', 'Blended Scotch Whisky;Scotch', '', 'Whisky'], ['Irish whiskey', 40, '', '', 'Tullamore DEW', '', 'Whisky'],
  ['Cognac or brandy', 40, '', '', 'Cognac;Brandy;Cognac / Brandy;Rémy Martin'], ['Martell VS', 40, '', '', 'Martell', 'Cognac or brandy'], ['Calvados', 40], ['Jaloviina', 38],
  ['Absinthe', 68, '', '', 'Absinthe Parisian;La Fée Parisienne'], ['Pernod', 40],
  ['Smoked Old Fashioned mix', 34, NUTS, '', '', '', 'Bourbon;Wild Turkey'],
  // liqueurs, amari and aperitifs
  ['Cointreau', 40, '', '', 'Triple sec', 'Triple sec'], ['Amaretto', 28, NUTS], ['Disaronno Amaretto', 28, NUTS, '', 'Disaronno', 'Amaretto'],
  ['Kahlúa', 16, '', '', 'Coffee liqueur', 'Coffee liqueur'], ['Baileys', 17, MILK, '', 'Irish cream'], ['Galliano', 42.3], ['Drambuie', 40], ['Licor 43', 31],
  ['Bénédictine', 40, '', '', 'Bénédictine DOM;Bénédictine D.O.M'], ['Green Chartreuse', 55], ['Maraschino', 32, '', '', 'Luxardo Maraschino'], ['Jägermeister', 35],
  ['Campari', 25], ['Aperol', 11], ['Fernet Branca', 39], ['Amaro Montenegro', 23], ['Velvet Falernum', 11, NUTS, '', 'Falernum'],
  ['Apple liqueur', 16], ['Sour apple liqueur', 16], ['Apple Sourz', 15, '', '', 'Apple sours;Sourz Apple'], ['Banana liqueur', 20, '', '', 'Crème de Banane;Crème de Bananes'], ['Blueberry liqueur', 18], ['Raspberry liqueur', 18], ['Strawberry liqueur', 18], ['Rhubarb liqueur', 20], ['Hibiscus liqueur', 20],
  ['Chosen fruit liqueur', 18], ['Lychee liqueur', 20, '', '', 'Kwai Feh Lychee;Kwai Feh'], ['Mandarine liqueur', 25], ['Pear liqueur', 18, '', '', 'Pear liqueur (Briottet)'], ['Xanté', 35, '', '', 'Xanté / Poire au Cognac'],
  ['Pamplemousse Rose', 16, '', '', 'Pink grapefruit liqueur'], ['Coquelicot', 18, '', '', 'Poppy liqueur'], ['Elderflower liqueur', 20, '', '', 'St Germain Elderflower;St Germain;St-Germain'],
  ['Midori', 20, '', '', 'Midori / Melon Liqueur;Melon liqueur'], ['Blue curaçao', 20], ['Butterscotch schnapps', 15, '', MILK, 'Butterscotch'], ['Hazelnut liqueur', 20, NUTS, '', 'Frangelico'],
  ['Tequila Rose', 15, MILK + ';' + NUTS + ';' + GLU], ['Pisang Ambon', 20], ['Passoã', 17], ['Peach schnapps', 20, '', '', 'Peachtree;Archers'], ['Chambord', 16.5],
  ['Cherry brandy', 24, '', '', 'Cherry Heering;Cherry liqueur'], ['Apricot brandy', 24, '', '', "Crème d'Abricot;Apricot liqueur"],
  ['Dark cacao liqueur', 24, '', MILK, 'Crème de Cacao;Dark Crème de Cacao'], ['White cacao liqueur', 24, '', MILK, 'Crème de Cacao Blanc'], ['Mozart Dark Chocolate liqueur', 17, '', MILK + ';' + SOYA],
  ['Green Crème de Menthe', 24], ['Crème de Cassis', 16], ['Crème de Cerise', 18], ['Crème de Figue', 18], ['Crème de Mûre', 16], ['Crème de Pêche', 16], ['Crème de Violette', 16], ['Fraise des Bois', 18], ['Framboise', 18],
  // wine and fortified
  ['Prosecco', 11, SO2], ['Champagne', 12, SO2], ['Rosé wine', 12, SO2], ['Port', 20, SO2, '', "Cockburn's Port"], ['Sherry', 17, SO2],
  ['Sweet vermouth', 16, SO2, '', 'Martini Rosso'], ['Punt e Mes', 16, SO2, '', '', 'Sweet vermouth'], ['Dry vermouth', 18, SO2, '', 'Noilly Prat'], ['Lillet Blanc', 17, SO2, '', 'Lillet'],
  // bitters
  ['Angostura bitters', 44.7, '', '', 'Angostura'], ['Orange bitters', 28, '', '', 'Angostura Orange bitters'], ["Peychaud's bitters", 35], ['Grapefruit bitters', 44], ['Jerry Thomas bitters', 30], ['Black walnut bitters', 45, NUTS],
  // juice, syrups and purées
  ['Lemon juice', 0, '', '', '', '', 'Lemons'], ['Lime juice', 0, '', '', '', '', 'Limes'], ['Citric', 0], ['Orange juice', 0], ['Pineapple juice', 0], ['Cranberry juice', 0], ['Apple juice', 0], ['Cloudy apple juice', 0, '', '', '', '', 'Apple juice'],
  ['Pear juice', 0], ['Tomato juice', 0], ['Grapefruit juice', 0], ['Pink grapefruit juice', 0, '', '', '', '', 'Grapefruit juice'], ["Rose's Lime Cordial", 0, SO2, '', 'Lime cordial'], ['Elderflower cordial', 0],
  ['Sugar syrup', 0, '', '', 'Simple syrup;Gomme'], ['Vanilla syrup', 0], ['Sugar / vanilla syrup', 0, '', '', '', 'Sugar syrup', 'Vanilla syrup;Sugar syrup'], ['Agave syrup', 0, '', '', 'Agave nectar;Agave'], ['Honey syrup', 0], ['Demerara syrup', 0],
  ['Cinnamon syrup', 0], ['Passion fruit syrup', 0], ['Mango syrup', 0], ['Peach syrup', 0], ['Coconut syrup', 0], ['Kiwi syrup', 0], ['Raspberry syrup', 0], ['Blackberry syrup', 0], ['Banana syrup', 0], ['Lingonberry syrup', 0], ['Caramel syrup', 0, '', MILK], ['Chocolate syrup', 0, '', MILK + ';' + SOYA],
  ['Maraschino syrup', 0, '', SO2, 'Cherry juice'], ['Molasses & Maraschino syrup', 0, '', SO2], ['Earl Grey tea syrup', 0], ['Orgeat syrup', 0, NUTS, '', 'Orgeat'], ['Grenadine', 0, '', '', "Grenadine (Rose's)"],
  ['Coconut purée', 0, '', MILK], ['Coconut cream', 0, '', MILK, 'Coconut Cream / Milk;Coconut milk'], ['Fruit purée', 0], ['Passion fruit purée', 0, '', '', 'Passion fruit / purée'], ['Peach purée', 0], ['Raspberry purée', 0], ['Strawberry purée', 0], ['Orange flower water', 0],
  // mixers, coffee and tea
  ['Soda water', 0, '', '', 'Soda'], ['Soda & Sprite', 0, '', '', '', 'Sprite', 'Soda water;Sprite'], ['Tonic', 0, '', '', 'Tonic water'], ['Cola', 0, '', '', 'Coca-Cola;Coke'], ['Sprite', 0, '', '', 'Sprite / Lemonade;Lemonade'],
  ['Ginger ale', 0], ['Ginger beer', 0], ['Energy drink', 0], ['Ting', 0], ['Sparkling white grape juice', 0, '', SO2], ['Coffee', 0, '', '', '', 'Espresso'], ['Cold brew coffee', 0, '', '', '', 'Espresso', 'Coffee'], ['Espresso', 0, '', '', '', '', 'Coffee'],
  ['English breakfast tea', 0, '', '', 'English Breakfast Tea (Cold)'], ['Hibiscus tea', 0], ['Lapsang souchong tea', 0],
  // egg and dairy
  ['Egg', 0, EGG, '', 'Eggs'], ['Egg white', 0, EGG, '', 'Egg whites;Pasteurised egg white', '', 'Egg'], ['Milk', 0, MILK, '', 'Whole milk'], ['Cream', 0, MILK, '', 'Heavy Cream;Double cream;Whipped Fresh Cream', 'Cream'],
  ['Half & half', 0, MILK, '', '', 'Cream'], ['Vanilla ice cream', 0, MILK, EGG, 'Ice cream'], ['Aquafaba', 0],
  // fruit, herbs, sugar and seasoning
  ['Lemons', 0, '', '', 'Lemon;Lemon wedges;Lemon wedge;Lemon twist;Lemon zest'], ['Limes', 0, '', '', 'Lime;Lime wedges;Lime wedge'], ['Oranges', 0, '', '', 'Orange;Orange wedge;Orange slice;Orange zest;Orange twist'],
  ['Orange & lemon disc', 0, '', '', '', 'Oranges', 'Oranges;Lemons'], ['Mint', 0, '', '', 'Mint leaves;Mint sprig'], ['Cucumber', 0, '', '', 'Cucumber slices'], ['Ginger root', 0, '', '', 'Fresh ginger root'], ['Passion fruit', 0, '', '', 'Fresh passion fruit'],
  ['Raspberries', 0, '', '', 'Raspberry'], ['Blackberries', 0, '', '', 'Blackberry'], ['Strawberries', 0, '', '', 'Strawberry'], ['Raspberry jam', 0], ['Orange marmalade', 0, '', '', 'Marmalade'],
  ['Sugar', 0, '', '', 'White Sugar;Brown Sugar;Demerara sugar'], ['Sugar cube', 0, '', '', 'White Sugar Cube;Brown Sugar Cube;Sugar cubes', '', 'Sugar'], ['Sea salt', 0, '', '', 'Salt'], ['Pepper', 0], ['Olive brine', 0], ['Celery salt', 0, CEL], ['Tabasco', 0],
  ['Worcestershire sauce', 0, FISH + ';' + GLU, '', 'Worcester sauce;Lea & Perrins'], ['Water', 0], ['Crushed ice', 0, '', '', 'Ice']
];
const ALLERGENS = [CEL, GLU, 'Crustaceans', EGG, FISH, 'Lupin', MILK, 'Molluscs', 'Mustard', NUTS, 'Peanuts', 'Sesame', SOYA, SO2];

/* ---------- finding a row by name ---------- */
const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
const slim = s => fold(s).replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim().replace(/^fresh /, '');
const split = s => (s || '').split(';').filter(Boolean);
const INDEX = new Map(), LIST = [];
for (const [name, abv, has = '', check = '', also = '', base = '', fam = ''] of ROWS) {
  const r = {name, abv, has: split(has), check: split(check), base: base || name, tags: new Set([name, base, ...split(fam)].filter(Boolean).map(fold)), also: split(also)};
  LIST.push(r);
}
for (const r of LIST) INDEX.set(fold(r.name), r);
for (const r of LIST) for (const a of r.also) if (!INDEX.has(fold(a))) INDEX.set(fold(a), r);
const memo = new Map();
const find = n => {
  if (memo.has(n)) return memo.get(n);
  const r = INDEX.get(fold(n)) || INDEX.get(slim(n)) || null;
  memo.set(n, r); return r;
};
const nameOf = n => find(n)?.name || String(n).replace(/\s*\((float|sink|cold|top)\)/ig, '').trim();
const keyOf = n => { const r = find(n); return r ? fold(r.name) : slim(n); };

/* ---------- a cautious guess, only for ingredients that are not in the list ---------- */
const GUESS = [
  [EGG, /\beggs?\b|advocaat|mayonnaise/], [MILK, /milk|\bcream\b(?! (charger|soda))|half & half|baileys|butter(?!fly)|yog|condensed|custard|advocaat|chocolate|fudge|caramel|toffee/],
  [NUTS, /amaretto|disaronno|frangelico|orgeat|falernum|almond|hazelnut|nocino|pistachio|walnut|pecan|cashew|macadamia|praline|\bnuts?\b/], ['Peanuts', /peanut/],
  [SO2, /wine|prosecco|champagne|cava\b|cr[eé]mant|vermouth|noilly|punt e mes|lillet|\bport\b|sherry|cider|lime cordial|dubonnet|cocchi/],
  [GLU, /\b(beer|ale|lager|stout|guinness|barley|wheat|oat|oats|malt|worcester\w*)\b/], [CEL, /celery|clamato/], [FISH, /worcester|anchov|clamato|fish/],
  ['Crustaceans', /prawn|shrimp|crab|lobster/], ['Molluscs', /oyster|clam|mussel|squid/], [SOYA, /\bsoya?\b/], ['Mustard', /mustard/], ['Sesame', /sesame|tahini/], ['Lupin', /lupin/]
];
const guess = t => { t = fold(t).replace(/creme de \w+/g, '').replace(/ginger (beer|ale)/g, ''); return GUESS.filter(([, re]) => re.test(t)).map(([a]) => a); };
// Garnishes and house prep are free text. These need a look at the packet or jar.
const GCHECK = [[/popping candy|milkshake sauce|chocolate sauce/, MILK], [/chocolate sprinkles/, SOYA], [/cherr(y|ies)/, SO2]];

/* What a drink contains. has = in the recipe; check = depends on the brand; unknown = not in our list. */
const allergens = d => {
  const has = new Set(), check = new Map(), unknown = [];
  const ask = (a, why) => { if (!check.has(a)) check.set(a, []); if (!check.get(a).includes(why)) check.get(a).push(why); };
  for (const i of d.ings) {
    const r = find(i.n);
    if (r) { r.has.forEach(a => has.add(a)); r.check.forEach(a => ask(a, r.name)); }
    else { guess(i.n).forEach(a => has.add(a)); unknown.push(i.n); }
  }
  const g = fold(d.garnish), prep = fold((d.prep || []).join(' '));
  guess(g.replace(/chocolate sauce/g, '')).forEach(a => has.add(a));
  guess(prep).forEach(a => has.add(a));
  GCHECK.forEach(([re, a]) => { const m = re.exec(g); if (m) ask(a, m[0]); });
  has.forEach(a => check.delete(a));
  const order = l => ALLERGENS.filter(a => l.includes(a));
  return {has: order([...has]), check: order([...check.keys()]).map(a => ({a, why: check.get(a)})), unknown};
};

/* ---------- strength ---------- */
const abvGuess = n => {
  n = fold(n);
  if (/juice|syrup|cordial|soda|tonic|cola|lemonade|ginger ale|ginger beer|water|puree|milk|cream\b|egg|tea\b|coffee\b|espresso|honey|sugar|citric/.test(n) && !/liqueur|vodka|\brum\b|gin\b/.test(n)) return 0;
  const T = [[/non.?alc|0\.0|alcohol.free/, 0], [/overproof/, 63], [/absinthe/, 60], [/cream liqueur|advocaat/, 17], [/vermouth|port\b|sherry/, 18], [/prosecco|champagne|cava|wine|cremant/, 12], [/cider|beer|lager|\bale\b|stout|guinness/, 5],
    [/bitters/, 44], [/sloe|damson/, 26], [/amaro/, 28], [/liqueur|creme de|schnapps/, 20], [/vodka|\bgin\b|\brum\b|tequila|mezcal|whisk|bourbon|\brye\b|scotch|brandy|cognac|calvados|pisco|cachaca/, 40]];
  return T.find(([re]) => re.test(n))?.[1] ?? 0;
};
const abv = n => { const r = find(n); return r ? r.abv : abvGuess(n); };

/* ---------- the 86 list ---------- */
const words = s => new Set(slim(s).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !['and', 'the', 'fresh'].includes(w)).map(w => w.replace(/ies$/, 'y').replace(/(?<!s)s$/, '')));
// Does running out of `item` take this ingredient with it?
const covers = (item, n) => {
  const a = find(item), b = find(n);
  if (a && b) return b.tags.has(fold(a.name)) || a === b;
  const f = fold(item); if (b?.tags.has(f)) return true;       // a family that is not a bottle itself, e.g. "Rum"
  if (keyOf(item) === keyOf(n)) return true;
  if (a) return false;
  const want = words(item), got = words(n); if (!want.size) return false;
  return [...want].every(w => got.has(w));
};
const GARN = s => String(s || '').split(/\s*(?:[&,;]|\band\b|\bor\b|\bwith\b)\s*/i).map(x => x.replace(/\(.*$|\)$/g, '').replace(/^(half|quarter|thin|grated|single|line of|\d+)\s+/i, '').trim()).filter(Boolean);
const isDrink = o => { if (o.drink) return true; const f = fold(o.item); return !!window.SC?.D?.some(d => fold(d.name) === f); };
/* Is this drink off, or short of something? {drink: entry}, {ing: entry, name}, {ing: entry, name, garnish: true}, {ing: entry, name, prep: true} or null. */
const outFor = (d, out) => {
  const f = fold(d.name), whole = out.find(o => o.drink ? o.drink === d.id : fold(o.item) === f);
  if (whole) return {drink: whole};
  const items = out.filter(o => !isDrink(o));
  for (const o of items) { const i = d.ings.find(i => covers(o.item, i.n)); if (i) return {ing: o, name: i.n}; }
  for (const o of items) { const g = GARN(d.garnish).find(g => covers(o.item, g)); if (g) return {ing: o, name: g, garnish: true}; }
  // Foams, mixes and syrups made for one drink: out of eggs means no Casanova foam.
  for (const o of items) { const w = words(o.item), p = words((d.prep || []).join(' ')); if (w.size && [...w].every(x => p.has(x))) return {ing: o, name: o.item, prep: true}; }
  return null;
};
// The list belongs to one shift: a new one starts at 5am, the same as the checklists.
const dayOf = t => { const d = new Date(t); d.setHours(d.getHours() - 5); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const liveOut = (s, now = Date.now()) => (s?.out || []).filter(o => dayOf(o.at || s.updated || now) === dayOf(now));
const lastOut = (s, now = Date.now()) => { const live = new Set(liveOut(s, now).map(o => fold(o.item))); return (s?.out || []).filter(o => { const at = o.at || s.updated || now; return dayOf(at) !== dayOf(now) && now - at < 4 * 864e5 && !live.has(fold(o.item)); }); };
// Names to offer when someone 86s something.
const pickList = drinks => { const s = new Set(); drinks.forEach(d => { s.add(d.name); d.ings.forEach(i => { const r = find(i.n); s.add(r ? r.name : nameOf(i.n)); }); }); return [...s].sort((a, b) => a.localeCompare(b)); };

/* ---------- quiz: could someone fairly call these the same? ---------- */
const sameIng = (a, b) => { const x = find(a), y = find(b); if (!x || !y) return keyOf(a) === keyOf(b); if (x === y || x.tags.has(fold(y.name)) || y.tags.has(fold(x.name))) return true; const c = n => /^(citric|lemon juice|lime juice)$/.test(fold(n)); return c(x.name) && c(y.name) && [x, y].some(r => r.name === 'Citric'); };
const alts = (s, sep) => fold(s).replace(/\(.*?\)/g, ' ').split(sep).map(x => x.trim()).filter(Boolean);
const meet = (a, b) => a.some(x => b.includes(x));
const glassSet = s => alts(s, /\/|,|\bor\b|\+/).map(x => x.replace(/\b(chilled|champagne|when frozen|small|tall|red)\b/g, ' ').replace(/\bglass\b/g, ' ').replace(/coupette|martini/g, 'coupe').replace(/dalek/g, 'dalek').replace(/\s+/g, ' ').trim()).filter(Boolean);
const iceSet = s => alts(s || 'None', /\//);
const methodSet = s => alts(s, /\/|\bor\b/).map(x => [...new Set(x.replace(/\bblended\b/g, 'blend').replace(/\bshake hard\b/g, 'shake').replace(/\b(gently|slowly|julep|top|churn|bash|in order)\b/g, ' ').split(/[^a-z]+/).filter(Boolean))].sort().join(' ')).map(x => x === 'shake' ? 'shake strain' : x);
const amtOne = s => fold(s).replace(/\bdashes\b/, 'dash').replace(/^dash$/, '1 dash').replace(/^fill$/, 'top');
const same = {
  glass: (a, b) => meet(glassSet(a), glassSet(b)), ice: (a, b) => meet(iceSet(a), iceSet(b)), method: (a, b) => meet(methodSet(a), methodSet(b)),
  amount: (a, b) => amtOne(a) === amtOne(b), ing: sameIng,
  drink: (a, b) => { const by = n => window.SC?.D?.find(d => d.name === n), k = d => d && [...new Set(d.ings.map(i => keyOf(i.n)))].sort().join('|'); const x = k(by(a)), y = k(by(b)); return !!x && x === y; }
};
return {ALLERGENS, LIST, find, nameOf, keyOf, abv, allergens, covers, outFor, liveOut, lastOut, pickList, same, fold};
})();
