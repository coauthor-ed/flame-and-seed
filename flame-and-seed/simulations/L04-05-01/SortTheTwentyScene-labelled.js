/**
 * SortTheTwentyScene-labelled - blk-l04-05-01-s03 (explain). The parts of an
 * amino acid, one at a time: the core with its sour end and its base end; the
 * side chain that makes each of the twenty different; the four personalities
 * the tests sort them into, with the counts; the two that carry sulphur; and
 * finally the white in milk, curdled by a nimbu into paneer.
 *
 * Beats (splitSteps() counts 7):
 *   0 Core      - a central carbon with an H, a carboxyl and a new amine: sour end, base end.
 *   1 Side chain- the fourth thing on that carbon, different on every bead.
 *   2 Four      - the tests sort the twenty into four personalities.
 *   3 Counts    - oily 8, polar 7, plus 3, minus 2, and what each side chain carries.
 *   4 Sulphur   - two of the twenty carry sulphur; one of them holds hands across a molecule.
 *   5 One line  - core, sour end, base end, one of twenty: oily, polar, plus or minus.
 *   6 Paneer    - the white in milk is chains of these beads; the nimbu clumps them.
 *
 * Canvas: groups slide in, side chains grow, the four bins fill, the pot moves;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, font, drawCard, drawWall, drawShelf, mix, darken, lighten, ellipse, leader,
  AMINO, AMINO_BY, CLASSES, classInfo, drawBead, drawSideChain, drawBin, drawRigWater,
  Curdle, POT, drawPot, drawNimbu, chargeOf,
} from './AminoKit.js';

/**
 * One stage per paragraph of blk-l04-05-01-s03. Two of them name a single
 * thing rather than draw a set: glycine, whose side chain is one hydrogen and
 * no carbon at all, and the pair of elements this rung adds.
 */
const S_CORE = 0, S_CHAIN = 1, S_FOUR = 2, S_COUNTS = 3, S_GLYCINE = 4,
  S_SULPHUR = 5, S_ELEMENTS = 6, S_ONE = 7, S_PANEER = 8;
const BEAT_STEP_MAP = [
  [{ idx: S_CORE, dwellMs: null }],
  [{ idx: S_CHAIN, dwellMs: null }],
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_COUNTS, dwellMs: null }],
  [{ idx: S_GLYCINE, dwellMs: null }],
  [{ idx: S_SULPHUR, dwellMs: null }],
  [{ idx: S_ELEMENTS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_PANEER, dwellMs: null }],
];

const NIMBU_X = 596, NIMBU_Y = 138;
const POP_S = 0.5;                 // how long the paneer chip takes to pop in, then it holds
const SHELF_Y = 452;
/** One real amino acid standing for each personality. */
const SAMPLE = { oily: 'A', polar: 'S', plus: 'K', minus: 'D' };
/** What each class of side chain carries, in the learner's words. The card for
 *  one bead says more than this, because one bead's side chain is its own. */
const CARRIES = { oily: 'hydrocarbon', polar: 'happy in water', plus: 'extra amine', minus: 'extra carboxyl' };

export class SortTheTwentySceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'An amino acid is a central carbon holding a hydrogen, a carboxyl group - the sour end - and an amine group, ' +
    'a nitrogen with two hydrogens, which is the base end because it takes a hydrogen ion instead of giving one. ' +
    'The fourth thing on that carbon is the side chain, and it is different on every bead: twenty side chains, ' +
    'twenty amino acids. The tests sort them by that side chain into four personalities. Oily: hydrocarbon chains, ' +
    'squeezed out of water, eight of the twenty. Polar: side chains that are happy in water and carry no charge ' +
    'of their own, seven. Plus: an extra amine that takes a hydrogen ion and turns positive, three. Minus: an ' +
    'extra carboxyl that gives one and turns negative, two. Two of the twenty carry sulphur, and one of those ' +
    'can hold hands with another of its kind across a molecule. The white in milk is chains of these beads; the ' +
    'nimbu gives a hydrogen ion back to the minus beads, the charges that were holding the chains apart are ' +
    'gone, chains that had been repelling each other clump, and that is paneer.';

  static CONTROLS = [
    { type: 'button', id: 'more', label: 'Another side chain' },
    { type: 'button', id: 'squeeze', label: 'Squeeze in a nimbu' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shown = 3;
    this._curdle = new Curdle({ seed: 23 });
    this._doneAt = -1;
  }

  lensRows() { return []; }

  enter(stage) {
    this._curdle = new Curdle({ seed: 23 });
    this._doneAt = -1;
    this._shown = stage >= S_PANEER ? 0 : 3;
  }

  isControlHidden(id) {
    if (this.stage === S_PANEER) return id !== 'squeeze';
    if (id === 'squeeze') return true;
    return this.stage < S_CHAIN || this.stage > S_ONE;
  }

  // -- one bead drawn all by itself, twice ---------------------------------------

  /**
   * Beat 4: glycine. Its side chain is one hydrogen, so the chain of carbons the
   * other nineteen carry is simply absent - and the bead still sits in the polar
   * bin, because the bead as a whole is polar, not its side chain.
   */
  _drawGlycine(ctx, c, t) {
    const a = AMINO_BY.G;
    pill(ctx, c, 'glycine is the odd one out', W / 2, 40, { bg: c.accent, size: 15 });
    pill(ctx, c, 'G: glycine', 176, 96, { bg: c[classInfo(a.cls).col], size: 15 });
    drawBead(ctx, c, 176, 190, 42, {
      t, ph: 0, bob: false, core: true, chain: false, code: 'G', flap: 1, col: c[classInfo(a.cls).col],
    });
    const k = Math.min(1, this.age / 0.7);
    if (k > 0.02) {
      const s = 42 * outBackLocal(k);
      ctx.save();
      ctx.beginPath();
      ctx.rect(50, 236, 260, 112);
      ctx.clip();
      drawSideChain(ctx, c, 176, 278, s, 'G', { letters: true, t });
      ctx.restore();
    }
    leader(ctx, 196, 268, 250, 210, c.labelMuted, 0.55);
    pill(ctx, c, 'a lone hydrogen, no carbon at all', 468, 168, { bg: c.accent, size: 14 });

    // the water test it passes anyway, because the whole bead carries charge
    drawRigWater(ctx, c, 30, 336, 200, 108, { k: 0.78 });
    drawBead(ctx, c, 130, 384, 15, { t, ph: 1, flap: 1, bob: false, col: c.s3, face: 'happy' });
    pill(ctx, c, 'it still dissolves', 130, 466, { bg: c.good, size: 15 });

    const rows = [
      'polar only because the bead as a whole is',
      'the core has both ends, both charged',
      'no side chain to speak of',
    ];
    rows.forEach((txt, i) => {
      const q = popAt(this.age, 0.9 + i * 0.45);
      if (q) pill(ctx, c, txt, 476, 232 + i * 62, { bg: c[i === 0 ? 's3' : 'labelMuted'], size: 13, ...q });
    });
  }

  /** Beat 6: the two elements this rung adds, and what each one is already doing. */
  _drawElements(ctx, c, t) {
    pill(ctx, c, 'nitrogen and sulphur: the two elements this rung adds', W / 2, 40, { bg: c.accent, size: 15 });
    const items = [
      { sym: 'N', name: 'nitrogen', col: 's7', line: 'one built the amino acid', sub: 'the amine on all twenty' },
      { sym: 'S', name: 'sulphur', col: 's2', line: 'the other holds chains together', sub: 'two beads carry it' },
    ];
    items.forEach((it, i) => {
      const x = 186 + i * 308, y = 176;
      const k = Math.min(1, Math.max(0, (this.age - 0.3 * i) / 0.5));
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha *= outBackLocal(k);
      rr(ctx, x - 62, y - 62, 124, 124, 24);
      ctx.fillStyle = darken(c[it.col], 0.35);
      ctx.fill();
      rr(ctx, x - 62, y - 62, 124, 124, 24);
      ctx.fillStyle = c[it.col];
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 62);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.sym, x, y + 2);
      ctx.restore();
      const q = popAt(this.age, 0.7 + i * 0.45);
      if (!q) return;
      pill(ctx, c, it.name, x, y + 108, { bg: c[it.col], size: 15, ...q });
      pill(ctx, c, it.sub, x, y + 142, { bg: c.raised, size: 13, ink: c.labelMuted, ...q });
      pill(ctx, c, it.line, x, y + 178, { bg: c.good, size: 14, ...q });
    });
    const q = popAt(this.age, 2.0);
    if (q) {
      pill(ctx, c, 'carbon was already on the core, from IV.3', W / 2, 424, {
        bg: c.labelMuted, size: 14, ...q,
      });
    }
  }

  isControlDisabled(id) {
    if (id === 'squeeze') return this._curdle.started;
    return this.stage === S_PANEER;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'more') this._shown = (this._shown + 1) % AMINO.length;
    else if (id === 'squeeze') this._curdle.start();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_PANEER) {
      if (Math.hypot(p.x - NIMBU_X, p.y - NIMBU_Y) < 70 && !this._curdle.started) {
        this._curdle.start();
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this.stage >= S_CHAIN && this.stage <= S_ONE && p.y < 420) {
      this._shown = (this._shown + 1) % AMINO.length;
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    this._curdle.step(d);
    if (this._curdle.done && this._doneAt < 0) {
      this._doneAt = 0;
      this.celebrate(POT.x + POT.w / 2, POT.y + 90, 36);
    }
    // The verdict chip pops in over 0.35 s and then holds; the clock stops there
    // so the model really is at rest and the loop can park.
    if (this._doneAt >= 0 && this._doneAt < POP_S) this._doneAt += d;
  }

  busy() {
    return this._curdle.busy() || (this._doneAt >= 0 && this._doneAt < POP_S);
  }

  // -- paint ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, SHELF_Y);
    if (this.stage === S_PANEER) this._drawPaneer(ctx, c, t);
    else if (this.stage === S_ONE) this._drawOne(ctx, c, t);
    else if (this.stage === S_ELEMENTS) this._drawElements(ctx, c, t);
    else if (this.stage === S_SULPHUR) this._drawSulphur(ctx, c, t);
    else if (this.stage === S_GLYCINE) this._drawGlycine(ctx, c, t);
    else if (this.stage === S_COUNTS) this._drawCounts(ctx, c, t);
    else if (this.stage === S_FOUR) this._drawFour(ctx, c, t);
    else if (this.stage === S_CHAIN) this._drawChain(ctx, c, t);
    else this._drawCore(ctx, c, t);
  }

  /** Beat 0: the core, its four groups, and the two ends that pull the other way. */
  _drawCore(ctx, c, t) {
    const x = 340, y = 190, r = 48;
    pill(ctx, c, 'every bead has this core', W / 2, 40, { bg: c.accent, size: 15 });
    drawBead(ctx, c, x, y, r, { t, ph: 1, bob: false, core: true, code: 'V', flap: 0 });
    // the two ends, each sliding in on its own beat, named above and explained below
    const sk = Math.min(1, Math.max(0, (this.age - 0.5) / 0.5));
    const bk = Math.min(1, Math.max(0, (this.age - 1.2) / 0.5));
    if (sk > 0) {
      pill(ctx, c, 'sour end', 132, 132, { bg: c.warning, size: 15, scale: outBackLocal(sk) });
      leader(ctx, 176, 132, x - r - 12, y - 8, c.warning);
      pill(ctx, c, 'carboxyl: it gives one away', 232, 336, { bg: c.warning, size: 14, scale: outBackLocal(sk) });
    }
    if (bk > 0) {
      pill(ctx, c, 'base end', 548, 132, { bg: c.s7, size: 15, scale: outBackLocal(bk) });
      leader(ctx, 504, 132, x + r + 12, y - 8, c.s7);
      pill(ctx, c, 'amine: it takes one in', 470, 336, { bg: c.s7, size: 14, scale: outBackLocal(bk) });
    }
    pill(ctx, c, 'the same four groups on all twenty', W / 2, 388, { bg: c.raised, size: 15, ink: c.label });
    const q = popAt(this.age, 1.9);
    if (q) pill(ctx, c, 'a sour end and a base end: an amino acid', W / 2, 424, { bg: c.good, size: 15, ...q });
  }

  /** Beat 1: the fourth group is different on every bead. */
  _drawChain(ctx, c, t) {
    const a = AMINO[this._shown];
    const info = classInfo(a.cls);
    const x = 196, y = 156, r = 40;
    pill(ctx, c, 'the fourth thing on that carbon', W / 2, 40, { bg: c.accent, size: 15 });
    drawBead(ctx, c, x, y, r, { t, ph: 2, bob: false, core: true, chain: false, code: a.code, flap: 1 });
    // the side chain growing out of the fourth group
    const g = Math.min(1, this.age / 0.8);
    if (g > 0.02) {
      const s = 50 * outBackLocal(g);
      ctx.save();
      ctx.beginPath();
      ctx.rect(30, y + r, 330, 140);
      ctx.clip();
      // a ring stands taller than a chain, so it sits lower and keeps clear of the bead
      drawSideChain(ctx, c, x, y + r + 34 + (a.ring ? s * 0.42 : 0), s, a.code, { letters: g > 0.5, t });
      ctx.restore();
    }
    pill(ctx, c, 'side chain', 196, 344, { bg: c.accent, size: 15 });
    pill(ctx, c, 'twenty of them, one per bead', 508, 344, { bg: c.labelMuted, size: 15 });
    this._drawChipCard(ctx, c, a, info, t);
    pill(ctx, c, 'tap the bead, or Another side chain', W / 2, 420, {
      bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 4),
    });
  }

  /** Beat 2: the tests sort the twenty into four. */
  _drawFour(ctx, c, t) {
    pill(ctx, c, 'the tests sort the twenty', W / 2, 40, { bg: c.accent, size: 15 });
    const w = 152, gap = 12;
    CLASSES.forEach((k2, i) => {
      const x = 14 + i * (w + gap), y = 108;
      const k = Math.min(1, Math.max(0, (this.age - 0.35 * i) / 0.5));
      if (k <= 0) return;
      const info = classInfo(k2.id);
      const a = AMINO.find((z) => z.code === SAMPLE[k2.id]);
      ctx.save();
      ctx.globalAlpha *= outBackLocal(k);
      drawBin(ctx, c, x, y, w, 262, { col: k2.col });
      drawBead(ctx, c, x + w / 2, y + 78, 28, { t, ph: i, flap: 1, col: c[info.col], face: 'happy' });
      drawSideChain(ctx, c, x + w / 2, y + 146, 17, a.code, { t });
      pill(ctx, c, CARRIES[k2.id], x + w / 2, y + 208, { bg: c.raised, size: 14, ink: c.labelMuted });
      pill(ctx, c, `${k2.n} of 20`, x + w / 2, y + 240, { bg: c[info.col], size: 15 });
      pill(ctx, c, info.label, x + w / 2, y - 18, { bg: c[info.col], size: 15 });
      ctx.restore();
    });
    pill(ctx, c, 'four personalities', W / 2, 414, { bg: c.good, size: 15 });
    pill(ctx, c, 'the test that separates them: what does it do in water', W / 2, 448, {
      bg: c.labelMuted, size: 14,
    });
  }

  /** Beat 3: the counts, drawn so the learner can count the beads. */
  _drawCounts(ctx, c, t) {
    pill(ctx, c, 'about eight, about seven, three, two', W / 2, 40, { bg: c.accent, size: 15 });
    const w = 152, gap = 12;
    CLASSES.forEach((k2, i) => {
      const x = 14 + i * (w + gap), y = 76;
      const info = classInfo(k2.id);
      const items = AMINO.filter((a) => a.cls === k2.id);
      drawCard(ctx, c, x, y, w, 336);
      pill(ctx, c, info.label, x + w / 2, y + 26, { bg: c[info.col], size: 15 });
      pill(ctx, c, CARRIES[k2.id], x + w / 2, y + 54, { bg: c.raised, size: 14, ink: c.labelMuted });
      // the beads of that class, two to a row, so the count can be counted
      items.forEach((a, j) => {
        const bx = x + w / 2 - 30 + (j % 2) * 60;
        const by = y + 96 + Math.floor(j / 2) * 50;
        const k = Math.min(1, Math.max(0, (this.age - 0.12 * j) / 0.35));
        if (k <= 0) return;
        drawBead(ctx, c, bx, by, 17, {
          t, ph: j, flap: 1, col: c[info.col], face: 'happy', bob: false, lift: 1 - outBackLocal(k), alpha: k,
        });
      });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 26, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(items.length), x + w / 2, y + 296);
      pill(ctx, c, 'of twenty', x + w / 2, y + 320, { bg: c.labelMuted, size: 14 });
    });
    pill(ctx, c, 'eight plus seven plus three plus two is twenty', W / 2, 440, { bg: c.good, size: 15 });
  }

  /** Beat 4: two of the twenty carry sulphur, and one of them links across. */
  _drawSulphur(ctx, c, t) {
    pill(ctx, c, 'two of the twenty carry sulphur', W / 2, 40, { bg: c.accent, size: 15 });
    const codes = ['C', 'M'];
    codes.forEach((code, i) => {
      const a = AMINO.find((z) => z.code === code);
      const x = 168 + i * 344, y = 176;
      const k = Math.min(1, Math.max(0, (this.age - 0.3 * i) / 0.5));
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha *= k;
      drawBead(ctx, c, x, y, 32, { t, ph: i, flap: 1, bob: false, col: c.s2, face: 'happy' });
      drawSideChain(ctx, c, x, y + 66, 22, code, { t });
      drawSulphurTag(ctx, c, x, y + 66 + 18, 15, t, i);
      pill(ctx, c, `${a.code}: ${a.name}`, x, y + 128, { bg: c.s2, size: 15 });
      ctx.restore();
    });
    const q = popAt(this.age, 1.1);
    if (q) pill(ctx, c, 'one sulphur atom on each', W / 2, 352, { bg: c.warning, size: 15, ...q });
    const q2 = popAt(this.age, 1.8);
    if (q2) {
      pill(ctx, c, 'two cysteines hold hands across a molecule', W / 2, 388, { bg: c.good, size: 15, ...q2 });
      this._drawBridge(ctx, c, Math.min(1, (this.age - 1.8) / 0.6), t);
    }
  }

  /** The hand-hold: two cysteines on two chains, joined across the gap. */
  _drawBridge(ctx, c, k, t) {
    if (k <= 0.02) return;
    const y = 424;
    const x0 = 256, x1 = 424;
    ctx.save();
    ctx.globalAlpha *= k;
    for (const [i, x] of [x0, x1].entries()) {
      drawBead(ctx, c, x, y, 15, { t, ph: i, flap: 1, bob: false, col: c.s3, face: 'happy' });
      drawSideChain(ctx, c, x, y + 26, 11, 'C', { t });
    }
    ctx.strokeStyle = c.s2;
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(x0, y + 44);
    ctx.lineTo(x1, y + 44);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, c, 'S \u2013 S', (x0 + x1) / 2, y + 44, { bg: c.s2, size: 15 });
    ctx.restore();
  }

  /** Beat 5: the whole definition on one card, with a live bead to read. */
  _drawOne(ctx, c, t) {
    const a = AMINO[this._shown];
    const info = classInfo(a.cls);
    pill(ctx, c, 'one bead, in full', W / 2, 40, { bg: c.accent, size: 15 });
    drawCard(ctx, c, 30, 76, 620, 336);
    drawBead(ctx, c, 148, 216, 42, { t, ph: 3, bob: false, core: true, chain: false, code: a.code, flap: 1 });
    drawSideChain(ctx, c, 148, 216 + 42 * 1.7, 30, a.code, { letters: true, t });
    pill(ctx, c, `${a.code}: ${a.name}`, 148, 344, { bg: c[info.col], size: 15 });
    const items = [
      { t: 'a central carbon at the middle', col: 'labelMuted' },
      { t: 'a sour end: a carboxyl', col: 'warning' },
      { t: 'a base end: an amine', col: 's7' },
      { t: 'one of twenty side chains', col: 'accent' },
      { t: `its personality: ${info.label}`, col: info.col },
    ];
    items.forEach((it, i) => {
      const y = 118 + i * 54;
      const k = popAt(this.age, 0.25 + i * 0.3);
      if (!k) return;
      pill(ctx, c, it.t, 430, y, { bg: c[it.col], size: 15, ...k });
    });
    pill(ctx, c, 'oily \u00b7 polar \u00b7 plus \u00b7 minus', 430, 390, { bg: c.good, size: 15 });
    pill(ctx, c, 'tap the bead, or Another side chain', W / 2, 442, {
      bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 4),
    });
  }

  /** Beat 6: the white in milk, and the nimbu that turns it into paneer. */
  _drawPaneer(ctx, c, t) {
    const cu = this._curdle;
    pill(ctx, c, 'the white in milk is chains of these beads', W / 2, 40, { bg: c.accent, size: 15 });
    drawPot(ctx, c, { curdle: cu, t });

    if (cu.started) {
      const q = popAt(this.age, 0.1);
      pill(ctx, c, 'the minus beads are no longer minus', W / 2, 80, {
        bg: c.warning, size: 15, ...(q || {}),
      });
      const q2 = popAt(this.age, 1.3);
      if (q2) pill(ctx, c, 'chains that repelled clumped', W / 2, 114, { bg: c.labelMuted, size: 15, ...q2 });
      if (cu.done) {
        const q3 = popAt(this._doneAt, 0);
        pill(ctx, c, 'that is paneer', W / 2, 486, { bg: c.good, size: 15, ...(q3 || {}) });
      }
      return;
    }
    // before the squeeze: a chain of beads on show, the nimbu, and the question
    const chainY = 170;
    const codes = ['A', 'S', 'K', 'D', 'C', 'M'];
    codes.forEach((code, i) => {
      const x = 132 + i * 66;
      const k = Math.min(1, Math.max(0, (this.age - 0.2 * i) / 0.45));
      if (k <= 0) return;
      drawBead(ctx, c, x, chainY, 14, {
        t, ph: i, flap: 1, bob: false, face: 'happy', alpha: k, charge: chargeOf(code),
        col: beadColFor(c, code),
      });
      drawSideChain(ctx, c, x, chainY + 30, 10, code, { t });
    });
    pill(ctx, c, 'a chain of beads, in clumps', 296, 236, { bg: c.labelMuted, size: 15 });
    const bob = Math.sin(t * 2) * 4;
    drawNimbu(ctx, c, NIMBU_X, NIMBU_Y + bob, 34, { tilt: -0.3 + Math.sin(t * 1.4) * 0.06 });
    pill(ctx, c, 'a nimbu', NIMBU_X, NIMBU_Y + 64, { bg: c.s2, size: 15 });
    const p = popAt(this.age, 0.6);
    if (p) pill(ctx, c, 'predict: what does the acid do?', 176, 84, { bg: c.warning, size: 15, ...p });
    pill(ctx, c, 'squeeze it in', 176, 120, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 4) });
    pill(ctx, c, 'nothing was added but a little acid', W / 2, 486, { bg: c.labelMuted, size: 15 });
  }

  /** A small info card for the side chain on show. */
  _drawChipCard(ctx, c, a, info, t) {
    const x = 350, y = 92, w = 300, h = 176;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, `${a.code}: ${a.name}`, x + w / 2 - (a.S ? 34 : 0), y + 32, { bg: c[info.col], size: 15 });
    if (a.S) pill(ctx, c, 'sulphur', x + w - 20, y + 32, { bg: c.s2, size: 15, align: 'right' });
    const items = [
      a.carries,
      a.cls === 'plus' ? 'takes a hydrogen ion: plus' : a.cls === 'minus' ? 'gives a hydrogen ion: minus' : 'no charge of its own',
      `${a.n} carbon${a.n === 1 ? '' : 's'} in the side chain`,
    ];
    items.forEach((it, i) => pill(ctx, c, it, x + w / 2, y + 78 + i * 36, {
      bg: c.raised, size: 14, ink: c.label,
    }));
  }
}

/** The sulphur atom, marked on the side chain that carries it. */
function drawSulphurTag(ctx, c, x, y, r, t, i) {
  // a rounded plate, not a bare circle: the letter needs something behind it
  rr(ctx, x - r, y - r + 3, r * 2, r * 2, r * 0.6);
  ctx.fillStyle = darken(c.s2, 0.35);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.6);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', x, y + 1);
}

/** The resolved colour of a code's class, for drawing one bead by hand. */
function beadColFor(c, code) {
  const a = AMINO.find((z) => z.code === code);
  return c[classInfo(a ? a.cls : 'oily').col];
}

function outBackLocal(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, xv = u - 1;
  return 1 + (s + 1) * xv * xv * xv + s * xv * xv;
}
