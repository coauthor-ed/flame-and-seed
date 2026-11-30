/**
 * IslandSplitScene - blk-l08-05-04-s03 (observe). The Lens's own experiment:
 * two islands, hard seeds on one and soft on the other, a deep-time dial that
 * runs generations, and a test that brings the flocks together and counts
 * fertile young. Same seeds, or a tiny population, and the same dial.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Lens    - generations run fast, beaks are drawn to scale, only a few of
 *               the thousands of birds are drawn, and the test is a count of
 *               fertile young, not a look.
 *   1 Split   - hard seeds here, soft there. Run to 1 000, look at the beaks,
 *               test. Beaks differ; the test says one species.
 *   2 Deeper  - run to 10 000 and test again, then to 100 000 and test. The
 *               verdict crosses over; the log keeps both counts.
 *   3 Same    - reset with the same seeds on both islands, both populations
 *               large. Run to 100 000: the two stay nearly the same.
 *   4 Tiny    - reset, same seeds, island B down to twenty birds. Its allele
 *               bar wanders by chance alone.
 *
 * Canvas: the flocks move, the allele bars slide, the sea falls for the test,
 * and the young hatch one at a time. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, rr, font, mix, drawClockIcon, darken,
} from '../shared/StoryKit.js';
import {
  Archipelago, drawSea, drawIsland, drawSeedPatch, drawFinch, drawChick, drawAlleleBar,
  drawGenCounter, drawFertileBar, drawCoin, drawPairSlots, drawBeakPair, ARROW, PAIRS, SEEDS, RUNS,
} from './IslandSplitKit.js';

const S_LENS = 0, S_SPLIT = 1, S_DEEPER = 2, S_SAME = 3, S_TINY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_DEEPER, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_TINY, dwellMs: null }],
];

/** Where each beat starts the world, and what it asks for. */
const BEAT_SETUP = {
  [S_LENS]: { seeds: 'split', tiny: false, gen: 1000 },
  [S_SPLIT]: { seeds: 'split', tiny: false, gen: 1000 },
  [S_DEEPER]: { seeds: 'split', tiny: false, gen: 10000 },
  [S_SAME]: { seeds: 'same', tiny: false, gen: 100000 },
  [S_TINY]: { seeds: 'same', tiny: true, gen: 100000 },
};

/** The two island cards, and the test bench under them. */
const CARD = { y: 66, h: 230, w: 320, ax: 14, bx: 346 };
const LOG = { x: 14, y: 304, w: 652, h: 68 };
const BENCH = { x: 14, y: 380, w: 652, h: 134 };

const COL_A = 's4', COL_B = 's7';
/** Waterline of each island card's little sea, and the mound it sits in. */
const ART = { top: 200, bot: 244, base: 228, mw: 224, mh: 58 };
/** Three birds per island: dx from the mound centre, and how deep they stand. */
const BIRDS = [[-62, 0], [-2, -1], [58, 0]];

export class IslandSplitScene extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two islands of finches, one eating hard seeds and one soft seeds, with a dial that runs generations. After ' +
    '1 000 generations the beaks differ by about one millimetre and all ten pairings give fertile young, so they ' +
    'are still one species. At 100 000 generations the beaks differ by six millimetres and only one pairing in ' +
    'ten gives fertile young: two species. With the same seeds on both islands and both populations large, the ' +
    'two stay within half a millimetre of each other after 100 000 generations and are still one species. With ' +
    'island B down to twenty birds, its allele frequency swings the whole way by chance alone.';

  static CONTROLS = [
    {
      type: 'select', id: 'seeds', label: 'Seeds:',
      options: [{ value: 'split', label: 'hard here, soft there' }, { value: 'same', label: 'same on both' }],
    },
    {
      type: 'select', id: 'pop', label: 'Birds:',
      options: [{ value: 'large', label: 'many on both' }, { value: 'tiny', label: 'twenty on island B' }],
    },
    {
      type: 'select', id: 'gen', label: 'Run to:',
      options: RUNS.map((r) => ({ value: String(r.gen), label: r.gen.toLocaleString('en').replace(/,/g, ' ') })),
    },
    { type: 'button', id: 'run', label: 'Run the generations' },
    { type: 'button', id: 'test', label: 'Test interbreeding' },
  ];

  constructor(container, config) {
    super(container, config);
    this._arc = new Archipelago(7);
    this._gen = 1000;
    this._log = [];
    this._seen = new Set();
    this._lastFert = -1;
    this._doneAt = -1;
    this._runPop = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'generations run fast', sub: '100 000 generations in about 4 s' },
      { icon: (g, x, y) => drawBeakPair(g, c, x - 2, y), text: 'beak depth 6 to 12 mm', sub: 'a real ground finch, to scale' },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 4; i++) {
            g.beginPath();
            g.arc(x - 13 + i * 9, y + (i % 2 ? 4 : -4), 3.2, 0, Math.PI * 2);
            g.fillStyle = i % 2 ? c.s1 : c.s4;
            g.fill();
          }
        },
        text: 'only three birds drawn', sub: 'the island holds 2 000',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    const s = BEAT_SETUP[stage] ?? BEAT_SETUP[S_SPLIT];
    this._arc.reset({ seeds: s.seeds, tiny: s.tiny });
    this._gen = s.gen;
    this._log = [];
    this._seen = new Set();
    this._lastFert = -1;
    this._doneAt = -1;
    this._runPop = 0;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._arc.busy; }

  getControlValue(id) {
    if (id === 'seeds') return this._arc.seedsKey;
    if (id === 'pop') return this._arc.tiny ? 'tiny' : 'large';
    if (id === 'gen') return String(this._gen);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'seeds' || id === 'pop') {
      const seeds = id === 'seeds' ? String(value) : this._arc.seedsKey;
      const tiny = id === 'pop' ? value === 'tiny' : this._arc.tiny;
      this._arc.reset({ seeds, tiny });
      this._log = [];
      this._seen = new Set();
      this._lastFert = -1;
      this._doneAt = -1;
    } else if (id === 'gen') {
      this._gen = Number(value);
    } else if (id === 'run') {
      this._runPop = 0.0001;
      this._arc.runTo_(this._gen);
    } else if (id === 'test') {
      this._arc.test();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    this._runPop = Math.max(0, this._runPop - d * 4);
    if (this._doneAt > 0 && this._doneAt < 1.4) this._doneAt += d;
    const e = this._arc.step(d);
    if (e === 'test-done' && this._doneAt < 0) {
      this._doneAt = 0.0001;
      const v = this._arc.verdict;
      this._log.push({ gen: this._arc.gens, fert: this._arc.fert, tag: v.tag, key: v.key });
      if (this._seen.size && !this._seen.has(v.key)) this.celebrate(BENCH.x + BENCH.w - 130, 434, 26);
      this._seen.add(v.key);
      this._lastFert = this._arc.fert;
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._arc.busy; }

  pointerUp(p) {
    if (this.stage === S_LENS || this._arc.busy) return;
    const hitA = Math.abs(p.x - (CARD.ax + CARD.w / 2)) < 150 && p.y > 120 && p.y < 240;
    const hitB = Math.abs(p.x - (CARD.bx + CARD.w / 2)) < 150 && p.y > 120 && p.y < 240;
    if (!hitA && !hitB) return;
    this._arc.reset({ seeds: this._arc.seedsKey, tiny: hitB ? !this._arc.tiny : false });
    this._log = [];
    this._seen = new Set();
    this._doneAt = -1;
    this.requestUiUpdate?.();
  }

  // -- Draw ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const seeds = SEEDS[this._arc.seedsKey];
    const phase = this._arc.phase === 'run' ? 'generations running' : this._arc.phase === 'test' ? 'the sea falls' : null;
    pill(ctx, c, seeds.short, 16, 30, { bg: c.s5, size: 14, align: 'left' });
    if (phase) pill(ctx, c, phase, W / 2, 30, { bg: c.accent, size: 14 });
    drawGenCounter(ctx, c, W - 14, 20, this._arc.gens, { pop: this._runPop });

    this._drawIslandCard(ctx, c, t, CARD.ax, 'A', seeds.aTag, this._arc.a, COL_A, seeds, 0);
    this._drawIslandCard(ctx, c, t, CARD.bx, 'B', seeds.bTag, this._arc.b, COL_B, seeds, 1);
    this._drawLog(ctx, c);
    this._drawBench(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawHint(ctx, c, t);
  }

  _drawIslandCard(ctx, c, t, x, letter, seedTag, pop, colKey, seeds, i) {
    const w = CARD.w, y = CARD.y;
    drawCard(ctx, c, x, y, w, CARD.h);
    pill(ctx, c, `island ${letter}`, x + 16, y + 22, { bg: c[colKey], size: 15, align: 'left' });
    pill(ctx, c, seedTag, x + w - 16, y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pop.n.toLocaleString('en').replace(/,/g, ' ')} birds`, x + 16, y + 46);

    // the little world: sea, island, seed patch, three birds
    const cx = x + w / 2;
    drawSea(ctx, c, x + 6, x + w - 6, ART.top, ART.bot, t, this._arc.seaLevel);
    const isl = drawIsland(ctx, c, cx, ART.base, ART.mw, ART.mh, { seed: 11 + i * 3, n: 4 });
    const kind = seedTag.startsWith('hard') ? 'hard' : seedTag.startsWith('soft') ? 'soft' : 'mixed';
    drawSeedPatch(ctx, c, cx - 78, ART.base - 44, kind, 1.15);
    const mm = pop.mm;
    BIRDS.forEach(([dx], k) => {
      const gy = isl.surface(dx) + ART.mh * 0.44;
      const bob = Math.sin(t * 1.6 + k * 2.1 + i * 1.3) * 1.4;
      drawFinch(ctx, c, cx + dx, gy + bob - 12, 1, mm + (k - 1) * 0.55, c[colKey], t, {
        flip: k === 2, mood: this._arc.phase === 'test' ? 'happy' : 'calm',
      });
    });

    // readouts: the allele bar, then the number beside it (never on it)
    drawAlleleBar(ctx, c, x + 116, y + 180, 184, 14, pop.shown);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(`allele ${Math.round(pop.shown * 100)}%`, x + 16, y + 187);
    pill(ctx, c, `mean beak ${mm.toFixed(1)} mm`, x + 16, y + 214, { bg: c.labelMuted, size: 15, align: 'left' });
  }

  _drawLog(ctx, c) {
    drawCard(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h);
    pill(ctx, c, 'your tests', LOG.x + 16, LOG.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    if (!this._log.length) {
      pill(ctx, c, 'none yet', LOG.x + 130, LOG.y + 46, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    let x = LOG.x + 118;
    this._log.forEach((r, i) => {
      const gen = r.gen.toLocaleString('en').replace(/,/g, ' ');
      const v = r.key === 'one' ? c.good : r.key === 'blurry' ? c.warning : c.bad;
      x += pill(ctx, c, `${gen}  ${ARROW}  ${r.fert}/${PAIRS} fertile`, x, LOG.y + 46, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
      x += pill(ctx, c, r.tag, x, LOG.y + 46, { bg: v, size: 14, align: 'left', ...(popAt(this.age, 0.1 + i * 0.3) || { scale: 0.6 }) }).w + 8;
    });
  }

  _drawBench(ctx, c, t) {
    drawCard(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h);
    pill(ctx, c, 'the test', BENCH.x + 16, BENCH.y + 20, { bg: c.accent, size: 15, align: 'left' });

    const v = this._arc.verdict;
    if (this._arc.phase === 'test' || this._arc.tested) {
      drawFertileBar(ctx, c, BENCH.x + 20, BENCH.y + 46, 210, 15, this._arc.fertShown);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${this._arc.fertShown} of ${PAIRS} fertile young`, BENCH.x + 20, BENCH.y + 84);
      const pop = popAt(Math.max(0, this._doneAt), 0);
      pill(ctx, c, v.tag, BENCH.x + 128, BENCH.y + 112, { bg: c[v.col], size: 17, ...(pop || { scale: 0.6 }) });
    } else {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('ten pairings, brought together', BENCH.x + 20, BENCH.y + 52);
      ctx.fillText('no test yet', BENCH.x + 20, BENCH.y + 78);
    }

    drawPairSlots(ctx, c, BENCH.x + 300, BENCH.y + 12, {
      t, mmA: this._arc.mmA, mmB: this._arc.mmB, shown: this._arc.fertShown,
      fert: this._arc.fert, inTest: this._arc.phase === 'test', colA: COL_A, colB: COL_B,
    });
  }

  _drawHint(ctx, c, t) {
    if (this._arc.busy) return;
    const target = (BEAT_SETUP[this.stage] ?? BEAT_SETUP[S_SPLIT]).gen;
    const genLabel = target >= 100000 ? '100 000' : target >= 10000 ? '10 000' : '1 000';
    let text = null;
    if (this._arc.gens === 0) text = `run to ${genLabel} generations`;
    else if (this._arc.gens < target) text = `now run to ${genLabel}`;
    else if (!this._arc.tested) text = 'now test interbreeding';
    else if (this.stage === S_TINY) text = 'chance moved the allele bar';
    else if (this.stage === S_DEEPER) text = 'the count decides, not the beaks';
    else if (this.stage === S_SAME) text = 'same seeds: the two stay alike';
    else if (this._arc.fert >= 8) text = 'beaks apart, still one species';
    if (!text) return;
    pill(ctx, c, text, W / 2, 30, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
