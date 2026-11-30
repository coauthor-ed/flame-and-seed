// Arcade decks for Book IV (Carbon's Ladder). Plain data only: a deck holds what
// the lessons already taught and nothing more. Every `why` is the one line the why
// card shows after a mix-up, so write it as evidence, not as a restated answer.
// Item, piece and answer strings are kept short: the engine fits them to a token
// or a bubble, and a long one is set small and clipped.

export const SKELETON_SHAPES = {
  pairs: [
    // The shapes a carbon skeleton can take, from L04-01-02 s03.
    { prompt: 'A line of carbons', answer: 'A chain', group: 'shape', why: 'a line of them is a chain' },
    { prompt: 'Carbons joined end to end', answer: 'A ring', group: 'shape', why: 'it closes on itself instead of running on' },
    { prompt: 'Two pairs to one carbon', answer: 'A double bond', group: 'shape', why: 'four bonds a carbon, and two of them go to the same neighbour' },
    { prompt: 'Three pairs to one carbon', answer: 'A triple bond', group: 'shape', why: 'three pairs on one neighbour leaves a single bond over' },
    { prompt: 'A carbon sticking out sideways', answer: 'A branched chain', group: 'shape', why: 'the sideways carbon is the branch' },
    { prompt: 'The framework, hydrogens ignored', answer: 'The carbon skeleton', group: 'shape', why: 'everything from here is a skeleton with things hung on it' },
    // Reading a skeleton drawing, from L04-01-04 s03.
    { prompt: 'A zigzag, four bends, two ends', answer: 'Six carbons', group: 'reading', why: 'four corners plus two ends' },
    { prompt: 'That same zigzag, hydrogens', answer: 'Fourteen hydrogens', group: 'reading', why: 'ends have one carbon neighbour and carry three; middles carry two' },
    { prompt: 'A corner where three lines meet', answer: 'One hydrogen on that carbon', group: 'reading', why: 'three bonds are already gone to carbons, so one is left for a hydrogen' },
    { prompt: 'A ring of six corners', answer: 'Six carbons, twelve hydrogens', group: 'reading', why: 'each ring carbon has two carbon neighbours, so two hydrogens each' },
    { prompt: 'A second line on one bond', answer: 'One fewer hydrogen on each', group: 'reading', why: 'two bonds go to the partner, so one hydrogen drops off each carbon' },
    { prompt: 'A third line on that bond', answer: 'Two fewer hydrogens on each', group: 'reading', why: 'three of the four bonds go to the partner, so two hydrogens drop off each carbon compared with a single bond' },
  ],
};

export const BOND_FAMILY_KEY = {
  groups: [
    { id: 'alkane', label: 'Alkane', tone: 1, why: 'carbon and hydrogen only, every bond single, carbons in an open chain' },
    { id: 'chOnly', label: 'Not an alkane', tone: 5, why: 'a second or third line, a ring, or something that is not carbon and hydrogen only' },
  ],
  key: {
    ask: 'Anything besides carbon and hydrogen?',
    yes: 'chOnly',
    no: {
      ask: 'Every bond drawn single?',
      yes: {
        ask: 'Do the carbons close into a ring?',
        yes: 'chOnly',
        no: 'alkane',
      },
      no: 'chOnly',
    },
  },
  items: [
    { name: 'Cooking gas', is: 'alkane', why: 'the cylinder is chains of three and four carbons, every bond single' },
    { name: 'Petrol', is: 'alkane', why: 'octane is eight carbons in an open single-bonded chain' },
    { name: 'Kerosene', is: 'alkane', why: 'chains of twelve to fifteen, longer, and still single-bonded' },
    { name: 'Candle wax', is: 'alkane', why: 'chains of twenty to thirty, and an alkane never closes into a ring' },
    { name: 'Lighter fluid', is: 'alkane', why: 'it sits on the same shelf and boils the lowest of them all' },
    { name: 'Diesel', is: 'alkane', why: 'chains of about twelve to twenty carbons, all single bonds' },
    { name: 'Methane, from a marsh', is: 'alkane', why: 'one carbon, four hydrogens, every bond single' },
    { name: 'A branched chain, four carbons', is: 'alkane', why: 'straight or branched, an alkane; the branch does not close a ring' },
    { name: 'A ring of six carbons', is: 'chOnly', why: 'an alkane is an open chain; a ring is the one thing it never does' },
    { name: 'A chain with a double bond', is: 'chOnly', why: 'an alkane has every bond single, and this one spends two pairs on a partner' },
    { name: 'A chain with a triple bond', is: 'chOnly', why: 'three pairs on one neighbour is not a single bond either' },
  ],
};

export const FATS_SATURATED = {
  groups: [
    { id: 'sat', label: 'Saturated', tone: 1, why: 'every carbon holding as many hydrogens as it can' },
    { id: 'unsat', label: 'Unsaturated', tone: 5, why: 'some carbons gave up a hydrogen to double-bond a neighbour' },
  ],
  items: [
    { name: 'Ghee: straight tails', is: 'sat', why: 'no double bonds, so the tails lie side by side and the box locks' },
    { name: 'Butter', is: 'sat', why: 'straight tails, solid at room temperature' },
    { name: 'A tail full of hydrogens', is: 'sat', why: 'that is what full up means, and it is the saturated case' },
    { name: 'Mustard oil: bent tails', is: 'unsat', why: 'nearly every one of its tails is bent by a double bond' },
    { name: 'Most plant oils', is: 'unsat', why: 'they pour, and straight tails will not' },
    { name: 'A fatty acid that lost H', is: 'unsat', why: 'giving a hydrogen up to double-bond a neighbour is what unsaturated means' },
    { name: 'One bent tail of three', is: 'unsat', myth: true, why: 'unsaturated, but one kink melts it at about 40 C, so it is still a solid on a 25 C table' },
    { name: 'Two bent tails, melt at 18 C', is: 'unsat', why: 'two kinks hold the tails far enough apart for the fat to pour' },
  ],
};

export const SUGAR_BUILD = {
  sequences: [
    {
      title: 'Joining two sugar rings, first to last',
      items: [
        { name: 'Two hydroxyls meet' },
        { name: 'The loose O-H leaves whole', why: 'oxygen and hydrogen go together, from the carbon that lets the ring open' },
        { name: 'The other keeps its oxygen', why: 'it gives up only its H, and its oxygen becomes the bridge' },
        { name: 'The two pieces leave as water' },
        { name: 'Joined through that oxygen' },
      ],
      why: 'a condensation: joined on paper by squeezing out one water',
    },
    {
      title: 'Taking the join apart again, first to last',
      items: [
        { name: 'Put one water back at the link' },
        { name: 'The bridge takes an H back' },
        { name: 'The two rings come apart' },
        { name: 'That is hydrolysis', why: 'water-splitting: a water put in is the reverse of the join' },
      ],
      why: 'the gut hydrolyses sucrose before it can absorb it',
    },
    {
      title: 'The one hydroxyl every ring offers, first to last',
      items: [
        { name: 'A ring carries many hydroxyls' },
        { name: 'One hydroxyl is loose' },
        { name: 'It sits where the ring opens', why: 'its carbon is the one beside the ring oxygen' },
        { name: 'So every ring offers that one' },
        { name: 'The join always forms there', why: 'that O-H leaves whole, and the partner keeps its oxygen as the bridge' },
      ],
      why: 'the link always forms at the loose hydroxyl, which is why every sucrose is the same sucrose',
    },
  ],
};

export const PROTEIN_MYTHS = {
  statements: [
    {
      text: 'The amine of one bead meets the carboxyl of the next, and a water leaves.',
      truth: true,
      why: 'an O-H from the carboxyl and an H from the amine go as water, and the carbon and nitrogen are joined directly',
    },
    {
      text: 'Two amino acids join side chain to side chain.',
      truth: false,
      myth: true,
      why: 'the side chains are what differ; the join is always amine to carboxyl',
    },
    {
      text: 'The peptide bond is a condensation, written on paper with a water squeezed out.',
      truth: true,
      why: 'the same move as the ester link and the sugar link, one rung further up the ladder',
    },
    {
      text: 'The chain has a direction: a free amine at one end, a free carboxyl at the other.',
      truth: true,
      why: 'each join spends the carboxyl and the amine of its two beads, so one of each is always left over',
    },
    {
      text: 'Chemists write a protein sequence starting from the carboxyl end.',
      truth: false,
      myth: true,
      why: 'it is written from the amine end',
    },
    {
      text: 'Two chains of the same ten beads in a different order are two different peptides.',
      truth: true,
      why: 'the order of beads is the sequence, and the sequence is the molecule',
    },
    {
      text: 'Ten beads is long enough to be a protein.',
      truth: false,
      myth: true,
      why: 'a protein is long enough to fold into a working shape; most run from fifty beads to a few thousand',
    },
    {
      text: 'A chain told only by how many beads of each kind it carries is enough to run a seed.',
      truth: false,
      myth: true,
      why: 'that collapses to about two thousand chains, and one yeast alone runs on six thousand',
    },
  ],
};

export const PROTEIN_BUILD = {
  sequences: [
    {
      title: 'One bead to a chain, first to last',
      items: [
        { name: 'One bead, with both ends' },
        { name: 'Its carboxyl meets the next' },
        { name: 'An O-H and an H leave as water', why: 'one piece off each of the two ends that are joining' },
        { name: 'C and N joined: a peptide bond' },
        { name: 'A free amine, a free carboxyl' },
      ],
      why: 'each join spends a carboxyl and an amine, so the chain always has one of each left over',
    },
    {
      title: 'What sets the fold, first to last',
      items: [
        { name: 'Oily beads go to the middle' },
        { name: 'Polar beads stay out' },
        { name: 'Plus and minus beads pair up' },
        { name: 'The backbone bonds into helices' },
        { name: 'The same fold every time', why: 'oily here and polar there, so the chain collapses one way and not another' },
      ],
      why: 'the sequence chooses the fold: same sequence, same fold',
    },
    {
      title: 'Unfolding, first to last',
      items: [
        { name: 'Heat is jiggle' },
        { name: 'The chain unfolds' },
        { name: 'Oily beads tangle together' },
        { name: 'Cool it back down' },
        { name: 'Nothing comes apart', why: 'it cannot find its one fold back through all its neighbours' },
      ],
      why: 'same atoms, no shape: that is the boiled seed',
    },
    {
      title: 'The shape is the job, first to last',
      items: [
        { name: 'The sequence sets the fold' },
        { name: 'The fold makes a pocket' },
        { name: 'It takes one molecule only' },
        { name: 'Heat or acid takes the shape', why: 'every peptide bond is still intact; only the shape is gone' },
      ],
      why: 'Lock and Shape: a fit that can bend the piece, and a job that needs it',
    },
  ],
};

export const ATP_CYCLE = {
  pairs: [
    { prompt: 'ATP', answer: 'Three phosphates, charged', group: 'coin', why: 'the three-phosphate adenine nucleotide, and it is the charged form' },
    { prompt: 'ADP', answer: 'The spent coin, two phosphates', group: 'coin', why: 'snap the end phosphate off into water and this is what is left' },
    { prompt: 'After ATP is spent', answer: 'ADP, a free phosphate, a fall', group: 'coin', why: 'ADP and phosphate, apart and gripped by water, sit far lower than ATP does' },
    { prompt: 'What ATP pays for', answer: 'One small uphill step', group: 'job', why: 'a coin is sized to the jobs it buys, so it is never spent on a big one' },
    { prompt: 'Coupling', answer: 'An uphill step tied to a fall', group: 'job', why: 'the small fall pays for the small hill by being joined to it' },
    { prompt: 'Recharging ATP', answer: 'Pushing the phosphate back on', group: 'job', why: 'it is pushed on uphill, and the recharge costs more than the coin is worth' },
    { prompt: 'What the charger runs on', answer: 'A bigger fall: sugar burning', group: 'job', myth: true, why: 'every recharge costs more than the coin is worth, and the bigger fall is Book V' },
    { prompt: 'How much ATP a cell holds', answer: 'A few seconds of spending', group: 'job', why: 'the till would empty in seconds if the charger stopped' },
    { prompt: 'How fast the coin cycles', answer: 'Over and over, all day', group: 'job', why: 'spend it and recharge it again; the till would empty in seconds if the charger stopped' },
  ],
};

export const TAPE_READING = {
  sequences: [
    {
      title: 'Folding a strand back on itself, first to last',
      items: [
        { name: 'Letters on a backbone' },
        { name: 'Bend it back on itself' },
        { name: 'GGCA along UGCC' },
        { name: 'A with U, G with C' },
        { name: 'The arms zip together' },
        { name: 'The rest loops out' },
      ],
      why: 'a stretch can only lie against one that matches it in reverse; the shape that makes is a hairpin',
    },
    {
      title: 'One strand, two jobs, first to last',
      items: [
        { name: 'Read along it: letters' },
        { name: 'That is a message' },
        { name: 'Fold the same strand' },
        { name: 'That is a shape, a job' },
        { name: 'Message and machine' },
      ],
      why: 'one kind of letter carries nothing but length: the message needs the letters to differ',
    },
    {
      title: 'The same strand, every time, first to last',
      items: [
        { name: 'Seventy-six letters' },
        { name: 'Wherever they can pair' },
        { name: 'It folds the same way' },
        { name: 'Its sequence set that' },
      ],
      why: 'the same fold every time, set by the sequence, exactly as a protein fold is set by its beads',
    },
    {
      title: 'Which pairs fit the gap, widest to narrowest',
      items: [
        { name: 'Big with big: A with G' },
        { name: 'Big with small: A-U, G-C' },
        { name: 'Small with small: C with U' },
      ],
      why: 'A and G are big, two rings; C and U are small, one ring; every pair that works is one big and one small',
    },
  ],
};

export const DNA_PAIRS = {
  pairs: [
    { prompt: 'Chargaff\'s rule', answer: 'A equals T, and G equals C', group: 'rule', why: 'true of every double-stranded DNA, whatever species it came from' },
    { prompt: 'Why the rule holds', answer: 'Every base faces its partner', group: 'rule', myth: true, why: 'Chargaff had no idea why; the double helix answered it in 1953' },
    { prompt: 'Complementary strands', answer: 'Each letter faces its partner', group: 'rule', why: 'give one strand and the other is written from it' },
    { prompt: 'The ratio of the two pairs', answer: 'It varies species to species', group: 'rule', myth: true, why: 'only the equalities are fixed; the split between the pairs is free to vary' },
    { prompt: 'What the equal counts are', answer: 'A fingerprint of pairing', group: 'rule', myth: true, why: 'the counts match because the letters only pair with one another' },
    { prompt: 'Human DNA', answer: '30 A, 30 T, 20 G, 20 C', group: 'shares', why: 'the weighing gave A at 30, and the rest have to match it' },
    { prompt: 'Cow DNA', answer: '29 A, 29 T, 21 G, 21 C', group: 'shares', why: 'G was given at 21, so C must be 21 and A and T share the rest' },
    { prompt: 'A bacterium', answer: '25 of each', group: 'shares', why: 'drawn at an even split, which satisfies both equalities at once' },
    { prompt: 'That virus, at 18 and 32', answer: '18 A, 18 T, 32 G, 32 C', group: 'shares', why: 'the same rule, a different split between the two pairs' },
    { prompt: 'The partner of A', answer: 'T, on the strand across', group: 'pairs', why: 'every A on one strand sits across from a T on the other' },
    { prompt: 'The partner of G', answer: 'C, on the strand across', group: 'pairs', why: 'every G sits across from a C' },
    { prompt: 'Writing the other strand', answer: 'Swap letters, then reverse', group: 'pairs', why: 'the two strands run in opposite directions, so the partner is read backwards' },
  ],
};

export const BOOK04_FAMILIES = {
  groups: [
    { id: 'carb', label: 'Carbohydrate', tone: 1, why: 'sugar rings chained together, and the kind of link chooses the shape' },
    { id: 'fat', label: 'Fat', tone: 3, why: 'glycerol with three fatty-acid tails, and how those tails are bent' },
    { id: 'prot', label: 'Protein', tone: 5, why: 'amino-acid beads on a chain, folded into a job' },
    { id: 'na', label: 'Nucleic acid', tone: 7, why: 'nucleotides on a backbone, letters in order' },
  ],
  items: [
    // Carbohydrate
    { name: 'Starch: coiled glucose', is: 'carb', why: 'alpha links tilt each ring against the last, so the chain coils' },
    { name: 'Cellulose: flat fibres', is: 'carb', myth: true, why: 'a carbohydrate is a carbohydrate whether or not your cutter fits it' },
    { name: 'Glycogen, branched', is: 'carb', myth: true, why: 'the beads are glucose; only the place it is stored is animal' },
    { name: 'Sucrose: two rings', is: 'carb', why: 'a glucose joined to a fructose through one oxygen, by a condensation' },
    // Fat
    { name: 'Ghee: straight tails', is: 'fat', why: 'a triglyceride whose tails have no double bond to bend them' },
    { name: 'Mustard oil: kinked', is: 'fat', why: 'a cis double bond locks about 30 degrees into each tail' },
    { name: 'An ester link', is: 'fat', why: 'one O-H from the carboxyl and one H from the hydroxyl left as a water' },
    { name: 'The moong seed fat', is: 'fat', why: 'a triglyceride, and its three waters are already spent' },
    { name: 'Straight tails, solid', is: 'fat', why: 'the Crowd from II.4: state follows stickiness, and here one bond sets it' },
    { name: 'Weak tugs, many atoms', is: 'fat', why: 'dispersion, weak per atom and many atoms long, is all a fat has to hold itself together' },
    // Protein
    { name: 'The white in milk', is: 'prot', why: 'chains of beads, held apart by the minus charges on their carboxyls' },
    { name: 'The cutter in saliva', is: 'prot', why: 'a protein does its job with its shape' },
    { name: 'The lens in your eye', is: 'prot', why: 'the stuff of the lens is protein, not sugar and not fat' },
    { name: 'A pocket for one fit', is: 'prot', why: 'Lock and Shape: a fit that can bend the piece' },
    { name: 'Boiled seed, unfolded', is: 'prot', why: "the Ledger's boiled seed: every cutter and machine tangled, same atoms" },
    { name: 'Live seed, folded', is: 'prot', why: "the Ledger's live seed column" },
    { name: 'Flame: none at all', is: 'prot', myth: true, why: "the Ledger's flame column, and it is the first real difference" },
    { name: 'Heat unfolds the fold', is: 'prot', why: 'the Crowd from II.4 again: the pulls are weak, so jiggle beats them' },
    { name: 'Plus and minus pair up', is: 'prot', why: 'they pull together low on the charge Hill, and that is what pins a fold' },
    { name: 'Nimbu acid, minus beads', is: 'prot', why: "Book III's acid takes a hydrogen back from the minus beads; the clumps that follow are paneer" },
    // Nucleic acid
    { name: 'RNA: message and tool', is: 'na', why: 'one strand, letters in order and a shape once folded: the Tape' },
    { name: 'A hairpin, arms and loop', is: 'na', why: 'the arms zipped and the letters between them looped out' },
    { name: 'DNA: two strands, 2 nm', is: 'na', why: 'one big base and one small in every position, whatever the order' },
    { name: 'ATP: one nucleotide', is: 'na', myth: true, why: 'a nucleotide, so a unit of the chain and not a fuel on its own' },
    { name: 'Nucleotides, weighed', is: 'na', why: 'the same balance that settled the laws of proportion reads a genome' },
  ],
};