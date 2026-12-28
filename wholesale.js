/* Spec coach: starting bottle prices from UK wholesalers, for the Costing tab.
   Loaded after manager-tools.js. Prices are ex VAT, per bottle.

   Where the numbers come from (checked December 2026):
   - Inn Express publishes trade prices ex VAT on inn-express.com. These are real listings.
   - Costco UK shows some member prices on costco.co.uk. Those are real listings; we take
     VAT off (÷1.2). Items Costco doesn't list online are estimated from Inn Express.
   - Booker and Bestway only show prices once you sign in to a trade account, so every
     Booker and Bestway price here is an ESTIMATE (Inn Express less a typical cash and
     carry discount). Check them in your Booker or Bestway app.
   Prices change often: every filled price stays editable in Costing. */
{
const A = window.SCX.api, TS = window.TeamStore, {esc, money} = A;

const SUPPLIERS = {
  inn: {name: 'Inn Express', note: 'Real trade prices ex VAT from inn-express.com.', url: 'https://www.inn-express.com/product-ranges/spirits-liqueurs'},
  booker: {name: 'Booker', note: 'Estimates. Booker only shows prices after you sign in, so these are Inn Express prices less 7%. Check them in the Booker app.', url: 'https://www.booker.co.uk/sectors/pubs-and-bars', factor: .93},
  bestway: {name: 'Bestway', note: 'Estimates. Bestway only shows prices after you sign in, so these are Inn Express prices less 8%. Check them in your Bestway account.', url: 'https://www.bestwaywholesale.co.uk', factor: .92},
  costco: {name: 'Costco', note: 'Real Costco UK listings where Costco shows them online, with VAT taken off. The rest are estimates (Inn Express less 5%).', url: 'https://www.costco.co.uk/Wines-Spirits-Beer/Spirits/c/cos_6.10', factor: .95}
};

const IX = 'https://www.inn-express.com/product-ranges/';
/* [match, product, size ml, Inn Express £ ex VAT, date seen, Inn Express page, Costco: [£ inc VAT, size ml, product, page] or null] */
const LIST = [
  [/vanilla vodka/, 'Absolut Vanilla Vodka', 700, 20.34, '2026-12-13', IX + 'spirits-liqueurs/vodka'],
  [/^absolut$|absolut blue/, 'Absolut Blue Vodka', 700, 17.85, '2026-12-13', IX + 'spirits-liqueurs/vodka'],
  [/\bvodka\b/, 'Smirnoff Red Label Vodka', 700, 17.48, '2026-12-13', IX + 'spirits-liqueurs/smirnoff-red-label-vodka-70cl', [18.99, 1000, 'Smirnoff Red Label Vodka 1L', 'https://www.costco.co.uk/Grocery-Household/Grocery-Delivery/Smirnoff-No-21-Red-Label-Vodka-1L/p/20114']],
  [/tanqueray/, 'Tanqueray London Dry Gin', 700, 24.09, '2026-12-13', IX + 'spirits-liqueurs/gin'],
  [/\bgin\b|beefeater/, 'Beefeater London Dry Gin', 700, 19.40, '2026-12-13', IX + 'spirits-liqueurs/gin', [18.99, 1000, "Gordon's Gin 1L", 'https://www.costco.co.uk/Grocery-Household/Grocery-Delivery/Gordons-Gin-1L/p/20537']],
  [/goslings/, 'Goslings Black Seal Rum', 700, 25.65, '2026-12-13', IX + 'spirits-liqueurs/rum'],
  [/wray|overproof/, 'Wray & Nephew Overproof Rum', 700, 30.24, '2026-12-13', IX + 'spirits-liqueurs/rum'],
  [/old j/, "Admiral's Old J Spiced Rum", 700, 26.91, '2026-12-13', IX + 'spirits-liqueurs/rum'],
  [/spiced rum/, 'Captain Morgan Spiced Gold', 700, 19.40, '2026-12-13', IX + 'spirits-liqueurs/rum', [22.39, 1000, 'Captain Morgan Spiced Gold 1L', 'https://www.costco.co.uk/Wines-Spirits-Beer/Spirits/Rum/c/cos_6.10.5']],
  [/dark rum|black rum/, 'Captain Morgan Dark Rum', 700, 18.10, '2026-12-13', IX + 'spirits-liqueurs/rum'],
  [/havana/, 'Havana Club 3 Year Old', 700, 22.01, '2026-12-13', IX + 'spirits-liqueurs/rum'],
  [/white rum|^rum$/, 'Bacardi Carta Blanca', 700, 18.91, '2026-12-13', IX + 'spirits-liqueurs/rum', [21.49, 1000, 'Bacardi White Rum 1L', 'https://www.costco.co.uk/Grocery-Household/Grocery-Delivery/Bacardi-White-Rum-1L/p/11695']],
  [/wild turkey rye|rittenhouse|\brye\b/, 'Wild Turkey Rye', 700, 35.11, '2026-12-21', IX + 'spirits-liqueurs/wild-turkey-rye-whiskey'],
  [/wild turkey|bourbon/, 'Wild Turkey Bourbon', 700, 26.19, '2026-12-21', IX + 'spirits-liqueurs/wild-turkey-bourbon-whiskey'],
  [/jack daniel/, "Jack Daniel's Old No. 7", 700, 23.38, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/tequila|olmeca/, 'Olmeca Blanco Tequila', 700, 21.19, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/martell|cognac|^brandy/, 'Martell VS Cognac', 700, 40.17, '2026-12-21', IX + 'spirits-liqueurs/martell-vs-cognac-70cl'],
  [/cointreau|triple sec/, 'Cointreau', 700, 23.95, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/aperol/, 'Aperol', 700, 13.63, '2026-12-13', IX + 'spirits-liqueurs/liqueurs', [17.59, 1000, 'Aperol 1L', 'https://www.costco.co.uk/Grocery-Household/Grocery-Delivery/Aperol-Aperitivo-1L/p/296684']],
  [/campari/, 'Campari', 700, 16.93, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/kahl|coffee liqueur/, 'Kahlúa', 700, 15.63, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/disaronno|amaretto/, 'Disaronno Amaretto', 700, 20.02, '2026-12-13', IX + 'spirits-liqueurs/liqueurs', [22.29, 1000, 'Disaronno Amaretto 1L', 'https://www.costco.co.uk/Wines-Spirits-Beer/Spirits/Liqueurs/Disaronno-Amaretto-1L/p/611687']],
  [/baileys/, 'Baileys Irish Cream', 700, 15.37, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/st.?germain|elderflower liqueur/, 'St-Germain Elderflower', 700, 32.64, '2026-12-13', IX + 'spirits-liqueurs/liqueurs'],
  [/passo[aã]/, 'Passoã', 700, 13.57, '2026-10-30', IX + 'spirits-liqueurs/passoa-passionfruit'],
  [/green chartreuse/, 'Chartreuse Green', 700, 47.92, '2026-12-21', IX + 'spirits-liqueurs/chartreuse-green'],
  [/^maraschino$|luxardo/, 'Luxardo Maraschino', 700, 29.43, '2026-12-21', IX + 'spirits-liqueurs/luxardo-maraschino-cherry-liqueur'],
  [/punt e mes/, 'Punt e Mes', 750, 14.13, '2026-12-21', IX + 'spirits-liqueurs/punt-e-mes-vermouth'],
  [/noilly|dry vermouth/, 'Noilly Prat Original Dry', 700, 16.24, '2026-12-21', IX + 'spirits-liqueurs/noilly-prat-original-dry'],
  [/lillet/, 'Lillet Blanc', 750, 17.33, '2026-12-21', IX + 'spirits-liqueurs/lillet-blanc-white'],
  [/prosecco/, 'Della Vite Prosecco', 750, 17.11, '2026-12-21', IX + 'wine/della-vite-prosecco'],
  [/^angostura bitters$|^angostura$/, 'Angostura Aromatic Bitters', 200, 13.72, '2026-09-25', IX + 'spirits-liqueurs/angostura-bitters'],
  [/^sugar syrup|simple syrup|gomme/, 'Monin Pure Cane Sugar Syrup', 700, 7.10, '2026-12-21', IX + 'soft-drinks/monin-sucre-de-cane-pure-sugar-cane-syrup-70cl'],
  [/^vanilla syrup/, 'Monin Vanilla Syrup', 700, 9.52, '2026-12-21', IX + 'soft-drinks/monin-vanilla-syrup-70cl'],
  [/grenadine/, 'Monin Grenadine Syrup', 700, 7.60, '2026-12-21', IX + 'soft-drinks/monin-grenadine-syrup-70cl'],
  [/cranberry juice/, 'Ocean Spray Cranberry Juice (case of 12 × 1L, per carton)', 1000, 15.10 / 12, '2026-11-07', IX + 'soft-drinks/ocean-spray-cranberry-juice-1l'],
  [/pineapple juice/, 'Sunmagic Pineapple Juice (case of 12 × 1L, per carton)', 1000, 25.70 / 12, '2026-12-21', IX + 'soft-drinks/sunmagic-pineapple-juice-1l']
];
const r2 = n => Math.round(n * 100) / 100;
const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});

/* What one supplier would charge for one list item. */
const quote = (row, sup) => {
  const [, product, size, inn, at, url, costco] = row;
  if (sup === 'inn') return {product, size, cost: r2(inn), est: false, at, url};
  if (sup === 'costco' && costco) return {product: costco[2], size: costco[1], cost: r2(costco[0] / 1.2), est: false, at: '2026-12-21', url: costco[3]};
  return {product, size, cost: r2(inn * SUPPLIERS[sup].factor), est: true, at, url: SUPPLIERS[sup].url};
};
const match = name => { const n = name.toLowerCase().trim(); if (/fudge|tiki|toffee|infused|damson|sloe|syrup \(|cherry juice|orange bitters|pear vodka/.test(n)) return null; return LIST.find(([re]) => re.test(n)) || null; };

/* Ingredients the Costing tab is asking about, keyed the same way it keys prices. */
const needed = () => { const need = {}; A.menuDrinks().forEach(d => d.ings.forEach(i => { if (A.mlOf(i)) { const k = A.pkey(i.n); need[k] = need[k] || A.ingName(i.n); } })); return need; };

let sup = (() => { try { return localStorage.getItem('spec-wholesaler') || 'inn'; } catch (e) { return 'inn'; } })();
const fill = all => {
  const need = needed(); let n = 0;
  Object.entries(need).forEach(([k, name]) => {
    if (!all && A.prices[k]) return;
    const row = match(name); if (!row) return;
    const q = quote(row, sup), v = {name, cost: q.cost, size: q.size, src: SUPPLIERS[sup].name, product: q.product, at: q.at, est: q.est, url: q.url};
    A.prices[k] = v; TS.prices.save(k, v).catch(() => {}); n++;
  });
  A.flash(n ? `Filled ${n} price${n > 1 ? 's' : ''} from ${SUPPLIERS[sup].name}. Edit any of them below.` : 'Nothing to fill: every matched ingredient already has a price.');
  A.rerender();
};

window.SCX.costingExtra = () => {
  const need = needed(), matched = Object.values(need).filter(match).length, s = SUPPLIERS[sup];
  return `<div class="panel ws">
   <h3>Starting prices from a wholesaler</h3>
   <div><label>Wholesaler<select id="ws-sup">${Object.entries(SUPPLIERS).map(([k, x]) => `<option value="${k}" ${k === sup ? 'selected' : ''}>${esc(x.name)}${x.factor && k !== 'costco' ? ' (estimates)' : ''}</option>`).join('')}</select></label>
    <div class="actions"><button type="button" class="btn" id="ws-fill">Fill empty prices</button><button type="button" class="link" id="ws-all">Replace all matched prices</button></div></div>
   <p class="muted">${esc(s.note)} <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} website</a>. We have a price for ${matched} of the ${Object.keys(need).length} ingredients on this menu. The rest stay for you to fill in.</p>
   <details><summary>See the ${esc(s.name)} price list</summary>
    <table class="stack cpt"><thead><tr><th>Product</th><th>Size</th><th>£ ex VAT</th><th>Source</th></tr></thead><tbody>${LIST.map(row => { const q = quote(row, sup); return `<tr><td>${esc(q.product)}</td><td>${q.size >= 1000 ? q.size / 1000 + 'L' : q.size / 10 + 'cl'}</td><td>${money(q.cost)}</td><td>${q.est ? '<b class="estt">Estimate</b> ' : ''}<a href="${esc(q.url)}" target="_blank" rel="noopener">${q.est ? 'based on Inn Express, ' : 'seen '}${esc(fmtDate(q.at))}</a></td></tr>`; }).join('')}</tbody></table>
   </details>
  </div>`;
};
window.SCX.priceNote = p => p?.src ? `<br><small class="muted">${p.est ? '<b class="estt">Estimate</b> · ' : ''}${esc(p.src)}${p.at ? ', ' + esc(fmtDate(p.at)) : ''}${p.product ? ' · ' + esc(p.product) : ''}</small>` : '';

document.addEventListener('change', e => { if (e.target.id === 'ws-sup') { sup = e.target.value; try { localStorage.setItem('spec-wholesaler', sup); } catch (x) {} A.rerender(); } });
document.addEventListener('click', e => {
  const t = e.target;
  if (t.id === 'ws-fill') fill(false);
  if (t.id === 'ws-all') { if (t.dataset.armed !== '1') { t.dataset.armed = '1'; t.textContent = `Tap again to replace with ${SUPPLIERS[sup].name} prices`; return; } fill(true); }
});

const css = document.createElement('style');
css.textContent = '.ws details{margin-top:6px}.ws summary{cursor:pointer;font-weight:600;min-height:var(--tap);display:flex;align-items:center}.estt{color:var(--red);font-weight:700}';
document.head.appendChild(css);
}
