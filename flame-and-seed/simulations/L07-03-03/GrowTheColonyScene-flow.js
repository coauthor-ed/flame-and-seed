/**
 * GrowTheColonyScene-flow - blk-l07-03-03-s03 (observe). The live surface
 * bench: bacteria settle on a stone, each leaks a signal molecule, and the
 * water flow either washes that signal away or lets it build. Run it three
 * ways and read which way the switch goes.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Lens    - the surface at a thousand times, flow drawn as arrows, the
 *               signal as a haze, slime drawn translucent, hours in seconds.
 *   1 Fast    - run with fast flow. Watch the signal. Does the threshold get
 *               crossed?
 *   2 Slow    - run with slow flow. Watch.
 *   3 Still   - run with none. Past threshold, watch what the cells begin to
 *               make, and watch the surface.
 *   4 The Lens on a cell - open the Lens on one cell past threshold and read
 *               which genes switched on.
 *
 * Canvas: the flow arrows sweep, the signal haze grows and is dragged away,
 * and the mat thickens over the colony - all continuous motion. Labels are
 * chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font, mix, alpha, rr, leader } from '../shared/StoryKit.js';
import {
  Colony, TANK, WATERLINE, SLAB_BOTTOM, LOG, READ, SIDE_LOW, GENES,
  THRESH, HOURS, CELLS_0, CELLS_MAX, SLIME_UM, FLOW,
  drawBench, drawFlow, drawHaze, drawThreshold, drawSlime, drawColony, drawCell,
  drawCellBig, drawLens, drawSwitch, cardTitle,
} from './ColonyKit.js';

const S_LENS = 0, S_FAST = 1, S_SLOW = 2, S_STILL = 3, S_CELL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FAST, dwellMs: null }],
  [{ idx: S_SLOW, dwellMs: null }],
  [{ idx: S_STILL, dwellMs: null }],
  [{ idx: S_CELL, dwellMs: null }],
];
/** The flow each run beat asks for, in the slide's order. */
const BEAT_FLOW = ['fast', 'fast', 'slow', 'none', 'none'];
const FLOW_ORDER = ['fast', 'slow', 'none'];

const GENES_C = { x: 412, y: 64, w: 248, h: 196 };
const BELOW_C = { x: 412, y: 276, w: 248, h: 224 };
const LENS_C = { x: 206, y: 396, r: 68 };
const TARGET = { x: 300, y: 262 };          // the cell the Lens is aimed at
const HOLD_S = 0.6;          // a live number is re-read at most this often
const SETTLE_S = 1.2;        // the loop stays awake this long after a run ends
const CHIP_Y = 326;          // the phase / verdict chip line under the stone

export class GrowTheColonySceneFlow extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A clean stone surface under water with a colony of bacteria settled on it. Each cell leaks a signal molecule and ' +
    'the signal collects in a haze just above the surface. With fast flow the signal is carried away and the ' +
    'concentration stays near eleven units, far below the threshold of forty, so on a clean, smooth surface like this ' +
    'one the switch stays off and the cells live as loners. With slow flow the signal builds and crosses forty at about ' +
    'five hours. With no flow it crosses at about three hours and keeps climbing past a hundred. Past the threshold the ' +
    'cells secrete a coat of sugars and proteins that merges into a slime mat, and the Lens on one such cell shows the ' +
    'switch on with the sugar coat, protein coat and glue-to-surface genes lit; below threshold the same cell has the ' +
    'switch off and none of those genes.';

  static CONTROLS = [
    { type: 'select', id: 'flow', label: 'Flow:', options: [
      { value: 'fast', label: 'fast' },
      { value: 'slow', label: 'slow' },
      { value: 'none', label: 'none' },
    ] },
    { type: 'button', id: 'run', label: 'Run' },
    { type: 'button', id: 'lens', label: 'Open the Lens' },
  ];

  constructor(container, config) {
    super(container, config);
    this._col = new Colony('fast');
    this._lens = false;
    this._doneAt = -1;
    this._settle = 0;
    this._celebrated = false;
    this._rowAt = {};
    this._shown = { cells: CELLS_0, signal: 0, crossed: 'no', slime: 0 };
    this._holdT = 0;     // seconds since the read-out was last re-read
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y - 2, 10, 0, Math.PI * 2);
        g.fillStyle = c.mold; g.fill();
        rr(g, x - 15, y + 8, 30, 6, 3);
        g.fillStyle = c.waste; g.fill();
      }, text: 'the surface at 1000\u00d7', sub: 'one drawn cell is many thousand' },
      { icon: (g, x, y) => {
        g.strokeStyle = c.glass; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(x - 13, y); g.lineTo(x + 5, y);
        g.moveTo(x, y - 5); g.lineTo(x + 5, y); g.lineTo(x, y + 5);
        g.stroke();
      }, text: 'flow drawn as arrows', sub: 'real water is not this tidy' },
      { icon: (g, x, y) => {
        rr(g, x - 16, y - 10, 32, 15, 6);
        g.fillStyle = alpha(c.s5, 0.5); g.fill();
        rr(g, x - 16, y + 1, 32, 8, 4);
        g.fillStyle = alpha(c.broth, 0.65); g.fill();
      }, text: 'slime drawn translucent', sub: 'really sugars and proteins' },
    ];
  }

  // -- stage setup -----------------------------------------------------------------

  enter(stage) {
    // The record of the three runs belongs to the slide, not to one beat: the
    // learner is asked to run fast, then slow, then none, and compare. So the
    // log carries across beats 1-3 and is only cleared at the Lens card, where
    // the run has not started yet.
    const log = stage === S_LENS ? [] : this._col.log;
    this._col.reset(BEAT_FLOW[stage] ?? 'fast');
    this._col.log = log;
    this._lens = false;
    this._doneAt = -1;
    this._settle = 0;
    this._holdT = 0;
    if (stage === S_LENS) { this._celebrated = false; this._rowAt = {}; }
    this._shown = this._resting();
    if (stage === S_CELL) this._seedPastThreshold();
  }

  /**
   * Beat 4 has to read correctly when it is the first beat the scene ever
   * sees, so it arrives with one cell already past threshold: the still-water
   * run, finished, and the record of all three flows already filled.
   */
  _seedPastThreshold() {
    const col = this._col;
    col.hour = HOURS;
    col.signal = 112;
    col.peak = 112;
    col.crossed = true;
    col.crossHour = 3.3;
    col.slime = 1;
    col.running = false;
    col.done = true;
    col.log = [
      { flow: 'fast', peak: 11, crossed: false, crossHour: -1, slimeUm: 0 },
      { flow: 'slow', peak: 49, crossed: true, crossHour: 5.2, slimeUm: 320 },
      { flow: 'none', peak: 112, crossed: true, crossHour: 3.3, slimeUm: SLIME_UM },
    ];
    this._shown = { cells: CELLS_MAX, signal: 112, crossed: 'yes', slime: SLIME_UM };
    this._holdT = 0;
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_CELL) return id !== 'lens';
    return id === 'lens';
  }

  isControlDisabled() { return this._col.running; }

  getControlValue(id) { return id === 'flow' ? this._col.flow : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'flow') {
      this._col.reset(value);
      this._doneAt = -1;
      this._settle = 0;
    } else if (id === 'run') {
      this._col.start();
      this._doneAt = -1;
      this._settle = 0;
    } else if (id === 'lens') {
      this._lens = true;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_CELL || this._col.running) return;
    if (p.x >= TANK.x && p.x <= TANK.x + TANK.w && p.y >= TANK.y && p.y <= SLAB_BOTTOM) {
      this._lens = true;
      this.requestUiUpdate?.();
    }
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    const ev = this._col.step(d);
    if (this._col.running && (this._holdT += d) > HOLD_S) this._hold();
    if (this._settle > 0) this._settle = Math.max(0, this._settle - d);
    if (ev === 'done' && this._doneAt < 0) {
      this._doneAt = this.clock;
      this._settle = SETTLE_S;
      this._rowAt[this._col.flow] = this.clock;
      this._hold();
      if (this._col.logged >= 3 && !this._celebrated) {
        this._celebrated = true;
        this.celebrate(TANK.x + TANK.w / 2, TANK.y + TANK.h / 2, 30);
      }
    }
  }

  /** Re-read the live numbers on a hold, so no readout text changes per frame. */
  _hold() {
    const col = this._col;
    this._shown = {
      cells: Math.round(col.cells),
      signal: Math.round(col.signal),
      crossed: col.crossed ? 'yes' : 'no',
      slime: col.slimeUm,
    };
    this._holdT = 0;
  }

  /** The held values for a model that has not been run yet. */
  _resting() {
    const col = this._col;
    return {
      cells: Math.round(col.cells),
      signal: Math.round(col.signal),
      crossed: col.crossed ? 'yes' : 'no',
      slime: col.slimeUm,
    };
  }

  busy() { return this._col.running || this._settle > 0; }

  // -- paint ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_CELL) {
      if (this._lens) this._drawLens(ctx, c, t);
      else { this._drawBench(ctx, c, t); this._drawCellCard(ctx, c, t); }
    } else {
      this._drawBench(ctx, c, t);
      this._drawReadouts(ctx, c);
      this._drawSwitchCard(ctx, c, t);
      this._drawLog(ctx, c);
      if (this.stage === S_LENS) return;     // the Lens card covers the bench
    }
    this._drawChips(ctx, c, t);
  }

  _drawBench(ctx, c, t) {
    const col = this._col;
    drawBench(ctx, c, { box: TANK });
    drawHaze(ctx, c, TANK, col.signal, col.arrowPx, t);
    drawFlow(ctx, c, TANK, col.arrowPx, t);
    const ty = drawThreshold(ctx, c, TANK);
    drawColony(ctx, c, TANK, { cells: col.cells, crossed: col.crossed, t });
    drawSlime(ctx, c, TANK, col.slime, t);
    // the two tags the slide names: the flow, and where the switch flips
    pill(ctx, c, col.stuck ? 'signal will not move' : FLOW[col.flow].label,
      TANK.x + TANK.w / 2, WATERLINE + 18, { bg: col.stuck ? c.warning : c.accent, size: 15 });
    const tp = pill(ctx, c, `threshold ${THRESH}`, TANK.x + TANK.w - 6, ty - 16, { bg: c.accent, size: 14, align: 'right' });
    leader(ctx, tp.x0, ty - 16, TANK.x + TANK.w - 30, ty, c.accent, 0.9);
  }

  _drawReadouts(ctx, c) {
    const col = this._col;
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    cardTitle(ctx, c, READ.x + 16, READ.y + 16, 'the surface');
    const rows = [
      ['cells on it', String(this._shown.cells), c.label],
      ['signal, units', String(this._shown.signal), this._shown.signal >= THRESH ? c.good : c.label],
      ['threshold crossed', this._shown.crossed, this._shown.crossed === 'yes' ? c.good : c.label],
      ['slime, um', String(this._shown.slime), this._shown.slime > 0 ? c.broth : c.label],
    ];
    rows.forEach((r, i) => {
      const y = READ.rowY + i * READ.rowH;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r[0], READ.x + 16, y);
      ctx.fillStyle = r[2];
      ctx.font = font(c, 800, 24, true);
      ctx.textAlign = 'right';
      ctx.fillText(r[1], READ.x + READ.w - 16, y);
    });
    // the signal as a bar against the threshold, so the crossing is visible
    const bx = READ.x + 16, by = READ.y + READ.h - 22, bw = READ.w - 32, bh = 12;
    rr(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8);
    ctx.fill();
    const frac = Math.max(0, Math.min(1, this._shown.signal / (THRESH * 1.6)));
    if (frac > 0.01) {
      rr(ctx, bx, by, Math.max(8, bw * frac), bh, 6);
      ctx.fillStyle = this._shown.signal >= THRESH ? c.good : c.s5;
      ctx.fill();
    }
    const mx = bx + bw * (1 / 1.6);
    ctx.beginPath();
    ctx.moveTo(mx - 6, by - 1);
    ctx.lineTo(mx + 6, by - 1);
    ctx.lineTo(mx, by + 7);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
    pill(ctx, c, 'threshold', mx, by - 16, { bg: c.accent, size: 14 });
  }

  /**
   * The switch card under the readouts: what the signal is doing to the
   * colony right now, which is the part the slide's last beat names.
   */
  _drawSwitchCard(ctx, c, t) {
    const col = this._col;
    const on = col.crossed;
    drawCard(ctx, c, SIDE_LOW.x, SIDE_LOW.y, SIDE_LOW.w, SIDE_LOW.h);
    cardTitle(ctx, c, SIDE_LOW.x + 16, SIDE_LOW.y + 16, 'inside every cell');
    drawSwitch(ctx, c, SIDE_LOW.x + 16, SIDE_LOW.y + 38, on);
    // a small cell with the coat, or a bare one
    const cx = SIDE_LOW.x + 106, cy = SIDE_LOW.y + 66;
    if (on) {
      drawCellBig(ctx, c, cx, cy, 20, t);
    } else {
      drawCell(ctx, c, cx, cy, 15, { t, ph: 1.2, mood: 'flat' });
    }
    // the incoming signal motes
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.42;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s5, 0.35 + 0.5 * Math.min(1, this._shown.signal / THRESH));
      ctx.fill();
    }
    const tag = on ? 'making a coat' : 'signal too low';
    pill(ctx, c, tag, SIDE_LOW.x + SIDE_LOW.w / 2, SIDE_LOW.y + 122, {
      bg: on ? c.good : c.labelMuted, size: 15,
    });
    pill(ctx, c, on ? 'sugars and proteins' : 'switch stays off', SIDE_LOW.x + SIDE_LOW.w / 2, SIDE_LOW.y + 154, {
      bg: c.raised, ink: c.label, size: 14,
    });
  }

  _drawLog(ctx, c) {
    const col = this._col;
    drawCard(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h);
    cardTitle(ctx, c, LOG.x + 16, LOG.y + 16, 'the three flows');
    FLOW_ORDER.forEach((f, i) => {
      const y = LOG.y + 50 + i * 28;
      const row = col.log.find((r) => r.flow === f);
      const mine = !row && col.running && col.flow === f;
      let o;
      if (mine) o = { title: f, bg: c.accent, text: 'running', tone: c.warning };
      else if (row) {
        // a finished row pops in once, when its own run ended, and then stays
        const q = popAt(this.clock - (this._rowAt[f] ?? -9), 0.05);
        o = {
          title: f,
          bg: c.labelMuted,
          text: row.crossed ? `${row.peak} \u00b7 crossed` : `${row.peak} \u00b7 no`,
          tone: row.crossed ? c.good : c.labelMuted,
          alpha: q ? q.alpha : 1,
          scale: q ? q.scale : 1,
        };
      } else o = { title: f, bg: c.labelMuted, text: 'not run yet', tone: c.raised };
      const a = pill(ctx, c, o.title, LOG.x + 14, y, { bg: o.bg, size: 14, align: 'left' });
      pill(ctx, c, o.text, LOG.x + LOG.w - 14, y, {
        bg: o.tone, ink: o.tone === c.raised ? c.label : undefined, size: 14, align: 'right',
        alpha: o.alpha, scale: o.scale,
      });
      return a;
    });
  }

  /** Beat 4 before the Lens is opened: the cell it should be aimed at. */
  _drawCellCard(ctx, c, t) {
    const q = popAt(this.age, 0.3);
    if (!q) return;
    // a ring on one cell of the mat, pulsing, so the target is unmistakable
    const p = 1 + 0.06 * Math.sin(t * 4);
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(TARGET.x, TARGET.y, 15 * p, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // where the Lens will land, so the empty half of the canvas reads as
    // "aim here" rather than "nothing here"
    ctx.save();
    ctx.globalAlpha *= 0.5 * q.alpha;
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(LENS_C.x, LENS_C.y, LENS_C.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'the Lens opens here', LENS_C.x, LENS_C.y, { bg: c.raised, ink: c.label, size: 14, ...q });
    drawCard(ctx, c, GENES_C.x, GENES_C.y, GENES_C.w, GENES_C.h);
    cardTitle(ctx, c, GENES_C.x + 16, GENES_C.y + 16, 'past threshold');
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    rr(ctx, GENES_C.x + 14, GENES_C.y + 34, GENES_C.w - 28, 74, 9);
    ctx.fillStyle = mix(c.bgSurface, c.good, 0.18);
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 18);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`signal ${this._shown.signal} of ${THRESH}`, GENES_C.x + 28, GENES_C.y + 54);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(`switched on at ${this._col.crossHour.toFixed(1)} h`, GENES_C.x + 28, GENES_C.y + 80);
    ctx.restore();
    pill(ctx, c, 'open the Lens on a cell', GENES_C.x + GENES_C.w / 2, GENES_C.y + 134, {
      bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) * q.alpha,
    });
    pill(ctx, c, 'then read the genes', GENES_C.x + GENES_C.w / 2, GENES_C.y + 168, { bg: c.labelMuted, size: 14, ...q });
  }

  /**
   * Beat 4 with the Lens open: one cell of the mat, magnified a thousand
   * times, with the switch and the genes the slide names.
   */
  _drawLens(ctx, c, t) {
    const col = this._col;
    // the mat stays on screen behind, dimmed, so the magnified cell has a parent
    ctx.save();
    ctx.globalAlpha *= 0.4;
    drawBench(ctx, c, { box: TANK });
    drawHaze(ctx, c, TANK, col.signal, col.arrowPx, t);
    drawColony(ctx, c, TANK, { cells: col.cells, crossed: col.crossed, t });
    drawSlime(ctx, c, TANK, col.slime, t);
    ctx.restore();
    // the Lens: a magnifier resting on the mat, handle out to the right
    drawLens(ctx, c, LENS_C.x, LENS_C.y, LENS_C.r);
    const q = popAt(this.age, 0.15);
    if (!q) return;
    const cx = LENS_C.x;
    const cy = LENS_C.y - 12;
    // the signal pressing in from outside the cell
    for (let i = 0; i < 8; i++) {
      const a = -1.15 + i * 0.33;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (LENS_C.r - 14), cy + Math.sin(a) * (LENS_C.r - 14), 4.5 + (i % 3) * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s5, 0.75);
      ctx.fill();
    }
    drawCellBig(ctx, c, cx, cy, 25, t);
    const sw = popAt(this.age, 0.6);
    if (sw) drawSwitch(ctx, c, cx - 27, cy + 30, true);
    pill(ctx, c, 'one cell \u00b7 1000\u00d7', cx, LENS_C.y + LENS_C.r + 18, { bg: c.labelMuted, size: 14, ...q });
    // the genes it switched on, in the slide's own words
    drawCard(ctx, c, GENES_C.x, GENES_C.y, GENES_C.w, GENES_C.h);
    cardTitle(ctx, c, GENES_C.x + 16, GENES_C.y + 16, 'genes switched on');
    GENES.forEach((g, i) => {
      const gq = popAt(this.age, 0.9 + i * 0.22);
      if (gq) pill(ctx, c, g.label, GENES_C.x + GENES_C.w / 2, GENES_C.y + 58 + i * 42, { bg: c.good, size: 15, ...gq });
    });
    // the same cell below the threshold, for the comparison the slide asks for
    const cq = popAt(this.age, 1.8);
    if (!cq) return;
    drawCard(ctx, c, BELOW_C.x, BELOW_C.y, BELOW_C.w, BELOW_C.h);
    cardTitle(ctx, c, BELOW_C.x + 16, BELOW_C.y + 16, 'the same cell, below');
    drawCell(ctx, c, BELOW_C.x + 42, BELOW_C.y + 70, 19, { t, ph: 2.1, mood: 'flat' });
    drawSwitch(ctx, c, BELOW_C.x + 78, BELOW_C.y + 57, false);
    GENES.slice(0, 2).forEach((g, i) => {
      pill(ctx, c, g.label, BELOW_C.x + BELOW_C.w / 2, BELOW_C.y + 122 + i * 30, {
        bg: c.raised, ink: c.labelMuted, size: 14, ...cq,
      });
    });
    pill(ctx, c, 'genes off \u00b7 no coat', BELOW_C.x + BELOW_C.w / 2, BELOW_C.y + 196, {
      bg: c.labelMuted, size: 15, ...cq,
    });
  }

  _drawChips(ctx, c, t) {
    const col = this._col;
    if (this.stage === S_CELL) return;
    if (col.running) {
      pill(ctx, c, `hour ${col.hour.toFixed(1)} of ${HOURS}`, TANK.x + TANK.w / 2, CHIP_Y, { bg: c.accent, size: 15 });
      return;
    }
    if (this._doneAt >= 0) {
      const row = col.log[col.log.length - 1];
      const q = popAt(this.clock - this._doneAt, 0.15);
      if (q && row) {
        pill(ctx, c, row.crossed ? `${row.flow}: crossed at ${row.crossHour.toFixed(1)} h` : `${row.flow}: never crossed`,
          TANK.x + TANK.w / 2, CHIP_Y, { bg: row.crossed ? c.good : c.labelMuted, size: 15, ...q });
        if (col.logged >= 3) {
          pill(ctx, c, 'the flow decides it', TANK.x + TANK.w / 2, CHIP_Y + 30, { bg: c.accent, size: 15, ...q });
        }
        return;
      }
    }
    if (this.stage < S_STILL) {
      const q = popAt(this.age, 0.3);
      if (q) {
        pill(ctx, c, `${FLOW_ORDER[this.stage - 1]} flow, then run`, TANK.x + TANK.w / 2, CHIP_Y, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q,
        });
      }
    }
  }
}
