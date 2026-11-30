/**
 * WebBuilderScene-perfect-transfer - blk-l08-08-02-s05 (what-if). Kabir's
 * lossless web, beside the real garden. Every eater keeps all the energy of its
 * meal, so the chain never thins: the sim builds a chain of twenty steps and
 * puts a predator on top of it the size of the whole bed. Then the violation
 * goes up beside it: not one wisp of heat leaves that world, because an eater
 * that keeps everything has not burned anything, and an animal that burns
 * nothing is a boiled seed.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's lossless world on the left, the real garden's four
 *             working steps on the right, and the question: how long can a
 *             chain be? Every control stays hidden until the prediction is
 *             committed.
 *   1 run   - the "no eater loses anything" dial. Off: the real garden, whose
 *             chain runs out at the fifth step. On: twenty steps, every one of
 *             them still full, and the body on top as big as the bed.
 *   2 nails - both columns stay, with the two chips that name what this nails:
 *             the tenfold loss is the cost of being alive, and an eater that
 *             keeps everything is not an eater at all.
 *
 * Canvas: twenty rungs going up one at a time, a body growing to the size of
 * the bed, and the heat that never leaves it are all motion. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, darken, lighten, rr, ellipse, outBack } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  kjText, unfed, KABIR_STEPS, drawGardenBackdrop, drawSun, drawSpeciesCard, drawWisp,
  drawBead, panelTitle,
} from './WebKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** Kabir's world: how many steps it builds, and how fast. */
const K_STEP = 0.13, K_LEAD = 0.7, K_SETTLE = 1.0;

/** The real garden's chain: the four steps the slide's own example runs. */
const REAL_IDS = ['moong', 'caterpillar', 'sparrow', 'cat'];
/** Both columns climb the same rhythm, so the two worlds read as one picture. */
const PITCH = 52, ROWS = [396, 344, 292, 240, 188, 136];
/** The two columns. */
const KAB = { x: 18, w: 296 };
const REA = { x: 366, w: 190 };
/**
 * Kabir's bed: a drawn frame at the top of his column, with the body standing
 * in it. Below it, three rungs of the twenty-step chain (the counter carries
 * the exact count), and the flag about the missing heat between the two.
 */
const BED = { x: KAB.x, y: 118, w: KAB.w, h: 172, floor: 278 };
const TICK = { y0: 326, pitch: 14, h: 11, w: 128, gap: 20 };

export class WebBuilderScenePerfectTransfer extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s lossless web beside the real garden. Off, the real chain reads 10 000, 1 000, 100, 10 and 1 ' +
    'kilojoules, and the fifth step has nothing left to feed a predator, so a real chain tops out near four ' +
    'steps. On, no eater loses anything, so the chain runs to twenty steps with every one of them still holding ' +
    'all 10 000 kilojoules, and the top predator has to be as big as the whole bed. The flag that catches it: ' +
    'not one wisp of heat leaves that web, because an eater that keeps everything has burned nothing, and an ' +
    'animal that burns nothing is a boiled seed. The tenfold loss is the cost of being alive at each step.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No eater loses anything: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No eater loses anything: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'build', label: 'Build it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._built = 0;              // how many of Kabir's twenty steps stand
    this._t = -1;                 // the build clock; -1 when not building
    this._el = 0;                 // the build clock frozen where it stopped
    this._flagAge = -1;           // when the violation flag went up
  }

  // -- Beats -----------------------------------------------------------------------------

  enter(stage) {
    this._t = -1;
    this._el = 0;
    this._flagAge = -1;
    this._built = 0;
    if (stage === S_SETUP) {
      this.mode = 'on';
      this._dialled = false;
    } else if (stage === S_NAILS) {
      // The closing frame: both worlds, built and full, side by side.
      this.mode = 'on';
      this._dialled = true;
      this._built = KABIR_STEPS;
      this._el = K_LEAD + K_STEP * KABIR_STEPS;
      this._flagAge = 0.6;
    } else {
      this.mode = 'off';
      this._dialled = true;
    }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'build' && this._t >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._built = 0;
      this._flagAge = -1;
      this._t = 0;
      this._el = 0;
    } else if (id === 'build') {
      this._built = 0;
      this._flagAge = -1;
      this._t = 0;
      this._el = 0;
    }
    this.requestUiUpdate?.();
  }

  get _lossless() { return this.mode === 'on'; }
  get _total() { return K_LEAD + K_STEP * KABIR_STEPS + K_SETTLE; }

  // -- Model -----------------------------------------------------------------------------

  update(d) {
    if (this._flagAge >= 0 && this._flagAge < 3) this._flagAge += d;
    if (this._t < 0) return;
    this._t += d;
    this._el = this._t;
    this._built = Math.max(0, Math.min(KABIR_STEPS, Math.floor((this._t - K_LEAD) / K_STEP)));
    if (this._t >= this._total) {
      this._t = -1;
      this._el = this._total;
      if (this._lossless && this._flagAge < 0) {
        this._flagAge = 0;
        this.celebrate(BED.x + BED.w / 2, 240, 24);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._t >= 0; }

  // -- Draw ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGardenBackdrop(ctx, c, t);
    drawSun(ctx, c, 340, 50, 18, t);
    ctx.beginPath();
    ctx.moveTo(348, 92);
    ctx.lineTo(348, 462);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    this._drawKabir(ctx, c, t);
    this._drawReal(ctx, c, t);
    this._drawDial(ctx, c, t);
    if (this.stage === S_SETUP) this._drawQuestion(ctx, c, t);
    if (this.stage === S_NAILS) this._drawNails(ctx, c);
    drawKabir(ctx, c, 640, 502, 0.32, this._mood(), t);
  }

  _mood() {
    if (this._t >= 0) return 'proud';
    if (this.stage === S_SETUP) return 'think';
    return this._flagAge >= 0 ? 'oops' : 'proud';
  }

  /** The left column: Kabir's world, six rungs of a twenty-step chain. */
  _drawKabir(ctx, c, t) {
    const { x, w } = KAB;
    panelTitle(ctx, c, x, 112, this._lossless ? 'Kabir: nothing lost' : 'switch the dial on');
    const n = this._built;
    pill(ctx, c, `${n} of ${KABIR_STEPS} steps`, x + w / 2, 76,
      { bg: this._lossless ? c.s6 : alpha(c.labelMuted, 0.5), size: 15 });

    // The bed the body has to stand in, and the ground it stands on.
    rr(ctx, BED.x, BED.y, BED.w, BED.h, 11);
    ctx.fillStyle = alpha(c.bgSurface, 0.6);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, BED.x + 10, BED.floor, BED.w - 20, 10, 5);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();

    // All twenty steps, as twenty rungs in two columns: the counter names the
    // exact count, and the block of them is what "runs to any length" looks like.
    for (let i = 0; i < KABIR_STEPS; i++) {
      const col = i < 10 ? 0 : 1;
      const tx = BED.x + col * (TICK.w + TICK.gap);
      const ty = TICK.y0 + (i % 10) * TICK.pitch;
      rr(ctx, tx, ty, TICK.w, TICK.h, 5);
      ctx.fillStyle = c.raised;
      ctx.fill();
      if (i < n) {
        const k = outBack(Math.max(0, Math.min(1, (this._el - K_LEAD - i * K_STEP) / K_STEP)));
        rr(ctx, tx, ty, Math.max(6, TICK.w * k), TICK.h, 5);
        ctx.fillStyle = mix(c.s6, c.warning, 0.35);
        ctx.fill();
      }
    }
    pill(ctx, c, 'each one keeps it all', BED.x + BED.w / 2, TICK.y0 - 16,
      { bg: this._lossless ? c.s6 : alpha(c.labelMuted, 0.5), size: 14 });

    const k = n / KABIR_STEPS;
    if (this._lossless && k > 0.02) this._drawBody(ctx, c, t, k);
    else if (this._lossless) {
      // Nothing built yet: the bed stands empty, with the question in it.
      const qy = BED.y + BED.h / 2;
      rr(ctx, BED.x + 46, qy - 24, BED.w - 92, 48, 11);
      ctx.fillStyle = alpha(c.bgSurface, 0.8);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.setLineDash([7, 7]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, 'top predator: ?', BED.x + BED.w / 2, qy, { bg: c.warning, size: 15 });
    }
    if (this._t >= 0 && this._lossless && n > 0) {
      const i = Math.min(KABIR_STEPS - 1, n - 1);
      const col = i < 10 ? 0 : 1;
      drawBead(ctx, c, BED.x + col * (TICK.w + TICK.gap) - 6, TICK.y0 + (i % 10) * TICK.pitch + 5, 4.5, c.s6);
    }
  }

  /** Kabir's top predator: the whole bed's energy in one animal, and no heat. */
  _drawBody(ctx, c, t, k) {
    const cx = BED.x + BED.w / 2, cy = BED.floor;
    // Wider than tall: the slide's whole bed, not a ball.
    const s = 16 + 110 * Math.pow(k, 0.5);
    const col = c.s6;
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(cx - s * 1.12, cy);
      ctx.quadraticCurveTo(cx - s * 0.86, cy - s * 1.02, cx, cy - s * 1.02);
      ctx.quadraticCurveTo(cx + s * 0.86, cy - s * 1.02, cx + s * 1.12, cy);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(0, 5);
    body();
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ctx.restore();
    body();
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, cx - s * 0.5, cy - s * 0.68, s * 0.22, s * 0.09, -0.4);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
    // A face, so the thing that should not be alive has one.
    const ey = cy - s * 0.56, er = Math.max(4, s * 0.1);
    for (const g of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + g * s * 0.2 - er, ey - er);
      ctx.lineTo(cx + g * s * 0.2 + er, ey + er);
      ctx.moveTo(cx + g * s * 0.2 + er, ey - er);
      ctx.lineTo(cx + g * s * 0.2 - er, ey + er);
      ctx.strokeStyle = darken(col, 0.8);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.34, s * 0.12, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.strokeStyle = darken(col, 0.78);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (k > 0.22) {
      const age = this._flagAge >= 0 ? this._flagAge : 0;
      const p = popAt(age, 0.3);
      if (p) pill(ctx, c, 'not one wisp of heat', cx, BED.y + 20, { bg: c.bad, size: 15, ...p });
    }
    void t;
  }

  /** The right column: the real garden, four working steps and a dead fifth. */
  _drawReal(ctx, c, t) {
    const { x, w } = REA;
    panelTitle(ctx, c, x, 112, 'the real garden');
    for (let i = 0; i < ROWS.length; i++) {
      const y = ROWS[i];
      if (i < REAL_IDS.length) {
        drawSpeciesCard(ctx, c, REAL_IDS[i], x, y - 19, w, 38, t, {
          nameSize: 15, mood: unfed(i) ? 'dead' : 'happy',
        });
        pill(ctx, c, `${kjText(i)} kJ`, 662, y,
          { bg: unfed(i) ? c.bad : mix(c.warning, c.bgSurface, 0.12), size: 14, align: 'right' });
      } else {
        rr(ctx, x, y - 19 + 4, w, 38, 9);
        ctx.fillStyle = darken(c.bgSurface, 0.34);
        ctx.fill();
        rr(ctx, x, y - 19, w, 38, 9);
        ctx.fillStyle = alpha(c.bgSurface, 0.45);
        ctx.fill();
        ctx.strokeStyle = alpha(c.stroke, 0.55);
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
        pill(ctx, c, `step ${i + 1}: nothing`, x + w / 2, y, { bg: c.bad, size: 15, alpha: 0.9 });
        pill(ctx, c, `${kjText(i)} kJ`, 662, y, { bg: c.bad, size: 14, align: 'right' });
      }
      if (i < 4) {
        const yb = ROWS[i] + 19, ya = ROWS[i + 1] - 19;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, yb);
        ctx.lineTo(x + w / 2, ya);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + w / 2, ya);
        ctx.lineTo(x + w / 2 - 6, ya - 9);
        ctx.lineTo(x + w / 2 + 6, ya - 9);
        ctx.closePath();
        ctx.fillStyle = c.warning;
        ctx.fill();
        drawWisp(ctx, c, x + w - 14, y + 6, t, i);
      }
    }
    pill(ctx, c, 'four steps, then nothing', x + w / 2 + 100, 76, { bg: c.bad, size: 15 });
  }

  /** A drawn dial, so the position is on the canvas as well as in the bar. */
  _drawDial(ctx, c, t) {
    const cx = 44, cy = 44;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    const a = (this.mode === 'on' ? -0.6 : 2.6) + (this._t >= 0 ? t * 6 : 0);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    // Left-aligned clear of the dial's own circle, so the dial is never buried
    // under the label that names it.
    pill(ctx, c, this.mode === 'on' ? 'nothing lost' : 'nine tenths lost', cx + 32, cy,
      { bg: this.mode === 'on' ? c.s6 : c.accent, size: 14, align: 'left' });
  }

  _drawQuestion(ctx, c, t) {
    // In the empty bed, above the "top predator: ?" it is asking about. The
    // header band is already taken by the dial, its label and the step counter.
    // Fades rather than pops: it lands inside the drawn bed frame, and the pop's
    // overshoot would carry it out through the frame's own edge.
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'predict: how long can a chain be?', BED.x + BED.w / 2, BED.y + 32,
      { bg: c.warning, size: 14, alpha: p.alpha });
    if (!this._dialled) {
      pill(ctx, c, 'nothing is lost, so nothing stops', BED.x + BED.w / 2, 500,
        { bg: c.s6, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The two chips that name what this nails, under the two columns. */
  _drawNails(ctx, c) {
    const lines = [
      ['tenfold loss: the cost of living', c.accent, KAB.x + KAB.w / 2],
      ['keeps nothing, so it is not alive', c.bad, REA.x + REA.w / 2],
    ];
    lines.forEach(([txt, col, cx], i) => {
      const p = popAt(this.age, 0.35 + i * 0.45);
      if (p) pill(ctx, c, txt, cx, 500, { bg: col, size: 14, ...p });
    });
  }
}
