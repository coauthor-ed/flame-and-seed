// Arcade decks for Book 00 (the Prologue - The Question). Plain data only: a deck
// holds what the lessons already taught and nothing more. Every `why` is the one
// line the why card shows after a mix-up, so write it as evidence, not as a
// restated answer.

export const LENS_LADDER = {
  sequences: [
    {
      title: 'The ladder, rung by rung: biggest to smallest',
      items: [
        '1 metre - Kabir',
        '10 centimetres - your hand',
        '1 centimetre - a moong seed',
        '1 millimetre - the root tip',
        'A tenth of a mm - a root hair',
      ],
      why: 'each rung is one real factor of ten smaller than the rung above it',
    },
    {
      title: 'What each step multiplies, least to most',
      items: [
        'Two steps: a hundred times',
        'Three steps: a thousand times',
        'Six steps: a million times',
      ],
      why: 'one step is a factor of ten, so every extra step multiplies it by ten again',
    },
    {
      title: 'The things on the ladder: biggest to smallest',
      items: [
        'The verandah',
        'Kabir',
        'Your hand',
        'The sprouting moong seed',
        'A root hair on the seed',
      ],
      why: 'the verandah is metres wide, a root hair is a fraction of a millimetre thick',
    },
  ],
};

// "Break Kabir's rule" (L00-01-04 a02). Kabir posts a rule made from the seven signs;
// a card BREAKS the rule when the rule gets it wrong (it calls a living thing not alive,
// or a thing that is not alive, alive) and AGREES when the rule gets it right.
// Every line is the one sentence the why card shows, in the lessons' own words
// (L00-01-01 s04 and s05, L00-01-02 s07). Only pairs the lessons support are listed:
// a card not named under a rule never falls while that rule is up. The virus is left
// out on purpose: the course keeps it open, so no rule can be right or wrong about it.
export const BREAK_THE_RULE = {
  cards: [
    { id: 'flame', name: 'candle flame' },
    { id: 'seed', name: 'moong seed' },
    { id: 'mule', name: 'mule' },
    { id: 'salt', name: 'salt crystal' },
    { id: 'dahi', name: 'dahi' },
    { id: 'robot', name: 'robot vacuum' },
    { id: 'cloud', name: 'monsoon cloud' },
  ],
  rules: [
    {
      id: 'grows', label: 'GROWS',
      breaks: {
        flame: 'The flame grows when Ajji adds oil. It is not alive.',
        salt: 'The salt crystal grows in the brine. It is not alive.',
        cloud: 'A monsoon cloud grows. It is not alive.',
        seed: 'The dry seed in the dabba does not grow. It is alive: next week it will be a plant.',
      },
      agrees: {
        mule: 'A mule grows, and it is alive.',
        robot: 'A robot vacuum does not grow, and it is not alive.',
      },
    },
    {
      id: 'moves', label: 'MOVES',
      breaks: {
        flame: 'The flame moves: it leans in the wind. It is not alive.',
        robot: 'A robot vacuum moves across the floor. It is not alive.',
        cloud: 'A monsoon cloud moves across the sky. It is not alive.',
        seed: 'The dry seed in the dabba does not move. It is alive.',
        dahi: 'Dahi does not move. It is alive: a spoon of it starts the next pot.',
      },
      agrees: {
        mule: 'A mule moves, and it is alive.',
        salt: 'A salt crystal does not move, and it is not alive.',
      },
    },
    {
      id: 'responds', label: 'RESPONDS',
      breaks: {
        flame: 'The flame responds: it flinches from the wind. It is not alive.',
        robot: 'A robot vacuum responds: it turns when it meets a wall. It is not alive.',
        seed: 'The dry seed in the dabba does not respond to anything. It is alive.',
      },
      agrees: {
        mule: 'A mule responds, and it is alive.',
        salt: 'A salt crystal does not respond, and it is not alive.',
      },
    },
    {
      id: 'grows-reproduces', label: 'GROWS and REPRODUCES',
      breaks: {
        flame: 'The flame grows, and it lights other flames. It is not alive.',
        seed: 'In the dabba the dry seed does neither. It is alive.',
        mule: 'A mule grows but cannot have babies. Nobody says the mule is not alive.',
      },
      agrees: {
        dahi: 'Dahi grows, and a spoon of it makes a new pot. It is alive.',
        robot: 'A robot vacuum does neither, and it is not alive.',
      },
    },
    {
      id: 'moves-responds', label: 'MOVES and RESPONDS',
      breaks: {
        flame: 'The flame moves, and it flinches from the wind. It is not alive.',
        robot: 'A robot vacuum moves, and it turns at a wall. It is not alive.',
        seed: 'In the dabba the dry seed does neither. It is alive.',
        dahi: 'Dahi does not move. It is alive.',
      },
      agrees: {
        mule: 'A mule moves and responds, and it is alive.',
        salt: 'A salt crystal does neither, and it is not alive.',
      },
    },
    {
      id: 'all-seven', label: 'shows ALL SEVEN signs',
      // the last rule always falls to the two cards the course is about
      must: ['flame', 'seed'],
      breaks: {
        flame: 'The flame passes every line of the list. It is not alive.',
        seed: 'The dry seed in the dabba does none of the seven. It is alive.',
        mule: 'A mule fails "reproduces". It is alive.',
        dahi: 'Dahi does not move, so it fails the list. It is alive.',
      },
      agrees: {
        salt: 'A salt crystal does not show all seven, and it is not alive.',
        robot: 'A robot vacuum does not show all seven, and it is not alive.',
        cloud: 'A monsoon cloud does not show all seven, and it is not alive.',
      },
    },
  ],
};
