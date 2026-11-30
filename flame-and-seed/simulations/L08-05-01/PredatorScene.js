/**
 * PredatorScene - blk-l08-05-01-s02 (observe). The whole hunt, in the order the
 * slide asks for it: hunt pale sand for twenty generations and watch the colour
 * chart, move the ground to dark bark and hunt twenty more, set the copying
 * slips to zero and then to plenty, and finally watch a generation with no
 * hunting at all.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Lens   - the honesty card: seen from above, a generation every 1.25 s,
 *              the colour spread drawn true.
 *   1 Sand    - forty beetles on pale sand. Hunt twenty generations and the
 *               chart slides pale: the dark ones were taken first.
 *   2 Bark    - the same population, now on dark bark. Hunt twenty more and it
 *               slides back the other way. Nothing was made paler.
 *   3 Slips   - the copying-slip dial. At zero the population settles on one
 *               colour and the chart stops; at plenty the chart smears.
 *   4 Chance  - no hunting at all: the chart drifts and spreads, and nobody
 *               chose anything.
 *
 * Canvas: beetles walking, a bird swooping and a chart whose bars move are
 * continuous motion, so this is a canvas scene. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawCard, pill, popAt, font, mix, alpha, drawClockIcon, rr,
} from '../shared/StoryKit.js';
import {
  Pop, drawGround, drawChart, drawBird, drawTwig, shortLabel, meanPct, fastRun,
  groundShade, RUN_GENS, MUT, DOT,
} from './PredatorKit.js';

const S_LENS = 0, S_SAND = 1, S_BARK = 2, S_SLIPS = 3, S_CHANCE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SAND, dwellMs: null }],
  [{ idx: S_BARK, dwellMs: null }],
  [{ idx: S_SLIPS, dwellMs: null }],
  [{ idx: S_CHANCE, dwellMs: null }],
];

/** The frame: the ground and its chart above, the bench of numbers below. */
const GROUND = { x: 14, y: 56, w: 424, h: 296 };
/** The part of the ground the beetles stand in: under the strip of readouts. */
const FIELD = { x: GROUND.x + 10, y: GROUND.y + 48, w: GROUND.w - 20, h: GROUND.h - 60 };
const CHART = { x: 450, y: 56, w: 216, h: 296 };
const BENCH = { x: 14, y: 366, w: 652, h: 140 };

/** What each beat is called, on the chip at the top-left. */
const BEAT_NAME = {
  [S_LENS]: 'the lens', [S_SAND]: 'on pale sand', [S_BARK]: 'on dark bark',
  [S_SLIPS]: 'the copying slips', [S_CHANCE]: 'no hunting',
};
/** What each beat asks the learner to do, on the bench. */
const ASK = {
  [S_LENS]: 'you are the bird',
  [S_SAND]: 'hunt twenty generations on sand',
  [S_BARK]: 'hunt twenty more on dark bark',
  [S_SLIPS]: 'set the slips to 0, hunt; then plenty',
  [S_CHANCE]: 'hunt nothing: watch the chart',
};

export class PredatorScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Forty beetles on a ground, seen from above, with a colour chart beside them. You are the bird and you eat what ' +
    'you see first. Hunt twenty generations on pale sand and the dark beetles are taken first, so the population and ' +
    'the chart go pale. Move the ground to dark bark and hunt twenty more, and they go dark instead: nothing made ' +
    'them darker, the ones that did not get eaten were the ones that bred. With the copying slips at zero the ' +
    'population settles on one colour and the chart stops moving. With the slips high the chart smears. With no ' +
    'hunting at all the chart drifts and spreads, and nothing chose it.';

  static CONTROLS = [
    {
      type: 'select', id: 'ground', label: 'Ground:',
      options: [
        { value: 'sand', label: 'pale sand' },
        { value: 'bark', label: 'dark bark' },
        { value: 'changing', label: 'changing' },
      ],
    },
    { type: 'slider', id: 'slips', label: 'Copying slips:', min: 0, max: 100, step: 5, value: MUT * 100 },
    {
      type: 'select', id: 'bird', label: 'The bird:',
      options: [{ value: 'hunt', label: 'hunting' }, { value: 'free', label: 'not hunting' }],
    },
    { type: 'button', id: 'hunt', label: 'Hunt 20 generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pop = new Pop({ bg: 'sand' });
    this._ghost = this._pop.ghost();
    this._log = [];
    this._ran = 0;
    this._verdictAge = -1;
    this._won = -1;
    this._tapT = -1;
  }

  // -- Beats ---------------------------------------------------------------------------------

  /**
   * Every beat past the first starts from the same place: a population the
   * bird has already made pale by hunting it for twenty generations on sand.
   * That way the slide's "hunt twenty more" is true even when a learner opens
   * the lesson straight on this beat.
   */
  enter(stage) {
    this._ran = 0;
    this._verdictAge = -1;
    this._won = -1;
    this._tapT = -1;
    this._log = [];
    if (stage === S_LENS) {
      this._pop.reset({ bg: 'sand' });
      this._pop.mut = MUT;
      this._pop.hunt = true;
      this._ghost = this._pop.ghost();
      return;
    }
    this._pop.reset({ bg: 'sand' });
    this._pop.mut = MUT;
    this._pop.hunt = true;
    if (stage !== S_SAND) {
      fastRun(this._pop, RUN_GENS);
      this._log.push(this._line());
      this._pop.bg = 'bark';
    }
    if (stage === S_CHANCE) this._pop.hunt = false;
    this._ghost = this._pop.ghost();
    this.requestUiUpdate?.();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'a generation: 1.25 s', sub: 'really: a season or a year' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 10, 0, Math.PI * 2);
          g.fillStyle = alpha(c.accent, 0.9);
          g.fill();
          g.beginPath();
          g.arc(x - 2, y - 2, 4, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'seen from above', sub: 'you are the bird',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            rr(g, x - 15 + i * 10, y - 9, 8, 18, 4);
            g.fillStyle = mix(c.s2, c.bgDeep, i / 2.4);
            g.fill();
          }
        },
        text: 'the colour spread is true', sub: 'real beetles differ this much',
      },
    ];
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'slips' && this.stage < S_SLIPS) return true;
    return false;
  }

  isControlDisabled() { return this._pop.running; }

  getControlValue(id) {
    if (id === 'ground') return this._pop.bg;
    if (id === 'bird') return this._pop.hunt ? 'hunt' : 'free';
    if (id === 'slips') return Math.round(this._pop.mut * 100);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'ground') this._pop.bg = String(value);
    else if (id === 'bird') this._pop.hunt = value === 'hunt';
    else if (id === 'slips') this._pop.mut = Math.max(0, Math.min(1, Number(value) / 100));
    else if (id === 'hunt') this._hunt();
    this.requestUiUpdate?.();
  }

  /** A run of the slide's twenty generations, from wherever the population is. */
  _hunt() {
    if (this._pop.running) return;
    this._ghost = this._pop.ghost();
    this._pop.run(RUN_GENS);
    this._verdictAge = -1;
    this._won = -1;
    this._ran = 0;
  }

  /** One line of the record, in the words of the bench. */
  _line() {
    const s = this._pop.stats();
    return `${shortLabel(this._pop.kind())} ${DOT} ${this._pop.gens} gens ${DOT} ${meanPct(s)}% dark`;
  }

  // -- Frame ---------------------------------------------------------------------------------

  update(d) {
    const ev = this._pop.step(d);
    if (ev === 'run-done') {
      this._log.push(this._line());
      if (this._log.length > 3) this._log.shift();
      this._ran += 1;
      this._verdictAge = 0;
      const v = this._verdict(this.colors);
      if (v.good && this._won < 0) {
        this._won = 0;
        this.celebrate(GROUND.x + GROUND.w / 2, GROUND.y + 120, 26);
      }
    } else if (ev === 'gen') {
      this._ran += 1;
    }
    if (this._tapT >= 0) this._tapT = Math.min(2.4, this._tapT + d);
    if (this._verdictAge >= 0) this._verdictAge = Math.min(9, this._verdictAge + d);
  }

  busy() { return this._pop.running || this._pop.puffs.length > 0; }

  pointerUp(p) {
    if (this.stage === S_LENS || this._pop.running) return;
    const i = this._pop.hit(FIELD, p);   // the same box the beetles are drawn in
    if (i < 0) return;
    if (this._pop.take(i)) {
      this._tapT = 0;
      this.requestUiUpdate?.();
    }
  }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, BEAT_NAME[this.stage] ?? 'the hunt', 16, 30, { bg: c.s5, size: 14, align: 'left' });
    const kind = this._pop.kind();
    const s = this._pop.stats();
    // the ground and what stands on it
    drawGround(ctx, c, GROUND, kind, t);
    if (!this._pop.running) {
      const bob = Math.sin(t * 1.6) * 1.5;
      drawTwig(ctx, c, GROUND.x + 322, 44, GROUND.x + 424, 40);
      drawBird(ctx, c, GROUND.x + 388, 28 + bob, 0.72, t, { dir: -1, flap: 0.05 });
    }
    this._pop.draw(ctx, c, FIELD, t, { scale: 1 });
    this._drawGroundChips(ctx, c, t);
    drawChart(ctx, c, CHART, {
      bins: s.bins, mean: s.mean, ghost: this._ghost, kind, title: 'colour spread', titleBg: c.s5,
    });
    this._drawBench(ctx, c, t, s);
  }

  /** Readouts that belong on the ground, in the strip above the beetles. */
  _drawGroundChips(ctx, c, t) {
    const taken = this._pop.hunt ? this._pop.eatN : 0;
    let x = GROUND.x + 14;
    const y = GROUND.y + 20;
    // the standing rate, not a finished action: before the first generation
    // turns over nothing has been taken yet, and the chip beside it says so.
    x += pill(ctx, c, this._pop.hunt ? `takes ${taken} of ${this._pop.n}` : 'no hunting', x, y, {
      bg: this._pop.hunt ? c.s6 : c.labelMuted, size: 14, align: 'left',
    }).w + 8;
    x += pill(ctx, c, this._pop.gens ? `${this._pop.lived} bred` : `${this._pop.n} beetles`, x, y, {
      bg: c.s3, size: 14, align: 'left',
    }).w + 8;
    pill(ctx, c, `mutation ${Math.round(this._pop.mut * 100)}%`, x, y, {
      bg: this._pop.mut > 0 ? c.s4 : c.warning, size: 14, align: 'left',
    });
    if (this._tapT >= 0) {
      const q = popAt(this._tapT, 0);
      pill(ctx, c, 'you took that one', FIELD.x + FIELD.w / 2, FIELD.y + 10, {
        bg: c.s6, size: 15, ...(q || {}), alpha: this._tapT > 1.9 ? (2.4 - this._tapT) / 0.5 : 1,
      });
    }
  }

  _drawBench(ctx, c, t, s) {
    drawCard(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h);
    // the record, two runs back
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    this._log.slice(-2).forEach((line, i) => {
      ctx.fillText(line, BENCH.x + 30, BENCH.y + 34 + i * 44);
    });
    // the counter, and the two numbers the chart is read by
    const rx = BENCH.x + 298;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.fillText(String(this._pop.gens), rx, BENCH.y + 34);
    pill(ctx, c, 'generations', rx + 46, BENCH.y + 34, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, `mean ${meanPct(s)}% dark`, rx + 188, BENCH.y + 34, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, `spread ${s.sd.toFixed(2)}`, rx, BENCH.y + 78, { bg: c.s7, size: 15, align: 'left' });
    // the ask, and then the verdict
    const slotY = BENCH.y + 122;
    if (this._verdictAge >= 0) {
      const v = this._verdict(c);
      const q = popAt(this._verdictAge, 0.1);
      pill(ctx, c, v.text, BENCH.x + 326, slotY, { bg: v.col, size: 16, ...(q || {}) });
    } else if (this._ran === 0) {
      pill(ctx, c, ASK[this.stage] ?? 'hunt twenty generations', BENCH.x + 326, slotY, {
        bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      pill(ctx, c, `generation ${this._pop.gens} of the twenty`, BENCH.x + 326, slotY, {
        bg: c.labelMuted, size: 15,
      });
    }
  }

  /** The chip a finished run earns, and the one moment worth celebrating. */
  _verdict(c) {
    const s = this._pop.stats();
    const gap = Math.abs(s.mean - groundShade(this._pop.kind()));
    if (!this._pop.hunt) return { text: 'no choosing: the chart spreads', col: c.warning, good: false };
    if (s.sd < 0.035) return { text: 'one colour: no slips left', col: c.warning, good: false };
    if (gap < 0.12 && s.sd < 0.12) return { text: 'matched the ground: hard to see', col: c.good, good: true };
    return { text: 'still a mixture of colours', col: c.labelMuted, good: false };
  }
}
