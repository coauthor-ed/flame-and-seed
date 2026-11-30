/**
 * MembraneBudgetScene-labelled - blk-l05-03-03-s03 (explain). One cell, both
 * legs, played out a step at a time: a swallowed bubble goes to the acid bag
 * and is cut into pieces inside it; a bubble made on the workshop floor is
 * carried to the outer wall, fuses with it from the inside and spills its load
 * outside; then the two run together and the size does not change, because the
 * two rates match.
 *
 * Beats (the slide's four blocks, splitSteps() counts 4):
 *   0 In     - the swallowed bubble is carried to the acid bag, fuses with it,
 *              and the cutters take it apart at pH 5. The pieces pass out into
 *              the cell. The bag is a lysosome: a bacterium ends here, in pieces.
 *   1 Out    - a hormone, a cutter, a bit of new fence, packed on the workshop
 *              floor, carried to the outer wall, fused from the inside, spilled
 *              outside, and its wall becomes part of the surface.
 *   2 Both   - the two legs run together and the size holds: in to the bag, out
 *              from the floor, the two rates equal.
 *   3 Sum    - the two takeaways, as chips.
 *
 * Canvas: the same reason as the observe scene - bubbles fusing, a load
 * spilling past the wall and a face that changes are motion, not a diagram.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, mix } from '../shared/StoryKit.js';
import { drawCellFace } from '../L05-03-01/MacrophageKit.js';
import {
  Budget, LAY_SIDE, VES_R, VES_PCT, drawBody, drawCell, drawAcidBag, drawBagRing, drawFloor,
  drawBubble, drawBuds, drawOuts, drawLeg, drawLegCard, pileSlot, fitK, fitPt, inCol,
  LEG_IN_ORDER, LEG_OUT_ORDER,
} from './MembraneKit.js';

const S_BAG = 0, S_WALL = 1, S_BOTH = 2, S_SUM = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_BAG, dwellMs: null }],
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
];
const L = LAY_SIDE;
const LOOP_S = 9;                    // how long the two legs run together on beat 2
const CHIP_BAG = (c) => c.warning;
const CHIP_FLOOR = (c) => c.s5;
const CHIP_IN = (c) => c.s2;
const CHIP_OUT = (c) => c.s1;

export class MembraneBudgetSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One cell in cross-section, with both of its legs played out. A swallowed bubble is carried to the acid bag ' +
    'and fuses with it; inside, at pH 5, the cutters take it into sugars, amino acids and fatty acids, which ' +
    'pass out through the bag wall into the cell, so a swallowed bacterium ends in pieces. The other leg runs ' +
    'the other way: a hormone, a digestive cutter and a bit of new fence are packed into a bubble on the ' +
    'workshop floor, the bubble is carried to the outer wall, fuses with it from the inside, its load spills ' +
    'outside and its own wall becomes part of the surface. With both legs running at the same rate the cell\'s ' +
    'size does not change, so wall in and wall out match: it is the rates that balance, not one wall going round.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play this leg again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Budget({ layout: L });
    this._loopT = 0;
    this._done = { in: -1, out: -1 };
    this._doneDir = 'in';
    this._sumAge = -1;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._loopT = 0;
    this._done = { in: -1, out: -1 };
    this._doneDir = stage === S_WALL ? 'out' : 'in';
    this._sumAge = -1;
    if (stage === S_BAG) {
      this._m.reset({ nIn: 4, nOut: 4, waiting: 4 });
      this._m.followIn();
    } else if (stage === S_WALL) {
      this._m.reset({ nIn: 4, nOut: 4, waiting: 2, delivered: 4 });
      this._m.followOut();
    } else if (stage === S_BOTH) {
      this._m.reset({ rIn: 3, rOut: 3, running: true });
      this._loopT = LOOP_S;
    } else {
      this._m.reset({ nIn: 6, nOut: 6, waiting: 2, delivered: 6 });
      this._sumAge = 0;
    }
  }

  // -- Controls -----------------------------------------------------------------

  isControlHidden() { return this.stage === S_BOTH || this.stage === S_SUM; }
  isControlDisabled() { return !!this._m.leg; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'again') return;
    if (this.stage === S_BAG) this._m.followIn();
    else if (this.stage === S_WALL) this._m.followOut();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._m.leg) return;
    const k = fitK(L, this._m.rPx);
    if (this.stage === S_BAG) {
      const bag = fitPt(L, k, L.bag);
      if (Math.hypot(p.x - bag.x, p.y - bag.y) < bag.r + 40) { this._m.followIn(); this.requestUiUpdate?.(); }
    } else if (this.stage === S_WALL) {
      const f = fitPt(L, k, L.floor);
      if (Math.hypot(p.x - f.x, p.y - f.y) < f.r + 50) { this._m.followOut(); this.requestUiUpdate?.(); }
    }
  }

  // -- Frame --------------------------------------------------------------------

  update(d) {
    for (const e of this._m.step(d)) {
      if (e === 'leg-in:done') { this._done.in = 0; this._doneDir = 'in'; this.celebrate(L.bag.x, L.bag.y, 9); }
      else if (e === 'leg-out:done') {
        this._done.out = 0;
        this._doneDir = 'out';
        const a = L.fuse;
        this.celebrate(L.cell.x + Math.cos(a) * L.cell.r, L.cell.y + Math.sin(a) * L.cell.r, 9);
      }
    }
    if (this._loopT > 0) {
      this._loopT = Math.max(0, this._loopT - d);
      if (this._loopT === 0) this._m.running = false;
    }
    for (const key of ['in', 'out']) if (this._done[key] >= 0 && this._done[key] < 1.6) this._done[key] += d;
    if (this._sumAge >= 0 && this._sumAge < 1.8) this._sumAge += d;
  }

  busy() { return this._m.busy || this._loopT > 0; }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._m;
    const k = fitK(L, m.rPx);
    drawBody(ctx, c);
    drawCell(ctx, c, L, { t, r: m.rPx });
    const leg = m.leg;
    const bagOpen = leg && leg.dir === 'in' && (leg.phase === 'cut' || leg.phase === 'out');
    const bag = fitPt(L, k, L.bag);
    drawAcidBag(ctx, c, bag, t, { ring: !bagOpen, cut: leg && leg.dir === 'in' ? leg.cut : 0 });
    if (leg && leg.dir === 'in') drawLeg(ctx, c, L, m, t);
    if (bagOpen) drawBagRing(ctx, c, bag);
    const bud = leg && leg.dir === 'out' && leg.phase === 'bud' ? leg.u * 0.9 : 0;
    drawFloor(ctx, c, fitPt(L, k, L.floor), t, { bud });
    if (leg && leg.dir === 'out') drawLeg(ctx, c, L, m, t);
    const hide = leg && leg.dir === 'in' ? pileSlot(L, leg.i, k) : null;
    for (let i = 0; i < Math.min(m.waiting, L.pile.max); i++) {
      const p = pileSlot(L, i, k);
      if (hide && Math.abs(p.x - hide.x) < 2 && Math.abs(p.y - hide.y) < 2) continue;
      drawBubble(ctx, c, p.x, p.y, VES_R, inCol(c));
    }
    drawCellFace(ctx, c, fitPt(L, k, L.face).x, fitPt(L, k, L.face).y, L.face.s, m.mood, t);
    drawBuds(ctx, c, L, m, t);
    drawOuts(ctx, c, L, m, t);
    this._cards(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The two leg cards: what has been ticked off on each leg so far. */
  _cards(ctx, c) {
    const g = this._m.leg;
    const stepOf = (order, dir) => {
      if (this.stage === S_SUM || this.stage === S_BOTH) return 9;
      if (this._done[dir] >= 0) return 9;         // this leg has played out
      if (!g || g.dir !== dir) return 0;
      return order.indexOf(g.phase) + 1;
    };
    drawLegCard(ctx, c, L.cardA, 'in', { hot: this.stage === S_BAG, step: stepOf(LEG_IN_ORDER, 'in') });
    drawLegCard(ctx, c, L.cardB, 'out', { hot: this.stage === S_WALL, step: stepOf(LEG_OUT_ORDER, 'out') });
  }

  /** Chips: the part names, the step being played, and the two takeaways. */
  _chips(ctx, c, t) {
    const m = this._m;
    const k = fitK(L, m.rPx);
    const g = m.leg;
    if (this.stage === S_BAG || this.stage === S_BOTH) {
      const bag = fitPt(L, k, L.bag);
      const ch = pill(ctx, c, 'the acid bag', bag.x, bag.y - bag.r - 22, { bg: CHIP_BAG(c), size: 14 });
      leader(ctx, ch.x0 + ch.w / 2, ch.y0 + ch.h, bag.x, bag.y - bag.r + 5, c.labelMuted, 0.7);
    }
    if (this.stage === S_WALL) {
      const a = L.fuse;
      const fx = L.cell.x + Math.cos(a) * L.cell.r, fy = L.cell.y + Math.sin(a) * L.cell.r;
      const wc = pill(ctx, c, 'the outer wall', fx - 14, fy - 42, { bg: CHIP_OUT(c), size: 14, align: 'right' });
      leader(ctx, wc.x0 + wc.w + 2, fy - 42, fx - 10, fy - 12, c.labelMuted, 0.7);
    }
    if (this.stage === S_BAG || this.stage === S_WALL) {
      const f = fitPt(L, k, L.floor);
      const fc = pill(ctx, c, 'the workshop floor', 210, 470, { bg: CHIP_FLOOR(c), size: 14 });
      leader(ctx, fc.x0 + fc.w / 2, fc.y0 - 2, f.x, f.y - f.r - 4, c.labelMuted, 0.7);
      // the verdict lands as the leg ends, so it is drawn before the early
      // return that waits for the learner to ask for the leg again
      if (this._done[this._doneDir] >= 0) {
        const p = popAt(this._done[this._doneDir], 0.1);
        if (p) {
          pill(ctx, c, this._doneDir === 'out' ? `wall back: ${VES_PCT.toFixed(1)}%` : 'in pieces, not whole',
            250, 150, { bg: c.good, size: 15, ...p });
        }
      }
      if (!g) {
        pill(ctx, c, 'play this leg again', 336, L.chipY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const words = g.dir === 'in'
        ? ['leaves the pile', 'carried to the bag', 'fuses with it', 'cut into pieces', 'pieces out to the cell']
        : ['on the workshop floor', 'carried to the wall', 'meets the wall', 'fuses from inside',
          'its load spills out', 'its wall joins the cell'];
      const order = g.dir === 'in' ? LEG_IN_ORDER : LEG_OUT_ORDER;
      pill(ctx, c, words[order.indexOf(g.phase)], 336, L.chipY,
        { bg: g.dir === 'in' ? CHIP_IN(c) : CHIP_OUT(c), size: 15, ...(popAt(g.t, 0.04) || {}) });
    }
    if (this.stage === S_BOTH) {
      pill(ctx, c, 'in and out at the same rate', 210, 96, { bg: c.s5, size: 15, ...(popAt(this.age, 0.3) || {}) });
      // the two rates only match once the run has been watched out
      const p = popAt(this.age - LOOP_S, 0.1);
      if (p) pill(ctx, c, `in ${m.wallInPct.toFixed(1)} = out ${m.wallOutPct.toFixed(1)}%/min`, 210, 128,
        { bg: c.good, size: 15, ...p });
    }
    if (this.stage === S_SUM) {
      const lines = [
        ['wall in = wall out', c.good, 0.15, 250, 462],
        ['a bacterium ends in pieces', c.s2, 0.55, 200, 500],
        ['exocytosis: out of the cell', c.s1, 0.95, 470, 500],
      ];
      for (const [txt, col, at, x, y] of lines) {
        const p = popAt(this._sumAge, at);
        if (p) pill(ctx, c, txt, x, y, { bg: col, size: 15, ...p });
      }
      const bag = fitPt(L, k, L.bag);
      pill(ctx, c, 'the acid bag', bag.x, bag.y - bag.r - 22, { bg: CHIP_BAG(c), size: 14 });
    }
  }
}
