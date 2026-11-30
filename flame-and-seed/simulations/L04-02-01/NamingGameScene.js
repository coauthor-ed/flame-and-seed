/**
 * NamingGameScene - blk-l04-02-01-s02 (observe). The eight alkane skeletons and
 * the shelf of seven fuels: learn the eight names by drawing each chain, then
 * order the shelf by chain length and again by boiling point.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Lens     - skeletons as chemists draw them; real chain lengths and real
 *                boiling points; the red cylinder and a candle behind the card.
 *   1 Names    - the board of eight skeletons with the names still hidden; the
 *                bench gives a name and you draw the chain, or shows a chain and
 *                you name it. Each one you get pops its name onto the board.
 *   2 Shelf    - seven fuels, already in the slots but in the wrong order. Tap
 *                two to swap them into chain-length order, then into boiling
 *                point order. The two orders turn out to be the same.
 *
 * Canvas: the skeletons, the swaps and the ladder are drawn motion; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, font, rr, mix, alpha, outBack } from '../shared/StoryKit.js';
import {
  ALKANES, CHAIN_COUNT, FUELS, alkaneOf, formula, fuelById, rangeTag, CHAIN_STEP, CHAIN_RISE,
  drawChainAt, drawMiniChain, drawFuel, drawSlot, drawMark, drawGasCylinder, DEG,
} from './ChainKit.js';
import { drawCandle } from '../L01-01-01/BurnKit.js';

const S_LENS = 0, S_NAMES = 1, S_SHELF = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_NAMES, dwellMs: null }],
  [{ idx: S_SHELF, dwellMs: null }],
];

// The name rail: eight positions in order of carbon count; a name pops in
// under its number as the learner gets it.
const RAIL = { x0: 60, pitch: 80, yNum: 62, yName: 96 };
// The draw bench: one big skeleton, built by tapping, on a wooden bench top.
const BENCH = { cy: 272, k: 1.15, top: 190, bot: 326, plank: 330 };
// The sort ladder: seven numbered slots, always full, reordered by swapping.
const LAD = { x: 58, w: 250, rowY: [64, 122, 180, 238, 296, 354, 412], h: 48, name: 214, carb: 380, bp: 540 };

const SCRAMBLE_A = ['wax', 'petrol', 'jelly', 'gas', 'kero', 'lighter', 'diesel'];
const SCRAMBLE_B = ['diesel', 'gas', 'jelly', 'lighter', 'kero', 'petrol', 'wax'];
const SWAP_S = 0.42;
const SHAKE_S = 1.3;
const WIN_S = 2.4;
const carbonCol = (c, n) => mix(c.waste, c.labelMuted, 0.15);

export class NamingGameScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Eight alkane skeletons, one to eight carbons, all single bonds. The board keeps the names hidden: the bench gives ' +
    'you a name and you tap out its chain, or shows you a chain and you name it, and each one you get pops onto the ' +
    'board. Then the shelf of seven fuels: tap two fuels to swap them into order of chain length, then into order of ' +
    'boiling point. The two orders are the same, because longer chains stick together more.';

  static CONTROLS = [
    { type: 'button', id: 'draw', label: 'Draw the chain', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'name', label: 'Name it', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'pick', label: 'Name:', options: ALKANES.map((a) => ({ value: a.name, label: a.name })) },
    { type: 'button', id: 'check', label: 'Check it' },
    { type: 'button', id: 'clear', label: 'Clear' },
    { type: 'button', id: 'sort', label: 'Check the order' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'draw';
    this._pick = ALKANES[0].name;
  }

  lensRows(c) {
    const dot = (col) => (g, x, y) => { g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };
    return [
      { icon: dot(carbonCol(c, 6)), text: 'skeletons as chemists draw them', sub: 'carbons and hydrogens only' },
      { icon: dot(c.s1), text: 'a molecule is far smaller', sub: 'drawn large so you can see' },
      { icon: dot(c.s2), text: 'chain lengths and boils: real', sub: 'measured at 1 atmosphere' },
    ];
  }

  enter(stage) {
    this._tgt = 0;                       // which alkane the bench is asking for
    this._found = new Set();
    this._drawn = 0;
    this._verdict = null;                // { good, text, age }
    this._doneAt = -1;
    if (stage !== S_SHELF) return;
    this._phase = 0;                     // 0: by chain length, 1: by boiling point
    this._rows = SCRAMBLE_A.slice();
    this._sel = -1;
    this._swap = null;                   // { a, b, t }
    this._shake = -1;
    this._ok = new Set();
    this._sorting = false;
    this._done = -1;
    this._fired = false;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_SHELF) return id !== 'sort';
    if (id === 'sort') return true;
    if (id === 'pick') return this.mode !== 'name';
    if (id === 'clear') return this.mode !== 'draw';
    return false;
  }
  isControlDisabled() { return this.stage === S_SHELF && this._sorting; }
  getControlValue(id) { return id === 'pick' ? this._pick : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (this.stage === S_SHELF) {
      if (id === 'sort') this._checkOrder();
    } else if (id === 'draw' || id === 'name') {
      this.mode = id;
      this._drawn = id === 'draw' ? 0 : alkaneOf(this._tgt + 1).n;
      this._verdict = null;
    } else if (id === 'pick') {
      this._pick = value;
    } else if (id === 'clear') {
      this._drawn = 0;
      this._verdict = null;
    } else if (id === 'check') {
      this._checkName();
    }
    this.requestUiUpdate?.();
  }

  // -- the naming game ---------------------------------------------------------

  _checkName() {
    const a = alkaneOf(this._tgt + 1);
    if (this.mode === 'draw') {
      if (this._drawn < 1) { this._verdict = { good: false, text: 'nothing drawn yet', age: 0 }; return; }
      if (this._drawn === a.n) {
        this._verdict = { good: true, text: `${a.name}: ${formula(a.n)}`, age: 0 };
        this._solved();
      } else {
        const k = a.n - this._drawn;
        this._verdict = { good: false, text: k > 0 ? `${k} carbon${k === 1 ? '' : 's'} short` : `${-k} too many`, age: 0 };
      }
      return;
    }
    if (this._pick === a.name) {
      this._verdict = { good: true, text: `${a.name}: ${formula(a.n)}`, age: 0 };
      this._solved();
    } else {
      this._verdict = { good: false, text: 'not that one', age: 0 };
    }
  }

  _solved() {
    this._found.add(this._tgt);
    this._tgt = (this._tgt + 1) % CHAIN_COUNT;
    this._drawn = this.mode === 'draw' ? 0 : alkaneOf(this._tgt + 1).n;
    this._pick = alkaneOf(this._tgt + 1).name;
    if (this._found.size === CHAIN_COUNT && this._doneAt < 0) this._doneAt = 0;
  }

  // -- the shelf sort ----------------------------------------------------------

  _checkOrder() {
    if (this._sorting) return;
    this._sorting = true;
    this._shake = 0;
    this._ok = new Set();
    for (let i = 0; i < LAD.rowY.length; i++) if (this._rows[i] === FUELS[i].id) this._ok.add(i);
    if (this._ok.size === LAD.rowY.length) { this._done = 0; this._fired = false; }
    this.requestUiUpdate?.();
  }

  _nextPhase() {
    this._phase = 1;
    this._rows = SCRAMBLE_B.slice();
    this._ok = new Set();
    this._sel = -1;
    this._swap = null;
    this._shake = -1;
    this._sorting = false;
    this._done = -1;
    this._fired = false;
    this.requestUiUpdate?.();
  }

  busy() {
    if (this.stage === S_SHELF) {
      return !!this._swap
        || (this._shake >= 0 && this._shake < SHAKE_S)
        || (this._done >= 0 && this._done < WIN_S);
    }
    if (this._verdict) return this._verdict.age < 1.5;
    return false;
  }

  update(d) {
    if (this.stage === S_SHELF) {
      if (this._swap) { this._swap.t += d; if (this._swap.t >= SWAP_S) this._swap = null; }
      if (this._shake >= 0) {
        this._shake += d;
        if (this._shake >= SHAKE_S) { this._shake = -1; this._sorting = false; this.requestUiUpdate?.(); }
      }
      if (this._done >= 0) {
        this._done += d;
        if (this._done >= 1.5 && !this._fired) { this._fired = true; this.celebrate(340, 250, this._phase ? 34 : 24); }
        if (this._done >= WIN_S) {
          this._sorting = false;
          if (this._phase === 0) this._nextPhase();
          this.requestUiUpdate?.();
        }
      }
      return;
    }
    if (this._verdict) this._verdict.age += d;
    if (this._doneAt >= 0) this._doneAt += d;
  }

  // -- pointer -----------------------------------------------------------------

  pointerDown(p) {
    if (this.stage === S_NAMES) {
      const r = this._railAt(p);
      if (r >= 0) {
        this._tgt = r;
        this._drawn = this.mode === 'draw' ? 0 : alkaneOf(r + 1).n;
        this._verdict = null;
        this._doneAt = -1;
        return;
      }
      if (this.mode === 'draw' && p.y > BENCH.top && p.y < BENCH.bot) {
        const hit = this._benchCarbonAt(p);
        this._drawn = hit >= 0 ? hit : Math.min(CHAIN_COUNT, this._drawn + 1);
        this._verdict = null;
      }
      return;
    }
    if (this.stage === S_SHELF) {
      const r = this._ladderRowAt(p);
      if (r < 0) { this._sel = -1; return; }
      if (this._sel >= 0 && this._sel !== r) { this._swapRows(this._sel, r); this._sel = -1; }
      else this._sel = r;
    }
  }

  _swapRows(a, b) {
    const t = this._rows[a];
    this._rows[a] = this._rows[b];
    this._rows[b] = t;
    this._swap = { a, b, t: 0 };
    this._ok = new Set();
    this._done = -1;
    this._fired = false;
    this.requestUiUpdate?.();
  }

  _railAt(p) {
    if (p.y < RAIL.yNum - 24 || p.y > RAIL.yName + 20) return -1;
    for (let i = 0; i < CHAIN_COUNT; i++) {
      if (Math.abs(p.x - (RAIL.x0 + RAIL.pitch * i)) < RAIL.pitch / 2) return i;
    }
    return -1;
  }

  _benchCarbonAt(p) {
    const n = this._drawn;
    if (!n) return -1;
    const k = BENCH.k;
    const w = (n - 1) * CHAIN_STEP * k;
    for (let i = 0; i < n; i++) {
      const x = 340 - w / 2 + i * CHAIN_STEP * k;
      const y = BENCH.cy + (i % 2 ? -CHAIN_RISE : CHAIN_RISE) * k;
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < 480) return i;
    }
    return -1;
  }

  _ladderRowAt(p) {
    for (let i = 0; i < LAD.rowY.length; i++) {
      if (p.y > LAD.rowY[i] - 6 && p.y < LAD.rowY[i] + LAD.h + 6 && p.x > LAD.x - 16 && p.x < LAD.x + LAD.w + 230) return i;
    }
    return -1;
  }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SHELF) drawShelf(ctx, c, 20, 660, 470);
    if (this.stage === S_LENS) this._drawKitchen(ctx, c, t);
    if (this.stage === S_NAMES) this._drawNames(ctx, c, t);
    if (this.stage === S_SHELF) this._drawShelf(ctx, c, t);
  }

  _drawKitchen(ctx, c, t) {
    drawShelf(ctx, c, 30, 400, 250);
    drawCandle(ctx, c, 330, 250, 1, 1, t, 1.1);
    drawShelf(ctx, c, 470, 660, 250);
    drawCard(ctx, c, 470, 132, 190, 100);
    pill(ctx, c, 'the red cylinder', 565, 110, { bg: c.s6, size: 14 });
    drawGasCylinder(ctx, c, 565, 226, 0.62, { full: 0.75 });
    drawGasCylinder(ctx, c, 200, 496, 1.5, { full: 0.8 });
    pill(ctx, c, 'carbon and hydrogen only', 340, 40, { bg: c.accent, size: 16 });
  }

  _drawNames(ctx, c, t) {
    pill(ctx, c, 'the first eight, in order of carbons', 300, 26, { bg: c.s1, size: 15 });
    pill(ctx, c, `${this._found.size} / ${CHAIN_COUNT}`, 612, 26, { bg: c.s2, size: 15 });
    for (let i = 0; i < CHAIN_COUNT; i++) {
      const x = RAIL.x0 + RAIL.pitch * i;
      const solved = this._found.has(i);
      const cur = this._tgt === i;
      pill(ctx, c, String(i + 1), x, RAIL.yNum, { bg: solved ? c.good : cur ? c.warning : c.labelMuted, size: 15 });
      if (solved) pill(ctx, c, alkaneOf(i + 1).name, x, RAIL.yName, { bg: c.good, size: 14 });
      else if (cur) pill(ctx, c, '?', x, RAIL.yName, { bg: c.warning, size: 15 });
    }

    const a = alkaneOf(this._tgt + 1);
    pill(ctx, c, this.mode === 'draw' ? `draw: ${a.name}` : 'name this chain', 340, 138,
      { bg: c.accent, size: 18 });
    pill(ctx, c, `${this.mode === 'draw' ? this._drawn : a.n} C`, 588, 138, { bg: c.s2, size: 17 });
    drawShelf(ctx, c, 20, 660, BENCH.plank);
    if (this.mode === 'draw') this._drawSlots(ctx, c);
    if (this._drawn || this.mode === 'name') {
      drawChainAt(ctx, c, this.mode === 'draw' ? this._drawn : a.n, 340, BENCH.cy, BENCH.k, { t, showSel: false });
    }

    const v = this._verdict;
    if (v && v.age < 1.5) {
      const q = v.age < 0.4 ? { scale: outBack(v.age / 0.35), alpha: Math.min(1, v.age * 2.5) } : null;
      pill(ctx, c, v.text, 340, 392, { bg: v.good ? c.good : c.bad, size: 16, ...(q || {}) });
    } else {
      pill(ctx, c, this.mode === 'name' ? 'what is this chain called?' : 'tap the bench to place carbons',
        340, 392, { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
    pill(ctx, c, this.mode === 'draw' ? 'tap a placed carbon to take it back' : 'pick a name, then check',
      340, 444, { bg: c.labelMuted, size: 14 });
    if (this._doneAt >= 0 && this._doneAt < 3) {
      const q = this._doneAt > 0.15 ? { scale: outBack((this._doneAt - 0.15) / 0.35), alpha: Math.min(1, (this._doneAt - 0.15) * 3) } : null;
      if (q) pill(ctx, c, 'all eight: carbon + hydrogen, only single bonds', 340, 496, { bg: c.good, size: 16, ...q });
    }
  }

  /** Eight empty carbon positions, so the learner can see the chain grow. */
  _drawSlots(ctx, c) {
    const k = BENCH.k, step = CHAIN_STEP * k, w = (CHAIN_COUNT - 1) * step;
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.lineWidth = 2.5;
    for (let i = 0; i < CHAIN_COUNT; i++) {
      const x = 340 - w / 2 + i * step;
      const y = BENCH.cy + (i % 2 ? -CHAIN_RISE : CHAIN_RISE) * k;
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawShelf(ctx, c, t) {
    const bPhase = this._phase === 1;
    const finished = this._done >= WIN_S;
    pill(ctx, c, bPhase ? 'now: boiling point' : 'now: chain length', 190, 20, { bg: bPhase ? c.s2 : c.s1, size: 16 });
    pill(ctx, c, 'carbons', LAD.carb, 48, { bg: c.labelMuted, size: 14 });
    // Five of the seven are blends, and a blend has no single boiling point, so
    // the column carries the hedge the slide's own paragraph explains.
    pill(ctx, c, 'boils at (about)', LAD.bp, 48, { bg: c.labelMuted, size: 14 });
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 58); ctx.lineTo(40, 466);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < LAD.rowY.length; i++) {
      const y = LAD.rowY[i];
      const want = FUELS[i];
      const f = fuelById(this._rows[i]);
      const right = this._rows[i] === want.id;
      let off = 0;
      if (this._swap) {
        const other = this._swap.a === i ? this._swap.b : this._swap.b === i ? this._swap.a : -1;
        if (other >= 0) off = (LAD.rowY[other] - y) * (1 - outBack(this._swap.t / SWAP_S));
      }
      let shake = 0;
      if (this._shake >= 0 && !right) shake = Math.sin(this._shake * 34) * 5 * (1 - this._shake / SHAKE_S);
      const yy = y + off;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), 26, y + LAD.h / 2);
      drawSlot(ctx, c, LAD.x, y, LAD.w, LAD.h, { col: right ? c.good : this._sel === i ? c.warning : c.accent });
      drawFuel(ctx, c, f, 112 + shake, yy + LAD.h - 6, 0.5, { t, flame: f.kind === 'candle' ? 0.8 : 0 });
      pill(ctx, c, f.label, LAD.name, yy + LAD.h / 2, { bg: this._sel === i ? c.warning : c.s5, size: 14 });
      if (!bPhase || right || finished) pill(ctx, c, rangeTag(right || !bPhase ? (right ? want : f) : want), LAD.carb, yy + LAD.h / 2, { bg: c.s1, size: 14 });
      else pill(ctx, c, '?', LAD.carb, yy + LAD.h / 2, { bg: c.labelMuted, size: 14 });
      const showBp = (right && bPhase) || finished;
      pill(ctx, c, showBp ? (want.bp == null ? 'over 350' : `${want.bp} ${DEG}C`) : '?', LAD.bp, yy + LAD.h / 2,
        { bg: showBp ? c.s2 : c.labelMuted, size: 14 });
      if (right) drawMark(ctx, c, LAD.x + LAD.w - 14, y + 12, true, 9);
      else if (this._shake >= 0) drawMark(ctx, c, LAD.x + LAD.w - 14, y + 12, false, 9);
    }

    if (this._done >= 0 && this._done < WIN_S) {
      const q = this._done > 0.1 ? { scale: outBack((this._done - 0.1) / 0.35), alpha: Math.min(1, (this._done - 0.1) * 3) } : null;
      if (q) pill(ctx, c, bPhase && this._done > 1.5 ? 'same order both ways' : 'chain length: done',
        340, 492, { bg: c.good, size: 16, ...q });
    } else if (bPhase && finished) {
      pill(ctx, c, 'same order both ways: longer chain, boils higher', 340, 492, { bg: c.good, size: 15 });
    } else if (this._sorting) {
      const miss = LAD.rowY.length - this._ok.size;
      pill(ctx, c, miss ? `${miss} out of place` : 'all in place', 340, 492, { bg: miss ? c.warning : c.good, size: 15 });
    } else {
      pill(ctx, c, 'tap two fuels to swap them', 340, 492, { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
  }
}
