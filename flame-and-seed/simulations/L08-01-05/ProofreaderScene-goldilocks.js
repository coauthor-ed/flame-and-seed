/**
 * ProofreaderScene-goldilocks - blk-l08-01-05-s02 (observe) and
 * blk-l08-01-05-s03 (what-if). A dish of a thousand simple organisms, each
 * copying its tape every generation, in a world whose conditions turn over now
 * and then. The learner sets the copying error rate, runs ten thousand
 * generations, and finds the rates at which the population is still here
 * afterwards.
 *
 * Beats (splitSteps counts 5 on s02, 3 on s03, so BEAT_MAPS carries both):
 *   observe
 *     0 Lens card  - 10,000 generations in seventeen seconds; a 12,000-letter
 *                    tape drawn as twelve marks; fitness is the sim's own rule.
 *     1 Set zero   - the copier never errs. One spelling in the dish, the world
 *                    turns, and the field empties.
 *     2 A thousand - one slip in a thousand letters: several slips on every copy,
 *                    the field goes before the world ever turns.
 *     3 A million  - one slip in a million: most copies clean, a few with one,
 *                    and the field rides out all three shifts.
 *     4 The range  - the ladder of every rate, ticked with what it did; the band
 *                    between the rungs that fail and the ones that live.
 *   what-if
 *     5 setup - Kabir's zero-error population dies at the first change, on its
 *               own. Controls hidden until the learner has predicted.
 *     6 run   - the dial: a perfect copier against the real one against a sloppy
 *               one. Each one runs; the field is the evidence.
 *     7 nails - the same three results side by side, and the band between them.
 *
 * Canvas: a field of a thousand organisms redrawing itself, a population curve
 * filling in and a world whose conditions flicker when they turn over. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  mix, alpha, darken, font, rr, pill, popAt, drawWall, drawClockIcon,
} from '../shared/StoryKit.js';
import {
  Population, BOX, RATES, rateShort, rateTick, slipsPerCopy,
  GENS_PER_S, RUN_GENS, SHIFT_AT,
  drawDish, drawCurve, drawWorld, drawRead, drawLadder,
} from './ProofreaderKit.js';

const S_LENS = 0;
const S_ZERO = 1;
const S_THOUSAND = 2;
const S_MILLION = 3;
const S_BAND = 4;
const S_SETUP = 5;
const S_DIAL = 6;
const S_NAILS = 7;

const K_ZERO = 0;
const K_THOUSAND = 3;
const K_MILLION = 6;

/** The what-if runs a shorter watch, with its own shift times. */
const WHATIF = { shiftAt: [2600, 5400], gens: 6000 };
const OBSERVE = { shiftAt: SHIFT_AT, gens: RUN_GENS };

const MAP_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_DIAL, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

export class ProofreaderSceneGoldilocks extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_ZERO, dwellMs: null }],
    [{ idx: S_THOUSAND, dwellMs: null }],
    [{ idx: S_MILLION, dwellMs: null }],
    [{ idx: S_BAND, dwellMs: null }],
  ];
  static BEAT_MAPS = { 5: ProofreaderSceneGoldilocks.BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'A dish of a thousand simple organisms copying a short tape every generation while the world shifts three ' +
    'times. With the copier set to never err there is only one spelling, and the field goes empty at the first ' +
    'shift. At one slip in a thousand the field collapses before the world ever shifts. At one slip in a ' +
    'million most copies are clean, a few carry one, and the field rides out all three shifts. The ladder of ' +
    'rates shows which ones live.';

  static CONTROLS = [
    { type: 'select', id: 'rate', label: 'Copier error rate:', options: RATES.map((r) => ({ value: String(r.k), label: r.long })) },
    { type: 'button', id: 'perfect', label: 'Perfect copier: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'real', label: 'Perfect copier: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'sloppy', label: 'Sloppy: one in 1,000', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pop = new Population();
    this._k = K_ZERO;
    this.mode = 'perfect';
    this._runs = [];
    this._tried = new Array(RATES.length).fill(null);
    this._verdictAge = -1;
    this._wonAge = -1;
    this._shiftAge = -1;
    this._dialled = false;
    this._shownN = '';
    this._shownFit = '';
    this._shownSpell = '';
    this._shownGen = '0';
    this._heldGen = -1;
    this._dialRun = false;
  }

  // -- The Lens honesty card ----------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: '10,000 generations in 17 seconds',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 9, 38, 18, 5);
          g.fillStyle = mix(c.bgDeep, c.s1, 0.55);
          g.fill();
          g.fillStyle = c.bgDeep;
          for (let i = 0; i < 4; i++) g.fillRect(x - 15 + i * 9, y - 5, 3, 10);
        },
        text: 'tape: 12,000 letters, 12 marks',
        sub: 'a human tape is three billion',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 7, y, 8, 0, Math.PI * 2);
          g.fillStyle = c.good;
          g.fill();
          g.beginPath();
          g.arc(x + 7, y, 8, 0, Math.PI * 2);
          g.fillStyle = c.bad;
          g.fill();
        },
        text: 'fitness is the sim\u2019s own rule',
        sub: 'it stands in for the real world',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._shiftAge = -1;
    if (stage === S_LENS) return;
    const whatif = stage >= S_SETUP;
    this._pop.configure(whatif ? WHATIF : OBSERVE);
    if (stage === S_SETUP) {
      // Kabir's own run: nobody has touched anything, so it plays itself out.
      this._dialRun = false;
      this._k = K_ZERO;
      this.mode = 'perfect';
      this._dialled = false;
      this._runs = [];
      this._tried = new Array(RATES.length).fill(null);
      this._verdictAge = -1;
      this._wonAge = -1;
      this._pop.run(K_ZERO);
      return;
    }
    if (whatif) {
      // The dial beat opens the three-world panel: perfect, our world, sloppy,
      // none of them run yet. Nails keeps whatever the learner ran, but a
      // resume that lands on either beat with nothing run behind it opens the
      // same panel a walk would have arrived at.
      if (stage === S_NAILS && this._dialRun) return;
      this._dialRun = false;
      this._k = K_ZERO;
      this.mode = 'perfect';
      this._dialled = false;
      this._runs = [];
      this._verdictAge = -1;
      this._wonAge = -1;
      this._heldGen = -1;
      this._pop.setRate(K_ZERO);
      this._pop.reset();
      return;
    }
    if (stage === S_ZERO) { this._k = K_ZERO; this._pop.reset(); }
    if (stage === S_THOUSAND) { this._k = K_THOUSAND; this._pop.reset(); }
    if (stage === S_MILLION || stage === S_BAND) {
      if (stage === S_MILLION) { this._k = K_MILLION; this._pop.reset(); }
    }
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    const whatif = this.stage >= S_SETUP;
    if (this.stage === S_LENS) return true;
    if (id === 'rate') return whatif;
    if (id === 'perfect' || id === 'real' || id === 'sloppy') {
      if (!whatif) return true;
      return this.stage === S_SETUP;
    }
    return false;
  }

  isControlDisabled() {
    return this._pop.running;
  }

  getControlValue(id) {
    if (id === 'rate') return String(this._k);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'rate') {
      this._k = Math.max(0, Math.min(RATES.length - 1, Number(value) | 0));
      this._pop.reset();
      this._verdictAge = -1;
    } else if (id === 'perfect' || id === 'real' || id === 'sloppy') {
      this.mode = id;
      this._k = id === 'perfect' ? K_ZERO : id === 'sloppy' ? K_THOUSAND : K_MILLION;
      this._dialled = true;
      this._pop.reset();
      this._verdictAge = -1;
    } else if (id === 'run') {
      this._startRun();
    }
    this.requestUiUpdate?.();
  }

  _startRun() {
    this._pop.run(this._k);
    this._verdictAge = -1;
    this._shiftAge = -1;
    this._wonAge = -1;
    this._heldGen = -1;
    if (this.stage >= S_SETUP) this._dialRun = true;
    this.requestUiUpdate?.();
  }

  // -- Pointer -----------------------------------------------------------------

  pointerUp(p) {
    if (this._pop.running) return;
    if (this.stage === S_LENS) return;
    this._startRun();
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._shiftAge >= 0) this._shiftAge += d;
    if (this._wonAge >= 0) this._wonAge += d;
    const pop = this._pop;
    const wasRunning = pop.running;
    if (wasRunning) {
      const end = Math.min(pop.gen + Math.max(1, Math.round(GENS_PER_S * d)), pop.runGens);
      while (pop.gen < end) {
        const ev = pop.step();
        if (ev === 'shift' && this._shiftAge < 0) this._shiftAge = 0;
        if (!pop.running) break;
      }
      if (!pop.running && this._verdictAge < 0) this._finishRun();
    }
    // The readouts hold their value between updates, so a changing number is
    // never two numbers in the same place on the canvas.
    if (pop.gen - this._heldGen >= 300 || this._heldGen < 0) this._hold();
  }

  _hold() {
    const pop = this._pop;
    this._heldGen = pop.gen;
    this._shownN = pop.n.toLocaleString('en-IN');
    this._shownFit = `${Math.round(Math.max(0, Math.min(1, pop.meanFit)) * 100)}%`;
    this._shownSpell = String(pop.spellings ?? 1);
    this._shownGen = pop.gen.toLocaleString('en-IN');
  }

  _finishRun() {
    const pop = this._pop;
    this._verdictAge = 0;
    this._heldGen = -1;
    this._hold();
    const lived = pop.n > 0 && pop.shifts >= pop.shiftAt.length;
    this._runs = this._runs.filter((r) => r.k !== this._k);
    this._runs.unshift({ k: this._k, live: lived, gen: pop.extinct >= 0 ? pop.extinct : pop.gen, n: pop.n, shifts: pop.shifts });
    if (this._runs.length > 3) this._runs.pop();
    if (this.stage < S_SETUP) this._tried[this._k] = lived ? 'live' : 'dead';
    if (lived && this._wonAge < 0) {
      this._wonAge = 0;
      this.celebrate(BOX.field.x + BOX.field.w / 2, BOX.field.y + 120);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._pop.running || this._verdictAge >= 0 && this._verdictAge < 2.2
      || this._shiftAge >= 0 && this._shiftAge < 1.6;
  }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const pop = this._pop;
    const whatif = this.stage >= S_SETUP;
    drawDish(ctx, c, pop, t);
    if (this.stage === S_LENS) return;          // the Lens card covers the rest
    pill(ctx, c, `gen ${this._shownGen}`, BOX.field.x + 12, BOX.field.y + 14, { bg: c.labelMuted, size: 13, align: 'left' });
    drawCurve(ctx, c, pop);
    drawRead(ctx, c, pop, { n: this._shownN, fit: this._shownFit, spell: this._shownSpell });
    drawWorld(ctx, c, pop, t);
    this._drawRuns(ctx, c, t, whatif);
    this._drawChips(ctx, c, t, whatif);
    this._drawKabir(ctx, c, t);
  }

  _readTag() {
    const pop = this._pop;
    if (pop.running) return null;
    if (pop.extinct >= 0) return `gone at gen ${pop.extinct.toLocaleString('en-IN')}`;
    if (pop.gen === 0) return null;
    return pop.shifts >= pop.shiftAt.length ? 'lived through 3 shifts' : 'still here';
  }

  _drawRuns(ctx, c, t, whatif) {
    const b = BOX.runs;
    rr(ctx, b.x, b.y + 4, b.w, b.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, whatif ? 'three worlds' : 'your rates', b.x + 12, b.y + 14, { bg: c.labelMuted, size: 14, align: 'left' });
    if (whatif) {
      const rows = [
        { id: 'perfect', k: K_ZERO, name: 'perfect' },
        { id: 'real', k: K_MILLION, name: 'our world' },
        { id: 'sloppy', k: K_THOUSAND, name: 'sloppy' },
      ];
      rows.forEach((r, i) => {
        const y = b.y + 38 + i * 20;
        const run = this._runs.find((x) => x.k === r.k);
        const on = this.mode === r.id;
        ctx.fillStyle = on ? c.label : c.labelMuted;
        ctx.font = font(c, 700, 14);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.name, b.x + 14, y);
        const txt = run ? (run.live ? 'lives' : 'gone') : 'not run';
        pill(ctx, c, txt, b.x + b.w - 12, y, {
          bg: run ? (run.live ? c.good : c.bad) : alpha(c.labelMuted, 0.3), size: 13, align: 'right',
        });
      });
      return;
    }
    this._runs.slice(0, 3).forEach((r, i) => {
      const y = b.y + 38 + i * 20;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 12);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(rateTick(r.k), b.x + 14, y);
      pill(ctx, c, r.live ? 'lives' : 'gone', b.x + b.w - 12, y, { bg: r.live ? c.good : c.bad, size: 13, align: 'right' });
    });
    if (!this._runs.length) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('none yet', b.x + 14, b.y + 40);
    }
    // The band appears once the learner has earned both rungs that live, so the
    // highlight is the answer to "find the range" rather than a hint given away.
    const live = [];
    this._tried.forEach((v, k) => { if (v === 'live') live.push(k); });
    const band = live.length >= 2 ? [live[0], live[live.length - 1]] : null;
    drawLadder(ctx, c, { x: b.x + 12, y: b.y + b.h - 22, w: b.w - 24, tried: this._tried, at: this._k, band });
  }

  _drawChips(ctx, c, t, whatif) {
    const pop = this._pop;
    const b = BOX.field;
    if (this._shiftAge >= 0 && this._shiftAge < 1.6) {
      const p = popAt(this._shiftAge, 0);
      if (p) pill(ctx, c, `the world turns \u00b7 shift ${pop.shifts} of ${pop.shiftAt.length}`, b.x + b.w / 2, b.y + b.h - 20, { bg: c.warning, size: 16, ...p });
    }
    const row = [];
    row.push({ text: rateShort(this._k), bg: this._k === 0 ? c.warning : c.accent });
    if (this._k > 0) {
      const slips = slipsPerCopy(this._k);
      row.push({ text: slips >= 1 ? `${slips.toFixed(0)} slips a copy` : `1 slip in ${Math.round(1 / slips).toLocaleString('en-IN')} copies`, bg: c.labelMuted });
    } else {
      row.push({ text: 'no slips, ever', bg: c.labelMuted });
    }
    if (this._wonAge >= 0) {
      const q = popAt(this._wonAge, 0.25);
      row.push({
        text: `lives \u00b7 ${pop.shifts} shift${pop.shifts === 1 ? '' : 's'}`,
        bg: c.good, pop: q,
      });
    } else if ((pop.spellings ?? 1) <= 1) row.push({ text: 'one spelling', bg: c.warning });
    let x = 170;
    for (const r of row) x += pill(ctx, c, r.text, x, 484, { bg: r.bg, size: 14, align: 'left', ...(r.pop || {}) }).w + 8;
    if (this.stage === S_NAILS && this._runs.length) {
      const last = this._runs[0];
      const say = last.live ? 'slips are the raw material' : last.shifts > 0 ? 'no variation to draw on' : 'too many slips';
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, say, 372, 452, { bg: c.accent, size: 15, ...p });
    }
    if (this._verdictAge >= 0 && this.stage !== S_NAILS) {
      const p = popAt(this._verdictAge, 0.2);
      const live = this._runs[0]?.live;
      if (p) {
        pill(ctx, c, live ? `lives \u00b7 ${pop.n.toLocaleString('en-IN')} left` : `gone at gen ${(this._runs[0]?.gen ?? 0).toLocaleString('en-IN')}`,
          372, 452, { bg: live ? c.good : c.bad, size: 16, ...p });
      }
    } else if (!pop.running && !whatif) {
      const pulse = 1 + 0.05 * Math.sin(t * 5);
      const hint = this.stage === S_BAND ? 'climb the ladder, run each' : 'set the rate, then run';
      pill(ctx, c, hint, 372, 452, { bg: c.accent, size: 15, scale: pulse });
    } else if (!pop.running && whatif && this.stage === S_DIAL) {
      const pulse = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, this._dialled ? 'turn the dial, then run' : 'predict, then turn the dial', 372, 452, { bg: c.accent, size: 15, scale: pulse });
    }
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.6);
      if (p && this.age < 2.5) pill(ctx, c, 'predict: what happens when the world turns?', 372, 452, { bg: c.warning, size: 15, ...p });
    }
  }

  _drawKabir(ctx, c, t) {
    const pop = this._pop;
    const mood = pop.n === 0 ? 'oops' : pop.running ? 'think' : this._wonAge >= 0 ? 'proud' : 'think';
    drawKabir(ctx, c, 54, 506, 0.52, mood, t);
    pill(ctx, c, 'Kabir', 130, 496, { bg: c.labelMuted, size: 13 });
  }
}
