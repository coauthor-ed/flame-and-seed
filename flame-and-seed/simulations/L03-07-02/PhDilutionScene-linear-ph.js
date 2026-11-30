/**
 * PhDilutionScene-linear-ph - blk-l03-07-02-s06 (what-if). Kabir throws away the
 * ten-times scale and prints a plain count instead: one unit is a million
 * loose hydrogen ions per 550 million water molecules. The chemist's acid, nimbu
 * and blood all pile into the first unit of a 0-to-14 ruler - two of them on
 * the very same mark - while the counts beside them stay a hundred-odd times
 * apart. Turning the dial back to the ten-times scale spreads the three out and
 * the meter works again.
 *
 * Beats (splitSteps counts 3):
 *   0 setup - Kabir's plain scale with three samples and no readings at all.
 *             Controls hidden: the learner must predict first.
 *   1 run   - the "one step per unit" dial. ON piles the three marks into the
 *             first unit; OFF spreads them across the whole scale.
 *   2 nails - the count spans a hundred trillion, and only a ten-times-per-step
 *             scale fits that on one meter.
 *
 * Canvas: markers sliding along the ruler and the three vessels always
 * underneath. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha } from '../shared/StoryKit.js';
import {
  SAMPLES, countFor, fmtCount, liquidCol, drawPhMeter, drawBeaker, drawLemonSlice,
  drawRuler, drawBench, drawKabir,
} from './PhKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const RULER = { x: 44, y: 88, w: 592, h: 22 };
const THREE = [
  { key: 'acid', ph: 1.0, x: 150, meter: 94, beaker: [100, 200] },
  { key: 'nimbu', ph: 2.4, x: 340, meter: 284, beaker: [290, 390] },
  { key: 'blood', ph: 7.4, x: 530, meter: 474, beaker: [480, 580] },
];
const METER = { w: 112, h: 58 };
const B_TOP = 330, B_BOT = 470;
/** A plain unit: a million loose hydrogen ions per 550 million water molecules. */
const PLAIN_UNIT = 1e6;

export class PhDilutionSceneLinearPh extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if with a "one step per unit" dial. Off, the real ten-times pH scale puts the chemist\'s acid at 1.0, ' +
    'nimbu at 2.4 and blood at 7.4, and the three counts beside them, 1,000,000, 39,811 and 0.4 loose hydrogen ' +
    'ions for every 550 million water molecules, are all tellable apart. On, Kabir\'s plain count makes one unit a ' +
    'million ions, and all three samples fall into the first unit of the 0 to 14 scale: the acid reads 1.00, nimbu ' +
    '0.04 and blood 0.00, so nimbu and blood land on the very same mark. The hydrogen ion count spans a hundred ' +
    'trillion, and only a ten-times-per-step scale fits that on one meter.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'One step per unit: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'One step per unit: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._dialled = false;
    this._moveT = -1;
    this._seqAge = -9;
    this._fired = false;
    this._pos = { acid: 1.0, nimbu: 2.4, blood: 7.4 };
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    this.mode = 'on';
    this._dialled = stage !== S_RUN;
    this._moveT = -1;
    this._fired = false;
    // The pop-in stagger is measured from the moment this beat began, so it is
    // the same however the learner reached the beat.
    this._seqAge = this.clock;
    this._pos = { acid: 1.0, nimbu: 2.4, blood: 7.4 };
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }   // the learner predicts first
  isControlDisabled() { return this._moveT >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._moveT = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame --------------------------------------------------------------------------------

  busy() { return this._moveT >= 0; }

  update(d) {
    if (this._moveT >= 0) {
      this._moveT += d;
      if (this._moveT > 0.55) this._moveT = -1;
    }
  }

  /** 0..1 as the marks slide to their new places. */
  get _slide() { return this._moveT < 0 ? 1 : Math.min(1, this._moveT / 0.55); }

  /** Where a sample's mark sits now, easing toward the target the dial chose. */
  _at(key, ph) {
    const target = this.mode === 'on' ? countFor(ph) / PLAIN_UNIT : ph;
    const e = 1 - Math.pow(1 - this._slide, 3);
    return target * e + this._pos[key] * (1 - e);
  }

  _fire() {
    if (this._fired) return;
    this._fired = true;
    this.celebrate(340, 400, 28);
  }

  // -- Draw ---------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, B_BOT, 672);
    this._drawRulerBlock(ctx, c, t);
    for (const s of THREE) this._drawSample(ctx, c, t, s);
    drawKabir(ctx, c, 630, B_BOT, 0.5, this.mode === 'on' ? 'oops' : 'proud', t);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else if (this.stage === S_RUN) this._drawRun(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  _drawRulerBlock(ctx, c, t) {
    const plain = this.mode === 'on';
    pill(ctx, c, plain ? 'one step per unit' : 'each step is ten times', 44, 52, { bg: plain ? c.bad : c.good, size: 15, align: 'left' });
    drawRuler(ctx, c, RULER, {
      mode: plain ? 'plain' : 'log', numbers: true, ends: false, seven: !plain, neutral: null,
    });
    if (this.stage !== S_SETUP) {
      // on the plain count the two weak samples land on the same spot, so their
      // marks are stacked a little way down instead of hidden behind each other
      const ys = plain ? [0, 11, 22] : [0, 0, 0];
      for (let i = 0; i < THREE.length; i++) {
        const s = THREE[i];
        const v = this._at(s.key, s.ph);
        const x = RULER.x + 1 + (Math.max(0, Math.min(14, v)) / 14) * (RULER.w - 2);
        markDot(ctx, c, x, RULER.y + RULER.h + 2 + ys[i], c[SAMPLES[s.key].col]);
      }
    }
    if (plain) {
      pill(ctx, c, 'one unit = 1,000,000 ions', 500, 162, { bg: c.warning, size: 14 });
      if (this.stage !== S_SETUP) {
        pill(ctx, c, 'nimbu and blood: one mark', 190, 162, { bg: c.bad, size: 14 });
        dashed(ctx, 62, 122, 116, 158, alpha(c.bad, 0.9));
      }
    } else {
      pill(ctx, c, 'one step = ten times', 500, 162, { bg: c.good, size: 14 });
    }
  }

  _drawSample(ctx, c, t, s) {
    const d = SAMPLES[s.key];
    const liq = liquidCol(c, d.col);
    const depth = s.key === 'blood' ? 0.34 : 0.44;
    const surface = drawBeaker(ctx, c, { x0: s.beaker[0], x1: s.beaker[1], y0: B_TOP, y1: B_BOT },
      { depth, col: liq, t, bubbles: 3 });
    if (s.key === 'nimbu') drawLemonSlice(ctx, c, s.x - 26, surface + 18, 14);
    const read = this.stage === S_SETUP ? null : (this.mode === 'on' ? countFor(s.ph) / PLAIN_UNIT : s.ph);
    drawPhMeter(ctx, c, s.meter, 190, 0, {
      w: METER.w, h: METER.h,
      text: read == null ? '?' : (this.mode === 'on' ? read.toFixed(2) : read.toFixed(1)),
    });
    pill(ctx, c, d.name, s.x, B_BOT + 24, { bg: c[d.col], size: 15 });
    if (this.stage !== S_SETUP) {
      pill(ctx, c, fmtCount(countFor(s.ph)), s.x, 276, { bg: c.labelMuted, size: 14 });
    }
  }

  _drawSetup(ctx, c, t) {
    pill(ctx, c, 'predict: acid? nimbu? blood?', 340, 276, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawRun(ctx, c, t) {
    const plain = this.mode === 'on';
    pill(ctx, c, plain ? 'cannot tell them apart' : 'all three tellable', 636, 52,
      { bg: plain ? c.bad : c.good, size: 15, align: 'right' });
    if (!this._dialled) pill(ctx, c, 'turn the dial', 340, 312, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawNails(ctx, c, t) {
    const plain = this.mode === 'on';
    pill(ctx, c, plain ? 'cannot tell them apart' : 'all three tellable', 636, 52,
      { bg: plain ? c.bad : c.good, size: 15, align: 'right' });
    const seq = this.clock - this._seqAge;
    const a = popAt(seq, 0.2);
    if (a) pill(ctx, c, 'a hundred trillion, end to end', 200, 312, { bg: c.accent, size: 15, ...a });
    const b = popAt(seq, 0.7);
    if (b) pill(ctx, c, 'only ten times a step fits it', 490, 312, { bg: c.s2, size: 15, ...b });
    if (seq > 1.3) this._fire();
  }
}

// -- small local pieces --------------------------------------------------------------------

function markDot(ctx, c, x, y, col) {
  ctx.beginPath();
  ctx.moveTo(x, y - 5);
  ctx.lineTo(x, y + 5);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
}

function dashed(ctx, x1, y1, x2, y2, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
