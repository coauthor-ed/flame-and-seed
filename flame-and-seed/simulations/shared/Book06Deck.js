// Arcade decks for Book 06 (The Tape). Plain data only: a deck holds what the
// lessons already taught and nothing more. Every `why` is the one line the why
// card shows after a mix-up, so write it as evidence, not as a restated answer.

export const EXPERIMENT_FINDINGS = {
  pairs: [
    {
      prompt: 'A shadow that said two chains',
      answer: 'Rosalind Franklin',
      group: 'shape',
      why: 'Photo 51 came out as an X, and the bars said two chains, not three',
    },
    {
      prompt: 'A model built from her bars',
      answer: 'Watson and Crick',
      group: 'shape',
      why: 'they put the pairing of IV.7 L02 inside the double helix her bars measured',
    },
    {
      prompt: 'A equals T and G equals C',
      answer: 'Erwin Chargaff',
      group: 'shape',
      why: 'he broke DNA from yeast, cow, human and bacteria into its four nucleotides and weighed them',
    },
    {
      prompt: 'Something passed from dead to live',
      answer: 'Fred Griffith',
      group: 'instructions',
      why: '1928: the mixture killed the mouse, and what grew from its blood was smooth',
    },
    {
      prompt: 'Phosphorus went in, not sulphur',
      answer: 'Hershey and Chase',
      group: 'instructions',
      why: 'after blending and spinning, the phosphorus glow was in the pellet, inside the bacteria',
    },
    {
      prompt: 'Cut DNA and it stopped working',
      answer: 'Oswald Avery',
      group: 'instructions',
      why: 'published 1944; the only thing that stopped it was an enzyme that cuts DNA',
      myth: true,
    },
  ],
};

export const CENTRAL_DOGMA = {
  sequences: [
    {
      title: 'The copyist at work, first to last',
      items: [
        'It lands at one gene',
        'A short stretch unzips',
        'One strand is read',
        'Pairing bases go in',
        'A single strand peels off',
      ],
      why: 'it unzips ahead and zips shut behind, and lets go at the gene\'s end',
    },
    {
      title: 'The master book and its copies',
      items: [
        'The master stays chained',
        'One gene, ten copies',
        'Copies leave the nucleus',
        'The copies wear out',
        'The master is untouched',
      ],
      why: 'one book, many copies: that is what lets many workshops work at once',
    },
    {
      title: 'The chain from the recipe outwards',
      items: [
        'DNA: the recipe inside',
        'mRNA: one gene copied',
        'A chain of beads, on the floor',
      ],
      why: 'the copy carries the message out of the nucleus to where the beads are joined',
    },
  ],
};

export const BASE_PAIR_KEY = {
  groups: [
    { id: 'dna-at', label: 'DNA: A faces T', why: 'every A on one strand sits across from a T on the other' },
    { id: 'gc', label: 'G faces C', why: 'the same pair in DNA and in RNA: G with C, either way round' },
    { id: 'rna-au', label: 'RNA: A faces U', why: 'RNA has no thymine, so uracil stands across from A' },
  ],
  key: {
    ask: 'Is it on a DNA strand?',
    yes: { ask: 'Is the base A or T?', yes: 'dna-at', no: 'gc' },
    no: { ask: 'Is the base A or U?', yes: 'rna-au', no: 'gc' },
  },
  items: [
    {
      name: 'A on the DNA strand',
      is: 'dna-at',
      why: 'across from it sits a T: the pair runs both ways round',
    },
    {
      name: 'T on the DNA strand',
      is: 'dna-at',
      why: 'give one strand and you can write the other: swap A for T and read it back',
    },
    {
      name: 'G on the DNA strand',
      is: 'gc',
      why: 'three hydrogen bonds hold G across from C',
    },
    {
      name: 'C on the DNA strand',
      is: 'gc',
      why: 'the strong pair: G and C hold together in the helix',
    },
    {
      name: 'A on the RNA copy',
      is: 'rna-au',
      why: 'an RNA copy writes U across from A, not T: thymine is DNA only',
      myth: true,
    },
    {
      name: 'U on the RNA copy',
      is: 'rna-au',
      why: 'U is RNA\'s stand-in for thymine, so it pairs with A and with nothing else',
      myth: true,
    },
    {
      name: 'G on the RNA copy',
      is: 'gc',
      why: 'G and C pair the same way in both alphabets',
    },
    {
      name: 'C on the RNA copy',
      is: 'gc',
      why: 'the pairing does not change when the strand changes from DNA to RNA',
    },
  ],
};

export const CODE_MYTHS = {
  statements: [
    {
      text: 'A codon is one letter of the message.',
      truth: false,
      myth: true,
      why: 'a codon is three mRNA letters: three is the shortest word that gives more than twenty words',
    },
    {
      text: 'The ribosome reads the code itself, so it knows which bead each codon means.',
      truth: false,
      myth: true,
      why: 'it only checks that a tRNA anticodon pairs with the codon; the charging enzymes hold the code in their pockets',
    },
    {
      text: 'A third-letter change in a codon always changes the protein.',
      truth: false,
      myth: true,
      why: 'most beads have several codons that differ in the third letter, so many of those typos name the same bead',
    },
    {
      text: 'Every mutation changes the protein it sits in.',
      truth: false,
      myth: true,
      why: 'a silent change names the same bead, and only about one mutation in four is silent',
    },
    {
      text: 'Sickled cells break because the blood gives up its oxygen.',
      truth: false,
      myth: true,
      why: 'in oxygen-rich blood nothing seems wrong; in low oxygen a pocket opens that the patch fits, the copies stack into rods, and then the stiff cells jam and break',
    },
    {
      text: 'AUG is the start codon, and it names methionine.',
      truth: true,
      why: 'it says begin here, and the first bead is methionine',
    },
    {
      text: 'The peptide bond that joins every protein is made by RNA, not by a protein.',
      truth: true,
      why: 'the joining is done by the large subunit\'s own RNA',
    },
    {
      text: 'GAG to GUG puts an oily bead on haemoglobin, and the cells sickle in low oxygen.',
      truth: true,
      why: 'in low oxygen the new patch fits a pocket on the next copy, the copies stack into stiff rods, and the cell bends into a crescent',
    },
    {
      text: 'A tRNA is charged by an enzyme with two pockets, and it pays a coin to do it.',
      truth: true,
      why: 'only when both pockets are in place is the bead joined to the hook, paying an ATP',
    },
    {
      text: 'Nearly all living things use the same codon table.',
      truth: true,
      why: 'AUG means methionine in a moong, a bacterium, a bee and Kabir',
    },
  ],
};

export const SPLICING_TERMS = {
  pairs: [
    {
      prompt: 'Intron',
      answer: 'Copied, then cut out and thrown away',
      group: 'gene',
      why: 'they sit between the pieces that spell recipe, and are often far longer than the exons',
      myth: true,
    },
    {
      prompt: 'Exon',
      answer: 'A piece that spells recipe, and is kept',
      group: 'gene',
      why: 'expressed: it stays in the message that leaves the nucleus',
      myth: true,
    },
    {
      prompt: 'Splicing',
      answer: 'Cut the introns out, join the exons',
      group: 'edit',
      why: 'the joins must land exactly, because a join off by one letter is a frameshift',
    },
    {
      prompt: 'The splice machine',
      answer: 'RNAs and proteins: scissors and glue',
      group: 'edit',
      why: 'it reads the short sequences at each intron\'s ends, loops the intron out as a lasso, cuts and joins',
    },
    {
      prompt: 'GU at the front, AG at the back',
      answer: 'The marks that say where an intron ends',
      group: 'edit',
      why: 'plus one more mark further inside that the sim does not draw',
    },
    {
      prompt: 'The cap',
      answer: 'A modified nucleotide on the front end',
      group: 'ends',
      why: 'the ribosome reads it as a real message: start here',
    },
    {
      prompt: 'The tail',
      answer: 'A couple of hundred As on the back end',
      group: 'ends',
      why: 'it protects the message from being cut too soon and sets how long it lives',
    },
    {
      prompt: 'A join off by one letter',
      answer: 'A frameshift',
      group: 'trouble',
      why: 'the reader still reads in threes, so every codon after the join is read in the wrong frame',
    },
  ],
};

export const SWITCH_PARTS = {
  groups: [
    { id: 'off', label: 'Turns the gene OFF', why: 'the copyist is blocked, or cannot land' },
    { id: 'on', label: 'Turns the gene ON', why: 'the copyist is let past, or helped to land' },
    { id: 'which', label: 'Decides if it can be switched', why: 'chromatin is loose or tight before any switch is read' },
  ],
  items: [
    {
      name: 'A repressor grips the site',
      is: 'off',
      why: 'the copyist can land but cannot move forward: the road is blocked',
    },
    {
      name: 'A factor that hinders',
      is: 'off',
      why: 'by its shape it stops the copyist landing on the promoter',
    },
    {
      name: 'The repressor straightens',
      is: 'off',
      why: 'it grips the site again and the gene goes quiet',
    },
    {
      name: 'Allolactose in pocket two',
      is: 'on',
      why: 'the fit bends the fold, and the bent repressor no longer fits the DNA',
      myth: true,
    },
    {
      name: 'A factor that helps grip',
      is: 'on',
      why: 'it makes the copyist land far more easily at the promoter',
    },
    {
      name: 'The helper, bent by a signal',
      is: 'on',
      why: 'when glucose is scarce the messenger rises, bends the helper, and the gene runs hard',
    },
    {
      name: 'An enhancer, reached by looping',
      is: 'on',
      why: 'a factor bound thousands of letters away touches the copyist at the promoter',
    },
    {
      name: 'Chromatin wound tight',
      is: 'which',
      why: 'a region wound tight is unreadable whatever factors are around',
      myth: true,
    },
    {
      name: 'Chromatin left loose',
      is: 'which',
      why: 'the region must be loose before any switch on it can do anything',
    },
  ],
};

export const BOOK06_ORDER = {
  sequences: [
    {
      title: 'Master book to message, first to last',
      items: [
        'It lands at one gene',
        'A short stretch unzips',
        'One strand is read',
        'Pairing bases go in',
        'A single strand peels off',
        'The master zips shut',
      ],
      why: 'transcription: read one strand, write the copy by pairing, and the master is untouched',
    },
    {
      title: 'Editing the copy, first to last',
      items: [
        'A cap on the front end',
        'Introns cut out as lassos',
        'Exons joined letter for letter',
        'A tail of As on the back',
        'Only now does it leave',
      ],
      why: 'capped, then spliced, then tailed, and only then does the message go out',
    },
    {
      title: 'Reading at the ribosome, in threes',
      items: [
        'The small subunit finds AUG',
        'A tRNA anticodon pairs',
        'The bead joins the chain',
        'The ribosome shifts along',
        'A stop: the chain is freed',
      ],
      why: 'it checks the pairing, joins the beads, shifts, and lets go when no tRNA fits',
    },
    {
      title: 'The lactose switch, first to last',
      items: [
        'A little lactose is reshaped',
        'Allolactose fits the pocket',
        'The repressor bends off the DNA',
        'The copyist moves forward',
        'The cutters are made',
      ],
      why: 'the signal unbends the repressor, so the copyist can move at last',
    },
    {
      title: 'On the Hill, first to last',
      items: [
        'The heavy marble sits high',
        'It is let go and falls',
        'Height turns into speed',
        'The thread passes it on',
        'The light marble climbs',
      ],
      why: 'add the climb, the speed and the warmth and you get exactly the fall',
    },
    {
      title: 'Ghee off the tawa, first to last',
      items: [
        'Cold ghee: jiggle in place',
        'The tawa sets it going',
        'Jiggle beats stickiness',
        'A clear golden puddle',
        'A cool draught takes it',
      ],
      why: 'the state of a thing is a contest between jiggle and stickiness',
    },
    {
      title: 'Scoring the Tug-of-War, first to last',
      items: [
        'In H2 the atoms pull equally',
        'The pair is split, one each',
        'Oxygen takes both pairs',
        'Hydrogen ends at plus 1',
        'Oxygen ends at minus 2',
      ],
      why: 'a score going up is oxidation, a score going down is reduction, and no ion ever forms',
    },
  ],
};