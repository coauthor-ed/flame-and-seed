/**
 * PartnershipLedgerScene-pays - blk-l08-07-02-s02 (observe). The detective
 * beat of "Who pays?": eight pairs of partners, each measured four ways (each
 * partner with the other, and each partner alone), sorted into the three groups
 * its arrows put it in, and then the malaria pair opened up a thousand times,
 * so you can watch the parasite enter a red cell, divide and burst it.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - the Lens card: the red cell and its parasite at a thousand
 *               times, the 48-hour cycle on a short clock, and the four numbers
 *               shown as a 0-100 index in which under 4 points is no change.
 *   1 Measure - the pair on the bench. Tap a pair chip (or use the bar) and
 *               Measure: four bars grow to the four numbers, and a delta chip
 *               pops for each partner. Eight pairs, eight measurements.
 *   2 Sort    - the same eight pairs as rows, each carrying its two deltas, with
 *               three groups underneath. Tap a row, then tap the group its two
 *               arrows belong to: a tick or a cross, and the eighth tick
 *               celebrates. Any pair the learner never measured is measured
 *               here first, so nobody is stuck.
 *   3 Zoom    - the malaria pair at a thousand times: three red cells in one
 *               vessel, each running the parasite's cycle a third of a cycle
 *               apart, so the cells burst in waves and the fever trace under
 *               them rises and falls. The mosquito that carries it sits above.
 *
 * Canvas: bars growing, a token flying to its group and the parasite dividing
 * inside a red cell are all motion, so this is a canvas scene. Labels are
 * chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, rr, pill, popAt, mix, lighten, darken, alpha, drawWall, outBack,
} from '../shared/StoryKit.js';
import {
  PAIRS, BINS, pairById, groupOf, deltas, panelCard, chipOff, chipTint, mark,
  drawBar, deltaChip, drawPartner, drawRedCell, drawFeverTrace,
  ParasiteCycle, CYCLE_S, CYCLE_LIFE, PHASES,
} from './PartnershipKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_MEASURE = 1, S_SORT = 2, S_ZOOM = 3;

/** The four bars of one measurement, in the order they grow. */
const BARS = [
  { side: 0, key: 'withA', at: 0.0 },
  { side: 0, key: 'aloneA', at: 0.18 },
  { side: 1, key: 'withB', at: 0.36 },
  { side: 1, key: 'aloneB', at: 0.54 },
];
const ROW_Y = [312, 346];
const GROW = 0.5;                  // how long one bar takes to fill
const DELTA_AT = 1.15;             // when the two delta chips pop in
const SWEEP_STEP = 0.24;           // one pair per step, when the sort beat measures the rest
const FLY_S = 0.45;
const SPEEDS = { slow: 0.5, normal: 1, fast: 2 };

/** Beat 1: the bench. Two partner panels, four bar rows, eight pair chips. */
const MEAS = {
  card: { x: 20, y: 56, w: 640, h: 414 },
  tag: { x: 340, y: 78 },
  panel: [{ x: 36, y: 96, w: 288, h: 168 }, { x: 356, y: 96, w: 288, h: 168 }],
  art: [{ x: 180, y: 166 }, { x: 500, y: 166 }],
  name: [{ x: 180, y: 240 }, { x: 500, y: 240 }],
  label: [48, 368],
  bar: { x: [116, 436], w: 152, h: 16 },
  read: [{ x: 300 }, { x: 480 }],
  delta: [{ x: 180, y: 386 }, { x: 500, y: 386 }],
  hint: { x: 340, y: 442 },
  strip: { y: 496, x: 20, gap: 5 },
};

/** Beat 2: the ledger of eight rows, and the three groups underneath. */
const SORT = {
  card: { x: 20, y: 30, w: 640, h: 300 },
  head: { x: 32, y: 50 },
  sub: [{ x: 400, y: 76 }, { x: 545, y: 76 }],
  rows: { x: 24, y: 102, w: 632, h: 28, step: 30, name: 34, read: [400, 545], mark: 636 },
  bins: { x: 20, y: 338, w: 208, gap: 8, h: 164, head: 358, slots: [388, 417, 446, 475] },
};

/** Beat 3: the zoom. */
const ZOOM = {
  vessel: { y: 150, h: 184 },
  cells: [{ x: 150, y: 242, r: 72 }, { x: 350, y: 242, r: 72 }, { x: 550, y: 242, r: 72 }],
  steps: { y: 348 },
  fever: { x: 40, y: 366, w: 600, h: 118 },
  legend: { y: 504 },
  mosquito: { x: 600, y: 96 },
};

export class PartnershipLedgerScenePays extends StoryScene {
  // The last beat is the parasite's cycle, and a cycle has no last frame: the
  // cells go on bursting in waves, so this scene never parks.
  static CONTINUOUS = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Eight pairs of partners, each measured four ways: the first partner with the second and alone, and the ' +
    'second with the first and alone. The moong and its root bacteria both do better together, so both gain. ' +
    'The koel chick is reared by a crow whose own chicks go short, the tapeworm takes a dog\'s food, mistletoe ' +
    'takes a tree\'s water, and the malaria parasite takes a person\'s red cells: in each of these one gains ' +
    'while the other pays. The remora, the skin bacteria and the orchid gain while their partner comes out ' +
    'unchanged. Sorted by that pattern, the last beat opens the malaria pair up a thousand times: the parasite ' +
    'enters a red blood cell, takes a ring form, divides into eight, bursts the cell, and the eight go on to ' +
    'the next cell, and the fever rises in waves about every 48 hours.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'The pair:', options: PAIRS.map((p) => ({ value: p.id, label: p.short })) },
    { type: 'button', id: 'measure', label: 'Measure the pair' },
    { type: 'select', id: 'speed', label: 'The cycle:', options: [
      { value: 'slow', label: 'slow' }, { value: 'normal', label: 'normal' }, { value: 'fast', label: 'fast' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._sel = PAIRS[0].id;
    this._measured = {};
    this._measAge = -1;
    this._sorted = {};
    this._pick = '';
    this._fly = null;
    this._shakes = {};
    this._sweepAge = -1;
    this._sortAge = 0;                  // the sort beat's closing chip pops off this
    this._cycleAge = 0;
    this._speed = 'normal';
    this._done = false;
    this.dots = Array.from({ length: 26 }, (_, i) => ({
      x: 16 + (i * 137) % 640, y: 166 + (i * 61) % 152, t: i * 0.7,
    }));                            // plasma specks in the vessel: idle decoration
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    // the sort beat measures anything the learner skipped, so its ledger is
    // never full of numbers that are not there yet
    this._sweepAge = stage === S_SORT ? 0 : -1;
    this._cycleAge = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls -----------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'speed') return this.stage !== S_ZOOM;
    return this.stage !== S_MEASURE;
  }

  isControlDisabled(id) { return id === 'measure' && this._measuring(); }

  getControlValue(id) {
    if (id === 'pair') return this._sel;
    if (id === 'speed') return this._speed;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') {
      if (PAIRS.some((p) => p.id === value)) this._sel = value;
      this._measAge = 0;
    } else if (id === 'measure') {
      this._measAge = 0;
    } else if (id === 'speed') {
      this._speed = SPEEDS[value] ? value : 'normal';
    }
    this.requestUiUpdate?.();
  }

  _measuring() { return this._measAge >= 0 && this._measAge < DELTA_AT; }
  _sweeping() { return this._sweepAge >= 0 && this._sweepAge < PAIRS.length * SWEEP_STEP; }
  _flying() { return !!this._fly && this._fly.age < FLY_S; }
  _speedK() { return SPEEDS[this._speed] || 1; }

  // -- The learner's two jobs -----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_MEASURE) {
      const m = MEAS.card;
      if (p.x >= m.x && p.x <= m.x + m.w && p.y >= m.y + 30 && p.y <= m.y + 360) this._measAge = 0;
      return;
    }
    if (this.stage !== S_SORT) return;   // a token in flight must not swallow the next tap
    const r = SORT.rows;
    for (let i = 0; i < PAIRS.length; i++) {
      const y = r.y + i * r.step;
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= y - r.h / 2 && p.y <= y + r.h / 2) {
        this._pickRow(PAIRS[i]);
        return;
      }
    }
    const b = SORT.bins;
    for (let i = 0; i < BINS.length; i++) {
      const x = b.x + i * (b.w + b.gap);
      if (p.x >= x && p.x <= x + b.w && p.y >= b.y && p.y <= b.y + b.h) this._place(BINS[i]);
    }
  }

  _pickRow(p) {
    if (this._sorted[p.id] || !this._measured[p.id]) return;
    this._pick = this._pick === p.id ? '' : p.id;
    this.requestUiUpdate?.();
  }

  /** Put the picked pair in the tapped group, and mark it right or wrong. */
  _place(bin) {
    const id = this._pick;
    this._pick = '';
    if (!id) { this._shakes.none = 0; this.requestUiUpdate?.(); return; }
    const p = pairById(id);
    if (groupOf(p) === bin.key) {
      const i = BINS.indexOf(bin);
      const r = SORT.rows;
      this._sorted[id] = bin.key;
      const before = PAIRS.filter((q) => this._sorted[q.id] === bin.key).length - 1;
      this._fly = {
        id,
        from: { x: r.read[0], y: r.y + PAIRS.indexOf(p) * r.step },
        to: { x: bin.x + i * (bin.w + bin.gap) + bin.w / 2, y: SORT.bins.slots[Math.min(3, before)] },
        age: 0,
      };
      if (Object.keys(this._sorted).length === PAIRS.length && !this._done) {
        this._done = true;
        this.celebrate(340, 200, 34);
      }
    } else {
      this._shakes[id] = 0;
      this._shakes.none = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------------------

  update(d) {
    if (this._measuring()) {
      this._measAge += d;
      // the four numbers are in: this pair has been measured
      if (this._measAge >= DELTA_AT && !this._measured[this._sel]) this._measured[this._sel] = true;
    }
    if (this._fly) {
      this._fly.age += d;
      if (this._fly.age >= FLY_S) this._fly = null;
    }
    if (this._pick || this._shakes.none != null || this._fly) this._sortAge += d;
    for (const k of Object.keys(this._shakes)) {
      this._shakes[k] += d;
      if (this._shakes[k] > 1.4) delete this._shakes[k];
    }
    if (this._sweeping()) {
      const from = Math.floor(this._sweepAge / SWEEP_STEP);
      this._sweepAge += d;
      const to = Math.floor(this._sweepAge / SWEEP_STEP);
      for (let i = from; i < to; i++) {
        const p = PAIRS[i];
        if (p && !this._measured[p.id]) this._measured[p.id] = true;
      }
    }
    this._cycleAge += d * this._speedK();
  }

  busy() { return this._measuring() || this._sweeping() || this._flying(); }

  // -- Draw -----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_ZOOM) { this._drawZoom(ctx, c, t); return; }
    if (this.stage === S_SORT) { this._drawSort(ctx, c, t); return; }
    this._drawBench(ctx, c, t);
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.save();
        g.translate(x, y);
        g.scale(0.6, 0.6);
        drawRedCell(g, c, 0, 0, 16, {});
        g.restore();
        g.beginPath(); g.arc(x, y, 18, Math.PI * 0.15, Math.PI * 0.8);
        g.strokeStyle = c.accent; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
      }, text: 'red cell and parasite: 1000\u00d7', sub: 'a red cell is 7 microns across' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
        g.fillStyle = c.s2; g.fill();
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8);
        g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
      }, text: `one cycle: ${CYCLE_LIFE}`, sub: `here it takes ${CYCLE_S} seconds` },
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i++) {
          g.beginPath(); g.arc(x - 12 + i * 12, y, 5, 0, Math.PI * 2);
          g.fillStyle = i === 2 ? c.good : c.s1; g.fill();
        }
      }, text: 'growth shown as a 0-100 index', sub: 'under 4 points counts as no change' },
    ];
  }

  // -- Beat 1: the bench ---------------------------------------------------------------------

  _drawBench(ctx, c, t) {
    const p = pairById(this._sel);
    const m = MEAS;
    pill(ctx, c, this.stage === S_LENS ? 'eight pairs' : 'the pair on the bench', 32, 34, { bg: c.s5, size: 15, align: 'left' });
    const n = Object.keys(this._measured).length;
    pill(ctx, c, `${n} of ${PAIRS.length} measured`, 648, 34, {
      bg: n === PAIRS.length ? c.good : chipOff(c), size: 15, align: 'right',
    });

    panelCard(ctx, c, m.card.x, m.card.y, m.card.w, m.card.h);
    pill(ctx, c, p.tag, m.tag.x, m.tag.y, { bg: c.s5, size: 15 });
    // the two partners sit in one case: the dashed line is the pair
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(m.panel[0].x + m.panel[0].w + 4, m.art[0].y - 30);
    ctx.lineTo(m.panel[1].x - 4, m.art[1].y - 30);
    ctx.strokeStyle = alpha(c.accent, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const done = !!this._measured[p.id];
    const age = done ? DELTA_AT + 0.4 : Math.max(this._measAge, 0);
    for (let side = 0; side < 2; side++) {
      const pan = m.panel[side], art = m.art[side];
      const col = side === 0 ? c.s1 : c.s5;
      panelCard(ctx, c, pan.x, pan.y, pan.w, pan.h);
      drawPartner(ctx, c, side === 0 ? p.ka : p.kb, art.x, art.y, 1.25, t, { mood: done ? 'happy' : 'worried', t });
      pill(ctx, c, side === 0 ? p.a : p.b, m.name[side].x, m.name[side].y, { bg: col, size: 15 });
      const keys = side === 0 ? ['withA', 'aloneA'] : ['withB', 'aloneB'];
      for (let k = 0; k < 2; k++) {
        const b = BARS.find((bb) => bb.side === side && bb.key === keys[k]);
        const u = Math.max(0, Math.min(1, (age - b.at) / GROW));
        const full = u >= 1;
        pill(ctx, c, k ? 'alone' : 'with', m.label[side], ROW_Y[k], { bg: chipOff(c), size: 14, align: 'left' });
        drawBar(ctx, c, m.bar.x[side], ROW_Y[k] - m.bar.h / 2, m.bar.w, m.bar.h,
          (p[b.key] / 100) * (1 - Math.pow(1 - u, 2)), col);
        pill(ctx, c, String(Math.round(p[b.key] * u)), m.read[side].x, ROW_Y[k], {
          bg: full ? chipTint(c, col) : chipOff(c), size: 15,
        });
      }
      const q = done ? popAt(age - DELTA_AT + 0.1, 0) : null;
      if (q) deltaChip(ctx, c, deltas(p)[side], m.delta[side].x, m.delta[side].y, { size: 17, ...q });
    }

    if (this.stage === S_MEASURE) {
      if (!done) {
        pill(ctx, c, 'measure this pair', m.hint.x, m.hint.y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (n < PAIRS.length) {
        pill(ctx, c, 'now another pair', m.hint.x, m.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        const q = popAt(age - DELTA_AT, 0);
        pill(ctx, c, 'all eight measured', m.hint.x, m.hint.y, { bg: c.good, size: 16, ...(q || {}) });
      }
    }
    this._drawStrip(ctx, c);
  }

  /** The eight pair chips along the bottom, chained by measured width. */
  _drawStrip(ctx, c) {
    let x = MEAS.strip.x;
    for (const p of PAIRS) {
      const on = p.id === this._sel;
      const box = pill(ctx, c, p.short, x, MEAS.strip.y, {
        bg: on ? c.accent : (this._measured[p.id] ? chipTint(c, c.good) : chipOff(c)),
        size: 14, align: 'left',
      });
      x += box.w + MEAS.strip.gap;
    }
  }

  // -- Beat 2: the ledger and the three groups ------------------------------------------------

  _drawSort(ctx, c, t) {
    const s = SORT;
    panelCard(ctx, c, s.card.x, s.card.y, s.card.w, s.card.h);
    pill(ctx, c, 'the eight pairs', s.head.x, s.head.y, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'first', s.sub[0].x, s.sub[0].y, { bg: chipOff(c), size: 14 });
    pill(ctx, c, 'second', s.sub[1].x, s.sub[1].y, { bg: chipOff(c), size: 14 });
    const nSorted = Object.keys(this._sorted).length;
    const told = this._shakes.none != null;
    const state = this._sweeping() ? 'measuring the rest'
      : this._pick ? 'now tap a group'
      : told ? 'check the two arrows'
      : nSorted ? `${nSorted} of ${PAIRS.length} in a group` : 'tap a pair';
    pill(ctx, c, state, 648, s.head.y, {
      bg: this._pick ? c.accent : told ? c.warning : chipOff(c),
      size: 15, align: 'right', scale: this._pick ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });

    for (let i = 0; i < PAIRS.length; i++) {
      const p = PAIRS[i];
      if (this._sorted[p.id]) continue;
      const y = s.rows.y + i * s.rows.step;
      const shake = this._shakes[p.id] != null ? Math.sin(this._shakes[p.id] * 24) * 4 : 0;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.rows.x + 8, y + s.rows.h / 2);
      ctx.lineTo(s.rows.x + s.rows.w - 8, y + s.rows.h / 2);
      ctx.strokeStyle = alpha(c.s5, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      const on = this._pick === p.id;
      pill(ctx, c, p.tag, s.rows.name + shake, y, { bg: on ? c.accent : chipOff(c), size: 14, align: 'left' });
      if (!this._measured[p.id]) {
        pill(ctx, c, 'not measured', 470 + shake, y, { bg: chipOff(c), size: 14 });
      } else {
        const dd = deltas(p);
        deltaChip(ctx, c, dd[0], s.rows.read[0] + shake, y, { size: 15 });
        deltaChip(ctx, c, dd[1], s.rows.read[1] + shake, y, { size: 15 });
        if (on) mark(ctx, c, s.rows.mark, y, true, 10);
        else if (this._shakes[p.id] != null) mark(ctx, c, s.rows.mark, y, false, 10);
      }
    }

    if (nSorted === PAIRS.length) {
      // the ledger has nothing left in it, so it says so
      const q = popAt(this._sortAge, 0);
      pill(ctx, c, 'all eight, read off their arrows', 340, 190, { bg: c.good, size: 16, ...(q || {}) });
    }

    for (let i = 0; i < BINS.length; i++) {
      const b = BINS[i];
      const x = s.bins.x + i * (s.bins.w + s.bins.gap);
      const live = !!this._pick;
      panelCard(ctx, c, x, s.bins.y, s.bins.w, s.bins.h, null, c[b.col], { focus: live });
      pill(ctx, c, b.word, x + s.bins.w / 2, s.bins.head, {
        bg: live ? c[b.col] : chipTint(c, c[b.col]), size: 15, scale: live ? 1 + 0.03 * Math.sin(t * 5) : 1,
      });
      const inside = PAIRS.filter((p) => this._sorted[p.id] === b.key && !(this._fly && this._fly.id === p.id));
      for (let k = 0; k < inside.length && k < 4; k++) {
        pill(ctx, c, inside[k].tag, x + s.bins.w / 2 - 12, s.bins.slots[k], { bg: chipTint(c, c[b.col]), size: 14 });
        mark(ctx, c, x + s.bins.w - 15, s.bins.slots[k], true, 9);
      }
    }

    if (this._fly) {
      const f = this._fly;
      const u = outBack(Math.min(1, f.age / FLY_S));
      const bin = BINS.find((b) => b.key === this._sorted[f.id]);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (FLY_S - f.age) * 3));
      pill(ctx, c, pairById(f.id).tag,
        f.from.x + (f.to.x - f.from.x) * u,
        f.from.y + (f.to.y - f.from.y) * u - Math.sin(u * Math.PI) * 26,
        { bg: c[bin.col], size: 14 });
      ctx.restore();
    }
  }

  // -- Beat 3: the zoom -----------------------------------------------------------------------

  _drawZoom(ctx, c, t) {
    const z = ZOOM;
    const secs = (CYCLE_S / this._speedK()).toFixed(1);
    let x = 32;
    x += pill(ctx, c, `one cycle: ${CYCLE_LIFE}`, x, 28, { bg: c.s2, size: 14, align: 'left' }).w + 8;
    x += pill(ctx, c, `here: ${secs} s`, x, 28, { bg: c.s2, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, '1000\u00d7 bigger', x, 28, { bg: c.s2, size: 14, align: 'left' });
    pill(ctx, c, 'the malaria pair', 648, 28, { bg: c.s5, size: 15, align: 'right' });

    // the mosquito that carries the parasite into the blood
    drawPartner(ctx, c, 'mosquito', z.mosquito.x, z.mosquito.y, 1.3, t, { mood: 'happy', t });
    pill(ctx, c, 'the mosquito', z.mosquito.x, z.mosquito.y + 32, { bg: c.s6, size: 14 });

    const v = z.vessel;
    ctx.save();
    rr(ctx, -10, v.y, W + 20, v.h, 70);
    ctx.fillStyle = mix(c.bgDeep, c.s6, 0.22);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(c.s6, 0.2), 0.55);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    for (const d of this.dots) {
      ctx.beginPath();
      ctx.arc(d.x + Math.sin(t * 0.7 + d.t) * 6, d.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s6, 0.45);
      ctx.fill();
    }

    const age = this._cycleAge;
    for (let i = 0; i < z.cells.length; i++) {
      const cell = z.cells[i];
      const u = ParasiteCycle.at(age, PHASES[i]);
      this._drawCell(ctx, c, cell, u, i, t);
      this._drawSteps(ctx, c, cell.x, u);
    }
    drawFeverTrace(ctx, c, z.fever.x, z.fever.y, z.fever.w, z.fever.h, age);
    this._drawLegend(ctx, c);
  }

  /**
   * The stepper under a cell: one segment per stage of the cycle, the one it
   * is in lit. Words live once, in the legend at the foot of the beat, so no
   * label has to change where it stands.
   */
  _drawSteps(ctx, c, cx, u) {
    const w = 32, gap = 6, n = ParasiteCycle.STAGES.length;
    const x0 = cx - (n * w + (n - 1) * gap) / 2;
    const at = ParasiteCycle.stageAt(u);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (w + gap);
      const col = c[ParasiteCycle.STAGE_COLS[i]];
      const on = i <= at;
      rr(ctx, x, ZOOM.steps.y + 2, w, 9, 4.5);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      rr(ctx, x, ZOOM.steps.y, w, 9, 4.5);
      ctx.fillStyle = on ? col : mix(c.bgSurface, col, 0.18);
      ctx.fill();
    }
  }

  /** The five stage words, once, in the order the cycle runs through them. */
  _drawLegend(ctx, c) {
    let x = 32;
    for (let i = 0; i < ParasiteCycle.STAGES.length; i++) {
      x += pill(ctx, c, ParasiteCycle.STAGES[i], x, ZOOM.legend.y, {
        bg: c[ParasiteCycle.STAGE_COLS[i]], size: 14, align: 'left',
      }).w + 8;
    }
  }

  /** One cell: the parasite arriving, ringed, dividing, bursting, released. */
  _drawCell(ctx, c, cell, u, i, t) {
    const burst = u > 0.68 && u < 0.95;
    drawRedCell(ctx, c, cell.x, cell.y, cell.r, { kind: burst ? 'dead' : 'pale' });
    if (u < 0.2) {
      // arriving: it swims in from the mouth of the vessel, along the blood
      const p = u / 0.2;
      drawPartner(ctx, c, 'parasite', -20 + (cell.x - cell.r * 0.3 + 20) * p, cell.y - 26, 1.25, t, { mood: 'happy', t });
    } else if (u < 0.4) {
      // the ring form, inside the cell
      const p = (u - 0.2) / 0.2;
      drawPartner(ctx, c, 'parasite', cell.x, cell.y, 0.6, t, { mood: 'happy', t });
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.r * (0.52 - 0.24 * p), 0, Math.PI * 2);
      ctx.strokeStyle = c.s5;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (u < 0.68) {
      // dividing: one becomes eight, and the cell is pushed out
      const p = (u - 0.4) / 0.28;
      const n = Math.max(1, Math.round(1 + p * 7));
      for (let k = 0; k < n; k++) {
        const a = (k / 8) * Math.PI * 2 + i * 0.7;
        const r = cell.r * (0.1 + p * 0.34);
        drawPartner(ctx, c, 'parasite', cell.x + Math.cos(a) * r, cell.y + Math.sin(a) * r, 0.5, t, { mood: 'happy', t });
      }
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.r * (1 + 0.05 * p), 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.s5, 0.5);
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (u < 0.78) {
      // bursting: the cell cracks
      ctx.save();
      ctx.strokeStyle = darken(c.s5, 0.1);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const p = (u - 0.68) / 0.1;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(cell.x + Math.cos(a) * cell.r * 0.3, cell.y + Math.sin(a) * cell.r * 0.3);
        ctx.lineTo(cell.x + Math.cos(a + 0.16) * cell.r * 0.66, cell.y + Math.sin(a + 0.16) * cell.r * 0.66);
        ctx.lineTo(cell.x + Math.cos(a - 0.1) * cell.r * (0.86 + 0.12 * p), cell.y + Math.sin(a - 0.1) * cell.r * (0.86 + 0.12 * p));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, cell.r * (0.9 + 0.3 * p), 0, Math.PI * 2);
      ctx.strokeStyle = alpha(lighten(c.s6, 0.5), 1 - p);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    } else {
      // eight loose, drifting on to the next cell
      const p = (u - 0.78) / 0.17;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const d = p * cell.r * 1.6;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * 1.05);
        drawPartner(ctx, c, 'parasite', cell.x + Math.cos(a) * d * 0.6 + p * 60, cell.y + Math.sin(a) * d, 0.5, t, { mood: 'happy', t });
        ctx.restore();
      }
    }
  }
}
