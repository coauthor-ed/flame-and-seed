/**
 * HairpinFolderScene-no-fold - blk-l04-07-03-s05 (what-if). Kabir's world where
 * the backbone is too stiff to bend: the strand cannot fold back on itself, so no
 * pairs form inside it, it cannot make a clover leaf or a pocket, and all three
 * RNA tools in the seed are straight sticks that do nothing. It still reads as a
 * message. Every result is marked against what was really measured.
 *
 * Beats (the three STEP paragraphs, splitSteps() counts 3):
 *   0 Setup   - controls hidden. Kabir, his rule, the rigid strand, and the
 *               question the learner must commit to before the dial unlocks.
 *   1 Run     - the dial. OFF: the same 76 letters fold into the clover leaf and
 *               all three tools work. ON: the strand stays straight, no pairs
 *               form, and each tool gets a cross with the truth beside it.
 *   2 Nails   - the world stays, the dial stays live, and two takeaway chips pop.
 *
 * Canvas: the strand zips or refuses to, the dial pointer swings, and the three
 * tool marks change. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, mix, alpha, rr, leader,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  REAL, clover, rigidStrand, drawStrand, pillWidth, CLOVER_R, RIGID_BASE_R, drawBoard, drawSlate,
} from './HairpinKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const FOLD_S = 1.9, SOLVED_S = 1.4, CLAY = -24;
const BOARD = { x: 44, y: 40, w: 596, h: 362 };
const SLATE = { x: 44, y: 410, w: 596, h: 104 };
const LINE_Y = [26, 58, 90];
const DIAL = { x: 150, y: 100, r: 28 };
const KABIR = { x: 86, y: 396, s: 0.6 };
// the three things a folded RNA does that a rigid one cannot, in the slide's words
const TOOLS = [
  { id: 'carry', name: 'carries an amino acid' },
  { id: 'pocket', name: 'holds a molecule' },
  { id: 'cut', name: 'cuts and joins' },
];
// row two and row three of the slate, per world and per beat
const LINES = {
  off: {
    run: [{ txt: 'all three work', bg: 'good' }, { txt: 'a shape that does a job', bg: 'raised' }],
    nails: [{ txt: 'a message: the letters still read', bg: 'raised' }, { txt: 'a machine: it folds into a tool', bg: 'good' }],
  },
  on: {
    run: [{ txt: 'really: all three work', bg: 'warning' }, { txt: 'a message: the letters still read', bg: 'raised' }],
    nails: [{ txt: 'a message: the letters still read', bg: 'raised' }, { txt: 'a machine: no fold, no tool', bg: 'bad' }],
  },
};

export class HairpinFolderSceneNoFold extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the one fold is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's world, where the backbone is too stiff to bend. The seventy-six letter strand stays in a straight "
    + 'line, no pairs form inside it, and the three things a folded RNA does - carry an amino acid, hold a '
    + 'molecule in a pocket, and cut and join - all fail. Each failure is marked against what was really '
    + 'measured: with a backbone that can bend, the strand reads the same way and does all three. So RNA is a '
    + 'message because of its letters and a machine because it can fold.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Stiff backbone: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Stiff backbone: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._k = 1;                  // 1 folded, 0 rigid
    this._solved = null;
  }

  // -- beats ----------------------------------------------------------------------

  enter() {
    // the setup beat is Kabir's world: the strand is already rigid, and the
    // answer chips stay away so the learner has to commit to a prediction first
    this._k = this.stage === S_SETUP ? 0 : 1;
    this._solved = null;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._solved = null;
    }
    this.requestUiUpdate?.();
  }

  // -- model -----------------------------------------------------------------------

  update(d) {
    const target = this.mode === 'on' ? 0 : 1;
    if (this.stage !== S_SETUP && this._k !== target) {
      const step = d / FOLD_S;
      this._k = target > this._k ? Math.min(target, this._k + step) : Math.max(target, this._k - step);
    }
    if (this.stage !== S_SETUP && this._k === target && this._solved == null) {
      this._solved = 0;
      if (target === 1) this.celebrate(340, 220, 34);
    }
    if (this._solved != null) this._solved = Math.min(SOLVED_S, this._solved + d);
  }

  busy() { return (this._k !== 0 && this._k !== 1) || (this._solved != null && this._solved < SOLVED_S); }

  // -- paint -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBoard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    const k = this._k;
    // the setup does not say there are two worlds: the learner has to find out
    pill(ctx, c, this.stage === S_SETUP ? 'one strand, seventy-six letters' : 'the same 76 letters, either way',
      320, 26, { bg: c.accent, size: 15 });
    if (k < 0.5) this._drawRigid(ctx, c, t, k, this.stage === S_SETUP);
    else this._drawFolded(ctx, c, t, k);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else {
      this._drawDial(ctx, c, t);
      this._drawSlateBlock(ctx, c, t);
    }
  }

  lensRows() { return []; }

  // -- the two worlds ---------------------------------------------------------------

  _drawFolded(ctx, c, t, k) {
    drawStrand(ctx, c, clover(k, CLAY), { seq: REAL.seq, r: CLOVER_R, bonds: k > 0.5, w: 5 });
    pill(ctx, c, 'it folds', 100, 180, { bg: c.good, size: 15 });
    leader(ctx, 140, 180, 168, 186, c.good, 0.9);
  }

  _drawRigid(ctx, c, t, k, setup = false) {
    drawStrand(ctx, c, rigidStrand(216, 282), { seq: REAL.seq, r: RIGID_BASE_R, bonds: false, w: 5 });
    // a bar over the strand: this one cannot bend back on itself
    rr(ctx, 70, 140, 540, 24, 12);
    ctx.fillStyle = c.bad;
    ctx.fill();
    pill(ctx, c, 'too stiff to bend back', 340, 152, { bg: c.bad, size: 15 });
    pill(ctx, c, 'all 76 letters, in one straight line', 340, 180, { bg: c.raised, size: 14, ink: c.labelMuted });
    // on setup the three answers stay off screen: the learner has not guessed yet
    if (setup) return;
    pill(ctx, c, 'it still reads', 230, 336, { bg: c.raised, size: 15, ink: c.label });
    pill(ctx, c, 'no fold, no clover leaf', 500, 336, { bg: c.warning, size: 15 });
    pill(ctx, c, 'no pairs form', 340, 378, { bg: c.raised, size: 15, ink: c.labelMuted });
  }

  // -- the dial ---------------------------------------------------------------------

  _drawDial(ctx, c, t) {
    const on = this.mode === 'on';
    ctx.save();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r + 6, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.raised, c.bgDeep, 0.3);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    // the pointer swings to whichever world is live
    const a = on ? Math.PI * 0.5 : -Math.PI * 0.5;
    ctx.save();
    ctx.strokeStyle = on ? c.bad : c.good;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y);
    ctx.lineTo(DIAL.x + Math.cos(a) * (DIAL.r - 6), DIAL.y + Math.sin(a) * (DIAL.r - 6));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.restore();
    pill(ctx, c, 'OFF', DIAL.x - DIAL.r - 22, DIAL.y, {
      bg: on ? c.raised : c.good, size: 14, ink: on ? c.labelMuted : c.bgDeep,
    });
    pill(ctx, c, 'ON', DIAL.x + DIAL.r + 22, DIAL.y, {
      bg: on ? c.bad : c.raised, size: 14, ink: on ? c.bgDeep : c.labelMuted,
    });
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 470, DIAL.y, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  // -- setup ------------------------------------------------------------------------

  _drawSetup(ctx, c, t) {
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'think', t);
    pill(ctx, c, "Kabir's rule", 200, 424, { bg: c.warning, size: 15 });
    leader(ctx, 156, 418, 116, 386, c.warning, 0.9);
    const q = popAt(this.age, 0.5);
    pill(ctx, c, 'predict: can RNA still do anything?', 420, 466, {
      bg: c.warning, size: 16, display: true, ...(q || {}),
    });
    pill(ctx, c, 'he has seen this trade before', 420, 502, { bg: c.raised, size: 14, ink: c.labelMuted });
  }

  // -- the three tools, marked against what was really measured ---------------------

  _drawSlateBlock(ctx, c, t) {
    const on = this.mode === 'on';
    drawSlate(ctx, c, SLATE.x, SLATE.y, SLATE.w, SLATE.h);
    // the three tools, chained by measured width and centred as one row
    const widths = TOOLS.map((tool) => pillWidth(ctx, c, tool.name, 14));
    const row = widths.reduce((a, w) => a + w, 0) + (TOOLS.length - 1) * 16 + TOOLS.length * 22;
    let x = (680 - row) / 2 + 8;
    TOOLS.forEach((tool, i) => {
      pill(ctx, c, tool.name, x + 22 + widths[i] / 2, SLATE.y + LINE_Y[0], {
        bg: on ? c.raised : c.bgSurface, size: 15, ink: on ? c.label : c.labelMuted,
      });
      this._mark(ctx, x + 8, SLATE.y + LINE_Y[0], 9, on, c);
      x += widths[i] + 16 + 22;
    });
    const lines = (this.stage === S_NAILS ? LINES[on ? 'on' : 'off'].nails : LINES[on ? 'on' : 'off'].run);
    lines.forEach((ln, i) => {
      const at = this.stage === S_NAILS ? 0.3 + i * 0.35 : 0.1;
      const q = popAt(this.age, at);
      if (!q) return;
      pill(ctx, c, ln.txt, 340, SLATE.y + LINE_Y[i + 1], {
        bg: c[ln.bg], size: 15, ink: ln.bg === 'raised' ? c.label : c.bgDeep, ...q,
      });
    });
  }

  /** A tick when the tool works, a cross when the rigid strand cannot do it. */
  _mark(ctx, x, y, r, failed, c) {
    ctx.save();
    ctx.strokeStyle = failed ? c.bad : c.good;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (failed) {
      ctx.moveTo(x - r, y - r);
      ctx.lineTo(x + r, y + r);
      ctx.moveTo(x + r, y - r);
      ctx.lineTo(x - r, y + r);
    } else {
      ctx.moveTo(x - r, y);
      ctx.lineTo(x - r * 0.2, y + r * 0.8);
      ctx.lineTo(x + r, y - r * 0.8);
    }
    ctx.stroke();
    ctx.restore();
  }
}
