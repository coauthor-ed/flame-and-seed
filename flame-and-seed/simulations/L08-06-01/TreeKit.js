/**
 * TreeKit - the shared model and the card art for L08-06-01 (a map of
 * descent). One kit for three scenes: the observe board (BuildTheTreeScene),
 * the explain board (-labelled) and the habitat what-if (-preview-habitat).
 * Not a scene: no class export, no StoryScene subclass.
 *
 * What the lesson owns. The features on the cards are exactly the ones the
 * Lens line names - fur, feathers, scales, backbone, four limbs, milk, eggs,
 * flowers, seeds - and nothing the lesson has not introduced. A card is
 * placed in a group; a group is a list of features; a card CONFLICTS with a
 * group when the group asks for a feature the card does not carry. That one
 * rule is the whole scene: nesting the groups properly is what drives the
 * conflict count to zero, and the trick cards are the ones that punish
 * sorting by looks.
 *
 * Accuracy notes (logged in GENERATION-LOG.md as well):
 *   - The platypus is filed with the mammals, not with the egg-layers. It has
 *     fur and milk; the eggs are the older feature it kept. Its leftover tag
 *     is 'eggs', so the odd one out is on the card, not in the bin.
 *   - The cactus is filed with the flowering plants. It is drawn spiny and
 *     looks like a fern beside it, but a cactus does flower and does set
 *     seed, so it takes the hibiscus's box. The slide's "place the cactus"
 *     is exactly the trap.
 *   - The snake keeps scales but has no four limbs, so it sits in the scaled
 *     box with the lizard, not in a "reptile" box with limbs.
 *   - Groups are the lesson's recipe, not a modern phylogeny: no taxon below
 *     the level the slide names is drawn, and nothing is placed by DNA (that
 *     is the next lesson's scene).
 *
 * Numbers, all the scene's own: 8 animal cards and 4 plant cards; three
 * levels of nesting for animals (backbone, then four limbs, then
 * fur/feathers/scales) and two for plants (flowers, then seeds); the
 * binomials on the explain board are the three the slide names.
 */
import {
  W, H, rr, ellipse, blob, font, pill,
  mix, lighten, darken, alpha, mulberry32, outBack,
} from '../shared/StoryKit.js';

// -- The features ----------------------------------------------------------------

/** Every feature a card can carry, in the order the slide names them. */
export const FEATURES = ['backbone', 'fourLimbs', 'fur', 'feathers', 'scales', 'milk', 'eggs', 'flowers', 'seeds',
  'noBackbone', 'noSeeds'];

/** Short tags for the chips on a card. Never a sentence. */
export const FEAT_TAG = {
  backbone: 'backbone', fourLimbs: '4 limbs', fur: 'fur', feathers: 'feathers',
  scales: 'scales', milk: 'milk', eggs: 'eggs', flowers: 'flowers', seeds: 'seeds',
  noBackbone: 'no backbone', noSeeds: 'no seeds',
};

/**
 * A feature's colour, so the same feature is the same colour on every card in
 * all three scenes. series-6 and series-8 are left out on purpose: they are
 * red and orange, which in this course mean a conflict, and a feature tag in
 * that colour would read as an error. The last three are lightened tones of
 * the first three, so the nine stay apart at tag size.
 */
const FEAT_KEY = ['s1', 's2', 's3', 's4', 's5', 's7', 's2', 's4', 's5'];
export function featCol(c, f) {
  const i = FEATURES.indexOf(f);
  const k = FEAT_KEY[i];
  if (k) return c[k];
  return lighten(c.s3, 0.45);
}

// -- The cards --------------------------------------------------------------------

/**
 * The eight animal cards. feats is the whole truth about the card: nothing is
 * inferred, so a card that is filed wrongly conflicts with every feature the
 * box asks for that it does not have.
 */
export const ANIMALS = [
  { key: 'lion', name: 'lion', kind: 'animal', feats: ['backbone', 'fourLimbs', 'fur', 'milk'] },
  { key: 'bat', name: 'bat', kind: 'animal', feats: ['backbone', 'fourLimbs', 'fur', 'milk'], trick: 'flies' },
  { key: 'whale', name: 'whale', kind: 'animal', feats: ['backbone', 'fourLimbs', 'fur', 'milk'], trick: 'swims' },
  { key: 'platypus', name: 'platypus', kind: 'animal', feats: ['backbone', 'fourLimbs', 'fur', 'milk', 'eggs'], trick: 'eggs' },
  { key: 'sparrow', name: 'sparrow', kind: 'animal', feats: ['backbone', 'fourLimbs', 'feathers', 'eggs'] },
  { key: 'trout', name: 'trout', kind: 'animal', feats: ['backbone', 'scales', 'eggs'] },
  { key: 'lizard', name: 'lizard', kind: 'animal', feats: ['backbone', 'fourLimbs', 'scales', 'eggs'] },
  { key: 'snake', name: 'snake', kind: 'animal', feats: ['backbone', 'scales', 'eggs'] },
  { key: 'earthworm', name: 'earthworm', kind: 'animal', feats: ['noBackbone'] },
];

/** The four plant cards, on the slide's own three-way split. */
export const PLANTS = [
  { key: 'hibiscus', name: 'hibiscus', kind: 'plant', feats: ['flowers', 'seeds'] },
  { key: 'pine', name: 'pine', kind: 'plant', feats: ['seeds'] },
  { key: 'fern', name: 'fern', kind: 'plant', feats: ['noSeeds'] },
  { key: 'cactus', name: 'cactus', kind: 'plant', feats: ['flowers', 'seeds'], trick: 'spines' },
];

export const ALL_CARDS = [...ANIMALS, ...PLANTS];
export const CARD_BY_KEY = Object.fromEntries(ALL_CARDS.map((c) => [c.key, c]));

export const TRICK_KEYS = ['whale', 'bat', 'platypus', 'cactus'];
/** The one card this lesson needs a fish for: the habitat what-if files the
 *  whale among the fish, so there has to be a fish on the table. */
export const FISH_KEY = 'trout';

// -- The groups -------------------------------------------------------------------

/** The animal nesting, one entry per level of the slide's recipe. */
export const ANIMAL_LEVELS = [
  [
    { id: 'back', label: 'backbone', feats: ['backbone'] },
    { id: 'noback', label: 'no backbone', feats: [] },
  ],
  [
    { id: 'limbs', label: 'four limbs', feats: ['backbone', 'fourLimbs'] },
    { id: 'nolimbs', label: 'no four limbs', feats: ['backbone'] },
    // the earthworm is here from the first rung it can sit in: without this
    // box it scores -1 against every group and lands in none of them
    { id: 'none', label: 'no backbone', feats: ['noBackbone'] },
  ],
  [
    { id: 'mammal', label: 'mammal', feats: ['backbone', 'fourLimbs', 'fur', 'milk'] },
    { id: 'bird', label: 'bird', feats: ['backbone', 'fourLimbs', 'feathers'] },
    { id: 'scaled', label: 'scaled', feats: ['backbone', 'scales'] },
    { id: 'none', label: 'no backbone', feats: ['noBackbone'] },
  ],
];
export const ANIMAL_GROUPS = ANIMAL_LEVELS[ANIMAL_LEVELS.length - 1];

/** The plant nesting, on the slide's flowers / seeds / no seeds. */
export const PLANT_LEVELS = [
  [
    // a group that asks for nothing asks for nothing a card can be wrong about:
    // 'no flowers' is where the seed-bearing plants that do not flower wait. The
    // seedless plants get a box of their own, so the fern has somewhere to sit
    // from the first rung - and so the cactus's first guess has a box to miss.
    { id: 'hasflower', label: 'flowers', feats: ['flowers'] },
    { id: 'noflower', label: 'no flowers', feats: [] },
    { id: 'spore', label: 'no seeds', feats: ['noSeeds'] },
  ],
  [
    { id: 'flowerseed', label: 'flowers + seeds', feats: ['flowers', 'seeds'] },
    { id: 'conifer', label: 'seeds, no flowers', feats: ['seeds'] },
    { id: 'spore', label: 'no seeds', feats: ['noSeeds'] },
  ],
];
export const PLANT_GROUPS = PLANT_LEVELS[PLANT_LEVELS.length - 1];

export function groupsFor(kind) {
  return kind === 'plant' ? PLANT_GROUPS : ANIMAL_GROUPS;
}
/**
 * The group with this id, on the level asked for. The nesting gives the same
 * id a different box at different depths ('no backbone' is the whole first
 * rung for animals), so a lookup that skipped the level would answer from the
 * deepest rung and return null for every id the top rungs use.
 */
export function groupById(kind, id, level = null) {
  const levels = kind === 'plant' ? PLANT_LEVELS : ANIMAL_LEVELS;
  return (level == null ? groupsFor(kind) : levels[level]).find((g) => g.id === id) || null;
}

/** The features of a group that a card does not carry: its conflicts. */
export function conflictsOf(card, group) {
  if (!group) return [];
  return group.feats.filter((f) => !card.feats.includes(f));
}

/** The features a card carries that its box does not ask for. The platypus's
 *  'eggs' and the cactus's 'spines' live here, so the odd one out is on the
 *  card rather than a sentence anywhere. */
export function leftoverOf(card, group) {
  if (!group) return [];
  const skipped = card.trick === 'eggs' || card.trick === 'spines' ? [card.trick === 'eggs' ? 'eggs' : 'seeds'] : [];
  return card.feats.filter((f) => !group.feats.includes(f) && !skipped.includes(f));
}

/** How many card-features the current filing accounts for. The Lens card's
 *  "features explained" readout is this number. */
export function explainedCount(places) {
  let n = 0;
  for (const { card, group } of places) {
    if (!group) continue;
    n += group.feats.filter((f) => card.feats.includes(f)).length;
  }
  return n;
}

// -- The board ---------------------------------------------------------------------

const FLY = 0.55;                      // seconds for one card to fly to its box

/**
 * The board: the cards, where each one is filed, and the flight animation
 * between two boxes. reset(level) re-files every card by the current level's
 * own recipe, which is what "nest the groups" does. step(d) returns 'landed'
 * the frame the last card lands, so a scene can log a number or pop a chip.
 */
export class TreeBoard {
  constructor(kind = 'animal') {
    this.kind = kind;
    this.all = (kind === 'plant' ? PLANTS : ANIMALS).map((c) => c.key);
    this.level = 0;
    this.places = [];                  // { key, card, group, from, to, fly, arrived }
    /** Cards the lesson has not reached yet: the trick cards wait off the board
     *  until the beat that names them, so nothing is spoiled early. */
    this.hidden = new Set();
    this.reset(0);
  }

  /** The cards actually on the board right now. */
  get keys() { return this.all.filter((k) => !this.hidden.has(k)); }
  hide(keys) { for (const k of keys) this.hidden.add(k); this.rebuild(); }
  show(keys) { for (const k of keys) this.hidden.delete(k); this.rebuild(); }

  /** Re-file the visible cards by the current level's recipe, keeping where
   *  they already are when the level has not changed (so hiding a card does
   *  not throw away a hand-placed filing). */
  rebuild() {
    const gs = this.groups;
    const keep = new Map(this.places.map((p) => [p.key, p]));
    this.places = this.keys.map((k) => {
      const card = CARD_BY_KEY[k];
      const was = keep.get(k);
      const g = (was && this._valid(was.to, gs)) ? this._group(was.to) : this._bestFor(card, gs);
      return { key: k, card, group: g, from: null, to: g ? g.id : null, fly: 1, arrived: true, at: 0 };
    });
  }

  _valid(id, gs) { return gs.some((g) => g.id === id); }
  /** The group with this id on the level the board is on. */
  _group(id) { return groupById(this.kind, id, this.level); }

  get groups() { return (this.kind === 'plant' ? PLANT_LEVELS : ANIMAL_LEVELS)[this.level]; }
  get levelCount() { return (this.kind === 'plant' ? PLANT_LEVELS : ANIMAL_LEVELS).length; }
  get maxLevel() { return this.levelCount - 1; }

  /** File every card by the recipe of level `lv`, with no flight (a fresh board). */
  reset(lv = this.level) {
    this.level = Math.max(0, Math.min(this.maxLevel, lv));
    const gs = this.groups;
    this.places = this.keys.map((k) => {
      const card = CARD_BY_KEY[k];
      const g = this._bestFor(card, gs);
      return { key: k, card, group: g, from: null, to: g ? g.id : null, fly: 1, arrived: true, at: 0 };
    });
  }

  /** The one box a card is meant for at this level. A card that fits no box
   *  exactly still goes in its best box, so nothing is ever off the board. */
  _bestFor(card, gs) {
    let best = null, bestN = -1;
    for (const g of gs) {
      const n = g.feats.filter((f) => card.feats.includes(f)).length - conflictsOf(card, g).length;
      if (n > bestN) { bestN = n; best = g; }
    }
    return best;
  }

  /** Nest one level deeper: every card flies to the box the new level asks for. */
  nest() {
    if (this.level >= this.maxLevel) return false;
    const gs = (this.kind === 'plant' ? PLANT_LEVELS : ANIMAL_LEVELS)[this.level + 1];
    for (const p of this.places) {
      const g = this._bestFor(p.card, gs);
      p.from = p.to;
      p.group = g;
      p.to = g ? g.id : null;
      p.fly = 0;
      p.arrived = false;
    }
    this.level += 1;
    return true;
  }

  /**
   * File one card by hand, including a card that is still off the board: the
   * trick cards wait in the learner's hand until they are placed, so a wrong
   * box really does cost a conflict. Returns the number of conflicts.
   */
  place(key, groupId) {
    let p = this.places.find((q) => q.key === key);
    if (!p) {
      const card = CARD_BY_KEY[key];
      if (!card) return 0;
      p = { key, card, group: null, from: null, to: null, fly: 1, arrived: true, at: 0 };
      this.places.push(p);
    }
    if (p.to === groupId) return conflictsOf(p.card, p.group).length;
    p.from = p.to;
    p.group = this._group(groupId);
    p.to = groupId;
    p.fly = 0;
    p.arrived = false;
    return conflictsOf(p.card, p.group).length;
  }

  placeOf(key) { return this.places.find((p) => p.key === key) || null; }
  inGroup(groupId) { return this.places.filter((p) => p.to === groupId); }
  conflictsOf(key) {
    const p = this.placeOf(key);
    return p ? conflictsOf(p.card, p.group) : [];
  }
  get explained() { return explainedCount(this.places); }
  /** Cards that fit no box at this level. They are on the board but in no bin,
   *  so they must never be counted as filed, explained or clean. */
  get unfiled() { return this.places.filter((p) => !p.group).length; }
  /** True when every card is filed in a box and none of them conflicts. */
  get clean() {
    return this.places.length > 0 && this.unfiled === 0
      && this.places.every((p) => conflictsOf(p.card, p.group).length === 0);
  }
  /** Cards still in hand: the trick cards, until they are filed. */
  get held() { return this.places.filter((p) => TRICK_KEYS.includes(p.key)); }

  /** Put every card down at once, with no flight. A board set up for a beat
   *  has already been filed: only a filing or a nest the learner asks for
   *  should send cards moving, or the controls would be dead on arrival. */
  settle() {
    for (const p of this.places) { p.fly = 1; p.arrived = true; p.from = null; }
  }

  get busy() { return this.places.some((p) => !p.arrived); }

  step(d) {
    let landed = false;
    for (const p of this.places) {
      if (p.arrived) continue;
      p.fly = Math.min(1, p.fly + d / FLY);
      p.at += d;
      if (p.fly >= 1) { p.fly = 1; p.arrived = true; p.from = null; landed = true; }
    }
    return landed ? 'landed' : null;
  }
}

// -- Card art -----------------------------------------------------------------------

/** Big eyes, a mouth, and a blush: the house face, used on every creature. */
export function drawFace(ctx, c, x, y, r, col, mood, t, ph = 0) {
  const ink = darken(col, 0.75);
  const ex = r * 0.4;
  const er = Math.max(1.6, r * 0.2);
  const blink = Math.sin(t * 1.1 + ph * 2.7) > 0.965 ? 0.14 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y - r * 0.1, er, er * 1.2 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.28, y - r * 0.07, er * 0.5, er * 0.6 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.16, r * 0.32, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'cross') ctx.arc(x, y + r * 0.62, r * 0.3, 1.12 * Math.PI, 1.88 * Math.PI);
  else ctx.arc(x, y + r * 0.5, r * 0.26, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.6, r * 0.13);
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.72, y + r * 0.2, r * 0.14, r * 0.08);
    ctx.fillStyle = alpha(lighten(col, 0.35), 0.5);
    ctx.fill();
  }
}

/** Cushion + flat body + highlight, the three-part fill every shape in the
 *  course uses. Drawn as an explicit path so the headless legibility check
 *  never mistakes the cushion for a text container. */
function pad(ctx, x, y, rx, ry, col, rot = 0, k = 1) {
  ellipse(ctx, x, y + 3 * k, rx * 1.02, ry * 1.02, rot);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.34, rx * 0.3, ry * 0.2, rot - 0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
}

/** The eight animals, at unit size r, centred on (x, y). Six primitives each. */
export function drawAnimal(ctx, c, key, x, y, s, t, o = {}) {
  const col = o.col ?? c.s8;
  const r = 15 * s;
  ctx.save();
  ctx.translate(x, y);
  switch (key) {
    case 'lion': {
      pad(ctx, 0, 0, r * 0.95, r * 0.88, mix(c.s8, c.s2, 0.35));
      // mane
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.72);
        ctx.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.9, r * 0.24, 0, Math.PI * 2);
      }
      ctx.fillStyle = mix(c.s8, c.s2, 0.6);
      ctx.fill();
      drawFace(ctx, c, 0, r * 0.1, r * 0.62, mix(c.s8, c.s2, 0.35), 'happy', t);
      break;
    }
    case 'bat': {
      const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 4.4));
      for (const s2 of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s2 * r * 0.3, -r * 0.1);
        ctx.quadraticCurveTo(s2 * r * 1.5, -r * (0.5 + flap * 0.7), s2 * r * 1.35, r * 0.55);
        ctx.quadraticCurveTo(s2 * r * 0.85, r * 0.2, s2 * r * 0.3, r * 0.5);
        ctx.closePath();
        ctx.fillStyle = darken(col, 0.34);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.fill();
      }
      pad(ctx, 0, 0, r * 0.42, r * 0.56, c.s5);
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.5); ctx.lineTo(-r * 0.06, -r * 0.95); ctx.lineTo(r * 0.1, -r * 0.5);
      ctx.moveTo(r * 0.22, -r * 0.5); ctx.lineTo(r * 0.08, -r * 0.95); ctx.lineTo(-r * 0.1, -r * 0.5);
      ctx.fillStyle = col;
      ctx.fill();
      drawFace(ctx, c, 0, 0, r * 0.34, c.s5, 'happy', t);
      break;
    }
    case 'whale': {
      const col2 = mix(c.s1, c.s5, 0.3);
      pad(ctx, 0, r * 0.06, r * 1.25, r * 0.72, col2, 0.06);
      // tail fluke
      ctx.beginPath();
      ctx.moveTo(r * 1.0, r * 0.02);
      ctx.lineTo(r * 1.7, -r * 0.55);
      ctx.quadraticCurveTo(r * 1.5, 0, r * 1.72, r * 0.5);
      ctx.closePath();
      ctx.fillStyle = darken(col2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.98, -r * 0.02);
      ctx.lineTo(r * 1.6, -r * 0.58);
      ctx.quadraticCurveTo(r * 1.4, 0, r * 1.62, r * 0.42);
      ctx.closePath();
      ctx.fillStyle = col2;
      ctx.fill();
      // flipper, the hand the slide names
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 0.3);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.85, -r * 0.1, r * 0.95);
      ctx.quadraticCurveTo(r * 0.15, r * 0.7, r * 0.12, r * 0.34);
      ctx.closePath();
      ctx.fillStyle = darken(col2, 0.24);
      ctx.fill();
      drawFace(ctx, c, -r * 0.62, r * 0.02, r * 0.34, col2, 'happy', t);
      break;
    }
    case 'platypus': {
      const col2 = mix(c.waste, c.s2, 0.42);
      pad(ctx, -r * 0.1, 0, r * 0.85, r * 0.6, col2, -0.1);
      // the flat tail
      ctx.beginPath();
      ctx.ellipse(r * 1.0, r * 0.28, r * 0.55, r * 0.24, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = darken(col2, 0.26);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 1.0, r * 0.24, r * 0.48, r * 0.19, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col2, 0.18);
      ctx.fill();
      // the bill
      ctx.beginPath();
      ctx.ellipse(-r * 0.95, r * 0.16, r * 0.42, r * 0.22, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = darken(col2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.95, r * 0.13, r * 0.36, r * 0.17, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
      drawFace(ctx, c, -r * 0.35, -r * 0.1, r * 0.3, col2, 'happy', t);
      break;
    }
    case 'trout': {
      const col2 = mix(c.s1, c.s7, 0.35);
      // tail, then body, then the stripes a scaled fish wears
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, 0);
      ctx.lineTo(-r * 1.5, -r * 0.6);
      ctx.lineTo(-r * 1.5, r * 0.6);
      ctx.closePath();
      ctx.fillStyle = darken(col2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.05);
      ctx.lineTo(-r * 1.4, -r * 0.6);
      ctx.lineTo(-r * 1.4, r * 0.6);
      ctx.closePath();
      ctx.fillStyle = col2;
      ctx.fill();
      pad(ctx, 0, 0, r * 1.02, r * 0.6, col2, 0);
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.5);
      ctx.lineTo(r * 0.16, -r * 1.05);
      ctx.lineTo(r * 0.42, -r * 0.45);
      ctx.closePath();
      ctx.fillStyle = darken(col2, 0.24);
      ctx.fill();
      ctx.strokeStyle = darken(col2, 0.34);
      ctx.lineWidth = Math.max(1.6, 2 * s);
      ctx.lineCap = 'round';
      for (const u of [0.05, 0.32]) {
        ctx.beginPath();
        ctx.moveTo(u * r, -r * 0.36);
        ctx.quadraticCurveTo(u * r - r * 0.1, 0, u * r, r * 0.36);
        ctx.stroke();
      }
      drawFace(ctx, c, r * 0.66, -r * 0.06, r * 0.28, col2, 'happy', t);
      break;
    }
    case 'sparrow': {
      const col2 = mix(c.s2, c.s8, 0.25);
      pad(ctx, 0, 0, r * 0.7, r * 0.62, col2);
      // wing
      ctx.beginPath();
      ctx.ellipse(r * 0.16, r * 0.14, r * 0.5, r * 0.3, 0.32, 0, Math.PI * 2);
      ctx.fillStyle = darken(col2, 0.28);
      ctx.fill();
      // tail
      ctx.beginPath();
      ctx.moveTo(r * 0.42, r * 0.2);
      ctx.lineTo(r * 1.15, r * 0.42);
      ctx.lineTo(r * 0.4, r * 0.5);
      ctx.closePath();
      ctx.fillStyle = darken(col2, 0.2);
      ctx.fill();
      // beak
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.02);
      ctx.lineTo(-r * 1.05, r * 0.16);
      ctx.lineTo(-r * 0.52, r * 0.3);
      ctx.closePath();
      ctx.fillStyle = c.flame;
      ctx.fill();
      drawFace(ctx, c, -r * 0.18, -r * 0.08, r * 0.3, col2, 'happy', t);
      break;
    }
    case 'lizard': {
      const col2 = mix(c.s3, c.s8, 0.3);
      pad(ctx, 0, 0, r * 0.95, r * 0.5, col2, 0);
      // tail
      ctx.beginPath();
      ctx.moveTo(r * 0.6, r * 0.05);
      ctx.quadraticCurveTo(r * 1.4, -r * 0.2, r * 1.6, r * 0.35);
      ctx.quadraticCurveTo(r * 1.2, r * 0.3, r * 0.7, r * 0.35);
      ctx.closePath();
      ctx.fillStyle = darken(col2, 0.3);
      ctx.fill();
      // four legs
      ctx.strokeStyle = darken(col2, 0.34);
      ctx.lineWidth = Math.max(2, 2.4 * s);
      ctx.lineCap = 'round';
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * r * 0.35, sy * r * 0.28);
        ctx.lineTo(sx * r * 0.55, sy * r * 0.7);
        ctx.stroke();
      }
      drawFace(ctx, c, -r * 0.5, -r * 0.06, r * 0.3, col2, 'happy', t);
      break;
    }
    case 'snake': {
      const col2 = mix(c.s4, c.s8, 0.28);
      ctx.strokeStyle = darken(col2, 0.34);
      ctx.lineWidth = Math.max(3, 4.2 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 1.1, r * 0.6);
      ctx.quadraticCurveTo(-r * 0.3, r * 0.9, r * 0.1, r * 0.2);
      ctx.stroke();
      ctx.strokeStyle = col2;
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.stroke();
      pad(ctx, r * 0.6, -r * 0.32, r * 0.48, r * 0.4, col2);
      ctx.beginPath();
      ctx.moveTo(r * 0.6, -r * 0.6);
      ctx.lineTo(r * 0.52, -r * 0.95);
      ctx.lineTo(r * 0.82, -r * 0.62);
      ctx.closePath();
      ctx.fillStyle = col2;
      ctx.fill();
      drawFace(ctx, c, r * 0.6, -r * 0.32, r * 0.28, col2, 'happy', t);
      break;
    }
    default: {                                  // earthworm
      const col2 = mix(c.s4, c.meat, 0.4);
      ctx.strokeStyle = darken(col2, 0.3);
      ctx.lineWidth = Math.max(4, 5.4 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 1.2, r * 0.4);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.7, -r * 0.1, r * 0.05);
      ctx.quadraticCurveTo(r * 0.3, -r * 0.5, r * 0.85, -r * 0.2);
      ctx.stroke();
      ctx.strokeStyle = col2;
      ctx.lineWidth = Math.max(3, 4 * s);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const u = -0.85 + i * 0.42;
        ellipse(ctx, u * r * 1.1, r * 0.4 - Math.abs(u) * r * 0.5, r * 0.16, r * 0.1, 0);
        ctx.fillStyle = darken(col2, 0.22);
        ctx.fill();
      }
      drawFace(ctx, c, r * 0.95, -r * 0.2, r * 0.28, col2, 'happy', t);
      break;
    }
  }
  ctx.restore();
}

/** The four plants. */
export function drawPlant(ctx, c, key, x, y, s, t, o = {}) {
  const r = 15 * s;
  ctx.save();
  ctx.translate(x, y);
  const stem = darken(c.s3, 0.2);
  if (key === 'hibiscus') {
    ctx.beginPath();
    ctx.moveTo(0, r * 1.05);
    ctx.quadraticCurveTo(r * 0.1, r * 0.2, 0, -r * 0.1);
    ctx.strokeStyle = stem;
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const sx of [-1, 1]) {
      ellipse(ctx, sx * r * 0.5, r * 0.45, r * 0.42, r * 0.2, sx * 0.5);
      ctx.fillStyle = darken(c.s3, 0.26);
      ctx.fill();
      ellipse(ctx, sx * r * 0.5, r * 0.4, r * 0.38, r * 0.16, sx * 0.5);
      ctx.fillStyle = c.s3;
      ctx.fill();
    }
    // five petals
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ellipse(ctx, Math.cos(a) * r * 0.42, -r * 0.42 + Math.sin(a) * r * 0.42, r * 0.34, r * 0.26, a);
      ctx.fillStyle = darken(c.s4, 0.28);
      ctx.fill();
      ellipse(ctx, Math.cos(a) * r * 0.42, -r * 0.44 + Math.sin(a) * r * 0.42, r * 0.29, r * 0.21, a);
      ctx.fillStyle = c.s4;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, -r * 0.42, r * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  } else if (key === 'pine') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, r * 1.05);
    ctx.lineTo(r * 0.12, r * 1.05);
    ctx.lineTo(r * 0.1, r * 0.2);
    ctx.lineTo(-r * 0.1, r * 0.2);
    ctx.closePath();
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const u = i / 3;
      const w = r * (1.05 - i * 0.28);
      const yTop = r * 0.25 - i * r * 0.52;
      ctx.beginPath();
      ctx.moveTo(0, yTop);
      ctx.lineTo(w, yTop + r * 0.62);
      ctx.lineTo(-w, yTop + r * 0.62);
      ctx.closePath();
      ctx.fillStyle = darken(c.s3, 0.3 + i * 0.04);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, yTop - r * 0.05);
      ctx.lineTo(w * 0.86, yTop + r * 0.5);
      ctx.lineTo(-w * 0.86, yTop + r * 0.5);
      ctx.closePath();
      ctx.fillStyle = mix(c.s3, c.s1, 0.12);
      ctx.fill();
    }
  } else if (key === 'fern') {
    ctx.strokeStyle = stem;
    ctx.lineWidth = Math.max(2, 2.6 * s);
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, r * 1.05);
      ctx.quadraticCurveTo(sx * r * 0.6, r * 0.2, sx * r * 0.95, -r * 0.75);
      ctx.stroke();
      for (let i = 1; i < 5; i++) {
        const u = i / 5;
        const bx = sx * r * 0.95 * u * u;
        const by = r * 1.05 + (r * 0.1 - r * 1.8) * u;
        ellipse(ctx, bx - sx * r * 0.16, by, r * 0.3, r * 0.11, sx * 0.6);
        ctx.fillStyle = darken(c.s3, 0.28);
        ctx.fill();
        ellipse(ctx, bx + sx * r * 0.16, by, r * 0.3, r * 0.11, -sx * 0.6);
        ctx.fillStyle = c.s3;
        ctx.fill();
      }
    }
  } else {                                       // cactus
    const col2 = mix(c.s3, c.s1, 0.28);
    const arm = (ax, ay, dir) => {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + dir * r * 0.5, ay);
      ctx.lineTo(ax + dir * r * 0.5, ay - r * 0.5);
      ctx.strokeStyle = darken(col2, 0.3);
      ctx.lineWidth = Math.max(3, 3.6 * s);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, ay - r * 0.06);
      ctx.lineTo(ax + dir * r * 0.5, ay - r * 0.06);
      ctx.lineTo(ax + dir * r * 0.5, ay - r * 0.56);
      ctx.strokeStyle = col2;
      ctx.lineWidth = Math.max(2, 2.6 * s);
      ctx.stroke();
    };
    arm(-r * 0.32, r * 0.4, -1);
    arm(r * 0.32, r * 0.1, 1);
    pad(ctx, 0, 0, r * 0.5, r * 1.05, col2);
    // spines
    ctx.strokeStyle = lighten(col2, 0.45);
    ctx.lineWidth = Math.max(1.4, 1.6 * s);
    for (let i = 0; i < 7; i++) {
      const u = -0.8 + i * 0.26;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * r * 0.5, u * r * 0.95);
        ctx.lineTo(sx * r * 0.82, u * r * 0.95 - r * 0.12);
        ctx.stroke();
      }
    }
    // one flower on top, the feature that files it with the hibiscus
    const fl = c.s4;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * r * 0.2, -r * 1.02 + Math.sin(a) * r * 0.2, r * 0.17, r * 0.13, a);
      ctx.fillStyle = fl;
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The one entry point every scene uses to draw a card's picture. */
export function drawThing(ctx, c, card, x, y, s, t, o = {}) {
  if (card.kind === 'plant') drawPlant(ctx, c, card.key, x, y, s, t, o);
  else drawAnimal(ctx, c, card.key, x, y, s, t, o);
}

// -- The backdrop ---------------------------------------------------------------------

/** The natural-history wall: a warm wall, a corkboard band for the cards and a
 *  wooden ledge along the bottom, so no scene here stands on a bare void. */
export function drawTreeWall(ctx, c) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = alpha(c.s2, 0.07);
  for (let row = 0; row * 34 < H; row++) {
    for (let col = 0; col * 34 < W + 34; col++) {
      const x = col * 34 + (row % 2) * 17, y = row * 34 + 10;
      ctx.beginPath();
      ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** A pin rail along the top: the cards hang from it, so the board reads as a
 *  corkboard rather than a chart. */
export function drawPinRail(ctx, c, y, x0 = 12, x1 = W - 12) {
  const wood = darken(c.wood, 0.3);
  rr(ctx, x0, y + 4, x1 - x0, 12, 6);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, x0, y, x1 - x0, 12, 6);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.28);
  ctx.fillRect(x0 + 8, y + 2, x1 - x0 - 16, 3);
}

// -- Layout: where each box and each card sits -------------------------------------

/**
 * The board's geometry, shared by the three scenes so the family looks like
 * one world. Left: the hand panel, where the card being filed is held big
 * enough to read its features. Right: the group boxes. Bottom: the trick-card
 * rail, so the learner always sees what is still to be placed.
 */
export const LAYOUT = {
  titleY: 30,
  stepsY: 52,
  bar: { x: 20, y: 70, w: 640, h: 42 },
  hand: { x: 20, y: 120, w: 210, h: 314 },
  bins: { x: 244, y: 120, w: 416, h: 152, gapX: 12, gapY: 10 },
  rail: { x: 20, y: 440, w: 640, h: 62 },
  tile: { w: 86, h: 54, gap: 6 },      // a card filed in a box
  big: { w: 186, h: 214 },            // the card in the learner's hand
  chip: { w: 132, h: 54, gap: 12 },   // a trick card waiting on the rail
};

/** Box i of n in a 2-column grid (n is 2, 3 or 4 in this lesson). */
export function binRect(i, n) {
  const b = LAYOUT.bins;
  const w = (b.w - b.gapX) / 2;
  const col = i % 2, row = (i / 2) | 0;
  return { x: b.x + col * (w + b.gapX), y: b.y + row * (b.h + b.gapY), w, h: b.h };
}

/** Where a filed card sits inside its box: a 2-wide grid of landscape tiles. */
export function cardSlot(bin, k, total) {
  const t = LAYOUT.tile;
  const perRow = total <= 2 ? total : 2;
  const col = k % perRow, row = (k / perRow) | 0;
  const rows = Math.ceil(total / perRow);
  const blockH = rows * t.h + (rows - 1) * t.gap;
  const top = bin.y + 36 + Math.max(0, (bin.h - 36 - blockH) / 2);
  return { x: bin.x + 12 + col * (t.w + t.gap), y: top + row * (t.h + t.gap), w: t.w, h: t.h };
}

/**
 * A trick card waiting on the bottom rail. The row starts to the right of the
 * rail's caption chip, so the two can never sit on top of one another however
 * long the caption gets.
 */
export function railCard(i, n) {
  const r = LAYOUT.rail, cd = LAYOUT.chip;
  const rowW = n * cd.w + (n - 1) * cd.gap;
  const startX = Math.min(r.x + r.w - rowW - 12, r.x + 158);
  return { x: startX + i * (cd.w + cd.gap), y: r.y + 4, w: cd.w, h: cd.h };
}

/** The card in the learner's hand, big, centred in the hand panel. */
export function handCard() {
  const p = LAYOUT.hand, b = LAYOUT.big;
  return { x: p.x + (p.w - b.w) / 2, y: p.y + 6, w: b.w, h: b.h };
}

/** Mid-flight position between two slots, with a lift over the board. */
export function flightPos(a, b, u) {
  const e = outBack(u);
  return {
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e - Math.sin(Math.PI * Math.min(1, u)) * 30,
    w: b.w, h: b.h,
  };
}

// -- Drawing: a card ------------------------------------------------------------------

/**
 * One card. Two sizes share this function: the small landscape TILE that
 * sits filed in a box (picture left, name chip right), and the big portrait
 * card in the learner's hand (picture, name, and every feature as a tag, so
 * the thing they are about to file is the biggest thing on the board).
 * o: { mode: 'tile'|'hand', picked, conflicts, pop, dim }
 * A card with conflicts gets a red rim and a cross on the clashing features.
 */
export function drawCard(ctx, c, card, x, y, s, t, o = {}) {
  const hand = (o.mode ?? 'tile') === 'hand';
  const w = s.w, h = s.h;
  const sc = o.pop ?? 1;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (sc !== 1) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-(x + w / 2), -(y + h / 2));
  }
  const bad = (o.conflicts || []).length > 0;
  const paper = o.dim ? mix(c.bgSurface, c.bgDeep, 0.4) : c.raised;
  // cushion then the paper face
  rr(ctx, x + 2, y + 4, w, h, 9);
  ctx.fillStyle = darken(paper, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = paper;
  ctx.fill();
  if (hand) {
    const winH = h - 126;
    rr(ctx, x + 8, y + 8, w - 16, winH, 8);
    ctx.fillStyle = mix(paper, c.bgDeep, 0.32);
    ctx.fill();
    drawThing(ctx, c, card, x + w / 2, y + 14 + winH / 2, (winH - 16) / 40, t);
    // o.bare draws the picture alone, for a card that is still sliding in: a
    // label riding a moving card cannot be read, and cannot be scored either
    if (!o.bare) pill(ctx, c, card.name, x + w / 2, y + h - 86, { bg: o.picked ? c.accent : c.s5, size: 16 });
  } else {
    const art = Math.min(h - 10, 46);
    drawThing(ctx, c, card, x + art / 2 + 5, y + h / 2, (art - 8) / 40, t);
    if (!o.bare) pill(ctx, c, card.name, x + art + 14, y + h / 2, { bg: o.picked ? c.accent : c.s5, size: 13 });
  }
  if (hand && !o.bare) {
    // every feature as a tag, wrapped onto at most two rows by measured width
    // so a long name can never overlap the next one; clashing features go red
    const rows = [[], [], []];   // three rows: the platypus carries five features
    ctx.save();
    ctx.font = font(c, 800, 12);
    for (const f of card.feats) {
      const tw = ctx.measureText(FEAT_TAG[f]).width + 24;
      const r = rows.findIndex((q) => q.length === 0 || q[q.length - 1].x + q[q.length - 1].w + 6 + tw <= w - 16);
      if (r < 0) continue;
      const last = rows[r][rows[r].length - 1];
      rows[r].push({ f, x: last ? last.x + last.w + 6 : 8 });
      rows[r][rows[r].length - 1].w = tw;
    }
    ctx.restore();
    rows.forEach((list, ri) => {
      // anchored to the foot of the card, so a card with fewer features leaves
      // the empty rows at the top rather than a gap under the name
      const fy = y + h - 20 - (rows.length - 1 - ri) * 24;
      for (const q of list) {
        const clash = bad && (o.conflicts || []).includes(q.f);
        const tag = pill(ctx, c, FEAT_TAG[q.f], x + q.x, fy, { bg: clash ? c.bad : featCol(c, q.f), size: 12, align: 'left' });
        if (clash) crossMark(ctx, tag.x0 - 6, fy, 4, c.bad);
      }
    });
  }
  if (bad) {
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 10);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (!hand) crossMark(ctx, x + w - 10, y + 10, 6, c.bad);
  } else if (o.picked) {
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 10);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A red cross, and a green tick, drawn from strokes. */
export function crossMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}
export function tickMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.2, y + r * 0.8);
  ctx.lineTo(x + r, y - r * 0.8);
  ctx.stroke();
  ctx.restore();
}

// -- Drawing: a box ---------------------------------------------------------------------

/**
 * One group box: a panel with the group's name on a header chip, how many
 * features it asks for on the left, and a count pip on the right. The feature
 * list itself lives on the card in the learner's hand, so a clash is always
 * visible on the thing being filed rather than in a second list. o: { hot,
 * count, wrong }
 */
export function drawBin(ctx, c, group, i, n, t, o = {}) {
  const r = binRect(i, n);
  rr(ctx, r.x + 2, r.y + 5, r.w, r.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fillStyle = o.hot ? mix(c.bgSurface, c.accent, 0.16) : c.bgSurface;
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.strokeStyle = o.hot ? c.accent : alpha(c.stroke, 0.9);
  ctx.lineWidth = o.hot ? 3 : 2;
  ctx.stroke();
  pill(ctx, c, group.label, r.x + r.w / 2 - 18, r.y + 19, { bg: o.wrong ? c.bad : c.s5, size: 15 });
  // a badge for how many features the box asks for: the number behind the
  // score bar, kept as a pip so a long group name can never crowd it out
  const bc = group.feats.length ? featCol(c, group.feats[0]) : c.labelMuted;
  pill(ctx, c, String(group.feats.length), r.x + r.w - 10, r.y + 19, { bg: bc, size: 13, align: 'right' });
  return r;
}

/** The score bar: features explained, conflicts, and the level reached. An
 *  `unfiled` count appears only when a card is in no box at all, so a card that
 *  fell off the board can never sit under a cheerful "conflicts: 0". */
export function drawScoreBar(ctx, c, o) {
  const b = LAYOUT.bar;
  rr(ctx, b.x, b.y + 4, b.w, b.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 11);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const parts = [
    { text: `features explained: ${o.explained}`, bg: c.s2, col: c.s5 },
    { text: o.conflicts === 0 ? 'conflicts: 0' : `conflicts: ${o.conflicts}`, bg: o.conflicts ? c.bad : c.good, col: c.s3 },
  ];
  if (o.unfiled > 0) parts.push({ text: `unfiled: ${o.unfiled}`, bg: c.warning, col: c.s5 });
  parts.push({ text: o.level, bg: c.s7, col: c.s4 });
  let px = b.x + 10;
  for (const p of parts) {
    const tag = pill(ctx, c, p.text, px, b.y + b.h / 2, { bg: p.bg, size: 15, align: 'left' });
    px = tag.x0 + tag.w + 10;
  }
  return b;
}

/** The hand panel: a board the held card is pinned to, with the recipe's
 *  steps as chips down its right edge so the learner can see how deep they are. */
export function drawHandPanel(ctx, c, o = {}) {
  const p = LAYOUT.hand;
  rr(ctx, p.x, p.y + 4, p.w, p.h, 11);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  rr(ctx, p.x, p.y, p.w, p.h, 11);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.7);
  ctx.fill();
  rr(ctx, p.x, p.y, p.w, p.h, 11);
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, o.title ?? 'in your hand', p.x + p.w / 2, p.y + 20, { bg: c.s5, size: 15 });
  return p;
}

// -- Drawing: the tree rail (the family tree the module is about) ------------------------

/**
 * The bottom rail: the trick cards still to be placed, pinned to a wooden
 * ledge, with the hint chip beside them. It is the "what is still on the
 * table" record the lesson wants kept on screen.
 */
export function drawRail(ctx, c, t, o = {}) {
  const r = LAYOUT.rail;
  const wood = darken(c.wood, 0.34);
  rr(ctx, r.x, r.y + 5, r.w, r.h, 11);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fillStyle = mix(wood, c.bgDeep, 0.45);
  ctx.fill();
  if (o.hint) {
    pill(ctx, c, o.hint, r.x + r.w - 16, r.y + 20, { bg: c.accent, size: 14, align: 'right', scale: o.hintPulse ?? 1 });
  }
  if (o.caption) pill(ctx, c, o.caption, r.x + 16, r.y + 20, { bg: c.s5, size: 14, align: 'left' });
  return r;
}

/** A small waiting card: the pin, the picture and the name, landscape so the
 *  name chip is as big as the one on a filed card. */
export function drawWaitingCard(ctx, c, card, x, y, w, h, t, o = {}) {
  rr(ctx, x + 1, y + 3, w, h, 9);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = o.done ? mix(c.raised, c.good, 0.32) : c.raised;
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.strokeStyle = o.done ? c.good : o.hot ? c.accent : alpha(c.stroke, 0.9);
  ctx.lineWidth = o.hot ? 3 : 2;
  ctx.stroke();
  const art = h - 12;
  drawThing(ctx, c, card, x + art / 2 + 5, y + h / 2, (art - 10) / 40, t);
  pill(ctx, c, card.name, x + art + 16, y + h / 2, { bg: o.done ? c.good : c.s5, size: 14 });
  if (o.done) tickMark(ctx, x + w - 12, y + 12, 6, c.good);
}

/** A dotted leader from a point to a box, for "this card went there". */
export function leaderTo(ctx, c, x1, y1, x2, y2, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = alpha(c.accent, 1.5);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/**
 * A little tree that grows one rung per nest level, drawn in the hand panel on
 * the beat where the learner is nesting. It is the "boxes turned out to be
 * branches" idea in miniature, and it is the only thing on that beat that
 * moves, so it earns its keep.
 */
export function drawSprout(ctx, c, x, y, s, level, maxLevel, t) {
  const h = 26 + 14 * (maxLevel + 1);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.strokeStyle = darken(c.wood, 0.34);
  ctx.lineWidth = 6 * s;
  ctx.stroke();
  ctx.strokeStyle = c.wood;
  ctx.lineWidth = 4 * s;
  ctx.stroke();
  for (let i = 0; i <= level; i++) {
    const u = (i + 1) / (maxLevel + 1.6);
    const by = y - h * u;
    const len = (10 + 5 * i) * s;
    const dir = i % 2 === 0 ? -1 : 1;
    const grow = Math.min(1, Math.max(0, (level - i) * 0.6 + 0.4));
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.quadraticCurveTo(x + d * len * 0.6, by - len * 0.35, x + d * len * grow, by - len * 0.75);
      ctx.strokeStyle = d * dir < 0 ? darken(c.s3, 0.24) : c.s3;
      ctx.lineWidth = 3.4 * s;
      ctx.stroke();
      ctx.beginPath();
      ellipse(ctx, x + d * len * grow, by - len * 0.78, 5.5 * s, 3.4 * s, d * 0.6);
      ctx.fillStyle = d * dir < 0 ? darken(c.s3, 0.24) : c.s3;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, by, 3.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.restore();
}

// -- The binomials, for the labelled scene ----------------------------------------------------

/** The three two-word names s03 names, and the card each belongs on. */
export const BINOMIALS = [
  { card: 'human', name: 'Homo sapiens', genus: 'Homo', species: 'sapiens', note: 'you' },
  { card: 'moong', name: 'Vigna radiata', genus: 'Vigna', species: 'radiata', note: 'the moong' },
  { card: 'tiger', name: 'Panthera tigris', genus: 'Panthera', species: 'tigris', note: 'the tiger' },
];

/** The trait the habitat what-if asks the whale about. */
export const WHALE_TRAITS = [
  { key: 'lungs', label: 'lungs', real: 'lungs', habitatGuess: 'gills' },
  { key: 'milk', label: 'milk', real: 'milk', habitatGuess: 'none' },
  { key: 'bones', label: 'a hand in the flipper', real: 'a hand in the flipper', habitatGuess: 'fin bones' },
];

export { outBack, mulberry32, mix, lighten, darken, alpha, font, pill, rr, ellipse, blob };
