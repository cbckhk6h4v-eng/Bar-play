/* Course pathways: the content, kept apart from the code in courses.js so it can be
   edited without touching the app.

   Bar Play is independent exam prep. It is not written, endorsed or checked by WSET,
   City & Guilds, BIIAB or any licensing authority. Every question here is written fresh
   from the public syllabus; never paste in questions from a provider's own materials.

   Each course:
     id, name, short, body       names shown in the app
     exam                        the real exam's shape: {questions, pass, minutes, note}
     intro                       what the qualification is and who it suits
     book                        where to book the real exam (a page, not an endorsement)
     free                        free study links worth sending learners to
     practical                   (7106 only) the mock practical's tasks and checklist
     modules[]                   {id, title, weight (questions in a mock), points[], q[]}
       points                    the lesson: short key facts, one per line
       q                         questions: [question, right answer, wrong, wrong, wrong, why]
                                 Options are shuffled when shown. "why" shows after answering.
   Review each course against the awarding body's current specification once a year. */
window.BP_COURSES = [
{
  id: 'aplh',
  name: 'Personal licence (APLH)',
  short: 'APLH',
  body: 'Level 2 Award for Personal Licence Holders, England and Wales',
  exam: {questions: 40, pass: 28, minutes: 60, note: '40 multiple-choice questions in 60 minutes. You need 28 right (70%).'},
  intro: 'The qualification you need before applying to your council for a personal licence. A personal licence lets you authorise alcohol sales and become a Designated Premises Supervisor (DPS). The exam is on the Licensing Act 2003 as it applies in England and Wales.',
  book: [['Get Licensed: free course, exam from £99', 'https://www.get-licensed.co.uk/get-daily/get-the-aplh-course-for-free/']],
  free: [['GOV.UK: alcohol licensing', 'https://www.gov.uk/guidance/alcohol-licensing'], ['GOV.UK: personal licence to sell alcohol', 'https://www.gov.uk/personal-licence-to-sell-alcohol']],
  modules: [
    {id: 'law', title: 'The Licensing Act and the four objectives', weight: 8,
     points: [
      'The Licensing Act 2003 covers England and Wales. Scotland and Northern Ireland have their own laws.',
      'Licensing authorities are the local councils (district, borough or unitary).',
      'Every licensing decision must promote the four licensing objectives: prevention of crime and disorder, public safety, prevention of public nuisance, and protection of children from harm.',
      'Licensable activities: the sale of alcohol by retail, the supply of alcohol in a club, regulated entertainment, and late night refreshment.',
      'Late night refreshment means hot food or hot drink supplied to the public between 11pm and 5am.',
      'There are no standard permitted hours: each premises licence sets its own hours.',
      'Each council publishes a statement of licensing policy, reviewed at least every five years.'
     ],
     q: [
      ['Which of these is one of the four licensing objectives?', 'Protection of children from harm', 'Promotion of local business', 'Reducing alcohol prices', 'Encouraging tourism', 'The four objectives are crime and disorder, public safety, public nuisance and protection of children from harm.'],
      ['Which is NOT one of the four licensing objectives?', 'Promotion of responsible pricing', 'Public safety', 'Prevention of public nuisance', 'Prevention of crime and disorder', 'Pricing is not a licensing objective, although some promotions are banned by the mandatory conditions.'],
      ['Who is the licensing authority for a pub?', 'The local council where the pub is', 'The police', 'HM Revenue and Customs', 'The magistrates\' court', 'Councils took over licensing from the magistrates\' courts under the 2003 Act.'],
      ['Which of these is a licensable activity?', 'Selling hot food to the public at midnight', 'Selling cold sandwiches at midnight', 'Selling soft drinks at 3pm', 'Playing recorded music in a staff room', 'Hot food or hot drink between 11pm and 5am is late night refreshment.'],
      ['Late night refreshment covers hot food or drink supplied between which times?', '11pm and 5am', '10pm and 6am', 'Midnight and 6am', '11pm and 7am', 'It runs from 11pm to 5am.'],
      ['What are the standard permitted opening hours for selling alcohol?', 'There are none: each licence sets its own hours', '11am to 11pm', '10am to midnight', '9am to 2am', 'The 2003 Act removed standard hours. Hours are set in the operating schedule.'],
      ['Which area does the Licensing Act 2003 cover?', 'England and Wales', 'The whole of the UK', 'England only', 'Great Britain', 'Scotland and Northern Ireland have separate licensing laws.'],
      ['How often must a council review its statement of licensing policy?', 'At least every five years', 'Every year', 'Every ten years', 'Only when the law changes', 'The policy is reviewed and published at least every five years.'],
      ['Supplying alcohol to members in a qualifying club is authorised by a…', 'Club premises certificate', 'Personal licence', 'Temporary event notice', 'Late night levy', 'Qualifying clubs use a club premises certificate instead of a premises licence.']
     ]},
    {id: 'licences', title: 'Personal licences, premises licences and the DPS', weight: 10,
     points: [
      'A personal licence lets you sell or authorise the sale of alcohol under a premises licence. It is issued by the council where you live when you apply.',
      'To apply you must be 18 or over, hold an accredited qualification such as the APLH, have the right to work in the UK, and declare any unspent relevant offences (the police can object).',
      'Personal licences no longer need renewing: since 2015 they last indefinitely unless suspended or revoked.',
      'Tell the council that issued your licence if you change your name or address. If charged with a relevant offence, tell the court that you hold a personal licence.',
      'A premises licence is issued by the council where the premises are. It covers the premises, the activities and the hours in the operating schedule.',
      'Where a premises licence allows alcohol sales, it must name a Designated Premises Supervisor (DPS), who must hold a personal licence. Each premises has one DPS.',
      'Every sale of alcohol under a premises licence must be made or authorised by a personal licence holder.',
      'Anyone can apply for a review of a premises licence, including the police and other responsible authorities, local residents and businesses.',
      'Responsible authorities include the police, fire and rescue, environmental health, trading standards, planning, the child protection body, public health and the licensing authority itself.'
     ],
     q: [
      ['Which council issues a personal licence?', 'The council where the applicant lives', 'The council where the applicant works', 'Any council the applicant chooses', 'The council where the premises are', 'You apply to the council for the area where you live.'],
      ['What is the minimum age to hold a personal licence?', '18', '16', '21', '25', 'Applicants must be 18 or over.'],
      ['How long does a personal licence last?', 'Indefinitely, unless it is suspended or revoked', '5 years', '10 years', '1 year', 'Since the Deregulation Act 2015, personal licences no longer expire.'],
      ['Who must be named on a premises licence that allows alcohol sales?', 'A Designated Premises Supervisor', 'Every member of bar staff', 'A local police officer', 'The brewery owner', 'The DPS is named on the licence and must hold a personal licence.'],
      ['Must a DPS hold a personal licence?', 'Yes, always', 'Only at premises open after midnight', 'No, it is optional', 'Only if they are the owner', 'A DPS must hold a personal licence.'],
      ['How many DPSs can one premises have at a time?', 'One', 'Two', 'One per bar inside the premises', 'As many as the owner wants', 'Each premises licence names one DPS.'],
      ['Every sale of alcohol under a premises licence must be…', 'Made or authorised by a personal licence holder', 'Made by the DPS in person', 'Recorded in a refusals book', 'Approved by the police', 'This is a mandatory condition. The personal licence holder need not be behind the bar for every sale.'],
      ['Who issues a premises licence?', 'The council where the premises are', 'The police', 'The council where the owner lives', 'The magistrates\' court', 'Premises licences come from the council for the area where the premises are.'],
      ['What must you do if you change your address while holding a personal licence?', 'Tell the council that issued your licence', 'Nothing', 'Reapply for a new licence', 'Tell the police only', 'Notify the issuing licensing authority of changes to name or address.'],
      ['If charged with a relevant offence, what must a personal licence holder do?', 'Tell the court that they hold a personal licence', 'Hand the licence to their employer', 'Stop working in licensed premises', 'Nothing until convicted', 'The court must be told so it can consider suspending or forfeiting the licence.'],
      ['Who can apply for a review of a premises licence?', 'Responsible authorities and other persons such as residents', 'Only the police', 'Only the licence holder', 'Only the council', 'Any responsible authority or other person can apply for a review.'],
      ['Which of these is a responsible authority?', 'Environmental health', 'The local newspaper', 'A brewery', 'The Chamber of Commerce', 'Responsible authorities include police, fire, environmental health, trading standards, planning and child protection.'],
      ['The document that sets out how a premises will promote the licensing objectives is the…', 'Operating schedule', 'Refusals log', 'Statement of licensing policy', 'Personal licence', 'Applicants submit an operating schedule with their premises licence application.']
     ]},
    {id: 'children', title: 'Age-restricted sales and protecting children', weight: 8,
     points: [
      'It is an offence to sell alcohol to anyone under 18, anywhere. The seller and the premises can both be prosecuted.',
      'It is also an offence for an adult to buy alcohol on behalf of someone under 18 (proxy purchase), and for an under-18 to buy or try to buy alcohol.',
      '16- and 17-year-olds may drink beer, wine or cider with a table meal if an adult is with them and the adult buys it.',
      'Under-16s may not be in premises used exclusively or mainly for selling alcohol while they are open for that, unless an adult is with them.',
      'Every premises must have an age verification policy, a mandatory condition. Most use Challenge 25: anyone who looks under 25 is asked for ID.',
      'Accepted ID: a photo card with the PASS hologram, a passport or a photocard driving licence. Military ID (MOD Form 90) is usually accepted too.',
      'Trading standards and the police run test purchases with young volunteers.',
      'Record refusals in a refusals log: it shows the policy is being followed.'
     ],
     q: [
      ['What is the minimum age to buy alcohol in a pub?', '18', '16', '21', '17', 'Selling alcohol to anyone under 18 is an offence.'],
      ['A 16-year-old is eating a table meal with their parents. Which drink may they have?', 'A glass of wine bought by their parent', 'A vodka and Coke bought by their parent', 'A glass of wine they buy themselves', 'Nothing alcoholic at all', 'Beer, wine or cider only, with a table meal, bought by an accompanying adult.'],
      ['An adult buys a pint for their 17-year-old friend at the bar. What is this?', 'An offence: buying alcohol for a child', 'Legal, as the adult paid', 'Legal, if it is with food', 'Only an offence after 10pm', 'This is a proxy purchase. Only beer, wine or cider with a table meal is allowed for 16- and 17-year-olds.'],
      ['What does a Challenge 25 policy mean?', 'Anyone who looks under 25 is asked for ID', 'Nobody under 25 can be served', 'Only people over 25 can buy spirits', 'ID is checked every 25 minutes', 'Staff ask for ID from anyone who looks under 25, so under-18s are not served by mistake.'],
      ['Which of these is an accepted form of ID?', 'A PASS hologram card', 'A student union card with no hologram', 'A bank card', 'A birth certificate photocopy', 'PASS cards, passports and photocard driving licences are the standard accepted IDs.'],
      ['What must every premises licence include about age checks?', 'An age verification policy', 'A ban on anyone under 25', 'A doorman at all times', 'CCTV at the till', 'An age verification policy is a mandatory condition.'],
      ['Under-16s without an adult may not be in which premises while open for alcohol sales?', 'Premises used exclusively or mainly for supplying alcohol', 'Any restaurant', 'Any premises with a licence', 'Hotels', 'This applies to premises used exclusively or primarily for supplying alcohol, such as most pubs and bars.'],
      ['Why keep a refusals log?', 'To show the age verification policy is being followed', 'It is needed to renew a personal licence', 'To report customers to the police', 'To track stock', 'A log is good evidence of due diligence if an under-age sale is alleged.'],
      ['Who usually carries out test purchases of alcohol?', 'Trading standards or the police, with young volunteers', 'The brewery', 'The DPS', 'HMRC', 'Test purchases check that premises refuse sales to under-18s.']
     ]},
    {id: 'conduct', title: 'Drunkenness, disorder and responsible retailing', weight: 7,
     points: [
      'It is an offence to knowingly sell alcohol to someone who is drunk, or to buy or try to buy alcohol for them.',
      'It is an offence to knowingly allow disorderly conduct on licensed premises.',
      'Staff can refuse to serve anyone, and can ask a drunk or disorderly person to leave. A person who refuses to leave when asked commits an offence, and the police must help remove them if asked.',
      'Signs of drunkenness include slurred speech, loss of balance, glazed eyes, loud or aggressive behaviour and spilling drinks.',
      'Refuse calmly and politely, give a reason that does not embarrass the customer, offer water or a soft drink, and tell a colleague or manager.',
      'Irresponsible promotions are banned by the mandatory conditions, for example drinking games, all-you-can-drink deals and dispensing alcohol straight into a customer\'s mouth.',
      'Free tap water must be available on request.',
      'Small measures must be available and customers told: half pints of beer or cider, 25ml or 35ml of gin, rum, vodka and whisky, and 125ml of still wine.',
      'Alcohol must not be sold below the permitted price: the cost of duty plus VAT.',
      'A UK unit is 10ml of pure alcohol. Units = ABV % × volume in ml ÷ 1000. The low-risk guideline is no more than 14 units a week.'
     ],
     q: [
      ['A customer is slurring and unsteady and asks for another pint. What should you do?', 'Refuse politely and offer water or a soft drink', 'Serve a half pint instead', 'Serve them if their friend pays', 'Serve them, as they are a regular', 'Selling alcohol to someone who is drunk is an offence.'],
      ['Is it an offence to buy a drink for someone who is drunk?', 'Yes', 'No, only the seller is liable', 'Only after 11pm', 'Only in a nightclub', 'Obtaining alcohol for a person who is drunk is an offence.'],
      ['A customer refuses to leave after being asked because they are disorderly. What is true?', 'They commit an offence, and the police must help remove them if asked', 'Staff must let them stay until closing', 'Only the DPS may ask them to leave', 'They can stay if they stop drinking', 'Failing to leave licensed premises when asked is an offence.'],
      ['Which promotion is banned as irresponsible?', 'All you can drink for a fixed price', 'A cocktail of the week', 'Two-course meal with a glass of wine', 'Half-price soft drinks', 'Unlimited drinking for a fixed price is an irresponsible promotion.'],
      ['What must premises provide free of charge on request?', 'Tap water', 'Soft drinks', 'Snacks', 'Taxi numbers', 'Free tap water is a mandatory condition.'],
      ['Which small measure must be available for still wine?', '125ml', '100ml', '150ml', '175ml', 'Still wine must be available in 125ml.'],
      ['How much pure alcohol is one UK unit?', '10ml', '8ml', '12ml', '25ml', 'One unit is 10ml (8g) of pure alcohol.'],
      ['How many units are in a 250ml glass of 12% wine?', '3', '2', '1.5', '4', '12 × 250 ÷ 1000 = 3 units.'],
      ['What is the UK low-risk drinking guideline?', 'No more than 14 units a week', 'No more than 21 units a week', 'No more than 4 units a day', 'No more than 28 units a week', 'The Chief Medical Officers\' guideline is 14 units a week for men and women.'],
      ['What is the lowest price alcohol can be sold for in England?', 'The cost of duty plus VAT', 'Any price the DPS sets', 'Cost price', '£1 a unit', 'The mandatory condition bans selling below duty plus VAT.']
     ]},
    {id: 'police', title: 'Enforcement, temporary events and closures', weight: 7,
     points: [
      'A Temporary Event Notice (TEN) lets you carry on licensable activities for a short event without a premises licence.',
      'A TEN covers up to 499 people at any one time and up to 168 hours (7 days) per event.',
      'One premises can have up to 15 TENs a year, covering no more than 21 days in total.',
      'A personal licence holder can give up to 50 TENs a year (10 of them late). Someone without one can give up to 5 (2 late).',
      'A standard TEN must be given at least 10 working days before the event. A late TEN is given 5 to 9 working days before.',
      'The police and environmental health can object to a TEN.',
      'The police and the council can issue a closure notice for premises causing nuisance or disorder, under the Anti-social Behaviour, Crime and Policing Act 2014. A court can then make a closure order.',
      'Police and authorised council officers can enter licensed premises to check that licensable activities follow the licence.',
      'A court can suspend or take away (forfeit) a personal licence if the holder is convicted of a relevant offence. Councils can also suspend or revoke one.'
     ],
     q: [
      ['What is the maximum number of people allowed at a TEN at any one time?', '499', '500', '250', '1,000', 'A TEN covers up to 499 people at any one time, staff included.'],
      ['What is the longest a single TEN can last?', '168 hours (7 days)', '24 hours', '96 hours', '14 days', 'Each TEN can last up to 168 hours.'],
      ['How many TENs can one premises have in a year?', '15', '12', '5', '50', 'Up to 15 a year, covering no more than 21 days in total.'],
      ['How many TENs can a personal licence holder give in a year?', '50', '15', '5', '12', 'Personal licence holders can give up to 50, of which 10 can be late TENs.'],
      ['How much notice is needed for a standard TEN?', 'At least 10 working days', 'At least 5 working days', '24 hours', '28 days', 'Late TENs can be given 5 to 9 working days before the event.'],
      ['Who can object to a TEN?', 'The police and environmental health', 'Any customer', 'Only the licensing authority', 'Neighbouring pubs', 'Only the police and environmental health can object.'],
      ['Under which law can police or the council issue a closure notice for nuisance or disorder?', 'The Anti-social Behaviour, Crime and Policing Act 2014', 'The Weights and Measures Act 1985', 'The Food Safety Act 1990', 'The Gambling Act 2005', 'The 2014 Act gives closure powers to the police and councils.'],
      ['What can a court do to a personal licence holder convicted of a relevant offence?', 'Suspend the licence or order it forfeited', 'Nothing, licences cannot be removed', 'Only issue a warning', 'Transfer the licence to the DPS', 'Courts can suspend for up to six months or order forfeiture.']
     ]}
  ]
},
{
  id: 'cg7106',
  name: 'Professional Bartending (City & Guilds 7106)',
  short: 'C&G 7106',
  body: 'City & Guilds Level 2 Award in Professional Bartending (Cocktails)',
  exam: {questions: 30, pass: 21, minutes: 40, note: 'The real award is a practical assignment plus a short-answer test, marked by your centre. This mock uses 30 multiple-choice questions to check the same knowledge, and the mock practical below rehearses the assignment.'},
  intro: 'A practical bartending award for people aged 18 and over. You prepare a bar, make and serve cocktails using the main methods, and answer questions on equipment, drinks and responsible service. There is an optional free-pouring assessment.',
  book: [['City & Guilds 7106: find a centre', 'https://www.cityandguilds.com/en/qualifications-and-apprenticeships/hospitality-and-catering/hospitality-and-catering/7106-professional-bartending-cocktails']],
  free: [['Diageo Bar Academy e-learning', 'https://www.diageobaracademy.com/en_zz/e-learning/']],
  practical: {
    minutes: 20,
    brief: 'Set up your station, then make three cocktails for your assessor: one shaken, one stirred and one built. Free pour the base spirit of one of them if you are taking the free-pour option.',
    setup: ['Hands washed, clean uniform, hair tied back', 'Station clean and dry, bins empty', 'Equipment laid out: shaker, strainers, jigger, bar spoon, muddler, mixing glass', 'Fresh ice in the well, ice scoop (never a glass) in use', 'Garnishes cut, covered and labelled', 'Glassware polished and chilled where needed'],
    criteria: [
     ['Hygiene', 'Handles glasses by the stem or base, never the rim; wipes spills straight away; separate cloths for bar and glasses'],
     ['Equipment', 'Picks the right tools for each drink and uses them safely'],
     ['Recipe', 'Follows the house spec: right ingredients, measures and order'],
     ['Method', 'Shakes hard and long enough, stirs to dilution without aeration, builds in order over ice'],
     ['Glass and ice', 'Right glass, chilled where needed, right ice for each drink'],
     ['Garnish', 'Right garnish, fresh, placed neatly'],
     ['Presentation', 'Drink looks like the spec photo; glass clean, no drips; napkin or coaster'],
     ['Service', 'Greets the guest, names the drink, serves from the right side, checks they are happy'],
     ['Responsible service', 'Knows the measures and units in each drink and when to refuse'],
     ['Speed and order', 'Works in a sensible order, keeps the station tidy, finishes in time']
    ]
  },
  modules: [
    {id: 'equip', title: 'Equipment, glassware and ice', weight: 6,
     points: [
      'Boston shaker: a metal tin and a glass or smaller tin. Cobbler shaker: three pieces with a built-in strainer.',
      'Hawthorne strainer (with a spring) fits a shaker tin. Julep strainer fits a mixing glass for stirred drinks. A fine strainer catches ice shards and pulp (double straining).',
      'Jigger: the measure. Use it for every spirit poured on its own or with a mixer in the UK, in 25ml or 35ml (or multiples).',
      'Bar spoon: for stirring and layering. Muddler: for crushing fruit, herbs and sugar.',
      'Glassware: highball or collins for long drinks, rocks or old fashioned for short drinks over ice, coupe or martini for drinks served up, flute for sparkling.',
      'Ice: cubed for shaking and most drinks, crushed for juleps and swizzles, large blocks for slow dilution in spirit-forward drinks. Always use a scoop, never a glass.'
     ],
     q: [
      ['Which strainer is used with a mixing glass for a stirred drink?', 'Julep strainer', 'Hawthorne strainer', 'Tea strainer', 'Cobbler cap', 'The julep strainer sits inside the mixing glass.'],
      ['What is double straining for?', 'To catch ice shards and pulp', 'To make the drink colder', 'To add more dilution', 'To measure the drink', 'A fine strainer under the Hawthorne catches small ice and fruit bits.'],
      ['Why must you never scoop ice with a glass?', 'The glass can chip or break into the ice', 'It melts the ice', 'It is too slow', 'It is fine to do', 'Broken glass in the ice well means emptying and cleaning the whole well.'],
      ['Which glass suits a drink served "up" without ice?', 'Coupe', 'Highball', 'Rocks', 'Pint', 'Drinks served up go in a stemmed coupe or martini glass so hands do not warm them.'],
      ['What is a muddler used for?', 'Crushing fruit, herbs and sugar', 'Stirring', 'Measuring', 'Straining', 'Muddle to release oils and juice before adding spirit and ice.'],
      ['Which ice is usual for a julep?', 'Crushed', 'Large block', 'No ice', 'Cracked cubes only', 'Juleps and swizzles use crushed ice.'],
      ['A three-piece shaker with a built-in strainer is a…', 'Cobbler shaker', 'Boston shaker', 'French shaker', 'Mixing glass', 'The cobbler has a tin, a strainer top and a cap.']
     ]},
    {id: 'methods', title: 'Cocktail methods and balance', weight: 8,
     points: [
      'Shake drinks with citrus, cream, egg or other cloudy ingredients: hard, with plenty of ice, for about 10 to 15 seconds.',
      'Stir drinks made only of spirits, wines and liqueurs, such as a Martini or Manhattan, to chill and dilute without bubbles or cloudiness.',
      'Build long drinks in the glass over ice, adding ingredients in order and topping with the mixer last.',
      'Blend frozen drinks with crushed ice in a blender. Muddle before adding spirit. Layer with the back of a bar spoon, densest (sweetest) liquid first.',
      'A dry shake (no ice) first, then a shake with ice, helps egg white foam.',
      'Balance: strong (spirit), weak (dilution and mixers), sweet (sugar, liqueurs) and sour or bitter (citrus, bitters).',
      'Dilution from ice is part of the recipe: a shaken drink gains roughly a quarter of its volume in water.',
      'Cocktail families: sours (spirit, citrus, sugar), highballs (spirit and mixer), old fashioneds (spirit, sugar, bitters), and stirred Martini-style drinks.'
     ],
     q: [
      ['Which drink should be stirred, not shaken?', 'Manhattan', 'Whisky Sour', 'Daiquiri', 'Margarita', 'All-spirit drinks are stirred to keep them clear and silky.'],
      ['Which drink should be shaken?', 'A drink with fresh lemon juice', 'A Negroni', 'An Old Fashioned', 'A Martini', 'Citrus needs shaking to mix and aerate.'],
      ['When building a highball, what goes in last?', 'The mixer', 'The spirit', 'The ice', 'The garnish', 'Ice, spirit, then top with the mixer, then garnish.'],
      ['What is a dry shake?', 'Shaking without ice, usually to foam egg white', 'Shaking with crushed ice', 'Shaking a drink with no juice', 'Stirring then shaking', 'Dry shake first, then shake again with ice.'],
      ['When layering, which liquid goes in first?', 'The densest, usually the sweetest', 'The strongest spirit', 'The lightest', 'Cream', 'Heavier, sugary liquids sink, so they go in first.'],
      ['Which four parts make a balanced cocktail?', 'Strong, weak, sweet and sour or bitter', 'Spirit, ice, glass and garnish', 'Hot, cold, sweet and salty', 'Base, modifier, garnish and glass', 'Spirit, dilution, sweetness and acidity or bitterness.'],
      ['Which family is spirit, citrus and sugar?', 'Sours', 'Highballs', 'Fizzes without citrus', 'Old fashioneds', 'Sours balance spirit with citrus and sugar.'],
      ['Why does a shaken drink need enough ice?', 'More ice chills faster with controlled dilution', 'Less ice makes it stronger and better', 'Ice adds flavour', 'It does not matter', 'A full tin chills quickly; too little ice melts fast and over-dilutes.'],
      ['How long should a typical cocktail be shaken?', 'About 10 to 15 seconds, hard', '2 seconds', '1 minute', 'Until the tin is warm', 'Long enough to chill and dilute, usually until the tin frosts.']
     ]},
    {id: 'drinks', title: 'Spirits, beer and wine service', weight: 8,
     points: [
      'Main spirit categories: vodka, gin, rum, whisky, brandy and tequila, plus liqueurs (sweetened spirits).',
      'UK measures: gin, rum, vodka and whisky sold on their own or with a mixer must be 25ml or 35ml (or multiples). A premises uses one of the two, and must display which.',
      'Draught beer and cider are sold in a third, half or two-thirds of a pint, or multiples of half a pint.',
      'Wine by the glass is usually offered in 125ml, 175ml and 250ml. The 125ml must be available.',
      'Pour lager into a clean glass held at about 45 degrees, then straighten it to build the head.',
      'Serve white, rosé and sparkling wine chilled (about 6 to 10°C) and most red wine at cool room temperature.',
      'Check every bottle and keg for date and condition. Rotate stock: first in, first out.'
     ],
     q: [
      ['Which spirit measures are legal in the UK for gin, rum, vodka and whisky?', '25ml or 35ml, or multiples', '20ml or 40ml', '30ml or 50ml', 'Any measure', 'The Weights and Measures order sets 25ml or 35ml for these four spirits.'],
      ['Draught beer can be sold in which measures?', 'A third, half or two-thirds of a pint, or multiples of half a pint', 'Any size', '330ml or 500ml', 'Only pints', 'These are the legal draught beer and cider measures.'],
      ['Which wine glass size must be available?', '125ml', '150ml', '175ml', '250ml', '125ml of still wine must be on offer.'],
      ['How should you hold a glass when pouring lager?', 'At about 45 degrees, then upright to form the head', 'Upright the whole time', 'Upside down first', 'Tilted all the way', 'Tilting reduces fobbing; straightening builds the head.'],
      ['At what temperature is white wine usually served?', 'About 6 to 10°C', 'About 18°C', 'Below 0°C', 'At body temperature', 'Chill whites, rosés and sparkling wine.'],
      ['What does "first in, first out" mean?', 'Use older stock before newer stock', 'Serve the first customer first', 'Open new bottles first', 'Bin the oldest stock', 'Stock rotation keeps everything in date.'],
      ['A liqueur is a spirit that has been…', 'Sweetened and flavoured', 'Aged for 10 years', 'Distilled three times', 'Mixed with beer', 'Liqueurs must be sweetened.'],
      ['Which is a juniper-flavoured spirit?', 'Gin', 'Rum', 'Tequila', 'Brandy', 'Juniper must be the main flavour in gin.']
     ]},
    {id: 'safety', title: 'Hygiene, safety and responsible service', weight: 8,
     points: [
      'Wash hands before work, after breaks, after handling waste or money, and after touching your face or hair.',
      'Hold glasses by the base or stem. Never put fingers inside a glass or touch the rim.',
      'Keep separate cloths for wiping the bar and polishing glasses. Wipe spills straight away to stop slips.',
      'Cover and date cut garnishes, and keep dairy and juices in the fridge.',
      'There are 14 allergens that must be declared, including milk, eggs, nuts, peanuts, sulphites, celery and cereals containing gluten. Know what is in every drink.',
      'Broken glass in the ice well: stop, empty the well completely, clean it and refill. Never fish for the pieces.',
      'Refuse service to anyone under 18 or drunk, politely and with a manager\'s support.',
      'Know how many units are in each drink you serve.'
     ],
     q: [
      ['A glass breaks in the ice well. What should you do?', 'Empty the well, clean it and refill it', 'Pick out the pieces you can see', 'Keep using the ice from the other side', 'Cover it with fresh ice', 'There is no safe way to find every piece. Burn the ice (melt it with hot water) and start again.'],
      ['How should you carry a clean glass to a guest?', 'By the base or stem', 'With fingers inside the rim', 'By the rim', 'Stacked inside another glass', 'Never touch where the guest drinks.'],
      ['How many allergens must food businesses declare in the UK?', '14', '8', '10', '20', 'There are 14 declarable allergens.'],
      ['Which of these is one of the 14 allergens?', 'Sulphites', 'Sugar', 'Citric acid', 'Caffeine', 'Sulphites (in wine and some cordials) are an allergen to declare.'],
      ['When must you wash your hands?', 'After handling waste or money, and after breaks', 'Only at the start of a shift', 'Only after using the toilet', 'Only when they look dirty', 'Wash often, and always after anything dirty.'],
      ['Why keep separate cloths for the bar top and glasses?', 'To stop dirt and bacteria spreading to glasses', 'To save cloths', 'It is a style choice', 'So they dry faster', 'Cross-contamination is the risk.'],
      ['A guest who is clearly drunk orders a cocktail. You should…', 'Refuse politely, offer water and tell your manager', 'Serve a weaker version', 'Serve it and say nothing', 'Ask their friend to order it', 'Selling to a drunk person is an offence.'],
      ['How should cut garnishes be stored during service?', 'Covered, dated and chilled where needed', 'Uncovered on the bar top', 'In the ice well', 'In a warm spot so they release aroma', 'Cover them to keep out dust and flies, and date them.']
     ]}
  ]
},
{
  id: 'wset1',
  name: 'Spirits Level 1 (WSET-style)',
  short: 'Spirits L1',
  body: 'Preparation for the WSET Level 1 Award in Spirits',
  exam: {questions: 30, pass: 21, minutes: 45, note: '30 multiple-choice questions in 45 minutes, closed book. You need 21 right (70%). In the real exam about 5 questions are on production, 20 on spirit types and 5 on service and cocktails.'},
  intro: 'A one-day introduction to how spirits are made, the main categories and how to serve them. Good for bartenders who want to talk confidently about what is on the back bar.',
  book: [['WSET: find a course', 'https://www.wsetglobal.com/explore-courses/wset-school/wset-school-level-1-award-in-spirits']],
  free: [['Diageo Bar Academy e-learning', 'https://www.diageobaracademy.com/en_zz/e-learning/']],
  modules: [
    {id: 'make', title: 'How spirits are made', weight: 5,
     points: [
      'Four key steps: prepare the raw material, ferment, distil, then treat after distilling (ageing, blending, flavouring, diluting).',
      'Fermentation: yeast turns sugar into alcohol and carbon dioxide. Starchy materials such as grain must first be turned into sugar.',
      'Distillation separates and concentrates the alcohol by heating, because alcohol boils at a lower temperature than water.',
      'Pot stills work in batches and give more flavour at a lower strength. Column stills run continuously and give a lighter, more neutral spirit at a higher strength.',
      'Oak ageing adds colour and flavours such as vanilla and toast. New oak gives more flavour than old oak.',
      'Sweetness comes from added sugar. Colour comes from oak, caramel or other colourings.'
     ],
     q: [
      ['What does yeast produce during fermentation?', 'Alcohol and carbon dioxide', 'Sugar and water', 'Oak flavours', 'Starch', 'Yeast eats sugar and makes alcohol and CO2.'],
      ['Why does distillation work?', 'Alcohol boils at a lower temperature than water', 'Water boils at a lower temperature than alcohol', 'Yeast is removed by heat', 'Sugar evaporates first', 'Heating vaporises the alcohol first so it can be collected.'],
      ['Which still gives a more flavoursome spirit at a lower strength?', 'Pot still', 'Column still', 'Both equally', 'Neither', 'Pot stills give more pronounced flavour.'],
      ['Which still works continuously?', 'Column still', 'Pot still', 'Alembic', 'Batch still', 'Column stills run without stopping.'],
      ['What does ageing in new oak usually add?', 'Colour and vanilla or toasty flavours', 'Sweetness from sugar', 'Juniper', 'Higher alcohol', 'Oak adds colour and flavour; new oak adds more than old.'],
      ['Which is the correct order of production?', 'Raw material, fermentation, distillation, post-distillation', 'Distillation, fermentation, raw material, ageing', 'Fermentation, raw material, ageing, distillation', 'Ageing, fermentation, distillation, bottling', 'Fermentation must come before distillation.'],
      ['Grain must be converted into what before it can be fermented?', 'Sugar', 'Alcohol', 'Water', 'Oak', 'Yeast can only ferment sugar.']
     ]},
    {id: 'brown', title: 'Brandy, whisky and rum', weight: 10,
     points: [
      'Cognac: brandy from grapes grown in a defined area of France, double distilled in pot stills, aged at least two years in oak. VS is at least 2 years, VSOP at least 4, XO longer.',
      'Scotch whisky must be distilled and aged in Scotland for at least three years. Single malt is made from malted barley in pot stills at one distillery. Blended Scotch mixes malt and grain whisky.',
      'Peat smoke used when drying barley gives some Scotch a smoky flavour.',
      'Bourbon: at least 51% corn, aged in new charred oak, can be made anywhere in the USA. Tennessee whiskey is similar but made in Tennessee and filtered through charcoal. Rye whiskey is at least 51% rye.',
      'Other important whiskies come from Ireland, Canada and Japan.',
      'Rum is made from sugar cane juice or molasses, in pot or column stills. Styles: white (light), golden and dark (often coloured or sweetened, more body).'
     ],
     q: [
      ['What is Cognac made from?', 'Grapes', 'Barley', 'Sugar cane', 'Agave', 'Cognac is a grape brandy from France.'],
      ['What is the minimum age of a VSOP Cognac?', '4 years', '2 years', '6 years', '10 years', 'VS is at least 2 years and VSOP at least 4.'],
      ['What is the minimum time Scotch whisky must be aged?', '3 years', '2 years', '5 years', '12 years', 'The minimum is three years in oak in Scotland.'],
      ['What is single malt Scotch made from?', 'Malted barley', 'Corn', 'Rye', 'A mix of grains and potatoes', 'Malted barley, in pot stills, at one distillery.'],
      ['A smoky flavour in some Scotch comes from…', 'Peat smoke used to dry the barley', 'Charred new oak', 'Added flavourings', 'Column stills', 'Peat fires dry the malted barley.'],
      ['Bourbon must be made from at least 51% of which grain?', 'Corn', 'Rye', 'Barley', 'Wheat', 'Corn (maize) gives bourbon its sweetness.'],
      ['What kind of barrel must bourbon be aged in?', 'New charred oak', 'Old sherry casks', 'Steel tanks', 'Used bourbon barrels', 'New oak gives bourbon its vanilla and colour.'],
      ['What makes Tennessee whiskey different from bourbon?', 'It is filtered through charcoal and made in Tennessee', 'It is made from rye', 'It is aged in old oak', 'It is unaged', 'Charcoal filtering before ageing is the key step.'],
      ['Rum is made from…', 'Sugar cane juice or molasses', 'Grapes', 'Agave', 'Potatoes', 'Sugar cane products are the raw material.'],
      ['Which rum style is usually lightest in flavour and colour?', 'White rum', 'Dark rum', 'Spiced rum', 'Golden rum', 'White rums are often column distilled and filtered.'],
      ['Which country is NOT one of the main whisky producers named on the course?', 'Mexico', 'Ireland', 'Japan', 'Canada', 'Scotland, the USA, Ireland, Canada and Japan are the key whisky countries.']
     ]},
    {id: 'clear', title: 'Vodka, tequila, gin and liqueurs', weight: 10,
     points: [
      'Vodka can be made from any raw material (grain and potato are traditional), distilled to a high strength of about 95 to 96% and usually unaged, so it is neutral.',
      'Tequila is made from blue agave grown in a defined area of Mexico. The agave is cooked to turn its starches into sugar. "100% agave" on the label means no other sugars were used.',
      'Tequila styles: blanco or silver (unaged), oro or gold (often coloured), reposado (rested in oak for a short time) and añejo (aged longer).',
      'Gin is a neutral spirit flavoured with botanicals. Juniper must be the main flavour. London Dry gin has no flavourings added after distilling, except a little sugar.',
      'Flavoured spirits include spiced rum and flavoured vodka.',
      'Liqueurs are spirits that are sweetened and usually flavoured and coloured, on a neutral or characterful base.'
     ],
     q: [
      ['What is the main flavour that must lead in gin?', 'Juniper', 'Citrus', 'Coriander', 'Cucumber', 'Juniper must be the predominant flavour.'],
      ['Tequila is made from which plant?', 'Blue agave', 'Sugar cane', 'Cactus', 'Corn', 'Only blue agave can be used for tequila.'],
      ['What does "100% agave" on a tequila label mean?', 'No sugars other than agave were used', 'It is aged 100 days', 'It is 100 proof', 'It is made in one distillery', 'Other tequilas may use some other sugars.'],
      ['Which tequila style is unaged?', 'Blanco', 'Reposado', 'Añejo', 'Extra añejo', 'Blanco or silver is bottled without ageing.'],
      ['Which tequila is rested in oak for a short time?', 'Reposado', 'Blanco', 'Oro', 'Mezcal', 'Reposado means rested.'],
      ['Vodka is usually distilled to about what strength?', '95 to 96% ABV', '40% ABV', '60% ABV', '70% ABV', 'High-strength distillation makes it neutral; it is diluted before bottling.'],
      ['Which raw material can vodka be made from?', 'Any agricultural raw material', 'Only potatoes', 'Only grapes', 'Only rye', 'Grain and potato are traditional, but any raw material can be used.'],
      ['What must a liqueur have?', 'Added sweetness', 'At least 3 years of ageing', 'Juniper', 'Agave', 'Liqueurs are sweetened spirits.'],
      ['London Dry gin may have nothing added after distillation except…', 'A small amount of sugar', 'Colouring', 'Fruit juice', 'Flavourings', 'Flavour must come from botanicals during distillation.'],
      ['Agave is cooked before fermentation to…', 'Turn its starches into sugar', 'Add a smoky flavour only', 'Kill the yeast', 'Add colour', 'Cooking converts starch to fermentable sugar.']
     ]},
    {id: 'serve', title: 'Storage, service and cocktails', weight: 5,
     points: [
      'Store spirits upright, out of direct sunlight, at a steady cool temperature, with the cap on. Poor storage dulls flavour and colour.',
      'Key cocktail ingredients: fresh fruit juices, simple syrups and cocktail bitters.',
      'Equipment: jigger, bottle pourer, muddler, Boston shaker, Hawthorne strainer, fine sieve, mixing glass, bar spoon and julep strainer.',
      'Glassware: cocktail or martini glass, margarita glass, tumbler or old fashioned, highball or collins, and shot glass.',
      'A balanced cocktail has four parts: strong, weak, sour or bitter, and sweet.',
      'Tasting: look (appearance), smell (nose), taste (palate: flavours, sweetness, texture) and the finish (how long it lasts).'
     ],
     q: [
      ['How should opened spirits be stored?', 'Upright, sealed, cool and out of sunlight', 'On their side in the sun', 'Open to breathe', 'In the freezer only', 'Light and heat dull a spirit.'],
      ['Which is a key cocktail ingredient on the course?', 'Cocktail bitters', 'Table salt', 'Milk powder', 'Tonic syrup only', 'Juices, simple syrups and bitters are the three named.'],
      ['Which glass is a highball also called?', 'Collins', 'Coupe', 'Snifter', 'Rocks', 'Highball and collins glasses are both tall.'],
      ['What is a bottle pourer?', 'A spout fitted to the bottle to control the pour', 'A jug', 'A type of shaker', 'A strainer', 'Pourers give a steady flow for jiggering or free pouring.'],
      ['The finish of a spirit describes…', 'How long the flavour lasts after swallowing', 'Its colour', 'The bottle label', 'Its price', 'Length and complexity of the finish are part of tasting.'],
      ['Which is NOT one of the four balance factors?', 'Salty', 'Strong', 'Sweet', 'Sour or bitter', 'Strong, weak, sweet and sour or bitter.']
     ]}
  ]
}
];
