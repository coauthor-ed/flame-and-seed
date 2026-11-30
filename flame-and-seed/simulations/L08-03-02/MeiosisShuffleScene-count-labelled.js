/**
 * MeiosisShuffleScene-count-labelled - blk-l08-03-02-s03 (explain). The
 * observed run replayed one beat at a time, each beat matching one paragraph:
 * the copying and the two divisions, the count, the exchange, the three parts
 * of the dance summed up, and the seeds at the end of it.
 *
 * Beats (splitSteps() counts 5):
 *   0 Copy  - paragraph 1 played: every chromosome is copied and the copies
 *             stay joined, each pair lines up across the middle at random, the
 *             first division pulls the pairs apart, the second the copies, and
 *             four gametes stand there, one of every pair.
 *   1 Count - paragraph 2: three pairs, two choices each, eight kinds. The
 *             book fills slot by slot; "Twenty-three pairs" swaps the cell
 *             for a twenty-three pair one and locks 2 to the 23rd until a run
 *             has been made.
 *   2 Swap  - paragraph 3, slowed: the two members of a pair lie together and
 *             trade a stretch, so each is left carrying a piece of the other.
 *   3 Sum   - the bolded paragraph: the three parts of the dance as three rows
 *             that light as the run reaches them, played on twenty-three
 *             pairs with the exchange on.
 *   4 Seeds - the last line: Ajji's jar, and a different combination of its
 *             grandparents' chromosomes in every seed.
 *
 * Canvas: the copying, the line-up, the trade and the two pulls are motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, darken, lighten, font, rr, ellipse, blob } from '../shared/StoryKit.js';
import {
  G, BOOK, MOTHER, FATHER, TIMES, TICK, ARROW, MeiosisRun, GameteBook,
  drawRoom, drawPhaseRow, drawSeedJar, jarBox,
} from './MeiosisKit.js';

const S_COPY = 0, S_COUNT = 1, S_SWAP = 2, S_SUM = 3, S_SEEDS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_COPY, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
  [{ idx: S_SWAP, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
  [{ idx: S_SEEDS, dwellMs: null }],
];

const SEED0 = 1101;
const HINT_Y = 406;
const POP_S = 0.7;
const JAR = jarBox(G.cx + 10, 408, 186, 216);
/** How many seeds the jar starts with, and the most it will hold. */
const JAR_START = 8, JAR_SLOTS = 12;

export class MeiosisShuffleSceneCountLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Meiosis, one paragraph at a time. Every chromosome is first copied and the two copies stay joined; each ' +
    'homologous pair then lines up together across the middle of the cell, one member from each parent, and which ' +
    'member goes to which side is decided at random for each pair. The first division separates the pairs and the ' +
    'second separates the copies, leaving four gametes, each with one chromosome of every pair. Three pairs give ' +
    'two choices each, so eight kinds of gamete; twenty-three pairs give two to the twenty-third, which is 8,388,608 ' +
    'kinds from one person by line-up alone. While a pair lies together, two of its four copies, one from each member, ' +
    'also swap matching stretches of DNA at one matching point on each, so a chromosome that was wholly the mother\'s ' +
    'carries a piece of the father\'s while its unchanged copy stays whole, and the count of distinct gametes stops ' +
    'having a fixed number at all. Ajji\'s jar holds moong seeds, every one carrying a different combination of its ' +
    'grandparents\' chromosomes, and there are far more combinations than the jar can hold.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run the dance again' },
    { type: 'button', id: 'big', label: 'Twenty-three pairs' },
    { type: 'button', id: 'swap', label: 'Swap the stretches' },
    { type: 'button', id: 'seed', label: 'One more seed' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun();
    this._book = new GameteBook();
    this._pairs = 3;
    this._exchange = false;
    this._runs = 0;
    this._new = 0;
    this._done = false;          // has this beat's run finished at least once
    this._swapDone = false;
    this._seeds = [];
    this._fileAge = POP_S;
    this._filed = false;
    this._bookAge = POP_S;
  }

  // -- beats -------------------------------------------------------------------------
  enter(stage) {
    this._runs = 0;
    this._new = 0;
    this._done = false;
    this._swapDone = false;
    this._filed = false;
    this._bookAge = POP_S;
    this._fileAge = POP_S;
    this._book.mode = 'auto';
    if (stage === S_SEEDS) {
      // Three pairs, but the exchange ON: the slide's last line rests on
      // crossing over. With it off, three pairs give exactly eight kinds and
      // the jar would be showing the whole of what is possible, which is the
      // opposite of what a jar of seeds is for.
      this._pairs = 3;
      this._exchange = true;
      this._book.reset(3, true);
      this._book.mode = 'seeds';
      this._seeds = this._jarSeeds(JAR_START);
      this._run.build({ pairs: 3, exchange: true }, SEED0);
      return;
    }
    if (stage === S_SUM) {
      this._pairs = 23;
      this._exchange = true;
      this._book.reset(23, true);
      this._book.mode = 'sum';
    } else if (stage === S_SWAP) {
      this._pairs = 3;
      this._exchange = true;
      this._book.reset(3, true);
    } else {
      this._pairs = 3;
      this._exchange = false;
      this._book.reset(3, false);
    }
    this._run.build({ pairs: this._pairs, exchange: this._exchange }, SEED0);
    this._play(stage);
  }

  /** Start the run this beat wants, holding after the swap on the swap beat. */
  _play(stage) {
    this._runs++;
    this._filed = false;
    this._run.start(SEED0 + this._runs - 1, stage === S_SWAP ? 'swap' : null);
  }

  /**
   * n different combinations for the jar, taken from the model itself rather
   * than counted out: run a three-pair cell with the exchange on and keep
   * filing its gametes until n of them are new. Every seed is therefore a
   * mosaic the run really made, and no two are the same - which is what the
   * jar and the card beside it both claim. There are far more than a jar
   * holds: three pairs with the exchange on reach well past eight.
   */
  _jarSeeds(n) {
    const run = new MeiosisRun();
    const seen = new Set();
    const out = [];
    for (let s = 0; out.length < n && s < 400; s++) {
      run.build({ pairs: 3, exchange: true }, SEED0 + 700 + s);
      for (const sig of run.gametes()) {
        const k = MeiosisRun.key(sig);
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(sig.map((g) => g.slice()));
        if (out.length >= n) return out;
      }
    }
    return out;
  }

  // -- controls ----------------------------------------------------------------------
  isControlHidden(id) {
    if (id === 'again') return this.stage === S_SEEDS;
    if (id === 'big') return this.stage !== S_COUNT;
    if (id === 'swap') return this.stage !== S_SWAP;
    // a full jar has nothing left to add, so the button goes rather than
    // pressing a key that does nothing
    if (id === 'seed') return this.stage !== S_SEEDS || this._seeds.length >= JAR_SLOTS;
    return false;
  }

  // never disabled: every button here restarts the run it names, so a learner
  // who is impatient can cut the current run short
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._done = false;
      this._swapDone = false;
      this._play(this.stage);
    } else if (id === 'big') {
      this._pairs = 23;
      this._run.build({ pairs: 23, exchange: false }, SEED0);
      this._book.reset(23, false);
      this._book.mode = 'auto';
      this._done = false;
    } else if (id === 'swap') {
      this._swapDone = false;
      this._play(this.stage);
    } else if (id === 'seed') {
      // the next seed the model has not made yet: a real new combination, not
      // the first one again
      const more = this._jarSeeds(this._seeds.length + 1);
      if (more.length > this._seeds.length) {
        this._seeds = more;
        this.celebrate(G.cx, 210);
      }
    }
    this.requestUiUpdate?.();
  }

  // -- the run ------------------------------------------------------------------------
  update(d) {
    if (this._run.busy || this._bookAge < POP_S) {
      this._bookAge += d;
      this._book.step(d);
    }
    if (this._fileAge < POP_S) this._fileAge += d;
    const ended = this._run.step(d);
    if (!ended || this._filed) return;
    this._filed = true;
    this._fileAge = 0;
    this._new = this._book.file(this._run.gametes());
    if (this.stage === S_SWAP) {
      this._swapDone = true;
      this.celebrate(G.cx, 250);
    } else if (!this._done) {
      this._done = true;
      this.celebrate(this.stage === S_SUM ? BOOK.x + BOOK.w / 2 : G.cx, 240);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._run.busy; }

  // -- drawing -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawRoom(ctx, c, { t });
    if (this.stage === S_SEEDS) this._drawSeeds(ctx, c, t);
    else this._run.draw(ctx, c, t);
    const o = { reached: this._run.reached(), seeds: this._seeds, title: this._title() };
    this._book.draw(ctx, c, t, o);
    this._drawChips(ctx, c, t);
  }

  _title() {
    if (this.stage === S_SEEDS) return 'in Ajji\'s jar';
    if (this.stage === S_SUM) return 'the whole dance';
    return 'gametes you have found';
  }

  _drawChips(ctx, c, t) {
    let x = 16;
    x += pill(ctx, c, `${this._pairs} pairs`, x, 26, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    x += pill(ctx, c, this._exchange ? 'exchange on' : 'exchange off', x, 26, {
      bg: this._exchange ? c.warning : c.labelMuted, size: 14, align: 'left',
    }).w + 8;
    pill(ctx, c, 'line-up: random', x, 26, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
    if (this.stage === S_SEEDS) {
      // the eight on show are a sample, not the whole of what is possible
      pill(ctx, c, 'three pairs, and a crossover in each', G.cx, 470, { bg: c.accent, size: 15 });
      return;
    }
    drawPhaseRow(ctx, c, this._run.reached(), { t, y0: 440, showSwap: this._exchange });
    this._drawNote(ctx, c, t);
  }

  _drawNote(ctx, c, t) {
    let text = null, bg = c.accent;
    if (this.stage === S_SWAP) {
      if (this._swapDone) { text = 'each carries a piece of the other'; bg = c.warning; }
      else if (!this._run.busy) text = 'watch the trade';
    } else if (this.stage === S_COUNT && this._pairs === 3 && !this._done) {
      text = 'two choices for each pair';
    } else if (this.stage === S_COUNT && this._pairs === 23 && !this._done) {
      text = 'run to read the count';
    } else if (this.stage === S_SUM && this._done) {
      text = 'no two gametes the same';
      bg = c.good;
    } else if (this.stage === S_COPY && this._done) {
      text = 'four gametes, one of each pair';
      bg = c.good;
    } else if (!this._run.busy && this.stage === S_COPY) {
      text = 'four gametes, one of each pair';
    }
    if (!text) return;
    pill(ctx, c, text, G.cx, HINT_Y, { bg, size: 15, scale: bg === c.accent ? 1 + 0.04 * Math.sin(t * 5) : 1 });
  }

  /** The last beat: a jar of moong seeds, each wearing its own combination. */
  _drawSeeds(ctx, c, t) {
    drawSeedJar(ctx, c, JAR, this._seeds, t, { label: 'never the same twice' });
    pill(ctx, c, 'Ajji\'s jar', G.cx, JAR.y0 - 46, { bg: c.labelMuted, size: 15 });
  }
}
