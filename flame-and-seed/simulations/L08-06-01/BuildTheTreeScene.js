/**
 * BuildTheTreeScene - blk-l08-06-01-s02 (observe). Take the animal cards, group
 * them by backbone, then within the backbones by four limbs, then by fur,
 * feathers and scales, and nest the groups. Then place the whale, the bat and
 * the platypus, and read what each one conflicts with. Then do the same for
 * the plants, and place the cactus.
 *
 * Beats (the slide's five blocks, splitSteps counts 5):
 *   0 Lens card - cards carry real features; the tree you build is a
 *                 hypothesis and the sim scores it; trick cards are unmarked
 *                 until you place them.
 *   1 Nest them  - the five plain animal cards filed at the first rung. "Nest
 *                 the groups" re-files every card one rung deeper, and the bar
 *                 counts how many features each depth explains. Three rungs,
 *                 no conflicts left, confetti.
 *   2 The whale, the bat - both trick cards on the waiting rail. The whale in
 *                 the scaled box conflicts on scales; the bat in the bird box
 *                 conflicts on feathers. One feature each, because that is the
 *                 one the box asks for and the card does not have. File each
 *                 until the conflicts read zero.
 *   3 The platypus - one card, and one feature on it that no other card has. It
 *                 files with the mammals, and keeps eggs to itself.
 *   4 The plants - the same board, the plant cards: seedlessness and flowers
 *                 first, then seeds. The cactus's first guess is the fern's box
 *                 and it conflicts there; moved to the hibiscus's box it fits
 *                 and the board says so - a cactus does flower too.
 *
 * Canvas: every filing and every nest sends the cards flying between boxes, so
 * the grouping is a thing that happens, not a picture that changes. Labels are
 * chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, font, rr, mix, darken, alpha } from '../shared/StoryKit.js';
import {
  LAYOUT, ANIMAL_LEVELS, PLANT_LEVELS, TRICK_KEYS, CARD_BY_KEY, featCol,
  TreeBoard, conflictsOf, drawCard, drawBin, drawScoreBar, drawHandPanel,
  drawRail, drawWaitingCard, drawTreeWall, drawPinRail, binRect, cardSlot,
  railCard, handCard, flightPos, tickMark, drawSprout,
} from './TreeKit.js';

const S_LENS = 0, S_NEST = 1, S_TRICK = 2, S_PLATYPUS = 3, S_PLANTS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_NEST, dwellMs: null }],
  [{ idx: S_TRICK, dwellMs: null }],
  [{ idx: S_PLATYPUS, dwellMs: null }],
  [{ idx: S_PLANTS, dwellMs: null }],
];

/** The trick cards each beat brings out, in the order the slide names them. */
const RAIL = { [S_TRICK]: ['whale', 'bat'], [S_PLATYPUS]: ['platypus'], [S_PLANTS]: ['cactus'] };
/** The card in hand when a beat opens, so every beat renders right when the
 *  lesson lands on it directly. */
const START_HELD = { [S_TRICK]: 'whale', [S_PLATYPUS]: 'platypus', [S_PLANTS]: 'cactus' };
/** The recipe, as the chips that say how deep the nesting is. */
const STEP_CHIP = {
  [S_NEST]: ['1 backbone', '2 four limbs', '3 fur, feathers, scales'],
  [S_TRICK]: ['backbone', 'four limbs', 'fur + milk'],
  [S_PLATYPUS]: ['backbone', 'four limbs', 'fur + milk'],
  [S_PLANTS]: ['1 flowers, no seeds', '2 seeds'],
};
const STEP_COL = { 0: 's1', 1: 's2', 2: 's3' };
/**
 * Where a trick card's first filing puts it: the box its way of life suggests.
 * The sim does not file it correctly for the learner - it files it the way the
 * old sort would, so the conflict the slide talks about is actually on screen,
 * and moving it to the right box is the learner's own act.
 */
const FIRST_GUESS = { whale: 'scaled', bat: 'bird', platypus: 'bird', cactus: 'spore' };

export class BuildTheTreeScene extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A corkboard of animal cards and four group boxes, with the cards being placed in front. Nesting the ' +
    'groups by backbone, then by four limbs, then by fur, feathers and scales explains more of the cards ' +
    'at every step and leaves no conflicts. Then place the whale and the bat: each one put in a wrong box ' +
    'conflicts on the single feature that box asks for and the card does not have, and moved to the mammal ' +
    'box both fit exactly. The platypus fits the mammals too, although it alone among them lays eggs. On the ' +
    'plant board, sorting by seedlessness and flowers, then by seeds, explains the four plant cards, and the ' +
    'cactus files with the flowering plants, not with the fern it looks like.';

  static CONTROLS = [
    { type: 'button', id: 'nest', label: 'Nest the groups' },
    { type: 'button', id: 'next', label: 'Try the next box' },
    { type: 'button', id: 'again', label: 'Start the board again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._board = new TreeBoard('animal');
    this._board.hide(TRICK_KEYS);
    this._held = null;
    this._done = {};                 // card key -> conflicts when it was filed
    this._popKey = null;
    this._popAt = 0;
    this._celebrated = false;
  }

  // -- Lens -----------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          rr(g, x - 20, y - 13, 18, 26, 4);
          g.fillStyle = mix(c.bgDeep, c.s5, 0.5);
          g.fill();
          rr(g, x - 2, y - 13, 18, 26, 4);
          g.fillStyle = mix(c.bgDeep, c.s3, 0.5);
          g.fill();
        },
        text: 'cards show real features', sub: 'fur, backbone, milk, seeds' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x, y + 14); g.lineTo(x, y - 2);
          g.moveTo(x, y - 2); g.lineTo(x - 9, y - 12);
          g.moveTo(x, y - 2); g.lineTo(x + 9, y - 12);
          g.strokeStyle = c.s1; g.lineWidth = 3; g.lineCap = 'round';
          g.stroke();
          g.beginPath(); g.arc(x, y + 14, 4, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
        },
        text: 'your tree is a hypothesis', sub: 'the sim scores it' },
      { icon: (g, x, y) => {
          rr(g, x - 17, y - 11, 34, 22, 5);
          g.fillStyle = c.accent; g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 15);
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('?', x, y + 1);
        },
        text: 'trick cards start unmarked' },
    ];
  }

  // -- Beats -----------------------------------------------------------------------

  /** Put the board into the state this beat expects. A beat can be landed on
   *  directly, so every one of these is a complete setup, not a continuation. */
  enter(stage) {
    if (stage === S_LENS) this._reset('animal');
    else if (stage === S_PLANTS) {
      this._reset('plant');
      this._held = 'cactus';      // still in hand: the learner is the one who files it
    } else if (stage === S_NEST) {
      this._reset('animal');
      this._board.nest(); this._board.nest();     // ready at the deepest rung
      this._board.level = 0;
      this._board.reset(0);
    } else if (stage === S_TRICK) {
      this._reset('animal');
      this._board.nest(); this._board.nest();
      this._held = START_HELD[S_TRICK];   // still in hand: the learner is the one who files it
    } else if (stage === S_PLATYPUS) {
      this._reset('animal');
      this._board.nest(); this._board.nest();
      this._held = START_HELD[S_PLATYPUS];   // still in hand: the learner is the one who files it
    }
    this._board.settle();   // the beat opens with its cards already filed
    this._guess = null;
    this._popKey = null;
    this.requestUiUpdate?.();
  }

  _reset(kind) {
    this._board = new TreeBoard(kind);
    this._board.hide(TRICK_KEYS);
    this._done = {};
    this._held = null;
    this._celebrated = false;
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'nest') return !(this.stage === S_NEST || this.stage === S_PLANTS);
    if (id === 'next') return !this._held;
    return false;
  }
  isControlDisabled() { return this._board.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'nest') {
      this._board.nest();
      this._popKey = null;
      this._celebrateIfClean();
    } else if (id === 'next') {
      this._cycleBox();
    } else if (id === 'again') {
      this.enter(this.stage);
    }
    this.requestUiUpdate?.();
  }

  /** Try the held card in the next box round. This is the "read the conflicts,
   *  move it until they drop" loop, one press at a time. */
  _cycleBox() {
    if (!this._held) return;
    const gs = this._board.groups;
    const p = this._board.placeOf(this._held);
    if (!p) {
      const guess = FIRST_GUESS[this._held];
      const gi = gs.findIndex((g) => g.id === guess);
      this._file(this._held, gs[gi >= 0 ? gi : 0].id);
      return;
    }
    const i = gs.findIndex((g) => g.id === p.to);
    this._file(this._held, gs[(i + 1) % gs.length].id);
  }

  _file(key, groupId) {
    if (!groupId) return 0;
    const first = !this._board.placeOf(key);
    const n = this._board.place(key, groupId);
    this._guess = first ? { key, group: this._board.groups.find((g) => g.id === groupId) } : null;
    this._done[key] = n;
    this._popKey = key;
    this._popAt = 0;
    // The learner keeps holding the card while it still has conflicts, and lets
    // go of it the moment it fits: that is the "move each until the conflicts
    // drop" the slide asks for.
    if (n === 0) this._held = null;
    this._celebrateIfClean();
    this.requestUiUpdate?.();
    return n;
  }

  /**
   * The board is resolved: either this beat's trick cards are all filed with
   * no conflict, or the learner has nested to the deepest rung with nothing
   * left to disagree about. Only ever checked after a learner action, so a beat
   * never celebrates itself on arrival.
   */
  _trickClean() {
    const rail = RAIL[this.stage] || [];
    if (rail.length) return rail.every((k) => this._done[k] === 0);
    return this._board.level === this._board.maxLevel && this._board.clean;
  }

  _celebrateIfClean() {
    if (this._celebrated || !this._trickClean()) return;
    this._celebrated = true;
    this.celebrate(W / 2, 300, 30);
  }

  // -- Pointer: pick a card up, drop it in a box ---------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._board.busy) return;
    const gs = this._board.groups;
    for (let i = 0; i < gs.length; i++) {
      const r = binRect(i, gs.length);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        if (this._held) this._file(this._held, gs[i].id);
        return;
      }
    }
    for (const pl of this._board.places) {
      const i = gs.findIndex((g) => g.id === pl.to);
      if (i < 0) continue;
      const mates = this._board.inGroup(pl.to);
      const s = cardSlot(binRect(i, gs.length), Math.max(0, mates.indexOf(pl)), mates.length);
      if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) {
        this._held = pl.key;
        this.requestUiUpdate?.();
        return;
      }
    }
    const rail = RAIL[this.stage] || [];
    for (let i = 0; i < rail.length; i++) {
      const s = railCard(i, rail.length);
      if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y - 6 && p.y <= s.y + s.h) {
        this._held = rail[i];
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Model ---------------------------------------------------------------------------

  busy() { return this._board.busy; }

  update(d) {
    this._board.step(d);
    // the pop counter stops at 1.4 s: past that the pop is over, and a clock
    // that never stops would leave the model changing after the loop parks
    if (this._popKey && this._popAt < 1.4) this._popAt += d;
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawTreeWall(ctx, c);
    drawPinRail(ctx, c, 8);
    if (this.stage === S_LENS) { this._drawLensBoard(ctx, c, t); return; }

    const b = this._board;
    const gs = b.groups;
    const heldCard = this._held ? CARD_BY_KEY[this._held] : null;
    const heldPlace = this._held ? b.placeOf(this._held) : null;
    const heldBad = heldPlace ? conflictsOf(heldPlace.card, heldPlace.group) : [];

    pill(ctx, c, this._title(), W / 2, LAYOUT.titleY, { bg: c.s5, size: 16 });
    let sx = 20;
    (STEP_CHIP[this.stage] || []).forEach((s, i) => {
      const p = pill(ctx, c, s, sx, LAYOUT.stepsY, { bg: c[STEP_COL[i] ?? 's1'], size: 13, align: 'left' });
      sx = p.x0 + p.w + 8;
    });

    drawScoreBar(ctx, c, {
      explained: b.explained,
      conflicts: this._totalConflicts(),
      unfiled: b.unfiled,
      level: `nest ${b.level + 1} of ${b.levelCount}`,
    });

    drawHandPanel(ctx, c, { title: this._held ? 'in your hand' : 'in your hand' });
    if (heldCard) {
      const s = handCard();
      drawCard(ctx, c, heldCard, s.x, s.y, s, t, { mode: 'hand', picked: true, conflicts: heldBad });
      if (heldBad.length) {
        pill(ctx, c, `${heldBad.length} conflict${heldBad.length === 1 ? '' : 's'}`,
          LAYOUT.hand.x + LAYOUT.hand.w / 2, LAYOUT.hand.y + LAYOUT.hand.h - 26, { bg: c.bad, size: 14 });
        if (this._guess && this._guess.key === this._held) {
          pill(ctx, c, `first guess: ${this._guess.group?.label ?? '?'}`,
            LAYOUT.hand.x + LAYOUT.hand.w / 2, LAYOUT.hand.y + LAYOUT.hand.h - 52, { bg: c.s6, size: 13 });
        }
      } else {
        const p = popAt(this._popAt, 0);
        pill(ctx, c, 'fits: 0 conflicts', LAYOUT.hand.x + LAYOUT.hand.w / 2,
          LAYOUT.hand.y + LAYOUT.hand.h - 26, { bg: c.good, size: 15, ...(p || {}) });
      }
    } else {
      this._drawHandEmpty(ctx, c, t);
    }

    for (let i = 0; i < gs.length; i++) {
      const g = gs[i];
      const mates = b.inGroup(g.id);
      drawBin(ctx, c, g, i, gs.length, t, {
        count: mates.length,
        hot: !!heldPlace && heldPlace.to === g.id,
        wrong: mates.some((m) => conflictsOf(m.card, m.group).length > 0),
      });
      for (let k = 0; k < mates.length; k++) {
        const m = mates[k];
        const s = cardSlot(binRect(i, gs.length), k, mates.length);
        let box = s;
        if (!m.arrived && m.from) box = flightPos(this._fromSlot(m), s, m.fly);
        drawCard(ctx, c, m.card, box.x, box.y, box, t, {
          mode: 'tile',
          // a card still in flight shows its picture alone: a name riding a
          // moving tile cannot be read, and cannot be scored either
          bare: !m.arrived,
          picked: m.key === this._held,
          conflicts: conflictsOf(m.card, m.group),
          pop: m.key === this._popKey && m.arrived ? 1 + 0.1 * Math.max(0, 1 - (this._popAt - 0.2) * 2.4) : 1,
        });
      }
    }

    if (this.stage === S_PLANTS && this._done.cactus === 0) {
      const q = popAt(this._popAt, 0);
      if (q) pill(ctx, c, 'cactus: flowers too', LAYOUT.hand.x + LAYOUT.hand.w / 2,
        LAYOUT.hand.y + LAYOUT.hand.h - 62, { bg: c.good, size: 15, ...q });
    }
    const rail = RAIL[this.stage] || [];
    drawRail(ctx, c, t, {
      caption: rail.length
        ? `placed ${rail.filter((k) => this._done[k] === 0).length} of ${rail.length}`
        : 'nest deeper: more explained',
      hint: this._hint(t),
      hintPulse: 1 + 0.05 * Math.sin(t * 5),
    });
    for (let i = 0; i < rail.length; i++) {
      const s = railCard(i, rail.length);
      drawWaitingCard(ctx, c, CARD_BY_KEY[rail[i]], s.x, s.y, s.w, s.h, t, {
        done: this._done[rail[i]] === 0,
        hot: this._held === rail[i],
      });
    }
  }

  /** Where a card was before the last filing, so the flight starts there. */
  _fromSlot(m) {
    const b = this._board;
    const prev = b.level > 0 ? (b.kind === 'plant' ? PLANT_LEVELS : ANIMAL_LEVELS)[b.level - 1] : null;
    const i = prev ? prev.findIndex((g) => g.id === m.from) : -1;
    if (i < 0) return cardSlot(binRect(0, b.groups.length), 0, 1);
    const mates = b.inGroup(m.from);
    return cardSlot(binRect(i, prev.length), Math.max(0, mates.indexOf(m)), Math.max(1, mates.length));
  }

  _totalConflicts() {
    let n = 0;
    for (const p of this._board.places) n += conflictsOf(p.card, p.group).length;
    return n;
  }

  _title() {
    return {
      [S_NEST]: 'file the animal cards',
      [S_TRICK]: 'place the whale, the bat',
      [S_PLATYPUS]: 'place the platypus',
      [S_PLANTS]: 'now the plants',
    }[this.stage] ?? 'build the tree';
  }
  _hint(t) {
    if (this.stage === S_NEST) {
      return this._board.level < this._board.maxLevel ? 'nest the groups' : 'all three rungs: 0 conflicts';
    }
    if (this.stage === S_PLANTS && this._board.level < this._board.maxLevel) return 'nest the groups first';
    if (this._held) return 'tap a box to file it';
    const rail = RAIL[this.stage] || [];
    return rail.some((k) => this._done[k] !== 0) ? 'tap a waiting card' : 'tap a card to move it';
  }

  _drawHandEmpty(ctx, c, t) {
    const p = LAYOUT.hand;
    if (this.stage === S_NEST || this.stage === S_PLANTS) {
      // the recipe, written down as the rungs the learner is about to use, with
      // a tree that grows one branch each time they nest
      const b = this._board;
      const recipe = STEP_CHIP[this.stage] || [];
      pill(ctx, c, 'the recipe', p.x + p.w / 2, p.y + 56, { bg: c.s7, size: 15 });
      recipe.forEach((s, i) => {
        const q = popAt(this.age, 0.2 + i * 0.22);
        if (q) pill(ctx, c, s, p.x + p.w / 2, p.y + 116 + i * 34, { bg: c[STEP_COL[i]], size: 13, ...q });
      });
      drawSprout(ctx, c, p.x + p.w / 2, p.y + p.h - 34, 0.95, b.level, b.maxLevel, t);
      const done = b.level >= b.maxLevel;
      pill(ctx, c, done ? 'every rung: 0 conflicts' : `rung ${b.level + 1} of ${b.maxLevel + 1}`,
        p.x + p.w / 2, p.y + 88, { bg: done ? c.good : c.accent, size: 14, ...(popAt(this.age, 0.5) || {}) });
      return;
    }
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 90, 12, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.stroke, 0.9);
    ctx.fill();
    pill(ctx, c, 'hand empty', p.x + p.w / 2, p.y + 140, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'tap a card to', p.x + p.w / 2, p.y + 180, { bg: c.s7, size: 13 });
    pill(ctx, c, 'pick it up again', p.x + p.w / 2, p.y + 204, { bg: c.s7, size: 13 });
    pill(ctx, c, this._board.clean ? 'no conflicts left' : this._board.unfiled ? 'a card is unfiled' : 'conflicts to clear',
      p.x + p.w / 2, p.y + 250, { bg: this._board.clean ? c.good : c.warning, size: 14 });
  }

  /** Behind the Lens card: the eight animal cards fanned on the board, so the
   *  first thing on screen is the table the slide describes. */
  _drawLensBoard(ctx, c, t) {
    const keys = ['lion', 'sparrow', 'lizard', 'snake', 'earthworm', 'whale', 'bat', 'platypus'];
    pill(ctx, c, 'the animal cards', W / 2, 126, { bg: c.s1, size: 17 });
    for (let i = 0; i < keys.length; i++) {
      const col = i % 4, row = (i / 4) | 0;
      const s = { x: 58 + col * 144, y: 150 + row * 152, w: 132, h: 148 };
      const p = popAt(this.age, 0.12 + i * 0.07);
      drawCard(ctx, c, CARD_BY_KEY[keys[i]], s.x, s.y, s, t, { mode: 'hand', alpha: p ? p.alpha : 0, pop: p ? p.scale : 1 });
    }
    pill(ctx, c, 'eight cards, one board', W / 2, 496, { bg: c.s7, size: 14 });
  }
}
