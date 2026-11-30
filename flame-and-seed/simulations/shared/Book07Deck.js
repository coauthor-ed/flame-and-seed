// Arcade decks for Book 07 (Book VII - The Whisper). Plain data only: a deck
// holds what the lessons already taught and nothing more. Every `why` is the one
// line the why card shows after a mix-up, so write it as evidence, not as a
// restated answer.

export const HORMONE_JOBS = {
  pairs: [
    {
      prompt: 'Insulin',
      answer: 'Cells take glucose in',
      group: 'hormone',
      why: 'released when blood sugar is high, after a meal; it tells the liver to deposit',
    },
    {
      prompt: 'Glucagon',
      answer: 'The liver lets glucose go',
      group: 'hormone',
      why: 'released when blood sugar is low, between meals, and the line rises',
    },
    {
      prompt: 'Adrenaline',
      answer: 'A startle: the heart pounds',
      group: 'hormone',
      why: 'the gland above the kidney; in the heart the same relay ends in a faster beat',
    },
    {
      prompt: 'Cyclic AMP',
      answer: "The relay's first messenger",
      group: 'relay',
      why: 'an enzyme built into the wall snips two phosphates off ATP and rings the rest, hundreds a second',
    },
    {
      prompt: 'Amplification',
      answer: 'Each step sets off many',
      group: 'relay',
      why: 'one receptor, a hundred enzymes, ten thousand of the next, a million of the next',
    },
    {
      prompt: 'The gland behind the stomach',
      answer: 'The pancreas',
      group: 'gland',
      why: 'two clusters of cells there, each sensing blood glucose directly',
    },
    {
      prompt: 'Insulin gets inside the cell',
      answer: 'No - it stops at the wall',
      group: 'mixup',
      myth: true,
      why: 'the messenger fits a receptor on the outside face; only the bend gets in',
    },
    {
      prompt: 'One messenger, one response',
      answer: 'No - the relay multiplies it',
      group: 'mixup',
      myth: true,
      why: 'one molecule in, millions of glucose out: that is the relay of Book VII L01',
    },
  ],
};

export const NERVE_IMPULSE = {
  sequences: [
    {
      title: 'At one spot, past the threshold: first to last',
      items: [
        'Sodium gates open',
        'The voltage flips',
        'Potassium gates open',
        'Sodium gates shut',
        'The voltage falls back',
      ],
      why: 'sodium rushes in down its gradient, then potassium carries the spot back past rest',
    },
    {
      title: 'The wave down the whole axon: first to last',
      items: [
        'A poke lifts the voltage at the end',
        'Past threshold, its gates open',
        'Sodium floods in; voltage flips',
        'The flip opens the next spot',
        'A full wave runs the whole length',
      ],
      why: 'each spot fires on its own stored gradient, so the wave does not weaken on the way',
    },
    {
      title: 'A poke that is too small: first to last',
      items: [
        'The voltage lifts a little',
        'It never reaches minus fifty-five',
        'The sodium gates stay shut',
        'The nudge spreads and fades',
      ],
      why: 'below the threshold nothing travels: a bump that fades is not a wave',
    },
  ],
};

export const BACTERIA_MYTHS = {
  statements: [
    {
      text: 'A bacterium has to meet another bacterium to know it is not alone.',
      truth: false,
      myth: true,
      why: 'it never touches one; it reads the concentration of a molecule it leaked itself',
    },
    {
      text: 'Bacteria on a stone in a fast stream reach a quorum sooner than in still water.',
      truth: false,
      myth: true,
      why: 'the flow carries the signal away, so the concentration at the surface stays thin',
    },
    {
      text: 'Brushing your teeth removes plaque by killing the bacteria.',
      truth: false,
      myth: true,
      why: 'it scrapes the mat off and scatters the cells below their threshold; the survivors rebuild it',
    },
    {
      text: 'Every bacterium reads every signal molecule any other bacterium makes.',
      truth: false,
      myth: true,
      why: 'some are read only by their own kind; autoinducer-2 seems to be made and read by many species',
    },
    {
      text: 'A quorum is reached when enough of the leaked signal has built up at the surface.',
      truth: true,
      why: 'concentration is a headcount: more cells in a fixed space, more signal per litre',
    },
    {
      text: 'Past the threshold the cells switch on genes for a sticky coat of sugars and proteins.',
      truth: true,
      why: 'each cell secretes it, the coats merge, and the colony is glued to the surface',
    },
    {
      text: 'Deep biofilm cells resist antibiotics: the matrix slows the drug and they grow slowly.',
      truth: true,
      why: 'most antibiotics only kill cells that are growing, which is why plaque is scraped, not rinsed',
    },
    {
      text: 'A colony in a gap between teeth reaches a quorum faster than one in fast flow.',
      truth: true,
      why: 'still water lets the signal build; a wash keeps it thin and the cells live as loners',
    },
  ],
};

export const SIGNAL_KEY = {
  groups: [
    { id: 'water', label: 'In water', tone: 1, why: 'a liquid the signal builds up in or is carried away by' },
    { id: 'ground', label: 'On the ground', tone: 3, why: 'a molecule laid on a surface for others to walk over' },
    { id: 'air', label: 'In the air', tone: 5, why: 'carried by the air from one body to another' },
  ],
  key: {
    ask: 'Is the signal travelling in water?',
    yes: 'water',
    no: {
      ask: 'Is it laid on a surface, for feet to find?',
      yes: 'ground',
      no: 'air',
    },
  },
  items: [
    {
      name: 'Bacteria in a squid pouch',
      is: 'water',
      why: 'the pouch is small, so the leaked molecule cannot drift away and builds to the threshold',
    },
    {
      name: 'The film on your teeth',
      is: 'water',
      why: 'saliva is mostly water, and a still mouth lets the signal build overnight',
    },
    {
      name: 'An ant carrying food home',
      is: 'ground',
      why: 'it lays a drop on the floor as it walks home, and evaporation wears that drop off',
    },
    {
      name: 'A scent line on the floor',
      is: 'ground',
      why: 'a finger wiped the line and the ants lost it: the trail was on the surface, not in the air',
    },
    {
      name: 'A moth finding a mate',
      is: 'air',
      why: 'a pheromone carried across kilometres of air; the receptors are so sharp a few molecules do',
    },
    {
      name: "A bee's alarm to the hive",
      is: 'air',
      why: 'an alarm pheromone carried in the air, and the hive stings the same spot',
    },
  ],
};

export const TISSUE_JOBS = {
  groups: [
    { id: 'transport', label: 'Transport', tone: 1, why: 'the two pipes that move something a long way' },
    { id: 'cover', label: 'Cover', tone: 3, why: 'one cell thick with a wax coat, holding water in' },
    { id: 'food', label: 'Make food', tone: 5, why: 'chloroplasts packed in, and the air gaps that feed them' },
    { id: 'grow', label: 'Grow', tone: 7, why: 'the small groups at the tips that never stop dividing' },
  ],
  items: [
    {
      name: 'Xylem, the sugar pipe',
      is: 'transport',
      myth: true,
      why: 'xylem is the water pipe, dead cells with walls only; sugar leaves by the phloem',
    },
    {
      name: 'Phloem: sugar to the root',
      is: 'transport',
      why: 'living cells that load the sugar the leaf makes and carry it to the root and the tips',
    },
    {
      name: 'Skin as tall green cells',
      is: 'cover',
      myth: true,
      why: 'the skin is one cell thick with a wax coat; the tall green cells are the palisade',
    },
    {
      name: 'The skin: one cell, a wax coat',
      is: 'cover',
      why: 'it keeps water in, and its pore cells open and close the holes for the gases',
    },
    {
      name: 'Pore cells: a pair that swells',
      is: 'cover',
      why: 'they change shape by turgor to open a hole for carbon dioxide in and oxygen out',
    },
    {
      name: 'Palisade cells, green and tall',
      is: 'food',
      why: 'packed with chloroplasts, and they are the cells that make the sugar',
    },
    {
      name: 'Spongy cells, gaps for air',
      is: 'food',
      why: 'the gaps let gas reach the palisade, so the sugar-making cells keep working',
    },
    {
      name: 'A meristem, a finished cell',
      is: 'grow',
      myth: true,
      why: 'a meristem is the group that keeps dividing; its cells take on jobs as they are pushed away',
    },
    {
      name: 'Meristems at the stem tip',
      is: 'grow',
      why: 'every new cell of the plant is born in a group like this, at the growing ends',
    },
    {
      name: 'Meristems at the root tip',
      is: 'grow',
      why: 'a root tip is a dividing group too, and a green cell put there makes no sugar in the dark',
    },
  ],
};

export const BOOK07_TERMS = {
  pairs: [
    // -- Book VII: signals -------------------------------------------------------------
    {
      prompt: 'A signal',
      answer: 'Changes what another cell does',
      group: 'signal',
      why: 'it fits a receptor on the outside face; the message crosses, not the molecule',
    },
    {
      prompt: 'A hormone',
      answer: 'Gland-made, blood-carried',
      group: 'signal',
      why: 'a signal made by a gland and carried by the blood to cells elsewhere',
    },
    {
      prompt: 'Cyclic AMP',
      answer: "The relay's first messenger",
      group: 'signal',
      why: 'an enzyme in the wall snips two phosphates off ATP and rings the rest, hundreds per second',
    },
    // -- Book VII: nerves --------------------------------------------------------------
    {
      prompt: 'Resting voltage',
      answer: 'About minus seventy',
      group: 'nerve',
      why: 'pumps pile potassium in and leak channels let a little out, so the wall is a charged battery',
    },
    {
      prompt: 'An action potential',
      answer: 'All or none, down the cable',
      group: 'nerve',
      why: 'above threshold a full wave runs the whole length; below it nothing travels at all',
    },
    {
      prompt: 'The refractory period',
      answer: 'The lockout: one way only',
      group: 'nerve',
      why: 'a spot that has just fired cannot reopen for a millisecond, so the wave cannot turn back',
    },
    {
      prompt: 'A synapse',
      answer: 'A gap the wave cannot cross',
      group: 'nerve',
      why: 'the tip spits a neurotransmitter across instead, and that starts the next wave',
    },
    // -- Book VII: colonies and trails --------------------------------------------------
    {
      prompt: 'Quorum sensing',
      answer: 'Counted by a leaked molecule',
      group: 'colony',
      why: 'the concentration of the leaked molecule is a headcount: more cells, more per litre',
    },
    {
      prompt: 'A biofilm',
      answer: 'A colony in a shared slime',
      group: 'colony',
      why: 'past threshold the cells make a sticky coat, the coats merge, and the mat is glued to the surface',
    },
    {
      prompt: 'A pheromone',
      answer: 'One animal, for its own kind',
      group: 'colony',
      why: 'the same idea as the bacterial signal, carried on a floor instead of in water',
    },
    // -- Book VII: bodies ---------------------------------------------------------------
    {
      prompt: 'A meristem',
      answer: 'A tip group, always dividing',
      group: 'body',
      why: 'every new cell of the plant is born in one, at the stem tip and the root tip',
    },
    {
      prompt: 'Xylem',
      answer: 'Dead tubes: water up',
      group: 'body',
      why: 'walls only, stacked end to end, pulled up by evaporation from the leaves',
    },
    {
      prompt: 'Phloem',
      answer: 'Living cells: sugar down',
      group: 'body',
      why: 'it loads the sugar the leaf makes and carries it to the root, the flowers and the tips',
    },
    {
      prompt: 'A stem cell',
      answer: 'Uncommitted, woken by damage',
      group: 'body',
      why: 'its pages are closed but not locked; a signal from the damage wakes it to divide',
    },
    {
      prompt: 'A harder poke makes a bigger wave',
      answer: 'No: the same, more often',
      group: 'myth',
      myth: true,
      why: 'above threshold the spike is always the same size; strength is in the rate, not the height',
    },
    {
      prompt: 'A nerve is a wire with water in it',
      answer: 'No: a chain of relays',
      group: 'myth',
      myth: true,
      why: 'a nerve opens gates and diffuses molecules, and is four million times slower than copper',
    },
    // -- the anchor models from Books I to VI -------------------------------------------
    {
      prompt: 'The Hill',
      answer: 'Uphill costs a fall',
      group: 'anchor',
      why: 'nothing in the course runs uphill on its own: if something goes up, something else came down',
    },
    {
      prompt: 'The Crowd',
      answer: 'Jiggle against stickiness',
      group: 'anchor',
      why: 'temperature is the jiggle; the hydrogen bonds, dipoles and dispersion are the stickiness',
    },
    {
      prompt: 'The Tug-of-War',
      answer: 'A score: takes and gives',
      group: 'anchor',
      why: 'hand every shared pair to the stronger puller and count: a score up is oxidation',
    },
    {
      prompt: 'Lock and Shape',
      answer: 'A pocket that strains',
      group: 'anchor',
      why: 'the enzyme bends to fit, and the hump for that one reaction falls; it never moves the valley',
    },
    {
      prompt: 'An active site',
      answer: 'The pocket a substrate fits',
      group: 'anchor',
      why: 'the substrate fits the pocket, the pocket closes on it, the link is held halfway to broken',
    },
    {
      prompt: 'The genome',
      answer: 'All the letters together',
      group: 'anchor',
      why: 'every letter on every chromosome; a gene is one recipe on that tape',
    },
    {
      prompt: 'The Ledger',
      answer: 'Three columns, one line',
      group: 'anchor',
      why: 'Flame, Live seed, Boiled seed; a line is crossed out only when something better replaces it',
    },
    {
      prompt: 'A buffer',
      answer: 'It leans back when pushed',
      group: 'anchor',
      why: 'a weak acid and its partner at equilibrium: it soaks up acid and base alike, within limits',
    },
  ],
};
