/**
 * LamarckScene - blk-l08-05-05-s02 (observe) and blk-l08-05-05-s03 (what-if).
 * One model, two slide roles. On the observe slide it runs the three worlds the
 * Lens names - Weismann's cut mouse tails, the giraffe's stretch, finches on a
 * hard-seed island, a population with no variation - each under the rule its
 * dialled world uses, then puts every world reading beside the real record.
 * On the what-if slide the learner predicts first, turns the dial, and one run
 * puts every result beside what was really measured.
 *
 * Beats (the observe slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - animals drawn simply; 20 generations in about 7 s; the neck climb
 *              is drawn big, both giraffes at one size so the necks compare.
 *   1 Tails  - cut the mouse tails for 20 generations, then let a giraffe stretch
 *              and measure the calf against the generation-0 line.
 *   2 Finch  - the foresight world: when do the big-beak slips arrive? Order one
 *              on the track first, then run the island.
 *   3 Climate- the zero-variation world: 12 identical finches, then a climate shift.
 *   4 Record - every world reading beside what was really measured.
 *
 * Beats (the what-if slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir at Weismann's mice and three predictions to record. Every
 *              control is hidden, so the learner commits before the world moves.
 *   1 run    - the Lamarck-rules dial and one run: the mouse tails, the giraffe,
 *              the finch island, the climate - each row marked against the record.
 *   2 nails  - the result stays and the dial stays live; three takeaway chips pop.
 *
 * Canvas: twenty generations of mice, a stretching neck, a dying island and a
 * shifting climate are all motion, so this is a canvas scene. Labels are chips
 * only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, mix, alpha, darken, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
// The finch is the course's own, from the island lesson that came before this one.
import { drawFinch } from '../L08-05-04/IslandSplitKit.js';
import {
  GENS_OBSERVE, GENS_REAL, TAIL_START, TAIL_ZERO, HARDEN, TRACK, POP, DRY_GENS,
  NECK0, DEG, DOT, ARROW,
  Held, chipOff, panel, drawMouse, drawScissors, drawGiraffe, drawHighTree,
  drawSeedPile, drawGround, drawTape, drawMeter, drawTrack, drawPin, drawMark,
  MouseRun, GiraffeReach, FinchIsland, ClimateRun, RECORD, PREDICTIONS, RIGHT_ANSWER,
  recordSay, trackX,
} from './LamarckKit.js';

const S_LENS = 0, S_TAILS = 1, S_FINCH = 2, S_CLIMATE = 3, S_RECORD = 4;
const S_W_SETUP = 5, S_W_RUN = 6, S_W_NAILS = 7;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TAILS, dwellMs: null }],
  [{ idx: S_FINCH, dwellMs: null }],
  [{ idx: S_CLIMATE, dwellMs: null }],
  [{ idx: S_RECORD, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: S_W_SETUP, dwellMs: null }],
  [{ idx: S_W_RUN, dwellMs: null }],
  [{ idx: S_W_NAILS, dwellMs: null }],
];

// -- the observe bench --------------------------------------------------------
const TAIL_PANEL = { x: 20, y: 62, w: 332, h: 220 };
const BAR_PANEL = { x: 20, y: 296, w: 332, h: 128 };
const GIR_PANEL = { x: 364, y: 62, w: 296, h: 378 };
const GROUND = 396;
const GIR_S = 0.72;
const GIR_REF = GROUND - (50 + 4) * GIR_S - NECK0 * GIR_S;   // the generation-0 head line
const ISLE_PANEL = { x: 20, y: 62, w: 640, h: 180 };
const ISLE_GROUND = 222;
const ISLE_REAL = { x: 20, y: 444, w: 640, h: 58 };
const TRK_PANEL = { x: 20, y: 254, w: 640, h: 140 };
const CLIM_PANEL = { x: 20, y: 62, w: 640, h: 280 };
const CLIM_GROUND = 272;
const CARD = { x: 20, y: 62, w: 640, h: 404 };
const RECORD_ROWS = [134, 200, 266, 332];
const COLS = { tag: 40, world: 284, real: 524 };
const WORLD_NAME = { lamarck: "Lamarck's world", foresight: 'the foresight world', none: 'the zero-variation world' };

// -- the what-if bench --------------------------------------------------------
const RUN_PANEL = { x: 20, y: 62, w: 640, h: 186 };
const RUN_CARD = { x: 20, y: 262, w: 640, h: 232 };
const RUN_ROWS = [322, 358, 394, 430];
const DIAL = { x: 520, y: 150, r: 40 };
const BOARDS = [
  { q: 340, y: 262, oy: 300, ox: [250, 490] },
  { q: 340, y: 344, oy: 382, ox: [250, 500] },
  { q: 340, y: 426, oy: 464, ox: [260, 500] },
];
const BOARD_CARDS = [240, 322, 404];

/** The what-if run, one phase at a time. */
const PH_TAIL = 0, PH_NECK = 1, PH_FINCH = 2, PH_CLIMATE = 3, PH_DONE = 4;
const PHASES = ['mouse tails', 'giraffe neck', 'finch beak', 'no variation'];

export class LamarckScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;   // beat-check reads this one
  static BEAT_MAPS = { 5: BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three worlds tested against the real record. Cut mouse tails for twenty generations: in Lamarck\'s world the ' +
    'pups are tailless by the tenth generation, while Weismann\'s real mice, over five generations and nine ' +
    'hundred and one young, were all born with tails. A giraffe that stretches passes its longer neck to its calves ' +
    'in Lamarck\'s world, and the stretch reaches nothing in the real one. On a hard-seed island the foresight world ' +
    'grows big beaks the moment the seeds harden, and nothing starves for want of one. The real island already ' +
    'carried the deep beaks: the drought did not wait for a slip, it counted the ones that were already there, and ' +
    'within a year the finches were deeper-beaked. A population with no variation is all gone by the third ' +
    'generation when the climate changes, because there is nothing for selection to keep.';

  static CONTROLS = [
    { type: 'select', id: 'rule', label: 'Mouse rule:', options: [
      { value: 'lamarck', label: 'use and disuse inherited' },
      { value: 'real', label: 'nothing inherited' },
    ] },
    { type: 'button', id: 'tails', label: 'Cut the tails' },
    { type: 'button', id: 'stretch', label: 'Stretch for the top leaves' },
    { type: 'select', id: 'foresight', label: 'The island:', options: [
      { value: 'foresight', label: 'the slip waits for the need' },
      { value: 'real', label: 'the deep beaks were already there' },
    ] },
    { type: 'button', id: 'slips', label: 'Run the island' },
    { type: 'select', id: 'variation', label: 'Population:', options: [
      { value: 'none', label: 'no variation' },
      { value: 'some', label: 'with variation' },
    ] },
    { type: 'button', id: 'climate', label: 'Change the climate' },
    { type: 'select', id: 'world', label: 'Read:', options: [
      { value: 'lamarck', label: "Lamarck's world" },
      { value: 'foresight', label: 'the foresight world' },
      { value: 'none', label: 'the zero-variation world' },
    ] },
    { type: 'button', id: 'off', label: "Lamarck's rules: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Lamarck's rules: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the three worlds' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hold = new Held();
    this._tails = new MouseRun('lamarck', GENS_OBSERVE, 0.32);
    this._giraffe = new GiraffeReach('lamarck');
    this._finches = new FinchIsland('foresight');
    this._climate = new ClimateRun('none');
    this._rule = 'lamarck';
    this._foresight = 'foresight';
    this._variation = 'none';
    this._world = 'lamarck';
    this.mode = 'off';
    this._got = { tails: null, neck: null, beak: null, var: null };
    this._dialled = false;
    this._pred = {};
    this._tally = -1;
    this._run = { on: false, phase: PH_TAIL, gap: 0 };
    this._verdictAge = -1;
    this._boardAge = 0;
    this._celebrated = false;
  }

  get _whatIf() { return this.stage >= S_W_SETUP; }
  /** The world the dialled rules give: Lamarck's on, the real record off. */
  get _dialWorld() { return this.mode === 'on' ? 'lamarck' : 'real'; }

  // -- Beats ----------------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_LENS || stage === S_W_SETUP) {
      this._got = { tails: null, neck: null, beak: null, var: null };
      this._tally = -1;
      this._verdictAge = -1;
      this._boardAge = 0;
      this._pred = {};
      this._dialled = false;
      this._celebrated = false;
    }
    if (stage === S_W_RUN || stage === S_W_NAILS) {
      this._run.on = false;
      this._run.phase = PH_TAIL;
      this._run.gap = 0;
    }
    if (stage === S_TAILS) {
      this._tails.reset(this._rule, GENS_OBSERVE);
      this._giraffe.reset(this._rule);
    }
    if (stage === S_FINCH) this._finches.reset(this._foresight);
    if (stage === S_CLIMATE) this._climate.reset(this._variation);
    this.requestUiUpdate?.();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 3, y, 10, 0, Math.PI * 2); g.fillStyle = darken(c.waste, 0.35); g.fill();
        g.beginPath(); g.arc(x - 3, y - 2, 10, 0, Math.PI * 2); g.fillStyle = c.waste; g.fill();
        g.beginPath(); g.arc(x + 4, y - 6, 4, 0, Math.PI * 2); g.fillStyle = c.waste; g.fill();
      }, text: 'mice, giraffes, finches: simple' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 4; i++) {
          rr(g, x - 14 + i * 8, y - 7, 5.5, 14, 2.5);
          g.fillStyle = i < 3 ? c.s1 : mix(c.bgDeep, c.s1, 0.35);
          g.fill();
        }
      }, text: '20 generations in about 7 s' },
      { icon: (g, x, y) => {
        g.strokeStyle = c.s2; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 7, y + 10); g.lineTo(x - 7, y - 4); g.lineTo(x + 7, y - 10); g.stroke();
      }, text: 'the neck climb is drawn big', sub: 'both giraffes at one size' },
    ];
  }

  // -- Controls --------------------------------------------------------------------------------

  isControlHidden(id) {
    const w = this._whatIf;
    if (id === 'rule' || id === 'tails' || id === 'stretch') return w || this.stage !== S_TAILS;
    if (id === 'foresight' || id === 'slips') return w || this.stage !== S_FINCH;
    if (id === 'variation' || id === 'climate') return w || this.stage !== S_CLIMATE;
    if (id === 'world') return w || this.stage !== S_RECORD;
    if (id === 'off' || id === 'on' || id === 'run') return !w || this.stage === S_W_SETUP;
    return true;
  }

  isControlDisabled(id) {
    if (id === 'tails') return this._tails.busy;
    if (id === 'stretch') return this._giraffe.busy || this._giraffe.stretches >= 4;
    if (id === 'slips') return this._finches.busy;
    if (id === 'climate') return this._climate.busy;
    if (id === 'off' || id === 'on') return this._run.on;
    if (id === 'run') return this._run.on || !this._dialled;
    return false;
  }

  getControlValue(id) {
    if (id === 'rule') return this._rule;
    if (id === 'foresight') return this._foresight;
    if (id === 'variation') return this._variation;
    if (id === 'world') return this._world;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'rule') { this._rule = value === 'real' ? 'real' : 'lamarck'; this._resetTails(); }
    else if (id === 'foresight') { this._foresight = value === 'real' ? 'real' : 'foresight'; this._finches.reset(this._foresight); }
    else if (id === 'variation') { this._variation = value === 'some' ? 'some' : 'none'; this._climate.reset(this._variation); }
    else if (id === 'world') this._world = ['lamarck', 'foresight', 'none'].includes(value) ? value : 'lamarck';
    else if (id === 'tails') { this._tails.run(); this._got.tails = null; this._got.neck = null; }
    else if (id === 'stretch') { this._giraffe.stretch(); this._got.neck = null; }
    else if (id === 'slips') { this._finches.run(); this._got.beak = null; }
    else if (id === 'climate') { this._climate.run(); this._got.var = null; }
    else if (id === 'off' || id === 'on') { this.mode = id; this._dialled = true; this._armRun(); }
    else if (id === 'run') this._startRun();
    this.requestUiUpdate?.();
  }

  _resetTails() {
    this._tails.reset(this._rule, GENS_OBSERVE);
    this._giraffe.reset(this._rule);
    this._got.tails = null;
    this._got.neck = null;
  }

  // -- The what-if run --------------------------------------------------------------------------

  _armRun() {
    const w = this._dialWorld;
    this._tails.reset(w, GENS_REAL, 0.25);
    this._giraffe.reset(w);
    this._finches.reset(w === 'lamarck' ? 'foresight' : 'real');
    this._climate.reset('none');
    this._got = { tails: null, neck: null, beak: null, var: null };
    this._run.on = false;
    this._run.phase = PH_TAIL;
    this._run.gap = 0;
    this._verdictAge = -1;
    this._tally = -1;
  }

  _startRun() {
    if (this._run.on) return;
    this._run.on = true;
    this._run.phase = PH_TAIL;
    this._run.gap = 0;
    this._verdictAge = -1;
    this._score();
    this._tails.run();
  }

  _score() {
    let n = 0;
    for (const p of PREDICTIONS) if (this._pred[p.key] === RIGHT_ANSWER[p.key]) n++;
    this._tally = n;
  }

  _stepRun(d) {
    const r = this._run;
    if (!r.on) return;
    // A short gap between phases; the gap's end is what advances the phase.
    if (r.gap > 0) { r.gap -= d; if (r.gap > 0) return; this._nextPhase(); return; }
    if (r.phase === PH_TAIL) {
      if (this._tails.step(d) === 'done') { this._got.tails = this._dialWorld; r.gap = 0.5; }
      return;
    }
    if (r.phase === PH_NECK) {
      if (this._giraffe.step(d) === 'stretch' || this._giraffe.busy) return;
      if (this._giraffe.stretches < 3) { this._giraffe.stretch(); return; }
      this._got.neck = this._dialWorld;
      r.gap = 0.3;
      return;
    }
    if (r.phase === PH_FINCH) {
      if (this._finches.step(d) === 'done') { this._got.beak = this._dialWorld === 'lamarck' ? 'foresight' : 'real'; r.gap = 0.3; }
      return;
    }
    if (r.phase === PH_CLIMATE && this._climate.step(d) === 'done') this._endRun();
  }

  _nextPhase() {
    const r = this._run;
    if (r.phase === PH_TAIL) { r.phase = PH_NECK; this._giraffe.stretch(); }
    else if (r.phase === PH_NECK) { r.phase = PH_FINCH; this._finches.run(); }
    else if (r.phase === PH_FINCH) { r.phase = PH_CLIMATE; this._climate.run(); }
    else if (r.phase === PH_CLIMATE) this._endRun();
  }

  _endRun() {
    this._got.var = 'none';
    this._run.phase = PH_DONE;
    this._run.on = false;
    this._verdictAge = 0;
    this.celebrate(W / 2, 190, 30);
  }

  // -- Pointer ---------------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_W_SETUP) this._tapBoard(p);
    else if (this.stage === S_FINCH) this._tapTrack(p);
  }

  _tapBoard(p) {
    for (let i = 0; i < BOARDS.length; i++) {
      const b = BOARDS[i];
      for (let j = 0; j < 2; j++) {
        if (Math.abs(p.x - b.ox[j]) < 100 && Math.abs(p.y - b.oy) < 20) {
          this._pred[PREDICTIONS[i].key] = PREDICTIONS[i].opts[j].v;
          this._score();
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  _tapTrack(p) {
    if (this._foresight !== 'foresight') return;   // no slip to pre-order in the real world
    if (p.y < TRK_PANEL.y + 46 || p.y > TRK_PANEL.y + 96) return;
    const g = Math.round(((p.x - 60) / 560) * TRACK);
    if (g < 0 || g > TRACK) return;
    this._finches.order = g;
    this.requestUiUpdate?.();
  }

  // -- Frame -----------------------------------------------------------------------------------

  update(d) {
    if (this._run.on) {
      this._stepRun(d);
    } else {
      if (this._tails.step(d) === 'done') this._got.tails = this._whatIf ? this._dialWorld : this._rule;
      this._giraffe.step(d);
      if (!this._giraffe.busy && this._giraffe.stretches && this._got.neck == null && this.stage === S_TAILS) {
        this._got.neck = this._rule;
      }
      if (this._finches.step(d) === 'done' && this._got.beak == null) this._got.beak = this._foresight;
      if (this._climate.step(d) === 'done' && this._got.var == null) this._got.var = this._variation;
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this.stage === S_W_SETUP) this._boardAge += d;
    if (this.stage === S_RECORD && this._allThree() && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(W / 2, 300, 30);
    }
  }

  busy() {
    return this._tails.busy || this._giraffe.busy || this._finches.busy || this._climate.busy || this._run.on;
  }

  _allThree() { return !!(this._got.tails && this._got.neck && this._got.beak && this._got.var); }

  // -- Draw ------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    switch (this.stage) {
      case S_LENS: this._drawBench(ctx, c, t); break;
      case S_TAILS: this._drawTails(ctx, c, t); break;
      case S_FINCH: this._drawFinch(ctx, c, t); break;
      case S_CLIMATE: this._drawClimate(ctx, c, t); break;
      case S_RECORD: this._drawRecord(ctx, c, t); break;
      case S_W_SETUP: this._drawSetup(ctx, c, t); break;
      case S_W_RUN: this._drawRunStrip(ctx, c, t); this._drawRunRecord(ctx, c, t); break;
      default: this._drawNails(ctx, c, t); break;
    }
  }

  // -- Beat 0: the bench behind the Lens --------------------------------------------------------

  _drawBench(ctx, c, t) {
    // A low, unlabelled bench: the open Lens card covers the middle of the wall,
    // and the animals below it need no chips, which also keeps the what-if setup
    // beat (the same first stage id) free of text in the same places.
    drawShelf(ctx, c, 30, 650, 500);
    drawMouse(ctx, c, { x: 110, y: 484, s: 0.7, tail: 1, t, col: c.waste });
    drawGiraffe(ctx, c, { x: 300, y: 500, s: 0.32, neck: NECK0, t });
    for (let i = 0; i < 3; i++) {
      drawFinch(ctx, c, 520 + i * 50, 490, 0.8, i === 1 ? 12 : 7, c.s5, t);
    }
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, `three worlds ${DOT} three rule sets`, W / 2, 92, { bg: c.accent, size: 17, ...p });
  }

  // -- Beat 1: the mouse tails and the giraffe --------------------------------------------------

  _drawTails(ctx, c, t) {
    const lam = this._rule === 'lamarck';
    pill(ctx, c, lam ? "Lamarck's world" : 'the real world', 20, 34, { bg: lam ? c.s4 : c.good, size: 15, align: 'left' });
    this._drawTailPanel(ctx, c, t, lam);
    this._drawTailBars(ctx, c, t, lam);
    this._drawGiraffePanel(ctx, c, t, lam);
  }

  _drawTailPanel(ctx, c, t, lam) {
    const r = this._tails;
    panel(ctx, c, TAIL_PANEL.x, TAIL_PANEL.y, TAIL_PANEL.w, TAIL_PANEL.h, null, c.s4);
    pill(ctx, c, 'cut the tails', TAIL_PANEL.x + 16, TAIL_PANEL.y + 22, { bg: c.s4, size: 14, align: 'left' });
    const gen = this._hold.get('tgen', r.gen, this.clock);
    pill(ctx, c, `gen ${gen} of ${GENS_OBSERVE}`, TAIL_PANEL.x + TAIL_PANEL.w - 16, TAIL_PANEL.y + 22, { bg: chipOff(c), size: 14, align: 'right' });
    if (r.busy && r.cut > 0) drawScissors(ctx, c, 112, 146, 1 + r.cut * 0.3, t);
    drawMouse(ctx, c, { x: 196, y: 158, s: 1.1, tail: r.tail / 100, t, col: c.waste });
    const tail = this._hold.get('ttail', r.tail, this.clock);
    pill(ctx, c, `tails: ${tail}%`, 196, 226, { bg: lam ? (r.tail ? c.warning : c.bad) : c.good, size: 15 });
  }

  _drawTailBars(ctx, c, t, lam) {
    const r = this._tails;
    panel(ctx, c, BAR_PANEL.x, BAR_PANEL.y, BAR_PANEL.w, BAR_PANEL.h, null, c.s4);
    pill(ctx, c, 'one bar: one generation', BAR_PANEL.x + 16, BAR_PANEL.y + 22, { bg: c.s4, size: 14, align: 'left' });
    const x0 = 40, x1 = 336, base = 396, maxH = 56;
    const n = GENS_OBSERVE;
    const step = (x1 - x0) / n;
    for (let g = 0; g < n; g++) {
      const h = (r.tailAt(g) / TAIL_START) * maxH;
      const bx = x0 + g * step;
      rr(ctx, bx, base - maxH, step - 4, maxH, 3);
      ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.45);
      ctx.fill();
      if (g <= r.gen) {
        rr(ctx, bx, base - Math.max(3, h), step - 4, Math.max(3, h), 3);
        ctx.fillStyle = lam ? (h > 1 ? c.s4 : c.bad) : c.good;
        ctx.fill();
      }
    }
    if (lam) {
      const zx = x0 + TAIL_ZERO * step - 2;
      ctx.strokeStyle = alpha(c.warning, 0.85);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(zx, base - maxH - 6);
      ctx.lineTo(zx, base + 4);
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, 'gen 10', zx, base + 18, { bg: c.warning, size: 14 });
    } else {
      pill(ctx, c, 'every pup tailed', x1, base + 18, { bg: c.good, size: 14, align: 'right' });
    }
    const done = r.gen >= GENS_OBSERVE;
    pill(ctx, c, !r.busy && !done ? 'cut the tails' : done ? (lam ? 'no tails from gen 10' : 'tails: 100%') : `cutting ${DOT} gen ${r.gen}`, 20, 462, {
      bg: done ? (lam ? c.bad : c.good) : c.accent, size: 15, align: 'left',
      scale: done ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
  }

  _drawGiraffePanel(ctx, c, t, lam) {
    const g = this._giraffe;
    panel(ctx, c, GIR_PANEL.x, GIR_PANEL.y, GIR_PANEL.w, GIR_PANEL.h, null, c.s2);
    pill(ctx, c, 'let the giraffe stretch', GIR_PANEL.x + 16, GIR_PANEL.y + 22, { bg: c.s2, size: 14, align: 'left' });
    pill(ctx, c, g.stretches ? `stretch ${g.stretches} of 4` : 'not stretched yet', 512, 130, { bg: g.stretches ? c.s2 : chipOff(c), size: 15 });
    pill(ctx, c, 'the parent', 452, 196, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the calf', 604, 196, { bg: c.labelMuted, size: 14 });
    drawHighTree(ctx, c, { x: 512, y: GROUND, s: 0.86, t });
    ctx.strokeStyle = alpha(c.warning, 0.7);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(GIR_PANEL.x + 16, GIR_REF);
    ctx.lineTo(GIR_PANEL.x + GIR_PANEL.w - 16, GIR_REF);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, c, 'gen 0', GIR_PANEL.x + 18, GIR_REF - 20, { bg: chipOff(c), size: 14, align: 'left' });
    const reach = g.busy ? g.animT : 0;
    drawGiraffe(ctx, c, { x: 452, y: GROUND, s: GIR_S, neck: NECK0 * g.adult, reach, t });
    if (g.stretches) drawGiraffe(ctx, c, { x: 604, y: GROUND, s: GIR_S, neck: NECK0 * g.calf, reach, t });
    pill(ctx, c, g.stretches ? `neck +${g.gain.toFixed(2)}` : 'not measured', 452, 424, { bg: g.stretches ? c.s2 : chipOff(c), size: 15 });
    pill(ctx, c, g.stretches ? `calf: +${(g.calf - 1).toFixed(2)}` : 'no calf yet', 604, 424, { bg: g.stretches ? (lam ? c.s4 : c.warning) : chipOff(c), size: 15 });
    const measured = g.stretches > 0 && !g.busy;
    pill(ctx, c, !g.stretches ? 'stretch for the top leaves' : (lam ? 'the calf keeps it' : 'the calf loses it'), 364, 466, {
      bg: measured ? (lam ? c.bad : c.good) : c.accent, size: 15, align: 'left',
      scale: measured ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
  }

  // -- Beat 2: the foresight world --------------------------------------------------------------

  _drawFinch(ctx, c, t) {
    const f = this._finches;
    const fore = this._foresight === 'foresight';
    pill(ctx, c, fore ? 'the foresight world' : 'the real finches', 20, 34, { bg: fore ? c.s4 : c.good, size: 15, align: 'left' });
    panel(ctx, c, ISLE_PANEL.x, ISLE_PANEL.y, ISLE_PANEL.w, ISLE_PANEL.h, null, fore ? c.s4 : c.good);
    pill(ctx, c, 'a hard-seed island', ISLE_PANEL.x + 16, ISLE_PANEL.y + 22, { bg: fore ? c.s4 : c.good, size: 14, align: 'left' });
    pill(ctx, c, `drought ${DOT} seeds harden at gen ${HARDEN}`, ISLE_PANEL.x + 16, ISLE_PANEL.y + 56, { bg: c.warning, size: 14, align: 'left' });
    pill(ctx, c, `${f.left} of ${POP} alive`, ISLE_PANEL.x + ISLE_PANEL.w - 16, ISLE_PANEL.y + 22, { bg: f.left === POP ? c.good : c.bad, size: 14, align: 'right' });
    drawGround(ctx, c, 48, 632, ISLE_GROUND, { dry: f.gen > HARDEN });
    drawSeedPile(ctx, c, { x: 86, y: 206, hard: f.gen > HARDEN ? 1 : 0, t });
    pill(ctx, c, f.gen > HARDEN ? 'hard seeds' : 'soft seeds', 86, 150, { bg: f.gen > HARDEN ? c.warning : c.s2, size: 14 });
    for (let i = 0; i < POP; i++) {
      const rank = i < 4 ? 0 : i < 8 ? 1 : 2;                     // 4 small, 4 medium, 4 big
      const lost = rank === 0 ? f.died > 4 : rank === 1 ? f.died > 0 : false;
      // beakGen is HARDEN in the foresight world (the slip lands with the seeds)
      // and 0 in the real one, so the deep beaks read as marked from generation 0.
      const big = rank === 2 && f.gen >= f.beakGen;
      drawFinch(ctx, c, 162 + i * 43, lost ? 216 : 205, 1.05, f.beaks[i], big ? c.s3 : c.s5, t,
        { mood: lost ? 'x' : 'calm', alpha: lost ? 0.4 : 1 });
    }
    this._drawFinchTrack(ctx, c, t);
    // the real record, so the world is not left as the last word. The finch
    // record is the Grants' Daphne Major study: a measured shift in mean beak
    // depth with the food supply. It has no generation counter and no population
    // of twelve, so nothing here is dressed up as a figure that was not taken.
    panel(ctx, c, ISLE_REAL.x, ISLE_REAL.y, ISLE_REAL.w, ISLE_REAL.h, null, c.good);
    pill(ctx, c, 'the real record', ISLE_REAL.x + 16, ISLE_REAL.y + 29, { bg: c.good, size: 14, align: 'left' });
    pill(ctx, c, 'beak depth tracked the seeds', 644, ISLE_REAL.y + 29, { bg: c.good, size: 15, align: 'right' });
  }

  _drawFinchTrack(ctx, c, t) {
    const f = this._finches;
    const fore = this._foresight === 'foresight';
    panel(ctx, c, TRK_PANEL.x, TRK_PANEL.y, TRK_PANEL.w, TRK_PANEL.h, null, fore ? c.s4 : c.good);
    pill(ctx, c, fore ? 'the slips' : 'the drought', TRK_PANEL.x + 16, TRK_PANEL.y + 20, { bg: chipOff(c), size: 14, align: 'left' });
    if (fore) {
      pill(ctx, c, 'seeds harden + big beak', trackX(60, 620, HARDEN), TRK_PANEL.y + 20, { bg: c.warning, size: 14 });
    } else {
      // The real island's deep beaks were standing before the drought, so the
      // track carries the drought alone - there is no arrival to point at.
      pill(ctx, c, 'seeds harden', trackX(60, 620, HARDEN), TRK_PANEL.y + 20, { bg: c.warning, size: 14 });
      pill(ctx, c, 'big beaks already there', TRK_PANEL.x + TRK_PANEL.w - 16, TRK_PANEL.y + 20, { bg: c.s2, size: 14, align: 'right' });
    }
    drawTrack(ctx, c, { x0: 60, x1: 620, y: TRK_PANEL.y + 66, gens: TRACK, upto: f.gen, hot: c.accent });
    if (f.order >= 0) drawPin(ctx, c, trackX(60, 620, f.order), TRK_PANEL.y + 66, c.accent);
    // Only the foresight world has a slip to pre-order. The real one has nothing
    // to wait for, so the strip says so instead of inviting a tap that cannot land.
    const over = f.order >= 0 && !f.moving && f.gen >= TRACK;
    const pre = fore ? over ? `asked gen ${f.order} ${DOT} arrived gen ${f.beakGen}`
      : f.order >= 0 ? `you asked: gen ${f.order}` : 'tap the track to order one'
      : 'the big-beaked ones were already here';
    pill(ctx, c, pre, TRK_PANEL.x + TRK_PANEL.w / 2, TRK_PANEL.y + 114, {
      bg: fore ? (over ? c.warning : c.accent) : c.good, size: 15,
      scale: fore && !over ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
    const run = f.busy || f.gen < TRACK;
    const said = fore
      ? `the slip waited for the need ${DOT} nobody starved`
      : `the drought kept the ones already there ${DOT} ${f.died} of ${POP} gone`;
    pill(ctx, c, run ? 'run the island' : said, 20, 424, {
      bg: run ? c.accent : (f.died ? c.warning : c.good), size: 15, align: 'left', scale: run ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
    pill(ctx, c, `${f.big} big beaks`, 660, 424, { bg: run ? chipOff(c) : c.s3, size: 15, align: 'right' });
  }

  // -- Beat 3: the zero-variation world ----------------------------------------------------------

  _drawClimate(ctx, c, t) {
    const cl = this._climate;
    const some = this._variation === 'some';
    pill(ctx, c, some ? 'the same island, with variation' : 'the zero-variation world', 20, 34, { bg: some ? c.good : c.s4, size: 15, align: 'left' });
    panel(ctx, c, CLIM_PANEL.x, CLIM_PANEL.y, CLIM_PANEL.w, CLIM_PANEL.h, null, some ? c.good : c.s4);
    pill(ctx, c, some ? '4 beak sizes' : '12 identical finches', CLIM_PANEL.x + 16, CLIM_PANEL.y + 22, { bg: some ? c.good : c.s4, size: 14, align: 'left' });
    pill(ctx, c, `18${DEG}C ${ARROW} 26${DEG}C`, CLIM_PANEL.x + CLIM_PANEL.w - 16, CLIM_PANEL.y + 22, { bg: c.warning, size: 14, align: 'right' });
    drawMeter(ctx, c, { x: 60, y: 152, w: 560, h: 22, u: cl.hard, col: c.warning, ticks: [1 / 3, 2 / 3] });
    pill(ctx, c, cl.hard > 0.5 ? 'seeds: hard' : 'seeds: soft', 60, 124, { bg: cl.hard > 0.5 ? c.warning : c.s2, size: 14, align: 'left' });
    const gen = this._hold.get('cdry', Math.round(cl.dry), this.clock);
    pill(ctx, c, cl.hard > 0 ? `generation ${gen} of ${DRY_GENS}` : 'a well-matched climate', 640, 124, { bg: chipOff(c), size: 14, align: 'right' });
    // the population before the shift, kept faint as the "then" row
    for (let i = 0; i < POP; i++) {
      drawFinch(ctx, c, 210 + i * 36, 208, 0.9, 9, c.s5, t, { alpha: 0.24 });
    }
    pill(ctx, c, `then: ${POP}`, 20, 206, { bg: chipOff(c), size: 14, align: 'left' });
    drawGround(ctx, c, 48, 632, CLIM_GROUND, { dry: cl.hard > 0.3 });
    drawSeedPile(ctx, c, { x: 128, y: 244, hard: cl.hard > 0.5 ? 1 : 0, t });
    for (let i = cl.died; i < POP; i++) {
      const beak = some ? [6, 6, 6, 6, 9, 9, 9, 9, 12, 12, 12, 12][i] : 9;
      drawFinch(ctx, c, 210 + (i - cl.died) * 36, 260, 0.9, beak, c.s5, t);
    }
    pill(ctx, c, cl.done ? `${cl.left}` : 'now', 20, 258, { bg: cl.done ? (some ? c.good : c.bad) : chipOff(c), size: 14, align: 'left' });
    pill(ctx, c, cl.done ? (some ? `4 died ${DOT} 8 fed` : 'all 12 gone by the third generation') : 'change the climate', 20, 372, {
      bg: cl.done ? (some ? c.good : c.bad) : c.accent, size: 16, align: 'left', scale: cl.done ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    let x = 20;
    for (const s of ['nothing to keep', 'sorts, never invents', 'acts on what is there']) {
      x += pill(ctx, c, s, x, 414, { bg: c.s5, size: 14, align: 'left' }).w + 8;
    }
    pill(ctx, c, cl.done ? `${cl.left} left` : `${POP} left`, 660, 414, { bg: cl.done ? (some ? c.good : c.bad) : chipOff(c), size: 14, align: 'right' });
    pill(ctx, c, cl.done ? (some ? 'the sieve still had something to keep' : 'the sieve had nothing to keep') : 'one climate shift', 340, 466, {
      bg: cl.done ? (some ? c.good : c.bad) : c.accent, size: 15, scale: cl.done ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
  }

  // -- Beat 4: the record -----------------------------------------------------------------------

  _drawRecord(ctx, c, t) {
    pill(ctx, c, 'the record', 20, 34, { bg: c.s5, size: 15, align: 'left' });
    panel(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, null, c.s5);
    pill(ctx, c, 'reading', COLS.tag, CARD.y + 26, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'the world says', COLS.world, CARD.y + 26, { bg: c.s5, size: 14 });
    pill(ctx, c, 'really measured', COLS.real, CARD.y + 26, { bg: c.s5, size: 14 });
    for (let i = 0; i < RECORD.length; i++) {
      const row = RECORD[i];
      const y = RECORD_ROWS[i];
      const got = this._got[row.key];
      const world = got ?? row.under;
      pill(ctx, c, row.tag, COLS.tag, y, { bg: this._world === row.under ? c.s5 : chipOff(c), size: 15, align: 'left' });
      const a = pill(ctx, c, recordSay(row, world), COLS.world, y, { bg: got ? c.s4 : chipOff(c), size: 15 });
      const b = pill(ctx, c, row.real, COLS.real, y, { bg: got ? c.good : chipOff(c), size: 15 });
      if (got) {
        // the zero-variation world is the one reading the record agrees with
        drawMark(ctx, c, a.x0 + a.w + 12, y, row.key === 'var', 9);
        drawMark(ctx, c, b.x0 + b.w + 12, y, true, 9);
      }
    }
    const row = RECORD.find((r) => r.under === this._world) ?? RECORD[0];
    const p = popAt(this.age, 0.2);
    if (p) pill(ctx, c, `${row.tag}: ${row.real}`, CARD.x + 16, 400, { bg: c.good, size: 15, align: 'left', ...p });
    pill(ctx, c, this._allThree() ? 'all four compared' : 'run them all first', 660, 440, {
      bg: this._allThree() ? c.good : c.accent, size: 15, align: 'right', scale: this._allThree() ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
  }

  // -- What-if, setup: predict first --------------------------------------------------------------

  _drawSetup(ctx, c, t) {
    drawShelf(ctx, c, 220, 620, 196);
    drawKabir(ctx, c, 110, 196, 0.8, 'think', t);
    for (let i = 0; i < 3; i++) drawMouse(ctx, c, { x: 300 + i * 100, y: 186, s: 0.95, tail: 1, t, col: c.waste });
    pill(ctx, c, "Weismann's real mice", 420, 132, { bg: c.good, size: 15 });
    pill(ctx, c, `5 generations ${DOT} 901 young ${DOT} every one tailed`, 420, 224, { bg: c.s5, size: 15 });
    pill(ctx, c, 'predict first', 660, 46, { bg: c.accent, size: 15, align: 'right' });
    for (let i = 0; i < PREDICTIONS.length; i++) {
      const p = PREDICTIONS[i];
      const b = BOARDS[i];
      panel(ctx, c, 20, BOARD_CARDS[i], 640, 74, null, c.s5);
      const q = popAt(this._boardAge, 0.25 + i * 0.3);
      if (q) pill(ctx, c, p.q, b.q, b.y, { bg: c.s5, size: 15, ...q });
      for (let j = 0; j < 2; j++) {
        const on = this._pred[p.key] === p.opts[j].v;
        pill(ctx, c, p.opts[j].label, b.ox[j], b.oy, {
          bg: on ? (p.opts[j].v === RIGHT_ANSWER[p.key] ? c.good : c.s4) : chipOff(c), size: 15,
        });
      }
    }
  }

  // -- What-if, run ------------------------------------------------------------------------------

  _drawRunStrip(ctx, c, t) {
    const on = this.mode === 'on';
    const r = this._tails;
    panel(ctx, c, RUN_PANEL.x, RUN_PANEL.y, RUN_PANEL.w, RUN_PANEL.h, null, on ? c.s4 : c.good);
    pill(ctx, c, 'the mouse tails', RUN_PANEL.x + 16, RUN_PANEL.y + 22, { bg: on ? c.s4 : c.good, size: 14, align: 'left' });
    const gen = this._hold.get('rgen', r.gen, this.clock);
    pill(ctx, c, `gen ${gen} of ${GENS_REAL}`, 256, RUN_PANEL.y + 22, { bg: chipOff(c), size: 14 });
    drawMouse(ctx, c, { x: 112, y: 158, s: 0.95, tail: r.tail / 100, t, col: c.waste });
    const tail = this._hold.get('rtail', r.tail, this.clock);
    pill(ctx, c, `tails: ${tail}%`, 112, 218, { bg: on ? (r.tail ? c.warning : c.bad) : c.good, size: 15 });
    const x0 = 200, x1 = 420, base = 236, maxH = 52;
    const step = (x1 - x0) / GENS_REAL;
    for (let g = 0; g < GENS_REAL; g++) {
      const h = (r.tailAt(g) / TAIL_START) * maxH;
      const bx = x0 + g * step;
      rr(ctx, bx, base - maxH, step - 3, maxH, 2);
      ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.45);
      ctx.fill();
      if (g <= r.gen) {
        rr(ctx, bx, base - Math.max(3, h), step - 3, Math.max(3, h), 2);
        ctx.fillStyle = on ? (h > 1 ? c.s4 : c.bad) : c.good;
        ctx.fill();
      }
    }
    this._drawDial(ctx, c, on);
  }

  _drawDial(ctx, c, on) {
    const ang = on ? 0.62 : Math.PI - 0.62;
    ctx.save();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r + 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.raised, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = on ? c.s4 : c.good;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * (on ? 0.5 : 0.05));
    ctx.stroke();
    ctx.strokeStyle = darken(c.bgDeep, 0.1);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y);
    ctx.lineTo(DIAL.x + Math.cos(ang) * (DIAL.r - 10), DIAL.y + Math.sin(ang) * (DIAL.r - 10));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.restore();
    pill(ctx, c, "Lamarck's rules", DIAL.x, 84, { bg: on ? c.s4 : c.good, size: 15 });
    pill(ctx, c, 'OFF', DIAL.x - 78, DIAL.y, { bg: on ? chipOff(c) : c.good, size: 15 });
    pill(ctx, c, 'ON', DIAL.x + 78, DIAL.y, { bg: on ? c.s4 : chipOff(c), size: 15 });
  }

  _drawRunRecord(ctx, c, t) {
    const on = this.mode === 'on';
    panel(ctx, c, RUN_CARD.x, RUN_CARD.y, RUN_CARD.w, RUN_CARD.h, null, c.s5);
    pill(ctx, c, 'the run', RUN_CARD.x + 16, RUN_CARD.y + 22, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'this world', COLS.world, RUN_CARD.y + 22, { bg: c.s5, size: 14 });
    pill(ctx, c, 'really measured', COLS.real, RUN_CARD.y + 22, { bg: c.s5, size: 14 });
    for (let i = 0; i < RECORD.length; i++) {
      const row = RECORD[i];
      const y = RUN_ROWS[i];
      const got = this._got[row.key];
      pill(ctx, c, row.tag, COLS.tag, y, { bg: chipOff(c), size: 15, align: 'left' });
      const agree = row.key === 'var';
      const a = pill(ctx, c, got ? recordSay(row, got) : this._run.on ? PHASES[i] : 'not yet', COLS.world, y, { bg: got ? (agree ? c.s3 : c.s4) : chipOff(c), size: 15 });
      const b = pill(ctx, c, row.real, COLS.real, y, { bg: got ? c.good : chipOff(c), size: 15 });
      if (got) {
        drawMark(ctx, c, a.x0 + a.w + 12, y, agree, 9);
        drawMark(ctx, c, b.x0 + b.w + 12, y, true, 9);
      }
    }
    const q = this._verdictAge >= 0 ? (popAt(this._verdictAge, 0) || { scale: 1 }) : null;
    if (q) {
      pill(ctx, c, 'every real measurement: the other way', RUN_CARD.x + 16, 466, { bg: c.bad, size: 15, align: 'left', ...q });
      pill(ctx, c, `${this._tally} of 3 predictions right`, RUN_CARD.x + RUN_CARD.w - 16, 466, {
        bg: this._tally === 3 ? c.good : this._tally > 0 ? c.warning : c.bad, size: 15, align: 'right', ...q,
      });
    } else {
      pill(ctx, c, this._run.on ? `running ${DOT} ${PHASES[this._run.phase]}` : (this._dialled ? 'run the three worlds' : 'turn the dial, then run'), RUN_CARD.x + RUN_CARD.w - 16, 466, {
        bg: this._run.on || !this._dialled ? c.accent : c.good, size: 15, align: 'right',
        scale: this._run.on || !this._dialled ? 1 + 0.05 * Math.sin(t * 5) : 1,
      });
    }
  }

  // -- What-if, nails ----------------------------------------------------------------------------

  _drawNails(ctx, c, t) {
    panel(ctx, c, RUN_PANEL.x, RUN_PANEL.y, RUN_PANEL.w, RUN_PANEL.h, null, c.s5);
    pill(ctx, c, 'what this nails', RUN_PANEL.x + 16, RUN_PANEL.y + 22, { bg: c.s5, size: 14, align: 'left' });
    const nails = [
      { text: 'mutations: random', col: c.s1, at: 0.2 },
      { text: 'selection: not random', col: c.s3, at: 0.55 },
      { text: 'nothing needs to happen', col: c.accent, at: 0.9 },
      { text: 'the body cannot write the tape', col: c.s4, at: 1.3 },
    ];
    for (let i = 0; i < nails.length; i++) {
      const q = popAt(this.age, nails[i].at);
      if (!q) continue;
      const row = i < 2 ? 0 : 1;
      let x = 40;
      for (let k = row * 2; k <= i; k++) {
        const w = pill(ctx, c, nails[k].text, x, 128 + row * 54, { bg: nails[k].col, size: 15, align: 'left', ...(k === i ? q : {}) }).w;
        x += w + 12;
      }
    }
    drawTape(ctx, c, { x: 600, y: 138, s: 0.55, marks: 6 });
    pill(ctx, c, 'the tape', 600, 96, { bg: c.s5, size: 14 });
    this._drawRunRecord(ctx, c, t);
  }
}
