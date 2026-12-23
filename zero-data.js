/* Alcohol-free drinks: 12 original specs written for Bar Play, plus the service
   questions for the alcohol-free quiz. Loaded after data.js and before app.js.
   These are suggested specs, not house or spec-book specs: a manager tastes each one
   and marks it as checked in Bar Play Manager (Menu > Alcohol-free).
   No ingredient here contains alcohol. Cocktail bitters do (often over 40%), so none
   of these drinks uses them. Allergens are worked out from the ingredient names in
   team.js, so name ingredients plainly ("Whole milk", not "Dairy"). */
{
const z = (id, name, glass, ice, method, garnish, ings, notes, optional = '', prep = []) => ({
  id: 'z-' + id, name, src: 'zero', sec: 'Alcohol-free', glass, ice, method, garnish, optional,
  ings: ings.map(([a, n]) => ({n, a})), steps: [], notes, prep, twin: []
});
const ZERO = [
  z('orchard-smash', 'Orchard Smash', 'Rocks', 'Cubed', 'Muddle, Shake & Fine Strain', 'Mint sprig and apple fan',
    [['8 leaves', 'Mint leaves'], ['75ml', 'Cloudy apple juice'], ['25ml', 'Lemon juice'], ['15ml', 'Honey syrup']],
    ['Tastes like: a sharp, minty apple sour. Offer it to whisky sour and mojito drinkers.', 'Honey is not vegan. Use sugar syrup if the guest asks.'], '', ['Honey syrup: 3 parts honey to 1 part warm water, stirred until loose.']),
  z('garden-collins', 'Garden Collins', 'Highball', 'Cubed', 'Build & Stir Gently', 'Cucumber ribbon',
    [['4 slices', 'Cucumber slices'], ['25ml', 'Elderflower cordial'], ['25ml', 'Lemon juice'], ['Top', 'Soda water']],
    ['Tastes like: light, floral and dry. Offer it to gin and tonic drinkers.']),
  z('salted-grapefruit', 'Salted Grapefruit Highball', 'Highball', 'Cubed', 'Build & Stir Gently', 'Half salt rim and grapefruit wedge',
    [['60ml', 'Pink grapefruit juice'], ['15ml', 'Lime juice'], ['12.5ml', 'Agave syrup'], ['1 pinch', 'Sea salt'], ['Top', 'Soda water']],
    ['Tastes like: bitter, salty and refreshing. Offer it to tequila drinkers.', 'Grapefruit can interfere with some medicines, so say it is in there.']),
  z('passion-sour', 'Passion Cloud Sour', 'Coupe', 'None', 'Dry Shake, Shake & Fine Strain', 'Half a passion fruit',
    [['50ml', 'Passion fruit purée'], ['50ml', 'Pineapple juice'], ['25ml', 'Lemon juice'], ['15ml', 'Vanilla syrup'], ['25ml', 'Aquafaba']],
    ['Tastes like: tropical and sharp with a thick foam. Offer it to Pornstar Martini drinkers.', 'Aquafaba is the water from tinned chickpeas. It foams like egg white and keeps the drink vegan.'], '', ['Strain the aquafaba and keep it in the fridge. Use it within 2 days.']),
  z('ginger-fire', 'Ginger Fire', 'Highball', 'Cubed', 'Muddle & Build', 'Lime wedge and ginger slice',
    [['3 slices', 'Fresh ginger root'], ['25ml', 'Lime juice'], ['12.5ml', 'Sugar syrup'], ['Top', 'Ginger beer']],
    ['Tastes like: hot, sour and long. Offer it to Moscow Mule drinkers.', 'Read the ginger beer label. A few craft brands contain a little alcohol.']),
  z('hedgerow-crush', 'Hedgerow Crush', 'Rocks', 'Crushed', 'Shake, Strain & Float', 'Blackberry and lemon slice',
    [['50ml', 'Cloudy apple juice'], ['35ml', 'Lemon juice'], ['12.5ml', 'Sugar syrup'], ['15ml', 'Blackberry syrup (float)']],
    ['Tastes like: a sharp lemon sour that turns to blackberry as the ice melts. Offer it to Bramble drinkers.'], '', ['Blackberry syrup: warm 200g blackberries with 200g sugar and 200ml water for 10 minutes, then strain and chill.']),
  z('cold-brew-tonic', 'Cold Brew and Tonic', 'Highball', 'Cubed', 'Build & Float', 'Orange slice',
    [['12.5ml', 'Vanilla syrup'], ['100ml', 'Tonic water'], ['50ml', 'Cold brew coffee (float)']],
    ['Tastes like: bitter orange and dark chocolate. A grown-up drink with very little sugar in the coffee.', 'Contains caffeine and quinine. Pour the coffee slowly or the tonic foams over.']),
  z('coconut-grove', 'Coconut Grove', 'Hurricane', 'Crushed', 'Blend', 'Pineapple wedge and leaf',
    [['100ml', 'Pineapple juice'], ['50ml', 'Coconut purée'], ['15ml', 'Lime juice'], ['12.5ml', 'Sugar syrup']],
    ['Tastes like: a Piña Colada with a sharper finish.', 'Some coconut mixes have milk protein added. Read the label before you call it dairy-free.']),
  z('smoked-tea', 'Smoked Tea on the Rocks', 'Rocks', 'Ice ball', 'Stir & Strain', 'Orange twist',
    [['75ml', 'Lapsang souchong tea (cold)'], ['10ml', 'Demerara syrup'], ['1 pinch', 'Sea salt']],
    ['Tastes like: smoke, orange and brown sugar. Offer it to Old Fashioned drinkers.', 'No bitters: they contain alcohol. The salt and orange oil do that job here. Contains caffeine.'], '', ['Brew the tea double strength for 4 minutes, strain and chill.']),
  z('pear-fizz', 'Spiced Pear Fizz', 'Champagne Flute', 'None', 'Shake, Strain & Top', 'Thin pear slice',
    [['50ml', 'Pear juice'], ['10ml', 'Lemon juice'], ['10ml', 'Cinnamon syrup'], ['Top', 'Sparkling white grape juice']],
    ['Tastes like: a Bellini with winter spice. Pour it for toasts, so nobody is left holding water.', 'Grape juice can contain sulphites. Read the label.']),
  z('hibiscus-spritz', 'Hibiscus Spritz', 'Wine glass', 'Cubed', 'Build & Stir Gently', 'Orange slice',
    [['75ml', 'Hibiscus tea (cold)'], ['20ml', 'Orange juice'], ['15ml', 'Raspberry syrup'], ['Top', 'Soda water']],
    ['Tastes like: tart red berries, dry at the end. Offer it to Aperol Spritz drinkers.'], '', ['Steep the hibiscus for 8 minutes in hot water, strain and chill. Use within 3 days.']),
  z('midnight-mocha', 'Midnight Mocha', 'Coupe', 'None', 'Shake & Fine Strain', 'Three coffee beans',
    [['35ml', 'Espresso'], ['50ml', 'Whole milk'], ['20ml', 'Chocolate syrup']],
    ['Tastes like: a short iced mocha. Offer it to Espresso Martini drinkers.', 'Contains milk and caffeine. Decaf espresso works.'], 'Dairy-free: use an oat drink, and tell the guest it contains oats (a cereal containing gluten).')
];
window.DRINKS = (window.DRINKS || []).concat(ZERO);
/* Drinks already in the app that have no alcohol in them. Listed by hand, never guessed
   from ingredient names, because a guest may be relying on it. */
window.ZERO_IDS = ['b-fresh-lemonade', 'b-arnold-palmer', 'b-virgin-mojito-nojito', 'b-shirley-temple', 'b-virgin-mary', 'h-virgin-mary', 'h-ten-of-your-five-a-day'];

/* Service questions: q, a (right answer), w (wrong answers), why. */
window.ZERO_QUIZ = [
  {q: 'A guest says they are not drinking tonight. What is the best first reply?', a: '"Great, we have some good ones. Do you like it sharp, sweet or bitter?"', w: ['"Oh no, how come?"', '"We have Coke, lemonade or water."', '"Not even one?"'], why: 'Treat it like any other order and never ask why. It could be health, faith, pregnancy, recovery or an early start.'},
  {q: 'UK guidance keeps the words "alcohol-free" for drinks at or below which strength?', a: '0.05% ABV', w: ['0.5% ABV', '1.2% ABV', '5% ABV'], why: 'The government was reviewing this in 2026, so check for changes. Many beers and spirits sold as alternatives are 0.5%, so read the label and tell the guest the number.'},
  {q: 'Which of these can you NOT put in an alcohol-free drink?', a: 'Angostura bitters', w: ['Aquafaba', 'Tonic water', 'Elderflower cordial'], why: 'Angostura is 44.7% ABV. Even a dash means the drink is no longer alcohol-free.'},
  {q: 'You are making an alcohol-free sour straight after a Whisky Sour. What do you do with the tins?', a: 'Wash them or use a clean set', w: ['Tip them out and carry on', 'Wipe the rim with a cloth', 'Add extra ice to dilute it'], why: 'Leftover spirit in the tin, strainer or jigger ends up in the drink.'},
  {q: 'A table of four orders three cocktails and one alcohol-free drink. How do you serve it?', a: 'Same care, same quality of glass and garnish, and say its name as you put it down', w: ['In a plain glass so nobody mixes them up', 'First, because it is quick', 'With a straw so it stands out'], why: 'It should feel like part of the round. Naming it also stops the wrong person picking it up.'},
  {q: 'A guest asks if the 0.5% beer is fine because they avoid alcohol completely. What do you say?', a: 'Tell them it is 0.5%, not zero, and offer something with none', w: ['"It is basically nothing, you will be fine."', '"Yes, it is alcohol-free."', '"I would not worry about it."'], why: 'It is their decision, so give them the fact and an option.'},
  {q: 'Which drink suits a guest who normally orders an Old Fashioned?', a: 'Smoked Tea on the Rocks', w: ['Coconut Grove', 'Passion Cloud Sour', 'Spiced Pear Fizz'], why: 'Short, stirred, over an ice ball, smoky and not too sweet: the same mood without the whiskey.'},
  {q: 'What does aquafaba do in a drink?', a: 'Makes a foam, like egg white', w: ['Adds sweetness', 'Adds bitterness', 'Stops it going brown'], why: 'It is the water from tinned chickpeas. Dry shake it exactly as you would egg white.'},
  {q: 'What makes most alcohol-free drinks taste flat?', a: 'Too much sugar and no sharp, bitter or salty edge', w: ['Too much ice', 'Too much citrus', 'Serving them too cold'], why: 'Alcohol brings bite. Replace it with citrus, tea, ginger, salt or bitterness, not more syrup.'},
  {q: 'A guest wants a Cold Brew and Tonic at 10pm. What is worth mentioning?', a: 'It contains caffeine', w: ['It contains gluten', 'It contains milk', 'It is served hot'], why: 'Coffee and tea drinks carry caffeine. Some guests are avoiding it as well as alcohol.'}
];
}
