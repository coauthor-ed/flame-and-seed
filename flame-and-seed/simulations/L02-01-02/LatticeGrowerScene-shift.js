/**
 * LatticeGrowerScene-shift - blk-l02-01-02-s05 (what-if). Kabir slides one whole
 * plane of the lattice a single place along. After the slide every sodium in the
 * moved plane sits directly above a sodium and every chloride above a chloride,
 * like charges face like across the whole plane, and the plane lets go and lifts
 * off as one sheet.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the block, the hammer, Kabir, and "predict: what sits next to
 *             what?". Controls hidden, so the prediction is made first.
 *   1 run   - the shift lever, and the plane to shift. ON: the slide, the clash
 *             along the whole plane, the sheet lifting off.
 *   2 nails - the sheet is off and the block is short one layer; "a whole plane
 *             at once" and the copper sheet that only dents.
 *
 * Canvas: a plane of ions sliding a place, buzzing where the likes meet, and
 * lifting away. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, mix, darken, drawWall, drawShelf, ellipse, font, rr,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Block, SP, drawBlock, drawCage, drawClash, drawShiftLever, drawCopperSheet, drawHammer,
} from './LatticeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const N = 4;                       // a 4 x 4 x 4 block: four layers, the top one a clear sheet
const BOPT = { ox: 300, oy: 320, sp: 46, lift: 34, stepX: 8, tilt: 0.55, filled: true };
const PLANES = { top: 3, two: 1 };   // the layer the learner slides, as a z index
const PLANE_WORD = { top: 'the top layer', two: 'a layer two down' };
const CM = 553;                     // the right-hand column
const COUNTER = 400;
const SLIDE_S = 1.1, HOLD_S = 1.9, DONE_S = 3.1;
const LIFT_UP = 120;                // how far the sheet rises on its way off

function smooth(u) { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }

export class LatticeGrowerSceneShift extends StoryScene {
  static CONTINUOUS = false;       // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A block of the rock-salt lattice with one whole plane of ions across the top. Kabir slides that plane a single ' +
    'place along. Every sodium in the moved plane then sits directly above a sodium and every chloride above a ' +
    'chloride, so like charges face like across the whole plane, and the plane lets go and lifts off as one sheet. ' +
    'Sliding a plane two down does exactly the same thing, which is why rock salt breaks into cubes under a hammer ' +
    'while a copper sheet only dents.';

  static CONTROLS = [
    { type: 'select', id: 'plane', label: 'Shift which plane:', options: [
      { value: 'top', label: 'the top layer' },
      { value: 'two', label: 'a layer two down' },
    ] },
    { type: 'button', id: 'off', label: 'Shift one place: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Shift one place: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._blk = new Block(N, N, N, BOPT);
    this.mode = 'off';
    this._plane = 'top';
    this._dialled = false;
    this._k = 0; this._kFrom = 0; this._kTo = 0; this._kT = 1; this._kDur = 0.35;
    this._u = -1;
    this._seen = { top: false, two: false };
    this._liftedAt = -1;
    this._fired = false;
  }

  enter(stage) {
    this._blk = new Block(N, N, N, BOPT);
    if (stage === S_NAILS) {
      // The result the slide names, drawn at rest, ready to be repeated.
      this.mode = 'on';
      this._dialled = true;
      this._k = 1; this._kFrom = 1; this._kTo = 1; this._kT = this._kDur;
      this._u = DONE_S;
      this._seen = { top: true, two: false };
      this._liftedAt = -1;
      this._fired = true;
    } else {
      this.mode = 'off';
      this._dialled = stage === S_NAILS;
      this._k = 0; this._kFrom = 0; this._kTo = 0; this._kT = this._kDur;
      this._u = -1;
      this._seen = { top: false, two: false };
      this._liftedAt = -1;
      this._fired = false;
    }
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this.busy(); }

  getControlValue(id) { return id === 'plane' ? this._plane : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'plane' && PLANES[value]) { this._plane = value; this._rest(); }
    else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._kFrom = this._k; this._kTo = id === 'on' ? 1 : 0; this._kT = 0;
      this._u = id === 'on' ? 0 : -1;
      this._fired = id !== 'on';
    }
    this.requestUiUpdate?.();
  }

  _rest() {
    this._u = this.mode === 'on' ? 0 : -1;
    this._kFrom = this._k; this._kTo = this.mode === 'on' ? 1 : 0; this._kT = 0;
    this._fired = this.mode !== 'on';
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._kT < this._kDur) {
      this._kT = Math.min(this._kDur, this._kT + d);
      this._k = this._kFrom + (this._kTo - this._kFrom) * smooth(this._kT / this._kDur);
    }
    if (this._u >= 0) {
      this._u = Math.min(DONE_S, this._u + d);
      if (this._u >= HOLD_S && !this._fired) {
        this._fired = true;
        this._seen[this._plane] = true;
        this._liftedAt = this.clock;
        this.celebrate(300, 240, 28);
      }
    }
  }

  busy() { return (this._u >= 0 && this._u < DONE_S) || this._kT < this._kDur; }

  /** Where the moved plane is right now: a slide, a hold, then a lift away. */
  _planeDraw() {
    const z = PLANES[this._plane];
    const u = this._u;
    if (u < 0) return { z, dx: 0, dy: 0, alpha: 1 };
    if (u < SLIDE_S) return { z, dx: SP * smooth(u / SLIDE_S), dy: 0, alpha: 1 };
    if (u < HOLD_S) return { z, dx: SP, dy: 0, alpha: 1 };
    const k = smooth((u - HOLD_S) / (DONE_S - HOLD_S));
    return { z, dx: SP, dy: -LIFT_UP * k, alpha: 1 - 0.72 * k };
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const plane = this._planeDraw();
    const clashing = this._u >= SLIDE_S && this._u < HOLD_S;
    const wince = clashing ? [plane.z, plane.z - 1, plane.z + 1] : [];
    drawShelf(ctx, c, 16, 430, COUNTER);
    ellipse(ctx, 300, 384, 96, 13);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    ellipse(ctx, 300, 380, 96, 13);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.28); ctx.fill();
    drawCage(ctx, c, this._blk, t, {});
    drawBlock(ctx, c, this._blk, t, { plane, winceZ: wince });
    if (clashing) this._drawClashes(ctx, c, t, plane);
    if (st !== S_NAILS) drawHammer(ctx, c, 392, 336, 0.85, { rot: -0.65 });
    // Copper, on every beat: the thing Kabir says does not do this.
    const dent = st === S_SETUP ? 0 : 1;
    drawCopperSheet(ctx, c, CM, 400, 130, 52, dent);
    pill(ctx, c, dent ? 'copper dents' : 'copper', CM, 470, { bg: dent ? c.s8 : c.labelMuted, size: 15 });
    if (st !== S_SETUP) drawShiftLever(ctx, c, CM, 190, this.mode === 'on', this._k, t, {
      name: 'shift one place', hint: !this._dialled,
    });
    this._drawSpeech(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** Sparks all along the plane, where the like charges now sit over each other. */
  _drawClashes(ctx, c, t, plane) {
    const up = plane.z + 1 < N;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const a = this._blk.project(x, y, plane.z, 0);
        const b = up
          ? this._blk.project(x, y, plane.z + 1, 0)
          : this._blk.project(x, y, plane.z - 1, 0);
        drawClash(ctx, c, (a.x + plane.dx + b.x) / 2, (a.y + plane.dy + b.y) / 2, t, 1);
      }
    }
  }

  /** Kabir, and the one line he says about copper. */
  _drawSpeech(ctx, c, t) {
    const popped = this._u >= HOLD_S;
    drawKabir(ctx, c, 62, 392, 0.9, this.stage === S_SETUP ? 'proud' : popped ? 'oops' : 'think', t);
    if (this.stage !== S_SETUP) return;
    const q = popAt(this.age, 0.5);
    if (!q) return;
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    rr(ctx, 16, 232, 196, 64, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, 294); ctx.lineTo(18, 318); ctx.lineTo(56, 296);
    ctx.closePath();
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Copper does not', 32, 252);
    ctx.fillText('break.', 32, 276);
    ctx.restore();
  }

  _drawChips(ctx, c, t) {
    const st = this.stage;
    if (st === S_SETUP) {
      const q = popAt(this.age, 1.0);
      if (q) pill(ctx, c, 'predict first', CM, 60, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, 'what sits next to what?', CM, 96, { bg: c.warning, size: 14 });
      pill(ctx, c, 'one layer at a time', 300, 440, { bg: c.labelMuted, size: 14 });
      return;
    }
    // The two plane names sit in two fixed slots, so switching never overlaps.
    pill(ctx, c, PLANE_WORD[this._plane], CM, 300, { bg: this._plane === 'top' ? c.s3 : c.s4, size: 15 });
    pill(ctx, c, PLANE_WORD[this._plane === 'top' ? 'two' : 'top'], CM, 336, { bg: c.labelMuted, size: 14 });
    if (st === S_NAILS) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'a whole plane at once', CM, 60, { bg: c.good, size: 15, ...q });
      pill(ctx, c, 'the crack is the plane', CM, 96, { bg: c.s3, size: 15 });
      if (this._seen.top && this._seen.two) pill(ctx, c, 'same either way', CM, 122, { bg: c.good, size: 15 });
      return;
    }
    const u = this._u;
    if (u < 0) {
      if (!this._dialled) pill(ctx, c, 'turn the dial, then run', CM, 60, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      else pill(ctx, c, 'now slide it', CM, 60, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (u >= SLIDE_S && u < HOLD_S) pill(ctx, c, 'like, above like', CM, 60, { bg: c.warning, size: 15 });
    if (u >= HOLD_S) {
      const age = this._liftedAt >= 0 ? this.clock - this._liftedAt : 9;
      const q = popAt(age, 0);
      if (q) pill(ctx, c, 'the plane lets go', CM, 60, { bg: c.bad, size: 15, ...q });
      pill(ctx, c, 'one sheet lifts off', CM, 96, { bg: c.good, size: 15 });
    }
  }
}
