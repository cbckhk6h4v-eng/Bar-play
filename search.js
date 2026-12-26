/* Search words, shared by the search screen, All drinks, Tonight's menu and shift mode.
   Everyday names ("G&T", "dark and stormy"), spellings ("whiskey", "expresso") and small
   typing slips all find the drink. window.BPFind.make(query) returns a test for a piece of text.
   Loaded before team.js. */
{
const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘]/g, '');
// What people type, and the words the specs use. Longest first.
const SAME = [
  [/\bg\s*(?:&|and|n|\+)?\s*t\b/g, 'gin tonic'], [/\bv\s*(?:&|and|n)\s*t\b/g, 'vodka tonic'],
  [/\bpassion ?star\b/g, 'pornstar'], [/\bporn star\b/g, 'pornstar'], [/\blong island ice tea\b/g, 'long island iced tea'],
  [/\bliit\b/g, 'long island iced tea'], [/\bold fashion\b/g, 'old fashioned'], [/\bmocktails?\b|\bnon ?-?alcoholic\b|\bvirgin drinks?\b/g, 'alcohol-free'],
  [/\bwhiskeys?\b/g, 'whisky'], [/\bchampers\b/g, 'champagne'], [/\bcoke\b/g, 'cola'], [/\bpina\b/g, 'pina'], [/\bb ?-?52\b/g, 'b52']
];
const tidy = s => SAME.reduce((t, [r, w]) => t.replace(r, w), fold(s));
const text = s => tidy(s).replace(/[^a-z0-9%.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
const SKIP = new Set(['and', 'n', 'the', 'a', 'an', 'with', 'of', 'in', 'on', 'cocktail', 'drink', 'recipe', 'spec']);
const words = q => { const all = text(q).split(' ').filter(Boolean), w = all.filter(x => !SKIP.has(x)); return w.length ? w : all; };
// How many letters are wrong, missing, extra or swapped, up to max.
const slips = (a, b, max) => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) {
      r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1);
    }
    if (Math.min(...r) > max) return max + 1;
    p2 = p; p = r;
  }
  return p[b.length];
};
const near = (w, t) => { const max = w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0; return max > 0 && t.split(/[ -]/).some(x => x.length > 3 && x[0] === w[0] && slips(w, x, max) <= max); };
// Short words must start a word, so "gin" does not find "virgin".
const has = (t, x) => x.length < 4 ? (' ' + t.replace(/-/g, ' ')).includes(' ' + x) : t.includes(x);
const cache = new Map();
const ready = s => { let t = cache.get(s); if (t === undefined) { if (cache.size > 2000) cache.clear(); cache.set(s, t = text(s)); } return t; };
/* make('g&t') gives {words, hit(text), close(text)}: hit needs every word to be there,
   close forgives a slip in each word, for when hit finds nothing. */
const make = q => {
  const w = words(q);
  return {words: w, hit: s => { const t = ready(s); return w.every(x => has(t, x)); }, close: s => { const t = ready(s); return w.every(x => has(t, x) || near(x, t)); }};
};
// The items that match, or the near misses when none do.
const filter = (list, q, textOf) => {
  const m = make(q); if (!m.words.length) return {list, close: false};
  const hit = list.filter(x => m.hit(textOf(x))); if (hit.length) return {list: hit, close: false};
  return {list: list.filter(x => m.close(textOf(x))), close: true};
};
window.BPFind = {make, filter, text, words};
}
