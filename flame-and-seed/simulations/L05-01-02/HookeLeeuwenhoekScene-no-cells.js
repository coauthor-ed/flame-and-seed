/**
 * HookeLeeuwenhoekScene-no-cells - blk-l05-01-02-s05 (what-if). Kabir's world,
 * where living things are continuous stuff with no cells: a jelly-plant in a
 * glass tank. Predict what its root tip looks like, turn the dial, then run the
 * Prologue's boiled-seed test on it: boil one end, then cut a leaf.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the dead jelly-plant, Kabir's pinprick, and the question. Tap
 *             your answer; the dial stays hidden until you have committed.
 *   1 run   - the dial. OFF: the plant is built of boxes, so the damage from
 *             the boil dies out a couple of cells down and the leaf holds. ON:
 *             one smooth jelly, and the same boil runs the whole length. Both
 *             results land in the log, so they can be compared.
 *   2 nails - the two results side by side, and the three nails of the cell
 *             theory. The dial stays live.
 *
 * Canvas: a heat front travelling down a stem, sap leaving a cut, a dial that
 * turns; labels are short chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, darken, drawWall, drawShelf, leader } from '../shared/StoryKit.js';
import {
  PLANT, JellyModel, RESULTS, drawTank, drawPlant, drawKettle, drawScissors, drawLogTile,
  drawDial, tickMark, crossMark,
} from './CellKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const DIAL = { x: 566, y: 100, r: 34 };
const LOG = { x: 410, y: 220, w: 254, h: 280 };
const TILE = { w: 80, h: 30 };
const COL_CELLS = 490, COL_JELLY = 578;
const KETTLE = { x: 76, y: 172 };
const SHOOT_ONLY = 8;          // chainPoint(8) sits just above the soil

export class HookeLeeuwenhoekSceneNoCells extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'Kabir\'s jelly-plant in a glass tank, with a dial for a world where living things are continuous stuff ' +
    'with no cells. Predict what its root tip looks like, then turn the dial. With the dial off the plant is ' +
    'built of boxes: boiling one end kills only the cells at that end, and whatever spills out of them stays ' +
    'inside their own walls; the leaf holds, and a cut leaf loses only a few drops. With the dial on, the plant is one smooth jelly: ' +
    'boiling one end kills the whole plant, and cutting the leaf empties it. Both results stay in the log to ' +
    'be compared. Cells are compartments, so damage stays local and one cell can die without the rest.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No cells, only jelly: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No cells, only jelly: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'boil', label: 'Boil one end' },
    { type: 'button', id: 'cut', label: 'Cut a leaf' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._app = new JellyModel(true);
    this._dead = new JellyModel(false);      // Kabir's plant, killed by a pinprick
    this._dead.dead = PLANT.segs - 1;
    this._dead.phase = 'done';
    this._pick = null;                        // the setup prediction
    this._dialled = false;
    this._log = { boil: {}, cut: {} };
    this._found = false;
    this._foundAge = -1;
    this._pour = 0;
    this._close = 0;
    this._boxes = { boxes: null, smooth: null };
  }

  // -- Beats ---------------------------------------------------------------

  enter(stage) {
    this._app = new JellyModel(this.mode === 'off');
    this._pour = 0;
    this._close = 0;
    if (stage === STEP_SETUP) {
      this._pick = null;
      this._dialled = false;
    }
  }

  // -- Controls ------------------------------------------------------------

  isControlHidden(id) {
    return this.stage === STEP_SETUP;
  }

  isControlDisabled(id) {
    return (id === 'boil' || id === 'cut') && this._app.busy;
  }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'off' || id === 'on') this._setMode(id);
    else if (id === 'boil') this._app.boil();
    else if (id === 'cut') this._app.cut();
    this.requestUiUpdate?.();
  }

  _setMode(m) {
    this.mode = m;
    this._dialled = true;
    this._app = new JellyModel(m === 'off');
  }

  // -- Taps ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === STEP_SETUP) {
      for (const k of ['boxes', 'smooth']) {
        const b = this._boxes[k];
        if (b && p.x >= b.x0 - 14 && p.x <= b.x0 + b.w + 14 && Math.abs(p.y - 118) < 24) this._pick = k;
      }
      return;
    }
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) < DIAL.r + 18) {
      this._setMode(this.mode === 'on' ? 'off' : 'on');
    }
  }

  // -- Model ---------------------------------------------------------------

  update(d) {
    const ended = this._app.step(d);
    this._pour = this._app.phase === 'boil' ? Math.min(1, this._app.t * 2.6) : 0;
    this._close = this._app.cutU;
    if (ended) {
      const world = this._app.boxed ? 'cells' : 'jelly';
      this._log[ended][world] = ended === 'boil'
        ? (this._app.boxed ? RESULTS.boil.cells : RESULTS.boil.jelly)
        : (this._app.boxed ? RESULTS.cut.cells : RESULTS.cut.jelly);
      if (ended === 'boil' && this._log.boil.cells && this._log.boil.jelly
        && this._log.boil.cells !== this._log.boil.jelly && !this._found) {
        this._found = true;
        this._foundAge = 0;
        this.celebrate(PLANT.x, PLANT.top + 70, 30);
      }
    }
    if (this._foundAge >= 0) this._foundAge += d;
  }

  busy() {
    return this._app.busy;
  }

  // -- Draw ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, 482);
    for (const bx of [206, 288]) {
      rr(ctx, bx, 466, 22, 18, 5);
      ctx.fillStyle = darken(c.wood, 0.55);
      ctx.fill();
    }
    drawTank(ctx, c, t);
    if (this.stage === STEP_SETUP) this._setup(ctx, c, t);
    else this._run(ctx, c, t);
  }

  // Beat 0: the dead jelly-plant, and the prediction the learner must make.
  _setup(ctx, c, t) {
    drawPlant(ctx, c, this._dead, t, { upTo: SHOOT_ONLY });
    // Kabir's pinprick, still in the plant
    ctx.beginPath();
    ctx.moveTo(146, 214);
    ctx.lineTo(230, 170);
    ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(222, 164);
    ctx.lineTo(238, 178);
    ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    ctx.lineWidth = 4;
    ctx.stroke();
    pill(ctx, c, 'one pinprick', 128, 196, { bg: c.bad, size: 14 });
    // the question, and the two answers
    const q = popAt(this.age, 0.3);
    pill(ctx, c, 'root tip in this world?', 500, 66, { bg: c.warning, size: 16, display: true, ...(q || {}) });
    this._boxes.boxes = pill(ctx, c, 'boxes', 424, 118, { bg: this._pick === 'boxes' ? c.s1 : c.labelMuted, size: 16 });
    this._boxes.smooth = pill(ctx, c, 'smooth', 576, 118, { bg: this._pick === 'smooth' ? c.s1 : c.labelMuted, size: 16 });
    if (this._pick === 'boxes') tickMark(ctx, c, this._boxes.boxes.x0 + this._boxes.boxes.w + 18, 118, 9);
    if (this._pick === 'smooth') tickMark(ctx, c, this._boxes.smooth.x0 + this._boxes.smooth.w + 18, 118, 9);
    if (!this._pick) {
      pill(ctx, c, 'tap your answer', 500, 166,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'now turn the dial', 500, 166, { bg: c.labelMuted, size: 14 });
    }
    // the root tip stays a question mark until the dial is turned
    ctx.beginPath();
    ctx.arc(PLANT.x, 400, 34, 0, Math.PI * 2);
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, c, '?', PLANT.x, 400, { bg: c.warning, size: 18 });
  }

  // Beats 1 and 2: the world, the dial, and the log of both worlds.
  _run(ctx, c, t) {
    drawPlant(ctx, c, this._app, t, {});
    drawKettle(ctx, c, KETTLE.x, KETTLE.y, this._pour);
    drawScissors(ctx, c, PLANT.x + 88, 206, this._close);
    pill(ctx, c, 'boil here', KETTLE.x + 34, 244, { bg: c.labelMuted, size: 14 });
    const leaf = pill(ctx, c, 'the leaf', PLANT.x + 118, 152, { bg: c.labelMuted, size: 14 });
    leader(ctx, leaf.x0 - 8, 152, PLANT.x + 52, 208, alpha(c.labelMuted, 0.8));
    this._dial(ctx, c, t);
    this._logCard(ctx, c, t);
    if (this.stage === STEP_NAILS) this._nails(ctx, c);
    else if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then boil', 533, 186,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._pick) {
      const right = this._pick === 'smooth';
      const b = pill(ctx, c, `you said: ${this._pick}`, 545, 186, { bg: right ? c.good : c.bad, size: 15 });
      if (right) tickMark(ctx, c, b.x0 - 20, 186, 10);
      else crossMark(ctx, c, b.x0 - 20, 186, 10);
    }
  }

  _dial(ctx, c, t) {
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this.mode === 'on', t);
    pill(ctx, c, 'jelly world', DIAL.x, DIAL.y - 58, { bg: c.s5, size: 14 });
    const a = pill(ctx, c, 'OFF', DIAL.x - 44, DIAL.y + 52, { bg: this.mode === 'off' ? c.s5 : c.labelMuted, size: 15 });
    const b = pill(ctx, c, 'ON', DIAL.x + 44, DIAL.y + 52, { bg: this.mode === 'on' ? c.s3 : c.labelMuted, size: 15 });
    if (this.mode === 'off') tickMark(ctx, c, a.x0 - 16, DIAL.y + 52, 8);
    else tickMark(ctx, c, b.x0 + b.w + 16, DIAL.y + 52, 8);
  }

  _logCard(ctx, c, t) {
    rr(ctx, LOG.x, LOG.y + 5, LOG.w, LOG.h, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, LOG.x, LOG.y, LOG.w, LOG.h, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'what each test did', LOG.x + LOG.w / 2, LOG.y + 26, { bg: c.s1, size: 15 });
    pill(ctx, c, 'cells', COL_CELLS + TILE.w / 2, LOG.y + 56, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'jelly', COL_JELLY + TILE.w / 2, LOG.y + 56, { bg: c.labelMuted, size: 14 });
    const rows = [
      { key: 'boil', label: 'boil', y: LOG.y + 92 },
      { key: 'cut', label: 'cut', y: LOG.y + 138 },
    ];
    for (const r of rows) {
      pill(ctx, c, r.label, LOG.x + 18, r.y + TILE.h / 2, { bg: c.labelMuted, size: 14, align: 'left' });
      const got = this._log[r.key];
      drawLogTile(ctx, c, COL_CELLS, r.y, TILE.w, TILE.h, got.cells, got.cells ? 'good' : null);
      drawLogTile(ctx, c, COL_JELLY, r.y, TILE.w, TILE.h, got.jelly, got.jelly ? 'bad' : null);
    }
    if (this.stage === STEP_RUN && this._app.phase === 'boil') {
      pill(ctx, c, this._app.boxed ? 'it dies out partway down' : 'it keeps going',
        LOG.x + LOG.w / 2, LOG.y + 188, { bg: this._app.boxed ? c.good : c.bad, size: 14 });
    } else if (this.stage === STEP_RUN && this._app.phase === 'cut') {
      pill(ctx, c, this._app.boxed ? 'only a few drops' : 'it all leaks out',
        LOG.x + LOG.w / 2, LOG.y + 188, { bg: this._app.boxed ? c.good : c.bad, size: 14 });
    } else if (this._foundAge >= 0 && this.stage === STEP_RUN) {
      const q = popAt(this._foundAge, 0.1);
      if (q) pill(ctx, c, 'the same boil, both worlds', LOG.x + LOG.w / 2, LOG.y + 188,
        { bg: c.good, size: 14, ...q });
    }
  }

  _nails(ctx, c) {
    const nails = [
      { text: 'damage stays local', col: 's1' },
      { text: 'chemistry stays separate', col: 's3' },
      { text: 'one cell can die', col: 's4' },
    ];
    nails.forEach((n, i) => {
      const q = popAt(this.age, 0.15 + i * 0.25);
      if (!q) return;
      pill(ctx, c, n.text, LOG.x + LOG.w / 2, LOG.y + 188 + i * 32, { bg: c[n.col], size: 14, ...q });
    });
  }
}
