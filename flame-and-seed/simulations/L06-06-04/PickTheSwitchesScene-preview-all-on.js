/**
 * PickTheSwitchesScene-preview-all-on - blk-l06-06-04-s05 (what-if). Kabir's
 * plan: switch every gene in the cell on at once. Ajji says she can do it,
 * tomorrow, and it is chaos. The dial is the plan, and the run is held there
 * rather than played out - this is a preview, and the slide says so.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the blank tape, the question as a chip, and the two cards to
 *             commit to before the dial appears. The dial is not turned yet and
 *             nothing says what the all-on world looks like, so the prediction
 *             is still a guess. Every control is hidden on this beat.
 *   1 run   - the dial, starting on the real setting. OFF: housekeeping and one
 *             cell type loose, 2 of 7 regions copying, 30 of 42 coins left. ON:
 *             all seven regions loose with all seven factors bound, so the
 *             copyist runs the whole tape, 21 genes are copied at once, the
 *             till empties, and the cell fills with every kind of protein at
 *             once. The run then stops: it is held for tomorrow, not watched.
 *   2 nails - the held result stays up, two takeaway chips pop, the learner's
 *             two picks are marked against what the run really did, and the
 *             dial stays live so either world can be run again.
 *
 * Canvas: the copyist running the length of the tape, twenty-one proteins
 * piling up inside a cell whose face goes wrong, and the till emptying.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard } from '../shared/StoryKit.js';
import {
  REGIONS, REG_N, N_TYPED, GENES_PER, GENE_N, COINS0, CELL_COST, RUN_S, LAY,
  SwitchBoard, regOf, drawRegion, drawTapeLabels, drawCellCard, drawOutCard, drawCopyist,
  drawCellWithNucleus, drawCoin,
  mix, alpha, darken, lighten, rr, W, DOT, CHECK, CROSS,
} from './SwitchKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const HOUSE = regOf('house');
const REAL_CELL = 'muscle';
/* One status strip under the map, and the two questions the slide asks. */
const STATUS = { x: 16, y: 300, w: 648, h: 46 };
const PRED = [
  { x: 16, y: 356, w: 316, h: 148, q: 'the cost', a: 'the till empties', b: 'the till is fine', col: 's2' },
  { x: 348, y: 356, w: 316, h: 148, q: 'the cell', a: 'every kind at once', b: 'one kind, as usual', col: 's4' },
];
const PILE = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
  [0, 1], [1, 1], [3, 1], [4, 1], [6, 1],
  [2, 1], [5, 1], [0, 2], [2, 2], [3, 2], [1, 2],
  [4, 2], [6, 2], [5, 2], [0, 3], [3, 3], [1, 3], [2, 3], [4, 3], [6, 3], [5, 3],
];

export class PickTheSwitchesScenePreviewAllOn extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir wants to switch every gene in a cell on at once. Commit to what that would cost and what it would be '
    + 'first. With the dial off, the real setting: housekeeping and one cell type are loose with their factors bound, '
    + 'two of the seven groups of genes are copied, and thirty of forty-two coins are left. With the dial on, every '
    + 'region is loose and every switch protein is bound, so the copyist runs the whole tape, all twenty-one genes are '
    + 'copied at once, the till empties, and the cell is full of every kind of protein at once. The run is held there '
    + 'rather than watched, because this is a preview and tomorrow is when the cell is actually built. The tape itself '
    + 'never changes.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Every switch on: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Every switch on: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._board = new SwitchBoard();
    this._pick = [-1, -1, -1, -1];
    this._dialled = false;
    this._held = false;
    this._cheered = false;
    this._runAt = -1;
    this._done = new Set();
    this._popAge = 0;
    this.mode = 'off';   // the real cell until the dial is turned to ON
  }

  get _allOn() { return this.mode === 'on'; }

  // -- the stage ---------------------------------------------------------------------

  enter(stage) {
    this._board.reset();
    this._done = new Set();
    this._runAt = -1;
    // the pile's pop clock starts at the run, not at minus nine, or no bead ever
    // reaches its own time and the held cell is empty of proteins
    this._popAge = 0;
    this._held = false;
    this._cheered = false;
    if (stage === S_SETUP) {
      // the dial has not been turned yet, so nothing may report the all-on
      // world: the learner is being asked to predict it, not shown it
      this.mode = 'off';
    }
    this._dialled = stage === S_NAILS;      // the run beat is the turn-the-dial beat
    this._apply();
    if (stage === S_NAILS) this._board.start();
  }

  /** The dial's world: OFF is the real cell, ON is every switch thrown on. */
  _apply() {
    const b = this._board;
    b.reset();
    if (!this._allOn) {
      b.place(regOf(REAL_CELL), true);          // one cell type, housekeeping
    } else {
      for (let k = 0; k < REG_N; k++) b.place(k, true);
    }
    b.changes = 0;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return !!this._board.run; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._held = false;
      this._cheered = false;
      this._done = new Set();
      this._runAt = -1;
      this._popAge = 0;
      this._apply();
      this._board.start();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP) return;
    PRED.forEach((b, i) => {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        this._pick[i] = this._pick[i] === 0 ? 1 : 0;
        this.requestUiUpdate?.();
      }
    });
  }

  update(d) {
    this._popAge += d;
    const ev = this._board.step(d);
    if (this._board.run) {
      this._runAt = this._board.run.at;
      if (this._runAt >= 0) this._done.add(this._runAt);
    }
    if (ev === 'done') {
      this._runAt = REG_N;
      // a preview, not a run to watch: the moment is held here
      this._held = true;
      if (!this._cheered) {
        this._cheered = true;
        this.celebrate(LAY.out.x + LAY.out.w / 2, LAY.out.y + 40, 24);
      }
    }
  }

  busy() { return this._board.busy; }

  // -- the frame -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const b = this._board;
    pill(ctx, c, 'the same tape', 20, LAY.head, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this._allOn ? 'every switch on' : 'the real setting', 660, LAY.head, {
      bg: this._allOn ? c.bad : c.good, size: 15, align: 'right',
    });
    for (let k = 0; k < REG_N; k++) {
      drawRegion(ctx, c, k, { loose: b.loose, factors: b.factors, t });
    }
    if (b.run && this._runAt >= 0 && this._runAt < REG_N) {
      const bx = LAY.tape.x + (this._runAt + 0.5) * (LAY.tape.w / REG_N);
      drawCopyist(ctx, c, bx, LAY.copyY, 19, t, {
        col: c.s8, working: 1, grip: 0.9, spin: t * 9, mood: 'happy',
      });
    }
    drawTapeLabels(ctx, c, b, LAY.labels, t);
    drawCard(ctx, c, STATUS.x, STATUS.y, STATUS.w, STATUS.h);
    if (this.stage === S_SETUP) {
      this._status(ctx, c, t);
      this._setup(ctx, c, t);
      return;
    }
    this._status(ctx, c, t);
    drawCellCard(ctx, c, LAY.cell, b, t, { cell: this._allOn ? 'mixed' : REAL_CELL, title: 'the cell', changes: false });
    this._heldCard(ctx, c, t);      // the all-on cell, drawn over the plain one
    this._pickTally(ctx, c);
    drawOutCard(ctx, c, LAY.out, b, { read: b.read });

  }

  /** The cell, seen close: every kind of protein in it, or only one. */
  _heldCard(ctx, c, t) {
    const box = LAY.cell;
    if (!this._allOn || !this._done.size) return;
    const cx = box.x + 64, cy = box.y + 70;
    // a swelling cell, drawn as a soft blob with a face that goes wrong
    const swell = 1 + 0.05 * Math.sin(t * 1.6);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 38 * swell, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.bad, 0.34);
    ctx.fill();
    ctx.strokeStyle = alpha(c.bad, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    const shown = this._held ? PILE.length : Math.min(PILE.length, this._done.size * GENES_PER);
    for (let i = 0; i < shown; i++) {
      const [k, row] = PILE[i];
      const q = popAt(this._popAge, i * 0.035);
      if (!q) continue;
      const px = cx - 27 + (i % 7) * 9;
      const py = cy - 26 + row * 12;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      ctx.beginPath();
      ctx.arc(px, py, 4.6 * q.scale, 0, Math.PI * 2);
      ctx.fillStyle = c[REGIONS[k].col];
      ctx.fill();
      ctx.restore();
    }
    if (this._held) {
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.strokeStyle = darken(c.bgDeep, 0.1);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + s * 13 - 5, cy - 9); ctx.lineTo(cx + s * 13 + 5, cy + 1);
        ctx.moveTo(cx + s * 13 + 5, cy - 9); ctx.lineTo(cx + s * 13 - 5, cy + 1);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy + 20, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = darken(c.bgDeep, 0.1);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  /** The one line this beat is about, in a strip of its own. */
  _status(ctx, c, t) {
    const y = STATUS.y + STATUS.h / 2;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: the cost, and the cell', 200, y, {
        bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      pill(ctx, c, 'tap a card on each', 500, y, { bg: c.accent, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._board.run) {
      pill(ctx, c, 'running the tape', 340, y, { bg: c.accent, size: 15 });
      return;
    }
    const r = this._board.read;
    if (!this._held || !r) { pill(ctx, c, 'held for tomorrow', 340, y, { bg: c.warning, size: 15 }); return; }
    pill(ctx, c, 'held for tomorrow', 150, y, { bg: c.warning, size: 15 });
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.15);
      if (q) {
        pill(ctx, c, `${r.on} of ${REG_N} regions`, 400, y, { bg: r.on > 2 ? c.bad : c.good, size: 15, ...q });
        pill(ctx, c, r.coins === 0 ? 'till: empty' : `${r.coins} coins left`, 580, y, {
          bg: r.coins === 0 ? c.bad : c.good, size: 15, ...q,
        });
      }
    } else {
      pill(ctx, c, r.coins === 0 ? 'till: empty' : `${r.coins} coins left`, 520, y, {
        bg: r.coins === 0 ? c.bad : c.good, size: 15,
      });
    }
  }

  /** On setup the learner commits to one answer on each card. */
  _setup(ctx, c, t) {
    PRED.forEach((b, i) => {
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      pill(ctx, c, b.q, b.x + 16, b.y + 24, { bg: c[b.col], size: 15, align: 'left' });
      const pick = this._pick[i];
      [b.a, b.b].forEach((txt, k) => {
        const on = pick === k;
        pill(ctx, c, txt, b.x + 16, b.y + 72 + k * 36, {
          bg: on ? c.accent : mix(c.bgSurface, c.labelMuted, 0.78), size: 15, align: 'left',
        });
        pill(ctx, c, on ? 'pick' : 'tap', b.x + b.w - 16, b.y + 72 + k * 36, {
          bg: on ? c.accent : c.bgSurface, ink: on ? c.bgDeep : c.labelMuted, size: 14, align: 'right',
        });
      });
      if (pick >= 0) {
        // the commitment is recorded here, but it is not marked right or wrong
        // yet: nothing has been run, and the run is what will settle it
        pill(ctx, c, 'picked', b.x + b.w - 16, b.y + 24, {
          bg: c.accent, ink: c.bgDeep, size: 14, align: 'right',
        });
      } else {
        pill(ctx, c, 'tap one', b.x + b.w - 16, b.y + 24, {
          bg: mix(c.bgSurface, c.labelMuted, 0.78), size: 14, align: 'right',
        });
      }
    });
  }

  _result(ctx, c, t) { this._pickTally(ctx, c); }

  /** On nails, the learner's two picks marked against what the run really did. */
  _pickTally(ctx, c) {
    if (this.stage !== S_NAILS || !this._held || !this._allOn) return;
    const right = PRED.reduce((s, b, i) => s + (this._pick[i] >= 0 && this._pick[i] === this._realOf(i) ? 1 : 0), 0);
    const made = PRED.filter((b, i) => this._pick[i] >= 0).length;
    const txt = made === 0 ? 'no prediction' : right === made ? `picks: ${right} of ${made} right` : `picks: ${right} of ${made}`;
    pill(ctx, c, txt, LAY.cell.x + LAY.cell.w - 14, LAY.cell.y + 20, {
      bg: made === 0 ? mix(c.bgSurface, c.labelMuted, 0.82) : right === made ? c.good : c.warning,
      ink: made === 0 ? c.label : c.bgDeep, size: 14, align: 'right',
    });
  }

  /**
   * Which of a card's two answers the run really earned: 0 for the first line on
   * the card, 1 for the second, -1 before the run has settled anything. This is
   * what the picks are marked against, so the mark is read off the evidence the
   * learner just watched rather than off a constant.
   */
  _realOf(i) {
    const r = this._board.read;
    if (!r) return -1;
    if (i === 0) return r.coins <= 0 ? 0 : 1;
    return r.on > 2 ? 0 : 1;
  }
}
