/**
 * HersheyChaseScene (preset: protein-tape) - blk-l06-01-04-s02 (observe) and
 * blk-l06-01-04-s03 (what-if), one file on two beat maps. Rerun Hershey and
 * Chase's two-label experiment, Griffith's mice and the seed tests in a world
 * where the coat's protein is the recipe and the DNA is only filler, and read
 * all four results off the record card.
 *
 * Beats, observe map (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the Lens card: the same virus, mice and blender; only the tape
 *              changes; a five-minute boil and a decade each play in seconds.
 *   1 Labels - tap the label you think enters the bacteria, then Run it: both
 *              batches are blended, spun and read. A tick or a cross lands on
 *              your pick, and the confetti is for a right one.
 *   2 Mice   - Run it again: the smooth strain is heat-killed, mixed with the
 *              living rough one, injected, watched, and the blood is cultured.
 *   3 Seeds  - Run it again: a seed boiled 5 min and a seed dried 10 years, both
 *              soaked, both read.
 *
 * Beats, what-if map (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - the four readings are blank and the predict chip is up; every
 *              control stays hidden until a label has been committed to.
 *   1 run    - the world dial goes live. Turning it sweeps all four readings
 *              onto the card, each marked against what was really measured.
 *              Run it then plays whichever test the select names.
 *   2 nails  - the readings stay; "must be copied" and "must last" pop in.
 *
 * The two maps use their own stage ids, so the what-if's setup beat never picks
 * up the observe map's Lens card. The first frame after mount is the 0.35 s
 * fade-in and is left empty until the host announces which slide and beat this
 * is.
 *
 * Canvas: a phage injecting, a blade spinning, glow dots settling into a pellet
 * and a dead coat drifting in the liquid are all continuous motion. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, darken, rr, W } from '../shared/StoryKit.js';
import {
  LAY, BOX, STATIONS, TapeBench, predRects, anyOffReality,
  drawRecord, drawTopStrip, drawLabelStation, drawMiceStation, drawSeedStation,
} from './HersheyTapeKit.js';

const S_LENS = 0, S_LABELS = 1, S_MICE = 2, S_SEEDS = 3;              // the observe map
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;                          // the what-if map

const EXP_OF = {
  [S_LABELS]: 'labels', [S_MICE]: 'mice', [S_SEEDS]: 'seeds',
  [S_SETUP]: 'labels', [S_RUN]: 'labels', [S_NAILS]: 'labels',
};
const DIM_BG = 'var(--bg-surface)';
const NAILS = ['must be copied', 'must last'];
const FOUND_HOLD = 9;      // seconds the celebration and its chips stay awake

export class HersheyChaseSceneProteinTape extends StoryScene {
  static CONTINUOUS = false;      // every run is covered by busy(); idle decoration may freeze
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_LABELS, dwellMs: null }],
    [{ idx: S_MICE, dwellMs: null }],
    [{ idx: S_SEEDS, dwellMs: null }],
  ];
  static BEAT_MAPS = {
    4: [
      [{ idx: S_LENS, dwellMs: null }],
      [{ idx: S_LABELS, dwellMs: null }],
      [{ idx: S_MICE, dwellMs: null }],
      [{ idx: S_SEEDS, dwellMs: null }],
    ],
    3: [
      [{ idx: S_SETUP, dwellMs: null }],
      [{ idx: S_RUN, dwellMs: null }],
      [{ idx: S_NAILS, dwellMs: null }],
    ],
  };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A virus on a bacterium, a kitchen blender and a centrifuge tube, beside a record card. The world dial '
    + 'starts with the protein as the recipe, and the two-label run then does the opposite of what Hershey and '
    + 'Chase measured: the sulphur glow ends up in the pellet inside the cells and the phosphorus glow stays in '
    + 'the liquid with the knocked-off coats. Griffith\'s heat-killed smooth strain then transforms nothing, '
    + 'because heat has unfolded the protein tape, so the mouse lives. A seed dried in a dabba for ten years '
    + 'cannot sprout, because a fold drifts and tangles over years with nothing to mend it, while a DNA tape '
    + 'simply waits. With the dial off, all four readings come back the other way: the phosphorus in the pellet, '
    + 'the mouse dead, and the ten-year seed sprouting.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Protein is the tape: OFF', inactiveBg: DIM_BG },
    { type: 'button', id: 'on', label: 'Protein is the tape: ON', inactiveBg: DIM_BG },
    { type: 'select', id: 'exp', label: 'Rerun:', options: [
      { value: 'labels', label: 'the two labels' },
      { value: 'mice', label: "Griffith's mice" },
      { value: 'seeds', label: 'the seeds' },
    ] },
    { type: 'button', id: 'run', label: 'Run it', inactiveBg: DIM_BG },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';           // the scene is built in the protein-tape world
    this._bench = new TapeBench();
    this._cold = true;           // the mount frame is the fade-in, before the host names the beat
    this._dialled = false;
    this._ran = false;
    this._foundAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y - 3, 10, 0, Math.PI * 2); g.fillStyle = c.meat; g.fill();
        rr(g, x - 3, y + 3, 6, 13, 3); g.fillStyle = darken(c.meat, 0.35); g.fill();
      }, text: 'the same virus, mice, blender', sub: 'only the tape changes' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 6, y, 7, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
        g.beginPath(); g.arc(x + 6, y, 7, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
      }, text: 'protein is the recipe here', sub: 'in the real world, DNA is' },
      { icon: (g, x, y, tt) => {
        g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
        g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y);
        g.lineTo(x + Math.cos(tt * 6) * 8, y + Math.sin(tt * 6) * 8);
        g.stroke();
      }, text: 'a boil and a decade: 3 s each', sub: '5 min and 10 years, sped up' },
    ];
  }

  // -- Which slide am I on, and what is that slide asking for ----------------------------

  onBeatChange(beatIndex, beatCount) {
    super.onBeatChange(beatIndex, beatCount);
    this._cold = false;
    this._ran = false;
    this._foundAge = -1;
    this._bench.exp = EXP_OF[this.stage] ?? 'labels';
    this.requestUiUpdate?.();
  }

  enter() { this._bench.exp = EXP_OF[this.stage] ?? 'labels'; }

  _whatIf() { return this.stage >= S_SETUP; }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this._whatIf() && this.stage === S_SETUP) return true;
    // the what-if's prediction has to be committed to before the dial unlocks
    if (this._whatIf() && this.stage === S_RUN && (id === 'off' || id === 'on') && !this._bench.pick) return true;
    return false;
  }

  isControlDisabled() { return this._bench.busy; }

  getControlValue(id) { return id === 'exp' ? this._bench.exp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const b = this._bench;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      // on the what-if the dial the slide asks for may already be in this world's
      // position, so the card is re-read even when the world itself has not moved
      if (!b.setWorld(id) && this._whatIf()) b.sweepNow();
    } else if (id === 'exp') {
      b.choose(value);
    } else if (id === 'run') {
      this._ran = true;
      b.start();
    }
    this.requestUiUpdate?.();
  }

  // -- Taps --------------------------------------------------------------------------------

  pointerUp(p) {
    if (this._bench.busy) return;
    for (const r of predRects()) {
      if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) {
        this._bench.pickLabel(r.id);
        this.requestUiUpdate?.();
        return;
      }
    }
    // a tap anywhere on the apparatus runs the test that is on the bench
    if (p.x >= BOX.x && p.x <= BOX.x + BOX.w && p.y >= BOX.y && p.y <= BOX.y + BOX.h) {
      this._ran = true;
      this._bench.start();
    }
  }

  // -- The run -----------------------------------------------------------------------------

  update(d) {
    if (this._bench.step(d) === 'found' && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(344, 210, 28);
    }
    if (this._foundAge >= 0) this._foundAge += d;
  }

  busy() { return this._bench.busy || (this._foundAge >= 0 && this._foundAge < FOUND_HOLD); }

  // -- The frame ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this._cold) return;
    const b = this._bench;
    const whatIf = this._whatIf();
    drawShelf(ctx, c, 8, 672, LAY.shelfY);
    drawTopStrip(ctx, c, b, whatIf, this._dialled);
    if (b.exp === 'labels') drawLabelStation(ctx, c, t, b);
    else if (b.exp === 'mice') drawMiceStation(ctx, c, t, b);
    else drawSeedStation(ctx, c, t, b);
    if (!whatIf) pill(ctx, c, STATIONS[b.exp].name, BOX.x + 12, 74, { bg: c.accent, size: 14, align: 'left' });
    drawRecord(ctx, c, t, b);
    if (this.stage === S_LENS) return;      // the Lens card covers the middle
    this._drawHint(ctx, c, t, b, whatIf);
  }

  _drawHint(ctx, c, t, b, whatIf) {
    if (whatIf && this.stage === S_NAILS) {
      let x = 24;
      const age = this._foundAge >= 0 ? this._foundAge : this.age;
      for (let i = 0; i < NAILS.length; i++) {
        const p = popAt(age, i * 0.3);
        if (p) x += pill(ctx, c, NAILS[i], x, LAY.hintY, { bg: c.s5, size: 15, align: 'left', ...p }).w + 10;
      }
      return;
    }
    let text;
    if (whatIf && this.stage === S_SETUP) text = 'predict first: which label goes in?';
    else if (whatIf && !this._dialled) text = 'turn the dial';
    else if (whatIf) text = 'run any test';
    else if (!this._ran) text = STATIONS[b.exp].act;
    else text = 'run it again';
    pill(ctx, c, text, W / 2, LAY.hintY, {
      bg: whatIf && this.stage === S_SETUP ? c.warning : c.accent,
      size: 15,
      scale: this._ran && !whatIf ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    // the what-if carries the note in the top strip instead, so it is never in two places
    if (!whatIf && anyOffReality(b)) {
      pill(ctx, c, 'the other way', 656, LAY.hintY, { bg: c.s6, size: 15, align: 'right' });
    }
  }
}
