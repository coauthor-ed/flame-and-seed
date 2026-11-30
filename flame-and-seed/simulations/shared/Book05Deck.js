// Arcade decks for Book 05 (The Slow Fire - the wall, the enzymes, the slow fire).
// Plain data only: a deck holds what the lessons already taught and nothing more.
// Every `why` is the one line the why card shows after a mix-up, so write it as
// evidence, not as a restated answer. Item names are short on purpose: an item
// card is small, and a name that will not fit is a name that gets cut off.

export const ORGANELLE_JOBS = {
  pairs: [
    { prompt: 'The acid bag', answer: 'Cuts up old molecules', group: 'room', why: 'it holds cutters that only work at pH 5' },
    { prompt: 'The workshop floor', answer: 'Makes proteins', group: 'room', why: 'the folded floor carries the grains that build new chains' },
    { prompt: 'The power plant', answer: 'Burns sugar, refills ATP', group: 'room', why: 'it runs the steps and puts the coins back in the till' },
    { prompt: 'The green panel', answer: 'Catches light for sugar', group: 'room', why: 'only the leaf cell has one, and it has two membranes' },
    { prompt: 'The kernel', answer: 'Holds the DNA', group: 'room', myth: true, why: 'same word as the atom\'s nucleus from Book I, a different thing entirely' },
    { prompt: 'The big open room', answer: 'Most reactions run here', group: 'room', myth: true, why: 'water thick with proteins and sugars, pH about 7.2' },
  ],
};

export const MEMBRANE_KEY = {
  groups: [
    { id: 'channel', label: 'Channel', tone: 3, why: 'a shaped tube through the wall, letting things down the tube' },
    { id: 'carrier', label: 'Carrier', tone: 5, why: 'a pocket that fits one molecule and flips to let it out' },
    { id: 'free', label: 'Straight through', tone: 2, why: 'small and uncharged, so the oily middle lets it dissolve' },
    { id: 'blocked', label: 'Stopped', tone: 8, why: 'too big, or held by a fit that will not bend, or being pushed the wrong way' },
  ],
  key: {
    ask: 'Does it cross with no protein at all?',
    yes: 'free',
    no: {
      ask: 'Does it fit a pocket that flips?',
      yes: 'carrier',
      no: { ask: 'Does it fit a tube through the wall?', yes: 'channel', no: 'blocked' },
    },
  },
  items: [
    { name: 'Sodium in a minus tube', is: 'channel', why: 'a narrow tube with a minus lining lets positive ions through' },
    { name: 'Potassium at the cage', is: 'channel', why: 'the cage of oxygens stands at potassium\'s water-shell spacing and is paid for going through' },
    { name: "Cholera's open channel", is: 'channel', why: 'it still only runs downhill; the pushing was done on the far side, by a pump' },
    { name: 'Glucose in a pocket', is: 'carrier', why: 'the fit bends the protein, so it turns to face the other side' },
    { name: 'Glucose in, downhill only', is: 'carrier', why: 'most cells take glucose in one at a time, and only while more is outside' },
    { name: 'Water, no protein', is: 'free', why: 'small, and no full charge, so a little slips through the tails' },
    { name: 'Oxygen, no protein', is: 'free', why: 'small and uncharged; it dissolves into the oily middle' },
    { name: 'Chloride at the cage', is: 'blocked', why: 'a cage that passes potassium passes no chloride' },
    { name: 'Sodium at the cage', is: 'blocked', why: 'sodium holds its water far more tightly, so the cage has nothing to grip' },
    { name: 'Glucose, locked in', is: 'blocked', why: 'a pocket too rigid to turn only grips; nothing crosses the wall' },
    { name: 'A whole protein', is: 'blocked', why: 'far too big for the oily middle, and charged besides' },
    { name: 'A channel pushing uphill', is: 'blocked', myth: true, why: 'a channel is a road, not a pump; only a pump can push' },
    { name: 'A carrier pushing uphill', is: 'blocked', myth: true, why: 'a carrier takes one molecule downhill, and stops when inside matches outside' },
  ],
};

export const VESICLE_TRIPS = {
  groups: [
    { id: 'in', label: 'Swallowed in', tone: 3, why: 'the wall wraps round it and pinches a vesicle off' },
    { id: 'out', label: 'Spit out', tone: 5, why: 'the vesicle fuses with the outer wall and spills its load' },
    { id: 'acid', label: 'To the acid bag', tone: 7, why: 'at pH 5 the cutters there take the load apart' },
  ],
  items: [
    { name: 'A bacterium caught', is: 'in', why: 'the wall touches it, wraps it and pinches a bubble off inside' },
    { name: 'Food wrapped up', is: 'in', why: 'the same wrap and pinch, with food instead of a bacterium' },
    { name: 'A hormone the cell made', is: 'out', myth: true, why: 'hormones are made for the outside, so a vesicle carries them out' },
    { name: 'Wall handed back', is: 'in', myth: true, why: 'most of the wall the cell takes in never reaches the acid bag' },
    { name: 'A hormone, packed', is: 'out', why: 'it is made for the outside, on the workshop floor' },
    { name: 'A digestive cutter', is: 'out', why: 'a cutter made inside and spent outside, in the gut' },
    { name: 'A bit of new fence', is: 'out', why: 'a piece of cell wall, made inside and added at the surface' },
    { name: 'Vesicle wall, kept', is: 'out', why: 'the vesicle fuses with the wall and its own wall becomes the cell\'s' },
    { name: 'A vesicle to the acid bag', is: 'acid', why: 'the bag takes the vesicle in and its cutters go to work at pH 5' },
    { name: 'A bacterium, in pieces', is: 'acid', why: 'the macrophage\'s lysosome is where a swallowed bacterium ends' },
    { name: 'A vesicle wall, broken', is: 'acid', why: 'the bag breaks down the wall along with whatever load it carried' },
    { name: 'Sugars and acids cut out', is: 'acid', why: 'the cutters free these and they pass out of the bag into the cell' },
  ],
};

export const ENZYME_SUBSTRATE = {
  pairs: [
    { prompt: 'Amylase', answer: 'Starch, at alpha links', group: 'substrate', why: 'its pocket fits the alpha link, so rice feeds you and paper does not' },
    { prompt: 'Pepsin', answer: 'Protein', group: 'substrate', why: 'it does nothing at pH 7, and cuts protein in the stomach\'s acid' },
    { prompt: 'Hexokinase', answer: 'Glucose', group: 'substrate', why: 'it takes the ATP\'s end phosphate and tags the glucose with it' },
    { prompt: 'Amylase', answer: 'Near pH 7, in saliva', group: 'where', why: 'it works best near pH 7, and is found in saliva and in the gut' },
    { prompt: 'Pepsin', answer: 'Born asleep, acid wakes', group: 'where', myth: true, why: 'a tail folded over the pocket is cut off in the acid, and the pocket opens' },
    { prompt: 'Hexokinase', answer: 'Every cell, first step', group: 'where', myth: true, why: 'almost every living cell starts burning glucose this way' },
  ],
};

export const MYOSIN_MYTHS = {
  statements: [
    { text: 'With no ATP a muscle goes limp.', truth: false, myth: true, why: 'a head that has pulled stays bound to the track; the muscle locks instead' },
    { text: 'ATP pays for the pull only.', truth: false, myth: true, why: 'it pays for letting go as well, and that job stops first when the coins run out' },
    { text: 'Rigor is a muscle relaxing very slowly.', truth: false, myth: true, why: 'rigor is stiffness - every head in the body holding on with no coin to open its hand' },
    { text: 'A muscle with no ATP still grips what it has pulled.', truth: true, why: 'the head stays stuck to the track in its relaxed shape until the next coin arrives' },
    { text: 'A glycogen store with few branches pays out sugar slowly.', truth: true, why: 'withdrawal speed is set by ends; one free end means one phosphorylase' },
    { text: 'The branching enzyme itself costs no coins.', truth: true, why: 'it only lifts a short block of beads off one end and carries it to a new fork' },
    { text: 'A store with many ends can pay for a sprint.', truth: true, why: 'about a thousand doors to empty, against a single door' },
    { text: 'Rigor sets in once the last ATP is gone.', truth: true, why: 'it sets in when the coins run out, and lasts until the locked proteins break down' },
    { text: 'A dead fish goes limp because its muscles have run out of sugar.', truth: false, myth: true, why: 'a fish stiffens within hours, often sooner - what runs out is the ATP, not the sugar' },
    { text: 'A wrinkled pea has a store that cannot be spent.', truth: false, myth: true, why: 'its branching enzyme is broken, so the store was never built in the first place' },
  ],
};

export const RESPIRATION_TERMS = {
  pairs: [
    { prompt: 'Glycolysis', answer: 'Ten steps, one glucose', group: 'step', myth: true, why: 'no oxygen is touched anywhere in the ten' },
    { prompt: 'Cytosol', answer: 'The open water, no rooms', group: 'place', why: 'the water every other room floats in' },
    { prompt: 'Pyruvate', answer: 'A three-carbon piece', group: 'step', why: 'its carbons still hold most of glucose\'s electrons' },
    { prompt: 'NAD+', answer: 'A bucket for electrons', group: 'helper', myth: true, why: 'it is an empty carrier, not a store of energy in itself' },
    { prompt: 'NADH', answer: 'A bucket, full and high', group: 'helper', why: 'full means it is worth more, and it can pay a staircase' },
    { prompt: 'Hexokinase', answer: 'Tags glucose with a coin', group: 'step', why: 'it moves the ATP\'s end phosphate onto the glucose' },
  ],
};

export const RESPIRATION_PLACE = {
  groups: [
    { id: 'cytosol', label: 'Cytosol', tone: 2, why: 'the open water outside every organelle' },
    { id: 'matrix', label: 'Matrix', tone: 5, why: 'the innermost space, inside the folded wall' },
    { id: 'inner', label: 'Inner membrane', tone: 7, why: 'the folded inner wall, with its carrier and its machinery' },
  ],
  key: {
    ask: 'Is it inside the mitochondrion?',
    yes: { ask: 'Is it set in the folded inner wall?', yes: 'inner', no: 'matrix' },
    no: 'cytosol',
  },
  items: [
    { name: 'Hexokinase, step one', is: 'cytosol', why: 'it is the first of the ten, and the ten run in the open water' },
    { name: 'The ten wheels', is: 'cytosol', why: 'glycolysis runs in the cytosol, and is the oldest part of the staircase' },
    { name: 'Two pyruvates leaving', is: 'cytosol', why: 'they are made in the open water and leave it for the power plant' },
    { name: 'Acetyl-CoA, waiting', is: 'matrix', why: 'the two-carbon fragment is handed onto the four-carbon acceptor' },
    { name: 'Eight enzymes in a ring', is: 'matrix', why: 'they float in the innermost space and find each other by bumping' },
    { name: 'Two carbons, stripped', is: 'matrix', why: 'the carbons that leave as gas are fully oxidised, and this is where they go' },
    { name: 'A carrier in the wall', is: 'inner', why: 'a carrier set in the inner wall, which is not leaky like the outer one' },
    { name: 'The deep folds', is: 'inner', why: 'folding the inner wall is the surface rule: about five times the wall' },
  ],
};

export const AEROBIC_ANAEROBIC = {
  groups: [
    { id: 'aerobic', label: 'Aerobic', tone: 3, why: 'with air: thirty coins per glucose, paced by the oxygen you can get' },
    { id: 'anaerobic', label: 'Anaerobic', tone: 6, why: 'without air: two coins, fast, paid for in glucose' },
  ],
  items: [
    { name: 'Paced by your breathing', is: 'aerobic', why: 'the power plant\'s coins per second are capped by how fast oxygen arrives in the blood' },
    { name: 'Thirty coins per glucose', is: 'aerobic', why: 'about twenty-six of the thirty are made in the power plant' },
    { name: 'Sugar burned clean to gas', is: 'aerobic', why: 'with oxygen the sugar goes all the way, and no alcohol is left' },
    { name: 'A leaf cell in daylight', is: 'aerobic', why: 'air reaches a leaf cell directly, so oxygen is never the step that runs out' },
    { name: 'The short pipeline', is: 'anaerobic', why: 'glycolysis plus fermentation, and its ten steps turn over fast' },
    { name: 'A sprint, first seconds', is: 'anaerobic', why: 'coins now, pay later' },
    { name: 'Two coins per glucose', is: 'anaerobic', why: 'no oxygen needed, and the two coins are the price of the ticket' },
    { name: 'Fifteen times the glucose', is: 'anaerobic', why: 'the short pipeline spends far more glucose per coin than the power plant does' },
    { name: 'A drowned root', is: 'anaerobic', why: 'a root in waterlogged soil has no air, and can drown in its own alcohol' },
    { name: 'The acid, piling up', is: 'anaerobic', myth: true, why: 'the acid is what puts the brake on; the lactate is only the marker' },
    { name: 'Yeast in a sealed jar', is: 'anaerobic', myth: true, why: 'a sealed jar is a world without air, and fermentation is all there is' },
    { name: 'A ten-kilometre run', is: 'aerobic', why: 'a long run is aerobic: thirty coins per glucose, paced to the oxygen' },
  ],
};

export const LEAF_TO_SUGAR = {
  sequences: [
    {
      title: 'Inside a chloroplast, outside to in',
      items: [
        'The outer membrane',
        'The inner membrane',
        'The open space around',
        'Stacks of flat discs',
        'Chlorophyll in the disc',
      ],
      why: 'two membranes like the power plant\'s, then the stacks, with the absorbing molecule set in them',
    },
    {
      title: 'What one red photon does',
      items: [
        'A red photon arrives',
        'The leaf absorbs it',
        'One electron lifts',
        'The electron sits up the Hill',
      ],
      why: 'red matches a rung in chlorophyll; one photon lifts exactly one electron',
    },
    {
      title: 'What one green photon does',
      items: ['A green photon arrives', 'It matches no rung', 'This chlorophyll lets it pass'],
      why: 'one chlorophyll seldom catches green; a whole leaf still keeps about three in four, but green is the colour it sends back most',
    },
  ],
};

export const TREE_MASS_MYTHS = {
  statements: [
    { text: 'A tree\'s mass comes from the soil it eats.', truth: false, myth: true, why: 'the soil lost 57 grams while the tree gained 74 kilograms' },
    { text: 'Water is a tree\'s only food.', truth: false, myth: true, why: '55.5 kg of water in, 74 kg stayed; the rest came in on carbon dioxide' },
    { text: 'Van Helmont was right that the tree does not eat soil.', truth: true, why: 'he weighed the soil, and it went down' },
    { text: 'The dry wood is about half carbon.', truth: true, why: 'and Book IV\'s ladder is why carbon can build that frame at all' },
    { text: 'A tree needs tens of thousands of cubic metres of air for its carbon dioxide.', truth: true, why: 'this willow\'s 67.8 kg of carbon dioxide came out of about 86,000 cubic metres' },
    { text: 'A tree sealed in a box with the air it started with grows for ever.', truth: false, myth: true, why: 'it grows a few grams, uses up the box\'s carbon dioxide, and stops' },
    { text: 'The oxygen a leaf gives off comes from the carbon dioxide it takes in.', truth: false, myth: true, why: 'heavy water in, heavy oxygen out; the carbon dioxide\'s oxygen stays inside' },
    { text: 'The oxygen a plant gives away is set free from water.', truth: true, why: 'the hole a photon leaves is the strongest puller in the leaf, and it tears water apart' },
    { text: 'A plant makes oxygen but never breathes.', truth: false, myth: true, why: 'the powerhouse in every plant cell never stops; the tree in the box breathed out' },
    { text: 'Every carbon in the sugar you eat was let in through one enzyme\'s pocket.', truth: true, why: 'RuBisCO attaches it, and the six-carbon result splits at once' },
  ],
};

export const CALVIN_LOOP = {
  sequences: [
    {
      title: 'The order the label arrives',
      items: [
        'A three-carbon piece',
        'G3P',
        'The five-carbon acceptor',
        'Sucrose, amino acids',
        'Starch',
      ],
      why: 'the order the spots darken is the order of the wheel itself',
    },
    {
      title: 'One turn of the wheel',
      items: [
        'Carbon dioxide attaches',
        'Six carbons, unstable',
        'It splits into two threes',
        'Coins and NADPH are spent',
        'Five of six go back',
      ],
      why: 'three turns take in three carbon dioxides and export one G3P; the rest rebuilds',
    },
    {
      title: 'Calvin\'s method, first to last',
      items: [
        'Inject the label',
        'Let it run seconds only',
        'Drain into boiling alcohol',
        'Spread molecules on paper',
        'Read which spot is dark',
      ],
      why: 'boiling alcohol unfolds every enzyme at once, so the wheel is frozen where it stood',
    },
  ],
};

export const BOOK05_COMPARTMENTS = {
  groups: [
    { id: 'cytosol', label: 'Cytosol', tone: 2, why: 'the open water outside every organelle, where most reactions run' },
    { id: 'matrix', label: 'Matrix', tone: 4, why: 'the innermost space of the power plant, where the wheel turns' },
    { id: 'inner', label: 'Inner membrane', tone: 6, why: 'the folded inner wall: pullers, carriers and the turbine' },
    { id: 'thylakoid', label: 'Thylakoid', tone: 3, why: 'a flat disc of membrane in the chloroplast, with chlorophyll set in it' },
    { id: 'fluid', label: 'Chloroplast fluid', tone: 8, why: 'the open space around the discs, where the wheel that makes sugar runs' },
  ],
  items: [
    { name: 'Hexokinase tagging glucose', is: 'cytosol', why: 'the first of the ten wheels, and they float in the open water' },
    { name: 'The ten wheels', is: 'cytosol', why: 'the oldest part of the staircase, and it needs no organelle at all' },
    { name: 'The Crowd, bumping', is: 'cytosol', why: 'molecules bump at random and shape decides what sticks, where they float' },
    { name: 'Eight enzymes in a ring', is: 'matrix', why: 'a ring of eight enzymes in the innermost space of the power plant' },
    { name: 'Two carbons as breath', is: 'matrix', why: 'nothing is lost: the peanut\'s carbon goes out one at a time as gas' },
    { name: 'Acetyl-CoA waiting', is: 'matrix', why: 'the two-carbon fragment handed onto the four-carbon acceptor' },
    { name: 'The staircase of pullers', is: 'inner', why: 'each one stronger than the last, set in the inner wall' },
    { name: 'The turbine in the dam', is: 'inner', why: 'ions flow back through it, and it presses ADP into ATP' },
    { name: 'A short circuit', is: 'inner', why: 'block the last puller and the electrons fall all at once, as in a flame' },
    { name: 'Two chlorophyll towers', is: 'thylakoid', why: 'hundreds of chlorophylls funnelling photons to one special pair' },
    { name: 'Water torn by light', is: 'thylakoid', why: 'Book I split water with a battery; the leaf splits it with a hole a photon made' },
    { name: 'Stacks of flat discs', is: 'thylakoid', why: 'a lot of membrane in a small room, which is why leaves are green' },
    { name: "RuBisCO's pocket", is: 'fluid', why: 'the wheel runs in the chloroplast\'s open space, outside the discs' },
    { name: 'The acceptor rebuilt', is: 'fluid', why: 'five of the six pieces go back, and that is what turns the wheel again' },
    { name: 'Enzymes docking by shape', is: 'fluid', why: 'Lock and Shape again: they float free in the open space and dock' },
  ],
};