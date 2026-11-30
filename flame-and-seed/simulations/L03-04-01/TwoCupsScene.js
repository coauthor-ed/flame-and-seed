/**
 * TwoCupsScene - blk-l03-04-01-s03 (observe). Two steel cups on two identical
 * burner flames. Run water against oil, then sand, then alcohol, then halve the
 * water and double the flame, and the record card keeps what ten degrees cost
 * each time.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens card - real-sized cups and flame, the cut-away Crowd from II.4, and
 *                 the honest note that the energy going in is a counter, not a
 *                 thing the flame carries.
 *   1 Water and oil - the run the slide asks for plays once by itself: both
 *                     thermometers climb, the two cut-aways jiggle at their own
 *                     rates, and the record takes its first two numbers.
 *   2 Swap it     - the same two cups with a new substance in the right one. The
 *                   learner picks it and runs again.
 *   3 Vary it     - halve the water, then double the flame. Every run adds a row
 *                   to the record; the water row is the one that lands.
 *
 * Canvas: flames, rising columns and two jiggling Crowds are all continuous
 * motion. Labels are chips only; the numbers the slide asks about are on the
 * record card, which is the only place a number is allowed to sit still.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, drawShelf, drawWall, font, alpha, mix, rr } from '../shared/StoryKit.js';
import {
  CUP_G, FLUIDS, LAY, RECORD, TwoCups, Cutaway, recKey, tenDegKJ, kj, fluidCol,
  drawCup, drawBurner, drawHeatArrows, drawThermo, drawCutaway, drawBar, drawMark,
} from './TwoCupsKit.js';

const S_LENS = 0, S_WO = 1, S_SWAP = 2, S_VARY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WO, dwellMs: null }],
  [{ idx: S_SWAP, dwellMs: null }],
  [{ idx: S_VARY, dwellMs: null }],
];

const AMOUNTS = [{ value: '100', label: '100 g' }, { value: '50', label: '50 g' }];
const FLAMES = [{ value: '1', label: 'small' }, { value: '2', label: 'double' }];
/** This scene's thermometers print to 250, because a double flame on sand is a
 *  legitimate 225 and a column pinned at the top of the scale would lie. */
const SCALE_SAND = 250;

export class TwoCupsScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two steel cups on identical burner flames. The left cup always holds water, the right one the ' +
    'substance you pick. Watch the two thermometers, the cut-away crowds and the energy counter while ' +
    'a run heats both cups with the same energy. The record card keeps the energy each substance needed ' +
    'to warm ten degrees: water 4.2 kilojoules, alcohol 2.4, oil 1.9, sand 0.8, and half the water 2.1.';

  static CONTROLS = [
    { type: 'select', id: 'liquid', label: 'In the right cup:', options: [
      { value: 'oil', label: 'oil' }, { value: 'sand', label: 'sand' },
      { value: 'alcohol', label: 'alcohol' }, { value: 'water', label: 'water' },
    ] },
    { type: 'select', id: 'amount', label: 'Water in the left cup:', options: AMOUNTS },
    { type: 'select', id: 'flame', label: 'Flame on both:', options: FLAMES },
    { type: 'button', id: 'run', label: 'Run 2 minutes' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cups = new TwoCups();
    this._leftCut = new Cutaway({ x0: LAY.slots[0].cutX0, y0: LAY.cutTop, x1: LAY.slots[0].cutX1, y1: LAY.cutBot, seed: 11 });
    this._rightCut = new Cutaway({ x0: LAY.slots[1].cutX0, y0: LAY.cutTop, x1: LAY.slots[1].cutX1, y1: LAY.cutBot, seed: 29 });
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.moveTo(x - 15, y - 9); g.lineTo(x + 15, y - 9);
        g.lineTo(x + 11, y + 11); g.lineTo(x - 11, y + 11); g.closePath();
        g.fillStyle = mix(c.waste, c.bgSurface, 0.22); g.fill();
      }, text: 'cups and flame: real size' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.arc(x - 13 + i * 13, y + Math.sin(i * 2.1) * 4, 6, 0, Math.PI * 2);
          g.fillStyle = [c.water, c.s2, c.s3][i]; g.fill();
        }
      }, text: 'cut-away: the Crowd', sub: 'jiggle drawn much livelier than life' },
      { icon: (g, x, y) => {
        g.fillStyle = c.bgSurface;
        rr(g, x - 18, y - 8, 36, 16, 5); g.fill();
        g.fillStyle = c.flame;
        rr(g, x - 15, y - 5, 20, 10, 4); g.fill();
      }, text: 'energy going in is a counter', sub: 'a flame carries none' },
    ];
  }

  enter(stage) {
    const cups = this._cups;
    cups.energy = 0; cups.clock = 0; cups.started = false; cups.done = false;
    this._endAge = -1;
    this._auto = -1;
    this._foundOil = false;
    this._foundSand = false;
    this._dirties = new Set();
    if (stage === S_WO) {
      cups.reset('water', 'oil', CUP_G, 1);
      this._rec = new Set();
      this._auto = 1.1;                    // beat 1 runs once by itself, then waits
    } else if (!this._rec) {
      this._rec = new Set();
    }
    // The record card is a tally the learner reads, so a mount that skips beat 1
    // must still show the two rows that beat's fixed run always lands. Credited
    // to S_WO, the beat that owns them, so nothing here runs early.
    if (stage > S_WO) {
      this._rec.add(recKey('water', CUP_G));
      this._rec.add(recKey('oil', CUP_G));
      this._foundOil = true;
    }
    if (stage === S_VARY) { this._dirties = new Set(['left', 'amount', 'flame']); }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._cups.running || this._auto >= 0; }

  getControlValue(id) {
    if (id === 'liquid') return this._cups.right;
    if (id === 'amount') return String(this._cups.grams);
    if (id === 'flame') return String(this._cups.flame);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') this._start();
    else this._rebuild(id, value);
    this.requestUiUpdate?.();
  }

  /** A change to the setup invalidates the last run's reading, but not the record. */
  _rebuild(id, value) {
    const cups = this._cups;
    const left = cups.left, right = cups.right, grams = cups.grams, flame = cups.flame;
    if (id === 'liquid' && FLUIDS[value]) cups.reset(left, value, grams, flame);
    else if (id === 'amount') cups.reset(left, right, Number(value) || CUP_G, flame);
    else if (id === 'flame') cups.reset(left, right, grams, Number(value) || 1);
    this._endAge = -1;
    this._dirties.delete(id);
  }

  _start() {
    this._cups.start();
    this._endAge = -1;
    this.requestUiUpdate?.();
  }

  /** The run landed: keep the two numbers the record asks for. */
  _land() {
    this._endAge = 0;
    this._rec.add(recKey(this._cups.left, this._cups.grams));
    this._rec.add(recKey(this._cups.right, CUP_G));
    this._dirties.clear();
    const hasOil = this._rec.has(recKey('water', CUP_G)) && this._rec.has(recKey('oil', CUP_G));
    if (hasOil && !this._foundOil) { this._foundOil = true; this.celebrate(250, 236); }
    if (hasOil && this._rec.has(recKey('sand', CUP_G))) this._foundSand = true;
    this.requestUiUpdate?.();
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    if (this._auto >= 0) {
      this._auto -= d;
      if (this._auto <= 0) { this._auto = -1; this._start(); }
    }
    if (this._cups.step(d) === 'done') this._land();
    if (this._endAge >= 0) this._endAge += d;
  }

  busy() { return this._auto >= 0 || this._cups.running; }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const cups = this._cups;
    const heat = cups.running;
    drawShelf(ctx, c, 16, 452, LAY.shelfY);
    for (let i = 0; i < 2; i++) {
      const slot = LAY.slots[i];
      const f = i === 0 ? cups.left : cups.right;
      const g = i === 0 ? cups.grams : CUP_G;
      const T = i === 0 ? cups.tL() : cups.tR();
      const scale = i === 0 ? 1 : cups.flame;
      drawBurner(ctx, c, slot.cx, LAY.shelfY - 4, scale, t);
      drawHeatArrows(ctx, c, slot.cx, LAY.shelfY - 16, LAY.cupBot + 2, t + i * 1.7, heat);
      drawCup(ctx, c, { cx: slot.cx, top: LAY.cupTop, bot: LAY.cupBot, w: LAY.cupW, g, f, T, t });
      drawThermo(ctx, c, slot.thermoX, LAY.thermoTop, LAY.thermoBot, T, {
        scale: this.stage !== S_LENS, hi: SCALE_SAND,
      });
      const cut = i === 0 ? this._leftCut : this._rightCut;
      drawCutaway(ctx, c, { x0: slot.cutX0, y0: LAY.cutTop, x1: slot.cutX1, y1: LAY.cutBot }, cut, T, f, t);
      pill(ctx, c, `${FLUIDS[f].label} ${g} g`, slot.cx, 458, { bg: fluidCol(c, f), size: 14 });
      if (this._endAge >= 0) {
        const q = popAt(this._endAge, 0.1 + i * 0.12);
        if (q) pill(ctx, c, `${Math.round(T / 5) * 5} \u00b0C`, slot.thermoX, 60, { bg: c.accent, size: 15, ...q });
      }
    }
    pill(ctx, c, this._phase(), 30, 28, { bg: heat ? c.flame : c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'same flame', 249, 240, { bg: c.s5, size: 14 });
    pill(ctx, c, 'same heat', 249, 272, { bg: c.s5, size: 14 });

    this._counterCard(ctx, c, t);
    this._recordCard(ctx, c);

    if (this.stage === S_LENS) return;
    const hint = this._hint();
    if (hint) pill(ctx, c, hint, 240, LAY.hintY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _phase() {
    if (this._auto >= 0) return 'setting up';
    if (this._cups.running) return 'flame on';
    return this._endAge >= 0 ? 'run finished' : 'ready';
  }

  /** A pulsing prompt for the action this beat's paragraph asks for. */
  _hint() {
    if (this._cups.running || this._auto >= 0) return null;
    if (this._endAge >= 0 && !this._dirties.size) return null;
    if (this.stage === S_WO) return 'press Run 2 minutes';
    if (this.stage === S_SWAP) return 'swap the right cup, then Run';
    if (this.stage === S_VARY) return 'halve the water, then Run';
    return null;
  }

  _counterCard(ctx, c) {
    const b = LAY.counter;
    const cups = this._cups;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'energy in', b.x + 12, b.y + 20, { bg: c.accent, size: 14, align: 'left' });
    drawBar(ctx, c, b.x + 14, b.y + 44, b.w - 28, 14, cups.progress, c.flame);
    if (this._endAge >= 0) {
      const q = popAt(this._endAge, 0.3);
      if (q) {
        pill(ctx, c, `${kj(cups.target)} kJ to both cups`, b.x + b.w / 2, b.y + 82, { bg: c.good, size: 14, ...q });
      }
    } else {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${kj(cups.target)} kJ to both cups`, b.x + b.w / 2, b.y + 82);
    }
  }

  _recordCard(ctx, c) {
    const b = LAY.rec;
    const rec = this._rec;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'energy for +10\u00b0', b.x + 12, b.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('kJ', b.x + b.w - 12, b.y + 46);
    ctx.beginPath();
    ctx.moveTo(b.x + 12, b.y + 58); ctx.lineTo(b.x + b.w - 12, b.y + 58);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.stroke();
    RECORD.forEach((row, i) => {
      const y = b.y + 72 + i * 32;
      const on = rec.has(recKey(row.f, row.g));
      const p = pill(ctx, c, `${FLUIDS[row.f].label} ${row.g} g`, b.x + 12, y, {
        bg: on ? fluidCol(c, row.f) : alpha(c.labelMuted, 0.45), size: 14, align: 'left',
      });
      if (on) {
        ctx.fillStyle = c.label;
        ctx.textAlign = 'right';
        ctx.fillText(`${tenDegKJ(row.f, row.g).toFixed(1)} kJ`, b.x + b.w - 22, y);
        drawMark(ctx, c, b.x + b.w - 10, y, true, 5);
      } else {
        ctx.strokeStyle = alpha(c.labelMuted, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x0 + p.w + 13, y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    if (this._foundOil) {
      const q = popAt(this._endAge >= 0 ? this._endAge : 0, 0.5);
      if (q) pill(ctx, c, `water: 2.2\u00d7 oil`, b.x + b.w / 2, b.y + 268, { bg: c.good, size: 14, ...q });
    }
    if (this._foundSand) {
      const q = popAt(this._endAge >= 0 ? this._endAge : 0, 0.7);
      if (q) pill(ctx, c, `water: 5\u00d7 sand`, b.x + b.w / 2, b.y + 310, { bg: c.good, size: 14, ...q });
    }
    pill(ctx, c, `${this._cups.grams} g left, ${CUP_G} g right`, b.x + b.w / 2, b.y + 348, { bg: c.labelMuted, size: 14 });
  }
}
