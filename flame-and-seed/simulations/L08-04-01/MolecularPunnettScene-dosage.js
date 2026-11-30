/**
 * MolecularPunnettScene-dosage - blk-l08-04-01-s05 (what-if). Kabir's world, in
 * which the branching enzyme is rate-limiting, so the amount of it is what
 * counts: one working copy branches half the starch and the Rr seed dries half
 * wrinkled, and three genotypes give three shapes where Mendel counted two.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup - Kabir, the empty Rr seed and four blank seeds from the square. No
 *             tally, no labels, nothing that gives the prediction away: the
 *             learner must commit, on three chips, before the dial is live.
 *   1 run   - the rate-limiting dial. Off, the real pea: one copy is enough and
 *             the Rr seed is round. On, Kabir's: the starch forks once, not
 *             twice, and the seed creases. The prediction is marked.
 *   2 nails - the result stays, with the two chips the dial is really about, and
 *             the dial stays live: it now swaps the two worlds at once, so they
 *             can be compared side by side without a second run.
 *
 * Canvas: the enzyme working along the chain, the forks landing and the seeds
 * creasing as they dry are continuous motion. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawCard, drawShelf, pill, popAt, ellipse, alpha, darken, rr, mix,
} from '../shared/StoryKit.js';
import {
  HEAD_Y, BENCH, GENES, fraction, wrinkleOf, phenotypeOf, TIMES,
  drawBrancher, drawSeed, drawMark, drawKabir, PeaRun, BenchRun, hexBead,
} from './MolecularPunnettKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** The four seeds the square's 1 : 2 : 1 would grow into, in F2 order. */
const SAMPLE = ['RR', 'Rr', 'Rr', 'rr'];
const ROW_X = [117, 267, 417, 567];
const GUESSES = [
  { key: 'round', text: 'round', col: 'good', frac: 0 },
  { key: 'half', text: 'half wrinkled', col: 'warning', frac: 0.5 },
  { key: 'wrinkled', text: 'wrinkled', col: 'bad', frac: 1 },
];
const GUESS_X = [197, 335, 481];

// -- the board ---------------------------------------------------------------------
const CARD_KABIR = { x: 20, y: 48, w: 230, h: 240 };
const CARD_SEED = { x: 262, y: 48, w: 402, h: 240 };
const CARD_ROW = { x: 20, y: 300, w: 644, h: 130 };
const CARD_BAR = { x: 20, y: 442, w: 644, h: 70 };
const SEED = { x: 395, y: 186, r: 58 };
const LENS = { x: 585, y: 176, r: 56 };
const ROW = { cy: 364, r: 30, chip: 414 };
const HERO_SPEED = 1.4;

export class MolecularPunnettSceneDosage extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Kabir\'s world, in which the branching enzyme is rate-limiting. The first beat shows four blank seeds ' +
    'and asks the learner to predict what the Rr seed will look like, which one of round, half wrinkled or ' +
    'wrinkled. With the dial off, the real pea: one working copy of the enzyme is enough, the Rr seed branches ' +
    'all its starch and dries round, and the four seeds show three round to one wrinkled. With the dial on, ' +
    'half the enzyme branches half the starch, the Rr seed forks only once and dries half wrinkled, and the ' +
    'four seeds show one round, two half wrinkled and one wrinkled, so the one to two to one hidden in ' +
    'Mendel\'s three to one shows itself. Dominance depends on whether one copy\'s worth of protein is enough.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Rate-limiting: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Rate-limiting: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._guess = null;
    this._hero = new PeaRun('Rr', false);
    this._bench = new BenchRun(['RR', 'Rr', 'rr']);
    this._seq = 0;
    this._cel = false;
    this._done = false;
    this._guessBoxes = [];
  }

  /** True in Kabir's rate-limiting world. */
  get rl() { return this.mode === 'on'; }
  /** The fraction the Rr seed branches, in whichever world is on. */
  get heroFrac() { return fraction('Rr', this.rl); }

  // -- beats ------------------------------------------------------------------------

  enter(stage) {
    this._seq = 0;
    this._cel = false;
    this._done = false;
    if (stage === S_SETUP) {
      // The slide asks the learner to predict, so nothing on this beat may give
      // the answer away: the seeds sit empty and unlabelled and the "before"
      // picture lands on S_RUN, when the dial is turned.
      this._hero.reset('Rr', this.rl);
      this._bench.reset(this.rl);
      return;
    }
    if (stage === S_RUN) {
      // Nothing runs until the learner turns the dial (the slide's own order),
      // so the dial is never disabled when they reach for it.
      this._seq = 0;
      this._cel = false;
      this._done = false;
      this._hero.reset('Rr', this.rl);
      this._bench.reset(this.rl);
      return;
    }
    // nails: the result is already on the board, and the dial swaps it at once
    this._settle();
  }

  _replay() {
    this._seq = 0;
    this._cel = false;
    this._done = false;
    this._hero.reset('Rr', this.rl);
    this._bench.reset(this.rl);
    this._hero.open();
  }

  // -- controls ----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._hero.running || this._bench.busy; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      // on the run beat the world plays out; on the nails beat it swaps at once
      if (this.stage === S_RUN) this._replay(); else this._settle();
    }
    this.requestUiUpdate?.();
  }

  /** Both worlds, shown already dried. */
  _settle() {
    this._seq = 0;
    this._cel = false;
    this._done = true;
    this._hero.reset('Rr', this.rl);
    this._hero.finish();
    this._bench.reset(this.rl);
    for (const g of ['RR', 'Rr', 'rr']) this._bench.run(g).finish();
  }

  // -- pointer: the prediction chips are how the learner commits -------------------------

  pointerUp(p) {
    if (this._dialled) return;
    this._guessBoxes.forEach((b, i) => {
      if (p.x >= b.x0 && p.x <= b.x0 + b.w && p.y >= b.y0 && p.y <= b.y0 + b.h) {
        this._guess = GUESSES[i].key;
        this.requestUiUpdate?.();
      }
    });
  }

  // -- the frame -----------------------------------------------------------------------

  update(d) {
    if (this.stage !== S_RUN || !this._dialled || this._done) return;
    if (this._hero.running) {
      const e = this._hero.step(d, HERO_SPEED);
      if (e === 'built') this._hero.startDrying();
      else if (e === 'dryed') {
        this._seq = 1;
        this._bench.run('RR').open();
      }
      return;
    }
    if (this._seq < 1 || this._seq > 3) return;
    this._bench.step(d);
    const g = ['RR', 'Rr', 'rr'][this._seq - 1];
    const r = this._bench.run(g);
    if (r.phase === 'built') r.startDrying();
    else if (r.phase === 'dryed') {
      this._seq += 1;
      if (this._seq <= 3) this._bench.run(['RR', 'Rr', 'rr'][this._seq - 1]).open();
      else {
        this._done = true;
        if (!this._cel) { this._cel = true; this.celebrate(342, 330, 26); }
      }
    }
  }

  busy() { return this._hero.running || this._bench.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, CARD_ROW.x, CARD_ROW.x + CARD_ROW.w, 430);
    pill(ctx, c, "Kabir's world: a counterfactual", 664, HEAD_Y,
      { bg: c.labelMuted, size: 14, align: 'right' });
    this._kabir(ctx, c, t);
    this._heroCard(ctx, c, t);
    this._row(ctx, c, t);
    this._bar(ctx, c, t);
  }

  // -- Kabir and his claim ---------------------------------------------------------------

  _kabir(ctx, c, t) {
    drawCard(ctx, c, CARD_KABIR.x, CARD_KABIR.y, CARD_KABIR.w, CARD_KABIR.h);
    pill(ctx, c, "Kabir's rule", 36, 70, { bg: c.warning, size: 14, align: 'left' });
    drawKabir(ctx, c, 135, 236, 0.5, this.rl ? 'proud' : 'think', t);
    // his verdict is the answer, so it waits for the run beat
    if (this.stage !== S_SETUP) {
      pill(ctx, c, this.rl ? 'one copy is only half' : 'one copy is enough', 135, 266,
        { bg: this.rl ? c.warning : c.good, size: 14 });
    }
  }

  // -- the Rr seed, and its starch at a thousand times ---------------------------------------

  _heroCard(ctx, c, t) {
    const r = this._hero;
    const frac = this.heroFrac * r.built;
    const wrinkle = wrinkleOf(frac) * r.dry;
    drawCard(ctx, c, CARD_SEED.x, CARD_SEED.y, CARD_SEED.w, CARD_SEED.h);
    pill(ctx, c, 'the Rr seed', 280, 70, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `1000${TIMES}`, 648, 70, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, '1 enzyme', 300, 268, { bg: c.s5, size: 14, align: 'left' });
    drawSeed(ctx, c, SEED.x, SEED.y, SEED.r, {
      t, wrinkle, dry: r.dry, starch: r.built > 0.03 ? frac : null,
      leaving: r.phase === 'dry' ? r.dry : 0,
    });
    this._magnifier(ctx, c, t, frac, r.phase === 'build');
    const word = frac > 0.95 ? 'branched' : frac > 0.35 ? 'half branched' : 'straight';
    if (r.settled) {
      const q = popAt(this.age, 0);
      if (q) pill(ctx, c, word, LENS.x, 268, { bg: c.accent, size: 15, ...q });
    } else {
      // on the predict beat nothing has been grown yet, and naming the starch
      // would name the answer
      pill(ctx, c, this.stage === S_SETUP ? 'not yet grown' : 'starch coming',
        LENS.x, 268, { bg: c.labelMuted, size: 15 });
    }
  }

  /** The Lens's own magnifier: a rim and a handle, and the chain inside it. */
  _magnifier(ctx, c, t, frac, running) {
    const { x, y, r } = LENS;
    ctx.save();
    // the glass
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
    ctx.fill();
    // the handle, a filled shape rather than a fat stroke
    ctx.beginPath();
    ctx.moveTo(x + r * 0.72, y + r * 0.72);
    ctx.lineTo(x + r * 0.94, y + r * 0.94);
    ctx.lineTo(x + r * 1.42, y + r * 1.42);
    ctx.lineTo(x + r * 1.18, y + r * 1.66);
    ctx.closePath();
    ctx.fillStyle = darken(c.wood, 0.15);
    ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 3, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = c.wood; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.22); ctx.fill();
    ctx.restore();
    // the chain inside the glass
    const n = 5, br = 9, x0 = x - 46, step = 23, y0 = y + 6;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = darken(c.broth, 0.45);
    ctx.lineWidth = 3;
    for (let i = 0; i < n - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + i * step + br * 0.8, y0);
      ctx.lineTo(x0 + (i + 1) * step - br * 0.8, y0);
      ctx.stroke();
    }
    for (const [f, beat] of [[1, 0.4], [3, 0.8]]) {
      if (frac >= beat) {
        const bx = x0 + f * step;
        ctx.beginPath();
        ctx.moveTo(bx, y0 - 6); ctx.lineTo(bx - 9, y0 - 17);
        ctx.lineTo(bx - 16, y0 - 27);
        ctx.stroke();
        hexBead(ctx, c, bx - 9, y0 - 17, br * 0.85, c.broth, t, f);
        hexBead(ctx, c, bx - 16, y0 - 27, br * 0.85, c.broth, t, f + 2);
      }
    }
    for (let i = 0; i < n; i++) hexBead(ctx, c, x0 + i * step, y0, br, c.broth, t, i);
    if (running || frac > 0.35) {
      drawBrancher(ctx, c, x, y - 36, 12, { t, mood: 'work' });
    }
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.glass, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // -- the four seeds the square would grow into ------------------------------------------------

  _row(ctx, c, t) {
    // A seed that has not dried cannot be labelled honestly, and the labels and
    // the count are the answer to the slide's prediction. So both wait for the
    // run: on the predict beat the row is four blank seeds, and on the run beat
    // each name lands as its own seed finishes drying.
    drawCard(ctx, c, CARD_ROW.x, CARD_ROW.y, CARD_ROW.w, CARD_ROW.h);
    pill(ctx, c, 'four seeds', 36, 318, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._bench.allDone) {
      pill(ctx, c, this.rl ? '1 round : 2 half : 1 wrinkled' : '3 round : 1 wrinkled', 648, 318,
        { bg: this.rl ? c.warning : c.good, size: 14, align: 'right' });
    }
    SAMPLE.forEach((g, i) => {
      const r = this._bench.run(g);
      const frac = fraction(g, this.rl) * r.built;
      const x = ROW_X[i];
      drawSeed(ctx, c, x, ROW.cy, ROW.r, {
        t, wrinkle: wrinkleOf(frac) * r.dry, dry: r.dry,
        starch: r.built > 0.03 ? frac : null,
        leaving: r.phase === 'dry' ? r.dry : 0,
        lit: this._done ? 1 : 0.85,
      });
      if (!r.done) return;
      const w = wrinkleOf(frac) * r.dry;
      const say = w <= 0.12 ? 'round' : w >= 0.88 ? 'wrinkled' : 'half';
      pill(ctx, c, `${g} ${say}`, x, ROW.chip, { bg: w <= 0.12 ? c.good : w >= 0.88 ? c.bad : c.warning, size: 14 });
    });
  }

  // -- the bar: the prediction, then the result, then the two chips it is about -------------

  _bar(ctx, c, t) {
    drawCard(ctx, c, CARD_BAR.x, CARD_BAR.y, CARD_BAR.w, CARD_BAR.h);
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: the Rr seed?', 36, 460, { bg: c.warning, size: 15, align: 'left' });
      this._guessBoxes = [];
      GUESSES.forEach((g, i) => {
        const on = this._guess === g.key;
        const b = pill(ctx, c, g.text, GUESS_X[i], 492,
          { bg: c[g.col], size: 15, scale: on ? 1.1 : 1 });
        this._guessBoxes.push(b);
        if (on) drawMark(ctx, c, b.x0 - 24, 492, true);
      });
      if (!this._guess) {
        pill(ctx, c, 'tap one to commit', 648, 460,
          { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.04 * Math.sin(t * 4) });
      }
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 36, 460,
        { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 4) });
      pill(ctx, c, 'one copy, one enzyme', 648, 460, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    if (this.stage === S_RUN) {
      pill(ctx, c, this.rl ? '1 : 2 : 1 shows' : '3 : 1 shows', 36, 460, { bg: c.accent, size: 15, align: 'left' });
    } else {
      pill(ctx, c, 'dominance: is one copy enough?', 36, 460, { bg: c.accent, size: 15, align: 'left' });
    }
    if (this._done && this._guess) {
      const g = GUESSES.find((x) => x.key === this._guess);
      const ok = this._guess === (this.heroFrac > 0.95 ? 'round' : this.heroFrac > 0.35 ? 'half' : 'wrinkled');
      const chip = pill(ctx, c, `you said: ${g.text}`, 60, 492,
        { bg: ok ? c.good : c.bad, size: 15, align: 'left' });
      drawMark(ctx, c, chip.x0 - 18, 492, ok);
    }
    if (this.stage === S_NAILS) {
      pill(ctx, c, this.rl ? 'one copy: not enough' : 'one copy: enough', 648, 492,
        { bg: this.rl ? c.warning : c.good, size: 14, align: 'right' });
    } else {
      pill(ctx, c, 'real peas: round', 648, 492, { bg: c.good, size: 14, align: 'right' });
    }
  }
}
