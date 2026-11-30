/**
 * MeiosisShuffleScene-no-crossing - blk-l08-03-02-s05 (what-if). Kabir turns
 * crossing over off and his good genes stay chained to the bad ones; he turns
 * it on and the chain breaks.
 *
 * Beats (the slide's STEP ids, splitSteps() counts 3):
 *   0 setup - "Predict first": a grandparent's chromosome with four gene
 *             beads on it, two useful spellings and two harmful ones, all
 *             chained. The dial is hidden, and the learner must commit to
 *             what a child's chromosome will look like before it appears.
 *   1 run   - "Turn the dial". OFF: the child's chromosome is a whole copy of
 *             the grandparent's, bead for bead, chain intact, so a useful
 *             spelling can never leave a harmful one. ON: a crossover lands
 *             between the useful half and the harmful half, and the child gets
 *             the grandparent's useful spellings followed by the other parent's
 *             half, drawn in the other shade and in a neutral bead colour: those
 *             are that parent's spellings, and moving them across does not
 *             certify them. One meiosis cutting here does not mean every one
 *             does, which is what the nails beat adds.
 *   2 nails - what it nails: the chain is the linkage, crossing over breaks
 *             it, and the rate of crossovers along a chromosome is what the
 *             first gene maps were measured in.
 *
 * Canvas: the copy arriving and the chain being cut are motion; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, darken, lighten, font, rr, ellipse, leader } from '../shared/StoryKit.js';
import {
  G, BOOK, MOTHER, FATHER, TIMES, TICK, CROSS, ARROW,
  drawRoom, drawDial, drawChainChrom, drawTick, drawKabir, drawLock,
} from './MeiosisKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CHR_LEN = 226;
const GRAND_Y = 196, CHILD_Y = 306;
const COPY_S = 1.3;                      // how long the inheritance takes
const GENE_BEADS = [true, true, false, false];
/**
 * With the dial on, the child keeps the grandparent's useful half and takes
 * the other half from the other parent, so those two beads are that person's
 * own spellings, not ours to call: null draws them neutral. Painting them all
 * green claimed the crossover had cleaned the chromosome, which is not what
 * moving a stretch of someone else's chromosome does.
 */
const SWAPPED_BEADS = [true, true, null, null];

export class MeiosisShuffleSceneNoCrossing extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if in which crossing over is a dial. A grandparent\'s chromosome carries four gene beads: two useful ' +
    'spellings followed by two harmful ones, all chained along it. With crossing over off, the chromosome a child ' +
    'receives is that whole chromosome unchanged, bead for bead, so the useful spellings can never travel without ' +
    'the harmful ones beside them. With crossing over on, a swap lands between the useful half and the harmful half, ' +
    'and the child receives the grandparent\'s useful spellings followed by the other parent\'s half after the cut, ' +
    'which carries that parent\'s own spellings, useful or not. Crossing over moves a stretch of one person\'s ' +
    'chromosome into another\'s; it does not make what is on it safe. What it does is separate genes that sit on the ' +
    'same chromosome, so that a useful spelling need not travel with a harmful one. Whether any given meiosis cuts ' +
    'between them is another matter: the closer together two genes sit, the less often a crossover lands between them.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Crossing over: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Crossing over: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Inherit again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._on = false;
    this._dialled = false;
    this._t = COPY_S;
    this._won = false;
    this._age2 = COPY_S;
  }

  enter(stage) {
    this._dialled = stage !== S_SETUP;
    this._t = stage === S_SETUP ? COPY_S : 0;
    this._age2 = COPY_S;
    if (stage === S_SETUP) {
      this._on = false;
      this.mode = 'off';
      this._won = false;
    } else if (this._t === 0) {
      this._play();
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this._on = id === 'on';
      this.mode = id;
      this._dialled = true;
      this._t = 0;
    } else if (id === 'again') {
      this._t = 0;
    }
    this._play();
    this.requestUiUpdate?.();
  }

  _play() { this._t = 0; }

  update(d) {
    if (this._t < COPY_S) {
      this._t += d;
      if (this._on && this._t >= 1.0 && !this._won) {
        this._won = true;
        this.celebrate(G.cx, CHILD_Y - 40);
      }
    }
    if (this._age2 < 1.6) this._age2 += d;
  }

  busy() { return this._t < COPY_S; }

  // -- drawing -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawRoom(ctx, c, { t, bench: false });
    this._drawField(ctx, c, t);
    this._drawCard(ctx, c, t);
  }

  _drawField(ctx, c, t) {
    const u = Math.min(1, this._t / COPY_S);
    const copyU = this._on ? Math.min(1, u / 0.62) : u;
    const cutU = this._on ? Math.max(0, (u - 0.5) / 0.35) : 0;
    // the grandparent's chromosome, whole
    drawChainChrom(ctx, c, G.cx, GRAND_Y, CHR_LEN, { genes: GENE_BEADS, arrive: 1 });
    pill(ctx, c, 'a grandparent\'s chromosome', G.cx, GRAND_Y - 30, { bg: c.labelMuted, size: 14 });
    // the copy travelling down into the child
    const cy = GRAND_Y + (CHILD_Y - GRAND_Y) * Math.min(1, u * 1.25);
    if (u < 1) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawChainChrom(ctx, c, G.cx, cy, CHR_LEN, {
        genes: GENE_BEADS, arrive: 1, mixed: false,
      });
      ctx.restore();
      leader(ctx, G.cx, cy + 16, G.cx, CHILD_Y - 18, c.glass, 0.5);
    }
    // on the setup beat the child's chromosome is not drawn at all: the
    // learner commits to a prediction before the answer is on screen
    if (this.stage === S_SETUP) {
      ctx.save();
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      rr(ctx, G.cx - CHR_LEN / 2, CHILD_Y - 10, CHR_LEN, 20, 10);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, '?', G.cx, CHILD_Y, { bg: c.raised, ink: c.label, size: 15 });
    } else {
    drawChainChrom(ctx, c, G.cx, CHILD_Y, CHR_LEN, {
      genes: this._on ? SWAPPED_BEADS : GENE_BEADS,
      mixed: this._on,
      arrive: this._on ? Math.max(0, (u - 0.5) / 0.5) : copyU,
      cut: this._on ? 1 : -1,
      cutU,
    });
    }
    pill(ctx, c, this.stage === S_SETUP ? 'the child\'s, one day' : 'the child\'s', G.cx, CHILD_Y + 30, { bg: c.labelMuted, size: 14 });
    if (this._on && cutU > 0.2 && this.stage !== S_SETUP) {
      pill(ctx, c, 'crossover', G.cx + 4, (GRAND_Y + CHILD_Y) / 2, { bg: c.warning, size: 14 });
    }
    this._drawKabir(ctx, c, t, u);
  }

  _drawKabir(ctx, c, t, u) {
    const mood = !this._dialled ? 'think' : this._on ? 'oops' : 'proud';
    // his shoulders, so the head is not floating: a shirt and a collar
    const shirt = mix(c.s1, c.bgSurface, 0.42);
    ctx.save();
    rr(ctx, 92 - 52, 444, 104, 76, 20);
    ctx.fillStyle = darken(shirt, 0.4);
    ctx.fill();
    rr(ctx, 92 - 52, 440, 104, 76, 20);
    ctx.fillStyle = shirt;
    ctx.fill();
    rr(ctx, 92 - 14, 440, 28, 12, 5);
    ctx.fillStyle = lighten(shirt, 0.35);
    ctx.fill();
    ctx.restore();
    drawKabir(ctx, c, 92, 456, 0.8, mood, t);
    const q = popAt(this._age2, 0.2);
    if (!q) return;
    const line = !this._dialled
      ? 'predict first'
      : this._on ? 'the chain breaks' : 'chains to bad';
    pill(ctx, c, line, 188, 424, { bg: this._on ? c.warning : c.accent, size: 14, align: 'left', ...q });
  }

  _drawCard(ctx, c, t) {
    const { x, y, w } = BOOK;
    const cx = x + w / 2;
    const u = Math.min(1, this._t / COPY_S);
    if (this.stage === S_SETUP) {
      rr(ctx, cx - 100, y + 56, 200, 78, 10);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
      drawLock(ctx, c, cx, y + 95);
      pill(ctx, c, 'like a grandparent\'s?', cx, y + 160, { bg: c.accent, size: 15 });
      pill(ctx, c, 'useful and harmful', cx, y + 194, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'ride together', cx, y + 226, { bg: c.labelMuted, size: 14 });
      return;
    }
    pill(ctx, c, 'crossing over', cx, y + 26, { bg: c.labelMuted, size: 14 });
    drawDial(ctx, c, cx, y + 74, this._on);
    const p = popAt(this._age2, 0.35);
    if (this._on) {
      if (p) pill(ctx, c, 'chain broken', cx, y + 138, { bg: c.warning, size: 16, ...p });
      if (p) pill(ctx, c, 'a useful spelling, no longer chained', cx, y + 176, { bg: c.good, size: 15, ...p });
      pill(ctx, c, 'the other parent\'s half comes too', cx, y + 216, { bg: c.raised, ink: c.label, size: 14 });
      this._drawMap(ctx, c, cx, y + 250, true);
    } else {
      if (p) pill(ctx, c, 'one whole chromosome', cx, y + 138, { bg: c.raised, ink: c.label, size: 15, ...p });
      if (p) pill(ctx, c, 'good chained to bad', cx, y + 176, { bg: c.bad, size: 15, ...p });
      pill(ctx, c, 'Kabir\'s world', cx, y + 216, { bg: c.raised, ink: c.label, size: 14 });
      this._drawMap(ctx, c, cx, y + 250, false);
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this._age2, 0.6);
      if (q) pill(ctx, c, this._on ? 'this time, unchained' : 'a good spelling, chained', cx, y + 344, { bg: this._on ? c.good : c.bad, size: 15, ...q });
      if (q) pill(ctx, c, 'crossovers per unit', cx, y + 382, { bg: c.raised, ink: c.label, size: 15, ...q });
      if (q) pill(ctx, c, 'the first gene maps', cx, y + 418, { bg: c.labelMuted, size: 14, ...q });
    }
  }

  /**
   * The last line of the nails beat: the rate of crossovers along a
   * chromosome is what the first gene maps were measured in, so a
   * chromosome with crossover marks on it is drawn as a ruler.
   */
  _drawMap(ctx, c, cx, y, on) {
    const w = 176, h = 12;
    rr(ctx, cx - w / 2, y - h / 2, w, h, 6);
    ctx.fillStyle = alpha(c.stroke, 0.7);
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const tx = cx - w / 2 + (i * w) / 4;
      ctx.beginPath();
      ctx.moveTo(tx, y - h / 2 - 7);
      ctx.lineTo(tx, y + h / 2 + 7);
      ctx.stroke();
    }
    ctx.restore();
    pill(ctx, c, on ? 'crossovers: map units' : 'no crossovers: no map', cx, y + 28, { bg: c.raised, ink: c.label, size: 14 });
  }
}
