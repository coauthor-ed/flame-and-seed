/**
 * BeadLinkerScene-flip-labelled - blk-l04-04-04-s04 (explain). Five beats, one
 * per paragraph, each naming the part of the picture the paragraph is about:
 *
 *   0 ledger - rice and cellulose side by side with a bond ledger beside them:
 *              same bonds, same count, same energy, same mass, same elements,
 *              same grips. Six ticks, and nothing to tell them apart.
 *   1 gut    - the two chains take their turn through the cutter. The alpha one
 *              is gripped and cut, the beta one slides off. A zoom on one link
 *              shows where the whole difference lives: one oxygen, on the other
 *              side of the ring.
 *   2 seed   - the moong seed in section: a coil of starch inside, a wall of
 *              cellulose round it, and the cutter at one and not the other.
 *   3 shape  - the sentence as two chips, and a slot that takes the right shape
 *              and turns the wrong one away.
 *   4 next   - the ladder this rung stands on, and the one it opens.
 *
 * Canvas, not DOM: the evidence on every beat is a drawn chain, a drawn cutter
 * or a drawn seed, and a table of cards cannot show the shape - which is the
 * one thing the paragraph is about. Labels are chips only.
 * CONTINUOUS = false: each beat runs one short replay on entry and then rests.
 * Helpers in BeadLinkerKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, rr, mix, font } from '../shared/StoryKit.js';
import { drawBalance, grams } from '../shared/LabKit.js';
import {
  L, GUT, Passes, STEP_S, drawBench, drawPanel, drawTube, drawCutter, drawSlip,
  drawChain, drawLinkZoom, drawSlot, drawMoong, drawLadder, drawTick, drawCross,
  pill, popAt, kjText, PLATE_G, PLATE_KJ,
} from './BeadLinkerKit.js';

const S_LEDGER = 0, S_GUT = 1, S_SEED = 2, S_SHAPE = 3, S_NEXT = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_LEDGER, dwellMs: null }],
  [{ idx: S_GUT, dwellMs: null }],
  [{ idx: S_SEED, dwellMs: null }],
  [{ idx: S_SHAPE, dwellMs: null }],
  [{ idx: S_NEXT, dwellMs: null }],
];

const ROUND_S = 4.4;    // the seed beat: the cutter tries the wall, then the inside, twice
const DROP_S = 2.0;     // the shape beat: the chain that fits falls in, the other is turned away
const CHIP = 15;

const LEDGER = { x: 424, y: 56, w: 232, h: 300, rows: [110, 150, 190, 230, 270, 310] };
const CARD_A = { x: 24, y: 56, w: 396, h: 104 };
const CARD_B = { x: 24, y: 176, w: 396, h: 104 };
const ZOOM = { x: 24, y: 56, w: 296, h: 172 };
const ANSWER = { x: 344, y: 56, w: 312, h: 172 };
const GTUBE = { x: 56, y: 286, w: 568, h: 116 };
const GY = 344;
const SEED = { x: 232, y: 250, s: 1.5 };
const SLOT = { x: 190, y: 344, w: 300, h: 28 };
const LADDER = { x: 290, base: 424, w: 230, h: 92 };

export class BeadLinkerSceneFlipLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: one replay per beat, then still
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Rice starch and cellulose side by side. A bond ledger cannot tell them apart: same bonds, same count, same ' +
    'energy on burning, same mass, same elements, same grips, six ticks. The gut can: the cutter that snips alpha ' +
    'links grips the rice chain and cuts it, and slides off the cellulose chain untouched, and the whole difference ' +
    'is one oxygen on the other side of the ring: alpha points it down, beta points it up, the same bead turned over. ' +
    'A moong seed in section keeps starch inside its own wall, and its own cutters are shaped for alpha, so they ' +
    'slide off that wall. Energy is not food; food is energy in a shape your cutters fit. The next rung is ' +
    'nitrogen, and the molecules that do the cutting.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Chain:', options: [
      { value: 'rice', label: 'rice, alpha' },
      { value: 'cellulose', label: 'cellulose, beta' },
    ] },
    { type: 'button', id: 'again', label: 'Send it through' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sample = 'rice';
    this._pass = new Passes([
      { flip: 0, cut: true, label: 'rice, alpha' },
      { flip: 1, cut: false, label: 'cellulose, beta' },
    ]);
    this._round = 0;      // the seed beat's cutter, seconds into its round trip
    this._drop = 0;       // the shape beat's two falls
    this._won = false;
    this._found = -1;
  }

  get _beta() { return this._sample === 'cellulose'; }

  enter(stage) {
    this._pass.reset();
    this._round = 0;
    this._drop = 0;
    this._won = false;
    this._found = -1;
    if (stage === S_GUT) this._pass.start();
  }

  getControlValue(id) { return id === 'sample' ? this._sample : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') this._sample = value;
    else if (id === 'again') this.enter(this.stage);
    this.requestUiUpdate?.();
  }

  update(d) {
    const stage = this.stage;
    this._pass.advance(d);
    // both of these are one replay and then still: they stop on their own, so a
    // parked scene and a still-running one finish in the same place
    if (stage === S_SEED) this._round = Math.min(ROUND_S, this._round + d);
    if (stage === S_SHAPE) this._drop = Math.min(DROP_S, this._drop + d);
    if (stage === S_SHAPE && !this._won && this._drop > 1.0) {
      this._won = true;
      this._found = 0;
      this.celebrate(SLOT.x + SLOT.w / 2, SLOT.y + 40, 26);
    }
    if (this._found >= 0 && this._found < 1) this._found = Math.min(1, this._found + d);
  }

  busy() {
    if (this.stage === S_GUT) return this._pass.running;
    if (this.stage === S_SEED) return this._round < ROUND_S;
    if (this.stage === S_SHAPE) return this._drop < DROP_S || this._popping();
    return false;
  }

  _popping() { return this._found >= 0 && this._found < 1; }

  // -- the picture ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c);
    this._topStrip(ctx, c, t);
    switch (this.stage) {
      case S_LEDGER: this._ledger(ctx, c, t); break;
      case S_GUT: this._gut(ctx, c, t); break;
      case S_SEED: this._seed(ctx, c, t); break;
      case S_SHAPE: this._shape(ctx, c, t); break;
      default: this._next(ctx, c, t); break;
    }
    this._chips(ctx, c, t);
  }

  _topStrip(ctx, c, t) {
    const what = {
      [S_LEDGER]: 'the bond ledger',
      [S_GUT]: 'the gut can tell',
      [S_SEED]: 'same bead, two jobs',
      [S_SHAPE]: 'shape is the whole story',
      [S_NEXT]: 'the ladder',
    }[this.stage];
    pill(ctx, c, what, 16, L.top, { bg: c.accent, size: CHIP, align: 'left' });
    const q = popAt(this.age, 0.2);
    pill(ctx, c, this._beta ? 'cellulose, beta' : 'rice, alpha', 664, L.top,
      { bg: this._beta ? c.s5 : c.s1, size: CHIP, align: 'right', ...(q ?? {}) });
  }

  /** Beat 0: the ledger, and the two chains it cannot tell apart. */
  _ledger(ctx, c, t) {
    const cards = [
      { box: CARD_A, flip: 0, name: 'rice \u00b7 starch \u00b7 alpha', tint: c.s1 },
      { box: CARD_B, flip: 1, name: 'cellulose \u00b7 beta', tint: c.s5 },
    ];
    cards.forEach((cd, i) => {
      const on = i === (this._beta ? 1 : 0);
      drawPanel(ctx, c, cd.box.x, cd.box.y, cd.box.w, cd.box.h, null,
        { tint: on ? cd.tint : c.s5, line: on ? mix(c.bgSurface, cd.tint, 0.7) : null });
      drawChain(ctx, c, {
        x0: cd.box.x + 22, y: cd.box.y + 44, w: cd.box.w - 44, n: 10, flip: cd.flip,
        s: 0.86, dim: !on,
      });
      pill(ctx, c, cd.name, cd.box.x + 20, cd.box.y + cd.box.h - 18,
        { bg: on ? cd.tint : c.labelMuted, size: 14, align: 'left' });
    });
    drawPanel(ctx, c, LEDGER.x, LEDGER.y, LEDGER.w, LEDGER.h, 'bond ledger', { tint: c.s3 });
    ['bonds', 'count', 'energy', 'mass', 'elements', 'grips'].forEach((r, i) => {
      const y = LEDGER.rows[i];
      const q = popAt(this.age, 0.3 + i * 0.14);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r, LEDGER.x + 18, y);
      if (q) drawTick(ctx, LEDGER.x + LEDGER.w - 26, y, 9, c.good);
    });
    // the balance, which cannot tell them apart either
    drawBalance(ctx, c, 152, 392, PLATE_G, { s: 0.6 });
    pill(ctx, c, `both ${grams(PLATE_G)}`, 344, 404, { bg: c.s3, size: 14 });
    pill(ctx, c, `both ${kjText(PLATE_KJ)} kJ`, 344, 362, { bg: c.warning, size: 14 });
  }

  /** Beat 1: the two chains take their turn through the cutter. */
  _gut(ctx, c, t) {
    drawTube(ctx, c, { tube: GTUBE });
    const p = this._pass;
    ctx.save();
    rr(ctx, GTUBE.x + 3, GTUBE.y + 3, GTUBE.w - 6, GTUBE.h - 6, (GTUBE.h - 6) / 2);
    ctx.clip();
    // the phase is shifted half a chain to the left, so the tube is full of
    // chain for the whole replay instead of emptying out from the left
    drawChain(ctx, c, {
      x0: GUT.x0, y: GY, w: (GUT.n - 1) * GUT.dx, n: GUT.n, flip: p.cur.flip,
      phase: p.belt - 12 * GUT.dx, cullX: [GTUBE.x, GTUBE.x + GTUBE.w],
    });
    ctx.restore();
    drawCutter(ctx, c, GUT.cutX, GY + 2, 1.1, { grip: p.gripping ? 1 : 0, slip: p.slipping ? 1 : 0 });
    if (p.slipping) drawSlip(ctx, c, GUT.cutX + 32, GY);

    // the zoom: the whole difference, on one link
    drawPanel(ctx, c, ZOOM.x, ZOOM.y, ZOOM.w, ZOOM.h, 'one link, drawn big', { tint: c.s1 });
    const zy = ZOOM.y + 76;
    drawLinkZoom(ctx, c, ZOOM.x + 74, zy, 28, 0);
    drawLinkZoom(ctx, c, ZOOM.x + 222, zy, 28, 1);
    pill(ctx, c, 'alpha', ZOOM.x + 74, zy + 52, { bg: c.s1, size: 14 });
    pill(ctx, c, 'beta', ZOOM.x + 222, zy + 52, { bg: c.s5, size: 14 });
    pill(ctx, c, 'the other side of the ring', ZOOM.x + ZOOM.w / 2, ZOOM.y + ZOOM.h - 18,
      { bg: c.accent, size: 14, ...(popAt(this.age, 0.5) ?? {}) });

    // the gut's answer, one row per chain, as each one has its turn
    drawPanel(ctx, c, ANSWER.x, ANSWER.y, ANSWER.w, ANSWER.h, 'the gut says', { tint: c.s3 });
    const rows = [
      { y: ANSWER.y + 84, name: 'rice, alpha', verdict: 'cut free', cut: true },
      { y: ANSWER.y + 140, name: 'cellulose, beta', verdict: 'slides off', cut: false },
    ];
    rows.forEach((r, i) => {
      const done = p.finished.length > i;
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.fillStyle = done ? c.label : c.labelMuted;
      ctx.fillText(r.name, ANSWER.x + 18, r.y);
      if (!done) return;
      ctx.fillStyle = c.label;
      ctx.textAlign = 'right';
      ctx.fillText(r.verdict, ANSWER.x + ANSWER.w - 38, r.y);
      if (r.cut) drawTick(ctx, ANSWER.x + ANSWER.w - 22, r.y, 9, c.good);
      else drawCross(ctx, ANSWER.x + ANSWER.w - 22, r.y, 9, c.bad);
    });
  }

  /** Beat 2: the seed in section, and the cutter at one wall and the other. */
  _seed(ctx, c, t) {
    const u = (this._round % 2.2) / 2.2;
    const atWall = u < 0.5;
    const wx = SEED.x + 60, wy = SEED.y - 34;
    const ix = SEED.x - 34, iy = SEED.y + 14;
    const p = atWall ? { x: wx, y: wy } : { x: ix, y: iy };
    drawMoong(ctx, c, SEED.x, SEED.y, SEED.s, {});
    const grip = atWall ? 0 : (u > 0.62 && u < 0.92 ? 1 : 0);
    drawCutter(ctx, c, p.x, p.y, 0.85, { grip, slip: atWall && u > 0.25 && u < 0.45 ? 1 : 0 });
    if (atWall && u > 0.25 && u < 0.45) drawSlip(ctx, c, wx + 28, wy);
    pill(ctx, c, 'wall \u00b7 cellulose \u00b7 beta', SEED.x, 122, { bg: c.s5, size: CHIP });
    pill(ctx, c, 'inside \u00b7 starch \u00b7 alpha', SEED.x, 382, { bg: c.s1, size: CHIP });
    const B = { x: 430, y: 130, w: 226, h: 206 };
    drawPanel(ctx, c, B.x, B.y, B.w, B.h, 'the seed', { tint: c.s3 });
    drawTick(ctx, B.x + 32, B.y + 76, 9, c.good);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('eats the inside', B.x + 50, B.y + 76);
    drawCross(ctx, B.x + 32, B.y + 128, 9, c.bad);
    ctx.fillText('cannot eat the wall', B.x + 50, B.y + 128);
    pill(ctx, c, 'the cutter fits one', B.x + B.w / 2, B.y + 172,
      { bg: c.s3, size: 14, ...(popAt(this.age, 0.4) ?? {}) });
  }

  /** Beat 3: the sentence, and a slot that only one shape goes into. */
  _shape(ctx, c, t) {
    const q = popAt(this.age, 0.2);
    pill(ctx, c, 'energy is not food', 200, 90, { bg: c.warning, size: 18, display: true, ...(q ?? {}) });
    pill(ctx, c, 'food is energy in a shape your cutters fit', 420, 138,
      { bg: c.good, size: CHIP, ...(q ?? {}) });
    const drop = this._drop;
    drawSlot(ctx, c, SLOT.x, SLOT.y, SLOT.w, SLOT.h, { hot: drop > 0.2 && drop < 1.05 });
    // the chain that fits: it drops in, and the lips close over its ends
    const u1 = Math.max(0, Math.min(1, drop / 1.0));
    const fy = 188 + (SLOT.y + 10 - 188) * (1 - (1 - u1) * (1 - u1));
    ctx.save();
    rr(ctx, SLOT.x - 10, 168, SLOT.w + 20, SLOT.y - 150, 7);
    ctx.clip();
    drawChain(ctx, c, { x0: SLOT.x + 30, y: fy, w: SLOT.w - 60, n: 7, flip: this._beta ? 1 : 0, s: 1 });
    ctx.restore();
    // the other shape: it falls past the lip, hits it, and is turned away
    const u2 = Math.max(0, Math.min(1, (drop - 1.15) / 0.8));
    const hit = SLOT.y - 22;
    const y2 = u2 < 0.5
      ? 188 + (hit - 188) * (u2 / 0.5) ** 2
      : hit - 80 * Math.sin(((u2 - 0.5) / 0.5) * Math.PI);
    ctx.save();
    rr(ctx, 496, 168, 180, 240, 7);
    ctx.clip();
    drawChain(ctx, c, {
      x0: 520 + u2 * 34, y: y2, w: 108, n: 4, flip: this._beta ? 0 : 1, s: 0.82,
    });
    ctx.restore();
    if (u2 >= 1) {
      drawTick(ctx, 250, 378, 10, c.good);
      pill(ctx, c, 'the shape fits', 250, 412, { bg: c.good, size: CHIP });
    }
    if (u2 > 0.1) {
      drawCross(ctx, 574, 348, 10, c.bad);
      pill(ctx, c, 'the other does not', 574, 382, { bg: c.bad, size: CHIP });
    }
  }

  /** Beat 4: this rung, and the one it opens. */
  _next(ctx, c, t) {
    const q = popAt(this.age, 0.4);
    // the cutter, unnamed until the next rung: what it is made of is tomorrow's
    drawCutter(ctx, c, 112, 244, 1.2, { grip: 0, slip: 0 });
    pill(ctx, c, 'what is it made of?', 112, 322, { bg: c.warning, size: CHIP, ...(q ?? {}) });
    pill(ctx, c, 'the next rung', 356, 140, { bg: c.accent, size: 18, display: true, ...(q ?? {}) });
    pill(ctx, c, 'and the molecules that cut', 356, 188, { bg: c.warning, size: CHIP, ...(q ?? {}) });
    drawLadder(ctx, c, {
      x: LADDER.x, base: LADDER.base, w: LADDER.w, h: LADDER.h, labels: ['shape', 'nitrogen'],
    });
    // a dashed climb from the rung we are on to the one it opens
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(LADDER.x + 40, LADDER.base - LADDER.h - 8);
    ctx.lineTo(LADDER.x + LADDER.w + 24, LADDER.base - LADDER.h * 2 + 18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /** One chip row per beat, under the picture. */
  _chips(ctx, c, t) {
    const st = this.stage;
    const p = this._popping() ? popAt(this._found, 0) : null;
    if (st === S_LEDGER) {
      pill(ctx, c, 'the ledger cannot tell them apart', 300, L.chip1, { bg: c.labelMuted, size: CHIP });
      pill(ctx, c, 'six ticks, no difference', 490, L.chip2, { bg: c.s3, size: 14 });
      return;
    }
    if (st === S_GUT) {
      const f = this._pass.finished;
      if (f.length > 0) {
        pill(ctx, c, 'alpha: cut free', 270, L.chip1,
          { bg: c.good, size: CHIP, ...(popAt(this.age, STEP_S + 0.1) ?? {}) });
      }
      if (f.length > 1) {
        pill(ctx, c, 'beta: slides off', 500, L.chip1,
          { bg: c.bad, size: CHIP, ...(popAt(this.age, STEP_S * 2 + 0.1) ?? {}) });
      }
      if (f.length < 2) {
        pill(ctx, c, 'sending it through', 340, L.chip2,
          { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
      }
      return;
    }
    if (st === S_SEED) {
      pill(ctx, c, 'the same bead, both jobs', 290, L.chip1, { bg: c.s1, size: CHIP });
      pill(ctx, c, 'sorted by shape', 490, L.chip2, { bg: c.warning, size: 14 });
      return;
    }
    if (st === S_SHAPE) {
      pill(ctx, c, 'shape is the whole story', 300, L.chip1, { bg: c.warning, size: CHIP, ...(p ?? {}) });
      pill(ctx, c, 'the same bead, turned over', 500, L.chip2, { bg: c.good, size: 14, ...(p ?? {}) });
      return;
    }
    pill(ctx, c, 'shape decides what fits', 290, L.chip1, { bg: c.labelMuted, size: CHIP, ...(p ?? {}) });
    pill(ctx, c, 'tomorrow we make paneer', 500, L.chip2, { bg: c.s3, size: 14, ...(p ?? {}) });
  }
}
