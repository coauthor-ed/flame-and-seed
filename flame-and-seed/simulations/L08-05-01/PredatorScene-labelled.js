/**
 * PredatorScene-labelled - blk-l08-05-01-s03 (explain). The observed hunt, read
 * back one piece at a time: variation and its copying; what the bird took and
 * what the survivors passed on; the two choosers; the three cases of copying
 * slips and no hunting; the sentence that names all of it; and the two
 * sentences to keep.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 6):
 *   0 Vary      - forty beetles, all a little different, and the spread is
 *                 inherited: breed once and it is still there.
 *   1 Ate      - the two runs side by side, sand and bark. What you took, and
 *                 where the next generation came from.
 *   2 Chooser  - a breeder choosing pigeons, or a bird choosing beetles. Nobody
 *                 picks a colour; the three conditions hold either way.
 *   3 Cases    - copying slips at zero, slips plenty, and no hunting at all.
 *   4 Sentence - the parts of it, and the chooser that does the removing.
 *   5 Keep     - mutations are random, selection is not, and nothing evolves
 *                 because it needs to.
 *
 * Canvas: three populations running at once and a chart whose bars move are
 * continuous motion, so this is a canvas scene. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawCard, pill, popAt, mix, alpha, leader, sparkle,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Pop, drawGround, drawChart, drawStrip, drawBeetle, drawBird, drawPigeon, drawMark, drawTwig,
  beetlePos, meanPct, fastRun, clamp01, shadeCol, groundShade, binCentre,
  RUN_GENS, MINIPOP, HUNT_S, DOT,
} from './PredatorKit.js';

const S_VARY = 0, S_ATE = 1, S_CHOOSER = 2, S_CASES = 3, S_SENTENCE = 4, S_KEEP = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_VARY, dwellMs: null }],
  [{ idx: S_ATE, dwellMs: null }],
  [{ idx: S_CHOOSER, dwellMs: null }],
  [{ idx: S_CASES, dwellMs: null }],
  [{ idx: S_SENTENCE, dwellMs: null }],
  [{ idx: S_KEEP, dwellMs: null }],
];

/** The frame: the stage on top, the bench of claim chips under it. */
const MAIN = { x: 14, y: 58, w: 652, h: 286 };
const FOOT = { x: 14, y: 356, w: 652, h: 150 };
/** The small run speed for the panels: twenty generations in about six seconds. */
const FAST = 4;
/** Beetles in each of the three small cases: enough for a stable spread. */
const CASES = 18;

const BEAT_NAME = {
  [S_VARY]: 'variation', [S_ATE]: 'what you ate', [S_CHOOSER]: 'the chooser',
  [S_CASES]: 'three cases', [S_SENTENCE]: 'the sentence', [S_KEEP]: 'two to keep',
};
/** What each beat asks the learner to do, on the bench. */
const ASK = {
  [S_VARY]: 'breed once: the spread is still there',
  [S_ATE]: 'hunt both grounds again',
  [S_CHOOSER]: 'pick the chooser',
  [S_CASES]: 'run the three cases again',
  [S_SENTENCE]: 'run the twenty generations again',
  [S_KEEP]: 'turn the slips up',
};
/** Which beat each button belongs to, so the bar always says what that beat needs. */
const BUTTON_OF = { breed: S_VARY, both: S_ATE, cases: S_CASES, once: S_SENTENCE, slips: S_KEEP };
/** The three conditions, in the slide's order. */
const CONDITIONS = [
  { tag: 'they vary', col: 's1' },
  { tag: 'it is inherited', col: 's7' },
  { tag: 'more born than live', col: 's3' },
];

/** Re-lay a population's beetles over its own field. */
function relayout(pop, cols) {
  const rows = Math.ceil(pop.b.length / cols);
  pop.b.forEach((b, i) => {
    b.u = ((i % cols) + 0.5) / cols;
    b.v = (Math.floor(i / cols) + 0.5) / rows;
  });
}

/**
 * Is the crowd still on both sides of the ground's shade? That is what "no good
 * match" looks like on the chart, and it is what a bird would see: some beetles
 * dark against dark bark, some pale, so none of them is safe.
 */
function straddles(stats, kind) {
  const g = groundShade(kind);
  let below = 0;
  let above = 0;
  stats.bins.forEach((n, i) => { if (binCentre(i) < g) below += n; else above += n; });
  return below > 0 && above > 0;
}

export class PredatorSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same hunt, read back. Forty beetles differ a little from each other in colour, and the difference is ' +
    'inherited: breeding once leaves the spread in place. Hunting pale sand takes the dark beetles, so what is ' +
    'left is pale; on dark bark it is the other way round. Nobody makes a beetle paler: the ones that were not ' +
    'eaten are the ones that bred. The chooser can be a breeder pairing pigeons, which is artificial selection, ' +
    'or a bird, a drought or a mate, which is natural selection. Either way three things hold: individuals vary, ' +
    'the variation is inherited, and more are born than survive to breed. With the copying slips at zero the ' +
    'population settles on one colour and the chart stops moving. With plenty of slips the chart smears. With no ' +
    'hunting the chart drifts and spreads. Mutations are random, selection is not, and nothing evolves because it ' +
    'needs to.';

  static CONTROLS = [
    { type: 'button', id: 'breed', label: 'Breed once' },
    { type: 'button', id: 'both', label: 'Hunt both again' },
    {
      type: 'select', id: 'chooser', label: 'Chooser:',
      options: [{ value: 'predator', label: 'a predator' }, { value: 'breeder', label: 'a breeder' }],
    },
    { type: 'button', id: 'cases', label: 'Run the three again' },
    { type: 'button', id: 'once', label: 'Run the twenty again' },
    { type: 'button', id: 'slips', label: 'Turn the slips up' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wide = new Pop({ bg: 'sand' });
    this._left = new Pop({ n: MINIPOP, cols: 6, bg: 'sand', rate: FAST });
    this._right = new Pop({ n: MINIPOP, cols: 6, bg: 'bark', rate: FAST });
    this._cases = [
      new Pop({ n: CASES, cols: 6, bg: 'bark', mut: 0, rate: FAST }),
      new Pop({ n: CASES, cols: 6, bg: 'bark', mut: 1, rate: FAST }),
      new Pop({ n: CASES, cols: 6, bg: 'bark', hunt: false, rate: FAST }),
    ];
    this._slips = new Pop({ n: 10, cols: 5, bg: 'sand', mut: 1, rate: 4 });
    this._chooser = 'predator';
    this._lit = 0;
    this._ran = 0;
    this._verdictAge = -1;
    this._won = -1;
    this._sparks = 0;
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    this._chooser = 'predator';
    this._lit = 0;
    this._ran = 0;
    this._verdictAge = -1;
    this._won = -1;
    this._sparks = 0.3;
    this._wide.rate = stage === S_SENTENCE ? 2 : 1;
    this._wide.reset({ bg: 'sand', rate: this._wide.rate });
    this._left.reset({ n: MINIPOP, cols: 6, bg: 'sand', rate: FAST });
    this._right.reset({ n: MINIPOP, cols: 6, bg: 'bark', rate: FAST });
    const cases = [
      { bg: 'bark', mut: 0 }, { bg: 'bark', mut: 1 }, { bg: 'bark', hunt: false },
    ];
    this._cases.forEach((p, i) => p.reset({ n: CASES, cols: 6, rate: FAST, ...cases[i] }));
    this._slips.reset({ n: 10, cols: 5, bg: 'sand', mut: 1, rate: 4 });
    // The small runs start from the pale population the first slide left, so
    // "the reverse" really is the reverse of something the learner has seen.
    if (stage === S_ATE || stage === S_CASES) {
      this._wide.reset({ bg: 'sand' });
      fastRun(this._wide, RUN_GENS);
      const seed = this._wide.b.slice(0, MINIPOP).map((b) => ({ ...b }));
      this._left.b = seed.map((b) => ({ ...b }));
      this._right.b = seed.map((b) => ({ ...b }));
      relayout(this._left, 6);
      relayout(this._right, 6);
    }
    if (stage === S_SENTENCE) fastRun(this._wide, RUN_GENS);
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'chooser') return this.stage !== S_CHOOSER;
    return BUTTON_OF[id] !== this.stage;   // one button, and it says what this beat needs
  }

  isControlDisabled() { return this._busyRun(); }

  getControlValue(id) { return id === 'chooser' ? this._chooser : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'chooser') { this._chooser = String(value); this.requestUiUpdate?.(); return; }
    this._again(BUTTON_OF[id]);
  }

  /** The one button of whichever beat is on screen. */
  _again(stage) {
    if (this._busyRun() || stage == null) return;
    this._ran = 0;
    this._verdictAge = -1;
    this._won = -1;
    if (stage === S_VARY) this._wide.run(1);
    else if (stage === S_ATE) { this._left.run(RUN_GENS); this._right.run(RUN_GENS); }
    else if (stage === S_CASES) this._cases.forEach((p) => p.run(RUN_GENS));
    else if (stage === S_SENTENCE) { this._wide.reset({ bg: 'sand', rate: 2 }); this._wide.run(RUN_GENS); }
    else if (stage === S_KEEP) { this._slips.run(10); this._sparks = 0.001; }
  }

  _busyRun() {
    if (this._wide.running || this._slips.running) return true;
    if (this._left.running || this._right.running) return true;
    return this._cases.some((p) => p.running);
  }

  // -- Frame ---------------------------------------------------------------------------------

  update(d) {
    const pops = [this._wide, this._left, this._right, this._slips, ...this._cases];
    let done = 0;
    for (const p of pops) {
      const ev = p.step(d);
      if (ev === 'gen') this._ran += 1;
      if (ev === 'run-done') done += 1;
    }
    if (done) {
      this._verdictAge = 0;
      this._ran += done;
      if (this.stage === S_SENTENCE && this._won < 0 && this._wide.fit() > 0.45) {
        this._won = 0;
        this.celebrate(MAIN.x + MAIN.w / 2, MAIN.y + 190, 28);
      }
    }
    if (this.stage === S_CHOOSER) this._lit = Math.min(CONDITIONS.length, Math.floor(this.age / 0.8) + 1);
    if (this._sparks > 0) this._sparks = Math.min(1, this._sparks + d / 1.6);
    if (this._verdictAge >= 0) this._verdictAge = Math.min(9, this._verdictAge + d);
  }

  busy() {
    if (this._busyRun()) return true;
    return this._left.puffs.length + this._right.puffs.length > 0;
  }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, BEAT_NAME[this.stage] ?? 'variation', 16, 30, { bg: c.s5, size: 14, align: 'left' });
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    drawCard(ctx, c, FOOT.x, FOOT.y, FOOT.w, FOOT.h);
    if (this.stage === S_VARY) this._drawVary(ctx, c, t);
    else if (this.stage === S_ATE) this._drawAte(ctx, c, t);
    else if (this.stage === S_CHOOSER) this._drawChooser(ctx, c, t);
    else if (this.stage === S_CASES) this._drawCases(ctx, c, t);
    else if (this.stage === S_SENTENCE) this._drawSentence(ctx, c, t);
    else this._drawKeep(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  /** A labelled panel inside the stage, with its title chip. */
  _panel(ctx, c, x, y, w, h, tag, col) {
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, tag, x + 12, y + 2, { bg: col, size: 14, align: 'left' });
  }

  /** A small ground with beetles standing in it, inset from the panel edge. */
  _miniGround(ctx, c, g, pop, t, o = {}) {
    const kind = o.kind ?? pop.kind();
    drawGround(ctx, c, g, kind, t);
    const field = { x: g.x + 7, y: g.y + 7, w: g.w - 14, h: g.h - 14 };
    const scale = o.scale ?? 0.72;
    for (const b of pop.b.slice().sort((p, q) => p.v - q.v)) {
      const p = beetlePos(field, b);
      drawBeetle(ctx, c, p.x, p.y, scale, shadeCol(c, b.gene), t, {
        phase: b.phase, gone: b.gone, pop: b.pop, walk: pop.running && !b.dead, dir: b.jx > 0 ? 1 : -1,
      });
    }
    if (pop.hunt && pop.running && pop.t < HUNT_S) {
      const b = pop.birdAt(field, t);
      drawBird(ctx, c, b.x, b.y, 0.52, t, { mood: 'eat' });
    }
  }

  // -- beat 0: variation, and that it is inherited --------------------------------------------

  _drawVary(ctx, c, t) {
    pill(ctx, c, 'every generation, a little different', MAIN.x + 18, MAIN.y + 20, {
      bg: c.accent, size: 15, align: 'left',
    });
    pill(ctx, c, 'bred: it is inherited', MAIN.x + MAIN.w - 20, MAIN.y + 20, {
      bg: c.s3, size: 15, align: 'right',
    });
    const g = { x: MAIN.x + 16, y: MAIN.y + 46, w: 392, h: 204 };
    const field = { x: g.x + 8, y: g.y + 8, w: g.w - 16, h: g.h - 16 };
    drawGround(ctx, c, g, 'sand', t);
    for (const b of this._wide.b.slice().sort((p, q) => p.v - q.v)) {
      const p = beetlePos(field, b);
      drawBeetle(ctx, c, p.x, p.y, 0.9, shadeCol(c, b.gene), t, {
        phase: b.phase, gone: b.gone, pop: b.pop, walk: this._wide.running, dir: b.jx > 0 ? 1 : -1,
      });
    }
    // the two ends of the spread, called out under the crowd
    const palest = beetlePos(field, this._wide.b.reduce((m, b) => (b.gene < m.gene ? b : m)));
    const darkest = beetlePos(field, this._wide.b.reduce((m, b) => (b.gene > m.gene ? b : m)));
    leader(ctx, palest.x, palest.y + 12, 78, MAIN.y + 272, alpha(c.s1, 0.9), 0.85);
    leader(ctx, darkest.x, darkest.y + 12, 366, MAIN.y + 272, alpha(c.s2, 0.9), 0.85);
    pill(ctx, c, 'the palest', 78, MAIN.y + 272, { bg: shadeCol(c, 0.12), size: 14 });
    pill(ctx, c, 'the darkest', 366, MAIN.y + 272, { bg: shadeCol(c, 0.9), ink: c.label, size: 14 });
    const s = this._wide.stats();
    drawChart(ctx, c, { x: MAIN.x + 424, y: MAIN.y + 46, w: 212, h: 204 }, {
      bins: s.bins, mean: s.mean, kind: 'sand', title: 'the spread', titleBg: c.s1,
    });
  }

  // -- beat 1: what you ate, and what was left ----------------------------------------------------

  _drawAte(ctx, c, t) {
    const w = 300;
    this._runPanel(ctx, c, MAIN.x + 16, MAIN.y + 40, w, 'on sand', 'you took the dark ones', c.s6,
      this._left, 'sand', t);
    this._runPanel(ctx, c, MAIN.x + 336, MAIN.y + 40, w, 'on bark', 'you took the pale ones', c.s1,
      this._right, 'bark', t);
    pill(ctx, c, 'the next generation came from the ones left', MAIN.x + MAIN.w / 2, MAIN.y + 272, {
      bg: c.s3, size: 15, ...(popAt(this.age, 0.6) || {}),
    });
  }

  _runPanel(ctx, c, x, y, w, tag, callout, col, pop, kind, t) {
    this._panel(ctx, c, x, y, w, 212, tag, col);
    pill(ctx, c, callout, x + w - 12, y + 2, { bg: c.labelMuted, size: 13, align: 'right' });
    this._miniGround(ctx, c, { x: x + 12, y: y + 30, w: w - 24, h: 110 }, pop, t, { kind, scale: 0.66 });
    const s = pop.stats();
    drawStrip(ctx, c, x + 12, y + 148, w - 24, 28, s.bins, s.mean, kind);
    pill(ctx, c, this._sayRun(pop, s), x + w / 2, y + 194, {
      bg: pop.gens ? c.s5 : c.labelMuted, size: 15,
    });
  }

  /** The one line under a small run: what it says, and whether it has run. */
  _sayRun(pop, s) {
    if (pop.running) return `generation ${pop.gens}`;
    if (!pop.gens) return 'not hunted yet';
    return `after ${pop.gens}: ${meanPct(s)}% dark`;
  }

  // -- beat 2: the chooser ------------------------------------------------------------------------

  _drawChooser(ctx, c, t) {
    const w = 300;
    const ay = MAIN.y + 44;
    const liveA = this._chooser === 'breeder';
    const liveB = this._chooser === 'predator';
    // the breeder's half
    const ax = MAIN.x + 16;
    this._panel(ctx, c, ax, ay, w, 176, 'a breeder chooses', liveA ? c.s4 : c.labelMuted);
    drawPigeon(ctx, c, ax + 70, ay + 58, 0.92, t, { col: mix(c.glass, c.label, 0.35) });
    drawPigeon(ctx, c, ax + 226, ay + 58, 0.92, t, { col: mix(c.s5, c.label, 0.45) });
    ctx.strokeStyle = alpha(c.s4, liveA ? 0.95 : 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax + 66, ay + 84);
    ctx.quadraticCurveTo(ax + 148, ay + 114, ax + 230, ay + 84);
    ctx.stroke();
    pill(ctx, c, 'this pair, please', ax + w / 2, ay + 150, {
      bg: liveA ? c.s4 : c.labelMuted, size: 14, ...(popAt(this.age, 0.3) || {}),
    });
    // the predator's half
    const bx = MAIN.x + 336;
    this._panel(ctx, c, bx, ay, w, 176, 'a predator chooses', liveB ? c.s6 : c.labelMuted);
    drawBird(ctx, c, bx + w / 2, ay + 30, 0.8, t, { mood: 'eat' });
    const g = { x: bx + 12, y: ay + 46, w: w - 24, h: 84 };
    drawGround(ctx, c, g, 'bark', t);
    for (let i = 0; i < 10; i++) {
      const px = g.x + 22 + (i % 5) * 50;
      const py = g.y + 22 + Math.floor(i / 5) * 40;
      drawBeetle(ctx, c, px, py, 0.6, shadeCol(c, i < 6 ? 0.16 : 0.82), t, { walk: false });
    }
    pill(ctx, c, 'whatever it finds first', bx + w / 2, ay + 150, {
      bg: liveB ? c.s6 : c.labelMuted, size: 14, ...(popAt(this.age, 0.3) || {}),
    });
    // the three conditions, and which chooser is in hand
    let x = MAIN.x + 22;
    CONDITIONS.forEach((k, i) => {
      const on = i < this._lit;
      const r = pill(ctx, c, k.tag, x, MAIN.y + 256, {
        bg: on ? c[k.col] : c.labelMuted, size: 16, align: 'left', ...(on ? popAt(this.age, 0.4 + i * 0.8) : {}),
      });
      if (on) drawMark(ctx, c, x + r.w + 18, MAIN.y + 256, 12, true, c.good);
      x += r.w + 38;
    });
    pill(ctx, c, this._chooser === 'breeder' ? 'artificial selection' : 'natural selection',
      MAIN.x + MAIN.w - 20, MAIN.y + 16, {
        bg: this._chooser === 'breeder' ? c.s4 : c.s3, size: 16, align: 'right',
        ...(popAt(this.age, 1.2) || {}),
      });
  }

  // -- beat 3: the three cases --------------------------------------------------------------------

  _drawCases(ctx, c, t) {
    const w = 200;
    const cases = [
      { tag: 'slips at 0', col: 's6', pop: this._cases[0] },
      { tag: 'slips plenty', col: 's4', pop: this._cases[1] },
      { tag: 'no hunting', col: 's5', pop: this._cases[2] },
    ];
    cases.forEach((k, i) => {
      const x = MAIN.x + 16 + i * 216;
      this._panel(ctx, c, x, MAIN.y + 40, w, 210, k.tag, c[k.col]);
      const s = k.pop.stats();
      this._miniGround(ctx, c, { x: x + 10, y: MAIN.y + 70, w: w - 20, h: 88 }, k.pop, t,
        { kind: 'bark', scale: 0.46 });
      drawStrip(ctx, c, x + 10, MAIN.y + 168, w - 20, 30, s.bins, s.mean, 'bark');
      const ran = k.pop.gens > 0;
      pill(ctx, c, this._caseSay(i, s, ran, k.pop.running), x + w / 2, MAIN.y + 234, {
        bg: ran && !k.pop.running ? c[k.col] : c.labelMuted, size: 14,
      });
    });
    pill(ctx, c, 'one colour, a smear, or a drift', MAIN.x + MAIN.w / 2, MAIN.y + 266, {
      bg: c.s1, size: 15, ...(popAt(this.age, 0.5) || {}),
    });
  }

  _caseSay(i, s, ran, running) {
    if (running) return `generation ${this._cases[i].gens}`;
    if (!ran) return 'not run yet';
    // case 0 is about variation, so its own width is the honest test: no slips
    // means the crowd really does end up one colour.
    if (i === 0) return s.range < 0.05 ? 'one colour: frozen' : 'still a mixture';
    // Cases 1 and 2 are about the ground, so they are read the way a bird sees
    // the panel: is the crowd still on both sides of the bark's shade? A raw
    // width cannot tell that, and a frame must never caption itself with the
    // opposite of the chip three centimetres below it.
    const across = straddles(s, 'bark');
    if (i === 1) {
      if (across) return 'smeared: no match';
      return this._cases[1].fit() > 0.5 ? 'matched the bark' : 'off the bark';
    }
    // Nothing is being removed, so the crowd can only drift on chance alone.
    return across ? 'spread by chance' : 'narrow, and only chance';
  }

  // -- beat 4: the sentence -----------------------------------------------------------------------

  _drawSentence(ctx, c, t) {
    let x = MAIN.x + 26;
    [['they vary', 's1'], ['it is inherited', 's7'], ['more born than live', 's3']].forEach((p, i) => {
      const r = pill(ctx, c, p[0], x, MAIN.y + 34, {
        bg: c[p[1]], size: 15, align: 'left', ...(popAt(this.age, 0.15 + i * 0.45) || { scale: 0.7 }),
      });
      x += r.w + 14;
    });
    pill(ctx, c, 'so whatever survives gets commoner', MAIN.x + MAIN.w / 2, MAIN.y + 82, {
      bg: c.good, size: 19, display: true, ...(popAt(this.age, 1.6) || { scale: 0.7 }),
    });
    pill(ctx, c, 'nobody chooses', MAIN.x + 190, MAIN.y + 128, {
      bg: c.warning, size: 17, ...(popAt(this.age, 2.4) || { scale: 0.7 }),
    });
    pill(ctx, c, 'a predator, a drought or a mate', MAIN.x + 470, MAIN.y + 128, {
      bg: c.s6, size: 17, ...(popAt(this.age, 2.9) || { scale: 0.7 }),
    });
    // the population that did it
    const g = { x: MAIN.x + 16, y: MAIN.y + 162, w: 400, h: 108 };
    const field = { x: g.x + 8, y: g.y + 8, w: g.w - 16, h: g.h - 16 };
    drawGround(ctx, c, g, 'sand', t);
    for (const b of this._wide.b.slice().sort((p, q) => p.v - q.v)) {
      const p = beetlePos(field, b);
      drawBeetle(ctx, c, p.x, p.y, 0.58, shadeCol(c, b.gene), t, {
        phase: b.phase, gone: b.gone, pop: b.pop, walk: this._wide.running, dir: b.jx > 0 ? 1 : -1,
      });
    }
    if (this._wide.running) {
      const b = this._wide.birdAt(field, t);
      drawBird(ctx, c, b.x, b.y, 0.6, t, { mood: 'eat' });
    } else {
      drawTwig(ctx, c, MAIN.x + 462, MAIN.y + 74, MAIN.x + 636, MAIN.y + 70);
      drawBird(ctx, c, MAIN.x + 600, MAIN.y + 58, 0.6, t, { dir: -1, flap: 0.05 });
    }
    const s = this._wide.stats();
    pill(ctx, c, `after ${this._wide.gens}: ${meanPct(s)}% dark`, MAIN.x + 432, MAIN.y + 194, {
      bg: c.s5, size: 16, align: 'left',
    });
    pill(ctx, c, `took ${this._wide.eatN} of ${this._wide.n}`, MAIN.x + 432, MAIN.y + 230, {
      bg: c.s6, size: 15, align: 'left',
    });
    pill(ctx, c, 'the rest bred', MAIN.x + 432, MAIN.y + 262, { bg: c.s3, size: 15, align: 'left' });
  }

  // -- beat 5: the two sentences to keep ---------------------------------------------------------

  _drawKeep(ctx, c, t) {
    const w = 300;
    const ay = MAIN.y + 36;
    const cy = ay + 88;
    // mutations: random
    const ax = MAIN.x + 16;
    this._panel(ctx, c, ax, ay, w, 194, 'mutations are random', c.s1);
    pill(ctx, c, 'a slip aims at nothing', ax + w / 2, ay + 36, {
      bg: c.s1, size: 14, ...(popAt(this.age, 0.4) || {}),
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + i * 0.7;
      const r = 24 + (i % 3) * 11 + this._sparks * 12;
      const x = ax + w / 2 + Math.cos(a) * r * 1.4;
      const y = cy + Math.sin(a) * r * 0.6;
      const pop = clamp01((this._sparks - i * 0.05) / 0.3);
      ctx.save();
      ctx.globalAlpha *= pop;
      sparkle(ctx, x, y, 7, i % 3 === 0 ? c.s2 : c.s1);
      ctx.restore();
    }
    // the chart those slips produce: variants everywhere, never one colour
    const sl = this._slips.stats();
    drawStrip(ctx, c, ax + 22, ay + 128, w - 44, 34, sl.bins, sl.mean, null);
    pill(ctx, c, `born ${Math.round(sl.mean * 100)}% dark ${DOT} spread ${sl.sd.toFixed(2)}`,
      ax + w / 2, ay + 178, { bg: c.s1, size: 13 });
    // selection: not random
    const bx = MAIN.x + 336;
    this._panel(ctx, c, bx, ay, w, 194, 'selection is not random', c.s3);
    pill(ctx, c, 'the bird only removes', bx + w / 2, ay + 36, {
      bg: c.s3, size: 14, ...(popAt(this.age, 0.7) || {}),
    });
    const dx = bx + w / 2;
    for (let i = 0; i < 7; i++) {
      const a = -0.45 + (i / 6) * 2.3;
      const x0 = dx + Math.cos(a + Math.PI / 2) * 92;
      const y0 = cy + 8 + Math.sin(a + Math.PI / 2) * 44;
      ctx.strokeStyle = alpha(c.s3, 0.8);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + dx) / 2, (y0 + cy) / 2 - 10, dx + Math.cos(a + Math.PI / 2) * 20, cy - 2);
      ctx.stroke();
      drawBeetle(ctx, c, x0, y0, 0.5, shadeCol(c, 0.5 + (i % 2) * 0.3), t, {
        walk: false, dir: i < 3 ? 1 : -1,
      });
    }
    drawBeetle(ctx, c, dx, cy - 2, 0.95, shadeCol(c, 0.78), t, { walk: false });
    pill(ctx, c, 'nothing evolves because it needs to', MAIN.x + MAIN.w / 2, MAIN.y + 262, {
      bg: c.warning, size: 17, display: true, ...(popAt(this.age, 1.1) || {}),
    });
  }

  // -- the bench under the stage ------------------------------------------------------------------

  _drawFoot(ctx, c, t) {
    pill(ctx, c, 'what this nails', FOOT.x + 16, FOOT.y + 2, { bg: c.s5, size: 14, align: 'left' });
    const st = this.stage;
    const rows = {
      [S_VARY]: [['they differ, a little, every time', 's1'], ['the difference is copied, not chosen', 's7'],
        ['so it is there in the next generation', 's3']],
      [S_ATE]: [['on sand, the dark ones went first', 's6'], ['on bark, the pale ones went first', 's1'],
        ['neither run made a beetle paler', 'warning']],
      [S_CHOOSER]: [], [S_CASES]: [], [S_SENTENCE]: [], [S_KEEP]: [],
    }[st] || [];
    rows.forEach((r, i) => pill(ctx, c, r[0], FOOT.x + 300, FOOT.y + 40 + i * 30, {
      bg: c[r[1]], size: 15, align: 'left', ...(popAt(this.age, 0.3 + i * 0.5) || { scale: 0.7 }),
    }));
    if (st === S_CHOOSER) {
      pill(ctx, c, this._chooser === 'breeder' ? 'a breeder intends it' : 'nobody intends anything',
        FOOT.x + 300, FOOT.y + 46, { bg: this._chooser === 'breeder' ? c.s4 : c.s6, size: 16, align: 'left' });
      pill(ctx, c, 'the three conditions do the work', FOOT.x + 300, FOOT.y + 82, {
        bg: c.s3, size: 15, align: 'left', ...(popAt(this.age, 0.5) || {}),
      });
    } else if (st === S_CASES) {
      [['no variation: nothing to keep', c.s6, 0.3], ['too many slips: never a good match', c.s4, 0.7],
        ['no hunting: chance, and only chance', c.s5, 1.1]].forEach(([tag, col, at], i) => {
        pill(ctx, c, tag, FOOT.x + 300, FOOT.y + 40 + i * 30, {
          bg: col, size: 15, align: 'left', ...(popAt(this.age, at) || {}),
        });
      });
    } else if (st === S_SENTENCE) {
      pill(ctx, c, 'a predator, a drought or a mate', FOOT.x + 300, FOOT.y + 46, {
        bg: c.s6, size: 16, align: 'left', ...(popAt(this.age, 0.4) || {}),
      });
      pill(ctx, c, 'does the removing, not the choosing', FOOT.x + 300, FOOT.y + 80, {
        bg: c.good, size: 16, align: 'left', ...(popAt(this.age, 0.9) || {}),
      });
    } else if (st === S_KEEP) {
      pill(ctx, c, 'Kabir: and who decides that?', FOOT.x + 300, FOOT.y + 46, {
        bg: c.labelMuted, size: 15, align: 'left', ...(popAt(this.age, 0.3) || {}),
      });
      pill(ctx, c, 'nobody: the tape just copies', FOOT.x + 300, FOOT.y + 80, {
        bg: c.s3, size: 15, align: 'left', ...(popAt(this.age, 0.8) || {}),
      });
    }
    // Kabir, and the ask
    drawKabir(ctx, c, FOOT.x + 88, FOOT.y + 148,
      0.72, st === S_KEEP ? 'think' : st === S_SENTENCE ? 'oops' : 'proud', t);
    if (this._verdictAge >= 0) {
      const q = popAt(this._verdictAge, 0.1);
      pill(ctx, c, this._doneSay(), FOOT.x + 330, FOOT.y + 132, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, ASK[st] ?? ASK[S_VARY], FOOT.x + 330, FOOT.y + 132, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _doneSay() {
    if (this.stage === S_VARY) return 'the spread survived the breeding';
    if (this.stage === S_ATE) return 'both runs done: opposite ways';
    if (this.stage === S_CASES) return 'three cases, three charts';
    if (this.stage === S_SENTENCE) return 'twenty generations, and the pale ones won';
    return 'the sparks go everywhere, not anywhere';
  }
}
