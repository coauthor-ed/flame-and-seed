/**
 * MissingCardsStoryData - all six act cutscenes (a1-in .. a3-out) plus fin-out
 * for The Missing Cards (L01-05-06, Book I finale).
 *
 * Pure data + fill/pace helpers; ASCII-only, zero hex, no sister-game imports.
 * Ajji panels strictly specify verified cutout pairs in (body, head) order from
 * courses/flame-and-seed/story/cast/cutouts/.
 * Kabir panels specify approved KabirRig poses and KABIR_EXPRESSIONS.
 *
 * Line ids (mc-<cut>-<n>) are stable for narration / audio keying.
 * Pace rule: max(2.5, 0.35 * wordCount) + hold.
 */

export const FILLS = {
  N: 6,
  H: 12,
  O: 6,
  uMass: 68,
  uMetal: 'metal',
  uOxide: 'X2O3',
  testsTotal: 14,
};

const cap = (id, text, o = {}) => ({
  id,
  kind: 'cap',
  who: null,
  text,
  hold: o.hold || 0,
  kabir: o.kabir || null,
  ajji: o.ajji || null,
});

const kabir = (id, pose, expr, text, o = {}) => ({
  id,
  kind: 'say',
  who: 'kabir',
  pose,
  expr,
  prop: o.prop || null,
  face: o.face || 1,
  text,
  hold: o.hold || 0,
  ajji: o.ajji || null,
});

// Strictly (body, head) cutout pair order, verified against story/cast/cutouts/.
const ajji = (id, body, head, text, o = {}) => ({
  id,
  kind: 'say',
  who: 'ajji',
  body,
  head,
  text,
  hold: o.hold || 0,
  kabir: o.kabir || null,
});

const cut = (o) => ({ ...o, panels: o.lines });

export const STORY = {
  'a1-in': cut({
    id: 'a1-in',
    title: 'Nine missing cards',
    clock: 'Rainy evening',
    bg: 'kitch-rain',
    level: 1,
    side: 'in',
    lines: [
      cap(
        'mc-a1-in-1',
        'Rainy evening after the duel. The card tin stayed open on the loft stairs.',
        { hold: 0.4, kabir: { pose: 'watch', expr: 'worried', face: 1 } }
      ),
      kabir(
        'mc-a1-in-2',
        'holdUp',
        'gasp',
        'Nine cards are gone! The mouse chewed them into a nest!',
        { hold: 0.4, prop: 'torn-corner', ajji: { body: 'ajji-arms-folded', head: 'ajji-head-firm' } }
      ),
      kabir(
        'mc-a1-in-3',
        'point',
        'cheer',
        'It is only paper. I will rewrite them from memory.',
        { hold: 0.4, ajji: { body: 'ajji-arms-folded', head: 'ajji-head-firm' } }
      ),
      ajji(
        'mc-a1-in-4',
        'ajji-arms-folded',
        'ajji-head-firm',
        'A card is a promise. Every number was proved by a test. Prove yours, and I will stamp it.',
        { hold: 0.8, kabir: { pose: 'stand', expr: 'determined', face: 1 } }
      ),
    ],
  }),

  'a1-out': cut({
    id: 'a1-out',
    title: 'Two gases, nothing lost',
    clock: 'Evening',
    bg: 'kitch-bowl',
    level: 1,
    side: 'out',
    lines: [
      kabir(
        'mc-a1-out-1',
        'holdUp',
        'delighted',
        'POP for hydrogen, bright glow for oxygen! Water is two elements.',
        { hold: 0.4, prop: 'cards-ho', ajji: { body: 'ajji-point-explain', head: 'ajji-head-amused' } }
      ),
      ajji(
        'mc-a1-out-2',
        'ajji-point-explain',
        'ajji-head-amused',
        'Water in: {N} molecules. {H} hydrogen, {O} oxygen, zero lost. Two cards stamped.',
        { hold: 0.5, kabir: { pose: 'watch', expr: 'delighted', face: 1 } }
      ),
      kabir(
        'mc-a1-out-3',
        'watch',
        'determined',
        'Seven gaps left. There is another trail by the stove.',
        { hold: 0.6, ajji: { body: 'ajji-point-explain', head: 'ajji-head-amused' } }
      ),
    ],
  }),

  'a2-in': cut({
    id: 'a2-in',
    title: 'Colour on the wire',
    clock: 'Dusk',
    bg: 'stove-low',
    level: 2,
    side: 'in',
    lines: [
      cap(
        'mc-a2-in-1',
        'Four chewed scraps wait by the gas stove, each with a stripe of colour.',
        { hold: 0.4, kabir: { pose: 'watch', expr: 'neutral', face: 1 } }
      ),
      kabir(
        'mc-a2-in-2',
        'point',
        'determined',
        'Salt, chalk, old wire -- I will dip them straight into the flame.',
        { hold: 0.4, ajji: { body: 'ajji-stand-watch', head: 'ajji-head-over-specs' } }
      ),
      ajji(
        'mc-a2-in-3',
        'ajji-stand-watch',
        'ajji-head-over-specs',
        'I handle the flame. And wash your wire first -- finger salt hides everything.',
        { hold: 0.7, kabir: { pose: 'stand', expr: 'determined', face: 1 } }
      ),
    ],
  }),

  'a2-out': cut({
    id: 'a2-out',
    title: "Every atom's signature",
    clock: 'Night',
    bg: 'stove-low',
    level: 2,
    side: 'out',
    lines: [
      kabir(
        'mc-a2-out-1',
        'cheer',
        'delighted',
        'Yellow, lilac, brick red, blue-green -- four colours from the exact same blue flame!',
        { hold: 0.4, ajji: { body: 'ajji-hold-up-lens', head: 'ajji-head-explaining' } }
      ),
      ajji(
        'mc-a2-out-2',
        'ajji-hold-up-lens',
        'ajji-head-explaining',
        "Each atom's electrons fall down its own fixed ledges. Six cards stamped now.",
        { hold: 0.5, kabir: { pose: 'watch', expr: 'delighted', face: 1 } }
      ),
      kabir(
        'mc-a2-out-3',
        'point',
        'determined',
        'Three gaps left. Up to the loft!',
        { hold: 0.6, ajji: { body: 'ajji-hold-up-lens', head: 'ajji-head-explaining' } }
      ),
    ],
  }),

  'a3-in': cut({
    id: 'a3-in',
    title: "The mouse's nest",
    clock: 'Late night',
    bg: 'loft-nest',
    level: 3,
    side: 'in',
    lines: [
      cap(
        'mc-a3-in-1',
        'In the warm loft, the mouse sits beside two last cards and one blank gap.',
        { hold: 0.4, kabir: { pose: 'kneel', expr: 'neutral', face: 1 } }
      ),
      kabir(
        'mc-a3-in-2',
        'kneel',
        'cheer',
        'Tellurium and iodine! Easy -- I will line them up from lightest to heaviest.',
        { hold: 0.4, ajji: { body: 'ajji-stand-watch', head: 'ajji-head-amused' } }
      ),
      ajji(
        'mc-a3-in-3',
        'ajji-stand-watch',
        'ajji-head-amused',
        'Try weight if you like. Watch what their families say.',
        { hold: 0.7, kabir: { pose: 'watch', expr: 'determined', face: 1 } }
      ),
    ],
  }),

  'a3-out': cut({
    id: 'a3-out',
    title: 'Measure again',
    clock: 'Late night',
    bg: 'loft-lamp',
    level: 3,
    side: 'out',
    lines: [
      kabir(
        'mc-a3-out-1',
        'watch',
        'gasp',
        'It melted on Ajji\'s warm spoon at 29.76 C -- a liquid metal!',
        { hold: 0.4, ajji: { body: 'ajji-point-explain', head: 'ajji-head-amused', prop: 'warm-spoon' } }
      ),
      ajji(
        'mc-a3-out-2',
        'ajji-point-explain',
        'ajji-head-amused',
        "In 1875 the discoverer first measured gallium's density as 4.7. Mendeleev wrote from his table: measure again. A purer sample gave 5.91.",
        { hold: 0.6, kabir: { pose: 'watch', expr: 'delighted', face: 1 } }
      ),
      kabir(
        'mc-a3-out-3',
        'write',
        'delighted',
        'Predicted about 68 and 5.9. Measured 69.72 and 5.91. Even an empty square was a test.',
        { hold: 0.8, prop: 'write-card', ajji: { body: 'ajji-point-explain', head: 'ajji-head-amused' } }
      ),
    ],
  }),

  'fin-out': cut({
    id: 'fin-out',
    title: 'Next: what they do',
    clock: 'Morning',
    bg: 'kitch-morn',
    level: 4,
    side: 'out',
    lines: [
      cap(
        'mc-fin-out-1',
        'Morning sun. The rain has stopped. The mouse has its own newspaper box by the cold stove.',
        { hold: 0.5, kabir: { pose: 'watch', expr: 'delighted', face: 1 } }
      ),
      kabir(
        'mc-fin-out-2',
        'write',
        'delighted',
        'Every card is back, and every single one is stamped TESTED. I even wrote my own card.',
        { hold: 0.5, prop: 'write-card', ajji: { body: 'ajji-chair', head: 'ajji-head-explaining' } }
      ),
      ajji(
        'mc-fin-out-3',
        'ajji-chair',
        'ajji-head-explaining',
        'Look down each column. Same column, same outer electrons. Now -- what do they do with them?',
        { hold: 0.9, kabir: { pose: 'watch', expr: 'delighted', face: 1 } }
      ),
    ],
  }),
};

export const STORY_ORDER = [
  'a1-in', 'a1-out',
  'a2-in', 'a2-out',
  'a3-in', 'a3-out',
  'fin-in', 'fin-out',
];

export const STORY_CHIP = {
  'a1-in': 'Act 1 in',
  'a1-out': 'Act 1 out',
  'a2-in': 'Act 2 in',
  'a2-out': 'Act 2 out',
  'a3-in': 'Act 3 in',
  'a3-out': 'Act 3 out',
  'fin-in': 'Finale in',
  'fin-out': 'Finale out',
};

/** Cut id for act (1..3, or 4 for Finale) and side ('in' | 'out'). */
export function cutFor(act, side) {
  return act >= 4 ? 'fin-' + side : 'a' + act + '-' + side;
}

/** Replace {N}, {H}, {O}, {uMass}, {uMetal}, {uOxide}, {testsTotal} with run fills or fallbacks. */
export function fillLine(text, fills = {}) {
  if (!text) return text || '';
  return String(text).replace(/\{([A-Za-z0-9_]+)\}/g, (m, k) => {
    if (fills && fills[k] != null) return String(fills[k]);
    if (FILLS[k] != null) return String(FILLS[k]);
    return m;
  });
}

/** Seconds a line stays on screen: max(2.5, 0.35 * words) + hold. */
export function lineDur(line, fills = {}) {
  if (!line) return 2.5;
  const txt = fillLine(line.text || '', fills).trim();
  const words = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
  return Math.max(2.5, 0.35 * words) + (line.hold || 0);
}

/** Unique Ajji cutout basenames referenced across STORY (for preload & verification). */
export function allCutouts() {
  const set = new Set();
  for (const c of Object.values(STORY)) {
    for (const ln of c.lines) {
      if (ln.body) set.add(ln.body);
      if (ln.head) set.add(ln.head);
      if (ln.ajji?.body) set.add(ln.ajji.body);
      if (ln.ajji?.head) set.add(ln.ajji.head);
    }
  }
  return [...set];
}
