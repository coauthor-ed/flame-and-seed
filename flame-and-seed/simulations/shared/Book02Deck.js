// Arcade decks for Book II (The Grip). Plain data only: a deck holds what the
// lessons already taught and nothing more. Every `why` is the one line the why
// card shows after a mix-up, so write it as evidence, not as a restated answer.

export const TAKE_APART = {
  sequences: [
    {
      title: 'Taking the cube apart, first to last',
      items: [
        'One enormous lattice',
        'Six neighbours, not one',
        'Its own six, out further',
        'Out to the crystal edge',
        'A very hot flame',
      ],
      why: 'six grips per ion is a great deal of energy to undo, which is why salt needs a very hot flame to melt',
    },
    {
      title: 'The board that builds it, first to last',
      items: [
        'Drop a sodium ion',
        'Drop a chloride ion',
        'Put a sodium beside it',
        'The board throws it out',
        'Fill a square of 25',
        'Build the next layer up',
      ],
      why: 'a sodium next to a sodium is thrown off the board; a sodium next to a chloride snaps in',
    },
    {
      title: 'How the cube in the saucer came to be',
      items: [
        'A spoon of salt in water',
        "Sodium's own electron alone",
        'Chlorine has seven',
        'One given, one taken',
        'Both reach eight',
        'Line up into cubes',
      ],
      why: 'the charged pair sits low on the Hill, and millions of them line up into a cube you can put on your dal',
    },
  ],
};

export const SHAPE_KEY = {
  groups: [
    { id: 'linear', label: 'Linear', tone: 1, why: 'two groups of clouds, and two things push furthest apart by pointing opposite ways' },
    { id: 'trigonal', label: 'Trigonal', tone: 3, why: 'three groups, and three things push apart 120 degrees into a flat triangle' },
    { id: 'tetrahedral', label: 'Tetrahedral', tone: 5, why: 'four groups, about 109 degrees, and joining the four partners gives four triangular faces' },
  ],
  key: {
    ask: 'Two groups of clouds around the central atom?',
    yes: 'linear',
    no: {
      ask: 'Three groups of clouds?',
      yes: 'trigonal',
      no: 'tetrahedral',
    },
  },
  items: [
    {
      name: 'Carbon dioxide',
      is: 'linear',
      why: 'a double bond is one group, and two groups push furthest apart by pointing opposite ways',
      myth: true,
    },
    {
      name: 'Boron trifluoride',
      is: 'trigonal',
      why: 'three groups, and they spread 120 degrees apart into a flat triangle',
    },
    {
      name: 'Methane',
      is: 'tetrahedral',
      why: 'four groups, about 109 degrees, a pyramid with four triangular faces',
      myth: true,
    },
    {
      name: 'Beryllium chloride',
      is: 'linear',
      why: 'two groups, and two things push furthest apart by pointing opposite ways',
    },
    {
      name: 'Carbon with four partners',
      is: 'tetrahedral',
      why: 'four outer electrons make four shared pairs, and the four bonds point at the corners of a pyramid',
      myth: true,
    },
  ],
};

export const MOLECULE_FORCES_MYTHS = {
  statements: [
    {
      text: 'A hydrogen bond is far weaker than a shared pair of electrons.',
      truth: true,
      why: "it runs between whole molecules, and Book II's grips are what hold atoms together",
    },
    {
      text: 'One water molecule can make four hydrogen bonds.',
      truth: true,
      why: 'two hydrogens to give, and two lone pairs to accept',
    },
    {
      text: 'A dipole force runs between permanent partial charges.',
      truth: true,
      why: 'the partial charges are always there, lining up positive to negative',
    },
    {
      text: 'Oil molecules have no charged sides, and oil is still a liquid.',
      truth: true,
      why: 'momentary lopsidedness is all oil has, and the tugs it makes are enough to keep it a liquid',
    },
    {
      text: 'The dispersion force is the weakest of the three pulls.',
      truth: true,
      why: 'one molecule is lopsided for an instant, tugs a neighbour, and is straight again',
    },
    {
      text: 'A hydrogen bond is one of the three grips: a share between two atoms.',
      truth: false,
      myth: true,
      why: 'a share joins exactly two atoms; a hydrogen bond joins one whole molecule to another, and it is far weaker',
    },
    {
      text: 'The dipole force comes from the momentary lopsidedness of the electrons.',
      truth: false,
      myth: true,
      why: 'momentary lopsidedness is the dispersion force; the dipole force runs between partial charges that are always there',
    },
    {
      text: 'The ghee beads in the dal because water pushes the oil away.',
      truth: false,
      myth: true,
      why: 'water molecules hold each other so hard that the oil cannot get in between them',
    },
    {
      text: 'Dispersion forces need charged sides, or they do not work at all.',
      truth: false,
      myth: true,
      why: 'oil has no charged sides at all, and its molecules still hold each other together',
    },
    {
      text: 'Nail-polish remover is held together by the same pull as water.',
      truth: false,
      myth: true,
      why: "water's pull is hydrogen bonds, four per molecule; the remover's is the weaker dipole force",
    },
  ],
};

export const BOILING_FORCE = {
  groups: [
    { id: 'hbond', label: 'Hydrogen bond', tone: 1, why: 'a hydrogen on one molecule pulled to an oxygen or nitrogen on another' },
    { id: 'dipole', label: 'Dipole force', tone: 3, why: 'permanent partial charges lining up positive to negative, but weakly' },
    { id: 'dispersion', label: 'Dispersion force', tone: 5, why: 'a momentary lopsidedness in one molecule tugging its neighbour' },
    { id: 'crystal', label: 'No small molecules', tone: 7, why: 'the whole crystal is the unit, so boiling means tearing the crystal apart' },
  ],
  items: [
    {
      name: 'Water - two hydrogens',
      is: 'hbond',
      why: 'hydrogen bonds, four per molecule, and for such a small molecule that is a great many',
      myth: true,
    },
    {
      name: 'Nail-polish remover',
      is: 'dipole',
      why: 'the molecules line up positive to negative, but more weakly than the hydrogen bonds in water',
      myth: true,
    },
    {
      name: 'Methane',
      is: 'dispersion',
      why: 'dispersion forces only, and a small molecule, so it is the weakest stickiness on the table',
      myth: true,
    },
    {
      name: 'Ghee - straight chains',
      is: 'dispersion',
      why: 'a fat cannot make a hydrogen bond to itself, so only weak tugs hold it - but the chains lie side by side and there are a great many',
    },
    {
      name: 'Cooking oil - bent',
      is: 'dispersion',
      why: 'bent chains cannot lie flat against each other, so the same weak tugs never add up',
      myth: true,
    },
    {
      name: 'Mustard oil',
      is: 'dispersion',
      why: 'oil molecules have no charged sides at all, so only dispersion forces hold them together',
    },
    {
      name: 'Straight water',
      is: 'dispersion',
      why: 'with the bend gone the pulls cancel, no side is charged, and its molecules hold each other only weakly, like methane',
    },
    {
      name: 'Salt - a checkerboard',
      is: 'crystal',
      why: 'to boil it you pull ions out of the whole checkerboard, and every ion is held by six neighbours',
    },
    {
      name: 'Iron and its sea',
      is: 'crystal',
      why: 'the metallic bond is very strong, and every ion is held by the whole lump',
    },
    {
      name: 'Diamond - a web',
      is: 'crystal',
      why: 'the whole crystal is one giant covalent web, so boiling it means breaking shared pairs',
    },
  ],
};

export const BOOK02_TERMS = {
  pairs: [
    // The three grips, from L02-01-02, L02-01-03 and L02-01-04.
    {
      prompt: 'Ionic bond',
      answer: 'a plus ion and a minus ion',
      group: 'grip',
      why: 'the pull is not to one pair of neighbours: each ion is held by all six of them, and they by theirs',
    },
    {
      prompt: 'Covalent bond',
      answer: 'a pair shared by two atoms',
      group: 'grip',
      why: 'neither atom wins the pair, and each counts the shared pair as its own',
    },
    {
      prompt: 'Metallic bond',
      answer: 'ions in a sea of electrons',
      group: 'grip',
      why: 'no ion is bonded to one particular neighbour; the whole lump is held by the whole sea',
    },
    // The three shapes, from L02-02-01 and L02-02-02.
    {
      prompt: 'Linear',
      answer: '2 groups, 180 degrees',
      group: 'shape',
      why: 'two things push furthest apart by pointing opposite ways',
    },
    {
      prompt: 'Trigonal',
      answer: '3 groups, 120 degrees',
      group: 'shape',
      why: 'three groups spread into a flat Y, and joining the partners makes a triangle',
    },
    {
      prompt: 'Tetrahedral',
      answer: '4 groups, about 109 degrees',
      group: 'shape',
      why: 'join the four partners and you get a pyramid with four triangular faces',
    },
    // The three pulls between molecules, from L02-03-03.
    {
      prompt: 'Hydrogen bond',
      answer: 'across two molecules',
      group: 'force',
      why: 'a hydrogen on one molecule pulled toward an oxygen or nitrogen on another, and it is far weaker than a shared pair',
    },
    {
      prompt: 'Dipole force',
      answer: 'permanent partial charges',
      group: 'force',
      why: 'the partial charges are always there, so the molecules line up positive to negative again and again',
    },
    {
      prompt: 'Dispersion force',
      answer: 'a momentary lopsidedness',
      group: 'force',
      why: 'the electrons slosh about, and for an instant one side has more than the other, which tugs a neighbour',
    },
    // The Crowd, from L02-04-01.
    {
      prompt: 'Temperature',
      answer: 'how hard they jiggle',
      group: 'crowd',
      why: 'it is the average kinetic energy of the crowd, and nothing more mysterious than that',
    },
    {
      prompt: 'Stickiness',
      answer: 'how hard they pull',
      group: 'crowd',
      why: 'it is the hydrogen bonds, dipole forces and dispersion forces, all standing in as one dial',
    },
    // The two models from the earlier Books, still on the wall.
    {
      prompt: 'The Hill',
      answer: 'a landscape of energy',
      group: 'old model',
      why: 'downhill happens by itself, and a hump blocks the way even when the far side is lower',
    },
    {
      prompt: 'Two opposite charges close together',
      answer: 'low, which is stable',
      group: 'old model',
      why: 'anything that lets them get closer is downhill, and happens by itself',
    },
    {
      prompt: 'Two like charges pushed together',
      answer: 'high, and they fly apart',
      group: 'old model',
      why: 'like charges repel, so the pair runs downhill to either side of the crest',
    },
    {
      prompt: 'The Tug-of-War',
      answer: 'two atoms, one rope',
      group: 'old model',
      why: 'the knot slides to the stronger puller, and it decides every bond in the seed and the flame',
    },
    {
      prompt: 'Electronegativity',
      answer: 'the pull on electrons',
      group: 'old model',
      why: 'ionisation energy and electron affinity are distilled into this one number; fluorine is the strongest puller',
    },
    {
      prompt: 'A marble let go from the top step',
      answer: 'it stops below where it began',
      group: 'old model',
      why: 'rolling alone loses nothing, since the spin turns back into height; the track and the air take a little each time, so it stops a little short',
    },
  ],
};
