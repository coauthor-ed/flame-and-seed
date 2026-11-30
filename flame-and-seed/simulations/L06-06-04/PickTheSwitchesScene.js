/**
 * PickTheSwitchesScene - blk-l06-06-04-s02 (observe). The skill game: one
 * genome map, seven regions of genes, a bin of switch proteins, and a
 * chromatin you can loosen and wind up. Set the switches so the cell is what
 * you meant, then run it and read the till.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens  - 21 genes, not thousands; the factors are drawn as shapes; the
 *              chromatin is loose or tight by region.
 *   1 Muscle- tap the muscle region loose, place its factor, run. The
 *              housekeeping genes are already on; nobody touched them.
 *   2 Nerve - the nerve region is loose and its factor IS on, so the cell would
 *              make two things. Wind the nerve region tight and run: still
 *              silent, and the factor makes no difference. That is the beat.
 *   3 House - housekeeping exactly as it is. Run and read the seventh region:
 *              loose, and it copies whatever else you do.
 *   4 Cells - reset, and from the same tape make a nerve cell, then a gut
 *              cell, with the fewest changes. Two changes is the answer.
 *
 * Canvas: the copyist walks the seven regions, proteins pop out of the ones
 * that copy, a factor flies from the bin to its own region and the chromatin
 * unwinds under the tap; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt } from '../shared/StoryKit.js';
import {
  REGIONS, REG_N, LAY, GENE_N, MADE_PER_ARR, SwitchBoard, regOf, drawRegion, drawTapeLabels,
  drawBin, binBoxes, drawCellCard, drawOutCard, drawCopyist, drawRail,
  mix, darken, lighten, rr, DOT,
} from './SwitchKit.js';

const S_LENS = 0, S_MUSCLE = 1, S_NERVE = 2, S_HOUSE = 3, S_CELLS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_MUSCLE, dwellMs: null }],
  [{ idx: S_NERVE, dwellMs: null }],
  [{ idx: S_HOUSE, dwellMs: null }],
  [{ idx: S_CELLS, dwellMs: null }],
];

const MUSCLE = regOf('muscle');
const NERVE = regOf('nerve');
const GUT = regOf('gut');
const HOUSE = regOf('house');
const TARGETS = ['nerve', 'gut'];

export class PickTheSwitchesScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One genome map with seven groups of genes: muscle, nerve, gut, skin, blood, eye and housekeeping, and a bin '
    + 'of switch proteins. Tap a group to loosen its chromatin, tap its factor in the bin to place it on the control '
    + 'sequence, then run. A gene is copied only when its region is loose and its own factor is on it. Loosen muscle '
    + 'and place its factor and the muscle genes copy while the housekeeping genes, which were never touched, keep '
    + 'copying too. With the nerve region loose and the nerve factor on, the cell would make two things at once; wind '
    + 'the nerve region tight and the nerve genes stay silent even with their factor sitting on them. From the same '
    + 'tape, two changes make a nerve cell or a gut cell, and anything more than two is wasted coins.';

  static CONTROLS = [
    { type: 'select', id: 'cell', label: 'Make a:', options: TARGETS.map((k) => ({ value: k, label: `${k} cell` })) },
    { type: 'button', id: 'run', label: 'Run the cell' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this._board = new SwitchBoard();
    this._target = 'nerve';
    this._runAt = -1;
    this._runStart = 0;
    this._cheered = false;
    this._phase = '';
    this._done = new Set();
    this._popAge = 0;
  }

  // -- the Lens, three rows, one fact each -------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 5; i++) {
            rr(g, x - 20 + i * 9, y - 5, 6, 10, 3);
            g.fillStyle = i < 4 ? c.s1 : c.s2;
            g.fill();
          }
        },
        text: `21 genes, not thousands`, sub: 'a real cell runs thousands of switches',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 2, 12, 0, Math.PI * 2);
          g.fillStyle = darken(c.s5, 0.35); g.fill();
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          for (const s of [-1, 1]) {
            g.beginPath(); g.ellipse(x + s * 4, y - 1, 2.4, 2.8, 0, 0, Math.PI * 2);
            g.fillStyle = lighten(c.s5, 0.85); g.fill();
          }
        },
        text: 'factors drawn as shapes', sub: 'one shape per group of genes',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          for (let i = 0; i <= 22; i++) {
            const u = i / 22, a = u * Math.PI * 2 * 2.2, r = 12 * (0.35 + 0.65 * u);
            const px = x - 11 + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.9;
            i ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.strokeStyle = c.s8; g.lineWidth = 3; g.stroke();
        },
        text: 'chromatin: loose or tight', sub: 'one setting per region',
      },
    ];
  }

  // -- beats ----------------------------------------------------------------------

  enter(stage) {
    this._board.reset();
    this._cheered = false;
    this._runAt = -1;
    this._phase = '';
    this._done = new Set();
    this._popAge = 0;
    if (stage === S_NERVE) {
      // as beat 1 left it, plus the nerve region opened and its factor bound:
      // a cell that would make two things at once
      this._board.place(MUSCLE, true);
      this._board.place(NERVE, true);
      this._board.changes = 3;
    }
    if (stage === S_HOUSE) {
      // as the learner left beat 2: nerve wound tight with its factor still on
      this._board.place(MUSCLE, true);
      this._board.place(NERVE, true);
      this._board.looseTo[NERVE] = 0;
      this._board.loose[NERVE] = 0;
      this._board.changes = 2;
    }
    if (stage === S_CELLS) this._target = 'nerve';
    this.requestUiUpdate?.();
  }

  isControlHidden(id) { return this.stage === S_LENS; }
  isControlDisabled() { return !!this._board.run; }
  getControlValue(id) { return id === 'cell' ? this._target : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cell' && TARGETS.includes(value)) {
      this._target = value;
      this._board.reset();
      this._cheered = false;
      this._runAt = -1;
      this._phase = '';
    } else if (id === 'run') {
      this._board.start();
      this._runAt = -1;
      this._done = new Set();
      // the pop clock starts with the run, or the proteins a region makes would
      // never reach their own staggered times
      this._popAge = 0;
      this._phase = 'run';
      this._cheered = false;
    } else if (id === 'reset') {
      this._board.reset();
      this._cheered = false;
      this._runAt = -1;
      this._phase = '';
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._board.run) return;
    // a tap on the bin places or lifts that group's factor
    for (const b of binBoxes(LAY.bin)) {
      if (p.x >= b.x0 && p.x <= b.x0 + b.w && p.y >= b.y0 && p.y <= b.y0 + b.h) {
        this._board.toggleFactor(b.k);
        this._phase = '';
        this.requestUiUpdate?.();
        return;
      }
    }
    // a tap on the tape loosens or winds up that region
    const T = LAY.tape;
    if (p.y >= T.y - 6 && p.y <= T.y + T.h + 6) {
      const k = Math.floor(((p.x - T.x) / T.w) * REG_N);
      if (k >= 0 && k < REG_N) {
        this._board.toggleLoose(k);
        this._phase = '';
        this.requestUiUpdate?.();
      }
    }
  }

  update(d) {
    const ev = this._board.step(d);
    this._popAge += d;
    if (this._board.run) {
      this._runAt = this._board.run.at;
      if (this._runAt >= 0) this._done.add(this._runAt);
    }
    if (ev === 'done') {
      this._runAt = REG_N;
      this._phase = 'done';
      this._check();
    }
  }

  busy() { return this._board.busy; }

  /** The one celebratory moment: the run landed the cell the learner meant. */
  _check() {
    const r = this._board.read;
    if (!r || this._cheered) return;
    const want = this.stage === S_CELLS ? this._target : this.stage === S_LENS ? null : 'muscle';
    if (!want || r.cell !== want) return;
    this._cheered = true;
    const few = this._board.changes <= 2;
    this.celebrate(LAY.cell.x + LAY.cell.w / 2, LAY.cell.y + 60, 30);
    this._phase = few ? 'fewest' : 'made';
  }

  // -- the frame --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const b = this._board;
    const reading = b.read;

    // the bar the map is mounted on
    drawRail(ctx, c, LAY.rail);
    pill(ctx, c, 'one tape', 20, LAY.head, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${GENE_N} genes ${DOT} ${REG_N} groups`, 660, LAY.head, {
      bg: c.s8, size: 14, align: 'right',
    });

    const running = b.run && this._runAt >= 0 && this._runAt < REG_N;
    for (let k = 0; k < REG_N; k++) {
      const judged = b.run ? this._done.has(k) : false;
      drawRegion(ctx, c, k, {
        loose: b.loose, factors: b.factors, fly: b.fly, t,
        run: running && k === this._runAt ? { k, state: b.run.result[k], age: this._popAge } : null,
      });
      if (judged && b.run.result[k] === 'copying') {
        // the proteins this region actually made, one dot per gene
        const bx = LAY.tape.x + (k + 0.5) * (LAY.tape.w / REG_N);
        for (let i = 0; i < MADE_PER_ARR; i++) {
          const q = popAt(this._popAge, i * 0.16);
          if (!q) continue;
          const px = bx - 20 + i * 20;
          ctx.save();
          ctx.globalAlpha *= q.alpha;
          ctx.beginPath();
          ctx.arc(px, LAY.tape.y + 30, 5.5 * q.scale, 0, Math.PI * 2);
          ctx.fillStyle = c[REGIONS[k].col];
          ctx.fill();
          ctx.restore();
        }
      }
    }
    // the copyist walks the tape while a run plays
    if (running) {
      const bx = LAY.tape.x + (this._runAt + 0.5) * (LAY.tape.w / REG_N);
      const s = b.run.result[this._runAt];
      drawCopyist(ctx, c, bx, LAY.copyY, 19, t, {
        col: c.s8, working: 1, grip: 0.9, spin: t * 9,
        mood: s === 'tight' ? 'sad' : s === 'waiting' ? 'oops' : 'happy',
      });
    }

    drawTapeLabels(ctx, c, b, LAY.labels, t);
    drawBin(ctx, c, LAY.bin, { factors: b.factors, fly: b.fly, t });
    drawCellCard(ctx, c, LAY.cell, b, t);
    drawOutCard(ctx, c, LAY.out, b, { read: reading });

    if (this.stage === S_LENS) return;
    this._hint(ctx, c, t);
  }

  /** One line that says what this beat is asking for. Never a sentence of prose. */
  _hint(ctx, c, t) {
    const b = this._board;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const at = LAY.head;
    if (b.run) {
      pill(ctx, c, 'running the cell', 300, at, { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    if (this._phase === 'fewest') {
      const q = popAt(this.age, 0.1);
      if (q) pill(ctx, c, 'fewest: 2 changes', 300, at, { bg: c.good, size: 15, ...q });
      return;
    }
    if (this._phase === 'made') {
      const q = popAt(this.age, 0.1);
      if (q) pill(ctx, c, `${b.changes} changes: 2 would do`, 300, at, { bg: c.warning, size: 15, ...q });
      return;
    }
    if (this._phase === 'done') {
      const r = b.read;
      const bad = r && (r.cell === 'mixed' || r.cell === 'none');
      pill(ctx, c, bad ? 'nothing like a cell yet' : 'that is a cell', 300, at, {
        bg: bad ? c.bad : c.good, size: 15,
      });
      return;
    }
    let text = 'tap a group to loosen it', col = c.accent;
    if (this.stage === S_MUSCLE) {
      if (b.looseTo[MUSCLE] < 0.5) { text = 'tap muscle to loosen it'; }
      else if (!b.factors[MUSCLE]) { text = 'now its factor from the bin'; }
      else { text = 'run the cell'; col = c.accent; }
    } else if (this.stage === S_NERVE) {
      if (b.looseTo[NERVE] > 0.5) { text = 'nerve is loose: wind it tight'; }
      else if (!b.factors[NERVE]) { text = 'put the nerve factor back'; }
      else { text = 'run: the factor is still on'; }
    } else if (this.stage === S_HOUSE) {
      text = b.read ? 'housekeeping never stopped' : 'run it, then read the last group';
    } else if (this.stage === S_CELLS) {
      const k = regOf(this._target);
      if (b.looseTo[k] < 0.5) text = `loosen ${this._target}`;
      else if (!b.factors[k]) text = `place the ${this._target} factor`;
      else text = 'run the cell';
    }
    pill(ctx, c, text, 300, at, { bg: col, size: 15, scale: pulse });
  }
}
