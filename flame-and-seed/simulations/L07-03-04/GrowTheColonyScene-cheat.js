/**
 * GrowTheColonyScene (preset: cheat) - blk-l07-03-04-s02 (observe) and
 * blk-l07-03-04-s03 (what-if), one file on two beat maps. Ajji's three
 * sabotages of quorum sensing, run in the squid's pouch and in a wound: set the
 * threshold to one, add ten percent cheaters, then add a molecule that fits the
 * switch's pocket and does not bend it.
 *
 * Beats, observe map (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the Lens card: two strains in two shades, the jammer drawn to
 *               fit the pocket, twenty generations in eleven seconds.
 *   1 Normal  - the honest pouch beside a sabotaged one. Run it: the honest
 *               colony crosses threshold, pays, makes slime; the sabotaged one
 *               pays from its first division, before there are enough cells to
 *               pay each other back, and its light is wasted.
 *   2 Cheat   - ten percent cheaters, twenty generations: watch the share climb,
 *               watch the mat tear, watch the flow take the colony.
 *   3 Jammer  - the jammer in a wound: no slime, no quorum, and macrophages
 *               eating the deaf loners one at a time. Then a pocket changes by
 *               one letter and that strain spreads.
 *
 * Beats, what-if map (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the three sabotages as three sealed cards, controls hidden, the
 *             "predict first" chip up.
 *   1 run   - the sabotage dial goes live. Choosing one runs that sabotage in
 *             the pouch and marks the result against what really happens.
 *   2 nails - the result stays; the two nails pop in.
 *
 * The two maps use their own stage ids, so the what-if's setup beat never picks
 * up the observe map's Lens card.
 *
 * Canvas: the colony divides, the signal haze thickens, the mat tears in the
 * flow and macrophages chase the loners, so the scene is motion. Labels are
 * chips only; the numbers live in bars and pips, never as changing text.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, mulberry32, drawCard, drawClockIcon } from '../shared/StoryKit.js';
import {
  GENS, GEN_S, START, MODES, Sabotage,
  honestCol, cheatCol, mutantCol, cellsWord, coinWord, shareWord, signalWord,
  drawBench, drawDish, drawPatch, drawWound, drawColony, drawCell, drawJammer, drawMacrophage, drawSwitch,
  drawPips, drawGaugeCard, drawLog,
} from './ColonyKit.js';

const S_LENS = 0, S_NORMAL = 1, S_CHEAT = 2, S_JAMMER = 3;      // the observe map
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;                      // the what-if map

/** The pouch beats set up their own sabotage; the wound beat sets the jammer. */
const BEAT_SETUP = { [S_LENS]: 'none', [S_NORMAL]: 'one', [S_CHEAT]: 'cheat', [S_JAMMER]: 'jam' };
const BEAT_WORLD = { [S_NORMAL]: 'squid', [S_CHEAT]: 'squid', [S_JAMMER]: 'wound' };

const DISH_A = { cx: 182, cy: 220, r: 80 };      // the run under test
const DISH_B = { cx: 520, cy: 220, r: 62 };      // the untouched colony beside it
const SWITCH_BOX = { cx: 360, cy: 214, s: 64 };  // the switch, magnified
const GAUGE = { x: 24, y: 344, w: 300 };
const LOG = { x: 348, y: 344, w: 316 };
const PIPS = { x: 24, y: 62 };

export class GrowTheColonySceneCheat extends StoryScene {
  static CONTINUOUS = false;            // every run is covered by busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_NORMAL, dwellMs: null }],
    [{ idx: S_CHEAT, dwellMs: null }],
    [{ idx: S_JAMMER, dwellMs: null }],
  ];
  static BEAT_MAPS = {
    4: [
      [{ idx: S_LENS, dwellMs: null }],
      [{ idx: S_NORMAL, dwellMs: null }],
      [{ idx: S_CHEAT, dwellMs: null }],
      [{ idx: S_JAMMER, dwellMs: null }],
    ],
    3: [
      [{ idx: S_SETUP, dwellMs: null }],
      [{ idx: S_RUN, dwellMs: null }],
      [{ idx: S_NAILS, dwellMs: null }],
    ],
  };
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Three sabotages of a colony of bacteria that count each other with a leaked signal. With the threshold set to ' +
    'one, every cell pays for light from its first division, before there are enough of them to pay each other ' +
    'back; the colony\'s one shared purse empties and, where the signal would otherwise leak away, an untouched ' +
    'out-runs it. With ten percent cheaters they never pay, their share climbs past half by generation thirteen, the ' +
    'shared mat tears and the flow takes the colony, cheaters and all. With the jammer the switch is blocked, the ' +
    'cells never build slime and macrophages clear the wound by generation thirteen, but at generation fifteen one ' +
    'cell pocket changes by a single letter and that resistant strain spreads.';

  static CONTROLS = [
    { type: 'select', id: 'sab', label: 'Sabotage:', options: [
      { value: 'none', label: 'none: our world' },
      { value: 'one', label: 'threshold of one' },
      { value: 'cheat', label: 'add 10% cheaters' },
      { value: 'jam', label: 'add the jammer' },
    ] },
    { type: 'select', id: 'where', label: 'In:', options: [
      { value: 'squid', label: 'the squid pouch' },
      { value: 'wound', label: 'a wound' },
    ] },
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this.sab = 'none';
    this.where = 'squid';
    this._log = [];
    this._at = -1;                       // seconds since the last logged event
    this._verdictAge = -1;
    this._mutantAge = -1;
    this._clearedAge = -1;
    this._dialled = false;
    this._rnd = mulberry32(11);
    this._setupStage(S_NORMAL);
  }

  // -- setup ------------------------------------------------------------------------

  /** One colony for this beat's sabotage, plus the untouched one beside it. */
  _setupStage(stage) {
    this.sab = BEAT_SETUP[stage] ?? 'one';
    this.where = BEAT_WORLD[stage] ?? 'squid';
    if (stage === S_SETUP || stage === S_RUN || stage === S_NAILS) {
      this.sab = 'none';
      this.where = 'squid';
    }
    this._app = new Sabotage().reset(this.sab, this.where);
    this._ctl = new Sabotage().reset('none', this.where);
    this._log = [];
    this._at = -1;
    this._verdictAge = -1;
    this._mutantAge = -1;
    this._clearedAge = -1;
    this._dialled = false;
    this.requestUiUpdate?.();
  }

  enter(stage) {
    // The nails beat keeps whatever was last run, so the result stays on screen
    // beside the takeaway chips. Reached directly, it runs that sabotage out.
    if (stage === S_NAILS) {
      if (this._app.gen < GENS) this._fastForward();
      this._verdictAge = 0;
      this.requestUiUpdate?.();
      return;
    }
    this._setupStage(stage);
  }

  /** Play the current run out without animating it, for a beat reached directly. */
  _fastForward() {
    this._app.running = true;
    this._ctl.running = true;
    for (let i = 0; i < GENS + 2 && (this._app.running || this._ctl.running); i++) {
      const a = this._app.step(1);
      this._ctl.step(1);
      if (a) this._note(a);
    }
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        drawCell(g, c, x - 9, y, 8, 'honest', 0, { ang: -0.2 });
        drawCell(g, c, x + 11, y + 2, 8, 'cheat', 0, { ang: 0.3 });
      }, text: 'two strains, two shades', sub: 'the cheater is drawn in its own colour' },
      { icon: (g, x, y) => drawJammer(g, c, x, y, 11, 0, { ph: 0 }), text: 'the jammer is drawn to fit the pocket', sub: 'real candidates are in trials' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: `generations pass in ${Math.round(GENS * GEN_S)} seconds`, sub: 'the pouch is at a hundred times' },
    ];
  }

  // -- controls ---------------------------------------------------------------------

  getControlValue(id) {
    if (id === 'sab') return this.sab;
    if (id === 'where') return this.where;
    return undefined;
  }
  isControlHidden(id) {
    if (this.stage === S_LENS || this.stage === S_SETUP) return true;
    return id === 'run' && this._app.running;
  }
  isControlDisabled() { return this._app.running; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sab') { this.sab = value; this._dialled = true; this._setupWorld(); }
    else if (id === 'where') { this.where = value; this._dialled = true; this._setupWorld(); }
    else if (id === 'run') { if (this._app.gen >= GENS) this._app.reset(this.sab, this.where); this._app.running = true; }
    else if (id === 'reset') this._setupWorld();
    this.requestUiUpdate?.();
  }

  /** Re-seed the colonies for the current dial without touching the beat. */
  _setupWorld() {
    this._app.reset(this.sab, this.where);
    this._ctl.reset('none', this.where);
    this._log = [];
    this._at = -1;
    this._verdictAge = -1;
    this._mutantAge = -1;
    this._clearedAge = -1;
  }

  // -- run --------------------------------------------------------------------------

  update(d) {
    // the pop clocks, clamped once their chip has landed, so the model comes
    // to rest instead of counting for ever
    if (this._at >= 0) this._at = Math.min(4, this._at + d);
    for (const k of ['_verdictAge', '_mutantAge', '_clearedAge']) {
      if (this[k] >= 0) this[k] = Math.min(2, this[k] + d);
    }
    const app = this._app;
    const ctl = this._ctl;
    const ended = app.step(d);
    ctl.running = app.running;
    ctl.step(d);
    if (ended) this._note(ended);
  }

  /** Turn a model event into a log line, a chip and sometimes confetti. */
  _note(what) {
    const app = this._app;
    const stage = this.stage;
    const c = this.colors;
    this._at = 0;
    if (what === 'end') {
      this._push(`gen ${GENS}`, 'ran', c.s1);
      this._verdictAge = 0;
      const line = this._verdict();
      if (line) this._push(line.n, line.tag, line.col);
      if (stage === S_NORMAL || stage === S_RUN || stage === S_NAILS) {
        this.celebrate(W / 2, 250, stage === S_RUN ? 30 : 22);
      }
      return;
    }
    if (what === 'half') {
      this._push('cheaters: half', 'climbing', cheatCol(c));
      return;
    }
    if (what === 'torn') {
      this._push('the mat tore', 'flow takes it', c.bad);
      this._verdictAge = 0;
      if (stage === S_CHEAT) this.celebrate(DISH_A.cx, DISH_A.cy + 40, 24);
      return;
    }
    if (what === 'cleared') {
      this._push('wound clear', 'no slime, no mat', c.good);
      this._clearedAge = 0;
      if (stage === S_JAMMER) this.celebrate(DISH_A.cx, DISH_A.cy, 26);
      return;
    }
    if (what === 'mutant') {
      this._push('one letter changed', 'jammer misses', mutantCol(c));
      this._mutantAge = 0;
      if (stage === S_JAMMER) this.celebrate(DISH_A.cx + 60, DISH_A.cy - 40, 20);
    }
  }

  _push(text, n, col) {
    this._log.push({ text, n, col });
    if (this._log.length > 4) this._log.shift();
  }

  /** The result line the learner reads, as two short chips. */
  _verdict() {
    const c = this.colors;
    const a = this._app;
    const b = this._ctl;
    if (a.world === 'wound') {
      if (a.everUnblocked) return { tag: 'this strain spreads', n: 'resistant', col: mutantCol(c) };
      if (a.cleared) return { tag: 'the wound cleared', n: 'easy to kill', col: c.good };
      // no jammer in the dish: the cells are not deaf, so say what the wound did
      if (!a.jammer) return { tag: 'nothing is jammed', n: 'the wound holds', col: c.labelMuted };
      return { tag: 'still deaf', n: 'still here', col: c.warning };
    }
    if (a.sab === 'cheat') {
      return a.torn
        ? { tag: 'cheaters and all', n: 'mat gone', col: c.bad }
        : { tag: 'cheaters climbing', n: `${Math.round(a.share * 100)}%`, col: cheatCol(c) };
    }
    if (a.sab === 'one') {
      return { tag: `out-run ${Math.round(b.total / Math.max(1, a.total))}x`, n: 'no quorum', col: c.bad };
    }
    // a jammed colony is full of cells and pays none of them: deaf, not below
    if (a.sab === 'jam') return { tag: 'deaf: no mat', n: 'nothing paid', col: c.s6 };
    return a.matHolds
      ? { tag: 'a quorum, paying', n: 'mat holds', col: c.good }
      : { tag: 'below threshold', n: 'no payoff', col: c.warning };
  }

  busy() { return this._app.running || this._ctl.running || (this._at >= 0 && this._at < 4); }

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_SETUP) return;
    if (this._app.running) return;
    const near = (s) => Math.hypot(p.x - s.cx, p.y - s.cy) < s.r + 8;
    if (near(DISH_A) || near(DISH_B)) {
      if (this._app.gen >= GENS) this._app.reset(this.sab, this.where);
      this._app.running = true;
      this.requestUiUpdate?.();
    }
  }

  // -- draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    const stage = this.stage;
    const wound = this._app.world === 'wound';
    if (wound) drawWound(ctx, c, t); else drawBench(ctx, c, t);
    if (stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    // the Lens beat draws the colony too: the card sits over it, dimmed, and
    // the readouts stay off screen until the card has folded away
    this._drawStage(ctx, c, t, stage === S_LENS);
    if (stage === S_LENS) return;
    this._drawReadouts(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The two colonies and, on the jammer beat, the switch the jammer plugs. */
  _drawStage(ctx, c, t, quiet = false) {
    const app = this._app, ctl = this._ctl;
    const wound = app.world === 'wound';
    const bed = wound ? drawPatch : drawDish;

    // the untouched colony, always present, so there is something to compare with
    bed(ctx, c, DISH_B.cx, DISH_B.cy, DISH_B.r, {
      haze: wound ? 0 : Math.min(1, ctl.signal / 10),
      mat: ctl.matHolds ? 1 : 0,
      phase: t,
    });
    drawColony(ctx, c, {
      cells: ctl.honest, cx: DISH_B.cx, cy: DISH_B.cy, rx: DISH_B.r * 0.6, ry: DISH_B.r * 0.5,
      r: 7, seed: 5, t, glow: ctl.on && ctl.payoff ? 1 : 0, maxH: 36,
    });
    if (!quiet) pill(ctx, c, wound ? 'no jammer' : 'untouched', DISH_B.cx, DISH_B.cy + DISH_B.r + 24, { bg: c.labelMuted, size: 14 });

    // the run under test
    bed(ctx, c, DISH_A.cx, DISH_A.cy, DISH_A.r, {
      haze: wound ? 0 : Math.min(1, app.signal / 10),
      mat: app.matHolds ? 1 : 0,
      phase: t,
    });
    if (wound) this._drawWoundBits(ctx, c, t);
    drawColony(ctx, c, {
      cells: app.honest, cheater: app.cheater, mutant: app.mutant,
      cx: DISH_A.cx, cy: DISH_A.cy, rx: DISH_A.r * 0.56, ry: DISH_A.r * 0.44, r: 7.5, seed: 3, t,
      maxH: 30, maxC: 24,
      glow: app.on ? (app.payoff ? 1 : 0.45) : 0,
      matHolds: app.matHolds,
      jammed: app.jammerFits,
    });
    if (!quiet) pill(ctx, c, MODES[this.sab], DISH_A.cx, DISH_A.cy + DISH_A.r + 24, { bg: c.s5, size: 15 });
    if (!quiet) {
      pill(ctx, c, app.world === 'wound' ? 'a wound' : 'the squid pouch', 16, 30, { bg: c.accent, size: 14, align: 'left' });
      pill(ctx, c, 'concentration is a headcount', 664, 30, { bg: c.bgSurface, size: 13, align: 'right', ink: c.labelMuted });
    }

    // the switch, magnified: what the jammer does to it
    if (!quiet && (wound || this.sab === 'jam')) {
      drawCard(ctx, c, SWITCH_BOX.cx - 84, SWITCH_BOX.cy - 64, 168, 146);
      drawSwitch(ctx, c, {
        cx: SWITCH_BOX.cx, cy: SWITCH_BOX.cy + 4, s: SWITCH_BOX.s, t, chip: false,
        bent: app.on && app.payoff, signal: Math.min(1, app.signal / 10),
        jammed: app.jammerFits,
      });
      pill(ctx, c, 'one cell, magnified', SWITCH_BOX.cx, SWITCH_BOX.cy - 50, { bg: c.s5, size: 13 });
      // with no jammer in the dish there is nothing to fit or miss
      const jam = app.sab === 'jam';
      pill(ctx, c, jam ? (app.jammerFits ? 'the jammer fits' : 'the jammer misses') : 'nothing in the pocket',
        SWITCH_BOX.cx, SWITCH_BOX.cy + 68, {
          bg: jam ? (app.jammerFits ? c.bad : mutantCol(c)) : c.labelMuted, size: 13,
        });
    }
  }

  /** Macrophages and free jammers, only where they belong. */
  _drawWoundBits(ctx, c, t) {
    const app = this._app;
    // the body's own cells, from Book V.3, closing in on the deaf loners
    for (let i = 0; i < 3; i++) {
      const a = t * 0.35 + i * 2.1;
      const x = DISH_A.cx + Math.cos(a) * (DISH_A.r * 1.24);
      const y = DISH_A.cy + Math.sin(a * 1.2) * (DISH_A.r * 0.95) - 2;
      drawMacrophage(ctx, c, x, y, 21, app.honest > START * 0.2 ? 'hunt' : 'grip', t + i);
    }
    if (!app.jammerFits) return;
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.3 + i * 0.2) % 1;
      const a = i * 1.9;
      drawJammer(ctx, c,
        DISH_A.cx + Math.cos(a) * DISH_A.r * (0.25 + 0.8 * u),
        DISH_A.cy + Math.sin(a) * DISH_A.r * (0.2 + 0.6 * u) - 8,
        8, t, { ph: i, ang: a });
    }
  }

  /** The bars and the log. No number here is changing text. */
  _drawReadouts(ctx, c, t) {
    const app = this._app;
    drawGaugeCard(ctx, c, GAUGE.x, GAUGE.y, GAUGE.w, 'your readings', [
      { label: 'cells', bar: Math.min(1, app.total / 320), col: honestCol(c), chip: cellsWord(app.total) },
      { label: 'signal', bar: Math.min(1, app.signal / 10), col: c.s1, chip: signalWord(app.total, app.threshold) },
      { label: 'one purse', bar: Math.min(1, app.coins / 24), col: c.warning, chip: coinWord(app.coins) },
      { label: 'cheaters', bar: app.share, col: cheatCol(c), chip: shareWord(app.share) },
    ]);
    drawLog(ctx, c, LOG.x, LOG.y, LOG.w, 'your run', this._log);
    // twenty pips: one generation each, so the run reads as a clock, not a number
    const pw = drawPips(ctx, c, PIPS.x, PIPS.y, GENS, app.gen, c.s1);
    pill(ctx, c, 'generations', PIPS.x + pw + 16, PIPS.y, { bg: c.labelMuted, size: 13, align: 'left' });
    pill(ctx, c, app.running ? 'running' : (app.gen >= GENS ? 'done' : 'ready'), 664, PIPS.y, {
      bg: app.running ? c.warning : app.gen >= GENS ? c.good : c.accent, size: 13, align: 'right',
    });
  }

  /** The chips that say what the beat is for. */
  _drawChips(ctx, c, t) {
    const app = this._app;
    const stage = this.stage;
    const q = popAt(this.age, 0.5);

    if (stage === S_NORMAL) {
      if (!app.running && app.gen === 0 && q) pill(ctx, c, 'run both colonies', 182, 102, { bg: c.accent, size: 15, ...q });
      if (app.coins <= 0.4 && app.sab === 'one') {
        const p2 = popAt(this._at, 0.2);
        if (p2) pill(ctx, c, 'coins spent: nobody pays back', 182, 102, { bg: c.warning, size: 14, ...p2 });
      }
    }
    if (stage === S_CHEAT) {
      if (app.cheater > 0 && app.gen === 0 && q) pill(ctx, c, `run ${GENS} generations`, 182, 102, { bg: c.accent, size: 15, ...q });
      if (app.torn && this._at >= 0) {
        const p2 = popAt(this._at, 0.15);
        if (p2) pill(ctx, c, 'too few secreting: the mat tears', 500, 102, { bg: c.bad, size: 15, ...p2 });
      }
    }
    if (stage === S_JAMMER) {
      if (app.gen === 0 && q) pill(ctx, c, 'run it in the wound', 182, 102, { bg: c.accent, size: 15, ...q });
      if (app.jammerFits) pill(ctx, c, 'deaf: no slime, no quorum', 500, 102, { bg: c.s6, size: 14 });
      if (this._mutantAge >= 0) {
        const p2 = popAt(this._mutantAge, 0.1);
        if (p2) pill(ctx, c, 'one letter: the jammer no longer fits', 500, 102, { bg: mutantCol(c), size: 15, ...p2 });
      } else if (this._clearedAge >= 0) {
        const p2 = popAt(this._clearedAge, 0.1);
        if (p2) pill(ctx, c, 'macrophages ate them one by one', 500, 102, { bg: c.good, size: 15, ...p2 });
      }
    }

    // the what-if beats
    if (stage === S_RUN || stage === S_NAILS) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial, then run', 182, 102, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (stage === S_RUN && app.gen === 0 && !app.running) {
        const p2 = popAt(this.age, 0.3);
        if (p2) pill(ctx, c, 'now run it', 182, 102, { bg: c.accent, size: 15, ...p2 });
      }
      if (stage === S_RUN && app.sab !== 'none' && app.gen >= GENS) {
        const mark = this._realMark();
        const p2 = popAt(this._verdictAge, 0.25);
        if (p2) pill(ctx, c, mark.text, 500, 102, { bg: mark.ok ? c.good : c.warning, size: 15, ...p2 });
      }
    }
    if (stage === S_NAILS) {
      const p2 = popAt(this.age, 0.4);
      if (p2) pill(ctx, c, 'a bargain, and it can break', 182, 102, { bg: cheatCol(c), size: 15, ...p2 });
      const p3 = popAt(this.age, 0.9);
      if (p3) pill(ctx, c, 'every drug meets mutation', 500, 102, { bg: c.warning, size: 15, ...p3 });
    }
  }

  /**
   * What really happens, marked against what the model showed: a two-word tag
   * and whether the sim agrees with the measurements (S12.5).
   */
  _realMark() {
    const a = this._app;
    if (a.world === 'wound') return { text: 'the body wins, for now', ok: true };
    if (a.sab === 'one') return { text: 'real: out-run in open water', ok: true };
    if (a.sab === 'cheat') return a.torn ? { text: 'real: cheaters rise, then fall', ok: true } : { text: 'real: the mat still holds', ok: false };
    if (a.sab === 'jam') return { text: 'real: no mat to hide in', ok: true };
    return { text: 'real: the quorum holds', ok: true };
  }

  /** The what-if's setup beat: three sealed sabotage cards and the question. */
  _drawSetup(ctx, c, t) {
    drawDish(ctx, c, DISH_A.cx, DISH_A.cy, DISH_A.r, { haze: 0.35, mat: 0, phase: t });
    drawColony(ctx, c, {
      cells: START, cx: DISH_A.cx, cy: DISH_A.cy, rx: DISH_A.r * 0.6, ry: DISH_A.r * 0.5,
      r: 8, seed: 3, t, glow: 0, maxH: 36,
    });
    pill(ctx, c, 'the colony, unbroken', DISH_A.cx, DISH_A.cy + DISH_A.r + 22, { bg: c.s1, size: 15 });
    pill(ctx, c, 'the squid pouch', 16, 30, { bg: c.accent, size: 14, align: 'left' });

    const cards = [
      { word: 'threshold of one', col: c.s2, icon: (g, x, y, tt) => drawSwitch(g, c, { cx: x, cy: y, s: 20, signal: 1, t: tt, chip: false }) },
      { word: 'cheaters: 10%', col: cheatCol(c), icon: (g, x, y, tt) => { drawCell(g, c, x - 7, y - 3, 7, 'honest', tt, {}); drawCell(g, c, x + 8, y + 3, 7, 'cheat', tt, {}); } },
      { word: 'the jammer', col: c.s6, icon: (g, x, y, tt) => drawJammer(g, c, x, y, 11, tt, { ph: 0 }) },
    ];
    cards.forEach((k, i) => {
      const y = 122 + i * 84;
      drawCard(ctx, c, 396, y, 260, 72);
      k.icon(ctx, 428, y + 36, t);
      pill(ctx, c, k.word, 462, y + 24, { bg: c.bgSurface, size: 15, align: 'left', ink: c.label });
      pill(ctx, c, 'sealed', 462, y + 50, { bg: k.col, size: 13, align: 'left' });
    });
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, 'predict: who wins?', 528, 448, { bg: c.warning, size: 16, ...q });
  }
}
