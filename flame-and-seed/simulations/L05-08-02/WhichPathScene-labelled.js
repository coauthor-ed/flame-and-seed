/**
 * WhichPathScene-labelled - blk-l05-08-02-s03 (explain). The two fermentation
 * paths side by side, one paragraph per beat: the lactate path in the dahi and
 * the sprinting muscle, the ethanol path in the batter and the dough, then the
 * two together, then the summary, then the trip to the liver.
 *
 * Beats (splitSteps() counts 5):
 *   0 Dahi and muscle - the left Lens runs the lactate path. Sour, no gas, no
 *                       alcohol. Three carbons in, three out.
 *   1 Batter and dough - the right Lens runs the ethanol path. Gas and a faint
 *                       alcohol smell. Three in, two out plus a gas.
 *   2 Two ways         - both run together, synced. Both hand NAD+ back, and
 *                       neither makes a coin.
 *   3 The short line   - the two verdicts, and that both empty the buckets.
 *   4 The liver        - the lactate goes to the liver, and glucose comes back.
 *
 * Canvas: two magnified skeletons taking the same three tokens, one at a time,
 * are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, darken, lighten, ellipse, drawWall } from '../shared/StoryKit.js';
import {
  FermentRun, RoundTrip,
  drawLensFrame, clipLens, drawFermentStage, drawPathTags, drawLensLid, drawSugarBar, drawLiver,
} from './WhichPathKit.js';

const S_DAHI = 0, S_DOUGH = 1, S_BOTH = 2, S_VERDICT = 3, S_LIVER = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_DAHI, dwellMs: null }],
  [{ idx: S_DOUGH, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_VERDICT, dwellMs: null }],
  [{ idx: S_LIVER, dwellMs: null }],
];

/** Two lenses, one over each group, in the 680x520 design space. */
const LAY = {
  headY: 26,
  lens: [{ x: 185, y: 244, r: 140 }, { x: 495, y: 244, r: 140 }],
  groupY: 400,
  claimY: 442,
  footY: 486,
  liver: { x: 495, y: 244, s: 1.5 },
  trip: { ax: 185, ay: 400, bx: 495, by: 214 },
};

const GROUP = [
  { key: 'lactate', label: 'dahi, calf muscle', claim: 'sour, no gas, no alcohol', col: 's3' },
  { key: 'ethanol', label: 'batter, dough', claim: 'gas, a faint alcohol smell', col: 's1' },
];

/** One title chip per beat, naming the paragraph this frame is on. */
const TITLE = [
  'dahi and the sprinting muscle',
  'batter and dough',
  'two ways to empty a bucket',
  'two ways to dump the electrons',
  'the liver round trip',
];

export class WhichPathSceneLabelled extends StoryScene {
  static CONTINUOUS = false;    // both runs have an end; busy() covers them while they play
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'The two ways a cell can empty its NAD+ bucket, side by side. On the left, the lactate path: two ' +
    'electrons and a hydrogen ion land on the middle carbon, the bond there becomes a hydroxyl, and all three ' +
    'carbons are kept, so the product is lactate, sour, with no gas. On the right, the ethanol path: one carbon ' +
    'leaves as carbon dioxide first, and the two-carbon piece that is left takes the same three tokens, so the ' +
    'product is ethanol and a gas. Both hand NAD+ back and neither makes an ATP coin. The lactate can be rebuilt ' +
    'into glucose by the liver; the carbon that left as gas cannot.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run both again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._left = new FermentRun({ path: 'lactate', x: LAY.lens[0].x, y: LAY.lens[0].y });
    this._right = new FermentRun({ path: 'ethanol', x: LAY.lens[1].x, y: LAY.lens[1].y });
    this._trip = new RoundTrip(LAY.trip);
    this._shownAt = -1;   // seconds since the summary confetti went off
    this._doneAt = -1;    // seconds since the last run finished
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._trip.reset();
    this._shownAt = -1;
    this._doneAt = -1;
    if (stage === S_DAHI) {
      this._left.reset();
      this._right.reset();
      this._left.begin();
    } else if (stage === S_DOUGH) {
      this._left.reset();
      this._left.runToEnd();
      this._right.reset();
      this._right.begin();
    } else if (stage === S_BOTH) {
      this._left.reset();
      this._right.reset();
      this._left.begin();
      this._right.begin();
    } else if (stage === S_VERDICT) {
      this._left.reset();
      this._right.reset();
      this._left.runToEnd();
      this._right.runToEnd();
    } else {
      this._left.reset();
      this._left.runToEnd();
      this._right.reset();
      this._trip.begin();
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LIVER; }
  isControlDisabled() { return this._left.busy || this._right.busy || this._trip.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._left.reset();
      this._right.reset();
      this._left.begin();
      this._right.begin();
      this.requestUiUpdate?.();
    }
  }

  // -- Pointer: either Lens can be replayed on its own -------------------------------

  pointerUp(p) {
    if (this.stage === S_LIVER) return;
    for (let i = 0; i < LAY.lens.length; i++) {
      const L = LAY.lens[i];
      if (Math.hypot(p.x - L.x, p.y - L.y) > L.r) continue;
      if (i === 0 && this.stage !== S_DOUGH) { this._left.reset(); this._left.begin(); }
      else if (i === 1 && this.stage !== S_DAHI) { this._right.reset(); this._right.begin(); }
      this.requestUiUpdate?.();
      return;
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this._left.busy) this._left.step(d);
    if (this._right.busy) this._right.step(d);
    if (this._trip.busy) this._trip.step(d);
    if (!this._left.busy && !this._right.busy && this._doneAt < 0) this._doneAt = 0;
    if (this.stage === S_VERDICT && this._shownAt < 0 && this.age > 0.8) {
      this._shownAt = 0;
      this.celebrate(340, 300, 30);
    }
    for (const k of ['_shownAt', '_doneAt']) if (this[k] >= 0 && this[k] < 3) this[k] += d;
  }

  busy() {
    if (this._left.busy || this._right.busy || this._trip.busy) return true;
    for (const k of ['_shownAt', '_doneAt']) if (this[k] >= 0 && this[k] < 1.2) return true;
    return false;
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, TITLE[this.stage], 18, LAY.headY, { bg: c.s5, size: 15, align: 'left' });
    if (this.stage === S_LIVER) { this._drawLiverBeat(ctx, c, t); return; }
    this._drawLens(ctx, c, t, 0, this._left);
    this._drawLens(ctx, c, t, 1, this._right);
    this._drawClaim(ctx, c, t);
  }

  _drawLens(ctx, c, t, i, run) {
    const L = LAY.lens[i];
    // only the Lens the paragraph has not reached yet is still shut
    const closed = i === 1 && this.stage === S_DAHI;
    drawLensFrame(ctx, c, L.x, L.y, L.r, t);
    clipLens(ctx, c, L.x, L.y, L.r);
    if (closed) {
      ctx.restore();
      drawLensLid(ctx, c, L.x, L.y, L.r, t, null);
      return;
    }
    drawFermentStage(ctx, c, run, t);
    drawPathTags(ctx, c, run);
    ctx.restore();
    pill(ctx, c, GROUP[i].label, L.x, LAY.groupY, { bg: c[GROUP[i].col], size: 15 });
  }

  _drawClaim(ctx, c, t) {
    const stage = this.stage;
    const left = LAY.lens[0].x;
    const right = LAY.lens[1].x;
    if (stage === S_DAHI) {
      pill(ctx, c, GROUP[0].claim, left, LAY.claimY, { bg: c.s5, size: 15 });
      if (this._left.done) {
        const q = popAt(this._doneAt, 0);
        pill(ctx, c, '3 in, 3 out', left, LAY.footY, { bg: c.good, size: 16, ...q });
      }
      pill(ctx, c, 'tap to open', right, LAY.claimY,
        { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (stage === S_DOUGH) {
      pill(ctx, c, GROUP[1].claim, right, LAY.claimY, { bg: c.s5, size: 15 });
      if (this._right.done) {
        const q = popAt(this._doneAt, 0);
        pill(ctx, c, '3 in, 2 + gas', right, LAY.footY, { bg: c.good, size: 16, ...q });
      }
      pill(ctx, c, 'no gas, no smell', left, LAY.claimY, { bg: c.s3, size: 15 });
      pill(ctx, c, '3 carbons kept', left, LAY.footY, { bg: c.s3, size: 15 });
      return;
    }
    if (stage === S_BOTH) {
      pill(ctx, c, 'NAD+ back', left, LAY.claimY, { bg: c.s4, size: 15 });
      pill(ctx, c, 'NAD+ back', right, LAY.claimY, { bg: c.s4, size: 15 });
      if (this._left.done && this._right.done) {
        const q = popAt(this._doneAt, 0);
        pill(ctx, c, 'neither makes a coin', 340, LAY.footY, { bg: c.warning, size: 16, ...q });
      }
      return;
    }
    // S_VERDICT: the bold line, one chip under each Lens
    const q = this._shownAt >= 0 ? popAt(this._shownAt, 0) : null;
    pill(ctx, c, 'lactate: 3 carbons, sour', left, LAY.claimY, { bg: c.s3, size: 15, ...(q || {}) });
    pill(ctx, c, 'ethanol: 2 carbons, alcohol', right, LAY.claimY, { bg: c.s1, size: 15, ...(q || {}) });
    if (q) pill(ctx, c, 'both empty the buckets', 340, LAY.footY, { bg: c.good, size: 17, ...q });
  }

  // -- Beat 4: lactate to the liver, glucose back --------------------------------------

  _drawLiverBeat(ctx, c, t) {
    const L = LAY.lens[0];
    drawLensFrame(ctx, c, L.x, L.y, L.r, t);
    clipLens(ctx, c, L.x, L.y, L.r);
    drawFermentStage(ctx, c, this._left, t);
    ctx.restore();
    // the lactate on its way out; once it is inside the liver it is out of sight
    if (this._trip.atLiver <= 0) {
      const p = this._trip.outPos();
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y + 3, 14, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s3, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = c.s3;
      ctx.fill();
      ellipse(ctx, p.x - 5, p.y - 5, 4, 2, -0.5);
      ctx.fillStyle = lighten(c.s3, 0.55);
      ctx.fill();
      ctx.restore();
    }
    // the liver, and what it makes of the lactate
    const worked = this._trip.atLiver > 0;
    drawLiver(ctx, c, LAY.liver.x, LAY.liver.y, LAY.liver.s, { dim: !worked });
    pill(ctx, c, 'liver', LAY.liver.x, LAY.liver.y + 92, { bg: c.s4, size: 15 });
    if (worked) {
      const g = this._trip.backPos();
      drawSugarBar(ctx, c, g.x, g.y, 1.35);
      // the name sits beside the returning bar, clear of the lactate chip below
      pill(ctx, c, 'glucose', g.x + 92, g.y + 4, { bg: c.broth, size: 15 });
    }
    pill(ctx, c, 'lactate', LAY.lens[0].x, LAY.claimY, { bg: c.s3, size: 15 });
    pill(ctx, c, this._trip.done ? 'oxygen + coins' : 'with oxygen', LAY.lens[1].x, LAY.claimY,
      { bg: c.s5, size: 15 });
    if (this._trip.done) {
      pill(ctx, c, 'nothing wasted', 340, LAY.footY, { bg: c.good, size: 17 });
    } else {
      pill(ctx, c, 'to the liver', 340, LAY.footY, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }
}
