/**
 * GeneCircuitScene-logic-labelled (preset: logic-labelled) - blk-l06-06-03-s03
 * (explain). The lesson in five pictures, one per paragraph: the two questions
 * the two proteins answer, the messenger that bends the helper, the four cases
 * the two answers make between them, the switch they wire, and a crowd of
 * molecules doing all of it without computing anything.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Two     - the repressor answers one question, the helper the other. Tap
 *               either protein to flip its signal.
 *   1 Camp    - the messenger rises when glucose is scarce, fits the helper's
 *               second pocket and bends it; the bent helper grips and the
 *               copyist lands. Flip the glucose signal and watch.
 *   2 Cases   - the four cases, with the rate each one gives, and the growth
 *               curve with its pause in it.
 *   3 Wire    - the two proteins wired into one gene, with a NOT on the glucose
 *               line.
 *   4 Crowd   - nobody computes: two shaped proteins, two small molecules
 *               bumping into them, and the copying rate follows.
 *
 * Canvas: proteins folding and gripping, a messenger level that rises and
 * falls, a curve being drawn and a crowd of molecules bumping are all motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawShelf, drawCard, rr, ellipse, font, mix, alpha, darken, lighten, mulberry32,
} from '../shared/StoryKit.js';
import {
  LA, OP, DOT, rateFor, rateWord, growthCurve, pauseAt, drawGrowthCurve,
  drawOperon, drawProt, drawCamp, drawSugar, rateChip, caption, levelBar,
  R_BASE, R_FULL, GLU_PLATE, COINS0,
} from './GeneCircuitKit.js';

const S_TWO = 0, S_CAMP = 1, S_CASES = 2, S_WIRE = 3, S_CROWD = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_CAMP, dwellMs: null }],
  [{ idx: S_CASES, dwellMs: null }],
  [{ idx: S_WIRE, dwellMs: null }],
  [{ idx: S_CROWD, dwellMs: null }],
];

const EASE = 2.0;                 // how fast the messenger level follows
const CROWD_PROT = [
  { x: 262, y: 272, col: 's5', on: true, name: 'repressor' },
  { x: 474, y: 272, col: 's6', on: true, name: 'helper' },
];
const BOX = {
  qA: { x: 20, y: 60, w: 300, h: 250 },
  qB: { x: 360, y: 60, w: 300, h: 250 },
  sum: { x: 20, y: 322, w: 640, h: 178 },
  camp: { x: 16, y: 258, w: 300, h: 246 },
  chain1: { x: 332, y: 258, w: 332, h: 140 },
  chain2: { x: 332, y: 410, w: 332, h: 94 },
  grid: [{ x: 24, y: 66 }, { x: 356, y: 66 }, { x: 24, y: 206 }, { x: 356, y: 206 }],
  cell: { w: 300, h: 128 },
  curve: { x: 24, y: 350, w: 632, h: 154 },
  wire: { x: 16, y: 258, w: 648, h: 246 },
  crowd: { x: 16, y: 88, w: 648, h: 328 },
  gauge: { x: 16, y: 428, w: 648, h: 76 },
};

/** The four cases, in the order the grid shows them. */
const CASES = [
  { lac: true, glu: true, label: 'a trickle' },
  { lac: true, glu: false, label: 'full speed' },
  { lac: false, glu: true, label: 'nothing' },
  { lac: false, glu: false, label: 'nothing' },
];
const SIG = [
  { lac: 'milk sugar here', noLac: 'no milk sugar', glu: 'glucose here', noGlu: 'glucose gone' },
];

export class GeneCircuitSceneLogicLabelled extends StoryScene {
  static CONTINUOUS = true;    // the last beat is a crowd that never stops
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two proteins answer two questions about the broth. The repressor asks whether milk sugar is here and grips the '
    + 'operator when it is not; the helper asks whether glucose is scarce, and the small messenger that rises when '
    + 'glucose is scarce fits its second pocket, bends it, and the bent helper grips just before the promoter so the '
    + 'copyist lands easily. Put together, milk sugar here with glucose here gives a trickle, milk sugar here with '
    + 'glucose gone gives full speed, and no milk sugar gives nothing either way. The cell then eats the glucose '
    + 'first, pauses while the cutters are made, and switches to milk sugar. Nobody computes: molecules bump into '
    + 'shapes, and the copying rate follows.';

  static CONTROLS = [
    { type: 'select', id: 'signals', label: 'Signals:', options: [
      { value: 'lac-glu', label: 'milk sugar here, glucose here' },
      { value: 'lac-noglu', label: 'milk sugar here, glucose gone' },
      { value: 'nolac-glu', label: 'no milk sugar, glucose here' },
      { value: 'nolac-noglu', label: 'no milk sugar, glucose gone' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._lac = true;
    this._glu = true;
    this._camp = 0;
    this._pick = 0;
    this._bits = [];
    this._hits = 0;
    this._hitT = 0;
    this._shown = { txt: '', t: -9, num: '' };
    this._curve = growthCurve(['both'], true);
    this._pause = pauseAt(this._curve);
    this.mode = 'lac-glu';
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._camp = stage === S_WIRE ? 1 : 0;
    this._hits = 0;
    this._hitT = 0;
    this._bits = [];
    if (stage === S_TWO) { this._lac = true; this._glu = true; }
    if (stage === S_CAMP) { this._lac = true; this._glu = true; }
    if (stage === S_CASES) { this._lac = true; this._glu = true; this._pick = 1; }
    if (stage === S_WIRE) { this._lac = true; this._glu = false; }
    this._syncMode();
    this.requestUiUpdate?.();
  }

  _syncMode() {
    this.mode = `${this._lac ? 'lac' : 'nolac'}-${this._glu ? 'glu' : 'noglu'}`;
  }

  get _campTarget() { return this._glu ? 0 : 1; }
  get _rate() {
    return rateFor({ lac: this._lac, helper: true, camp: this._camp });
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden() { return this.stage === S_CROWD; }
  getControlValue() { return this.mode; }

  onControlChange(id, value) {
    if (!this._guard(id) || id !== 'signals') return;
    const [a, b] = String(value).split('-');
    this._lac = a === 'lac';
    this._glu = b === 'glu';
    this._syncMode();
    this.requestUiUpdate?.();
  }

  // -- canvas -------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_TWO) {
      if (inBox(p, BOX.qA)) { this._lac = !this._lac; this._syncMode(); this.requestUiUpdate?.(); }
      else if (inBox(p, BOX.qB)) { this._glu = !this._glu; this._syncMode(); this.requestUiUpdate?.(); }
      return;
    }
    if (this.stage === S_CASES) {
      for (let i = 0; i < BOX.grid.length; i++) {
        const g = BOX.grid[i];
        if (p.x >= g.x - 4 && p.x <= g.x + BOX.cell.w + 4 && p.y >= g.y - 4 && p.y <= g.y + BOX.cell.h + 4) {
          this._pick = i;
          this._lac = CASES[i].lac;
          this._glu = CASES[i].glu;
          this._syncMode();
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  // -- the frame ----------------------------------------------------------------

  update(d) {
    const tgt = this._campTarget;
    if (Math.abs(this._camp - tgt) > 0.002) {
      const k = tgt > this._camp ? EASE : EASE * 2.2;
      this._camp += (tgt - this._camp) * (1 - Math.exp(-k * d));
    } else this._camp = tgt;
    if (this.stage === S_CROWD) this._stepCrowd(d);
  }

  busy() {
    if (this.stage === S_CROWD) return true;
    return Math.abs(this._camp - this._campTarget) > 0.01;
  }

  _stepCrowd(d) {
    this._hits = Math.max(0, this._hits - d * 0.9);
    this._hitT = Math.max(0, this._hitT - d);
    const K = BOX.crowd;
    for (const b of this._bits) {
      b.x += b.v * d;
      b.y += Math.sin(b.x * 0.02 + b.ph) * 10 * d;
      if (b.x > K.x + K.w - 10) this._respawn(b);
      for (let i = 0; i < CROWD_PROT.length; i++) {
        const p = CROWD_PROT[i];
        if (b.x > p.x - 16 && b.x < p.x + 16 && Math.abs(b.y - p.y) < 26) {
          this._hits += 1;
          this._hitT = 0.45;
          this._hitOn = i;
          this._respawn(b);
          break;
        }
      }
    }
  }

  /** Molecules keep arriving across the left half, so the field is never empty. */
  _respawn(b) {
    const rnd = mulberry32(((b.seed = (b.seed ?? 3) + 7) * 2654435761) >>> 0);
    const K = BOX.crowd;
    b.x = K.x + 14 + rnd() * 400;
    b.y = K.y + 66 + rnd() * (K.h - 100);
    b.kind = ['lac', 'camp', 'glu'][Math.floor(rnd() * 3)];
    b.v = 70 + rnd() * 45;
    b.ph = rnd() * 6;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_TWO) return this._drawTwo(ctx, c, t);
    if (this.stage === S_CAMP) return this._drawCamp(ctx, c, t);
    if (this.stage === S_CASES) return this._drawCases(ctx, c, t);
    if (this.stage === S_WIRE) return this._drawWire(ctx, c, t);
    return this._drawCrowd(ctx, c, t);
  }

  // -- beat 0: the two questions -------------------------------------------------

  _drawTwo(ctx, c, t) {
    this._question(ctx, c, BOX.qA, 'the repressor', 'is milk sugar here?', this._lac, c.s5, 'lac', t, 1.9, 'first');
    this._question(ctx, c, BOX.qB, 'the helper', 'is glucose scarce?', !this._glu, c.s6, 'camp', t, 1.9, 'second');
    // what the cell can read
    const S = BOX.sum;
    drawCard(ctx, c, S.x, S.y, S.w, S.h);
    caption(ctx, c, 'the cell reads both', S.x + 20, S.y + 24, 14);
    const a = this._lac;
    const b = !this._glu;
    pill(ctx, c, a ? 'milk sugar: here' : 'milk sugar: none', S.x + 30, S.y + 74, { bg: a ? c.good : c.bad, size: 15, align: 'left' });
    pill(ctx, c, b ? 'glucose: scarce' : 'glucose: here', S.x + 30, S.y + 132, { bg: b ? c.good : c.warning, size: 15, align: 'left' });
    this._arrow(ctx, c, S.x + 250, S.y + 103, S.x + 330, S.y + 103, mix(c.bgSurface, c.accent, 0.8));
    for (let i = 0; i < 3; i++) {
      const gx = S.x + 356 + i * 34;
      rr(ctx, gx, S.y + 76, 26, 56, 8);
      ctx.fillStyle = mix(c.bgSurface, c.s1, this._rate > 0.5 ? 0.5 : 0.18);
      ctx.fill();
    }
    rateChip(ctx, c, this._rate, S.x + 528, S.y + 103, { size: 15 });
    const q = popAt(this.age, 0.6);
    if (q) pill(ctx, c, 'tap a protein to flip its signal', 340, LA.head, { bg: c.accent, size: 15, ...q });
  }

  /**
   * One protein and the question it answers. `pocket` is the pocket the small
   * molecule fits: the repressor takes its signal in the first, the helper in
   * the second, which is the pocket drawOperon rings on the next beats.
   */
  _question(ctx, c, box, who, question, on, col, token, t, s, pocket = 'first') {
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    caption(ctx, c, who, box.x + box.w / 2, box.y + 26, 15, col, 'center');
    drawProt(ctx, c, box.x + box.w / 2, box.y + 132, s, t, {
      col, bound: on ? 1 : 0,
      token: pocket === 'first' && on ? token : null,
      token2: pocket === 'second' && on ? token : null,
      lit: on ? null : pocket,
      mood: on ? 'good' : 'flat', on,
    });
    pill(ctx, c, question, box.x + box.w / 2, box.y + 196, { bg: c.bgSurface, ink: c.label, size: 15 });
    pill(ctx, c, on ? 'yes' : 'no', box.x + box.w / 2, box.y + 228, { bg: on ? c.good : c.bad, size: 15 });
  }

  // -- beat 1: the messenger ----------------------------------------------------

  _drawCamp(ctx, c, t) {
    const st = {
      lac: this._lac, glu: this._glu, camp: this._camp, helper: true,
      rate: this._rate, repOn: !this._lac, crpOn: this._camp > 0.5,
      copyU: Math.min(1, this._camp * 0.9 + 0.05), labels: true, binned: false,
    };
    drawOperon(ctx, c, LA.operon, st, t);
    drawShelf(ctx, c, 6, 674, LA.shelf);
    // the messenger in the cell
    const K = BOX.camp;
    drawCard(ctx, c, K.x, K.y, K.w, K.h);
    caption(ctx, c, 'the messenger', K.x + 20, K.y + 26, 14);
    const tube = { x: K.x + 30, y: K.y + 56, w: 74, h: 118 };
    ctx.save();
    rr(ctx, tube.x + 4, tube.y + 6, tube.w, tube.h, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, tube.x, tube.y, tube.w, tube.h, 12);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2); ctx.fill();
    const lvl = tube.y + tube.h - 12 - this._camp * (tube.h - 26);
    ctx.save();
    rr(ctx, tube.x + 5, lvl, tube.w - 10, tube.y + tube.h - lvl - 5, 9);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.5); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3), col = i % 3;
      const on = (i + 1) / 10 <= this._camp;
      drawCamp(ctx, c, tube.x + 20 + col * 18, tube.y + 20 + row * 22, 8, t, { alpha: on ? 1 : 0.2 });
    }
    caption(ctx, c, 'rises when', K.x + 124, K.y + 82, 14, c.label, 'left');
    caption(ctx, c, 'glucose is scarce', K.x + 124, K.y + 104, 14, c.label, 'left');
    caption(ctx, c, 'falls when', K.x + 124, K.y + 152, 14, c.label, 'left');
    caption(ctx, c, 'glucose is here', K.x + 124, K.y + 174, 14, c.label, 'left');
    const word = this._camp > 0.6 ? 'plenty' : this._camp < 0.25 ? 'none' : 'on the way';
    pill(ctx, c, `messenger: ${word}`, K.x + K.w - 18, K.y + 212, { bg: c.s3, size: 14, align: 'right' });
    pill(ctx, c, this._glu ? 'glucose here' : 'glucose gone', K.x + 18, K.y + 212, { bg: this._glu ? c.warning : c.good, size: 14, align: 'left' });
    // the chain of consequences
    this._chain(ctx, c, BOX.chain1, [
      ['messenger rises', c.s3], ['folds the helper', c.s6], ['helper grips', c.good],
    ], this._camp);
    this._chainRow(ctx, c, BOX.chain2, [
      ['falls', c.warning], ['lets go', c.s6], ['barely lands', c.bad],
    ], 1 - this._camp, 'when glucose is here');
  }

  _chainRow(ctx, c, box, steps, u, title) {
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    caption(ctx, c, title, box.x + 18, box.y + 24, 14, c.labelMuted);
    let x = box.x + 20;
    steps.forEach((s, i) => {
      const lit = u > (i + 0.35) / 3;
      const box2 = pill(ctx, c, s[0], x, box.y + 62, {
        bg: lit ? s[1] : mix(c.bgSurface, c.stroke, 0.5), ink: lit ? c.bgDeep : c.label, size: 14, align: 'left',
      });
      x += box2.w + 8;
      if (i < steps.length - 1) this._arrow(ctx, c, x, box.y + 62, x + 14, box.y + 62, alpha(c.labelMuted, lit ? 0.9 : 0.3));
      x += 20;
    });
  }

  _chain(ctx, c, box, steps, u) {
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    let y = box.y + 26;
    steps.forEach((s, i) => {
      const lit = u > (i + 0.35) / 3;
      const q = popAt(this.age, 0.2 + i * 0.25);
      pill(ctx, c, s[0], box.x + 20, y, { bg: lit ? s[1] : mix(c.bgSurface, c.stroke, 0.5), ink: lit ? c.bgDeep : c.label, size: 14, align: 'left', ...(q || {}) });
      if (i < steps.length - 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(box.x + 30, y + 15); ctx.lineTo(box.x + 30, y + 27);
        ctx.strokeStyle = alpha(c.labelMuted, lit ? 0.9 : 0.35);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
      y += 42;
    });
  }

  // -- beat 2: the four cases ---------------------------------------------------

  _drawCases(ctx, c, t) {
    pill(ctx, c, 'tap a case', 24, LA.head, { bg: c.accent, size: 15, align: 'left' });
    CASES.forEach((k, i) => {
      const g = BOX.grid[i];
      const on = i === this._pick;
      if (on) {
        ctx.save();
        rr(ctx, g.x - 5, g.y - 5, BOX.cell.w + 10, BOX.cell.h + 10, 13);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.26);
        ctx.fill();
        ctx.restore();
      }
      drawCard(ctx, c, g.x, g.y, BOX.cell.w, BOX.cell.h);
      const rate = rateFor({ lac: k.lac, helper: true, camp: k.glu ? 0 : 1 });
      drawSugar(ctx, c, g.x + 44, g.y + 44, 15, 'lac', t, { alpha: k.lac ? 1 : 0.22 });
      drawSugar(ctx, c, g.x + 100, g.y + 44, 15, 'glu', t, { alpha: k.glu ? 1 : 0.22 });
      caption(ctx, c, k.lac ? 'milk sugar' : 'no milk sugar', g.x + 20, g.y + 78, 14, k.lac ? c.label : c.labelMuted);
      caption(ctx, c, k.glu ? 'glucose here' : 'glucose gone', g.x + 20, g.y + 98, 14, c.label);
      this._arrow(ctx, c, g.x + 130, g.y + 44, g.x + 166, g.y + 44, mix(c.bgSurface, c.accent, 0.8));
      rateChip(ctx, c, rate, g.x + 226, g.y + 42, { size: 14 });
      levelBar(ctx, c, g.x + 20, g.y + 110, BOX.cell.w - 40, 10, rate, rate <= 0.001 ? c.bad : rate < 0.5 ? c.warning : c.good);
    });
    // the growth curve, and the pause in it
    const K = BOX.curve;
    drawCard(ctx, c, K.x, K.y, K.w, K.h);
    caption(ctx, c, 'growth over a day', K.x + 20, K.y + 24, 15);
    caption(ctx, c, '1951  Jacob and Monod', K.x + K.w - 20, K.y + 24, 14, c.labelMuted, 'right');
    drawGrowthCurve(ctx, c, {
      x: K.x + 24, y: K.y + 44, w: K.w - 48, h: 112, curve: this._curve, mark: this._pause,
    });
    const px0 = K.x + 24, pw = K.w - 48;
    const mx = px0 + (this._pause / (this._curve.length - 1)) * pw;
    pill(ctx, c, 'the pause', mx, K.y + 44, { bg: c.warning, size: 14 });
    caption(ctx, c, 'glucose', px0 + 16, K.y + 70, 14, c.label);
    caption(ctx, c, 'milk sugar', px0 + pw - 16, K.y + 70, 14, c.label, 'right');
    // No growth figure here on purpose: the four cases differ in the broth as
    // well as in the rate, and a bigger plate is not a better switch. The
    // chips above are the truth table.
  }

  // -- beat 3: the wire ---------------------------------------------------------

  _drawWire(ctx, c, t) {
    const st = {
      lac: this._lac, glu: this._glu, camp: this._camp, helper: true,
      rate: this._rate, repOn: !this._lac, crpOn: this._camp > 0.5,
      copyU: Math.min(1, this._camp * 0.9 + 0.05), labels: true, binned: false,
    };
    drawOperon(ctx, c, LA.operon, st, t);
    drawShelf(ctx, c, 6, 674, LA.shelf);
    const W = BOX.wire;
    drawCard(ctx, c, W.x, W.y, W.w, W.h);
    caption(ctx, c, 'two inputs, one gene', W.x + 20, W.y + 26, 15);
    const y1 = W.y + 76, y2 = W.y + 160;
    pill(ctx, c, this._lac ? 'milk sugar here' : 'no milk sugar', W.x + 30, y1, { bg: this._lac ? c.good : c.bad, size: 15, align: 'left' });
    pill(ctx, c, this._glu ? 'glucose here' : 'glucose gone', W.x + 30, y2, { bg: this._glu ? c.warning : c.good, size: 15, align: 'left' });
    // the NOT bubble on the glucose line
    ctx.save();
    ctx.beginPath(); ctx.arc(W.x + 280, y2, 20, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.warning, 0.4); ctx.fill();
    ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W.x + 266, y2 - 14); ctx.lineTo(W.x + 294, y2 + 14);
    ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    caption(ctx, c, 'NOT', W.x + 280, y2 + 36, 14, c.warning, 'center');
    // the gate
    const gx = W.x + 316, gy = W.y + 104;
    rr(ctx, gx - 10, gy - 46, 130, 92, 12);
    ctx.fillStyle = mix(c.bgSurface, c.accent, this._rate > 0.5 ? 0.34 : 0.14);
    ctx.fill();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 24, true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('AND', gx + 55, gy);
    this._wire(ctx, c, W.x + 190, y1, gx - 10, gy - 22, mix(c.bgSurface, c.s5, 0.8));
    this._wire(ctx, c, W.x + 302, y2, gx - 10, gy + 22, mix(c.bgSurface, c.warning, 0.8));
    this._arrow(ctx, c, gx + 120, gy, gx + 172, gy, mix(c.bgSurface, c.accent, 0.8));
    rateChip(ctx, c, this._rate, gx + 254, gy, { size: 15 });
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'milk sugar AND NOT glucose', W.x + W.w / 2, W.y + 228, { bg: c.good, size: 15, ...q });
  }

  _wire(ctx, c, x0, y0, x1, y1, col) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - 14, y0);
    ctx.lineTo(x1 - 14, y1);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  _arrow(ctx, c, x0, y0, x1, y1, col) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 3); ctx.lineTo(x1 - 12, y0 - 3); ctx.lineTo(x1 - 12, y0 - 11);
    ctx.lineTo(x1, y0); ctx.lineTo(x1 - 12, y0 + 11); ctx.lineTo(x1 - 12, y0 + 3); ctx.lineTo(x0, y0 + 3);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }

  // -- beat 4: the crowd --------------------------------------------------------

  _drawCrowd(ctx, c, t) {
    drawShelf(ctx, c, 6, 674, 72);
    const K = BOX.crowd;
    drawCard(ctx, c, K.x, K.y, K.w, K.h);
    caption(ctx, c, 'two shapes, two small molecules, no boss', K.x + 20, K.y + 30, 15);
    if (!this._bits.length) {
      for (let i = 0; i < 24; i++) {
        const b = { x: 0, y: 0, kind: 'lac', v: 80, ph: 0, seed: i * 13 + 1 };
        this._respawn(b);
        this._bits.push(b);
      }
    }
    for (const b of this._bits) drawSugar(ctx, c, b.x, b.y, 9, b.kind, t);
    CROWD_PROT.forEach((p, i) => {
      const bump = this._hitT > 0 && this._hitOn === i ? Math.sin(this._hitT * 44) * 2.5 : 0;
      const second = i === 1;                          // the helper's signal sits in its second pocket
      drawProt(ctx, c, p.x, p.y + bump, 1.5, t, {
        col: c[p.col], bound: p.on ? 1 : 0,
        token: !second && p.on ? 'lac' : null,
        token2: second && p.on ? 'camp' : null,
        lit: p.on ? null : (second ? 'second' : 'first'), on: p.on, mood: p.on ? 'good' : 'flat',
      });
      pill(ctx, c, p.name, p.x, p.y + 80, { bg: c[p.col], size: 14 });
    });
    // the rate, following the bumping
    const u = Math.min(1, this._hits / 4.5);
    const G = BOX.gauge;
    drawCard(ctx, c, G.x, G.y, G.w, G.h);
    caption(ctx, c, 'the copying rate follows', G.x + 20, G.y + 26, 15);
    levelBar(ctx, c, G.x + 20, G.y + 44, G.w - 200, 16, u, u > 0.5 ? c.good : c.warning);
    if (this.clock - this._shown.t > 0.5) {
      this._shown.t = this.clock;
      this._shown.num = `${Math.round(u * 100)}%`;
      this._shown.txt = rateWord(u > 0.72 ? 1 : u > 0.4 ? 0.5 : 0);
    }
    pill(ctx, c, `${this._shown.txt}  ${DOT}  ${this._shown.num}`, G.x + G.w - 20, G.y + 52, { bg: u > 0.5 ? c.good : c.warning, size: 15, align: 'right' });
  }
}

function inBox(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}
