/**
 * BlendingScene-labelled - blk-l08-02-04-s04 (explain). The four paragraphs of
 * the summary, one beat each, on the same two worlds the observe slide ran:
 * what blending does to variation and to a rare version, what particles do
 * instead, the year the two ideas were read together, and what is left to hold.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Blend  - a thousand light plants and one dark, run under blending. The
 *               ladder under the panel is the rare dark's strongest descendant,
 *               one rung per generation: exactly half the one above, every
 *               time, until there is nothing left of it to be useful.
 *   1 Parts  - the same start under particles, and one cross between two
 *               carriers. The light factor is in every hybrid and comes back
 *               unchanged in one seed of four: nothing decays, it is shuffled.
 *   2 Year   - the paper in a library, the years on a line, and 1900, when the
 *               two ideas were read together for the first time.
 *   3 Nails  - both verdicts side by side, and the range each world ended on.
 *
 * Canvas: generations re-colouring the field, the ladder filling in, the paper
 * coming off the shelf. Every label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, alpha, darken, rr } from '../shared/StoryKit.js';
import {
  LAY, World, shadeCol, drawGround, drawSun, drawWorldPanel,
  drawHalving, drawPunnett, drawPaper, drawBookRow, drawVerdictCard, drawHead, drawPlant, drawDrop, speech,
} from './BlendingKit.js';

const S_BLEND = 0, S_PARTS = 1, S_YEAR = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_BLEND, dwellMs: null }],
  [{ idx: S_PARTS, dwellMs: null }],
  [{ idx: S_YEAR, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const YEARS = ['1856', '1859', '1866', '1900'];
const TIMELINE = { y: 450, x0: 104, x1: 576 };
const DOT = String.fromCharCode(0x00b7);
const CROSS_S = 1.9;        // a cross takes this long to resolve into its four seeds
const PAPER_S = 3.2;        // and the paper this long to come off the shelf

export class BlendingSceneLabelled extends StoryScene {
  static CONTINUOUS = false;                 // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Under blending, variation shrinks every generation: the spread of shades falls by about a third each time - ' +
    'its variance is exactly halved - until a population becomes uniform, and a rare ' +
    'version is diluted to nothing before it can spread, so a theory saying the useful version spreads cannot ' +
    'work. Under Mendel\'s particles the factors pass whole: a recessive factor hides in every hybrid for a ' +
    'generation and comes back unchanged, so a version can hide, spread and reappear, and selection has ' +
    'something lasting to work on. Mendel\'s paper sat unread while Darwin wrestled with this, and when it was ' +
    'rediscovered in 1900 the two ideas fitted together within a few decades. Blending halves variation and ' +
    'erases anything rare; particles keep factors whole, so variation persists.';

  static CONTROLS = [
    { type: 'button', id: 'blend', label: 'Run the rare dark again' },
    { type: 'button', id: 'parts', label: 'Run the factors again' },
    { type: 'button', id: 'cross', label: 'Cross two carriers' },
    { type: 'button', id: 'year', label: 'Replay 1900' },
    { type: 'button', id: 'again', label: 'Run both again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._paint = new World('paint', 65);
    this._part = new World('particle', 65);
    this._ladder = 1;
    this._crossAt = -1;
    this._paperAt = 0;
    this._found = -1;
  }

  // -- Beats -------------------------------------------------------------------------

  enter(stage) {
    // Every field the learner can read as progress clears on arrival, so a beat
    // reached directly and a beat reached by walking in land on one frame.
    // Both worlds start from the mixed population; the branches below name the
    // start each beat actually uses.
    this._found = -1;
    this._ladder = 1;
    this._crossAt = -1;
    this._paperAt = 0;
    this._paint.reset('mixed');
    this._part.reset('mixed');
    if (stage === S_BLEND) {
      this._paint.reset('oneDark');
      this._paint.run();
    } else if (stage === S_PARTS) {
      // no auto-run: the cross is the live moment on this beat, so it must
      // never be sitting behind a disabled control
      this._part.reset('oneDark');
    } else if (stage === S_YEAR) {
      // the paper is on the shelf; _paperAt = 0 above already puts it back
    } else {
      this._paint.run();
      this._part.run();
    }
  }

  // -- Controls ----------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_BLEND) return id !== 'blend';
    if (this.stage === S_PARTS) return id !== 'parts' && id !== 'cross';
    if (this.stage === S_YEAR) return id !== 'year';
    return id !== 'again';
  }

  isControlDisabled(id) { return id === 'cross' ? false : this._paint.busy || this._part.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._found = -1;
    if (id === 'blend') {
      this._paint.reset('oneDark');
      this._ladder = 1;
      this._paint.run();
    } else if (id === 'parts') {
      this._part.reset('oneDark');
      this._crossAt = -1;
      this._part.run();
    } else if (id === 'cross') {
      this._crossAt = 0;
    } else if (id === 'year') {
      this._paperAt = 0;
    } else if (id === 'again') {
      this._paint.reset('mixed').run();
      this._part.reset('mixed').run();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------------

  update(d) {
    this._paint.step(d);
    this._part.step(d);
    const s = this.stage;
    if (s === S_BLEND) {
      if (this._paint.gen > this._ladder * 6 && this._ladder < 6) this._ladder += 1;
      if (!this._paint.busy && this._paint.ran > 0 && this._found < 0) {
        this._found = 0;
        this.celebrate(LAY.big.x + 200, LAY.big.y + 120, 22);
      }
    } else if (s === S_PARTS) {
      if (this._crossAt >= 0) {
        // the cross is over at CROSS_S; a counter that ran on for ever would
        // read as a model that never comes to rest
        if (this._crossAt < CROSS_S) this._crossAt += d;
        if (this._crossAt > 1.9 && this._found < 0) {
          this._found = 0;
          this.celebrate(LAY.big.x + 200, LAY.big.y + 120, 22);
        }
      } else if (!this._part.busy && this._part.ran > 0 && this._found < 0) {
        this._found = 0;
        this.celebrate(LAY.big.x + 200, LAY.big.y + 120, 22);
      }
    } else if (s === S_YEAR) {
      if (this._paperAt < PAPER_S) this._paperAt += d;
    } else if (!this._paint.busy && !this._part.busy && this._found < 0) {
      this._found = 0;
      this.celebrate(W / 2, 300, 30);
    }
    // the pop is over long before 2 s; stopping the counter there keeps a
    // finished celebration from looking like a model that never comes to rest
    if (this._found >= 0 && this._found < 2) this._found += d;
  }

  busy() {
    const s = this.stage;
    if (s === S_YEAR) return this._paperAt < PAPER_S;
    if (s === S_PARTS) return this._part.busy || (this._crossAt >= 0 && this._crossAt < CROSS_S);
    return this._paint.busy || this._part.busy;
  }

  // -- Frame paint -------------------------------------------------------------------

  draw(ctx, c, t) {
    const s = this.stage;
    if (s === S_YEAR) this._drawYear(ctx, c, t);
    else drawGround(ctx, c, LAY.big.y + LAY.big.h);
    if (s === S_YEAR) return;
    drawSun(ctx, c, 622, 30, t);
    if (s === S_BLEND) this._drawBlend(ctx, c, t);
    else if (s === S_PARTS) this._drawParts(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  /** Beat 0: the rare dark under blending, and the ladder of halves. */
  _drawBlend(ctx, c, t) {
    drawWorldPanel(ctx, c, LAY.big, this._paint, { focus: true, name: 'paint world: the rare dark', mech: {} });
    pill(ctx, c, 'a population becomes uniform', 220, 30, { bg: c.s8, size: 15 });
    const rungs = Math.max(1, this._ladder);
    drawHalving(ctx, c, 110, 444, 460, rungs, { age: this._found });
    if (this._found >= 0) {
      const p = popAt(this._found, 0.1);
      if (p) pill(ctx, c, 'erased before it can spread', 340, 504, { bg: c.bad, size: 15, ...p });
    } else {
      pill(ctx, c, 'the rare dark is running', 340, 504, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 1: the same start under particles, and one cross between two carriers. */
  _drawParts(ctx, c, t) {
    drawWorldPanel(ctx, c, LAY.big, this._part, { focus: true, name: 'particle world: the rare dark', mech: {} });
    drawPunnett(ctx, c, 60, 456, { s: 0.92, age: this._crossAt >= 0 ? this._crossAt : 0.01 });
    if (this._crossAt < 0) {
      pill(ctx, c, 'cross two carriers', W / 2, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._crossAt > 1.9 && this._found >= 0) {
      const z = popAt(this._found, 0.1);
      if (z) pill(ctx, c, 'two carriers, one cross', 300, 404, { bg: c.s5, size: 15, ...z });
      const q = popAt(this._found, 0.1);
      if (q) pill(ctx, c, 'nothing decayed: it was shuffled', 340, 30, { bg: c.good, size: 15, ...q });
    }
  }

  /** Beat 2: the paper, the years, and 1900. */
  _drawYear(ctx, c, t) {
    drawGround(ctx, c, 396);
    drawSun(ctx, c, 622, 30, t);
    pill(ctx, c, `Darwin 1859 ${DOT} Mendel 1866`, W / 2, 30, { bg: c.s2, size: 15 });
    drawVerdictCard(ctx, c, 26, 74, 300, 316, {
      title: 'in the library', col: c.s5,
      art: (g, cc, x, y, w, h) => {
        drawBookRow(g, cc, x + 30, y + 118, 240, { upper: true });
        drawBookRow(g, cc, x + 22, y + 208, 256);
        pill(g, cc, 'printed 1866', x + w / 2, y + 238, { bg: cc.s5, size: 15 });
        speech(g, cc, x + 34, y + 284, 'nobody opened it', cc.s5, { size: 15 });
      },
    });
    drawVerdictCard(ctx, c, 354, 74, 300, 316, {
      title: 'rediscovered 1900', col: c.good,
      art: (g, cc, x, y, w, h) => {
        const p = Math.max(0, Math.min(1, this._paperAt / 2.1));
        const e = 1 - Math.pow(1 - p, 3);
        // the paper waiting flat on the shelf, then flying to land between the
        // two ideas it was always about
        if (p < 0.05) {
          rr(g, x + 122, y + 186, 54, 12, 3);
          g.fillStyle = darken(cc.raised, 0.3); g.fill();
          rr(g, x + 122, y + 183, 54, 12, 3);
          g.fillStyle = cc.raised; g.fill();
        }
        drawDrop(g, cc, x + 62, y + 152, 21, shadeCol(cc, 0.5));
        drawPlant(g, cc, x + 238, y + 202, shadeCol(cc, 1), { hr: 16, face: true });
        const px = x + 150, py = y + 120 + e * 34;
        drawPaper(g, cc, px, py, 0.95, { rot: -0.05 + e * 0.5 });
        g.save();
        g.strokeStyle = alpha(cc.good, 0.8);
        g.lineWidth = 2.5;
        g.setLineDash([4, 5]);
        g.beginPath();
        g.moveTo(px - 16 * e - 8, py + 26 * e);
        g.lineTo(x + 86, y + 178);
        g.moveTo(px + 16 * e + 8, py + 26 * e);
        g.lineTo(x + 214, y + 170);
        g.stroke();
        g.setLineDash([]);
        g.restore();
        pill(g, cc, 'the average of two', x + 62, y + 230, { bg: cc.s8, size: 14 });
        pill(g, cc, 'one from each', x + 238, y + 230, { bg: cc.s3, size: 14 });
        pill(g, cc, 'two ideas, one fit', x + w / 2, y + 284, { bg: cc.good, size: 15 });
      },
    });
    this._drawTimeline(ctx, c, t);
    if (this._paperAt > 2.4) {
      const p = popAt(this._paperAt, 2.4);
      if (p) pill(ctx, c, 'the fit holds to this day', W / 2, TIMELINE.y + 50, { bg: c.good, size: 15, ...p });
    }
  }

  _drawTimeline(ctx, c, t) {
    const y = TIMELINE.y;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(TIMELINE.x0, y); ctx.lineTo(TIMELINE.x1, y);
    ctx.strokeStyle = alpha(c.labelMuted, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    YEARS.forEach((yr, i) => {
      const x = TIMELINE.x0 + (TIMELINE.x1 - TIMELINE.x0) * (i / (YEARS.length - 1));
      const last = i === YEARS.length - 1;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = last ? c.good : c.s2; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2; ctx.stroke();
      pill(ctx, c, yr, x, y + 20, { bg: last ? c.good : c.s2, size: 14 });
    });
    ctx.restore();
  }

  /** Beat 3: the two verdicts, and the range each world ended on. */
  _drawNails(ctx, c, t) {
    drawWorldPanel(ctx, c, LAY.big, this._part, { focus: false, name: 'particle world, generation 50', mech: {} });
    const a = popAt(this.age, 0.3);
    const b = popAt(this.age, 0.7);
    drawVerdictCard(ctx, c, 26, 404, 300, 112, {
      title: `blend ${DOT} range ${this._paint.readout.range.toFixed(2)}`, col: c.bad,
      art: (g, cc, x, y, w) => {
        [1, 0.5, 0.25, 0.125, 0.0625].forEach((v, i) => {
          drawHead(g, cc, x + 44 + i * 52, y + 58, shadeCol(cc, v), 13, i === 0 ? 'happy' : 'flat');
        });
        if (a) pill(g, cc, 'halves it every time', x + w / 2, y + 88, { bg: cc.bad, size: 14, ...a });
      },
    });
    drawVerdictCard(ctx, c, 354, 404, 300, 112, {
      title: `particles ${DOT} range ${this._part.readout.range.toFixed(2)}`, col: c.good,
      art: (g, cc, x, y, w) => {
        for (let i = 0; i < 5; i++) {
          const n = Math.min(2 ** i, 4);
          for (let k = 0; k < n; k++) {
            drawHead(g, cc, x + 44 + i * 52 + (k - (n - 1) / 2) * 11, y + 58, shadeCol(cc, 1), 4.6, 'flat');
          }
        }
        if (b) pill(g, cc, 'keeps the whole factor', x + w / 2, y + 88, { bg: cc.good, size: 14, ...b });
      },
    });
  }
}
