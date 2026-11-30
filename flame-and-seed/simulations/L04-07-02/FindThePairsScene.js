/**
 * FindThePairsScene - blk-l04-07-02-s02 (observe). Try all six pairs of bases
 * and count the hydrogen bonds each one makes: A with U, G with C, then the
 * four that do not work. Read the width of each pair that does.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the Lens card: the bases are drawn flat and enormous, and the
 *               bonds are drawn as dotted lines because they are really pulls.
 *   1 A + U   - the two cards are picked out of the tray; bring them together
 *               and count the bonds.
 *   2 G + C   - the same again, and this one makes three.
 *   3 the four - A with G, A with C, G with U, C with U. Each one records why
 *               it fails: too wide, too narrow, givers facing givers, takers
 *               facing takers.
 *   4 width   - the two that work, one above the other, bars the same length:
 *               1.1 nm each.
 *
 * Canvas: the bases slide together, the bonds draw themselves one at a time,
 * and the bars and rungs all move. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, alpha } from '../shared/StoryKit.js';
import {
  LETTERS, PAIR_ORDER, pairKey, pairLabel, pairResult, baseCol,
  drawPair, drawWidthBar, drawPanel, drawRecord, drawPips, drawBaseCard,
  drawBench, hitTray, L, PairRun, popAt, pill,
} from './FindPairsKit.js';

const S_LENS = 0, S_AU = 1, S_GC = 2, S_FOUR = 3, S_WIDTH = 4;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_AU, dwellMs: null }],
  [{ idx: S_GC, dwellMs: null }],
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_WIDTH, dwellMs: null }],
];

/** The pair each beat points at. s02 names the order, so each beat opens on it. */
const BEAT_PAIR = { [S_AU]: ['A', 'U'], [S_GC]: ['G', 'C'], [S_FOUR]: ['A', 'G'], [S_WIDTH]: ['A', 'U'] };
const TOPIC = {
  [S_AU]: 'try A with U',
  [S_GC]: 'try G with C',
  [S_FOUR]: 'the other four pairs',
  [S_WIDTH]: 'the pairs that work',
};

export class FindThePairsScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: one run per press, then still
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Four base cards on a bench, each with a hydrogen knob or a nitrogen or oxygen knob along one edge. Pick two ' +
    'and bring them together. Adenine with uracil makes two hydrogen bonds and holds; guanine with cytosine makes ' +
    'three. The other four pairs make none: adenine with guanine is two big bases and too wide, cytosine with ' +
    'uracil is two small ones and too narrow, adenine with cytosine puts givers opposite givers, and guanine with ' +
    'uracil puts takers opposite takers. Every pair that works is one big base and one small, so both are the same ' +
    'width: one point one nanometres.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'Pair:', options: PAIR_ORDER.map(([a, b]) => ({
      value: pairKey(a, b), label: pairLabel(a, b),
    })) },
    { type: 'button', id: 'go', label: 'Bring them together' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new PairRun();
    this._rec = {};
    this._won = {};
    this._a = 'A';
    this._b = 'U';
    this._pick = null;
    this._landAge = -1;
  }

  // -- beats ----------------------------------------------------------------------

  enter(stage) {
    const p = BEAT_PAIR[stage] ?? BEAT_PAIR[S_AU];
    this._a = p[0];
    this._b = p[1];
    this._pick = null;
    this._landAge = -1;
    this._run.reset(this._a, this._b);
    // Reached directly at the last beat: the two pairs that work are already on
    // the record, so their widths can be read. No confetti: nobody found them
    // from here, the beat was simply landed on.
    if (stage === S_WIDTH) for (const [a, b] of [['A', 'U'], ['G', 'C']]) this._note(a, b);
    this.requestUiUpdate?.();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 7, y, 4, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.beginPath(); g.arc(x + 7, y, 4, 0, Math.PI * 2);
          g.fillStyle = c.s4; g.fill();
        },
        text: 'drawn 100 million times too big',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.good; g.lineWidth = 3; g.setLineDash([4, 4]);
          g.beginPath(); g.moveTo(x - 15, y); g.lineTo(x + 15, y); g.stroke();
          g.setLineDash([]);
        },
        text: 'bonds drawn as dotted lines', sub: 'really they are pulls',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.accent; g.fill();
        },
        text: 'a circle gives, a diamond takes', sub: 'the real groups are atoms',
      },
    ];
  }

  // -- controls --------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._run.busy; }
  getControlValue(id) { return id === 'pair' ? pairKey(this._a, this._b) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') {
      const row = PAIR_ORDER.find(([a, b]) => pairKey(a, b) === value);
      if (row) { this._a = row[0]; this._b = row[1]; }
      this._landAge = -1;
      this._run.reset(this._a, this._b);
    } else if (id === 'go') this._go();
    this.requestUiUpdate?.();
  }

  /** A tap on a card picks it; a second tap on a different card runs the pair. */
  pointerUp(p) {
    if (this.stage === S_LENS || this._run.busy) return;
    const key = hitTray(p);
    if (!key) return;
    if (this._pick == null) { this._pick = key; this.requestUiUpdate?.(); return; }
    if (this._pick === key) { this._pick = null; this.requestUiUpdate?.(); return; }
    this._a = this._pick;
    this._b = key;
    this._pick = null;
    this._go();
  }

  _go() {
    if (this._a === this._b || this._run.busy) return;
    this._landAge = -1;
    this._run.start(this._a, this._b);
  }

  // -- frame ------------------------------------------------------------------------

  update(d) {
    if (this._run.step(d) === 'done') {
      this._landAge = 0;
      const r = this._run.r;
      this._note(r.a, r.b);
      if (r.holds && !this._won[r.a + r.b]) {
        this._won[r.a + r.b] = true;
        this.celebrate(L.centre, L.pairY - 24, 26);
      }
      this.requestUiUpdate?.();
    }
    if (this._landAge >= 0) this._landAge += d;
  }

  busy() { return this._run.busy || (this._landAge >= 0 && this._landAge < 0.45); }

  _note(a, b) {
    const r = pairResult(a, b);
    this._rec[pairKey(a, b)] = { n: r.n, holds: r.holds, why: r.why, width: r.width };
    return r;
  }

  _tried() { return Object.keys(this._rec).length; }
  _known(a, b) { return !!this._rec[pairKey(a, b)]; }
  _foundWorking() { return PAIR_ORDER.filter(([a, b]) => this._known(a, b) && pairResult(a, b).holds); }

  // -- the picture -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c);
    if (this.stage === S_LENS) { this._lensBehind(ctx, c); return; }
    this._top(ctx, c, t);
    if (this.stage === S_WIDTH) this._widthBeat(ctx, c);
    else this._bench(ctx, c, t);
    this._recordPanel(ctx, c);
    this._tray(ctx, c);
    this._hints(ctx, c, t);
  }

  /**
   * Behind the Lens card: the four cards from s01, on a low bench under it. They
   * sit BELOW the card on purpose - the card's own rows are text, and a card
   * tucked behind them would be read as the box those words live in.
   */
  _lensBehind(ctx, c) {
    const y = 384;
    for (let i = 0; i < LETTERS.length; i++) {
      const x = L.tray.x0 + i * L.tray.step;
      drawBaseCard(ctx, c, LETTERS[i], { x, y, w: L.tray.w, h: 110 }, { s: 0.6 });
    }
  }

  _top(ctx, c, t) {
    pill(ctx, c, TOPIC[this.stage] ?? 'find the pairs', 16, L.top, { bg: c.accent, size: 15, align: 'left' });
    const run = this._run;
    const p = popAt(this.age, 0.3);
    if (p) pill(ctx, c, `${run.a} + ${run.b}`, 400, L.top,
      { bg: baseCol(c, run.a), size: 15, ...p });
  }

  /** Beats 1-3: the chosen pair, brought together, and what it made. */
  _bench(ctx, c, t) {
    const st = L.stage;
    drawPanel(ctx, c, st.x, st.y, st.w, st.h, 'the two edges', { tint: c.accent });
    const run = this._run;
    const known = this._known(run.a, run.b);
    const box = drawPair(ctx, c, run.a, run.b, L.centre, L.pairY, L.pairS, {
      r: run.r,
      slide: run.busy ? run.slide : 0,
      shown: run.busy ? run.shown : (known ? run.r.lines.length : 0),
      bondU: (i) => (run.busy ? run.bondU(i) : 1),
    });
    // one chip on each base, so the letters are never guesswork
    pill(ctx, c, run.a, box.edgeA - 26, 84, { bg: baseCol(c, run.a), size: 16, display: true });
    pill(ctx, c, run.b, box.edgeB + 26, 84, { bg: baseCol(c, run.b), size: 16, display: true });
    if (run.busy) {
      pill(ctx, c, 'count them', L.centre, L.countY, { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 6) });
      return;
    }
    if (!run.busy) drawWidthBar(ctx, c, box.x0, box.x1, L.barY, { holds: run.r.holds });
    if (known) {
      const p = popAt(this._landAge < 0 ? 99 : this._landAge, 0);
      if (p) {
        pill(ctx, c, run.r.holds ? `${run.r.n} hydrogen bonds` : 'nothing forms', L.centre, L.countY,
          { bg: run.r.holds ? c.good : c.bad, size: 18, display: true, ...p });
      }
    } else {
      pill(ctx, c, 'how many bonds?', L.centre, L.countY,
        { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    if (run.r.holds) {
      pill(ctx, c, run.r.n === 2 ? 'giver meets taker, twice' : 'giver meets taker, three times',
        L.centre, L.whyY, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, run.r.why, L.centre, L.whyY, { bg: c.warning, size: 15 });
    }
  }

  /** Beat 4: the two pairs that work, drawn the same width, one above the other. */
  _widthBeat(ctx, c) {
    const st = L.stage;
    drawPanel(ctx, c, st.x, st.y, st.w, st.h, null, { tint: c.good });
    const q = popAt(this.age, 0.2);
    if (q) pill(ctx, c, 'read the width', 212, 52, { bg: c.labelMuted, size: 14, ...q });
    const s = 0.7;
    const ys = [110, 224];
    const bars = ys.map((y, i) => {
      const [a, b] = i === 0 ? ['A', 'U'] : ['G', 'C'];
      const r = pairResult(a, b);
      const box = drawPair(ctx, c, a, b, L.centre, y, s, { r, shown: r.lines.length, bondU: () => 1 });
      const p = popAt(this.age, 0.4 + i * 0.6);
      if (p) {
        pill(ctx, c, `${a} + ${b}`, L.centre, y - 30, { bg: c.accent, size: 15, ...p });
        drawWidthBar(ctx, c, box.x0, box.x1, y + 32, { holds: true, plain: true });
      }
      return box;
    });
    // the two bars start and end on the same lines: that is the whole beat
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    for (const x of [bars[0].x0, bars[0].x1]) {
      ctx.moveTo(x, ys[0] + 32);
      ctx.lineTo(x, ys[1] + 32);
    }
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'one big + one small', L.centre, 288, { bg: c.warning, size: 15, ...(popAt(this.age, 1.3) ?? {}) });
  }

  _recordPanel(ctx, c) {
    const found = this._foundWorking();
    let foot = null;
    if (found.length === 2) foot = 'both pairs: 1.1 nm';
    else if (found.length === 1) foot = 'one pair so far';
    drawRecord(ctx, c, L.record, this._rec, {
      now: pairKey(this._a, this._b), foot, footBg: found.length === 2 ? c.good : c.warning,
    });
    drawPips(ctx, c, L.record, this._rec);
  }

  _tray(ctx, c) {
    const chosen = [this._a, this._b];
    for (let i = 0; i < LETTERS.length; i++) {
      const key = LETTERS[i];
      const x = L.tray.x0 + i * L.tray.step;
      const on = chosen.includes(key) || this._pick === key;
      // no greying out: three of the four cards are still wanted on the beat
      // that asks for the four failing pairs
      drawBaseCard(ctx, c, key, { x, y: L.tray.y, w: L.tray.w, h: L.tray.h }, {
        on, s: 0.7, tag: this._pick === key ? 'picked' : null,
      });
    }
    const n = this._tried();
    pill(ctx, c, n === 6 ? 'all six tried' : `tried: ${n} of 6`, L.tray.x0 + L.tray.w * 2 + L.tray.step,
      L.trayHint, { bg: n === 6 ? c.good : c.labelMuted, size: 15 });
    pill(ctx, c, 'four base cards', 664, L.trayHint, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _hints(ctx, c, t) {
    if (this.stage === S_WIDTH) {
      pill(ctx, c, 'same width, every time', L.centre, L.hint, { bg: c.good, size: 16, ...(popAt(this.age, 0.4) ?? {}) });
      return;
    }
    const run = this._run;
    const done = this._known(run.a, run.b);
    let text;
    let bg = c.accent;
    let pulse = false;
    if (run.busy) { text = 'watch the bonds'; bg = c.warning; }
    else if (done) {
      const left = PAIR_ORDER.filter(([a, b]) => !this._known(a, b)).length;
      text = left === 0 ? 'all six: two of them fit'
        : left === 1 ? '1 pair left to try' : `${left} pairs left to try`;
      bg = left === 0 ? c.good : c.accent;
    } else { text = 'tap two cards, then bring them'; pulse = true; }
    pill(ctx, c, text, L.centre, L.hint, { bg, size: 15, scale: pulse ? 1 + 0.04 * Math.sin(t * 5) : 1 });
  }
}
