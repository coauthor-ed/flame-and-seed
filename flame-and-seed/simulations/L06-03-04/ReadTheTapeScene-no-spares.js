/**
 * ReadTheTapeScene-no-spares - blk-l06-03-04-s02 (observe) and -s03 (what-if).
 * Copy a thousand messages under the real code and read the three counts; copy
 * the same tape under a code with no spare words and read the counts again; then
 * raise the typo rate until the real code's broken count reaches what the strict
 * code did at the first rate.
 *
 * Beats (splitSteps() counts 4 on s02 and 3 on s03, so BEAT_MAPS carries both):
 *   0 Lens     - what is drawn small, and the rule a fold is judged by.
 *   1 Real     - a thousand genes, one typo per thousand letters: the real code.
 *   2 Strict   - the same tape under 61 beads, one codon each. The same slips.
 *   3 Find     - the counts, a slider to raise the rate, and a dashed line on the
 *                real code's broken bar: what the strict code did at the first rate.
 *   what-if: setup (predict first, while the strict cell fills with broken
 *   machines), run (the spares dial), nails (the two takeaway chips).
 *
 * Canvas: a scan sweeping a cell of a thousand messages, and codons naming beads;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt } from '../shared/StoryKit.js';
import {
  GENES, BASE_RATE, RATE_MIN, RATE_MAX, RATE_STEP,
  TapeRun, countAt, caseVerdict, headOf, drawBench, drawCell, drawCountCard, drawTapeCase,
  drawKabir,
} from './SlackKit.js';

const S_LENS = 0, S_REAL = 1, S_STRICT = 2, S_FIND = 3;
const S_WSETUP = 4, S_WRUN = 5, S_WNAILS = 6;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_REAL, dwellMs: null }],
  [{ idx: S_STRICT, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: S_WSETUP, dwellMs: null }],
  [{ idx: S_WRUN, dwellMs: null }],
  [{ idx: S_WNAILS, dwellMs: null }],
];

const CHIPS_Y = 16;
const TAPE = { x: 20, y: 30, w: 640, h: 88 };
const COUNT = { x: 20, y: 150, w: 640, h: 124 };
const CELL = { x: 20, y: 282, w: 640, h: 212 };
/** The what-if's two half panels, one code each. */
const PANEL = [
  { x: 20, y: 40, w: 316, h: 260 },
  { x: 344, y: 40, w: 316, h: 260 },
];
const PANEL_COUNT = [
  { x: 20, y: 308, w: 316, h: 166 },
  { x: 344, y: 308, w: 316, h: 166 },
];
const BOTTOM_Y = 488;
const BLANK = new Uint8Array(GENES);

/** The one line each beat asks for, as a chip in the top row. */
const BEAT_CHIP = {
  [S_REAL]: { text: 'run the real code', col: 'accent' },
  [S_STRICT]: { text: 'now switch the code', col: 's5' },
  [S_FIND]: { text: 'raise the rate to meet it', col: 'warning' },
};

export class ReadTheTapeSceneNoSpares extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: every scan is inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: ReadTheTapeSceneNoSpares.BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A thousand messages, each a real gene, are copied with typos sprinkled at one per thousand letters. Under the '
    + 'real code a quarter of the typos name the same bead and change nothing, most proteins still fold, and about a '
    + 'hundred of the thousand are left broken. Under a code with sixty-one beads and one codon each, every typo '
    + 'changes a bead and about three hundred of the thousand break, just over three times as many. Raising the '
    + 'real code\'s typo rate to a little over three and a half per thousand letters brings its broken count back to '
    + 'the strict code\'s first count. Redundancy is what lets a tape be copied with slips at all.';

  static CONTROLS = [
    { type: 'button', id: 'on', label: 'Spares: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Spares: OFF', inactiveBg: 'var(--bg-surface)' },
    // the label already carries the unit, so the value itself is a plain count
    { type: 'slider', id: 'rate', label: 'Typos per 1000 letters:', min: RATE_MIN, max: RATE_MAX, step: RATE_STEP, value: BASE_RATE, suffix: '' },
    { type: 'button', id: 'run', label: 'Run a thousand messages' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._rate = BASE_RATE;
    this._real = new TapeRun('real', BASE_RATE);
    this._strict = new TapeRun('strict', BASE_RATE);
    this._shown = [countAt('real', BASE_RATE), countAt('strict', BASE_RATE)];
    this._target = this._shown[1].broken;
    this._dialled = false;
    this._matched = false;
    this._foundAt = -1;
    this._rateUsed = BASE_RATE;
    this._celebrated = false;
  }

  // -- Beats --------------------------------------------------------------------------------

  /**
   * The first frame is painted inside setup(), before the host says which
   * slide this is - so it does not yet know whether it is drawing the observe
   * run or the what-if. The wall alone goes up; the host's onBeatChange lands
   * one frame later and the real layout fades in.
   */
  onBeatChange(i, count) {
    this._beatSeen = true;
    super.onBeatChange(i, count);
  }

  // -- The Lens ----------------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.fillStyle = c.labelMuted;
          for (let i = 0; i < 4; i++) {
            for (let k = 0; k < 5; k++) g.fillRect(x - 20 + k * 9, y - 12 + i * 6, 6, 4);
          }
          g.fillStyle = c.bad;
          g.fillRect(x - 2, y - 6, 6, 4);
        },
        text: 'a thousand messages, drawn small',
        sub: '1,000 genes of 120 codons',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x - 13, y + 7, 7, 0, Math.PI * 2);
          g.fillStyle = c.s3; g.fill();
        },
        text: 'a core swap breaks the fold',
        sub: "IV.5's rule, as the Lens has it",
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 9, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x + 9, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.good; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x, y + 11); g.stroke();
        },
        text: '1 typo in 4 names the same bead',
        sub: 'measured off the real table',
      },
    ];
  }

  // -- Beats --------------------------------------------------------------------------------

  _whatIf() { return this.stage >= S_WSETUP; }

  enter(stage) {
    if (stage === S_LENS) return;
    // both runs are rebuilt on every beat, and only the ones this beat reads
    // are started: a beat mounted straight then shows what a walk shows
    if (stage === S_REAL) {
      this.mode = 'on';
      this._rate = BASE_RATE;
      this._fresh();
      this._real.run();
    } else if (stage === S_STRICT) {
      this.mode = 'off';
      this._rate = BASE_RATE;
      this._fresh();
      this._strict.run();
    } else if (stage === S_FIND) {
      this.mode = 'on';
      this._rate = BASE_RATE;
      this._fresh();
      this._real.run();
      this._strict.run();
      this._target = countAt('strict', BASE_RATE).broken;
      this._matched = false;
      this._foundAt = -1;
    } else if (stage === S_WSETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._rate = BASE_RATE;
      this._fresh();
      this._strict.run();
    } else if (stage === S_WRUN || stage === S_WNAILS) {
      // the what-if's dial starts on no-spares, where the predict beat left it
      this.mode = 'off';
      this._fresh();
      this._real.run();
      this._strict.run();
    }
  }

  /** A thousand-message scan per code, at the current rate, neither started. */
  _fresh() {
    this._real = new TapeRun('real', this._rate);
    this._strict = new TapeRun('strict', this._rate);
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this._whatIf()) {
      if (this.stage === S_WSETUP) return true;
      return !(id === 'on' || id === 'off' || id === 'run');
    }
    return id !== 'rate' || this.stage !== S_FIND;
  }

  isControlDisabled(id) {
    if (id === 'run') return this._liveRuns().some((r) => r.running);
    return false;
  }

  getControlValue(id) { return id === 'rate' ? this._rate : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') this._run().run();
    else if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._run().run();
    } else if (id === 'rate') {
      this._rate = Math.round(Math.max(RATE_MIN, Math.min(RATE_MAX, Number(value))) * 10) / 10;
      this._real = new TapeRun('real', this._rate);
      this._strict = new TapeRun('strict', this._rate);
      this._real.run();
      this._strict.run();
    }
    this.requestUiUpdate?.();
  }

  _run() { return this.mode === 'on' ? this._real : this._strict; }

  _liveRuns() {
    if (this.stage === S_LENS) return [];
    if (this._whatIf()) return this.stage === S_WSETUP ? [this._strict] : [this._real, this._strict];
    if (this.stage === S_FIND) return [this._real, this._strict];
    return [this._run()];
  }

  // -- Frame ---------------------------------------------------------------------------------

  update(d) {
    for (const run of this._liveRuns()) {
      if (run.step(d) === 'done') this._land(run);
    }
    // the what-if's resolve: both cells have been read, so the gap between them
    // is on screen for the first time
    if (this._whatIf() && this.stage !== S_WSETUP && !this._celebrated
      && this._real.marks && this._strict.marks && !this._real.running && !this._strict.running) {
      this._celebrated = true;
      this.celebrate(W / 2, 250, 30);
    }
  }

  /** A finished scan: its numbers land, and the field keeps them. */
  _land(run) {
    this._shown[run.code === 'real' ? 0 : 1] = run.final;
    if (this.stage === S_FIND && run.code === 'real' && !this._matched && run.final.broken >= this._target) {
      this._matched = true;
      this._foundAt = this.age;
      this._rateUsed = this._rate;
      this.celebrate(CELL.x + CELL.w / 2, CELL.y + 90, 30);
    }
  }

  busy() {
    for (const run of this._liveRuns()) if (run.running) return true;
    return false;
  }

  /** How many times as many proteins break under the strict code. */
  get ratio() {
    const r = this._shown[0]?.broken ?? 0;
    const s = this._shown[1]?.broken ?? 0;
    return r > 0 ? s / r : 0;
  }

  // -- Drawing -------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (!this._beatSeen) return;
    if (this.stage === S_LENS) {
      this._drawTape(ctx, c, t);
      this._drawCounts(ctx, c, t);
      this._drawCell(ctx, c, t);
      return;
    }
    if (this._whatIf()) {
      this._drawWhatIf(ctx, c, t);
      return;
    }
    this._drawTape(ctx, c, t);
    this._drawCounts(ctx, c, t);
    this._drawCell(ctx, c, t);
  }

  _code() { return this.mode === 'on' ? 'real' : 'strict'; }

  /** The counts on screen: the live scan's while it runs, then the ones that landed. */
  _countsOf(run) {
    if (run.running) return run.live;
    return this._shown[run.code === 'real' ? 0 : 1] ?? run.final;
  }

  _drawTape(ctx, c, t) {
    const strict = this._code() === 'strict';
    const beat = BEAT_CHIP[this.stage];
    const centre = beat ? { text: beat.text, col: beat.col, p: popAt(this.age, 0.35) } : null;
    pill(ctx, c, strict ? 'no-spares code' : 'real code', 16, CHIPS_Y, {
      bg: strict ? c.s5 : c.accent, size: 15, align: 'left',
    });
    pill(ctx, c, `${this._rate} per 1000 letters`, W - 16, CHIPS_Y, { bg: c.labelMuted, size: 14, align: 'right' });
    if (centre) pill(ctx, c, centre.text, W / 2, CHIPS_Y, { bg: c[centre.col], size: 15, ...(centre.p ?? {}) });
    drawTapeCase(ctx, c, { ...TAPE, code: this._code(), t, extra: strict ? '61 beads: no spares' : '64 codons, 20 beads' });
  }

  _drawCounts(ctx, c, t) {
    const strict = this._code() === 'strict';
    const run = this._run();
    const pending = run.running;
    let aside = null;
    if (pending) {
      aside = { text: 'reading the tape', col: c.accent, scale: 1 + 0.04 * Math.sin(t * 6) };
    } else if (this.stage === S_FIND) {
      // popAt(age, when-it-started): this is the moment the counts met
      const p = this._foundAt >= 0 ? popAt(this.age, this._foundAt) : null;
      aside = {
        text: this._foundAt >= 0
          ? `${(this._rateUsed / BASE_RATE).toFixed(1)}\u00d7 the slips`
          : `no spares at 1: ${this._target}`,
        col: this._foundAt >= 0 ? c.accent : c.warning,
        p,
      };
    }
    drawCountCard(ctx, c, {
      ...COUNT, wide: true,
      title: strict ? 'the no-spares code' : 'the real code',
      titleCol: strict ? c.s5 : c.accent,
      counts: this._countsOf(run),
      pending,
      aside: aside?.text,
      asideCol: aside?.col,
      asideP: aside?.p,
      asideScale: aside?.scale,
      target: this.stage === S_FIND ? this._target : null,
    });
  }

  _drawCell(ctx, c, t) {
    const strict = this._code() === 'strict';
    const run = this._run();
    drawCell(ctx, c, {
      ...CELL,
      marks: run.marks ?? BLANK,
      shown: run.shown,
      scan: run.running ? run.scan : null,
      broken: (this._countsOf(run)?.broken ?? 0) / GENES,
      t,
      label: strict ? 'the no-spares cell' : 'the cell',
    });
    pill(ctx, c, '1,000 messages', CELL.x + CELL.w - 14, CELL.y + 16, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  // -- The what-if ---------------------------------------------------------------------------

  _drawWhatIf(ctx, c, t) {
    const setup = this.stage === S_WSETUP;
    const nails = this.stage === S_WNAILS;
    if (setup) pill(ctx, c, 'predict first', W / 2, CHIPS_Y, { bg: c.warning, size: 15 });
    else if (nails) pill(ctx, c, 'redundancy buffers error', W / 2, CHIPS_Y, { bg: c.good, size: 15 });
    else if (!this._dialled) pill(ctx, c, 'turn the dial', W / 2, CHIPS_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    else pill(ctx, c, '1 per 1000 letters', W / 2, CHIPS_Y, { bg: c.labelMuted, size: 14 });

    const runs = [this._real, this._strict];
    const titles = ['the real code', 'no spares'];
    for (let i = 0; i < 2; i++) {
      const run = runs[i];
      const box = PANEL[i];
      const hot = this.mode === (i === 0 ? 'on' : 'off');
      drawCell(ctx, c, {
        ...box, pad: 62, faceX: 34, faceR: 22, hot,
        marks: headOf(run, 500),
        shown: Math.min(run.shown, 500),
        scan: run.running ? run.scan : null,
        broken: (this._countsOf(run)?.broken ?? 0) / GENES,
        t,
        cols: 25, rows: 20,
      });
      pill(ctx, c, titles[i], box.x + 14, box.y + 16, { bg: i === 0 ? c.accent : c.s5, size: 15, align: 'left' });
      pill(ctx, c, '500 of 1,000', box.x + box.w - 14, box.y + 16, { bg: c.labelMuted, size: 14, align: 'right' });
      // what the same slip does to this code's message
      const v = caseVerdict(i === 0 ? 'real' : 'strict');
      pill(ctx, c, v.text, box.x + box.w - 14, box.y + box.h - 16, { bg: c[v.col], size: 14, align: 'right' });
      const cbox = PANEL_COUNT[i];
      if (setup) {
        drawCountCard(ctx, c, { ...cbox, title: titles[i], titleCol: i === 0 ? c.accent : c.s5, hidden: 'how many break?' });
      } else {
        drawCountCard(ctx, c, {
          ...cbox, title: titles[i], titleCol: i === 0 ? c.accent : c.s5,
          counts: this._countsOf(run), labelW: 112, pending: run.running,
          aside: run.running ? 'reading' : null,
        });
      }
    }
    if (setup) {
      // he watches the strict cell fill, which is the one with sixty-one beads:
      // "more kinds of bead" has to caption that half, not the real code's
      drawKabir(ctx, c, PANEL[1].x + 96, PANEL[1].y + 150, 0.5, 'think', t);
      pill(ctx, c, 'more kinds of bead', PANEL[1].x + 100, PANEL[1].y + 236, { bg: c.labelMuted, size: 14 });
    }
    if (!setup && !nails && this.ratio > 0) {
      pill(ctx, c, `${this.ratio.toFixed(1)}\u00d7 the broken`, W / 2, BOTTOM_Y, { bg: c.warning, size: 15 });
    }
    if (nails) {
      const a = popAt(this.age, 0.2);
      const b = popAt(this.age, 0.5);
      if (a) pill(ctx, c, 'the spare words soak up slips', 196, BOTTOM_Y, { bg: c.accent, size: 14, ...a });
      if (b) pill(ctx, c, 'the cushion makes copying possible', 496, BOTTOM_Y, { bg: c.good, size: 14, ...b });
    }
  }
}
