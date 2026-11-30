/**
 * HelixZipperScene-mispair-labelled - blk-l04-08-05-s04 (explain). The size
 * match, told in four beats: a gap the rungs have to span, a pair dropped into
 * it, a wrong pair that will not fit, and the whole helix with one of each
 * shape in it.
 *
 * Beats (splitSteps() counts 4):
 *   0 Gap    - the two backbones a fixed distance apart, and one big plus one
 *              small landing exactly across it, bonds and all
 *   1 Wrong  - a pair too long for the gap, and beside it one too short
 *   2 Order  - the letters shuffled into a new order, the width unchanged
 *   3 Mark   - one bulge and one pinch in a real helix, and the mark they leave
 *
 * Canvas: a pair drops into a measured gap, the rails flex, and a whole helix
 * is re-zipped; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, font, rr, alpha, darken,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Helix, helixGeo, rungAt, drawHelixStretch, drawRungMark, drawWidthBars, drawBondDots,
  drawGapBench, drawDNABackdrop, pairText, bondNote, isWatsonCrick, shapeLabel, widthLabel, reachNm,
  WIDTH_GOOD, FORCEABLE,
} from './HelixZipperKit.js';

const S_GAP = 0, S_WRONG = 1, S_ORDER = 2, S_MARK = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_GAP, dwellMs: null }],
  [{ idx: S_WRONG, dwellMs: null }],
  [{ idx: S_ORDER, dwellMs: null }],
  [{ idx: S_MARK, dwellMs: null }],
];

/** The close-up bench of beats 0 and 1: two bead backbones, a fixed gap. */
const BENCH = { cx: 340, y0: 214, n: 2, step: 62, beadR: 24 };
const TWO_BENCH = { y0: 210, n: 2, step: 58, beadR: 17, leftX: 184, rightX: 496 };
/** The whole helix of beats 2 and 3. */
const GEO = { n: 7, dy: 42, rBig: 19, tilt: 8, x: 300, yTop: 72 };
const CARD = { x: 466, y: 96, w: 196, h: 132 };
/** The last beat's helix: one rung too long, two rungs along one too short. */
const MARK_PAIRS = { 2: 'A-G', 5: 'C-T' };
const TAG = {
  [S_GAP]: 'a gap every rung must span',
  [S_WRONG]: 'two shapes, one width',
  [S_ORDER]: 'any order, same width',
  [S_MARK]: 'the mark a wrong pair leaves',
};
const DROP_S = 0.7;

export class HelixZipperSceneMispairLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two backbones a fixed distance apart, held at that distance by the pairs, with a rung that has to span the ' +
    'gap. A big base plus a small base spans it exactly, and the edge groups meet at the right distance for ' +
    'hydrogen bonds: that is adenine with thymine and guanine with cytosine. Two big bases are too long, so the ' +
    'rails bulge; two small bases are too short, so the rails pinch. Neither makes the Watson-Crick set of bonds, ' +
    'two for A-T and three for G-C, however many bonds of its own it forms. The letters can be in any order and ' +
    'the helix stays the same width, because every position holds one of the two acceptable pairs. The ' +
    'nanometre figures on the readouts are the sim\u2019s own numbers; a real mispair moves a rung by about a ' +
    'tenth of a nanometre, and the direction is the point.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'Drop in:', options: FORCEABLE.map((p) => ({ value: p, label: pairText(p) })) },
    { type: 'button', id: 'drop', label: 'Drop it in again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pair = 'G-C';
    this._dropT = DROP_S;
    this._droppedAge = -1;
    this._found = false;
    this._foundAge = 0;
    this._tried = new Set();
  }

  // -- Model ---------------------------------------------------------------------------

  /** The pair on the left bench, and the opposite wrong shape beside it. */
  get _letters() { return this._pair.split('-'); }
  get _mirror() {
    const [a, b] = this._letters;
    return this._spans(a, b) > WIDTH_GOOD ? ['C', 'T'] : ['A', 'G'];
  }
  _spans(a, b) { return 2 * (reachNm(a) + reachNm(b)); }
  _railWord(a, b) { return this._spans(a, b) > WIDTH_GOOD ? 'the rails bulge' : 'the rails pinch'; }

  enter(stage) {
    this._pair = stage === S_WRONG ? 'A-G' : 'G-C';
    this._dropT = DROP_S;
    this._droppedAge = -1;
    this._found = false;
    this._foundAge = 0;
    this._tried = new Set();
    if (stage === S_ORDER || stage === S_MARK) {
      // the same seven rungs, the letters in a new order
      const h = new Helix({ n: GEO.n, strand: stage === S_MARK ? 'ATCGTAC' : 'GTACATG', sel: stage === S_MARK ? 2 : 3 });
      if (stage === S_MARK) for (const k of Object.keys(MARK_PAIRS)) h.force(+k, MARK_PAIRS[k]);
      this._hx = h;
    } else {
      this._hx = new Helix({ n: GEO.n, strand: 'ATGCTAG', sel: 3 });
    }
    this._note();
    // enter() changes the pair, and the mounted select does not re-read
    // getControlValue() on its own: ask for it, or the bar names another pair.
    this.requestUiUpdate?.();
  }

  _note() {
    const [a, b] = this._letters;
    this._hx.note(pairText(this._pair), widthLabel(a, b), bondNote(a, b));
  }

  _setPair(pair) {
    this._pair = pair;
    const [a, b] = this._letters;
    const shape = isWatsonCrick(a, b) ? 'right' : (this._spans(a, b) > WIDTH_GOOD ? 'big' : 'small');
    this._tried.add(shape);
    this._dropT = 0;
    this._droppedAge = -1;
    this._hx.readings = [];
    if (this.stage === S_ORDER || this.stage === S_MARK) this._hx.force(this._hx.sel, pair);
    this._note();
    this._checkFound();
  }

  /** The idea, found by trying all three shapes and landing back on a right pair. */
  _checkFound() {
    if (this._found) return;
    if (this._tried.has('big') && this._tried.has('small') && this._tried.has('right') && isWatsonCrick(...this._letters)) {
      this._found = true;
      this._foundAge = 0;
      this.celebrate(340, 210, 30);
    }
  }

  update(d) {
    if (this._dropT < DROP_S) {
      this._dropT = Math.min(DROP_S, this._dropT + d);
      if (this._dropT >= DROP_S && this._droppedAge < 0) this._droppedAge = this.age;
    }
    if (this._found) this._foundAge += d;
  }

  busy() {
    return this._dropT < DROP_S || (this._found && this._foundAge < 1.4);
  }

  // -- Controls ------------------------------------------------------------------------

  isControlDisabled() { return this._dropT < DROP_S; }
  getControlValue(id) { return id === 'pair' ? this._pair : undefined; }
  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') this._setPair(value);
    else if (id === 'drop') { this._dropT = 0; this._droppedAge = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_ORDER && this.stage !== S_MARK) return;
    const g = helixGeo(GEO);
    for (let i = 0; i < this._hx.n; i++) {
      if (Math.abs(p.y - g.yAt(i)) > g.dy / 2) continue;
      if (Math.abs(p.x - g.x) <= g.rBig + 20) { this._hx.sel = i; return; }
    }
  }

  // -- Draw ----------------------------------------------------------------------------

  get _drop() { return Math.max(0, Math.min(1, this._dropT / (DROP_S * 0.72))); }

  draw(ctx, c, t) {
    drawDNABackdrop(ctx, c, t);
    if (this._fade === 0) return;
    pill(ctx, c, TAG[this.stage], 20, 26, { bg: c.s5, size: 15, align: 'left' });
    if (this.stage === S_GAP) this._drawGap(ctx, c, t);
    else if (this.stage === S_WRONG) this._drawWrong(ctx, c, t);
    else this._drawWhole(ctx, c, t);
    this._drawReading(ctx, c);
    this._drawHint(ctx, c, t);
  }

  /** Beat 0: the fixed gap, and the learner's pair landing across it. */
  _drawGap(ctx, c, t) {
    const [a, b] = this._letters;
    const bench = drawGapBench(ctx, c, { ...BENCH, top: a, bot: b, drop: this._drop, t });
    const up = BENCH.y0 - BENCH.step;
    leader(ctx, 140, up, bench.lx - 34, up, c.labelMuted, 0.8);
    pill(ctx, c, 'sugar', 106, up, { bg: c.labelMuted, size: 14 });
    const down = BENCH.y0 + BENCH.step;
    leader(ctx, 168, down, bench.lx - 28, down, c.labelMuted, 0.8);
    pill(ctx, c, 'phosphate', 106, down, { bg: c.labelMuted, size: 14 });
    const fits = isWatsonCrick(a, b);
    pill(ctx, c, 'the gap: 2.0 nm', 552, BENCH.y0 - 36, { bg: c.accent, size: 15 });
    pill(ctx, c, widthLabel(a, b), 552, BENCH.y0, { bg: fits ? c.good : c.bad, size: 15 });
    pill(ctx, c, bondNote(a, b), 552, BENCH.y0 + 36, { bg: fits ? c.warning : c.bad, size: 15 });
    const q = popAt(this.age, 0.35);
    if (q) {
      pill(ctx, c, fits ? shapeLabel(a, b) : this._railWord(a, b), 340, BENCH.y0 + 104, {
        bg: fits ? c.good : c.warning, size: 15, ...q,
      });
    }
  }

  /** Beat 1: the learner's pair on the left bench, the opposite wrong shape on the right. */
  _drawWrong(ctx, c, t) {
    const [a, b] = this._letters;
    const [m, n] = this._mirror;
    const B = { ...TWO_BENCH, cx: TWO_BENCH.leftX, top: a, bot: b, drop: this._drop, t };
    const R = { ...TWO_BENCH, cx: TWO_BENCH.rightX, top: m, bot: n, drop: this._drop, t };
    drawGapBench(ctx, c, B);
    drawGapBench(ctx, c, R);
    for (const [cx, [p, q]] of [[TWO_BENCH.leftX, [a, b]], [TWO_BENCH.rightX, [m, n]]]) {
      pill(ctx, c, widthLabel(p, q), cx, B.y0 + 100, { bg: c.bad, size: 15 });
      pill(ctx, c, bondNote(p, q), cx, B.y0 + 132, { bg: c.bad, size: 15 });
      pill(ctx, c, this._railWord(p, q), cx, B.y0 + 164, { bg: c.warning, size: 15 });
    }
    pill(ctx, c, 'the gap: 2.0 nm', 340, B.y0 + 30, { bg: c.accent, size: 15 });
    const q1 = popAt(this.age, 0.3);
    if (q1) pill(ctx, c, 'too long to fit', TWO_BENCH.leftX, 104, { bg: c.bad, size: 15, ...q1 });
    const q2 = popAt(this.age, 0.6);
    if (q2) pill(ctx, c, 'too short to reach', TWO_BENCH.rightX, 104, { bg: c.bad, size: 15, ...q2 });
  }

  /** Beats 2 and 3: the whole helix, the rung being read, and every rung's width. */
  _drawWhole(ctx, c, t) {
    const h = this._hx;
    const g = helixGeo(GEO);
    const sel = h.sel;
    drawHelixStretch(ctx, c, h, g, { t, strainRing: true });
    drawRungMark(ctx, c, h, g, sel, c.accent);
    const r = rungAt(h, g, sel);
    const strained = !h.right(sel);
    const col = strained ? c.bad : c.good;
    this._caliper(ctx, g.x, r.ly, r.p, col);

    rr(ctx, CARD.x, CARD.y + 4, CARD.w, CARD.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'this rung', CARD.x + 14, CARD.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = col;
    ctx.font = font(c, 800, 28, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(widthLabel(h.top(sel), h.bot(sel)), CARD.x + 14, CARD.y + 56);
    pill(ctx, c, shapeLabel(h.top(sel), h.bot(sel)), CARD.x + 14, CARD.y + 84, {
      bg: strained ? c.bad : c.good, size: 14, align: 'left',
    });
    drawBondDots(ctx, c, CARD.x + 18, CARD.y + 110, h.bonds(sel));
    pill(ctx, c, 'bonds', CARD.x + 100, CARD.y + 110, { bg: c.labelMuted, size: 14, align: 'left' });

    if (this.stage === S_ORDER) {
      const q = popAt(this.age, 0.3);
      if (q) {
        const r3 = rungAt(h, g, 3);
        leader(ctx, 204, g.yAt(3), r3.lx - 26, g.yAt(3), c.good, 0.85);
        pill(ctx, c, 'any order, same width', 150, g.yAt(3), { bg: c.good, size: 15, ...q });
      }
    } else {
      // the callouts follow the rung they name, so straightening one updates them
      for (const [i, cx, at] of [[2, 170, 0.3], [5, 430, 0.6]]) {
        const shape = h.shape(i);
        const text = shape === 'right' ? 'back to 2.0 nm' : shape === 'big' ? 'one bulge' : 'one pinch';
        const r2 = rungAt(h, g, i);
        const yy = g.yAt(i);
        const q = popAt(this.age, at);
        if (!q) continue;
        const left = cx < g.x;
        leader(ctx, left ? cx + 49 : cx - 49, yy, left ? r2.lx - 26 : r2.rx + 26, yy, c.bad, 0.85);
        pill(ctx, c, text, cx, yy, { bg: c.bad, size: 15, ...q });
      }
    }
    drawKabir(ctx, c, 556, 300, 0.58, this.stage === S_MARK ? 'think' : 'proud', t);

    pill(ctx, c, 'widths, every rung', 20, 356, { bg: c.s5, size: 14, align: 'left' });
    drawWidthBars(ctx, c, h, g, { x: 20, y: 368, w: 452, hgt: 54 });
  }

  /** A dashed span with a solid tick at each rail, clear of the bases. */
  _caliper(ctx, x, y, half, col) {
    ctx.save();
    ctx.strokeStyle = alpha(col, 0.9);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x - half - 18, y);
    ctx.lineTo(x + half + 18, y);
    ctx.stroke();
    ctx.restore();
    for (const s of [-1, 1]) {
      rr(ctx, x + s * (half + 18) - 2.5, y - 10, 5, 20, 2.5);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }

  /** The running record, on the bench under the apparatus. */
  _drawReading(ctx, c) {
    const r = this._hx.readings[this._hx.readings.length - 1];
    if (!r) return;
    pill(ctx, c, 'your last pair', 20, 448, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${r.left}    ${r.mid}    ${r.right}`, 176, 448);
  }

  _drawHint(ctx, c, t) {
    const text = this.stage === S_GAP ? 'try another pair'
      : this.stage === S_WRONG ? 'try the other shape'
        : 'tap a rung, then a pair';
    pill(ctx, c, text, 340, 496, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
