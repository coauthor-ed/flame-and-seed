/**
 * SexChromosomeScene - blk-l08-03-04-s02 (observe). Build the twenty-third
 * pair, run a meiosis, read the gametes off a tray, cross them in Punnett's
 * square, and then break the line-up on purpose and count the chromosomes in
 * the child that comes out the other side.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the twenty-third pair at true relative size, the rest greyed;
 *               the square is Punnett's; a failing pair is drawn failing.
 *   1 Build   - build XX, run meiosis, list the gametes; then build XY, run
 *               it, list those. Every gamete carries one of the pair.
 *   2 Square  - the mother's gametes across, the father's down, four boxes to
 *               read. Two XX, two XY.
 *   3 Pair 21 - nondisjunction on for the twenty-first pair in one parent. Run
 *               it, look at the gametes, fertilise one with a normal gamete,
 *               and count the child's chromosomes.
 *   4 Pair 23 - the same on the twenty-third pair, in whichever parent the dial
 *               names. A father is XY, so his gametes come out X + Y or none,
 *               and the children are XXY and XO. A mother is XX, so hers come
 *               out X + X or none, and the children are XXX or XXY, and XO.
 *               All of them live.
 *
 * Canvas: the copies walking to the line-up, the threads pulling them to the
 * ends, the four gametes flying out of the cell into the tray, and the child's
 * karyotype filling in are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, alpha, mix, rr, leader, drawClockIcon } from '../shared/StoryKit.js';
import { drawBench, drawField } from '../L08-01-03/MitosisKit.js';
import {
  LAY, trayX, MeiosisRun, drawKaryotype, drawGamete, drawRun, drawSquare, squareAt,
  drawBaby, pairName, gameteLabel, grey, XLONG, NORMAL_CHILD, TIMES,
} from './SexChromKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_BUILD = 1, S_SQUARE = 2, S_PAIR21 = 3, S_PAIR23 = 4;

const SQ = { x: 340, y: 120, headW: 52, headH: 46, cw: 130, ch: 96 };
const HOLD_S = 0.8;            // s: the tray stays up, and busy, this long
const WIN_S = 2.4;             // s: the confetti and the verdict pop
/** What a meiosis of each pair makes when nothing goes wrong. */
const PLAIN = { XX: ['X', 'X', 'X', 'X'], XY: ['X', 'X', 'Y', 'Y'] };
/** The two members of the pair a beat is about. */
const PAIR_OF = { 21: ['A', 'B'] };
/**
 * The twenty-third pair, in the parent the dial names. A mother is XX and has
 * no Y to give; a father is XY and parts the long from the short.
 */
const pair23 = (who) => (who === 'mother' ? ['X', 'X'] : ['X', 'Y']);
const lerp = (a, b, u) => a + (b - a) * u;

export class SexChromosomeScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One cell with one pair of chromosomes inside it, and the other twenty-two pairs greyed above. Build XX, run ' +
    'meiosis and all four gametes carry an X; build XY and two carry an X and two carry a Y. Punnett\'s square ' +
    'puts the mother\'s gametes across and the father\'s down, so the four boxes read XX, XX, XY and XY. Now switch ' +
    'nondisjunction on. The pair fails to part at the line-up, both members walk to the same end, and the four ' +
    'gametes come out two, two, none and none: the pair\'s four copies all land in two of the gametes and none in ' +
    'the other two. Fertilise the two-copy gamete with a normal one and the child has 47 chromosomes, three of the ' +
    'twenty-first pair; fertilise the empty one and the child has 45, with one. Do the same on the twenty-third ' +
    'pair. In the father, whose pair is X and Y, the gametes come out X and Y together or empty, and the children ' +
    'are XXY and XO. In the mother, who is XX and has no Y to give, the gametes come out two X together or empty, ' +
    'and the children are XXX or XXY, and XO. All of them live, 47 and 45 chromosomes.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'Build the pair:', options: [{ value: 'XX', label: 'XX' }, { value: 'XY', label: 'XY' }] },
    { type: 'select', id: 'ndj', label: 'Fail at the line-up:', options: [{ value: '21', label: pairName(21) }, { value: '23', label: pairName(23) }] },
    { type: 'select', id: 'parent', label: 'In which parent:', options: [{ value: 'mother', label: 'mother' }, { value: 'father', label: 'father' }] },
    { type: 'button', id: 'run', label: 'Run meiosis' },
    { type: 'button', id: 'square', label: 'Draw the square' },
    { type: 'button', id: 'fertilise', label: 'Fertilise' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun();
  }

  lensRows(c) {
    const rods = (col) => (g, x, y) => {
      rr(g, x - 15, y - 14, 5, 28, 2.5); g.fillStyle = col; g.fill();
      rr(g, x - 3, y - 4, 5, 9, 2.5); g.fillStyle = col; g.fill();
    };
    return [
      { icon: rods(c.s1), text: `X drawn ${XLONG}${TIMES} longer than Y`, sub: 'true relative size, 156 to 57' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 4; i++) {
          g.beginPath(); g.arc(x - 14 + i * 7, y, 2.6, 0, Math.PI * 2);
          g.fillStyle = grey(c); g.fill();
        }
        g.beginPath(); g.arc(x + 15, y, 5, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
      }, text: 'the other 22 pairs are greyed', sub: 'only this pair is in the cell' },
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'the square is Punnett\'s', sub: 'a failed pair is drawn failing' },
    ];
  }

  enter(stage) {
    void stage;
    this._pair = 'XX';
    this._ndj = 23;
    this._parent = 'father';
    this._lists = {};              // which pairs have been built, run and listed
    this._rods = null;             // the four gametes of the last run
    this._sel = -1;
    this._child = null;
    this._drawn = false;
    this._read = [false, false, false, false];
    this._hold = 0;
    this._doneAt = -1;
    this._sqAt = -1;
    this._fired = false;
    this._run.reset({ a: 'X', b: 'X' });
    this.requestUiUpdate?.();
  }

  // -- controls --------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_BUILD) return id === 'ndj' || id === 'parent' || id === 'square' || id === 'fertilise';
    if (this.stage === S_SQUARE) return id !== 'square';
    return id === 'pair' || id === 'square';
  }

  isControlDisabled(id) {
    if (this._run.busy || this._hold > 0) return true;
    if (id === 'fertilise') return this._sel < 0 || !this._rods;
    return false;
  }

  getControlValue(id) {
    if (id === 'pair') return this._pair;
    if (id === 'ndj') return String(this._ndj);
    if (id === 'parent') return this._parent;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') { this._pair = value; this._clearRun(); }
    else if (id === 'ndj') { this._ndj = Number(value); this._clearRun(); }
    else if (id === 'parent') { this._parent = value; this._clearRun(); }
    else if (id === 'run') this._go();
    else if (id === 'square') { this._drawn = true; this._read = [false, false, false, false]; this._sqAt = -1; this._doneAt = -1; }
    else if (id === 'fertilise') this._fertilise();
    this.requestUiUpdate?.();
  }

  _clearRun() {
    this._rods = null;
    this._sel = -1;
    this._child = null;
    this._doneAt = -1;
    this._hold = 0;
    this._run.reset({ a: 'X', b: 'X' });
  }

  /** The pair this beat runs, whether it fails at the line-up, and whose it is. */
  _target() {
    if (this.stage === S_LENS || this.stage === S_BUILD) {
      const xx = this._pair === 'XX';
      return { ms: xx ? ['X', 'X'] : ['X', 'Y'], ndj: false, hot: 23, tag: this._pair, who: xx ? 'mother' : 'father' };
    }
    if (this.stage === S_SQUARE) return { ms: ['X', 'Y'], ndj: false, hot: 23, tag: 'square', who: 'both' };
    const no = this.stage === S_PAIR21 ? 21 : 23;
    const ms = no === 23 ? pair23(this._parent) : PAIR_OF[21].slice();
    return { ms, ndj: true, hot: no, tag: pairName(no), who: this._parent };
  }

  _go() {
    const tg = this._target();
    this._rods = null;
    this._sel = -1;
    this._child = null;
    this._doneAt = -1;
    this._hold = 0;
    this._run.start({ a: tg.ms[0], b: tg.ms[1], ndj: tg.ndj });
  }

  /** The child a gamete makes with a normal one from the other parent. */
  _fertilise() {
    if (this._sel < 0 || !this._rods) return;
    const tg = this._target();
    const n = this._rods[this._sel].length;
    // A mother's doubled gamete takes the father's X or his Y, so it is XXX or
    // XXY. A father's carries both already, so the mother's X makes it XXY.
    const mother = tg.hot === 23 && tg.who === 'mother';
    this._child = {
      copies: n,
      count: NORMAL_CHILD + (n - 1),
      ms: tg.ms,
      hot: tg.hot,
      mother,
      label: tg.hot === 23
        ? (n === 2 ? (mother ? 'XXX or XXY' : 'XXY') : n === 0 ? 'XO' : 'XX or XY')
        : (n === 2 ? '3 of 21' : n === 0 ? '1 of 21' : '2 of 21'),
      ok: n === 1,
    };
    this._doneAt = 0;
    this._fired = n !== 1;
    if (n !== 1) this.celebrate(LAY.kid.x + LAY.kid.w / 2, LAY.kid.y + 46, 30);
    this.requestUiUpdate?.();
  }

  // -- the model -------------------------------------------------------------------

  update(d) {
    if (this._hold > 0) this._hold -= d;
    const was = this._run.busy;
    const ended = this._run.step(d);
    if (ended === 'fly') {
      const tg = this._target();
      this._rods = this._run.gametes().map((g) => g.rods.slice());
      if (!tg.ndj) this._lists[tg.tag] = this._rods;
    }
    if (was && !this._run.busy) this._hold = HOLD_S;
    if (this._doneAt >= 0) this._doneAt = Math.min(WIN_S, this._doneAt + d);
    if (this._sqAt >= 0) this._sqAt = Math.min(WIN_S, this._sqAt + d);
  }

  busy() {
    return this._run.busy || this._hold > 0
      || (this._doneAt >= 0 && this._doneAt < WIN_S)
      || (this._sqAt >= 0 && this._sqAt < WIN_S);
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_SQUARE) {
      if (!this._drawn || this._run.busy) return;
      const i = squareAt(SQ, p);
      if (i < 0) return;
      this._read[i] = true;
      this._sqAt = this._read.every(Boolean) && this._sqAt < 0 ? 0 : this._sqAt;
      if (this._sqAt === 0 && !this._fired) {
        this._fired = true;
        this.celebrate(SQ.x + 196, SQ.y + 130, 36);
      }
      this.requestUiUpdate?.();
      return;
    }
    if (this._run.busy || !this._rods) return;
    if (p.y < LAY.tray.y - 54 || p.y > LAY.tray.y + 54) return;
    let hit = -1;
    for (let i = 0; i < 4; i++) if (Math.abs(p.x - trayX(i)) < 44) hit = i;
    this._sel = hit;
    this._child = null;
    this._doneAt = -1;
    this._fired = false;
    this.requestUiUpdate?.();
  }

  // -- draw ------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 24, 372, 252, 20);
    const tg = this._target();
    drawKaryotype(ctx, c, {
      x: LAY.karyo.x0, y: LAY.karyo.y, pitch: LAY.karyo.pitch, rod: LAY.karyo.rod,
      hot: tg.hot, ms: tg.ms, copies: tg.ms.length, hotK: tg.hot === 23 ? 0.8 : 0.95,
    });
    this._drawEyepiece(ctx, c, t, tg);
    if (this.stage === S_SQUARE) this._drawSquareBeat(ctx, c, t);
    else {
      this._drawTray(ctx, c, t, tg);
      this._drawPanel(ctx, c, t, tg);
      if (this.stage === S_BUILD) {
        this._strip(ctx, c, tg.hot, [tg.ms[0]], 1, 'inside a gamete');
        pill(ctx, c, '46 in a child', 664, LAY.kidKar.y + 4, { bg: c.s3, size: 15, align: 'right' });
      }
    }
    this._drawChips(ctx, c, t, tg);
  }

  _drawEyepiece(ctx, c, t, tg) {
    const cell = LAY.cell;
    drawField(ctx, c, cell.x, cell.y, cell.r, t);
    drawRun(ctx, c, this._run, cell, t);
    pill(ctx, c, tg.hot === 23 ? 'the twenty-third pair' : pairName(tg.hot), cell.x, 398,
      { bg: tg.hot === 23 ? c.s1 : c.s3, size: 15 });
    const q = popAt(this.age, 0.4);
    if (q) {
      pill(ctx, c, tg.ndj ? 'the pair will not part' : 'the line-up holds the cut', cell.x, 122,
        { bg: tg.ndj ? c.bad : c.good, size: 15, ...q });
    }
    if (tg.ndj && this._run.i >= 3) pill(ctx, c, 'nothing', cell.x + cell.r * 0.52, cell.y, { bg: c.bad, size: 15 });
    if (tg.who !== 'both') {
      pill(ctx, c, `in the ${tg.who}'s meiosis`, cell.x, 430, { bg: c.s5, size: 15 });
    }
  }

  _drawTray(ctx, c, t, tg) {
    const flying = this._run.i >= 3;
    for (let i = 0; i < 4; i++) {
      const cx = trayX(i);
      // the empty slot, so the tray never changes size
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(cx, LAY.tray.y - 12, 29, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.stroke, 0.5); ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      const rods = flying ? this._run.gametes()[i].rods : null;
      if (!rods) continue;
      const f = this._run.fly(i);
      const from = this._run.flyStart(i, LAY.tray.y);
      const px = lerp(from.x, cx, f), py = lerp(from.y, LAY.tray.y - 12, f);
      const sc = 0.62 + 0.38 * Math.min(1, f * 1.5);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(sc, sc);
      ctx.translate(-px, -py);
      drawGamete(ctx, c, px, py, { rods, r: 26, k: 0.5, sel: this._sel === i });
      ctx.restore();
      if (f >= 1) {
        const n = rods.length;
        pill(ctx, c, gameteLabel(rods), cx, LAY.tray.y + 32, { bg: n === 1 ? c.good : c.warning, size: 15 });
      }
    }
    if (this._run.busy) {
      pill(ctx, c, this._run.chip, 480, 150, { bg: c.warning, size: 16 });
    } else if (this._rods) {
      const wrong = this._rods.filter((r) => r.length !== 1).length;
      pill(ctx, c, wrong ? `${wrong} of 4 wrong` : 'one of the pair, each', 480, 150,
        { bg: wrong ? c.warning : c.good, size: 15 });
      if (this._sel >= 0) {
        const n = this._rods[this._sel].length;
        const from = this._run.flyStart(this._sel, LAY.tray.y);
        leader(ctx, from.x, from.y, trayX(this._sel), LAY.tray.y - 46, c.accent, 0.8);
        pill(ctx, c, n === 1 ? 'normal one' : n === 2 ? 'two copies' : 'none', 664, 150,
          { bg: n === 1 ? c.good : c.warning, size: 15, align: 'right' });
      }
    } else {
      const p = popAt(this.age, 0.3);
      if (p) {
        pill(ctx, c, 'run the meiosis', 480, 150,
          { bg: c.accent, size: 16, ...p, scale: (p.scale ?? 1) * (1 + 0.04 * Math.sin(t * 4)) });
      }
    }
  }

  /** The panel under the tray: X against Y on the first beat, the child after. */
  _drawPanel(ctx, c, t, tg) {
    const K = LAY.kid;
    drawCard(ctx, c, K.x, K.y, K.w, K.h);
    if (this.stage === S_BUILD) {
      pill(ctx, c, 'long and short', K.x + 16, K.y, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, '23 in a gamete', K.x + 16, K.y + 52, { bg: c.s3, size: 16, align: 'left' });
      rodAt(ctx, c, K.x + 220, K.y + 52, 48, c.s1);
      rodAt(ctx, c, K.x + 260, K.y + 52, 17.5, c.s8);
      const a = pill(ctx, c, 'X, long', K.x + 212, K.y + 100, { bg: c.s1, size: 15 });
      pill(ctx, c, 'Y, short', a.x0 + a.w + 8, K.y + 100, { bg: c.s8, size: 15, align: 'left' });
      return;
    }
    if (!this._child) {
      pill(ctx, c, 'the child', K.x + 16, K.y, { bg: c.labelMuted, size: 14, align: 'left' });
      const say = this._sel >= 0 ? 'now fertilise it'
        : this._rods ? 'tap a gamete to follow it' : 'run the meiosis first';
      pill(ctx, c, say, K.x + K.w / 2, K.y + 58, { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
      return;
    }
    const ch = this._child;
    pill(ctx, c, 'the child', K.x + 16, K.y, { bg: c.labelMuted, size: 14, align: 'left' });
    drawBaby(ctx, c, K.x + 58, K.y + 58, 30, { mood: ch.ok ? 'ok' : 'think', t, swatch: c.s3 });
    const px = K.x + 130, py = K.y + 52;
    if (ch.hot === 23) {
      // The father's gamete arrives already holding X and Y, so the child is
      // X X Y. The mother's holds two X, and the father's sperm decides the
      // third: X X X, or X X Y. The drawn set is the part both agree on.
      const rods = ch.copies === 2
        ? (ch.mother
          ? [['X', 34, c.s1], ['X', 34, c.s1], ['X', 34, c.s1]]
          : [['X', 34, c.s1], ['X', 34, c.s1], ['Y', 13, c.s8]])
        : ch.copies === 0 ? [['X', 34, c.s1]] : [['X', 34, c.s1], ['X', 34, c.s1]];
      rods.forEach((r, i) => rodAt(ctx, c, px + i * 17, py, r[1], r[2]));
    } else {
      const n = ch.copies === 2 ? 3 : ch.copies === 0 ? 1 : 2;
      for (let i = 0; i < n; i++) rodAt(ctx, c, px + i * 15, py, 30, c.copies === 2 && i === 2 ? c.warning : c.s3);
    }
    pill(ctx, c, ch.label, px, K.y + 100, { bg: ch.ok ? c.good : c.warning, size: 15 });
    const q = this._doneAt >= 0 ? popAt(this._doneAt, 0) : null;
    if (!q) return;
    ctx.fillStyle = c.label;
    ctx.font = `800 30px ${c.fontDisplay}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ch.count), K.x + K.w - 16, K.y + 44);
    pill(ctx, c, 'chromosomes', K.x + K.w - 16, K.y + 74, { bg: c.s5, size: 14, align: 'right', ...q });
    pill(ctx, c, ch.copies === 2 ? 'three of a pair' : ch.copies === 0 ? 'one of a pair' : 'the usual count',
      K.x + K.w - 16, K.y + 100, { bg: ch.ok ? c.good : c.warning, size: 14, align: 'right', ...q });
    this._strip(ctx, c, ch.hot, ch.ms, ch.copies, "the child's set");
  }

  _drawSquareBeat(ctx, c, t) {
    const egg = this._lists.XX || PLAIN.XX;
    const sperm = this._lists.XY || PLAIN.XY;
    const cell = LAY.cell;
    if (!this._drawn) {
      const p = popAt(this.age, 0.3);
      if (p) {
        pill(ctx, c, 'draw the square', SQ.x + 196, SQ.y + 119,
          { bg: c.accent, size: 16, ...p, scale: (p.scale ?? 1) * (1 + 0.04 * Math.sin(t * 4)) });
      }
      return;
    }
    const n = this._read.filter(Boolean).length;
    const first = this._read.findIndex(Boolean);
    if (first >= 0) this._strip(ctx, c, 23, first % 2 === 0 ? ['X', 'X'] : ['X', 'Y'], 2, "the child's set");
    const cells = [[0, 1], [2, 3]].map((row) => row.map((k) => ({
      label: k < 2 ? 'XX' : 'XY', read: this._read[k], bg: k < 2 ? c.s1 : c.s8,
    })));
    drawSquare(ctx, c, {
      ...SQ, t,
      top: [{ rods: [egg[0]] }, { rods: [egg[1]] }],
      side: [{ rods: [sperm[0]] }, { rods: [sperm[1]] }],
      cells, sel: -1,
    });
    pill(ctx, c, 'sperm down', SQ.x + 26, SQ.y - 18, { bg: c.s8, size: 14 });
    pill(ctx, c, 'eggs across', SQ.x + 52 + SQ.cw + 32, SQ.y - 18, { bg: c.s1, size: 14 });
    if (n === 4) {
      const q = this._sqAt >= 0 ? popAt(this._sqAt, 0) : null;
      if (q) pill(ctx, c, 'two XX, two XY: half and half', SQ.x + 196, SQ.y + 262, { bg: c.good, size: 16, ...q });
    } else {
      pill(ctx, c, `read the children: ${n} of 4`, SQ.x + 196, SQ.y + 262,
        { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
    const k = this._read.findIndex(Boolean);
    if (k >= 0) {
      const girl = k % 2 === 0;
      pill(ctx, c, `${girl ? 'XX' : 'XY'}, ${NORMAL_CHILD} chromosomes`, 664, LAY.kidKar.y + 4,
        { bg: girl ? c.s1 : c.s8, size: 15, align: 'right' });
    }
  }

  /** The wide set of twenty-three pairs along the bottom: a gamete's, or a child's. */
  _strip(ctx, c, hot, ms, copies, label) {
    drawKaryotype(ctx, c, {
      x: LAY.kidKar.x0, y: LAY.kidKar.y, pitch: LAY.kidKar.pitch, rod: LAY.kidKar.rod,
      hot, ms, copies, hotK: hot === 23 ? 0.55 : 0.75,
    });
    pill(ctx, c, label, 664, LAY.kidKar.y - 28, { bg: c.s5, size: 14, align: 'right' });
  }

  _drawChips(ctx, c, t, tg) {
    const beat = ['the twenty-third pair', 'build the pair', "Punnett's square", 'nondisjunction', 'nondisjunction'][this.stage];
    pill(ctx, c, beat, 22, 24, { bg: c.s1, size: 15, align: 'left' });
    if (this.stage === S_BUILD) {
      let px = 244;
      for (const key of ['XX', 'XY']) {
        const done = !!this._lists[key];
        px += pill(ctx, c, done ? `${key} listed` : key, px, 24,
          { bg: done ? c.good : c.labelMuted, size: 14, align: 'left' }).w + 8;
      }
      pill(ctx, c, '23 pairs', 664, 24, { bg: c.labelMuted, size: 14, align: 'right' });
    } else if (tg.ndj) {
      pill(ctx, c, `fails in the ${tg.who}`, 664, 24, { bg: c.s5, size: 14, align: 'right' });
    } else {
      pill(ctx, c, '23 pairs', 664, 24, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    void t;
  }
}

/** A short rod, for the pair drawn inside a card. */
function rodAt(ctx, c, x, y, len, col) {
  rr(ctx, x - 3.5, y - len / 2 + 3, 8, len + 3, 4);
  ctx.fillStyle = mix(col, c.bgDeep, 0.35); ctx.fill();
  rr(ctx, x - 3.5, y - len / 2, 8, len, 4);
  ctx.fillStyle = col; ctx.fill();
}
