// Arcade decks for Book 08 (The Long Game). Plain data only: a deck holds what
// the lessons already taught and nothing more. Every `why` is the one line the
// why card shows after a mix-up, so write it as evidence, not as a restated
// answer.

export const CELL_CYCLE = {
  sequences: [
    {
      title: 'The cell cycle: first to last',
      items: [
        'Grow',
        'Copy the tape',
        'Grow a little more',
        'Divide',
        'Start the loop again',
      ],
      why: 'copying means every chromosome is replicated and its two copies stay joined at one point; most of the loop is growing and copying, and the division itself is short',
    },
    {
      title: 'The dance of mitosis: first to last',
      items: [
        'Wind each chromosome tight',
        'The nuclear envelope dissolves',
        'Line them up at the middle',
        'Cut the joins, pull to each end',
        'Two envelopes form',
      ],
      why: 'the chromosomes wind tight so they can be moved without tangling, and the line-up is a checkpoint - the cell waits until every chromosome is attached to threads from both ends before it cuts the joins',
    },
    {
      title: 'The parts of the loop: longest to shortest',
      items: [
        'Growing and copying the tape',
        'The division itself',
        'The cell pinching in two',
      ],
      why: 'the last pinch is not mitosis - mitosis is the dance from winding to two nuclei, and the split after it is the cell, not the dance',
    },
  ],
};

export const DOMINANCE_KEY = {
  groups: [
    { id: 'pure', label: 'Pure line, TT', why: 'two of the same factor, so anything this plant gives is the dominant one' },
    { id: 'hybrid', label: 'Hybrid, Tt', why: 'one dominant copy is enough to show; the recessive one is still there, hidden' },
    { id: 'recessive', label: 'Recessive shows, tt', why: 'no dominant factor at all, so the recessive one is what shows' },
  ],
  key: {
    ask: 'Does this plant show the dominant trait?',
    no: 'recessive',
    yes: {
      ask: 'Is its second factor dominant as well?',
      yes: 'pure',
      no: 'hybrid',
    },
  },
  items: [
    { name: 'The pure tall plant, TT', is: 'pure', why: 'two tall factors, so every child it has carries a T' },
    { name: 'A tall TT from TT x TT', is: 'pure', why: 'both parents can only give the dominant factor' },
    { name: 'The pure short plant, tt', is: 'recessive', why: 'no dominant factor at all, so the short one shows' },
    { name: 'A short tt from Tt x Tt', is: 'recessive', why: 'one t from each side makes tt, and nothing dominates it' },
    { name: 'A short tt from Tt x tt', is: 'recessive', why: 'only t is available from both sides' },
    { name: 'A tall Tt from TT x tt', is: 'hybrid', why: 'one tall factor is enough to show; the t is still there' },
    { name: 'A tall Tt from Tt x Tt', is: 'hybrid', why: 'one T from one parent and one t from the other; three of the four boxes in this cross are tall' },
    { name: 'A tall Tt from Tt x tt', is: 'hybrid', why: 'half the children are Tt and tall, half tt and short: one to one' },
    { name: 'A tall, with a short parent', is: 'hybrid', myth: true, why: 'the short parent can only hand over a t, so this tall plant is Tt; dominant does not mean common, or strong, or better - one copy is enough to show' },
  ],
};

export const MEIOSIS_TERMS = {
  pairs: [
    { prompt: 'Gamete', answer: 'A sex cell, one of every pair', group: 'name', why: 'it carries one member of each homologous pair, not just any half of the DNA' },
    { prompt: 'Homologous pair', answer: 'One from each parent, same genes', group: 'name', why: 'the two members carry the same genes, one having come from each parent' },
    { prompt: 'Meiosis', answer: 'Two divisions after one copying', group: 'name', why: 'the first splits the pairs, the second splits the copies' },
    { prompt: 'Crossing over', answer: 'Matching stretches swapped between them', group: 'name', why: 'it happens a few times per pair, at random places, in every meiosis' },
    { prompt: "Mendel's second law", answer: 'This random line-up, seen from outside', group: 'name', why: 'independent sorting is the same random line-up of the pairs, read from the garden' },
    { prompt: 'Meiosis from one cell', answer: 'Four gametes', group: 'count', why: 'two divisions after one copying give four, not two' },
    { prompt: 'With three pairs', answer: 'Eight kinds of gamete', group: 'count', myth: true, why: 'two choices for each of three pairs, so two times two times two' },
    { prompt: 'With twenty-three pairs', answer: 'Over eight million kinds', group: 'count', why: 'two to the twenty-third, from the line-up alone' },
    { prompt: 'After crossing over', answer: 'Effectively unlimited kinds', group: 'count', myth: true, why: 'swapped stretches make new combinations, so no two gametes from one person are the same' },
    { prompt: 'Genes on one chromosome, no crossing over', answer: 'They always travel together', group: 'count', why: 'without a crossover between them, a useful spelling can never escape a harmful one' },
  ],
};

export const INHERITANCE_KINDS = {
  groups: [
    { id: 'complete', label: 'Dominant shows', tone: 1, why: 'one dominant copy is enough to show, so the recessive one hides behind it' },
    { id: 'incomplete', label: 'Halfway between', tone: 4, why: 'a hybrid in between, because how much enzyme the allele makes is what shows' },
    { id: 'codominant', label: 'Both show', tone: 6, why: 'both alleles are made in full and neither is switched off' },
  ],
  items: [
    { name: 'Tall, hiding a t', is: 'complete', why: 'one dominant copy is enough to show, so the short factor is hidden behind it' },
    { name: 'RR and Rr, both round', is: 'complete', myth: true, why: 'one working copy of the branching enzyme makes enough of it, so Rr is round too' },
    { name: 'A group-A child, O hidden', is: 'complete', myth: true, why: 'the child is AO: A shows over O, so the O rides along unseen' },
    { name: 'A pink snapdragon', is: 'incomplete', why: 'one red allele and one white: one pigment-enzyme copy makes half the enzyme, so half the pigment' },
    { name: 'One red, two pink, one white', is: 'incomplete', myth: true, why: 'crossing two pinks brings the pure types back whole, so the pink is a dosage effect and nothing blended' },
    { name: 'One gene, three heights', is: 'incomplete', why: 'one gene with two alleles gives three heights, and the middle one sits halfway between the two pure ones' },
    { name: 'Group AB, both sugars', is: 'codominant', why: 'red cells carrying both the A sugar and the B sugar: each allele adds its own and neither hides' },
    { name: 'Both spellings, in full', is: 'codominant', why: "a child showing a mother's and a father's version of one protein at once: both are read in full, with neither turned off" },
  ],
};

export const LAMARCK_SELECTION = {
  statements: [
    {
      text: 'After five generations of cut tails, Weismann\'s mice had full tails.',
      truth: true,
      why: 'after five generations of breeding and 901 young, the young were still born with tails exactly as long as the first',
    },
    {
      text: 'A giraffe stretches for high leaves, so its calves inherit the longer neck.',
      truth: false,
      myth: true,
      why: 'the real neck came from the long-necked calves that happened to be born and happened to feed better',
    },
    {
      text: 'Mutations are random. Selection is not.',
      truth: true,
      why: 'a slip is no more likely to come when it would help than when it would harm, and the sieve is what decides which sticks',
    },
    {
      text: 'Natural selection needs variation, inheritance, and more born than survive.',
      truth: true,
      why: 'individuals vary, the variation is inherited, and more are born than survive; given those three the population shifts toward whatever survives, with nobody choosing',
    },
    {
      text: 'A blacksmith\'s strong arms are the reason his children have strong arms.',
      truth: false,
      myth: true,
      why: 'what an animal does in its life changes its body, not the DNA it hands on; his children inherit his spellings and grow arms of their own',
    },
    {
      text: 'A species can order the mutation it needs, and it turns up in time.',
      truth: false,
      myth: true,
      why: 'the real island already had the big-beaked finches in it; the drought did not wait for a slip, it counted the ones already there',
    },
    {
      text: 'In animals, gametes come from cells set aside early.',
      truth: true,
      why: 'they are made from a separate line of cells, so nothing the body does to itself reaches the letters',
    },
    {
      text: 'A population with no variation can still evolve when the climate changes.',
      truth: false,
      myth: true,
      why: 'selection sorts and never invents; with nothing to sort, the field stands out at once and dies at the first shift',
    },
    {
      text: 'Some marks on the tape pass down a few generations and open or close genes.',
      truth: true,
      why: 'real, small and reversible, and it does not change the spellings - a wrinkle, not Lamarck\'s return',
    },
    {
      text: 'With no hunting at all, the beetle population still drifts and spreads.',
      truth: true,
      why: 'nothing is removing any of them, so the chart only smears: variation without selection is just variation',
    },
  ],
};

export const RANK_NAMES = {
  pairs: [
    { prompt: 'Kingdom', answer: 'Animals', group: 'tiger', why: 'the widest drawer in the old five-kingdom scheme' },
    { prompt: 'The group, above class', answer: 'Backbones', group: 'tiger', why: 'the drawer a tiger\'s backbones put it in' },
    { prompt: 'Class', answer: 'Mammals', group: 'tiger', why: 'milk and fur, both inherited from a shared ancestor' },
    { prompt: 'Order', answer: 'Meat-eaters', group: 'tiger', why: 'the tiger eats meat, and so do its close relatives' },
    { prompt: 'Family', answer: 'Cats', group: 'tiger', why: 'cats, and only cats, sit in this drawer' },
    { prompt: 'Genus', answer: 'Panthera', group: 'tiger', why: 'the first of the two words in a binomial name' },
    { prompt: 'Species', answer: 'tigris', group: 'tiger', why: 'the second word; together the pair is the name in every language' },
    { prompt: 'The drawer above the kingdoms', answer: 'Bacteria, Archaea, Eukarya', group: 'domain', why: 'the redraw the tape forced in 1977, from ribosome RNA that changes slowly' },
  ],
};

export const WHO_PAYS = {
  groups: [
    { id: 'mutualism', label: 'Both gain', tone: 1, why: 'a partnership in which both sides gain' },
    { id: 'commensalism', label: 'One unaffected', tone: 4, why: 'one gains and the other is neither helped nor harmed' },
    { id: 'parasitism', label: 'One pays', tone: 6, why: 'one gains and the other pays for it' },
  ],
  items: [
    { name: 'Rhizobia in a root nodule', is: 'mutualism', why: 'the bacteria fix the air\'s nitrogen; the plant gives sugar and a home with the oxygen kept low' },
    { name: 'A cow and its gut microbes', is: 'mutualism', why: 'the microbes cut cellulose the cow cannot; the cow gives a warm wet vat and eats them' },
    { name: 'You and your gut microbes', is: 'mutualism', myth: true, why: 'they make vitamins and cut what you cannot; you give food and a home' },
    { name: 'A remora on a shark', is: 'commensalism', myth: true, why: 'one gains and the shark is usually said to be unaffected - the one pair nobody has really measured' },
    { name: 'An orchid on a branch', is: 'commensalism', why: 'it takes light and rain and nothing from the tree' },
    { name: 'Bacteria on your skin', is: 'commensalism', why: 'neither help nor harm' },
    { name: 'A koel in a crow\'s nest', is: 'parasitism', why: 'the crow feeds the koel chick as her own and her own chicks go short' },
    { name: 'A tapeworm in a dog', is: 'parasitism', why: 'it takes the dog\'s food from inside the gut' },
    { name: 'Mistletoe on a tree', is: 'parasitism', why: 'it drinks the tree\'s water and minerals through them' },
    { name: 'Malaria in a red cell', is: 'parasitism', why: 'a single-celled parasite carried by a mosquito; it bursts the cells in waves that bring the fever' },
    { name: 'A commensal, weak host', is: 'parasitism', myth: true, why: 'the lines blur - a commensal can become a parasite when its host is weak' },
  ],
};

export const CARBON_CYCLE = {
  sequences: [
    {
      title: 'The fast loop, out of the diya and back to the air: first to last',
      items: [
        'In the diya\'s smoke',
        'In the air, as gas',
        'Into a moong leaf',
        'Into a seed, as starch',
        'Into Kabir, out in his breath',
      ],
      why: 'carbon dioxide in the smoke, in the air, and in the breath again; only the molecule round the atom changed - a few days from air to air',
    },
    {
      title: 'The slow loop, through rock: first to last',
      items: [
        'Into the sea, dissolving',
        'A shellfish builds a shell',
        'Sunk, and limestone for ever',
        'A volcano cooks the rock',
        'Back to the air',
      ],
      why: 'the shell sinks and stays limestone for a hundred million years, until a volcano cooks the rock and gives the carbon back to the air',
    },
    {
      title: 'The slow loop, through coal: first to last',
      items: [
        'A swamp fern, long ago',
        'Buried before it could rot',
        'Coal, and it stays for ever',
        'Dug up and burned for power',
        'Back to the air, fast',
      ],
      why: 'a swamp fern banked that carbon three hundred million years ago, and burning the coal spends it in two centuries: the return valve opened by hand',
    },
  ],
};

export const WEB_ROLE = {
  groups: [
    { id: 'producer', label: 'Producer', why: 'it makes its own food from light, lifting carbon dioxide into sugar' },
    { id: 'plant-eater', label: 'Plant-eater', why: 'the first consumer: it eats the producer directly' },
    { id: 'meat-eater', label: 'Meat-eater', why: 'it eats the plant-eaters, one step further up the arrow' },
    { id: 'top', label: 'Top predator', why: 'it eats the meat-eaters, and needs about ten kilojoules a square metre to live' },
  ],
  key: {
    ask: 'Does it make its own food from light?',
    yes: 'producer',
    no: {
      ask: 'Does it eat plants?',
      yes: 'plant-eater',
      no: {
        ask: 'Does it eat plant-eaters?',
        yes: 'meat-eater',
        no: 'top',
      },
    },
  },
  items: [
    { name: 'The moong plant', is: 'producer', why: 'it lifts carbon dioxide into sugar in its leaves, paying with light' },
    { name: 'The neem tree', is: 'producer', why: 'its leaves lift carbon dioxide into sugar, paying with light' },
    { name: 'Grass in the bed', is: 'producer', why: 'it captures light and makes its own food' },
    { name: 'A caterpillar eating a leaf', is: 'plant-eater', why: 'it eats the producer, so it is the first consumer on the arrow' },
    { name: 'An aphid on a stem', is: 'plant-eater', why: 'it feeds on the plant\'s sap, straight off the producer' },
    { name: 'A grasshopper', is: 'plant-eater', why: 'it eats the producer directly, and only about a tenth of that energy passes up to a sparrow' },
    { name: 'A sparrow eating caterpillars', is: 'meat-eater', why: 'it eats the plant-eaters, one step up from the leaf' },
    { name: 'A garden lizard', is: 'meat-eater', myth: true, why: 'it eats the plant-eaters, not the plants - eating animals makes it a meat-eater, not a top predator' },
    { name: 'The cat', is: 'top', why: 'it eats the meat-eaters; a top predator needs about ten kilojoules of every square metre' },
    { name: 'The mongoose', is: 'top', why: 'it is the eater of the eaters, and that is why big predators are rare' },
  ],
};

export const BOOK08_MYTHS = {
  statements: [
    {
      text: "A tree's mass comes from air and water, not soil.",
      truth: true,
      why: 'in five years the soil lost fifty-seven grams and the tree gained seventy-four kilograms, out of about eighty-six thousand cubic metres of air',
    },
    {
      text: "The oxygen a plant breathes out came from its carbon dioxide.",
      truth: false,
      myth: true,
      why: 'the oxygen in the sugar comes from the carbon dioxide, but the oxygen breathed out came from the water the plant drank',
    },
    {
      text: 'Sugar water carries no current, however much sugar you dissolve.',
      truth: true,
      why: 'a current needs charge that can move; sugar dissolves completely and the water goes clear, and still nothing flows, because the ions are the charge',
    },
    {
      text: 'An enzyme pushes a reaction over its hump by adding energy to it.',
      truth: false,
      myth: true,
      why: 'it adds none - the pocket closes, strains the substrate, and the hump for that one reaction falls',
    },
    {
      text: 'A reaction whose free energy rises does not run by itself.',
      truth: true,
      why: 'endergonic - it runs backwards instead, also toward the valley, and stops at the floor with forward and backward running at equal rates',
    },
    {
      text: 'A folded strand is doing a second job besides carrying letters.',
      truth: true,
      why: 'read along it, it is a message; folded, it is a machine - that is the Tape, and its sequence sets its shape',
    },
    {
      text: 'The cell cycle and mitosis are two names for the same thing.',
      truth: false,
      myth: true,
      why: 'the cell cycle is grow, copy, divide; mitosis is only the short dance from winding up to two nuclei',
    },
    {
      text: 'A plant showing the dominant trait cannot be carrying the recessive one.',
      truth: false,
      myth: true,
      why: 'a dominant version shows with one copy; the recessive one is still in every cell, hidden',
    },
    {
      text: 'Crossing over keeps every gene in place; it only recombines spellings.',
      truth: true,
      why: 'it swaps matching stretches between two chromosomes that carry the same genes in the same order',
    },
    {
      text: 'A hot-spring microbe filed with bacteria turns out to be a bacterium.',
      truth: false,
      myth: true,
      why: 'its wall is built without peptidoglycan, its copying enzymes are nearer to ours, and most common antibiotics pass it by',
    },
    {
      text: 'A moong plant gets its nitrogen straight out of the air.',
      truth: false,
      myth: true,
      why: 'the two atoms share three pairs and the hump to break them is enormous; only certain bacteria, such as rhizobia, carry an enzyme that does it at soil temperature',
    },
    {
      text: 'Remove the decomposers and the carbon and nitrogen stay locked away.',
      truth: true,
      why: 'nothing gives the soil\'s nitrogen back, the plants yellow, and the jar runs down in months',
    },
    {
      text: 'Energy goes round a food web the way the carbon does.',
      truth: false,
      myth: true,
      why: 'energy flows one way and thins about tenfold at each step; only the atoms cycle',
    },
  ],
};
