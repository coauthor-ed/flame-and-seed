// Arcade decks for Book I (The Grain of Things). Plain data only: a deck holds
// what the lessons already taught and nothing more. Every `why` is the one line
// the why card shows after a mix-up, so write it as evidence, not a restated answer.
// Item, piece and answer strings are kept short: the engine fits them to a token
// or a bubble, and a long one is set small and clipped. The first three of a
// deck are the menu sample, so they are also the three that must wrap: keep
// them short, and out of a single unbreakable long word.

export const RECIPE_ELEMENTS = {
  pairs: [
    {
      prompt: 'Water',
      answer: 'Hydrogen and oxygen',
      group: 'recipe',
      why: 'water is always made from 1 g of hydrogen for every 8 g of oxygen',
    },
    {
      prompt: 'Iron oxide (rust)',
      answer: 'Iron and oxygen',
      group: 'recipe',
      why: 'the wool went on the balance at 50 g and came off at about 54 g: something from the air had gone in',
    },
    {
      prompt: 'Air',
      answer: 'Nitrogen and oxygen, and a dozen more',
      group: 'recipe',
      why: 'nothing in the air is joined to the rest, so it is a mixture and the sieve cannot catch it',
    },
    {
      prompt: '2 g of hydrogen and 8 g of oxygen',
      answer: 'Water, and 1 g of hydrogen left over',
      group: 'what is left',
      why: '8 g of oxygen can only take 1 g of hydrogen with it',
    },
    {
      prompt: '1 g of hydrogen and 10 g of oxygen',
      answer: 'Water, and 2 g of oxygen left over',
      group: 'what is left',
      why: '1 g of hydrogen never takes more than 8 g of oxygen, however much is waiting',
    },
    {
      prompt: 'Water at 1 to 7, or 1 to 9',
      answer: 'A recipe no one has ever made',
      group: 'what is left',
      why: 'there is no water that is 1 to 7, or 1 to 9',
    },
    {
      prompt: 'The law of definite proportions',
      answer: 'Every compound has a fixed recipe',
      group: 'what it is for',
      why: 'grains join in whole numbers, so the recipe is fixed by mass',
    },
    {
      prompt: "Dalton's atoms",
      answer: 'Grains that cannot be split',
      group: 'what it is for',
      why: 'tiny and identical, and you cannot use half a grain',
    },
    {
      prompt: 'Conservation of mass',
      answer: 'Burning only rearranges the grains',
      group: 'what it is for',
      why: 'the same grains are there before and after, and the sealed jar reads the same',
    },
  ],
};

export const HILL_RUN = {
  sequences: [
    {
      title: 'One marble let go on the stairs, first to last',
      items: [
        'Let go at the top',
        'It shoots up a ramp',
        'It stops, rolls back',
        'Each climb is lower',
        'It rests in the dip between',
      ],
      why: 'a marble can climb back exactly as high as it fell and no higher, and rubbing takes a little off every climb',
    },
    {
      title: "The marble's energy on a plain slide, first to last",
      items: [
        'Sitting high: potential energy',
        'Down: potential becomes kinetic',
        'Up: kinetic becomes potential',
        'Stopped at the top: all potential',
      ],
      why: 'the amount it started with is a ceiling it cannot break',
    },
    {
      title: 'The two-marble machine on the stairs, first to last',
      items: [
        'The heavy marble is released',
        'It falls, and becomes kinetic',
        'The thread passes it on',
        'The light marble climbs',
        'At the top all of it is height',
      ],
      why: 'the light marble is only half as heavy, so it climbs twice as high as the heavy one fell',
    },
    {
      title: 'A fall that does not get over the hump, first to last',
      items: [
        'The heavy marble falls 2.2 m',
        'Worth 4.4 m of climb',
        'It stops short of the 5 m hump',
        'It rolls back',
      ],
      why: 'a hump blocks the way whenever the energy available is less than its height, even if the valley beyond is far lower',
    },
  ],
};

export const ATOM_PARTS = {
  groups: [
    { id: 'proton', label: 'Proton', why: 'protons are positive and sit at the centre' },
    { id: 'neutron', label: 'Neutron', why: 'a neutron adds mass and nothing else' },
    { id: 'electron', label: 'Electron', why: 'negative, and a two-thousandth of a proton' },
  ],
  key: {
    ask: 'Is it inside the nucleus?',
    no: 'electron',
    yes: {
      ask: 'Does it carry a charge?',
      yes: 'proton',
      no: 'neutron',
    },
  },
  items: [
    {
      name: 'A positive particle',
      is: 'proton',
      why: 'oxygen is eight protons; the positive charge in the nucleus is carried by protons',
    },
    {
      name: 'It decides the name',
      is: 'proton',
      why: 'one makes hydrogen and six makes carbon, and the name follows the protons',
    },
    {
      name: 'A particle in iron',
      is: 'proton',
      why: 'twenty-six of them; the count of protons is the atomic number',
    },
    {
      name: 'The particle, no charge',
      is: 'neutron',
      why: 'it has no charge and weighs about the same as a proton',
    },
    {
      name: 'The extra one, in heavy water',
      is: 'neutron',
      why: 'heavy hydrogen carries one neutron and is still hydrogen',
    },
    {
      name: 'The eight of carbon-14',
      is: 'neutron',
      why: 'mass number 14 minus 6 protons leaves 8 neutrons, and the chemistry is unchanged',
    },
    {
      name: 'The light negative one',
      is: 'electron',
      why: 'electrons weigh almost nothing, about one two-thousandth of a proton',
    },
    {
      name: 'The one the nucleus holds',
      is: 'electron',
      why: 'electrons are negative and the nucleus is positive, so they sit low on the Hill near it',
    },
    {
      name: 'The one you add or take',
      is: 'electron',
      why: 'only the protons decide the name; an atom can gain or lose electrons',
    },
  ],
};

export const CURRENT_MYTHS = {
  statements: [
    {
      text: 'Salt water lights the LED, and it gets brighter the more salt you add.',
      truth: true,
      why: 'salt water was bright, and brighter the more salt went in',
    },
    {
      text: 'Sugar water lights the LED however much sugar you dissolve.',
      truth: false,
      myth: true,
      why: 'sugar dissolves into whole molecules with no charge on them, so nothing flows',
    },
    {
      text: 'Pure water is an electrolyte.',
      truth: false,
      myth: true,
      why: 'distilled water gave nothing at all; pure water is not an electrolyte at all',
    },
    {
      text: 'Tap water is a very weak electrolyte, thanks to minerals from the ground.',
      truth: true,
      why: 'tap water gave the faintest glow, and it is the minerals doing it',
    },
    {
      text: 'A liquid that carries a current is called an electrolyte.',
      truth: true,
      why: 'salt water is a strong one and nimbu pani a weak one',
    },
    {
      text: 'Mustard oil carries a current.',
      truth: false,
      why: 'mustard oil gave nothing, so it is not an electrolyte',
    },
    {
      text: 'Dissolving something in water is enough to make that water carry a current.',
      truth: false,
      myth: true,
      why: 'sugar water went clear and stayed dark: dissolving is not enough',
    },
    {
      text: 'A current is charge on the move.',
      truth: true,
      why: 'the flow of charge through the wire and the LED is what current names',
    },
    {
      text: 'Nimbu pani is a strong electrolyte and salt water is a weak one.',
      truth: false,
      why: 'the other way round: salt water is the strong one, nimbu pani the weak',
    },
    {
      text: 'If you keep adding sugar, the sugar water will eventually carry a current.',
      truth: false,
      myth: true,
      why: 'add more and more and the LED never changes however much sugar goes in',
    },
    {
      text: 'Salt water and sugar water can look identical and behave completely differently.',
      truth: true,
      why: 'the sugar water went clear and the LED stayed dark; the salt water glowed',
    },
  ],
};

export const ATOM_PROPERTIES = {
  pairs: [
    {
      prompt: 'Ionisation energy',
      answer: 'The cost of pulling an electron off',
      group: 'property',
      why: "sodium's outer electron sits far out and high, and chlorine's sit close in and low",
    },
    {
      prompt: 'Electron affinity',
      answer: 'What it gains from an extra electron',
      group: 'property',
      why: "one more electron would fill chlorine's shell, a fall down the Hill",
    },
    {
      prompt: 'Valence electrons',
      answer: 'The ones on the outside',
      group: 'term',
      why: 'furthest from the nucleus, highest on the Hill, and the only ones that bond',
    },
    {
      prompt: 'Electronegativity',
      answer: 'How hard it pulls on what it shares',
      group: 'property',
      why: 'it distils ionisation energy and electron affinity into the pull in the Tug-of-War',
    },
    {
      prompt: 'Fluorine',
      answer: 'The strongest puller in the table',
      group: 'element',
      why: 'it pulls hardest on the electrons it shares',
    },
    {
      prompt: 'Sodium',
      answer: 'One outer electron, barely any pull',
      group: 'element',
      why: 'one valence electron, far out, so the pull on it is weak',
    },
    {
      prompt: 'Chlorine',
      answer: 'Seven outer electrons, one short',
      group: 'element',
      why: 'it is in the greedy gases column, one electron short of full',
    },
    {
      prompt: 'Across a row, left to right',
      answer: 'Atoms get smaller, the pull rises',
      group: 'trend',
      why: 'the same shell, with more protons pulling the same outer electrons',
    },
    {
      prompt: 'Down a column',
      answer: 'Atoms get bigger, the pull falls',
      group: 'trend',
      why: 'the outer shell is a whole shell further out, so the extra protons are cancelled',
    },
  ],
};

export const BOOK01_METALS = {
  groups: [
    { id: 'metal', label: 'Metal: left and middle', why: 'bends, shines when scratched, and lights the LED' },
    { id: 'nonmetal', label: 'Non-metal: the right', why: 'crumbles or is a gas, and does not conduct' },
    { id: 'metalloid', label: 'Metalloid: the staircase', why: 'shiny but brittle, and conducts a little, more when warm' },
  ],
  items: [
    { name: 'Copper, the pot that dents', is: 'metal', why: 'it bends instead of breaking and shines when scratched' },
    { name: 'Iron, the nail on the shelf', is: 'metal', why: 'no tool on the shelf could split it, and it lights the LED' },
    { name: 'Aluminium', is: 'metal', why: 'bends, shines, and lights the LED' },
    { name: 'Magnesium ribbon', is: 'metal', why: 'bends instead of breaking, and conducts' },
    { name: 'Sodium, kept under oil', is: 'metal', why: 'one outer electron, held weakly and shared by the whole lump' },
    { name: 'Tin', is: 'metal', why: 'the metal Lavoisier heated in the sealed jar; it bends and conducts' },
    { name: 'Calcium', is: 'metal', why: 'it is on the left of the table, where the pull on outer electrons is weak' },
    { name: 'Sulphur, the yellow lump', is: 'nonmetal', why: 'it crumbles, it is dull, and it does not conduct' },
    { name: 'Charcoal, which is carbon', is: 'nonmetal', why: 'dull and crumbly, and the one non-metal that conducts a little' },
    { name: 'Iodine crystals', is: 'nonmetal', why: 'it gleams, but it goes with sulphur and charcoal on the right of the table' },
    { name: 'Argon, a glass of it', is: 'nonmetal', why: 'a gas with no surface to shine at, and it joins nothing' },
    { name: 'Hydrogen', is: 'nonmetal', why: 'top left among the metals, and a non-metal all the same: one proton, one electron, held hard' },
    { name: 'Oxygen', is: 'nonmetal', why: 'the gas that joined the tin in the sealed jar, and a gas has no surface to shine at' },
    { name: 'Chlorine', is: 'nonmetal', why: 'seven outer electrons, a greedy gas, and one of the strongest pullers in the table' },
    { name: "Silicon, in Kabir's phone", is: 'metalloid', why: 'shiny but brittle, and it conducts a little, more when warm' },
    { name: 'Boron powder', is: 'metalloid', why: 'it shines and it is not a metal; it sits on the staircase' },
  ],
};
