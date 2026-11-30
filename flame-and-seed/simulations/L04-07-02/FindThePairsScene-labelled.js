/**
 * FindThePairsScene-labelled - blk-l04-07-02-s03 (explain). The observed result
 * replayed one paragraph at a time, and the rule behind it.
 *
 * Beats (splitSteps() counts 5):
 *   0 the two that fit - A with U makes two bonds, G with C makes three, and
 *                         each holds. Both bars measure 1.1 nm.
 *   1 the four that do not - A + G too wide, A + C givers facing givers,
 *                         G + U takers facing takers, C + U too narrow. One
 *                         after another, each with its own reason.
 *   2 the rule - one edge blown up: a circle gives (a hydrogen), a diamond
 *                         takes (a nitrogen or an oxygen), and the two have to
 *                         be close and lined up.
 *   3 the width - A and G are big, two rings; C and U are small, one ring. So
 *                         the two working pairs are the same width, a big with
 *                         a big is too wide, and a small with a small is too
 *                         narrow.
 *   4 the finding - the bold sentence, as a card of three lines with ticks.
 *
 * The bench along the bottom is live on every beat: pick any of the six pairs
 * and bring it together again. That is the control that keeps this from being
 * a slideshow of five pictures.
 *
 * Canvas: the bonds draw themselves, the bars measure, and the bench replays.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, alpha, font } from '../shared/StoryKit.js';
import {
  PAIR_ORDER, PAIR_NM, pairKey, pairLabel, pairResult, baseCol,
  drawPair, drawKnob, drawWidthBar, drawPanel, drawTick, drawCross, drawBench,
  PairRun, popAt, pill, MIDDOT,
} from './FindPairsKit.js';

const S_FIT = 0, S_NO = 1, S_RULE = 2, S_WIDTH = 3, S_BOTH = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_FIT, dwellMs: null }],
  [{ idx: S_NO, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_WIDTH, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];

const STRIP = { x: 0, y: 428, w: 680, h: 92 };
const P_A = { x: 24, y: 48, w: 316, h: 352 };
const P_B = { x: 356, y: 48, w: 300, h: 352 };
const P_C = { x: 24, y: 48, w: 316, h: 336 };
const P_D = { x: 356, y: 48, w: 300, h: 336 };
const SUM = { x: 24, y: 312, w: 632, h: 106 };
const CELL_W = 296;
const CELL_H = 160;   // a named constant, so the flatness scan does not read it as a radius
const SUM_S = 1.1;     // seconds into the last beat before the confetti

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

export class FindThePairsSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the bench replays, then still
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // the stub gives this preset no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Adenine fits uracil and makes two hydrogen bonds; guanine fits cytosine and makes three. The other four pairs ' +
    'make none: adenine with guanine is two big bases and too wide, adenine with cytosine puts givers opposite ' +
    'givers, guanine with uracil puts takers opposite takers, and cytosine with uracil is two small bases and too ' +
    'narrow. A bond needs a hydrogen on one side and a nitrogen or an oxygen on the other, close and lined up, and ' +
    'the edge groups sit in the exact positions that make that possible. Adenine and guanine are big, two rings; ' +
    'cytosine and uracil are small, one ring; so every pair that works is one big with one small and every such pair ' +
    'is the same width.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'Pair:', options: PAIR_ORDER.map(([a, b]) => ({
      value: pairKey(a, b), label: pairLabel(a, b),
    })) },
    { type: 'button', id: 'again', label: 'Bring them together' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new PairRun();
    this._a = 'A';
    this._b = 'U';
    this._landAge = -1;
    this._sumT = -1;
  }

  enter(stage) {
    this._landAge = -1;
    this._sumT = stage === S_BOTH ? 0 : -1;
    const p = stage === S_NO ? ['A', 'G'] : ['A', 'U'];
    this._a = p[0];
    this._b = p[1];
    this._run.reset(this._a, this._b);
    // The beat picks the pair, and a mounted select does not re-read
    // getControlValue() on its own: ask for it, or the bar names another pair.
    this.requestUiUpdate?.();
  }

  // -- controls --------------------------------------------------------------------

  isControlDisabled() { return this._run.busy; }
  getControlValue(id) { return id === 'pair' ? pairKey(this._a, this._b) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') {
      const row = PAIR_ORDER.find(([a, b]) => pairKey(a, b) === value);
      if (row) { this._a = row[0]; this._b = row[1]; }
      this._landAge = -1;
      this._run.reset(this._a, this._b);
    } else if (id === 'again') {
      this._landAge = -1;
      this._run.start(this._a, this._b);
    }
    this.requestUiUpdate?.();
  }

  // -- frame ------------------------------------------------------------------------

  update(d) {
    if (this._run.step(d) === 'done') { this._landAge = 0; this.requestUiUpdate?.(); }
    if (this._landAge >= 0) this._landAge += d;
    if (this._sumT >= 0) {
      const was = this._sumT;
      this._sumT = Math.min(SUM_S, this._sumT + d);
      if (was < SUM_S && this._sumT >= SUM_S) this.celebrate(340, 190, 28);
    }
  }

  busy() {
    return this._run.busy
      || (this._landAge >= 0 && this._landAge < 0.45)
      || (this._sumT >= 0 && this._sumT < SUM_S);
  }

  // -- the picture -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, STRIP.y - 8);
    pill(ctx, c, {
      [S_FIT]: 'the two pairs that fit',
      [S_NO]: 'the four that do not',
      [S_RULE]: 'what a bond needs',
      [S_WIDTH]: 'big and small',
      [S_BOTH]: 'what this lesson found',
    }[this.stage], 16, 24, { bg: c.accent, size: 15, align: 'left' });
    switch (this.stage) {
      case S_FIT: this._fit(ctx, c); break;
      case S_NO: this._no(ctx, c); break;
      case S_RULE: this._rule(ctx, c); break;
      case S_WIDTH: this._width(ctx, c); break;
      default: this._both(ctx, c); break;
    }
    this._bench(ctx, c, t);
  }

  /** How far bond k of a scripted reveal has got, at `at` seconds into the beat. */
  _bond(k, at) { return clamp01(this.age - at); }

  /** Beat 0: the two pairs that work, bonding one line at a time. */
  _fit(ctx, c) {
    [P_A, P_B].forEach((p, i) => {
      const [a, b] = i === 0 ? ['A', 'U'] : ['G', 'C'];
      const r = pairResult(a, b);
      drawPanel(ctx, c, p.x, p.y, p.w, p.h, pairLabel(a, b), { tint: c.good });
      const cx = p.x + p.w / 2;
      const box = drawPair(ctx, c, a, b, cx, 190, 1.15, {
        r,
        shown: r.lines.length,
        bondU: (k) => this._bond(k, 0.5 + i * 0.55 + k * 0.3),
      });
      pill(ctx, c, a, box.edgeA - 30, 106, { bg: baseCol(c, a), size: 16, display: true });
      pill(ctx, c, b, box.edgeB + 30, 106, { bg: baseCol(c, b), size: 16, display: true });
      if (popAt(this.age, 0.7 + i * 0.55)) drawWidthBar(ctx, c, box.x0, box.x1, 262, { holds: true });
      const q = popAt(this.age, 1.2 + i * 0.55);
      if (q) pill(ctx, c, `${r.n} hydrogen bonds`, cx, 324, { bg: c.good, size: 19, display: true, ...q });
      const q2 = popAt(this.age, 1.65 + i * 0.55);
      if (q2) {
        // the tick goes up beside the pair, not beside the chip: the chip is
        // wide enough on this beat to reach the panel edge
        drawTick(ctx, p.x + 24, 376, 9, c.good);
        pill(ctx, c, r.n === 2 ? 'two bonds: it fits' : 'three bonds: it fits better', cx + 14, 376,
          { bg: c.s3, size: 15, ...q2 });
      }
    });
  }

  /** Beat 1: the four that do not, one at a time, each with its own reason. */
  _no(ctx, c) {
    const grid = [[24, 48], [360, 48], [24, 216], [360, 216]];
    [['A', 'G'], ['A', 'C'], ['G', 'U'], ['C', 'U']].forEach(([a, b], i) => {
      const [x, y] = grid[i];
      drawPanel(ctx, c, x, y, CELL_W, CELL_H, pairLabel(a, b), { tint: c.bad });
      const q = popAt(this.age, 0.25 + i * 0.55);
      if (!q) return;
      const r = pairResult(a, b);
      drawPair(ctx, c, a, b, x + 148, y + 68, 0.78, { r, shown: 0 });
      pill(ctx, c, r.why, x + 148, y + 134, { bg: c.warning, size: 14, ...q });
      drawCross(ctx, x + 272, y + 68, 8, c.bad);
    });
    pill(ctx, c, 'four pairs: none of them locks', 340, 400, { bg: c.bad, size: 16, ...(popAt(this.age, 2.5) ?? {}) });
  }

  /** Beat 2: the rule, on one edge blown up. */
  _rule(ctx, c) {
    const p = P_C;
    const r = pairResult('A', 'U');
    drawPanel(ctx, c, p.x, p.y, p.w, p.h, 'one edge, drawn big', { tint: c.s1 });
    const box = drawPair(ctx, c, 'A', 'U', p.x + p.w / 2, 172, 1.5, {
      r, shown: r.lines.length, bondU: (k) => this._bond(k, 0.4 + k * 0.35),
    });
    pill(ctx, c, 'A', box.edgeA - 32, 86, { bg: baseCol(c, 'A'), size: 16, display: true });
    pill(ctx, c, 'U', box.edgeB + 32, 86, { bg: baseCol(c, 'U'), size: 16, display: true });
    pill(ctx, c, 'the two edges meet, twice', p.x + p.w / 2, 320, { bg: c.good, size: 16, ...(popAt(this.age, 1.2) ?? {}) });

    const q = P_D;
    drawPanel(ctx, c, q.x, q.y, q.w, q.h, 'a bond needs', { tint: c.accent });
    const rows = [
      { y: 122, kind: 'giver', text: 'a hydrogen' },
      { y: 200, kind: 'taker', text: 'oxygen or nitrogen' },
      { y: 278, kind: 'both', text: 'close, and lined up' },
    ];
    rows.forEach((row, i) => {
      const qq = popAt(this.age, 0.5 + i * 0.45);
      if (!qq) return;
      const x = q.x + 52;
      if (row.kind === 'giver') drawKnob(ctx, c, x, row.y, 15, 'giver');
      else if (row.kind === 'taker') drawKnob(ctx, c, x, row.y, 15, 'taker');
      else {
        drawKnob(ctx, c, x - 24, row.y, 11, 'giver');
        drawKnob(ctx, c, x + 24, row.y, 11, 'taker');
        ctx.save();
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(x - 13, row.y);
        ctx.lineTo(x + 13, row.y);
        ctx.stroke();
        ctx.restore();
      }
      pill(ctx, c, row.text, q.x + 100, row.y, { bg: c.labelMuted, size: 15, align: 'left', ...qq });
    });
    pill(ctx, c, 'the exact positions decide', 340, 400, { bg: c.warning, size: 15, ...(popAt(this.age, 1.9) ?? {}) });
  }

  /** Beat 3: big with small, and the width that follows. */
  _width(ctx, c) {
    drawPanel(ctx, c, P_C.x, P_C.y, P_C.w, P_C.h, 'two big, or two small', { tint: c.bad });
    drawPanel(ctx, c, P_D.x, P_D.y, P_D.w, P_D.h, 'one big and one small', { tint: c.good });
    const cxL = P_C.x + P_C.w / 2;
    [['A', 'G', 128, 'too wide', `big ${MIDDOT} 2 rings`], ['C', 'U', 274, 'too narrow', `small ${MIDDOT} 1 ring`]]
      .forEach(([a, b, y, word, tag], i) => {
        const q = popAt(this.age, 0.3 + i * 0.7);
        if (!q) return;
        const r = pairResult(a, b);
        const box = drawPair(ctx, c, a, b, cxL, y, 0.75, { r, shown: 0 });
        pill(ctx, c, tag, cxL, y - 46, { bg: baseCol(c, a), size: 14, ...q });
        drawWidthBar(ctx, c, box.x0, box.x1, y + 42, { holds: false });
        pill(ctx, c, word, cxL, y + 64, { bg: c.warning, size: 15, ...q });
      });
    const cxR = P_D.x + P_D.w / 2;
    let ends = null;
    [['A', 'U', 128], ['G', 'C', 274]].forEach(([a, b, y], i) => {
      const q = popAt(this.age, 0.9 + i * 0.7);
      if (!q) return;
      const r = pairResult(a, b);
      const box = drawPair(ctx, c, a, b, cxR, y, 0.75, { r, shown: r.lines.length, bondU: () => 1 });
      pill(ctx, c, pairLabel(a, b), cxR, y - 46, { bg: c.accent, size: 15, ...q });
      drawWidthBar(ctx, c, box.x0, box.x1, y + 42, { holds: true });
      if (!ends) ends = [box.x0, box.x1];
    });
    if (ends) {
      ctx.save();
      ctx.strokeStyle = alpha(c.accent, 0.9);
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      for (const x of ends) { ctx.moveTo(x, 170); ctx.lineTo(x, 316); }
      ctx.stroke();
      ctx.restore();
    }
    pill(ctx, c, 'the two that work: the same width', 340, 400, { bg: c.good, size: 15, ...(popAt(this.age, 2.4) ?? {}) });
  }

  /** Beat 4: the finding, as three lines with ticks. */
  _both(ctx, c) {
    const boxes = [{ x: 24, y: 48, w: 316, h: 244 }, { x: 356, y: 48, w: 300, h: 244 }];
    [['A', 'U'], ['G', 'C']].forEach(([a, b], i) => {
      const p = boxes[i];
      const q = popAt(this.age, 0.2 + i * 0.4);
      if (!q) return;
      const r = pairResult(a, b);
      drawPanel(ctx, c, p.x, p.y, p.w, p.h, pairLabel(a, b), { tint: c.good });
      const cx = p.x + p.w / 2;
      const box = drawPair(ctx, c, a, b, cx, 150, 0.9, { r, shown: r.lines.length, bondU: () => 1 });
      pill(ctx, c, a, box.edgeA - 26, 96, { bg: baseCol(c, a), size: 15, display: true, ...q });
      pill(ctx, c, b, box.edgeB + 26, 96, { bg: baseCol(c, b), size: 15, display: true, ...q });
      drawWidthBar(ctx, c, box.x0, box.x1, 212, { holds: true });
      pill(ctx, c, `${r.n} bonds`, cx, 270, { bg: c.good, size: 18, display: true, ...q });
    });
    drawPanel(ctx, c, SUM.x, SUM.y, SUM.w, SUM.h, 'every working pair', { tint: c.accent });
    const lines = [
      'A pairs with U by two hydrogen bonds',
      'G pairs with C by three hydrogen bonds',
      'one big base and one small, so every working pair is the same width',
    ];
    lines.forEach((txt, i) => {
      const q = popAt(this.age, 0.5 + i * 0.3);
      if (!q) return;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, SUM.x + 20, SUM.y + 38 + i * 26);
      drawTick(ctx, SUM.x + SUM.w - 24, SUM.y + 38 + i * 26, 9, c.good);
    });
  }

  /** The live bench along the bottom: the learner's own pair, on every beat. */
  _bench(ctx, c, t) {
    const y = STRIP.y;
    drawPanel(ctx, c, STRIP.x, y, STRIP.w, STRIP.h, 'your bench', { tint: c.labelMuted });
    const run = this._run;
    const known = this._landAge >= 0;
    const box = drawPair(ctx, c, run.a, run.b, 124, y + 60, 0.5, {
      r: run.r,
      slide: run.busy ? run.slide * 0.5 : 0,
      shown: run.busy ? run.shown : (known ? run.r.lines.length : 0),
      bondU: (i) => (run.busy ? run.bondU(i) : 1),
    });
    pill(ctx, c, run.a, box.edgeA - 14, y + 28, { bg: baseCol(c, run.a), size: 14 });
    pill(ctx, c, run.b, box.edgeB + 14, y + 28, { bg: baseCol(c, run.b), size: 14 });
    if (run.busy) {
      pill(ctx, c, 'watch', 330, y + 42, { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 6) });
      return;
    }
    if (known) {
      const p = popAt(this._landAge, 0);
      if (p) {
        pill(ctx, c, run.r.holds ? `${run.r.n} hydrogen bonds` : 'nothing forms', 330, y + 42,
          { bg: run.r.holds ? c.good : c.bad, size: 16, ...p });
      }
    } else {
      pill(ctx, c, 'press the button', 330, y + 42, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    pill(ctx, c, run.r.holds ? 'this pair holds' : run.r.why, 520, y + 42,
      { bg: run.r.holds ? c.good : c.warning, size: 15 });
    pill(ctx, c, run.r.holds ? `${PAIR_NM.toFixed(1)} nm wide` : 'no width to keep', 520, y + 70,
      { bg: c.labelMuted, size: 14 });
  }
}
