/**
 * GeneCircuitScene-logic (preset: logic) - blk-l06-06-03-s02 (observe). Run a
 * day in the broth with the repressor alone, then place the helper and run the
 * same day again, then feed the cell a day of meals and try to grow it big
 * without wasting a coin.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - yesterday's operon plus a second protein from the bin; the
 *              messenger that rises when glucose is scarce; a day in 12 s.
 *   1 Alone  - repressor alone on both sugars. Run the day, read the cutters
 *              made and the coins wasted.
 *   2 Helper - place the helper, run both sugars, run milk sugar only: the
 *              same cell, the same day, and the waste collapses.
 *   3 Meals  - four plates, six hours each, on a clock. Keep growth high and
 *              waste low; every day is written down.
 *
 * Canvas: two proteins gripping and letting go on the tape, a copyist writing
 * a message at the rate they allow, cutters piling up inside a growing cell
 * and sugars drifting in the broth are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, mix, alpha, font, rr } from '../shared/StoryKit.js';
import {
  Day, PLATE_KINDS, plate, LA, DOT, GLU_PLATE, BAR_CELL, BAR_WASTE,
  drawBrothPanel, drawBacterium, drawOperon, drawDish, drawProt, drawCamp, drawSugar, rateChip,
  caption, levelBar,
} from './GeneCircuitKit.js';

const S_LENS = 0, S_ALONE = 1, S_HELPER = 2, S_MEALS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ALONE, dwellMs: null }],
  [{ idx: S_HELPER, dwellMs: null }],
  [{ idx: S_MEALS, dwellMs: null }],
];

const PLATE_LABEL = { both: 'both sugars', glu: 'glucose', lac: 'milk sugar', none: 'nothing' };
const CUT_CAP = 5;
const CUT_EVERY = 3;                 // enzyme units between two cutters on screen

export class GeneCircuitSceneLogic extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A day in the broth, read off a cell and a copy of its gene. With the repressor alone on a diet of both sugars '
    + 'the cell makes 18 cutters and wastes 2.3 coins on cutters with nothing to cut. Place the helper and the same '
    + 'day makes 25 cutters and wastes less than half a coin, and the cell grows from 27 to 40. On four meals, any '
    + 'day that never puts both sugars on a plate wastes nothing at all.';

  static CONTROLS = [
    { type: 'button', id: 'place', label: 'Place the helper' },
    { type: 'select', id: 'diet', label: 'Broth:', options: PLATE_KINDS.map((k) => ({ value: k, label: PLATE_LABEL[k] })) },
    { type: 'button', id: 'run', label: 'Run the day' },
  ];

  constructor(container, config) {
    super(container, config);
    this._day = new Day({ meals: ['both'], helper: false });
    this._log = [];
    this._plan = ['both', 'glu', 'lac', 'lac'];
    this._diet = 'both';
    this._placed = false;
    this._copyU = 0;
    this._cutters = [];
    this._nextCut = CUT_EVERY;
    this._verdict = null;
    this._verdictAt = 0;
    this._found = -1;
    this._ran = false;
    this._shown = { clock: '', t: -9 };
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._copyU = 0;
    this._cutters = [];
    this._nextCut = CUT_EVERY;
    this._verdict = null;
    this._ran = false;
    this._shown = { clock: '', t: -9 };
    if (stage === S_LENS) {
      this._placed = false;
      this._log = [];
      this._day = new Day({ meals: ['both'], helper: false });
    } else if (stage === S_MEALS) {
      this._placed = true;
      this._log = [];
      this._day = new Day({ meals: this._plan, helper: true });
    } else {
      // Alone and Helper are one comparison, told across two beats: the record
      // card has to hold the repressor-alone row while the helper is placed, so
      // it is not cleared between them.
      this._placed = false;
      this._diet = 'both';
      this._day = new Day({ meals: ['both'], helper: false });
    }
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_MEALS) return id !== 'run';
    if (id === 'place') return this._placed;
    if (id === 'diet') return this.stage === S_ALONE;
    return false;
  }

  isControlDisabled() { return this._day.busy; }

  getControlValue(id) { return id === 'diet' ? this._diet : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'place') {
      this._placed = true;
      this._day = new Day({ meals: [this._diet], helper: true });
    } else if (id === 'diet') {
      this._diet = PLATE_KINDS.includes(value) ? value : this._diet;
      this._day = new Day({ meals: [this._diet], helper: this._placed });
    } else if (id === 'run') {
      this._startDay();
    }
    this.requestUiUpdate?.();
  }

  _startDay() {
    this._day = this.stage === S_MEALS
      ? new Day({ meals: this._plan, helper: true })
      : new Day({ meals: [this._diet], helper: this._placed });
    this._day.run();
    this._copyU = 0;
    this._cutters = [];
    this._nextCut = CUT_EVERY;
    this._verdict = null;
    this._ran = true;
  }

  // -- canvas -------------------------------------------------------------------

  pointerUp(p) {
    if (this._day.busy) return;
    if (this.stage === S_HELPER && !this._placed && this._inBin(p)) {
      this.onControlChange('place', true);
      return;
    }
    if (this.stage !== S_MEALS) return;
    const i = this._plateAt(p);
    if (i < 0) return;
    const k = PLATE_KINDS.indexOf(this._plan[i]);
    this._plan[i] = PLATE_KINDS[(k + 1) % PLATE_KINDS.length];
    this._day = new Day({ meals: this._plan, helper: true });   // the new plan, not yet run
    this._copyU = 0;
    this._cutters = [];
    this._verdict = null;
    this._ran = false;
    this.requestUiUpdate?.();
  }

  _plateAt(p) {
    const r = LA.plateRow;
    for (let i = 0; i < r.n; i++) {
      const x = r.x + i * (r.w + r.gap);
      if (p.x >= x - 6 && p.x <= x + r.w + 6 && p.y >= r.y - 8 && p.y <= r.y + r.h + 8) return i;
    }
    return -1;
  }

  _inBin(p) { return Math.hypot(p.x - 614, p.y - 224) < 40; }

  // -- the frame ----------------------------------------------------------------

  update(d) {
    const day = this._day;
    const events = day.step(d);
    if (day.busy) {
      this._copyU = Math.min(1, this._copyU + d * Math.max(0, day.rate) * 0.1);
      while (day.made >= this._nextCut && this._cutters.length < CUT_CAP) {
        this._cutters.push({ born: this.clock, work: 0 });
        this._nextCut += CUT_EVERY;
      }
      if (day.rate > 0.4) for (const k of this._cutters) k.work = 1;
    }
    if (events.includes('broke')) this._setVerdict(false, 'out of coins');
    if (events.includes('done')) this._finishDay();
  }

  _setVerdict(ok, text) {
    this._verdict = { ok, text };
    this._verdictAt = this.clock;
    this.requestUiUpdate?.();
  }

  _finishDay() {
    const day = this._day;
    const tag = this.stage === S_MEALS
      ? this._plan.map((k) => plate(k).short).join(DOT)
      : `${plate(this._diet).short}${DOT}${this._placed ? 'helper' : 'alone'}`;
    this._log.push({ tag, run: { cell: day.cell, waste: day.waste, made: day.made, broke: day.broke } });
    const okGrowth = day.cell >= LA.wantGrowth;
    const okWaste = day.waste <= LA.wantWaste;
    if (okGrowth && okWaste) {
      this._setVerdict(true, 'nothing wasted');
      if (this.stage === S_MEALS && this._found < 0) {
        this._found = this.clock;
        this.celebrate(LA.cellDay.x, LA.cellDay.y - 30, 30);
      }
    } else this._setVerdict(false, okWaste ? 'growth short' : 'waste over the line');
  }

  busy() { return this._day.busy; }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawProt(g, c, x, y + 6, 0.6, 0, { col: c.s6, bound: 0.8, token2: 'camp' }), text: 'yesterday\'s operon', sub: 'plus a second protein' },
      { icon: (g, x, y) => drawCamp(g, c, x, y, 11, 0), text: 'the messenger rises', sub: 'when glucose is scarce' },
      { icon: (g, x, y, tt) => { g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(tt * 6) * 9, y + Math.sin(tt * 6) * 9); g.stroke(); }, text: 'a day in 12 s', sub: 'the diet changes on a clock' },
    ];
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, LA.shelf);
    const day = this._day;
    const helper = this._placed;
    const glucoseHere = day.glu > 0;
    const st = {
      lac: day.lacHere, glu: glucoseHere, camp: helper ? day.camp : 0, helper,
      rate: day.rate, repOn: !day.lacHere, crpOn: helper && day.camp > 0.5,
      copyU: this._copyU, labels: true, binned: !helper && this.stage !== S_MEALS,
      pop: !helper && this.stage !== S_MEALS ? popAt(this.age, 0.5) : null,
    };
    drawOperon(ctx, c, LA.operon, st, t);
    this._drawBroth(ctx, c, t, day, helper);
    if (this.stage === S_LENS) return;
    this._drawHeader(ctx, c, t, day, glucoseHere);
    this._drawReadouts(ctx, c, day);
    this._drawLog(ctx, c);
    if (this.stage === S_MEALS) this._drawPlates(ctx, c, t, day);
  }

  // -- the broth and the cell ---------------------------------------------------

  _drawBroth(ctx, c, t, day, helper) {
    drawBrothPanel(ctx, c, LA.broth, t);
    const box = this.stage === S_MEALS ? LA.cellDay : LA.cell;
    const kind = this.stage === S_MEALS ? this._plan[day.meal] : this._diet;
    const p = plate(kind, day.mealHours);
    const fg = Math.min(1, day.glu / GLU_PLATE);
    const fl = Math.min(1, day.lac / Math.max(1, p.lacU));
    const sx = box.rx + 24, sy = box.ry * 0.62;
    if (p.glu && fg > 0.02) {
      for (let i = 0; i < 4; i++) {
        const a = t * 0.5 + i * 1.6;
        drawSugar(ctx, c, box.x - sx + Math.cos(a) * 14, box.y - 4 + Math.sin(a * 1.3) * sy, 9, 'glu', t, { alpha: 0.25 + 0.6 * fg });
      }
    }
    if (p.lac && fl > 0.02) {
      for (let i = 0; i < 4; i++) {
        const a = -t * 0.45 + i * 1.6;
        drawSugar(ctx, c, box.x + sx + Math.cos(a) * 14, box.y - 4 + Math.sin(a * 1.3) * sy, 9, 'lac', t, { alpha: 0.25 + 0.6 * fl });
      }
    }
    drawBacterium(ctx, c, box.x, box.y, box.rx, box.ry, t, {
      grow: Math.max(0, day.cell / BAR_CELL),
      mood: day.broke ? 'bad' : day.cell >= LA.wantGrowth ? 'good' : 'flat',
      cutters: this._cutters, coins: day.coins, face: true,
    });
  }

  // -- the cards on the right ---------------------------------------------------

  _drawHeader(ctx, c, t, day, glucoseHere) {
    pill(ctx, c, this._clockText(day), 24, LA.head, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left' });
    pill(ctx, c, day.lacHere ? (glucoseHere ? 'milk sugar here' : 'glucose gone') : 'no milk sugar',
      656, LA.head, { bg: glucoseHere ? c.warning : c.good, size: 14, align: 'right' });
    if (this.stage !== S_MEALS) rateChip(ctx, c, day.rate, 340, 224, { size: 14 });
    this._drawHint(ctx, c, t);
  }

  _drawHint(ctx, c, t) {
    if (this._day.busy) return;
    if (this._verdict) {
      const q = popAt(this.clock - this._verdictAt, 0);
      pill(ctx, c, this._verdict.text, 340, LA.head, { bg: this._verdict.ok ? c.good : c.bad, size: 15, ...(q || {}) });
      return;
    }
    if (this.stage === S_HELPER && !this._placed) {
      pill(ctx, c, 'place the helper', 340, LA.head, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (!this._ran) {
      pill(ctx, c, this.stage === S_MEALS ? 'tap a plate, then run' : 'run the day', 340, LA.head,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawReadouts(ctx, c, day) {
    const L = LA.read;
    const x0 = L.x + 16, x1 = L.x + L.w - 16, bw = x1 - x0;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    const rows = [
      { label: 'growth', n: Math.round(day.cell), u: day.cell / BAR_CELL, want: LA.wantGrowth / BAR_CELL, col: c.good },
      { label: 'cutters made', n: Math.round(day.made), u: day.made / 26, col: c.s1 },
      { label: 'coins wasted', n: day.waste.toFixed(1), u: day.waste / BAR_WASTE, want: LA.wantWaste / BAR_WASTE, col: c.bad },
    ];
    rows.forEach((row, i) => {
      const y = L.y + 30 + i * 30;
      caption(ctx, c, row.label, x0, y, 14);
      ctx.save();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 20, true);
      ctx.fillText(String(row.n), x1, y);
      ctx.restore();
      levelBar(ctx, c, x0, y + 9, bw, 9, row.u, row.col, { want: row.want });
    });
  }

  _drawLog(ctx, c) {
    const L = LA.log;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    caption(ctx, c, this.stage === S_MEALS ? 'your days' : 'your record', L.x + 16, L.y + 18, 14);
    const show = this._log.slice(-3);
    if (!show.length) {
      caption(ctx, c, 'nothing run yet', L.x + 16, L.y + 44, 14);
      return;
    }
    show.forEach((line, i) => {
      const y = L.y + 42 + i * 20;
      caption(ctx, c, line.tag, L.x + 16, y, 14, c.labelMuted);
      if (line.run) {
        const s = `g ${Math.round(line.run.cell)} ${DOT} w ${line.run.waste.toFixed(1)}${line.run.broke ? ` ${DOT} broke` : ''}`;
        ctx.save();
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 15);
        ctx.fillText(s, L.x + L.w - 16, y);
        ctx.restore();
      }
    });
  }

  _drawPlates(ctx, c, t, day) {
    const r = LA.plateRow;
    for (let i = 0; i < r.n; i++) {
      const x = r.x + i * (r.w + r.gap);
      const live = i === day.meal;
      if (live) {
        ctx.save();
        rr(ctx, x - 6, r.y - 6, r.w + 12, r.h + 12, 13);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.32);
        ctx.fill();
        ctx.restore();
      }
      drawDish(ctx, c, x, r.y, r.w, r.h, this._plan[i], t);
      pill(ctx, c, plate(this._plan[i]).short, x + r.w / 2, r.y + r.h + 15,
        { bg: live ? c.accent : c.labelMuted, size: 14 });
    }
  }

  /** The clock chip, re-read twice a second so a run never rewrites itself. */
  _clockText(day) {
    if (this.clock - this._shown.t > 0.5) {
      this._shown.t = this.clock;
      this._shown.clock = day.clockChip;
    }
    return this._shown.clock;
  }
}
