// Arcade decks for Book III (The Blaze). Plain data only: a deck holds what the
// lessons already taught and nothing more. Every `why` is the one line the why
// card shows after a mix-up, so write it as evidence, not as a restated
// answer. `myth: true` marks what students commonly get wrong: it is worth
// double in the boss round.

export const REACTION_STAGES = {
  sequences: [
    {
      title: 'On the Hill: first to last',
      items: [
        'A ball sits high up',
        'Downhill by itself',
        'A hump blocks the way',
        'One fall lifts another ball',
      ],
      why: 'nothing in this course runs uphill on its own: if something goes up, something else came down',
    },
    {
      title: 'The sealed bottle: first to last',
      items: [
        'The bottle is sealed',
        'The fizz runs inside',
        'The balance does not move',
        'The bottle is opened',
        'The balance drops',
      ],
      why: 'mass leaving, not mass vanishing: the gas has mass and it was still in the bottle',
    },
    {
      title: 'The fizz re-gripping: first to last',
      items: [
        'Nimbu and soda meet',
        'Atoms let go of partners',
        'Each atom takes a partner',
        'Water and carbon dioxide',
      ],
      why: 'six atoms go in and six atoms come out; only who holds whom has changed',
    },
    {
      title: 'The nail in copper sulphate: first to last',
      items: [
        'Iron atoms leave the nail',
        'Copper ions leave',
        'Copper settles on it',
        'The liquid pales to green',
        'Nail up 0.2 g, liquid down',
      ],
      why: 'the atoms changed hands and stayed in the beaker, so the balance does not move at all',
    },
    {
      title: 'Sugar in water is not a reaction: first to last',
      items: [
        'The sugar goes in',
        'The molecules float apart',
        'Every bond still in place',
        'The same molecules',
      ],
      why: 'nothing new was made, so no grip changed hands',
    },
  ],
};

export const REACTION_KINDS = {
  groups: [
    { id: 'combination', label: 'Combination', tone: 1, why: 'two or more things join into one' },
    { id: 'decomposition', label: 'Decomposition', tone: 3, why: 'one thing splits into two or more; it usually needs a push' },
    { id: 'displacement', label: 'Displacement', tone: 5, why: 'one element pushes another out of a compound and takes its place' },
    { id: 'combustion', label: 'Combustion', tone: 6, why: 'a fuel joins oxygen fast, with heat and light' },
  ],
  key: {
    ask: 'Did one substance split into two or more?',
    yes: 'decomposition',
    no: {
      ask: 'Did one element push another out of a compound?',
      yes: 'displacement',
      no: {
        ask: 'Did a fuel join oxygen fast, with heat and light?',
        yes: 'combustion',
        no: 'combination',
      },
    },
  },
  items: [
    { name: 'Magnesium and oxygen', is: 'combination', why: 'they join into a single product: magnesium oxide' },
    { name: 'Hydrogen and oxygen', is: 'combination', why: 'the equation shows only two substances joining into one; add a flame and the same equation is also a combustion' },
    { name: 'Heated chuna-stone', is: 'decomposition', why: 'it splits into chuna and carbon dioxide, and the heat is the push' },
    { name: 'A current in water', is: 'decomposition', why: 'the water splits into hydrogen and oxygen, and the electricity is the push' },
    { name: 'Iron pushes copper out', is: 'displacement', why: 'iron holds its electrons less hard and gives them up to the copper ions' },
    { name: 'Zinc pushes hydrogen out', is: 'displacement', why: 'zinc sits higher on the metal ladder, so it gives its electrons away more easily' },
    { name: 'Methane joins oxygen', is: 'combustion', why: 'a fuel joining oxygen fast, giving out heat and light' },
    { name: "The diya's oil burns", is: 'combustion', why: 'the fuel and the air react fast, and the flame is the light' },
  ],
};

export const LADDOO_MYTHS = {
  statements: [
    { text: 'The ingredient that runs out first is the limiting reagent.', truth: true, why: 'it sets how much product the whole run can give' },
    { text: 'The besan runs out first because there is most of it on the shelf.', truth: false, myth: true, why: 'six cups of besan is three batches and two cups of ghee is only two, so the ghee runs out first' },
    { text: 'With 6 besan, 2 ghee and 5 sugar the kitchen makes 24 laddoos.', truth: true, why: 'two batches of twelve, and then the ghee is gone' },
    { text: 'Extra hydrogen makes extra water in the molecule kitchen.', truth: false, myth: true, why: '3 mol of hydrogen and 2 mol of oxygen give 3 mol of water; half a mole of oxygen is left over' },
    { text: 'Whatever is left over is said to be in excess.', truth: true, why: 'everything except the limiting reagent is in excess' },
    { text: 'A reaction stops when the last reactant runs out.', truth: false, myth: true, why: 'it stops when the FIRST one runs out, and that one is the limiting reagent' },
    { text: '3 mol of hydrogen and 2 mol of oxygen give 54 g of water.', truth: true, why: '3 mol of water, and each mole of it weighs 18 g' },
    { text: 'The limiting reagent is the one you have most of.', truth: false, myth: true, why: 'it is the one that runs out first, which is the one you have least of against the recipe' },
    { text: 'In this recipe, the moles of water you get match the moles of hydrogen you put in.', truth: true, why: '2 H2 + O2 gives 2 H2O, so one mole of hydrogen gives one mole of water' },
    { text: 'Once the limiting reagent is gone, the leftover reactant can carry on reacting on its own.', truth: false, why: 'it is in excess: there is nothing left for it to react with' },
  ],
};

export const OX_SCORE = {
  groups: [
    { id: 'oxidised', label: 'Oxidised', tone: 6, why: 'its score went up: it lost, in the ledger' },
    { id: 'reduced', label: 'Reduced', tone: 1, why: 'its score went down: it gained, in the ledger' },
    { id: 'neither', label: 'Neither', tone: 4, why: 'its score is zero on both sides of the equation' },
  ],
  items: [
    { name: 'Hydrogen in water: 0 to +1', is: 'oxidised', why: 'it lost, in the ledger, and a score going up is oxidation' },
    { name: 'Oxygen in water: 0 to -2', is: 'reduced', why: 'it gained, and a score going down is reduction' },
    { name: 'Hydrogen gas H2: 0 to 0', is: 'neither', why: 'the two atoms pull equally, so each takes one of the pair' },
    { name: 'Oxygen gas O2: 0 to 0', is: 'neither', why: 'a tie in the Tug-of-War: each atom keeps one of the pair' },
    { name: 'Any atom in a lump of metal: 0 to 0', is: 'neither', why: 'in a metal every atom hands on the same share and scores zero' },
    { name: 'Carbon in methane: 0 to -4', is: 'reduced', why: 'four hydrogens each hand carbon a point, so its score goes down' },
    { name: 'Carbon in carbon dioxide: 0 to +4', is: 'oxidised', why: 'two oxygens each take two points, so its score goes up' },
    { name: 'Hydrogen burning: 0 to +1', is: 'oxidised', why: 'hydrogen in the fuel is 0 and hydrogen in water is +1' },
    { name: 'Oxygen burning: 0 to -2', is: 'reduced', why: 'oxygen in the air is 0 and oxygen in water is -2' },
  ],
};

export const THIEVES_GIVERS = {
  pairs: [
    { prompt: 'Oxygen in the air', group: 'role', answer: 'Takes: the oxidant', why: 'taking electrons from something oxidises it' },
    { prompt: 'Copper ions in the nail beaker', group: 'role', answer: 'Takes: lands as copper', why: 'taking electrons from the iron is what oxidises it' },
    { prompt: "The oil's carbon in the diya", group: 'role', answer: 'Gives: the reductant', why: 'a fuel is carbon with a low score, and it climbs to +4 as it burns' },
    { prompt: 'Zinc pushed into acid', group: 'role', answer: 'Gives, pushes hydrogen', why: 'zinc gives them up easily, and the hydrogen ions take them' },
    { prompt: 'The strongest oxidants on the table', group: 'place', answer: 'High on the right', why: 'high on the right, just left of the noble gases, is where the pull is greatest' },
    { prompt: 'The strongest reductants on the table', group: 'place', answer: 'Bottom left', why: 'bottom left, where the outer electron is barely held' },
    { prompt: 'The metal ladder, in order of generosity', group: 'place', answer: 'Mg, Zn, Fe, then Cu', why: 'magnesium gives most easily, copper last of the four' },
    { prompt: 'Nimbu juice on the cut apple', group: 'case', answer: 'Vitamin C gives first', why: 'it is a better reductant than the apple\'s own, so it takes the oxygen first' },
    { prompt: 'A seed sealed in pure nitrogen', group: 'case', answer: 'It stops: no thief', why: 'a giver with no taker goes nowhere' },
  ],
};

export const BOND_LEDGER = {
  sequences: [
    {
      title: 'The bond ledger: first to last',
      items: [
        'Pay to break the reactants',
        'The atoms stand alone, high up',
        'New bonds form between them',
        'Making a bond pays back',
        'The difference is heat out',
      ],
      why: 'breaking costs, making pays, and a reaction gives out heat when the bonds it makes are worth more than the bonds it breaks',
    },
    {
      title: 'Methane burning: first to last',
      items: [
        'Break 4 C-H and 2 O=O bonds',
        'About 2650 paid out',
        'Make 2 C=O and 4 O-H bonds',
        'About 3450 earned',
        'About 800 earned net',
      ],
      why: 'C=O is one of the strongest bonds there is, so the products sit lower on the Hill than the reactants',
    },
    {
      title: 'Water splitting: first to last',
      items: [
        'Pay to break 4 O-H bonds',
        'Earn from 2 H-H and 1 O=O',
        'The earning is less',
        'The battery makes it up',
        'Enthalpy goes up',
      ],
      why: 'when the bonds made are worth less than the bonds broken, heat has to come in',
    },
    {
      title: 'The cold fizz: first to last',
      items: [
        'The acid takes a hydrogen',
        'Making the CO2 costs heat',
        'Heat comes in from the water',
        'The mixture goes cold',
      ],
      why: 'melting ice and the fizz are both endothermic: they take heat in',
    },
    {
      title: 'The rule itself: first to last',
      items: [
        'A bond is two atoms low',
        'Pulling them apart costs',
        'Falling into a grip pays back',
        'Worth more bonds: heat out',
        'Worth less bonds: heat in',
      ],
      why: 'there is no bond that gives out energy when it breaks',
    },
  ],
};

export const SOLUTION_KEY = {
  groups: [
    { id: 'saturated', label: 'Saturated', tone: 3, why: 'it holds all the solute it can at that temperature' },
    { id: 'molar', label: 'Molarity', tone: 1, why: 'moles of solute in a litre of solution' },
    { id: 'byweight', label: 'By weight', tone: 6, why: 'grams of solute in 100 g of water' },
  ],
  key: {
    ask: 'Is there any solute left that will not dissolve?',
    yes: 'saturated',
    no: {
      ask: 'Is the amount given in moles, in a stated volume?',
      yes: 'molar',
      no: 'byweight',
    },
  },
  items: [
    { name: 'A pile of sugar left', is: 'saturated', why: 'add more and it sits: the water has taken all it can at that temperature' },
    { name: 'Cold water, sugar left', is: 'saturated', why: 'at 5 C it saturates at about 190 g per 100 g of water, and the rest stays as a pile' },
    { name: 'Salt, a layer left', is: 'saturated', why: 'salt saturates at about 36 g per 100 g, and barely changes with temperature; the extra stays on the bottom' },
    { name: 'Water full of gas', is: 'saturated', why: 'a gas dissolves only until the water is saturated at that temperature; more just fizzes out' },
    { name: 'Half-molar sea water', is: 'molar', why: 'a litre of sea water holds about half a mole of salt' },
    { name: 'Two moles in a litre', is: 'molar', why: 'chemists usually count it in moles per litre, which is molarity' },
    { name: 'Syrup: 150 g per 100 g', is: 'byweight', why: 'the number is a weight against a weight, not moles in a litre' },
    { name: 'Sugar: 20 g in 100 g', is: 'byweight', why: 'the number is grams of solute against 100 g of water, with no moles and no litre' },
  ],
};

export const HUMP_MYTHS = {
  statements: [
    { text: 'Fuel and oxygen sit high on the Hill; ash and gas sit low.', truth: true, why: 'burning is downhill, and downhill happens by itself' },
    { text: 'A downhill reaction has no hump to get over.', truth: false, myth: true, why: 'bonds must break first and breaking costs, so the path goes up before it goes down' },
    { text: 'Activation energy is the energy a collision must bring to get over the hump.', truth: true, why: 'a collision softer than that simply bounces back' },
    { text: 'A collision softer than the hump bounces back without reacting.', truth: true, why: 'only the hardest collisions in the crowd get over' },
    { text: 'The match supplies the energy for the whole fire.', truth: false, myth: true, why: 'the match heats one patch; the heat released there heats the next patch, and the flame walks on it' },
    { text: 'The wood pile waits for the match because it is not downhill enough.', truth: false, myth: true, why: 'it is downhill; at room temperature the collisions are almost never hard enough to cross' },
    { text: 'In the sim, one marble is one collision and its speed is how hard the collision is.', truth: true, why: 'nothing in the Hill is to scale, but the marble stands for a collision' },
    { text: "At a flame's temperature most collisions get over the hump.", truth: true, why: 'a match heats a small patch to a thousand degrees, and there most collisions cross' },
    { text: 'Warming raises the rate steeply because more collisions are hard enough to cross.', truth: true, why: 'the share of hard enough collisions grows very fast with temperature' },
    { text: 'Raising the temperature helps only a little.', truth: false, myth: true, why: 'the rate rises steeply, because the share of hard enough collisions grows very fast' },
  ],
};

export const ACID_BASE_NEITHER = {
  groups: [
    { id: 'acid', label: 'Acid', tone: 1, why: 'it gives hydrogen ions to the water' },
    { id: 'base', label: 'Base', tone: 6, why: 'it takes hydrogen ions from the water, leaving hydroxide behind' },
    { id: 'neither', label: 'Neither', tone: 4, why: 'no hydrogen ions worth counting, and no hydroxide to leave' },
  ],
  items: [
    { name: 'Nimbu', is: 'acid', why: 'its citric acid gives hydrogen ions loose in the water' },
    { name: 'Vinegar', is: 'acid', why: 'its acetic acid does the same: about twenty-eight hydrogen ions in every million waters' },
    { name: 'Dahi', is: 'acid', why: 'its lactic acid gives hydrogen ions; sour is what your tongue calls one' },
    { name: 'Cold tea', is: 'acid', myth: true, why: 'mild enough not to taste sharp, but hibiscus still goes bright pink in it' },
    { name: 'Soap', is: 'base', why: 'it takes hydrogen ions, and the hydroxide turns the oil on your skin to soap' },
    { name: 'Chuna water', is: 'base', why: 'cabbage goes yellow-green in it, the far end of the ladder' },
    { name: 'Baking soda in water', is: 'base', why: 'cabbage goes blue on it, the near end of the ladder' },
    { name: 'Milk', is: 'neither', why: 'none of the three indicators does much to it' },
    { name: 'Tap water', is: 'neither', why: 'the indicators barely move in it either' },
  ],
};

export const FREE_ENERGY_TERMS = {
  pairs: [
    { prompt: 'Exergonic', group: 'word', answer: 'Free energy falls', why: 'it starts above its valley floor, so it runs toward the valley by itself' },
    { prompt: 'Endergonic', group: 'word', answer: 'Free energy rises', why: 'it does not run by itself; it runs backwards instead, also toward the valley' },
    { prompt: 'The valley floor', group: 'word', answer: 'Both ways at one rate', why: 'that is dynamic equilibrium: forward and backward at equal rates, so the free energy is as low as this mix can go' },
    { prompt: 'Exothermic', group: 'heat', answer: 'Heat out, enthalpy down', why: 'burning, rusting and a germinating seed are all exothermic' },
    { prompt: 'Endothermic', group: 'heat', answer: 'Heat in, enthalpy up', why: 'water splitting and melting ice are endothermic' },
    { prompt: 'Hydrogen and oxygen making water', group: 'case', answer: 'Exergonic nearly always', why: 'its floor sits so far toward the products that everything burns' },
    { prompt: 'Water splitting at room temperature', group: 'case', answer: 'Endergonic here', why: 'it is far uphill in free energy, and only turns exergonic where the temperature is high enough' },
    { prompt: 'Gas dissolving in water', group: 'case', answer: 'Floor sits mid-way', why: 'and it slides toward the gas as the water warms - that was the warm fizzy bottle' },
    { prompt: 'Ice melting', group: 'case', answer: 'Endothermic, yet exergonic above 0 C', why: 'it takes heat in, but the gain in ways wins above zero, so it melts by itself: the two words do not agree' },
  ],
};

export const BOOK03_ORDER = {
  sequences: [
    {
      title: 'On the Hill: first to last',
      items: [
        'A ball sits high up',
        'Downhill by itself',
        'A hump blocks the way',
        'One fall lifts another ball',
      ],
      why: 'nothing in this course runs uphill on its own: if something goes up, something else came down',
    },
    {
      title: 'Across a row of the table: first to last',
      items: [
        'At the left, atoms are big',
        'Moving right, atoms shrink',
        'The pull on electrons rises',
        'At the right, pull is most',
      ],
      why: 'across a row atoms shrink, so they hold their outer electrons harder',
    },
    {
      title: 'Jiggle against stickiness: first to last',
      items: [
        'Temperature is the jiggle',
        'Stickiness is the pull',
        'Stickiness wins: a solid',
        'Jiggle wins next: a liquid',
        'Jiggle wins last: a gas',
      ],
      why: 'the state of a thing is a contest between jiggle and stickiness',
    },
    {
      title: 'The bond ledger: first to last',
      items: [
        'Pay to break the reactants',
        'The atoms stand alone, high up',
        'New bonds form and pay back',
        'Total the two columns',
        'The difference is heat out',
      ],
      why: 'breaking costs, making pays, and the difference is the heat',
    },
    {
      title: 'Getting over the hump: first to last',
      items: [
        'Fuel and oxygen wait high',
        'Bonds break first: it costs',
        'The path climbs: the hump',
        'A match heats one patch',
        'Its heat heats the next patch',
      ],
      why: 'the hump is why fuel waits for a match, and why the match is only needed once',
    },
    {
      title: 'The short circuit: first to last',
      items: [
        'The fuel gives electrons',
        'An oxidant takes them',
        'No wire, no motor, no load',
        'It all becomes heat and light',
        'Work done: zero',
      ],
      why: 'a flame is a short circuit: nothing in the circuit catches the fall',
    },
  ],
};
