/**
 * KitchenPhDetectiveScene - blk-l03-07-01-s02 (observe). Test all nine kitchen
 * liquids with all three indicators and write the colours, sort the nine into
 * the three groups the colours make, then open the cut-away on one from each
 * group and count the loose hydrogen ions.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens  - liquids real-sized; the indicator colours are the real ones; the
 *              cut-away is a hundred million times bigger, a loose hydrogen ion
 *              is not a free ball, and the balls in it are drawn for you.
 *   1 Test  - a shelf of nine glasses, three indicator dishes and a 9 x 3
 *              record card. A dropper adds a drop: the tumbler takes the colour
 *              and the cell fills in.
 *   2 Sort  - the same nine over three bins, grouped by what the colours do.
 *              The right bin takes the glass, the wrong bin shakes it back.
 *   3 Cut   - three cut-aways, one from each group: a hundred water molecules
 *              each, the loose ions bright among them, and the real count of
 *              free ions in a million waters under each.
 *
 * Canvas: the dropper and the cut-away reveal are continuous motion; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawWall, drawShelf, drawCard, rr, mix, alpha, font, outBack,
} from '../shared/StoryKit.js';
import {
  SHELF, LQ, IND, INDICATORS, GROUP_KEYS, liquidCol, dishCol, outcome,
  ionCount, ionLabel, drawGlass, drawDish, drawDropper, drawCutaway, drawDot,
} from './KitchenPhKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_TEST = 1, S_SORT = 2, S_CUT = 3;

// -- Layout (the 680 x 520 design space) ---------------------------------------
const GX = [46, 106, 166];
const GY = [118, 236, 354];
const GW = 58, GH = 64;
const GRID = { x: 214, y: 44, w: 452, h: 336 };
const ROW0 = 96, ROWH = 30;
const LABEL_X = GRID.x + 10;
const CELL_X = [GRID.x + 136, GRID.x + 232, GRID.x + 328];
const CELLW = [92, 92, 116];
const IND_X = [14, 232, 450], IND_Y = 414, IND_W = 210, IND_H = 80;
const SORT_ROWS = [
  { n: 5, x0: 78, dx: 130, base: 352 },
  { n: 4, x0: 143, dx: 130, base: 466 },
];
const SORT_W = 54, SORT_H = 62;
const BIN = { y: 48, w: 208, h: 196, xs: [14, 236, 458] };
const PAN = { y: 58, w: 200, h: 214, xs: [25, 240, 455] };
const CUT_REVEAL = 1.3;
const DROP_S = 0.9;

export class KitchenPhDetectiveScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The kitchen pH bench. Add a drop of turmeric, hibiscus or red cabbage to any of nine liquids and the record ' +
    'card fills with the colour: acids keep turmeric yellow and turn hibiscus pink, and cabbage red in nimbu and ' +
    'vinegar and pink in dahi and cold tea; bases turn turmeric red and hibiscus green, and cabbage walks the ladder ' +
    'from blue on baking soda to yellow-green on chuna water. Milk and tap water barely change. Sorting the nine by ' +
    'that behaviour makes three groups. The cut-away on one from each group shows a hundred water molecules drawn ' +
    'from a million, with a few bright hydrogen ions loose among them in the acids and almost none in the bases. The ' +
    'count under each panel is the real one: vinegar about twenty-eight hydrogen ions in a million water molecules, ' +
    'dahi about one, and cold tea under one.';

  static CONTROLS = [
    { type: 'select', id: 'liquid', label: 'Liquid:', options: SHELF.map((l) => ({ value: l.key, label: l.name })) },
    { type: 'select', id: 'indicator', label: 'Indicator:', options: INDICATORS.map((i) => ({ value: i.key, label: i.name })) },
    { type: 'button', id: 'test', label: 'Add a drop' },
    { type: 'button', id: 'rest', label: 'Test the rest' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sel = null;
    this._ind = 'turmeric';
    this._cells = {};
    this._last = {};
    this._queue = [];
    this._drop = { liq: null, ind: null, t: 0, active: false };
    this._fast = false;
    this._placed = {};
    this._held = null;
    this._fly = null;
    this._shake = 0;
    this._shaken = null;
    this._sortedAt = -1;
    this._sortedDone = false;
    this._panel = { acid: 'vinegar', base: 'soap', none: 'tap' };
    this._cutAge = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawGlass(g, c, x, y + 12, 20, 26, mix(c.wood, c.bgSurface, 0.5)), text: 'liquids at real size' },
      { icon: (g, x, y) => drawDish(g, c, x, y + 7, 32, c.wood), text: 'indicators: the real colours' },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = alpha(c.s1, 0.28); g.fill();
          g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
        },
        text: 'cut-away: 100 million\u00d7 bigger', sub: 'a loose H+ is not a free ball',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.label, 0.16); g.fill();
          g.font = font(c, 800, 15);
          g.fillStyle = c.label;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('#', x, y + 1);
        },
        text: 'read the count, not the picture', sub: 'in 100 waters you would catch none',
      },
    ];
  }

  enter(stage) {
    if (stage <= S_TEST) {
      this._cells = {};
      this._last = {};
      for (const l of SHELF) this._last[l.key] = { ind: null, k: 0 };
      this._queue = [];
      this._drop = { liq: null, ind: null, t: 0, active: false };
      this._sel = null;
    }
    if (stage === S_SORT) {
      this._placed = {};
      this._held = null;
      this._fly = null;
      this._shake = 0;
      this._shaken = null;
      this._sortedAt = -1;
      this._sortedDone = false;
    }
    if (stage === S_CUT) {
      this._panel = { acid: 'vinegar', base: 'soap', none: 'tap' };
      this._cutAge = 0;
    }
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden() { return this.stage !== S_TEST; }
  isControlDisabled() { return this.stage === S_TEST && this._drop.active; }

  getControlValue(id) {
    if (id === 'liquid') return this._sel || this._nextUntested()?.liq || SHELF[0].key;
    if (id === 'indicator') return this._ind;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'liquid' && LQ[value]?.shelf) this._sel = value;
    else if (id === 'indicator' && IND[value]) { this._ind = value; this._queueOne(); }
    else if (id === 'test') this._queueOne();
    else if (id === 'rest') this._queueRest();
    this.requestUiUpdate?.();
  }

  _queueOne() {
    const next = this._sel ? { liq: this._sel } : this._nextUntested();
    if (!next) return;
    this._sel = next.liq;
    this._queue.push({ liq: next.liq, ind: this._ind });
  }

  _queueRest() {
    this._fast = true;
    for (const l of SHELF) {
      for (const i of INDICATORS) if (!this._cells[`${l.key}|${i.key}`]) this._queue.push({ liq: l.key, ind: i.key });
    }
  }

  _nextUntested() {
    for (const l of SHELF) if (!this._cells[`${l.key}|${this._ind}`]) return { liq: l.key, ind: this._ind };
    return null;
  }

  _testedCount() {
    let n = 0;
    for (const l of SHELF) for (const i of INDICATORS) if (this._cells[`${l.key}|${i.key}`]) n++;
    return n;
  }

  // -- Pointer -------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_TEST) this._tapTest(p);
    else if (this.stage === S_SORT) this._tapSort(p);
    else if (this.stage === S_CUT) this._tapCut(p);
  }

  _tapTest(p) {
    if (this._drop.active) return;
    for (const l of SHELF) {
      const r = this._glassRect(l.key);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { this._sel = l.key; return; }
    }
    for (let i = 0; i < INDICATORS.length; i++) {
      if (p.x >= IND_X[i] && p.x <= IND_X[i] + IND_W && p.y >= IND_Y && p.y <= IND_Y + IND_H) {
        this._ind = INDICATORS[i].key;
        this._queueOne();
        return;
      }
    }
  }

  _tapSort(p) {
    if (this._fly || this._shake > 0) return;
    if (this._held) {
      for (let i = 0; i < GROUP_KEYS.length; i++) {
        const b = BIN.xs[i];
        if (p.x >= b && p.x <= b + BIN.w && p.y >= BIN.y && p.y <= BIN.y + BIN.h) { this._place(i); return; }
      }
      if (p.y > BIN.y + BIN.h) this._held = null;      // put it back on the shelf
      return;
    }
    const left = SHELF.filter((l) => !this._placed[l.key]);
    for (let i = 0; i < left.length; i++) {
      const r = this._sortRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { this._held = left[i].key; return; }
    }
  }

  _place(bin) {
    const key = this._held;
    const liq = LQ[key];
    if (!liq) return;
    if (liq.group !== GROUP_KEYS[bin]) {
      this._shake = 0.5;
      this._shaken = { bin, key };
      this._held = null;
      return;
    }
    const at = SHELF.filter((l) => !this._placed[l.key]).indexOf(liq);
    this._fly = {
      key, bin, t: 0,
      from: this._sortRect(at),
      to: { x: BIN.xs[bin] + 30, y: BIN.y + 88 + SHELF.filter((l) => this._placed[l.key] === GROUP_KEYS[bin]).length * 30 },
    };
    this._held = null;
  }

  _tapCut(p) {
    for (let i = 0; i < GROUP_KEYS.length; i++) {
      const g = GROUP_KEYS[i];
      const b = PAN.xs[i];
      if (p.x >= b && p.x <= b + PAN.w && p.y >= PAN.y && p.y <= PAN.y + PAN.h) {
        const pool = SHELF.filter((l) => l.group === g);
        const at = pool.findIndex((l) => l.key === this._panel[g]);
        this._panel[g] = pool[(at + 1) % pool.length].key;
        this._cutAge = 0;
        return;
      }
    }
  }

  _glassRect(key) {
    const i = SHELF.findIndex((l) => l.key === key);
    const cx = GX[i % 3], base = GY[(i / 3) | 0];
    return { x: cx - GW / 2, y: base - GH - 8, w: GW, h: GH + 8 };
  }

  _sortRect(i) {
    const row = SORT_ROWS[i < 5 ? 0 : 1];
    const k = i < 5 ? i : i - 5;
    const cx = row.x0 + k * row.dx;
    return { x: cx - SORT_W / 2, y: row.base - SORT_H - 8, w: SORT_W, h: SORT_H + 8 };
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    const st = this.stage;
    if (st === S_TEST) {
      if (!this._drop.active && this._queue.length) {
        const nxt = this._queue.shift();
        this._drop = { liq: nxt.liq, ind: nxt.ind, t: 0, active: true };
      }
      if (this._drop.active) {
        this._drop.t += d / (this._fast ? 0.3 : DROP_S);
        const t = this._drop.t;
        this._last[this._drop.liq] = { ind: this._drop.ind, k: Math.max(0, Math.min(1, (t - 0.3) / 0.25)) };
        if (t >= 1) {
          this._cells[`${this._drop.liq}|${this._drop.ind}`] = 1;
          this._drop.active = false;
          if (this._sel === this._drop.liq) this._sel = null;
        }
      }
    }
    if (st === S_SORT) {
      if (this._fly) {
        this._fly.t += d / 0.5;
        if (this._fly.t >= 1) {
          this._placed[this._fly.key] = GROUP_KEYS[this._fly.bin];
          this._fly = null;
          if (Object.keys(this._placed).length === SHELF.length && !this._sortedDone) {
            this._sortedDone = true;
            this._sortedAt = this.clock;
            this.celebrate(W / 2, 220, 30);
          }
        }
      }
      if (this._shake > 0) this._shake = Math.max(0, this._shake - d);
    }
    if (st === S_CUT) this._cutAge += d;
  }

  busy() {
    if (this.stage === S_TEST && (this._drop.active || this._queue.length)) return true;
    if (this.stage === S_SORT && (this._fly || this._shake > 0)) return true;
    if (this.stage === S_CUT && this._cutAge < CUT_REVEAL + 0.3) return true;
    return false;
  }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);

    if (this.stage === S_TEST || this.stage === S_LENS) this._drawShelf(ctx, c);
    if (this.stage === S_LENS) { this._drawDishes(ctx, c); return; }
    if (this.stage === S_TEST) { this._drawTest(ctx, c, t); return; }
    if (this.stage === S_SORT) { this._drawSort(ctx, c, t); return; }
    this._drawCut(ctx, c, t);
  }

  /** The tumbler colour, part-way between its own and the indicator's. */
  _glassCol(c, key) {
    const liq = LQ[key];
    const st = this._last[key];
    if (!st || !st.ind) return liquidCol(c, liq);
    return mix(liquidCol(c, liq), outcome(c, st.ind, liq).col, st.k);
  }

  _drawShelf(ctx, c) {
    for (let r = 0; r < 3; r++) {
      drawShelf(ctx, c, 12, 200, GY[r]);
      for (let k = 0; k < 3; k++) {
        const key = SHELF[r * 3 + k].key;
        const cx = GX[k], base = GY[r] - 4;
        if (this.stage === S_TEST && this._sel === key) {
          rr(ctx, cx - GW / 2 - 5, base - GH - 9, GW + 10, GH + 9, 11);
          ctx.fillStyle = mix(c.bgSurface, c.accent, 0.3);
          ctx.fill();
        }
        drawGlass(ctx, c, cx, base, GW, GH, this.stage === S_LENS ? liquidCol(c, LQ[key]) : this._glassCol(c, key));
      }
    }
  }

  _drawDishes(ctx, c) {
    for (let i = 0; i < INDICATORS.length; i++) drawDish(ctx, c, 400 + i * 100, 320, 66, dishCol(c, INDICATORS[i]));
  }

  _drawTest(ctx, c, t) {
    this._drawRecord(ctx, c);
    for (let i = 0; i < INDICATORS.length; i++) {
      const x = IND_X[i], y = IND_Y, ind = INDICATORS[i];
      drawCard(ctx, c, x, y, IND_W, IND_H);
      drawDish(ctx, c, x + 28, y + 54, 40, dishCol(c, ind));
      const on = this._ind === ind.key;
      pill(ctx, c, ind.name, x + 132, y + 28, { bg: on ? c.accent : c.labelMuted, size: 15 });
      pill(ctx, c, on ? 'add a drop' : 'tap to use', x + 132, y + 58, { bg: on ? c.warning : c.labelMuted, size: 14 });
    }
    this._drawDropper(ctx, c);
    if (this._testedCount() >= 27) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'all 27 written', W / 2, 396, { bg: c.good, size: 15, ...q });
    } else if (!this._drop.active) {
      pill(ctx, c, 'add a drop to a glass', W / 2, 396, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawRecord(ctx, c) {
    drawCard(ctx, c, GRID.x, GRID.y, GRID.w, GRID.h);
    pill(ctx, c, 'your colours', LABEL_X, 28, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < INDICATORS.length; i++) {
      pill(ctx, c, INDICATORS[i].name, CELL_X[i] + CELLW[i] / 2, 64, { bg: c.s2, size: 14 });
    }
    for (let r = 0; r < SHELF.length; r++) {
      const liq = SHELF[r];
      const y = ROW0 + ROWH * r + ROWH / 2;
      const sel = this._sel === liq.key;
      if (sel) {
        rr(ctx, GRID.x + 8, y - 16, GRID.w - 16, 32, 8);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
        ctx.fill();
      }
      pill(ctx, c, liq.name, LABEL_X, y, { bg: sel ? c.accent : c.labelMuted, size: 14, align: 'left' });
      for (let i = 0; i < INDICATORS.length; i++) {
        const ind = INDICATORS[i];
        const x = CELL_X[i];
        const done = this._cells[`${liq.key}|${ind.key}`];
        const g = liq.group;
        const out = outcome(c, ind.key, liq);
        rr(ctx, x, y - 14, CELLW[i], 28, 8);
        ctx.fillStyle = !done ? mix(c.bgSurface, c.stroke, 0.3)
          : g === 'none' ? mix(c.bgSurface, c.labelMuted, 0.34)
            : mix(c.bgSurface, out.col, 0.5);
        ctx.fill();
        if (done) {
          ctx.fillStyle = c.label;
          ctx.font = font(c, 800, 14);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(out.word, x + CELLW[i] / 2, y + 1);
        } else {
          ctx.beginPath();
          ctx.arc(x + CELLW[i] / 2, y, 5, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(c.labelMuted, 0.4);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }

  _drawDropper(ctx, c) {
    const d = this._drop;
    if (!d.active) return;
    const i = SHELF.findIndex((l) => l.key === d.liq);
    const cx = GX[i % 3], base = GY[(i / 3) | 0] - 4;
    const surf = base - GH * 0.56;
    const hi = base - GH - 78, low = surf + 5;
    const t = d.t;
    const k = t < 0.3 ? t / 0.3 : t < 0.55 ? 1 : 1 - (t - 0.55) / 0.35;
    const tip = hi + (low - hi) * k;
    drawDropper(ctx, c, cx + 6, tip, 0.22, outcome(c, d.ind, LQ[d.liq]).col);
    if (t > 0.3 && t < 0.62) {
      const u = (t - 0.3) / 0.32;
      ctx.beginPath();
      ctx.ellipse(cx, surf, 6 + u * 20, (6 + u * 20) * 0.32, 0, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.glass, 0.8 * (1 - u));
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  _drawSort(ctx, c, t) {
    for (const row of SORT_ROWS) drawShelf(ctx, c, 26, 654, row.base);
    for (let i = 0; i < GROUP_KEYS.length; i++) {
      const g = GROUP_KEYS[i];
      const x = BIN.xs[i];
      const sh = this._shaken?.bin === i && this._shake > 0 ? Math.sin(this._shake * 46) * 5 : 0;
      drawCard(ctx, c, x + sh, BIN.y, BIN.w, BIN.h);
      for (let k = 0; k < 3; k++) {
        const col = outcome(c, ['turmeric', 'hibiscus', 'cabbage'][k], g).col;
        const sx = x + BIN.w / 2 - 62 + k * 42 + sh;
        rr(ctx, sx, BIN.y + 14, 34, 24, 7);
        ctx.fillStyle = g === 'none' ? mix(c.bgSurface, c.labelMuted, 0.34) : mix(c.bgSurface, col, 0.5);
        ctx.fill();
      }
      const list = Object.keys(this._placed).filter((k) => this._placed[k] === g);
      list.forEach((key, j) => {
        const cy = BIN.y + 88 + j * 30;
        pill(ctx, c, LQ[key].name, x + 38 + sh, cy, { bg: c.labelMuted, size: 14, align: 'left' });
        drawDot(ctx, c, x + 27 + sh, cy, 5, liquidCol(c, LQ[key]));
      });
      if (!list.length) {
        pill(ctx, c, 'empty', x + BIN.w / 2 + sh, BIN.y + 124, { bg: c.labelMuted, size: 14 });
      }
    }
    const left = SHELF.filter((l) => !this._placed[l.key]);
    for (let i = 0; i < left.length; i++) {
      const liq = left[i];
      const r = this._sortRect(i);
      const row = SORT_ROWS[i < 5 ? 0 : 1];
      const held = this._held === liq.key;
      if (held) {
        rr(ctx, r.x - 4, r.y - 5, r.w + 8, r.h + 5, 10);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.3);
        ctx.fill();
      }
      drawGlass(ctx, c, r.x + r.w / 2, row.base, SORT_W, SORT_H, this._glassCol(c, liq.key));
      pill(ctx, c, liq.name, r.x + r.w / 2, row.base + 32, { bg: held ? c.accent : c.labelMuted, size: 14 });
    }
    if (this._fly) {
      const f = this._fly;
      const k = outBack(Math.min(1, f.t));
      drawGlass(ctx, c,
        f.from.x + (f.to.x - f.from.x) * k + SORT_W / 2,
        f.from.y + (f.to.y - f.from.y) * k + SORT_H,
        SORT_W, SORT_H * 0.45, this._glassCol(c, f.key));
    }
    if (this._shaken && this._shake > 0) {
      const q = popAt(0.5 - this._shake, 0);
      if (q) {
        const lq = LQ[this._shaken.key];
        pill(ctx, c, `hibiscus: ${outcome(c, 'hibiscus', lq).word}`,
          BIN.xs[this._shaken.bin] + BIN.w / 2, BIN.y + 176, { bg: c.warning, size: 14, ...q });
      }
    }
    if (this._sortedAt >= 0) {
      const q = popAt(this.clock - this._sortedAt, 0.05);
      if (q) {
        pill(ctx, c, 'three groups', 340, 268, { bg: c.good, size: 16, ...q });
        pill(ctx, c, '9 of 9 sorted', 340, 302, { bg: c.labelMuted, size: 14, ...q });
      }
    } else if (!this._fly) {
      if (!left.length) pill(ctx, c, 'the shelf is empty', 340, 268, { bg: c.labelMuted, size: 14 });
      else {
        const txt = this._held ? 'now tap a bin' : 'tap a glass, then a bin';
        pill(ctx, c, txt, 340, 268, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    }
  }

  _drawCut(ctx, c, t) {
    const rev = Math.max(0, Math.min(1, this._cutAge / CUT_REVEAL));
    for (let i = 0; i < GROUP_KEYS.length; i++) {
      const g = GROUP_KEYS[i];
      const liq = LQ[this._panel[g]];
      const x = PAN.xs[i];
      drawCard(ctx, c, x, PAN.y, PAN.w, PAN.h);
      pill(ctx, c, liq.name, x + PAN.w / 2, PAN.y + 24, {
        bg: g === 'acid' ? c.meat : g === 'base' ? c.mold : c.labelMuted, size: 15,
      });
      drawCutaway(ctx, c, { x: x + 10, y: PAN.y + 40, w: PAN.w - 20, h: 150 }, liq, { count: ionCount(liq), reveal: rev });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('100 waters, of a million', x + PAN.w / 2, PAN.y + 206);
      const ty = PAN.y + 224;
      drawCard(ctx, c, x + 10, ty, PAN.w - 20, 76);
      // The balls above are drawn for you; this is the number to read.
      const n = ionLabel(liq);
      const q = popAt(this._cutAge, CUT_REVEAL + 0.1);
      const pop = q || { scale: 0.72 };
      pill(ctx, c, n, x + PAN.w / 2, ty + 26, {
        bg: mix(c.bgSurface, c.label, 0.6), size: 24, display: true, ...pop,
      });
      pill(ctx, c, n === 'none' ? 'nothing loose' : `${g === 'base' ? 'OH-' : 'H+'} in a million`, x + PAN.w / 2, ty + 56, {
        bg: g === 'base' ? c.warning : c.s1, size: 14, ...pop,
      });
    }
    const q = popAt(this._cutAge, CUT_REVEAL + 0.45);
    if (q) pill(ctx, c, 'an acid gives them, a base takes them', W / 2, 396, { bg: c.good, size: 15, ...q });
    pill(ctx, c, 'tap a panel for another liquid', W / 2, 452, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }
}
