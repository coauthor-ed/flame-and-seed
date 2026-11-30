// Arcade decks for Book 09 (the Epilogue - The Answer). Plain data only: a deck holds
// what the whole course already taught and nothing more. Every `why` is the one line
// the why card shows after a mix-up, so write it as evidence, not a restated answer.

export const COURSE_TERMS = {
  pairs: [
    {
      prompt: 'The Hill',
      answer: 'stored energy, and downhill',
      group: 'energy',
      why: 'the heavy marble on the stairs fell, and the height it lost is exactly what it had stored',
    },
    {
      prompt: 'The Tug-of-War',
      answer: 'who wins the shared electrons',
      group: 'electrons',
      why: 'eleven protons against seventeen: chlorine holds the shared pair lower, so sodium gives its outer electron up',
    },
    {
      prompt: 'The Crowd',
      answer: 'jiggle against stickiness',
      group: 'matter',
      why: 'ghee loses the contest at about 35 degrees and cooking oil never does on the same jiggle, because bent chains cannot lie flat',
    },
    {
      prompt: 'Lock and Shape',
      answer: 'what fits, and what a fold does',
      group: 'shape',
      why: 'the boiled seed has every peptide bond intact and no fold left, and it does nothing',
    },
    {
      prompt: 'The Tape',
      answer: 'letters copied and passed on',
      group: 'letters',
      why: 'the seventy-six-letter strand folds into the clover leaf every time, because that is where its pairs are',
    },
    {
      prompt: 'The Ledger',
      answer: 'Flame, Live seed, Boiled seed',
      group: 'notebook',
      why: 'lines are never erased, only crossed out later when something better replaces them',
    },
  ],
};

export const COURSE_MYTHS = {
  statements: [
    // Kabir's four, in his own words and in the order he says them across the course.
    {
      text: 'A flame eats, breathes, grows, moves, makes baby flames and dies, so a flame is alive.',
      truth: false,
      myth: true,
      why: 'the mule fails the list and is a living animal; the list is what a closed loop does when it runs',
    },
    {
      text: 'Hydrogen burning is not oxidation, since a shared pair is not taken.',
      truth: false,
      myth: true,
      why: 'oxidation is losing electrons, and hydrogen gives its own up to the oxygen it was sharing with',
    },
    {
      text: 'Breaking a bond gives energy out: that is the heat of a fire.',
      truth: false,
      myth: true,
      why: 'breaking any bond costs, every time; the heat out is what the bonds the reaction makes are worth',
    },
    {
      text: 'Nimbu at pH 2.4 and vinegar at pH 2.8 are almost equally strong.',
      truth: false,
      myth: true,
      why: 'four tenths of a pH step is about two and a half times: every step is ten times',
    },
    // The rest of the beliefs the course spent nine Books closing.
    {
      text: 'Entropy is how messy a thing is, so an untidy room has more of it than a tidy one.',
      truth: false,
      myth: true,
      why: 'entropy counts the number of ways to arrange it, and a spread-out jug has enormously more ways than a gathered one',
    },
    {
      text: 'A catalyst pushes a reaction past the point where it would stop.',
      truth: false,
      myth: true,
      why: 'the products sit exactly as low after a catalyst as before it; it changes how fast, never how far',
    },
    {
      text: 'Free energy is only the Hill again under another name, for height and speed.',
      truth: false,
      myth: true,
      why: 'from Book III the Hill also counts spreading out: heat given out plus ways gained',
    },
    // The sentences the course ends on, all of which are true.
    {
      text: 'Nobody runs a cell: random bumps and shape decide what sticks.',
      truth: true,
      why: 'a cell is a bubble of the same wall with different chemistry inside, and no room runs the cell',
    },
    {
      text: 'One gene can give several different working proteins.',
      truth: true,
      why: 'the seams between the pieces can be cut differently, so one recipe can come out as more than one fold',
    },
    {
      text: 'A cell burns sugar just as a flame would, only in small steps.',
      truth: true,
      why: 'the steps catch the energy as coins instead of losing it as heat, and the coins pay for building and copying',
    },
    {
      text: 'The tape builds machines that catch the energy to copy the tape.',
      truth: true,
      why: 'every Ledger line was one arrow of the loop, and all of them are joined only in the running seed',
    },
    {
      text: 'The loop settles seven cards; four stay open, like the virus.',
      truth: true,
      why: 'a virus borrows its wall, its fire and its machines; the mule\'s line does not continue; the dry seed is paused, not missing',
    },
  ],
};