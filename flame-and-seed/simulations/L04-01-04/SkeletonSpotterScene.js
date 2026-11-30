/**
 * SkeletonSpotterScene - blk-l04-01-04-s02 (observe). Ajji's spotting board:
 * ten skeleton drawings, one at a time. Count the corners and ends for carbons,
 * work out the hydrogens the valency rule leaves, commit, and watch the model
 * fill in one hydrogen at a time.
 *
 * Beats (splitSteps counts 3):
 *   0 Lens   - shorthand versus the balls and sticks it stands for.
 *   1 Spot   - the ten drawings: guess, commit, reveal, next; a pip per drawing.
 *   2 Double - one chain drawn with the double line, and the same chain without.
 *
 * Canvas: the board, the model building itself, ten result pips; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, alpha, darken, font } from '../shared/StoryKit.js';
import {
  BOARD, drawBoard, drawSketch, drawReal, placeSk, fitK,
  SKELETONS, SKEL, Spotter, revealDur, hCount, cCount, elCol, drawMark,
} from './SkeletonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_LENS = 0, S_SPOT = 1, S_DOUBLE = 2;
const PIP_Y = 122, PIP_DX = 21;

export class SkeletonSpotterScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() covers the reveal only
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Ten skeleton drawings on a board. For each one you enter the number of carbons and the number of hydrogens ' +
    'the valency rule leaves, commit, and the model fills in: a tick when both counts are right, and how far off ' +
    'they were when they are not. The last beat shows one four-carbon chain with a double line beside the same ' +
    'chain without it: ten hydrogens against eight.';

  static CONTROLS = [
    { type: 'number', id: 'c', label: 'Carbons:', min: 0, max: 30, step: 1, value: 0 },
    { type: 'number', id: 'h', label: 'Hydrogens:', min: 0, max: 30, step: 1, value: 0 },
    { type: 'button', id: 'commit', label: 'Commit' },
    { type: 'button', id: 'next', label: 'Next drawing' },
    { type: 'select', id: 'bond', label: 'The double line:', options: [
      { value: 'double', label: 'two lines' }, { value: 'single', label: 'one line' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._spot = new Spotter(SKELETONS);
    this._bond = 'double';
    this._dialled = false;
    this._fillT = -1;
    this._fillDur = 1.2;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.strokeStyle = c.label; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x - 17, y + 7); g.lineTo(x - 9, y - 7); g.lineTo(x - 1, y + 7);
        g.lineTo(x + 7, y - 7); g.lineTo(x + 15, y + 7);
        g.stroke();
      }, text: 'a drawing is shorthand', sub: 'the letters are left out' },
      { icon: (g, x, y) => {
        g.strokeStyle = darken(c.label, 0.2); g.lineWidth = 3;
        g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x + 13, y); g.stroke();
        for (const px of [x - 13, x + 13]) {
          g.beginPath(); g.arc(px, y, 7, 0, Math.PI * 2); g.fillStyle = elCol(c, 'C'); g.fill();
        }
      }, text: 'balls and sticks', sub: 'a hundred million times bigger' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fillStyle = elCol(c, 'H'); g.fill();
        g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fillStyle = elCol(c, 'C'); g.fill();
      }, text: 'the model is not real', sub: 'no atom is a ball' },
    ];
  }

  enter(stage) {
    if (stage === S_SPOT) { this._spot.reset(); this._dialled = false; }
    if (stage === S_DOUBLE) { this._bond = 'double'; this._dialled = false; this._startFill(SKEL.butene); }
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // The double beat is about one control. The counting game is not running
    // there, so its bar would take a guess, act on the Spotter, and draw nothing.
    if (this.stage === S_DOUBLE) return id !== 'bond';
    return id === 'bond';
  }

  isControlDisabled(id) {
    if (this.stage === S_SPOT && this._spot.busy) return true;
    if (id === 'commit') return this.stage === S_SPOT && (this._spot.revealed || this._spot.done);
    if (id === 'next') return this.stage === S_SPOT && (!this._spot.revealed || this._spot.done);
    return false;
  }

  getControlValue(id) {
    if (id === 'c') return String(this._spot.guessC);
    if (id === 'h') return String(this._spot.guessH);
    if (id === 'bond') return this._bond;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const spot = this._spot;
    if (id === 'c') spot.guessC = Math.max(0, Math.min(30, parseInt(value, 10) || 0));
    else if (id === 'h') spot.guessH = Math.max(0, Math.min(30, parseInt(value, 10) || 0));
    else if (id === 'commit') this._commit();
    else if (id === 'next') this._next();
    else if (id === 'bond') {
      this._bond = value === 'single' ? 'single' : 'double';
      this._dialled = true;
      this._startFill(this._bond === 'double' ? SKEL.butene : SKEL.butane);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SPOT || this._spot.busy) return;
    if (p.x < BOARD.x || p.x > BOARD.x + BOARD.w || p.y < BOARD.y || p.y > BOARD.y + BOARD.h) return;
    if (this._spot.revealed) this._next(); else this._commit();
  }

  _startFill(sk) {
    this._fillDur = revealDur(hCount(sk, 4));
    this._fillT = 0;
  }

  _commit() {
    if (!this._spot.commit()) return;
    if (this._spot.right) this.celebrate(340, 240, 16);
  }

  _next() {
    if (this._spot.next() === 'end') this.celebrate(340, 200, 30);
  }

  update(d) {
    this._spot.step(d);
    if (this._fillT >= 0) {
      this._fillT += d;
      if (this._fillT > this._fillDur) this._fillT = -1;
    }
  }

  busy() {
    return this._spot.busy || this._fillT >= 0;
  }

  draw(ctx, c, t) {
    drawBoard(ctx, c, BOARD);
    if (this.stage === S_LENS) this._drawLensBeat(ctx, c, t);
    else if (this.stage === S_SPOT) this._drawSpot(ctx, c, t);
    else this._drawDouble(ctx, c, t);
  }

  /** The shorthand under the Lens card: what the whole lesson is about. */
  _drawLensBeat(ctx, c) {
    const sk = SKEL.hexane;
    const k = fitK(sk, 420, 64, 40, 62);
    drawSketch(ctx, c, sk, { pts: placeSk(sk, 340, 442, k) });
  }

  // -- beat 1 ---------------------------------------------------------------------
  _drawSpot(ctx, c, t) {
    const spot = this._spot;
    if (spot.done) return this._drawResults(ctx, c);
    const sk = spot.sk;
    pill(ctx, c, `drawing ${spot.i + 1} of ${spot.set.length}`, 44, 92, { bg: c.labelMuted, size: 15, align: 'left' });
    if (spot.revealed) {
      const p = popAt(this.age, 0) ?? { scale: 1, alpha: 1 };
      pill(ctx, c, sk.tag, 636, 92, { bg: c.s2, size: 15, align: 'right', ...p });
    }
    this._drawPips(ctx, c);
    // the drawing, and the model it stands for
    const k = fitK(sk, 380, 110, 56, 148);
    const pts = placeSk(sk, 340, 240, k);
    const u = spot.revealT;
    ctx.save();
    ctx.globalAlpha = spot.revealed ? Math.max(0, 1 - u / 0.3) : 1;
    drawSketch(ctx, c, sk, { pts });
    ctx.restore();
    if (spot.revealed) drawReal(ctx, c, sk, { pts, t: u, face: true });
    // the rule the guess is made with, chalked along the bottom of the slate
    pill(ctx, c, 'corners and ends: carbon', 200, 340, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'fill to four bonds', 480, 340, { bg: c.labelMuted, size: 15 });
    // the counts, on the wall under the board
    let gx = 44;
    gx += pill(ctx, c, `carbons: ${spot.guessC}`, gx, 414, { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, `hydrogens: ${spot.guessH}`, gx, 414, { bg: c.labelMuted, size: 15, align: 'left' });
    const a = spot.answer;
    pill(ctx, c, spot.revealed ? `C${a.c} H${a.h}` : '? C, ? H', 636, 414,
      { bg: spot.revealed ? c.s2 : c.labelMuted, size: 15, align: 'right' });
    const p = popAt(this.age, 0) ?? { scale: 1, alpha: 1 };
    if (spot.revealed) {
      const r = pill(ctx, c, spot.right ? 'right' : spot.missText(), 340, 462,
        { bg: spot.right ? c.good : c.bad, size: 15, ...p });
      drawMark(ctx, c, r.x0 - 20, 462, 13, spot.right);
    } else {
      pill(ctx, c, 'tap the board to commit', 340, 462, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawPips(ctx, c) {
    const spot = this._spot;
    const x0 = 340 - ((spot.set.length - 1) * PIP_DX) / 2;
    for (let i = 0; i < spot.set.length; i++) {
      const x = x0 + i * PIP_DX;
      const m = spot.marks[i];
      const col = m == null ? alpha(c.labelMuted, 0.4) : m ? c.good : c.bad;
      ctx.beginPath();
      ctx.arc(x, PIP_Y + 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, PIP_Y, 6, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      if (i === spot.i) {
        ctx.beginPath();
        ctx.arc(x, PIP_Y, 10, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }

  /** The whole set at the end: every drawing, its counts, and how it went. */
  _drawResults(ctx, c) {
    const spot = this._spot;
    drawCard(ctx, c, 44, 86, 592, 292);
    pill(ctx, c, 'your ten drawings', 340, 110, { bg: c.accent, size: 15 });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillText('yours', 424, 136);
    ctx.fillText('the truth', 560, 136);
    for (let i = 0; i < spot.set.length; i++) {
      const sk = spot.set[i];
      const y = 158 + i * 22;
      const mine = spot.logs[i] ?? { c: 0, h: 0 };
      drawSketch(ctx, c, sk, { pts: placeSk(sk, 96, y, fitK(sk, 44, 17)), col: alpha(c.label, 0.8), w: 3 });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.fillText(sk.tag, 130, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(`${mine.c} C, ${mine.h} H`, 424, y);
      ctx.fillStyle = c.label;
      ctx.fillText(`${cCount(sk)} C, ${hCount(sk, 4)} H`, 560, y);
      drawMark(ctx, c, 600, y, 10, !!spot.marks[i]);
    }
    const p = popAt(this.age, 0.2) ?? { scale: 1, alpha: 1 };
    pill(ctx, c, `right: ${spot.score} of ${spot.set.length}`, 340, 428, { bg: c.s2, size: 17, ...p });
  }

  // -- beat 2 ---------------------------------------------------------------------
  _drawDouble(ctx, c, t) {
    const two = this._bond === 'double';
    const sides = [
      { sk: SKEL.butane, x: 196, t: -1 },
      { sk: two ? SKEL.butene : SKEL.butane, x: 484, t: this._fillT },
    ];
    pill(ctx, c, 'one bond', 196, 104, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, two ? 'two lines' : 'one bond', 484, 104, { bg: two ? c.accent : c.labelMuted, size: 15 });
    for (const side of sides) {
      const k = fitK(side.sk, 168, 150, 30, 64);
      const pts = placeSk(side.sk, side.x, 250, k);
      ctx.save();
      ctx.globalAlpha = side.t < 0 ? 1 : Math.max(0, 1 - side.t / 0.3);
      drawSketch(ctx, c, side.sk, { pts });
      ctx.restore();
      drawReal(ctx, c, side.sk, { pts, t: side.t, face: true });
      const h = hCount(side.sk, 4);
      pill(ctx, c, `${h} hydrogens`, side.x, 340, { bg: h > 9 ? c.labelMuted : c.s2, size: 16 });
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn it to one line, then back', 340, 440, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (two) {
      const p = popAt(this.age, 0) ?? { scale: 1, alpha: 1 };
      pill(ctx, c, 'two hydrogens fewer', 340, 152, { bg: c.bad, size: 15, ...p });
    } else {
      pill(ctx, c, 'the same chain again', 340, 152, { bg: c.labelMuted, size: 15 });
    }
  }
}
