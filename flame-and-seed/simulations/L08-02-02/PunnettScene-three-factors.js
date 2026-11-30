/**
 * PunnettScene-three-factors - blk-l08-02-02-s05 (what-if). Kabir's three-factor
 * peas: the same "two hybrids" cross, run with three factors per plant instead of
 * two. The square grows from four boxes to nine and the ratio comes out in
 * ninths, which no garden in the lesson has ever produced.
 *
 * Beats (splitSteps counts 3, STEP ids setup / run / nails):
 *   0 setup  - the pairs square, four boxes, empty, and four predictions to
 *              commit to. Every control is hidden: the learner taps a
 *              prediction card first, and the second garden bar stays blank
 *              until a run has counted something.
 *   1 run    - the dial. OFF: pairs, a 2x2 square, 3 to 1, the real garden
 *              agrees. ON: three factors, a 3x3 square, 8 to 1 out of nine, and
 *              every one of Kabir's four predictions is marked against the garden.
 *   2 nails  - the result stays up, the dial stays live, and the ratio says
 *              "pairs" out loud.
 *
 * Canvas: the square grows a row and a column when the dial turns, boxes fill one
 * at a time, and Kabir's face says whether he is sure or wrong. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, rr, pill, popAt, mix, darken, lighten, font, W } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { CrossRun, drawSquare, drawMark, ratioText } from './PunnettKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const SQ = { x: 58, y: 96, w: 300, h: 196 };
const PANEL = { x: 16, y: 52, w: 372, h: 272 };
/** Kabir's four predictions, and what the two worlds actually give. */
const PICKS = [
  { id: 'three', label: '3 to 1' },
  { id: 'one', label: '1 to 1' },
  { id: 'tall', label: 'all tall' },
  { id: 'short', label: 'all short' },
];
const PICK = { x: 24, y: 388, w: 146, h: 56, gap: 16 };
/**
 * The two worlds the dial picks between, each one object, so the square and the
 * garden bar can never be read off different worlds. OFF is the real one: two
 * factors, a four-box square, a thousand-plant garden of 752 to 248. ON is
 * Kabir's: three factors, a nine-box square, 880 to 120.
 */
const REAL = { pair: 'Tt', tall: 752, short: 248, key: 'Tt x Tt' };
const THREE = { pair: 'TtT', tall: 880, short: 120, key: 'TtT x TtT' };
const WORLDS = { off: REAL, on: THREE };

export class PunnettSceneThreeFactors extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s three-factor peas. The square starts where the lesson left it: two hybrids crossed, two factors each, '
    + 'four boxes, and a thousand-plant garden of 752 tall to 248 short. Turn the dial and each plant carries three '
    + 'factors and gives one of its three to the child, so a child carries two and the square becomes nine boxes. '
    + 'The ratio comes out eight tall to one short out of nine, which no garden has ever shown. Every one of '
    + 'Kabir\'s four predictions is marked wrong against that garden. Three to one is what two factors per plant, '
    + 'one given, produce.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Three factors each: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Three factors each: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pick = null;
    this._run = new CrossRun('Tt', 'Tt');
    this._dialled = false;
  }

  // -- The world the dial picks -------------------------------------------------------

  /**
   * OFF is the real world (two factors). ON is Kabir's (three). The square and
   * the garden bar both read this one object, so neither can be captioned with a
   * count from the other world.
   */
  get _world() { return WORLDS[this.mode]; }
  get _pair() { return this._world.pair; }
  /** The dial only exists once the learner is allowed to turn it. */
  get _dialOn() { return this.stage !== S_SETUP; }

  enter(stage) {
    this._run.reset(this._pair, this._pair);
    if (stage === S_SETUP) this._run.phase = 'idle';
    else this._run.start(this._pair, this._pair);
  }

  // -- Controls -----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  /**
   * The dial is never disabled: turning it restarts the fill, so the control
   * bar answers the learner at once instead of after the current count.
   */
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run.start(this._pair, this._pair);
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: commit to a prediction on the setup beat -------------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP) return;
    for (let i = 0; i < PICKS.length; i++) {
      const b = this._pickBox(i);
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        this._pick = PICKS[i].id;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  _pickBox(i) {
    return { x: PICK.x + i * (PICK.w + PICK.gap), y: PICK.y, w: PICK.w, h: PICK.h };
  }

  // -- The run --------------------------------------------------------------------------

  update(d) { this._run.step(d); }

  busy() { return this._run.busy; }

  // -- Drawing ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTop(ctx, c, t);
    this._drawSquarePanel(ctx, c, t);
    this._drawKabir(ctx, c, t);
    this._drawGardens(ctx, c, t);
    this._drawPicks(ctx, c, t);
    this._drawFooter(ctx, c, t);
  }

  _drawTop(ctx, c, t) {
    pill(ctx, c, "Kabir's peas", 24, 28, { bg: c.accent, size: 16, align: 'left' });
    const three = this._pair === 'TtT';
    pill(ctx, c, three ? 'three factors each' : 'two factors each', 330, 28, {
      bg: three ? c.warning : c.labelMuted, size: 15,
    });
    if (this._dialOn) this._drawDial(ctx, c, t);
  }

  /** A small OFF/ON dial on the bench, mirroring the control bar. */
  _drawDial(ctx, c, t) {
    const on = this.mode === 'on';
    for (let i = 0; i < 2; i++) {
      const cx = 566 + i * 62, live = (i === 1) === on;
      ctx.beginPath();
      ctx.arc(cx, 32, 20, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, cx - 19, 9, 38, 38, 19);
      ctx.fillStyle = live ? c.accent : mix(c.bgDeep, c.stroke, 0.5);
      ctx.fill();
      ctx.strokeStyle = live ? c.accent : c.stroke;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = live ? c.bgDeep : c.label;
      ctx.font = font(c, 800, 13);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i ? 'ON' : 'OFF', cx, 29);
    }
  }

  /** The square: four boxes with the dial off, nine with it on. */
  _drawSquarePanel(ctx, c, t) {
    const p = this._pair;
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const setup = this.stage === S_SETUP;
    drawSquare(ctx, c, {
      a: p, b: p, x: SQ.x, y: SQ.y, w: SQ.w, h: SQ.h,
      boxes: this._run.boxes, shown: this._run.shown,
      pops: setup ? null : this._run.pops, t,
    });
    if (setup) {
      pill(ctx, c, `${this._run.nf === 3 ? 'nine' : 'four'} boxes, unfilled`, 202, 310, {
        bg: c.labelMuted, size: 15,
      });
      return;
    }
    const e = this._run.exact;
    let rx = 32;
    rx += pill(ctx, c, this._run.done ? ratioText(e.tall, e.short) : '...', rx, 310, {
      bg: this.mode === 'on' ? c.bad : c.good, size: 21, display: true, align: 'left',
    }).w + 10;
    pill(ctx, c, `${this._run.nf === 3 ? 'nine' : 'four'} boxes`, 372, 310, {
      bg: c.labelMuted, size: 14, align: 'right',
    });
  }

  _drawKabir(ctx, c, t) {
    const setup = this.stage === S_SETUP;
    const mood = setup ? 'proud' : (this.mode === 'on' ? 'oops' : 'think');
    drawKabir(ctx, c, 452, 148, 0.56, mood, t);
    const say = setup ? 'what will it give?' : (this.mode === 'on' ? 'nine boxes!' : 'pairs work');
    pill(ctx, c, say, 666, 76, {
      bg: setup ? c.warning : (this.mode === 'on' ? c.bad : c.s3), size: 15, align: 'right',
    });
  }

  /**
   * Two stacked bars: the garden that really exists, and the world the dial is
   * showing. The second bar reports the run in progress, so it reads "?" until
   * that run has counted a thousand children. On the setup beat that is the
   * whole point: the learner is being asked to predict it.
   */
  _drawGardens(ctx, c, t) {
    const off = this.mode !== 'on';
    this._gardenRow(ctx, c, 158, 'the real garden', REAL, this._run.done && off ? c.good : c.labelMuted);
    this._gardenRow(ctx, c, 244, off ? 'this world' : "Kabir's garden", this._run.done ? this._world : null,
      this._run.done ? (off ? c.good : c.bad) : c.labelMuted);
  }

  /** d is null while the world on screen has not been counted yet. */
  _gardenRow(ctx, c, y, label, d, col) {
    drawCard(ctx, c, 400, y, 266, 76);
    pill(ctx, c, label, 414, y + 14, { bg: col, size: 14, align: 'left' });
    const bw = 238, bx = 414, by = y + 28, bh = 20;
    let gx = 414;
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    if (d == null) {
      gx += pill(ctx, c, '? tall', gx, y + 62, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
      pill(ctx, c, '? short', gx, y + 62, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    const tf = d.tall / (d.tall + d.short);
    rr(ctx, bx, by, Math.max(6, bw * tf), bh, 8);
    ctx.fillStyle = c.s3;
    ctx.fill();
    rr(ctx, bx + bw * tf, by, Math.max(6, bw * (1 - tf)), bh, 8);
    ctx.fillStyle = c.s5;
    ctx.fill();
    gx += pill(ctx, c, `${d.tall} tall`, gx, y + 62, { bg: c.s3, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, `${d.short} short`, gx, y + 62, { bg: c.s5, size: 14, align: 'left' });
  }

  /** Kabir's four predictions, tapped on setup and marked on the other two beats. */
  _drawPicks(ctx, c, t) {
    const setup = this.stage === S_SETUP;
    if (setup) {
      pill(ctx, c, 'predict: what ratio from two hybrids?', W / 2, 344, {
        bg: c.warning, size: 17,
      });
    } else {
      const out = this._out();
      pill(ctx, c, out, W / 2, 344, {
        bg: this.mode === 'on' ? c.bad : c.good, size: 17,
      });
    }
    PICKS.forEach((pk, i) => {
      const b = this._pickBox(i);
      const mine = setup && this._pick === pk.id;
      rr(ctx, b.x, b.y + 4, b.w, b.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, b.x, b.y, b.w, b.h, 11);
      ctx.fillStyle = mine ? mix(c.bgSurface, c.accent, 0.26) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = mine ? c.accent : alphaStroke(c);
      ctx.lineWidth = mine ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 18);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pk.label, b.x + b.w / 2, b.y + (setup ? 26 : 22));
      if (mine) {
        pill(ctx, c, 'your pick', b.x + b.w / 2, b.y + 48, { bg: c.accent, size: 12 });
        if (!setup) {
          ctx.beginPath();
          ctx.arc(b.x + b.w - 13, b.y + 13, 6, 0, Math.PI * 2);
          ctx.fillStyle = c.accent;
          ctx.fill();
        }
      } else if (setup) pill(ctx, c, '?', b.x + b.w / 2, b.y + 48, { bg: c.labelMuted, size: 14 });
      else {
        const right = pk.id === this._rightId();
        drawMark(ctx, c, b.x + b.w / 2, b.y + 46, 11, right);
      }
    });
  }

  /**
   * The one prediction the world on screen actually produces. In Kabir's
   * three-factor world there is none: 8 to 1 out of nine is not on the list, so
   * every one of his four predictions is marked wrong.
   */
  _rightId() { return this.mode === 'on' ? null : 'three'; }

  _out() {
    if (this.mode === 'on') return 'no garden has ever shown this';
    return 'the garden agrees: 3 to 1';
  }

  _drawFooter(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.35);
      if (p) pill(ctx, c, this._pick ? 'now turn the dial' : 'tap one prediction', W / 2, 480, {
        bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...p,
      });
      return;
    }
    const p = popAt(this.age, 0.4);
    if (this.stage === S_RUN) {
      if (!this._dialled && p) pill(ctx, c, 'turn the dial', W / 2, 480, {
        bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...p,
      });
      // Kabir's rule, named where it is visible: three factors on each parent,
      // one handed over, so a child of the nine-box square carries two.
      else if (this.mode === 'on' && p) {
        pill(ctx, c, 'each gives one of its three, so a child carries two', W / 2, 480, {
          bg: c.labelMuted, size: 15, ...p,
        });
      }
      return;
    }
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, 'three to one is what two factors make', W / 2, 464, { bg: c.s3, size: 16, ...q });
    const r = popAt(this.age, 0.8);
    if (r) pill(ctx, c, 'the ratio itself says pairs', W / 2, 502, { bg: c.warning, size: 16, ...r });
  }
}

function alphaStroke(c) { return mix(c.stroke, c.bgDeep, 0.15); }
