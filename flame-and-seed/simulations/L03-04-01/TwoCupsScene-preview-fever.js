/**
 * TwoCupsScene-preview-fever - blk-l03-04-01-s06 (what-if). Kabir wants the
 * fever version of the water cup; Ajji makes him wait. The learner predicts how
 * much faster it will boil, then turns the dial and gives the water cup oil's
 * specific heat capacity. The same flame, the same 25 grams, the same 75
 * degrees to climb - and the clock says 3.4 seconds instead of 7.5.
 *
 * Beats (the slide's three STEP ids, splitSteps counts 3):
 *   0 setup - Kabir at the cup, the predict-first question, three choices to tap.
 *             The dial is hidden: the prediction comes first.
 *   1 run   - the dial. Water's own heat or oil's heat; the clock runs, the cup
 *             boils, and the two runs stack up as flags on the track.
 *   2 nails - the result held, the right prediction ticked, and the note the
 *             slide makes about you.
 *
 * Canvas: the flame, the rising column, the boiling bubbles and the travelling
 * clock head are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawCard, drawShelf, drawWall, font, alpha, mix, darken, lighten, rr, ellipse,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  T0, FLUIDS, FLAME_J, Cutaway, fluidCol,
  drawCup, drawBurner, drawHeatArrows, drawThermo, drawCutaway, drawBar,
} from './TwoCupsKit.js';

const W_SETUP = 0, W_RUN = 1, W_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const DEG = '\u00b0';
const TIMES = '\u00d7';
/** A small beaker: 25 g of water, so the fever is quick to show. */
const FEVER_G = 25, BEKER_FULL = 34, BOIL_C = 100;
/** The track shows 0 to this many seconds of flame. */
const TRACK_MAX = 8;
const PREDS = ['no faster', `2${TIMES} faster`, `4${TIMES} faster`];
const PREDS_VAL = [1, 2, 4];
const RATIO = FLUIDS.water.c / FLUIDS.oil.c;      // 2.2
const REAL_S = (FEVER_G * FLUIDS.water.c * (BOIL_C - T0)) / FLAME_J;
const OIL_S = (FEVER_G * FLUIDS.oil.c * (BOIL_C - T0)) / FLAME_J;

const CARD = { x: 326, y: 58, w: 344, h: 444 };
const TRACK = { x0: 352, x1: 600, y: 236, h: 16 };
const CUP = { cx: 214, w: 112, top: 198, bot: 300 };

/** One cup of water on one flame, with whatever heat capacity the dial gave it. */
class BoilRun {
  constructor() { this.reset(); }
  reset() { this.c = FLUIDS.water.c; this.energy = 0; this.secs = 0; this.started = false; this.done = false; }
  get target() { return FEVER_G * this.c * (BOIL_C - T0); }
  get T() { return T0 + this.energy / (FEVER_G * this.c); }
  get progress() { return Math.min(1, this.energy / this.target); }
  get running() { return this.started && !this.done; }
  get seconds() { return this.target / FLAME_J; }
  advance(d) {
    if (!this.running) return null;
    this.secs += d;
    this.energy = Math.min(this.target, this.energy + FLAME_J * d);
    if (this.energy >= this.target) { this.done = true; return 'done'; }
    return null;
  }
}

export class TwoCupsScenePreviewFever extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A what-if. One small cup of water, 25 grams, on one burner flame. Predict first how much faster it ' +
    'would boil if it had oil\'s specific heat capacity instead of its own, then turn the dial. The real water ' +
    'takes 7.5 seconds to climb 75 degrees and boil. With oil\'s specific heat capacity it takes 3.4 seconds, ' +
    '2.2 times faster, on the same flame and the same amount. That is the point: a big heat capacity is why a ' +
    'body, which is mostly water, holds its temperature steady.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Water: its own heat', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Water: oil's heat", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Boil it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new BoilRun();
    this._cut = new Cutaway({ x0: 160, y0: 352, x1: 308, y1: 440, n: 21, r: 9, seed: 41 });
    this.mode = 'off';
    this._pred = null;
    this._doneAge = -1;
    this._times = { off: null, on: null };
    this._fever = false;
    this._auto = -1;
  }

  enter(stage) {
    this._run.reset();
    this._doneAge = -1;
    this._auto = -1;
    if (stage !== W_SETUP) this._auto = 0.9;    // the dial world plays the run once by itself
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === W_SETUP; }
  isControlDisabled(id) { return id === 'again' && this._run.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') { this.mode = id; this._begin(); }
    else if (id === 'again') this._begin();
    this.requestUiUpdate?.();
  }

  /** Put the dial's specific heat capacity into the cup and start the clock. */
  _begin() {
    this._run.reset();
    this._run.c = this.mode === 'on' ? FLUIDS.oil.c : FLUIDS.water.c;
    this._run.started = true;
    this._doneAge = -1;
    this.requestUiUpdate?.();
  }

  // -- Pointer: the learner taps a prediction before the dial appears ----------

  pointerUp(p) {
    for (let i = 0; i < this._predBoxes.length; i++) {
      const b = this._predBoxes[i];
      if (b && p.x >= b.x0 && p.x <= b.x0 + b.w && p.y >= b.y0 && p.y <= b.y0 + b.h) {
        this._pred = i;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    if (this._auto >= 0) {
      this._auto -= d;
      if (this._auto <= 0) { this._auto = -1; this._begin(); }
    }
    if (this._run.advance(d) === 'done') this._land();
    if (this._doneAge >= 0) this._doneAge += d;
  }

  _land() {
    this._doneAge = 0;
    this._times[this.mode] = this._run.seconds;
    if (this.mode === 'on' && !this._fever) {
      this._fever = true;
      this.celebrate(CUP.cx, 200);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._auto >= 0 || this._run.running; }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const run = this._run;
    const T = run.T;
    drawShelf(ctx, c, 16, 306, 322);
    drawBurner(ctx, c, CUP.cx, 318, 1, t);
    drawCup(ctx, c, { cx: CUP.cx, top: CUP.top, bot: CUP.bot, w: CUP.w, g: FEVER_G, full: BEKER_FULL, f: 'water', T, t });
    drawHeatArrows(ctx, c, CUP.cx, 312, CUP.bot - 26, t, run.running);
    drawThermo(ctx, c, CUP.cx + 76, 92, 258, T, { boil: true });
    drawCutaway(ctx, c, { x0: 160, y0: 352, x1: 308, y1: 440 }, this._cut, T, 'water', t);
    pill(ctx, c, `water ${FEVER_G} g`, 234, 458, { bg: fluidCol(c, 'water'), size: 14 });

    if (this.stage === W_SETUP) {
      drawKabir(ctx, c, 74, 330, 0.5, 'think', t);
      pill(ctx, c, 'now!', 74, 252, { bg: c.s4, size: 15 });
      pill(ctx, c, 'not yet', 74, 214, { bg: c.s5, size: 15 });
      pill(ctx, c, "the fever version", 214, 40, { bg: c.warning, size: 15 });
    } else {
      drawKabir(ctx, c, 74, 330, 0.5, this._fever ? 'oops' : 'proud', t);
      pill(ctx, c, this._fever ? 'twice?' : 'again', 74, 252, { bg: c.s4, size: 15 });
      this._drawYou(ctx, c, 62, 502, t);
      pill(ctx, c, 'you', 112, 458, { bg: c.accent, size: 14 });
    }
    if (this._doneAge >= 0) {
      const q = popAt(this._doneAge, 0.15);
      if (q) pill(ctx, c, `${Math.round(T / 5) * 5} ${DEG}C`, CUP.cx + 76, 62, { bg: c.accent, size: 15, ...q });
    }
    this._card(ctx, c, t);
  }

  // -- the one card, on every beat --------------------------------------------

  _card(ctx, c, t) {
    const b = CARD;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const setup = this.stage === W_SETUP;
    pill(ctx, c, setup ? 'predict first' : 'time to boil', b.x + 12, b.y + 22, { bg: setup ? c.warning : c.accent, size: 14, align: 'left' });
    this._predChips(ctx, c, b, t);
    ctx.beginPath();
    ctx.moveTo(b.x + 16, b.y + 134); ctx.lineTo(b.x + b.w - 16, b.y + 134);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.stroke();
    this._track(ctx, c, t);
    this._rows(ctx, c, b);
  }

  _predChips(ctx, c, b, t) {
    const known = this._times.off != null && this._times.on != null;
    let x = b.x + 10;
    this._predBoxes = [];
    PREDS.forEach((label, i) => {
      const chosen = this._pred === i;
      const right = known && Math.abs(PREDS_VAL[i] - RATIO) === Math.min(...PREDS_VAL.map((v) => Math.abs(v - RATIO)));
      let bg = c.accent;
      if (known) bg = right ? c.good : c.bad;
      else if (chosen) bg = c.warning;
      const p = pill(ctx, c, label, x, b.y + 66, { bg, size: 14, align: 'left' });
      this._predBoxes.push(p);
      x += p.w + 6;
    });
    if (!known) {
      const q = popAt(this.age, 0.4);
      const text = this._pred == null ? 'tap one to predict' : 'locked in: turn the dial';
      if (text.startsWith('tap') || q) {
        pill(ctx, c, text, b.x + b.w / 2, b.y + 110, { bg: this._pred == null ? c.accent : c.labelMuted, size: 14, ...(this._pred == null ? { scale: 1 + 0.05 * Math.sin(t * 5) } : (q || {})) });
      }
    } else {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, `right: ${PREDS[1]}`, b.x + b.w / 2, b.y + 110, { bg: c.good, size: 14, ...(q || {}) });
    }
  }

  _track(ctx, c, t) {
    const g = TRACK;
    const w = g.x1 - g.x0;
    pill(ctx, c, `same flame, ${FEVER_G} g, 25 to 100 ${DEG}C`, g.x0 + 2, 210, { bg: c.labelMuted, size: 14, align: 'left' });
    drawBar(ctx, c, g.x0, g.y, w, g.h, 0, c.bgDeep);
    if (this._times.off == null && this._times.on == null) {
      pill(ctx, c, '?', g.x0 + w / 2, g.y + g.h / 2, { bg: c.accent, size: 15, scale: 1 + 0.06 * Math.sin(t * 5) });
    }
    // the head, riding the clock
    const run = this._run;
    if (run.running || (run.done && this._doneAge >= 0)) {
      const p = Math.min(1, run.secs / TRACK_MAX);
      const hx = g.x0 + p * w;
      ctx.beginPath();
      ctx.arc(hx, g.y + g.h / 2, 11, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.flame, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, g.y + g.h / 2, 11, 0, Math.PI * 2);
      ctx.fillStyle = c.flame;
      ctx.fill();
      ellipse(ctx, hx - 4, g.y + g.h / 2 - 4, 3.5, 2.2, -0.5);
      ctx.fillStyle = lighten(c.flame, 0.5);
      ctx.fill();
    }
    // one flag per run that has landed, so the two can be compared
    for (const [k, col] of [['off', c.water], ['on', c.s2]]) {
      const secs = this._times[k];
      if (secs == null) continue;
      const fx = g.x0 + (secs / TRACK_MAX) * w;
      ctx.beginPath();
      ctx.moveTo(fx, g.y - 6); ctx.lineTo(fx, g.y + g.h + 6);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, `${k === 'on' ? "oil's" : 'real'} ${secs.toFixed(1)} s`, fx, g.y + g.h + 28, { bg: col, size: 14 });
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('0 s', g.x0, g.y + g.h + 58);
    ctx.textAlign = 'right';
    ctx.fillText(`${TRACK_MAX} s`, g.x1, g.y + g.h + 58);
    if (this._times.off != null && this._times.on != null) {
      const q = popAt(this.age, 0.5);
      pill(ctx, c, `${RATIO.toFixed(1)} ${TIMES} faster`, (g.x0 + g.x1) / 2, g.y + g.h + 92, { bg: c.good, size: 15, ...(q || {}) });
    }
  }

  _rows(ctx, c, b) {
    const notes = [];
    if (this.stage === W_NAILS) notes.push('slow to warm', 'slow to cool', 'you are mostly water');
    else if (this._times.on != null) notes.push('you are mostly water');
    const top = b.y + b.h - 24 - (notes.length - 1) * 30;
    notes.forEach((n, i) => {
      const q = popAt(this.age, 0.2 + i * 0.25);
      if (q) pill(ctx, c, n, b.x + b.w / 2, top + i * 30, { bg: i === notes.length - 1 ? c.water : c.labelMuted, size: 14, ...q });
    });
  }

  // -- you: a small kid with a face, standing in for the reader ---------------

  _drawYou(ctx, c, x, y, t) {
    const skin = lighten(mix(c.s2, c.warning, 0.4), 0.35);
    const shirt = c.s3;
    // legs
    rr(ctx, x - 12, y - 26, 9, 26, 4);
    ctx.fillStyle = darken(c.s5, 0.3);
    ctx.fill();
    rr(ctx, x - 12, y - 26, 9, 26, 4);
    ctx.fillStyle = c.s5;
    ctx.fill();
    rr(ctx, x + 3, y - 26, 9, 26, 4);
    ctx.fillStyle = c.s5;
    ctx.fill();
    // torso
    rr(ctx, x - 15, y - 62, 30, 38, 10);
    ctx.fillStyle = darken(shirt, 0.3);
    ctx.fill();
    rr(ctx, x - 15, y - 66, 30, 38, 10);
    ctx.fillStyle = shirt;
    ctx.fill();
    // arms
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = skin;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 60); ctx.lineTo(x - 22, y - 44);
    ctx.moveTo(x + 13, y - 60); ctx.lineTo(x + 22, y - 44);
    ctx.stroke();
    // head
    ctx.beginPath();
    ctx.arc(x, y - 82, 18, 0, Math.PI * 2);
    ctx.fillStyle = darken(skin, 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 85, 18, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ellipse(ctx, x - 6, y - 94, 8, 4.5, -0.4);
    ctx.fillStyle = lighten(c.s5, 0.2);
    ctx.fill();
    const blink = Math.sin(t * 1.1) > 0.96 ? 0.2 : 1;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * 6.5, y - 87, 4, 4.6 * blink);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, x + s * 6.5 + 1, y - 86, 2, 2.3 * blink);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y - 78, 6, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(skin, 0.7);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * 12, y - 78, 4, 2.4);
      ctx.fillStyle = alpha(c.bad, 0.45);
      ctx.fill();
    }
  }
}
