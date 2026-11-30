/**
 * GrowTheColonyScene-flow-labelled - blk-l07-03-03-s04 (explain). The same
 * bench, replayed one paragraph at a time: the flow washes the signal away,
 * still water lets it build, the coat merges into a biofilm, the mat shields
 * the cells inside it, and the census counts across kinds.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Fast flow - the signal each cell leaks is carried away at once, so the
 *                 concentration at the surface stays thin; on a clean, smooth
 *                 surface the switch may never flip and the cells live as
 *                 loners.
 *   1 Still water - the signal builds; past threshold the switch flips; the
 *                 coat of sugars and proteins merges into a mat glued to the
 *                 surface. A biofilm: plaque, the slime on a sheltered stone
 *                 in a stream, the film in a hospital tube.
 *   2 Inside the mat - the antibiotic gets in slowly and the cells deep in
 *                 are short of food, so they grow slowly and are hard to
 *                 kill. Plaque is scraped, not rinsed.
 *   3 The census - Bassler's proposal: several signal molecules, some for your
 *                 own kind and one shared, counting every bacterium of any
 *                 species.
 *   4 The nails - flow washes it away, still water lets it build, and past the
 *                 threshold a shared slime makes a protected mat.
 *
 * Canvas: the flow sweeps, the signal haze grows, the mat thickens and the
 * antibiotic dots creep down through it - the paragraph's own motion. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, alpha } from '../shared/StoryKit.js';
import {
  FLOW, THRESH, drawBench, drawFlow, drawHaze, drawThreshold,
  drawSlime, drawColony, drawCell, drawCellX, drawAntibiotics, drawSurfaceTile,
  Replay, cardTitle,
} from './ColonyKit.js';

const S_FAST = 0, S_STILL = 1, S_INSIDE = 2, S_CENSUS = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_FAST, dwellMs: null }],
  [{ idx: S_STILL, dwellMs: null }],
  [{ idx: S_INSIDE, dwellMs: null }],
  [{ idx: S_CENSUS, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BENCH = { x: 24, y: 74, w: 396, h: 236 };
const STONE = BENCH.y + BENCH.h;
const CARD = { x: 436, y: 74, w: 228, h: 306 };
const CARD2 = { x: 436, y: 396, w: 228, h: 104 };
const STRIP = { x: 24, y: 386, w: 396, h: 114 };
const DUR = 3.8;
const LAST_POP = 3.4;          // the last chip of a beat lands here

/** Per beat: the flow the paragraph describes, and the chips it names. */
const BEATS = [
  { flow: 'fast', dur: 3.2, tags: [
    ['carried away at once', 'accent'],
    ['the switch may not flip', 'labelMuted'],
    ['on a clean, smooth surface', 'labelMuted'],
    ['the cells live as loners', 'labelMuted'] ] },
  { flow: 'none', dur: DUR, tags: [
    ['the signal builds', 'accent'],
    ['past threshold', 'good'],
    ['sugars and proteins', 'good'],
    ['the coats merge', 'broth'],
    ['a biofilm', 'good'] ] },
  { flow: 'none', dur: DUR, tags: [
    ['gets in slowly', 'bad'],
    ['deep cells: short of food', 'warning'],
    ['hard to kill', 'bad'],
    ['scraped, not rinsed', 'accent'] ] },
  { flow: 'none', dur: DUR, tags: [
    ['own kind: two signals', 's3'],
    ['one shared signal', 's5'],
    ['counts across kinds', 'accent'],
    ['a chemical census', 'good'] ] },
  { flow: 'none', dur: DUR, tags: [
    ['flow washes it away', 'accent'],
    ['still water builds it', 'accent'],
    ['past threshold: a mat', 'good'],
    ['protected and stuck', 'broth'] ] },
];

/** The two lines the strip carries on each beat that is not the three-surface one. */
const STRIP_LINES = {
  0: [['carried away at once', 'accent'], ['on a clean surface, none here', 'labelMuted']],
  2: [['the mat shields what is inside', 'bad'], ['the antibiotic gets in slowly', 'warning']],
  3: [['two kinds, one shared signal', 's5'], ['read by many species, it seems', 'good']],
  4: [['flow washes it away', 'accent'], ['still water lets it build', 'good']],
};

/** Head, one line, and the foot note for the small card. */
const CARD2_LINES = [
  ['the signal leaves', 'fast flow carries it away', '40 units: the switch'],
  ['the switch flips', 'the coat genes come on', 'a mat of sugars + proteins'],
  ['the mat shields', 'the antibiotic gets in slowly', 'scraped, not rinsed'],
  ['two kinds, one count', 'both kinds read it', 'Bassler, Princeton'],
  ['a quorum in a crevice', 'a biofilm, stuck down', 'glued to the surface'],
];

export class GrowTheColonySceneFlowLabelled extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The same clean stone surface replayed one step at a time. In fast flow the leaked signal is carried away at once, ' +
    'so the concentration at the surface stays thin; on a clean, smooth surface the switch may never flip and the ' +
    'cells live as loners. In still water the signal builds until it crosses the threshold, the switch flips, and the ' +
    'cells secrete a coat of sugars and proteins that merges into a slime mat glued to the surface - a biofilm, ' +
    'whether it is plaque on a tooth, slime on the sheltered downstream face of a stone in a stream, or the film in a ' +
    'hospital tube. Inside that mat the antibiotic gets in slowly, and cells deep in the mat are short of food and ' +
    'oxygen, so they grow slowly and are hard to kill: plaque has to be scraped, not rinsed. Bassler proposed that ' +
    'many bacteria speak several signal molecules, some for their own kind and one shared, which seems to be made ' +
    'and read by many species - a chemical census.';

  static CONTROLS = [
    { type: 'select', id: 'flow', label: 'Flow:', options: [
      { value: 'fast', label: 'fast' },
      { value: 'slow', label: 'slow' },
      { value: 'none', label: 'still' },
    ] },
    { type: 'button', id: 'again', label: 'Play it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rep = new Replay();
    this._flow = 'fast';
    this._celebrated = false;
  }

  enter(stage) {
    const b = BEATS[stage] ?? BEATS[0];
    this._flow = b.flow;
    this._rep.reset(b.dur);
    this._celebrated = false;
  }

  isControlHidden(id) { return this.stage === S_CENSUS && id === 'flow'; }
  isControlDisabled() { return this._rep.busy(); }
  getControlValue(id) { return id === 'flow' ? this._flow : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'flow') {
      this._flow = value;
      this._rep.play();
    } else if (id === 'again') {
      this._rep.play();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._rep.step(d);
    if (this.stage === S_NAILS && !this._rep.busy() && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(BENCH.x + BENCH.w / 2, STONE - 20, 28);
    }
  }

  busy() { return this._rep.busy() || this.age < LAST_POP + 0.4; }

  // -- paint ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawBench(ctx, c, t);
    this._drawCard(ctx, c, t);
    this._drawStrip(ctx, c, t);
    this._drawCard2(ctx, c, t);
  }

  /** The signal the beat is showing: it builds over the first part of the reveal. */
  _signal() {
    const b = BEATS[this.stage] ?? BEATS[0];
    const u = this._rep.part(0.55);
    if (this._flow === 'fast') return 11 * u;
    if (this._flow === 'slow') return 49 * u;
    return 112 * u;
  }

  _drawBench(ctx, c, t) {
    const u = this._rep.u;
    const sig = this._signal();
    const crossed = sig >= THRESH;
    drawBench(ctx, c, { box: BENCH });
    drawHaze(ctx, c, BENCH, sig, this._flow === 'fast' ? FLOW.fast.px : 0, t);
    if (this.stage === S_FAST) drawFlow(ctx, c, BENCH, FLOW.fast.px, t);
    else if (this._flow === 'fast') drawFlow(ctx, c, BENCH, FLOW.fast.px, t);
    drawThreshold(ctx, c, BENCH);
    const shielded = this.stage === S_INSIDE;
    if (this.stage === S_CENSUS) this._drawCensus(ctx, c, t, crossed);
    else if (!shielded) {
      drawColony(ctx, c, BENCH, { cells: crossed ? 28 : 12 + 16 * u, crossed, t });
    }
    const slime = crossed ? Math.min(1, (this._rep.u - 0.55) / 0.35) : 0;
    drawSlime(ctx, c, BENCH, slime, t);
    if (shielded && crossed) {
      const stop = drawAntibiotics(ctx, c, BENCH, Math.max(0, (u - 0.45) / 0.55), t);
      // the antibiotic gets in slowly, so the front is not a wall: most of the
      // cells above it give up, a few hold on, and a few below it do not
      const base = BENCH.y + BENCH.h;
      for (let i = 0; i < 14; i++) {
        const x = BENCH.x + 30 + i * ((BENCH.w - 60) / 13);
        const y = base - 11 - (i % 2) * 10;
        const gave = y < stop ? i % 3 !== 1 : i % 4 === 0;
        if (gave) drawCellX(ctx, c, x, y, 5.2, t, i);
        else drawCell(ctx, c, x, y, 5.2, { t, ph: i, mood: 'smile', coat: true });
      }
    }
    pill(ctx, c, this._flow === 'fast' ? 'fast flow' : this._flow === 'slow' ? 'slow flow' : 'still water',
      BENCH.x + BENCH.w / 2, BENCH.y + 42, { bg: this._flow === 'fast' ? c.accent : c.labelMuted, size: 15 });
    if (crossed && this.stage !== S_CENSUS) {
      pill(ctx, c, 'a mat of sugars and proteins', BENCH.x + BENCH.w / 2, STONE - 74, { bg: c.broth, size: 15 });
    }
  }

  /**
   * The census: two species on one surface, each leaking a signal only its own
   * kind reads, and one shared signal that every cell of either kind reads.
   */
  _drawCensus(ctx, c, t, crossed) {
    const base = BENCH.y + BENCH.h;
    const n = 12;
    const dx = (BENCH.w - 56) / (n - 1);
    const y = base - 11;
    for (let i = 0; i < n; i++) {
      const x = BENCH.x + 28 + i * dx;
      const col = i % 2 ? c.s4 : c.s3;
      // its own signal, which only reaches its own kind
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.arc(x - 4 + k * 8, y - 17 - k * 5, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = alpha(col, 0.9);
        ctx.fill();
      }
      drawCell(ctx, c, x, y, 5.6, { col, t, ph: i * 1.7, mood: crossed ? 'smile' : 'flat', coat: crossed });
    }
    // the shared signal, one lane over both kinds, with a thread to every cell
    const ly = y - 52;
    ctx.save();
    ctx.strokeStyle = alpha(c.s5, 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    for (let i = 0; i < n; i++) {
      const x = BENCH.x + 28 + i * dx;
      ctx.beginPath();
      ctx.moveTo(x, ly + 5);
      ctx.lineTo(x, y - 26);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(BENCH.x + 28, ly);
    ctx.lineTo(BENCH.x + 28 + (n - 1) * dx, ly);
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const px = BENCH.x + 40 + i * ((BENCH.w - 80) / 4);
      ctx.beginPath();
      ctx.arc(px, ly, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = c.s5;
      ctx.fill();
    }
    pill(ctx, c, 'one signal, read by both kinds', BENCH.x + BENCH.w / 2, ly - 16, { bg: c.s5, size: 14 });
  }

  /** The beat's own words, as chips that pop in one by one. */
  _drawCard(ctx, c, t) {
    const b = BEATS[this.stage] ?? BEATS[0];
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    cardTitle(ctx, c, CARD.x + 16, CARD.y + 16, `step ${this.stage + 1} of 5`);
    b.tags.forEach(([text, tone], i) => {
      const q = popAt(this.age, 0.4 + i * 0.55);
      if (q) pill(ctx, c, text, CARD.x + CARD.w / 2, CARD.y + 54 + i * 44, { bg: c[tone], size: 15, ...q });
    });
  }

  /**
   * The strip under the bench. On the still-water beat it carries the three
   * surfaces the slide names as biofilms; on the others it carries the one
   * line the paragraph ends on.
   */
  _drawStrip(ctx, c, t) {
    if (this.stage === S_STILL) {
      const tiles = [
        { kind: 'tooth', label: 'plaque' },
        { kind: 'stone', label: 'sheltered stone' },
        { kind: 'tube', label: 'hospital tube' },
      ];
      tiles.forEach((tile, i) => {
        const q = popAt(this.age, 2.3 + i * 0.3);
        if (!q) return;
        drawSurfaceTile(ctx, c, STRIP.x + 8 + i * 130, STRIP.y, 120, STRIP.h, tile.kind, {
          label: tile.label, pop: q, alpha: q.alpha, bg: c.broth,
        });
      });
      return;
    }
    const lines = STRIP_LINES[this.stage] || [];
    const q = popAt(this.age, 1.4);
    if (!q) return;
    lines.forEach(([text, tone], i) => {
      pill(ctx, c, text, STRIP.x + STRIP.w / 2, STRIP.y + 30 + i * 38, { bg: c[tone], size: 15, ...q });
    });
  }

  /** What the beat says the cell does, and the one line the slide ends on. */
  _drawCard2(ctx, c, t) {
    drawCard(ctx, c, CARD2.x, CARD2.y, CARD2.w, CARD2.h);
    const lines = CARD2_LINES[this.stage] || [];
    cardTitle(ctx, c, CARD2.x + 16, CARD2.y + 16, lines[0] ?? '');
    const q = popAt(this.age, 1.2);
    if (!q) return;
    pill(ctx, c, lines[1] ?? '', CARD2.x + CARD2.w / 2, CARD2.y + 56, { bg: c.raised, ink: c.label, size: 14, ...q });
    pill(ctx, c, lines[2] ?? '', CARD2.x + CARD2.w / 2, CARD2.y + 84, { bg: c.raised, ink: c.label, size: 14, ...q });
  }
}
