/**
 * NucleusTourScene-no-envelope - blk-l06-05-01-s05 (what-if). Kabir takes the
 * envelope away and the cell's writing and reading end up in one room. The
 * learner predicts, turns the dial, and runs the cell: with the wall up the
 * message is finished before it leaves and every protein is right; with the
 * wall gone the ribosome reaches the message while the copyist is still
 * writing, the cutters get at the thread, and some of the six proteins come
 * out half-edited. Which ones is fixed, not computed: the editing that decides
 * it is the next lesson, and the card says so.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the cell with its wall, the copyist at work inside, the ribosome
 *              waiting outside, and the question as a chip. No controls yet.
 *   1 run   - the dial. Turn it, then run the cell; the run shows what the
 *              ribosome meets, what the cutters find, and what comes out.
 *   2 nails - the result held on screen with the two things the wall buys, and
 *              the dial still live so the other world can be run.
 *
 * Canvas: the wall lifting away, the copyist writing, the ribosome landing on a
 * message that is still growing, the cutters at the thread and the proteins
 * flying to their slots are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, pill, popAt, alpha, mix, sparkle } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  CELL, PROTEINS, OpenCell, drawCellRoom, drawDnaThread, drawProteinGrid,
  drawBilayer, drawPore, drawCopyist, drawMrna, drawRibosome, drawShears,
} from './NucleusTourKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
/** How long the verdict and the three nail chips take to land. */
const END_S = 2.5;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
export class NucleusTourSceneNoEnvelope extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'A plant cell with its nuclear envelope switched off, beside the same cell with the wall up. With the wall, the ' +
    'copyist finishes the message, a carrier escorts it out through a pore, and only then does a ribosome read it: ' +
    'all six proteins are made correctly and the DNA thread is unmarked. Without the wall the ribosome reaches the ' +
    'message while the copyist is still writing, the cell\'s cutters nick the exposed thread, and proteins come out ' +
    'half-edited. Which ones is fixed rather than worked out, because the editing that decides it is the next lesson.';

  static CONTROLS = [
    { type: 'button', id: 'on', label: 'The envelope: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'The envelope: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the cell' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';                 // read by the host to highlight the dial button
    this._cell = new OpenCell();
    this._dialled = false;
    this._endedAt = -1;
    this._copyX = CELL.dnaX0 + 120;
  }

  enter(stage) {
    this._endedAt = -1;
    this._dialled = false;
    this._cell.reset(true);
    this._copyX = CELL.dnaX0 + 120;
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._cell.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._cell.reset(id === 'on');
      this._endedAt = -1;
    } else if (id === 'run') {
      this._cell.run(this.mode === 'on');
      this._endedAt = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const c = this._cell;
    if (c.busy) this._copyX = CELL.dnaX0 + 120 + c.written * 120;
    const ended = c.step(d);
    if (ended === 'end' && this._endedAt < 0) {
      this._endedAt = 0;
      this.requestUiUpdate?.();
    }
    if (this._endedAt >= 0 && this._endedAt < END_S) this._endedAt += d;
  }

  busy() { return this._cell.moving || (this._endedAt >= 0 && this._endedAt < END_S); }

  draw(ctx, c, t) {
    const cell = this._cell;
    drawWall(ctx, c);
    pill(ctx, c, this.mode === 'on' ? 'the envelope is up' : 'no envelope', 22, 26, {
      bg: this.mode === 'on' ? c.s7 : c.bad, size: 15, align: 'left',
    });
    this._drawInside(ctx, c, t);
    this._drawBelow(ctx, c, t);
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'what changes about reading the tape?', W / 2, 500, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then run', W / 2, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._endedAt >= 0) this._drawVerdict(ctx, c);
  }

  /** The room, its wall, the thread and the copyist. */
  _drawInside(ctx, c, t) {
    const cell = this._cell;
    drawCellRoom(ctx, c, { t, alpha: 1 - cell.gone * 0.3 });
    // the wall, until it is taken away
    const wallA = 1 - cell.gone;
    const lift = cell.gone * 26;
    if (wallA > 0.02) {
      drawBilayer(ctx, c, CELL.memI - lift, { alpha: wallA, poreX: CELL.poreX, head: mix(c.s7, c.label, 0.14) });
      drawBilayer(ctx, c, CELL.memO - lift, { alpha: wallA, poreX: CELL.poreX, head: c.s7 });
      drawPore(ctx, c, CELL.poreX, CELL.midY - lift, { t, open: cell.dilate, alpha: wallA });
      pill(ctx, c, 'the envelope', 108, CELL.midY - lift, { bg: c.s7, size: 14, alpha: wallA });
    }
    // the thread, and the nicks the cutters left in it
    drawDnaThread(ctx, c, t, { nicks: cell.nicks });
    // the copyist at work, with the message growing under it
    drawCopyist(ctx, c, this._copyX, CELL.dnaY + 40, 15, t, {
      spin: t * 3.4, working: cell.busy && cell.ph !== 'damage' ? 1 : 0,
    });
    const shown = Math.round(cell.written * 5);
    for (let i = 0; i < shown; i++) {
      drawMrna(ctx, c, 78 + i * 24, CELL.mrnaY, 0, { plain: true });
    }
    if (cell.nicks.length === 0) pill(ctx, c, 'the thread', 620, CELL.dnaY - 34, { bg: c.s1, size: 14, align: 'right' });
    // the cutters, once there is nothing between them and the thread
    for (let k = 0; k < cell.cutting; k++) {
      const q = cell.cutterAt(k);
      const wob = Math.sin(t * 3 + k * 2) * 5;
      drawShears(ctx, c, q.x + wob, q.y, 0.5 + 0.4 * Math.sin(t * 4 + k), t);
    }
    if (cell.cutting) {
      pill(ctx, c, 'cutters at the thread', CELL.dnaX0 + 250, CELL.dnaY - 66, { bg: c.bad, size: 14 });
    }
  }

  /** The workshop: the ribosome, the message, the grid of proteins. */
  _drawBelow(ctx, c, t) {
    const cell = this._cell;
    const nails = this.stage === S_NAILS;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(16, CELL.memO + 12);
    ctx.lineTo(372, CELL.memO + 12);
    ctx.lineTo(372, 470);
    ctx.quadraticCurveTo(372, 484, 358, 484);
    ctx.lineTo(30, 484);
    ctx.quadraticCurveTo(16, 484, 16, 470);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.s6, 0.1);
    ctx.fill();
    ctx.clip();
    for (const [gx, gy, gr] of [[70, 300, 5], [110, 420, 3.6], [330, 460, 4.2], [300, 300, 3.2], [60, 350, 3.2]]) {
      ctx.beginPath();
      ctx.arc(gx, gy, gr, gr * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s6, 0.45);
      ctx.fill();
    }
    ctx.restore();
    // two ribosomes already at work elsewhere in the cytoplasm
    drawRibosome(ctx, c, 158, 442, 0.8, false, t);
    drawRibosome(ctx, c, 322, 316, 0.72, false, t);
    // the message on its way down, and the ribosome on it
    const early = cell.coupled && cell.written < 1;
    const riboY = CELL.ribo.y;
    if (cell.written > 0 && !nails) {
      const dy = lerp(CELL.mrnaY, riboY - 22, Math.min(1, cell.written * 1.4));
      drawMrna(ctx, c, 208, dy, 0, { plain: true });
    }
    const present = cell.written > 0.3 || cell.made.some((v) => v != null);
    if (present && !nails) {
      drawRibosome(ctx, c, CELL.ribo.x, riboY, 1.15, cell.busy && cell.ph === 'make', t);
      pill(ctx, c, 'the workshop', CELL.ribo.x, riboY + 44, { bg: c.s5, size: 14 });
      if (early) pill(ctx, c, 'reading while it is written', 58, 380, { bg: c.warning, size: 14, align: 'left' });
    } else if (!nails) {
      pill(ctx, c, 'the ribosome waits', CELL.ribo.x, 320, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'the workshop', CELL.ribo.x, 364, { bg: c.s5, size: 14 });
    }
    drawProteinGrid(ctx, c, cell.made, { t });
    // Kabir, proud of his own idea
    drawKabir(ctx, c, 104, 504, 0.6, this.mode === 'off' ? 'proud' : 'think', t);
  }

  /** What the run came to: the tally, and what the wall bought. */
  _drawVerdict(ctx, c) {
    const cell = this._cell;
    const a = this._endedAt;
    const odd = cell.made.reduce((n, v) => n + (v === false ? 1 : 0), 0);
    const good = odd === 0;
    const p = popAt(a, 0.15);
    if (p) {
      pill(ctx, c, good ? 'six of six right' : `${odd} of ${PROTEINS} half-edited`, 236, 500, {
        bg: good ? c.good : c.bad, size: 15, ...p,
      });
    }
    // The run computes the overlap, not the tally: what makes a protein odd is
    // the editing, which is the next lesson. Say so, or the learner watches a
    // fixed pattern and has no way to ask why protein four came out right.
    if (!good && a > 0.6) {
      const q2 = popAt(a, 0.6);
      if (q2) pill(ctx, c, "which ones is tomorrow's lesson", 236, 462, { bg: c.labelMuted, size: 14, ...q2 });
    }
    if (this.stage === S_NAILS) {
      const rows = this.mode === 'on'
        ? [
          { text: 'writing and reading: apart rooms', col: c.good, at: 0.5 },
          { text: 'the wall buys: protection', col: c.s7, at: 1.1 },
          { text: 'and time to edit the copy', col: c.s7, at: 1.7 },
        ]
        : [
          { text: 'writing and reading: one room', col: c.bad, at: 0.5 },
          { text: 'the thread is open to the cutters', col: c.warning, at: 1.1 },
          { text: 'no editing before it is read', col: c.warning, at: 1.7 },
        ];
      let y = 322;
      for (const r of rows) {
        const q = popAt(a, r.at);
        if (q) pill(ctx, c, r.text, 194, y, { bg: r.col, size: 14, ...q });
        y += 44;
      }
    }
    if (a < 1.6) sparkle(ctx, 236, 470, 12, alpha(c.warning, 0.6 * (1 - a / 1.6)));
  }
}

const lerp = (a, b, u) => a + (b - a) * u;
