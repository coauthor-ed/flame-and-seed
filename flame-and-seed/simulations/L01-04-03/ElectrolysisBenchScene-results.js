/**
 * ElectrolysisBenchScene-results - blk-l01-04-03-s03 (explain). The two tubes
 * stand full in a rack, and the five paragraphs of the slide replay one at a
 * time: the 2 to 1 ratio, the two tests that name the gases, the word
 * electrolysis, the mass recipe, and the count recipe.
 *
 * Beats (splitSteps counts 5):
 *   0 Ratio  - the tubes fill again, the big one twice as fast; 2 : 1.
 *   1 Names  - the pop test and the splint test replay; the gases are named.
 *   2 Word   - a water comes apart into 2 H and 1 O: electrolysis.
 *   3 Mass   - 2 H atoms weigh 2, one O atom weighs 16: 1 : 8 by mass.
 *   4 Sixteen- 2 : 1 by count and 1 : 8 by mass, with the sixteen named as the
 *               thing that turns one into the other (confetti).
 *
 * Canvas: gas columns rising, a tube carried to a flame, a splint bursting
 * back into flame, a molecule coming apart. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawFlame, mix, darken, lighten, outBack } from '../shared/StoryKit.js';
import {
  RIG, STAND, drawTube, drawCandle, drawSplint, drawPop, panel, rpath, gasCol,
  drawBall, drawWaterMol, drawDrop, drawMark,
} from './ElectrolysisKit.js';

const S_RATIO = 0, S_NAMES = 1, S_WORD = 2, S_MASS = 3, S_SAME = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_RATIO, dwellMs: null }],
  [{ idx: S_NAMES, dwellMs: null }],
  [{ idx: S_WORD, dwellMs: null }],
  [{ idx: S_MASS, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
];

const P = STAND.PANEL;
const T = STAND.TUBE;
const SEQ = [3.0, 4.6, 1.8, 1.3, 2.2];
const TITLES = ['by count', 'the two gases', 'the name', 'by mass', 'the sixteen'];
const RISE = 190;              // where a tube is held for its test
const CANDLE = { y: 322 };      // a tealight standing on the rack

export class ElectrolysisBenchSceneResults extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two collected gases stand in a rack. The tube on the negative terminal fills twice as fast and reaches ' +
    'twice the volume, so the ratio is always 2 to 1. The fuller tube squeaks and pops at a flame: that gas is ' +
    'hydrogen. The smaller tube relights a glowing splint: that gas is oxygen, from the sealed jar. Splitting a ' +
    'compound with a current is electrolysis. By count water gives two hydrogen atoms for one oxygen atom; by ' +
    'mass it gives one gram of hydrogen for eight of oxygen, because a hydrogen atom weighs a sixteenth of an ' +
    'oxygen atom.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Run it again' }];

  constructor(container, config) {
    super(container, config);
    this._replayAt = -1;
    this._u = 0;
    this._celebrated = false;
  }

  /** Seconds into this beat's replay: from the beat, or from the last Run it again. */
  _seq() { return this._replayAt < 0 ? this.age : this.clock - this._replayAt; }

  enter(stage) {
    this._replayAt = -1;
    this._u = 0;
    this._celebrated = false;
  }

  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._replayAt = this.clock; this._u = 0; this._celebrated = false; }
    this.requestUiUpdate?.();
  }

  update(d) {
    const s = SEQ[this.stage] ?? 2;
    if (this._seq() < s) this._u = Math.min(1, this._seq() / s);
    if (this.stage === S_SAME && this._u > 0.62 && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(P.x + P.w / 2, 250, 30);
    }
  }

  busy() { return this._seq() < (SEQ[this.stage] ?? 2); }

  draw(ctx, c, t) {
    this._drawRoom(ctx, c);
    this._drawRack(ctx, c);
    this._drawTubes(ctx, c, t);
    if (this.stage === S_WORD) this._drawBanner(ctx, c);
    panel(ctx, c, P, TITLES[this.stage], 1, this.stage === S_WORD ? c.s2 : c.labelMuted);
    this._drawPanel(ctx, c, t);
  }

  _drawRoom(ctx, c) {
    // A wall, the bench, and the same warm shelf the rest of the course uses.
    ctx.fillStyle = c.bgDeep;
    ctx.fillRect(0, 0, 680, 520);
    ctx.fillStyle = mix(c.bgDeep, c.s2, 0.07);
    for (let row = 0; row * 34 < 520; row++) {
      for (let col = 0; col * 34 < 700; col++) {
        const x = col * 34 + (row % 2) * 17, y = row * 34 + 10;
        ctx.beginPath();
        ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.save();
    ctx.translate(0, 5);
    rpath(ctx, 8, STAND.BENCH_Y + 4, 664, 14, 7);
    ctx.fillStyle = darken(darken(c.wood, 0.3), 0.35);
    ctx.fill();
    ctx.restore();
    rpath(ctx, 8, STAND.BENCH_Y, 664, 14, 7);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
  }

  _drawRack(ctx, c) {
    const k = STAND.RACK;
    rpath(ctx, k.x, k.y + 5, k.w, k.h, 10);
    ctx.fillStyle = darken(c.wood, 0.55);
    ctx.fill();
    rpath(ctx, k.x, k.y, k.w, k.h, 10);
    ctx.fillStyle = darken(c.wood, 0.28);
    ctx.fill();
    rpath(ctx, k.x + 8, k.y + 6, k.w - 16, 10, 5);
    ctx.fillStyle = lighten(darken(c.wood, 0.28), 0.3);
    ctx.fill();
    for (const x of [STAND.xL, STAND.xR]) {
      ctx.beginPath();
      ctx.ellipse(x, k.y + 8, T.half + 3, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.wood, 0.55);
      ctx.fill();
    }
    pill(ctx, c, 'big tube', STAND.xL, k.y + k.h - 26, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'small tube', STAND.xR, k.y + k.h - 26, { bg: c.labelMuted, size: 14 });
  }

  /** A tube held in the air, drawn about its own centre. */
  _held(ctx, c, x, y, rot, sc, gas, el) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    drawTube(ctx, c, 0, gas, el, { half: T.half, top: -T.len / 2, mouth: T.len / 2 });
    ctx.restore();
  }

  _drawTubes(ctx, c, t) {
    const u = this.stage === S_RATIO ? this._u : 1;
    const big = u * T.len, small = u * T.len * 0.5;
    if (this.stage === S_NAMES) {
      const k = this._seq() / SEQ[S_NAMES];
      const hold = (a, b) => Math.max(0, Math.min(1, (k - a) / b));
      // Phase one: the big tube lifts out of the rack, over the candle, and pops.
      const e = outBack(hold(0, 0.16)) * (1 - hold(0.3, 0.14));
      this._held(ctx, c, STAND.xL, 240 + (RISE - 240) * e, 0, 1, T.len, 'H');
      if (e > 0.25) drawCandle(ctx, c, STAND.xL, CANDLE.y, t);
      const flash = (k - 0.2) / 0.16;
      if (flash > 0 && flash < 1.35) drawPop(ctx, c, STAND.xL, RISE + T.len / 2, flash);
      // Phase two: the small tube lifts, and a glowing splint goes into its mouth.
      const e2 = outBack(hold(0.5, 0.14)) * (1 - hold(0.84, 0.12));
      const sy = 240 + (RISE - 240) * e2;
      this._held(ctx, c, STAND.xR, sy, 0, 1, small, 'O');
      const up = hold(0.58, 0.07) * (1 - hold(0.82, 0.08));
      if (up > 0.02) {
        const y = 322 + (sy + T.len / 2 - 6 - 322) * outBack(up);
        const lit = k > 0.64 && k < 0.86 ? 1 : k > 0.58 ? 0.4 : 0;
        drawSplint(ctx, c, STAND.xR, y, STAND.xR, y - 46, lit, t);
        if (lit > 0.8) drawFlame(ctx, c, STAND.xR, y - 46, 0.85, t);
      }
      return;
    }
    this._held(ctx, c, STAND.xL, 240, 0, 1, big, 'H');
    this._held(ctx, c, STAND.xR, 240, 0, 1, small, 'O');
  }

  _drawBanner(ctx, c) {
    const q = popAt(this._seq(), 0.1);
    if (q) pill(ctx, c, 'electrolysis', 340, 40, { bg: c.s2, size: 24, display: true, ...q });
  }

  // -- The panel, one beat at a time -----------------------------------------------------

  _bar(ctx, c, x, y, w, k, col) {
    rpath(ctx, x, y, w, 18, 9);
    ctx.fillStyle = c.raised;
    ctx.fill();
    const kk = Math.max(0, Math.min(1, k));
    if (kk > 0.02) {
      rpath(ctx, x, y, Math.max(16, w * kk), 18, 9);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }

  _drawPanel(ctx, c, t) {
    const st = this.stage;
    if (st === S_RATIO) this._panelRatio(ctx, c, t);
    else if (st === S_NAMES) this._panelNames(ctx, c, t);
    else if (st === S_WORD) this._panelWord(ctx, c, t);
    else if (st === S_MASS) this._panelMass(ctx, c);
    else this._panelSame(ctx, c, t);
  }

  _panelRatio(ctx, c, t) {
    const u = this._u;
    const cx = P.x + P.w / 2;
    pill(ctx, c, 'big tube', cx, 118, { bg: c.labelMuted, size: 14 });
    this._bar(ctx, c, P.x + 20, 150, P.w - 40, u, gasCol(c, 'H'));
    pill(ctx, c, 'small tube', cx, 198, { bg: c.labelMuted, size: 14 });
    this._bar(ctx, c, P.x + 20, 230, P.w - 40, u * 0.5, gasCol(c, 'O'));
    if (u > 0.97) {
      const q = popAt(this._seq() - SEQ[S_RATIO], 0);
      if (q) pill(ctx, c, '2 : 1', cx, 320, { bg: c.good, size: 30, display: true, ...q });
      if (q) pill(ctx, c, 'always', cx, 372, { bg: c.labelMuted, size: 15, ...q });
    } else {
      pill(ctx, c, 'watch the big one', cx, 320, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    pill(ctx, c, 'two volumes, one volume', cx, 420, { bg: c.labelMuted, size: 14 });
  }

  _panelNames(ctx, c, t) {
    const k = this._seq() / SEQ[S_NAMES];
    const cx = P.x + P.w / 2;
    const named = k > 0.44;
    const hx = P.x + 62, ox = P.x + 62;
    drawBall(ctx, c, 'H', hx, 130, 20, { face: true, t, mood: 'happy' });
    pill(ctx, c, named ? 'hydrogen' : 'the big tube', cx, 186, { bg: named ? gasCol(c, 'H') : c.labelMuted, size: 15 });
    if (named) pill(ctx, c, 'lightest element', cx, 220, { bg: c.labelMuted, size: 14 });
    drawBall(ctx, c, 'O', ox, 300, 24, { face: true, t, mood: 'happy' });
    pill(ctx, c, k > 0.9 ? 'oxygen' : 'the small tube', cx, 356, { bg: k > 0.9 ? gasCol(c, 'O') : c.labelMuted, size: 15 });
    if (k > 0.9) pill(ctx, c, 'from the sealed jar', cx, 390, { bg: c.labelMuted, size: 14 });
  }

  _panelWord(ctx, c, t) {
    const cx = P.x + P.w / 2;
    const u = this._u;
    if (u < 0.3) {
      drawWaterMol(ctx, c, cx, 190, 1.3);
      pill(ctx, c, 'water', cx, 250, { bg: c.water, size: 15 });
      pill(ctx, c, 'a compound', cx, 290, { bg: c.labelMuted, size: 14 });
    } else {
      const e = outBack(Math.min(1, (u - 0.3) / 0.7));
      drawBall(ctx, c, 'H', cx - 8 - 70 * e, 197 - 12 * e, 14, { face: true, t });
      drawBall(ctx, c, 'H', cx + 8 - 38 * e, 197 - 12 * e, 14, { face: true, t });
      drawBall(ctx, c, 'O', cx + 72 * e, 190, 20, { face: true, t });
      pill(ctx, c, 'hydrogen', cx - 54, 262, { bg: gasCol(c, 'H'), size: 15 });
      pill(ctx, c, 'oxygen', cx + 72, 262, { bg: gasCol(c, 'O'), size: 15 });
    }
    pill(ctx, c, 'a current splits it', cx, 410, { bg: c.accent, size: 15 });
  }

  _panelMass(ctx, c) {
    const cx = P.x + P.w / 2, u = this._u;
    pill(ctx, c, '2 hydrogen atoms', cx, 120, { bg: gasCol(c, 'H'), size: 15 });
    this._bar(ctx, c, P.x + 20, 152, P.w - 40, (2 / 16) * u, gasCol(c, 'H'));
    pill(ctx, c, 'weighs 2', P.x + P.w - 14, 190, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, '1 oxygen atom', cx, 236, { bg: gasCol(c, 'O'), size: 15 });
    this._bar(ctx, c, P.x + 20, 268, P.w - 40, u, gasCol(c, 'O'));
    pill(ctx, c, 'weighs 16', P.x + P.w - 14, 306, { bg: c.labelMuted, size: 14, align: 'right' });
    if (u > 0.9) {
      const q = popAt(this._seq() - SEQ[S_MASS], 0);
      if (q) pill(ctx, c, '1 : 8 by mass', cx, 366, { bg: c.good, size: 17, ...q });
      if (q) pill(ctx, c, '16x lighter', cx, 410, { bg: c.labelMuted, size: 14, ...q });
    }
  }

  _panelSame(ctx, c, t) {
    const cx = P.x + P.w / 2, u = this._u;
    if (u < 0.55) {
      drawWaterMol(ctx, c, cx, 160, 1.2);
      pill(ctx, c, 'one water', cx, 216, { bg: c.water, size: 15 });
    } else {
      const k = Math.min(1, (u - 0.55) / 0.45);
      const e = outBack(k);
      drawBall(ctx, c, 'H', cx - 8 - 70 * e, 167 - 12 * e, 14, { face: true, t });
      drawBall(ctx, c, 'H', cx + 8 - 38 * e, 167 - 12 * e, 14, { face: true, t });
      drawBall(ctx, c, 'O', cx + 72 * e, 160, 20, { face: true, t });
    }
    const q = popAt(this._seq(), 0.5);
    if (q) pill(ctx, c, '2 : 1 by count', cx, 250, { bg: c.s1, size: 16, ...q });
    const q2 = popAt(this._seq(), 0.9);
    if (q2) pill(ctx, c, '1 : 8 by mass', cx, 300, { bg: c.s2, size: 16, ...q2 });
    const q3 = popAt(this._seq(), 1.4);
    if (q3) pill(ctx, c, '16x lighter does the rest', cx, 360, { bg: c.good, size: 17, ...q3 });
  }
}
