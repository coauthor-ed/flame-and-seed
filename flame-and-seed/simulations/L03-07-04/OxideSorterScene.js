/**
 * OxideSorterScene - blk-l03-07-04-s02 (observe). Turn each of nine elements
 * into its oxide (by burning, where that works), look at whether the oxide is
 * an ionic lattice or a covalent molecule, drop each one into water with
 * cabbage indicator, then place all nine on the Book I periodic table and find
 * the line.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens    - burning is sped up; every oxide drawn as it really is;
 *               indicator colours real; the table is the one from Book I.
 *   1 Burn    - pick an element from the row of tins and burn it. Nitrogen is
 *               the one exception and the Lens says so; its oxide is made by
 *               lightning instead. The oxide lands on the tile and a big card
 *               shows the shape it really is.
 *   2 Water   - drop the oxide into the indicator water and read the colour
 *               and the pH. Every result is written onto its own tin.
 *   3 Table   - the table grows to the middle of the bench. Tap a tin, then
 *               its tile. With all nine placed the staircase snaps in, the
 *               rules pop, and each tile gets a tick if it agrees.
 *               All nine agreeing: confetti.
 *
 * Canvas: the flame, the oxygen dots leaving the jar, the oxide sliding into
 * the water and the indicator colour spreading through it are all motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, darken, lighten, alpha, rr, pill, popAt, outBack, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';
import { drawTile } from '../shared/LabKit.js';
import {
  ELEMENTS, el, waterCol, liquidCol, sandCol, WATER_CHIP, FORM_CHIP, drawOxideArt, drawBeaker,
  drawBurnRig, drawOxideTable, drawLeaf, tableHit, tableSize, agrees, progressDots,
} from './OxideKit.js';

const S_LENS = 0, S_BURN = 1, S_WATER = 2, S_TABLE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BURN, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_TABLE, dwellMs: null }],
];

const ROW_Y = 380;              // the row of nine tins
const CARD_W = 62, CARD_STEP = 72, CARD_X0 = 21;
const SHELF_ROW = 456;
const BENCH_Y = 336;            // the bench the jar, the tile and the beaker stand on
const JAR_X = 86, TILE_X = 212, BEAKER_X = 326;
const CARD_X = 16, CARD_Y = 52, CARD_WD = 316, CARD_HT = 126;
const BURN_S = 1.0, TEST_S = 1.5;

/** Where the table sits on each stage: tucked in the corner, then the answer. */
const LAY = [
  { x: 400, y: 66, s: 32 },
  { x: 400, y: 66, s: 32 },
  { x: 400, y: 66, s: 32 },
  { x: 150, y: 168, s: 44 },
];

export class OxideSorterScene extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy() - only the runs move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Nine elements in a row of tins. Burn one in oxygen and the Lens shows the oxide it really made: sodium, ' +
    'magnesium and calcium give ionic lattices, aluminium gives a lattice too, and carbon, sulphur, phosphorus ' +
    'and nitrogen give covalent molecules while silicon gives a heap of sand. Drop each oxide into water with ' +
    'cabbage indicator: the three metals turn it blue-green and basic, aluminium and sand do nothing, and the ' +
    'four non-metals turn it red and acid. Place all nine on the periodic table and the staircase snaps in: ' +
    'metals to the left make bases, non-metals to the right make acids, and the two on the staircase depend on ' +
    'what they meet.';

  static CONTROLS = [
    {
      type: 'select', id: 'element', label: 'Element:',
      options: ELEMENTS.map((e) => ({ value: e.sym, label: e.name })),
    },
    { type: 'button', id: 'burn', label: 'Burn it in oxygen' },
    { type: 'button', id: 'test', label: 'Drop it in the water' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sel = 'Na';
    this._burnt = {};
    this._tested = {};
    this._placed = {};
    this._phase = 'idle';
    this._pt = 0;
    this._settle = 0;
    this._burnT = 9;
    this._grab = null;
    this._read = null;
    this._readT = 0;
    this._shown = 0;
    this._lay = { ...LAY[0] };
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => {
          g.beginPath();
          g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10);
          g.stroke();
        },
        text: 'burning is sped up', sub: 'a hot flame, in about a second',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y, 6, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 6, y, 4, 0, Math.PI * 2); g.fillStyle = c.glass; g.fill();
          g.beginPath(); g.arc(x - 6, y + 11, 4, 0, Math.PI * 2); g.fillStyle = c.glass; g.fill();
          g.beginPath(); g.arc(x + 6, y + 11, 6, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        },
        text: 'each oxide as it really is', sub: 'nitrogen does not burn',
      },
      {
        icon: (g, x, y) => drawLeaf(g, c, x, y, 12, waterCol(c, 'base'), -0.15, 'happy'),
        text: 'indicator colours are real', sub: 'the periodic table you know',
      },
    ];
  }

  enter(stage) {
    this._lay = { ...LAY[stage] };   // a cut, not a glide: the scene's own fade covers it
    if (this._phase !== 'idle') { this._phase = 'idle'; this._pt = 0; }
    this._grab = null;
  }

  // -- Controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id !== 'element' && this.stage === S_TABLE) return true;
    return false;
  }

  isControlDisabled() { return this._phase !== 'idle'; }

  getControlValue(id) { return id === 'element' ? this._sel : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'element' && el(value)) { this._sel = value; this._grab = null; }
    else if (id === 'burn') this._startBurn();
    else if (id === 'test') this._startTest();
    this.requestUiUpdate?.();
  }

  _startBurn() {
    if (this.stage < S_BURN || this._phase !== 'idle' || this._burnt[this._sel]) return;
    this._phase = 'burn';
    this._pt = 0;
    this._read = null;
  }

  _startTest() {
    if (this.stage < S_WATER || this._phase !== 'idle' || !this._burnt[this._sel]) return;
    this._phase = 'test';
    this._pt = 0;
  }

  // -- Model --------------------------------------------------------------------

  update(d) {
    this._burnT = Math.min(1, this._burnT + d);   // a pop-in clock only: it must come to rest
    if (this._settle > 0) this._settle -= d;
    if (this._readT > 0) this._readT -= d;
    if (this._phase === 'burn') {
      this._pt += d;
      if (this._pt >= BURN_S + (el(this._sel).hot ? 0.9 : 0)) {
        this._burnt[this._sel] = true;
        this._phase = 'idle';
        this._settle = 0.5;
        this._burnT = 0;
        this.requestUiUpdate?.();
      }
    } else if (this._phase === 'test') {
      this._pt += d;
      if (this._pt >= TEST_S) {
        const e = el(this._sel);
        this._tested[this._sel] = e.water;
        this._read = { sym: this._sel, ph: e.ph };
        this._readT = 2.6;
        this._phase = 'idle';
        this._settle = 0.5;
        this._next();
        this.requestUiUpdate?.();
      }
    }
  }

  /** After a test, move on to the next element still waiting for one. */
  _next() {
    for (const e of ELEMENTS) {
      if (!this._tested[e.sym]) { this._sel = e.sym; this._grab = null; return; }
    }
  }

  busy() { return this._phase !== 'idle' || this._settle > 0; }

  // -- Pointer ------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._phase !== 'idle') return;
    const row = this._tinHit(p);
    if (row) { this._pickTin(row); return; }
    if (this.stage === S_TABLE) {
      const tile = tableHit(p, this._lay.x, this._lay.y, this._lay.s);
      if (tile) { this._put(tile); return; }
    }
    if (this.stage === S_BURN && p.y > 170 && p.y < BENCH_Y + 8 && p.x < 160) this._startBurn();
    else if (this.stage === S_WATER && p.x > 258 && p.x < 396 && p.y > 190 && p.y < BENCH_Y + 8) this._startTest();
  }

  _tinHit(p) {
    if (p.y < ROW_Y - 8 || p.y > SHELF_ROW) return null;
    for (let i = 0; i < ELEMENTS.length; i++) {
      const x = CARD_X0 + i * CARD_STEP;
      if (p.x >= x - 4 && p.x <= x + CARD_W + 4) return ELEMENTS[i].sym;
    }
    return null;
  }

  _pickTin(sym) {
    const was = Object.keys(this._placed).find((k) => this._placed[k] === sym);
    if (was) delete this._placed[was];
    this._sel = sym;
    this._grab = sym;
    this.requestUiUpdate?.();
  }

  _put(tile) {
    if (this._grab) { this._placed[tile] = this._grab; this._grab = null; }
    else if (this._placed[tile]) { this._sel = this._placed[tile]; this._grab = this._sel; delete this._placed[tile]; }
    this._finishCheck();
    this.requestUiUpdate?.();
  }

  /** Confetti once every tin sits where the staircase says it should. */
  _finishCheck() {
    if (this._shown) return;
    if (Object.keys(this._placed).length < ELEMENTS.length) return;
    if (Object.keys(this._tested).length < ELEMENTS.length) return;
    if (!Object.keys(this._placed).every((tile) => agrees(el(this._placed[tile]), tile))) return;
    this._shown = 1;
    this.celebrate(this._lay.x + tableSize(this._lay.s).w / 2, this._lay.y + 40, 34);
  }

  /** The whole record, or how far off it is. */
  get _missing() {
    let n = 0;
    for (const e of ELEMENTS) if (!this._tested[e.sym]) n++;
    return n;
  }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage < S_TABLE) drawShelf(ctx, c, 12, 668, BENCH_Y);
    drawShelf(ctx, c, 10, 670, SHELF_ROW);
    if (this.stage === S_TABLE) this._drawTableBeat(ctx, c, t);
    else this._drawBench(ctx, c, t);
    this._drawRow(ctx, c, t);
    this._drawBand(ctx, c, t);
    if (this.stage !== S_LENS) {
      pill(ctx, c, el(this._sel).name, 20, 30, { bg: atomCol(c, this._sel), size: 15, align: 'left' });
    }
  }

  /** The corner table on beats 0-2, the big one on beat 3. */
  _drawTable(ctx, c) {
    const { x, y, s } = this._lay;
    const sz = tableSize(s);
    drawCard(ctx, c, x - 18, y - 18, sz.w + 36, sz.h + 28);
    drawOxideTable(ctx, c, x, y, s, {
      result: this._tested,
      placed: this.stage === S_TABLE ? this._placed : null,
      border: this.stage === S_TABLE && Object.keys(this._placed).length >= ELEMENTS.length,
    });
  }

  _drawBench(ctx, c, t) {
    this._drawTable(ctx, c);
    const e = el(this._sel);
    const span = BURN_S + (e.hot ? 0.9 : 0);
    const burnU = this._phase === 'burn' ? Math.min(1, this._pt / span) : 0;
    const testU = this._phase === 'test' ? Math.min(1, this._pt / TEST_S) : 0;
    const shown = this._burnt[this._sel];
    const water = this._tested[this._sel];

    // The big look at the oxide the Lens made.
    drawCard(ctx, c, CARD_X, CARD_Y, CARD_WD, CARD_HT);
    if (shown) {
      const k = 0.72 + 0.28 * outBack(Math.min(1, this._burnT / 0.4));
      drawOxideArt(ctx, c, e, 86, 112, 74 * k, t, { col: atomCol(c, e.sym), syms: true });
      pill(ctx, c, e.oxide, 250, 78, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, FORM_CHIP[e.form], 250, 112, {
        bg: e.form === 'lattice' ? c.s1 : e.form === 'molecule' ? c.s4 : sandCol(c), size: 15,
      });
    } else {
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.65);
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      rr(ctx, 44, 74, 84, 46, 9);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      pill(ctx, c, 'not burnt yet', 86, 150, { bg: c.labelMuted, size: 15 });
    }
    if (water) pill(ctx, c, WATER_CHIP[water], 250, 150, { bg: waterCol(c, water), size: 15 });
    else if (shown) pill(ctx, c, e.note ?? FORM_CHIP[e.form], 250, 150, { bg: c.labelMuted, size: 14 });

    // The bench: the burn jar, the tile the oxide lands on, the indicator water.
    drawBurnRig(ctx, c, JAR_X, BENCH_Y, t, {
      sym: this._sel,
      flame: burnU > 0 ? Math.sin(burnU * Math.PI) * (e.hot ? 1.5 : 1) : 0,
      dots: Math.max(1, Math.round(12 - 10 * burnU)),
    });
    drawTile(ctx, c, TILE_X, BENCH_Y, 96);
    if (shown) {
      const sl = testU > 0 ? Math.min(1, testU / 0.3) : 0;
      const sm = sl * sl * (3 - 2 * sl);
      drawOxideArt(ctx, c, e, TILE_X + (BEAKER_X - TILE_X) * sm, BENCH_Y - 16 - Math.sin(sm * Math.PI) * 26, 46, t,
        { col: atomCol(c, e.sym), breathe: false });
    }
    const k = this._phase === 'test' ? Math.max(0, Math.min(1, (testU - 0.3) / 0.45)) : (water ? 1 : 0);
    const plain = mix(c.bgSurface, c.glass, 0.32);
    const liq = k > 0 || water ? mix(plain, liquidCol(c, e.water, 0.62), k) : plain;
    drawBeaker(ctx, c, BEAKER_X, BENCH_Y, 104, 136, {
      col: waterCol(c, e.water), liq, level: 0.6,
      foam: e.water === 'acid' && (this._phase === 'test' ? testU > 0.55 : false),
      leafRot: -0.12 + (this._phase === 'test' ? Math.sin(t * 6) * 0.09 : 0),
    });
    if (this._read && this._readT > 0 && this._phase === 'idle') {
      const p = popAt(2.6 - this._readT, 0);
      if (p) pill(ctx, c, `pH ${this._read.ph.toFixed(1)}`, BEAKER_X, 176, { bg: c.good, size: 15, ...p });
    }
    if (this._phase === 'burn') pill(ctx, c, e.hot ? 'lightning makes it' : 'burning', 664, 30, { bg: c.flame, size: 15, align: 'right' });
    else if (this._phase === 'test') pill(ctx, c, 'into the water', 664, 30, { bg: c.accent, size: 15, align: 'right' });

    // Progress, as dots rather than a number that keeps changing.
    const burnt = progressDots(ctx, c, 400, 248, ELEMENTS.length, Object.keys(this._burnt).length, c.flame);
    pill(ctx, c, 'burnt', 400 + burnt + 16, 248, { bg: c.labelMuted, size: 14, align: 'left' });
    const tst = progressDots(ctx, c, 400, 282, ELEMENTS.length, Object.keys(this._tested).length, c.accent);
    pill(ctx, c, 'tested', 400 + tst + 16, 282, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  /** Beat 3: the table is the answer, and the rules wait beside it. */
  _drawTableBeat(ctx, c, t) {
    const e = el(this._grab || this._sel);
    this._drawTable(ctx, c);
    const cx = this._lay.x + tableSize(this._lay.s).w + 90;
    // What the learner is holding.
    drawCard(ctx, c, 16, 58, 100, 126);
    const water = this._tested[e.sym];
    pill(ctx, c, e.oxide, 66, 78, { bg: c.labelMuted, size: 15 });
    if (water) {
      drawOxideArt(ctx, c, e, 66, 122, 54, t, { col: atomCol(c, e.sym) });
      pill(ctx, c, WATER_CHIP[water], 66, 168, { bg: waterCol(c, water), size: 14 });
    } else {
      pill(ctx, c, 'not tested', 66, 122, { bg: c.labelMuted, size: 14 });
    }
    // The rules, once the record is complete.
    const all = Object.keys(this._placed).length >= ELEMENTS.length && !this._missing;
    if (all) {
      const rules = [
        ['metals: basic', c.s7, 0.2],
        ['non-metals: acidic', c.s6, 0.5],
        ['the odd two: depends', c.warning, 0.8],
        ['staircase: the border', c.accent, 1.1],
      ];
      rules.forEach((r, i) => {
        const p = popAt(this.age, r[2]);
        if (p) pill(ctx, c, r[0], cx, 172 + i * 52, { bg: r[1], size: 14, ...p });
      });
    } else {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'placed', cx, 152, { bg: c.labelMuted, size: 14, ...p });
      progressDots(ctx, c, cx - ELEMENTS.length * 8.5, 184, ELEMENTS.length, Object.keys(this._placed).length, c.accent);
      if (this._missing) {
        const q = popAt(this.age, 0.6);
        if (q) pill(ctx, c, `${this._missing} still to test`, cx, 224, { bg: c.warning, size: 14, ...q });
      }
    }
    if (this._shown) {
      const p = popAt(this.age, 0.1);
      if (p) pill(ctx, c, 'the line was all along', cx, 366, { bg: c.good, size: 14, ...p });
    }
  }

  /** The row of nine tins: the record of the whole experiment. */
  _drawRow(ctx, c, t) {
    ELEMENTS.forEach((e, i) => {
      const x = CARD_X0 + i * CARD_STEP;
      const sel = e.sym === this._sel;
      const lift = sel ? 4 : 0;
      const burnt = this._burnt[e.sym];
      const water = this._tested[e.sym];
      const body = water ? mix(c.raised, waterCol(c, water), 0.34) : mix(c.raised, c.bgSurface, 0.35);
      const metal = mix(c.labelMuted, c.bgSurface, 0.2);
      rr(ctx, x - 3, ROW_Y + 3 + lift, CARD_W + 6, 14, 6);
      ctx.fillStyle = darken(metal, 0.4);
      ctx.fill();
      rr(ctx, x - 3, ROW_Y + lift, CARD_W + 6, 14, 6);
      ctx.fillStyle = sel ? lighten(metal, 0.2) : metal;
      ctx.fill();
      rr(ctx, x, ROW_Y + 11 + lift, CARD_W, 62, 9);
      ctx.fillStyle = darken(body, 0.32);
      ctx.fill();
      rr(ctx, x, ROW_Y + 8 + lift, CARD_W, 62, 9);
      ctx.fillStyle = body;
      ctx.fill();
      pill(ctx, c, e.sym, x + CARD_W / 2, ROW_Y + 24 + lift, { bg: atomCol(c, e.sym), size: 15 });
      const sx = x + 6, sy = ROW_Y + 40 + lift, sw = CARD_W - 12, sh = 22;
      if (burnt) {
        rr(ctx, sx, sy, sw, sh, 7);
        ctx.fillStyle = water ? liquidCol(c, water, 0.55) : mix(c.bgSurface, c.labelMuted, 0.18);
        ctx.fill();
        drawOxideArt(ctx, c, e, sx + sw / 2, sy + sh / 2, 24, t, {
          col: water ? waterCol(c, water) : atomCol(c, e.sym), breathe: false,
        });
      } else {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.6);
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        rr(ctx, sx, sy, sw, sh, 7);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (sel) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        rr(ctx, x - 4, ROW_Y + 6 + lift, CARD_W + 8, 68, 10);
        ctx.stroke();
        if (this.stage === S_TABLE && this._grab === e.sym) {
          const p = popAt(this.age, 0.05);
          if (p) pill(ctx, c, 'in your hand', x + CARD_W / 2, ROW_Y - 12 - lift, { bg: c.good, size: 13, ...p });
        }
      }
    });
  }

  /** The instruction bar along the bottom. */
  _drawBand(ctx, c, t) {
    let text = 'pick a tin, then burn it';
    let bg = c.accent;
    if (this.stage === S_WATER) {
      if (!this._burnt[this._sel]) text = 'burn this one first';
      else if (!this._tested[this._sel]) text = 'drop it in the water';
      else { text = 'next: pick another tin'; bg = c.good; }
    } else if (this.stage === S_TABLE) {
      text = this._grab ? `tap a tile for ${el(this._grab).sym}` : 'tap a tin, then its tile';
    } else if (this._burnt[this._sel]) {
      text = 'pick the next tin, then burn it';
      bg = c.good;
    }
    pill(ctx, c, text, 20, 490, { bg, size: 15, align: 'left' });
    if (this.stage < S_TABLE) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'blue dots: oxygen', 660, 490, { bg: c.water, size: 14, align: 'right', ...p });
    } else {
      const w = progressDots(ctx, c, 660 - ELEMENTS.length * 17, 490, ELEMENTS.length, Object.keys(this._placed).length, c.accent);
      pill(ctx, c, 'placed', 660 - w - 12, 490, { bg: c.labelMuted, size: 14, align: 'right' });
    }
  }
}
