/**
 * GrowTheColonyScene-signal-proof - blk-l07-03-03-s06 (what-if). Run the
 * surface bench in Kabir's world, where the leaked signal is too big to
 * diffuse away, so the flow cannot wash it off the surface.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - one surface under running water and the prediction question.
 *             Controls hidden: the learner commits before the dial appears.
 *   1 run   - the learner turns the dial and runs. Un-washable signal ON: the
 *             signal stays at the surface whatever the flow, so the cells
 *             reach threshold at once, everywhere, and every surface in the
 *             sim's body grows a biofilm within hours. The census is
 *             meaningless because the count never falls. OFF is our world,
 *             where the flow does wash it away, and every result is marked
 *             against that.
 *   2 nails - what this nails: a signal that diffuses is a signal that
 *             measures; a count that cannot be washed away is not a count.
 *             The dial stays live.
 *
 * Canvas, driving the shared Colony bench; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font, mix, alpha, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  FLOW, THRESH, HOURS, BODY_SITES, Colony, drawBench, drawFlow, drawHaze,
  drawThreshold, drawSlime, drawColony, cardTitle, markBadge,
} from './ColonyKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const BENCH = { x: 24, y: 130, w: 372, h: 188 };
const STONE = BENCH.y + BENCH.h;
const KABIR = { x: 454, y: 116 };
const RULE = { x: 416, y: 26, w: 248, h: 250 };
const NOTE = { x: 416, y: 290, w: 248, h: 90 };
const ASK = { x: 24, y: 26, w: 372, h: 74 };
const GRID = { x: 416, y: 26, dx: 126, dy: 116, w: 122, h: 108 };
const READ = { x: 416, y: 282, w: 248, h: 218 };
const BOTTOM = { x: 24, y: 386, w: 372, h: 114 };

export class GrowTheColonySceneSignalProof extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A counterfactual. In our world the signal molecule each bacterium leaks diffuses away and water flowing past ' +
    'washes it off the surface, so on a clean, smooth surface a fast stream keeps the concentration below the ' +
    'threshold and the colony never makes a slime. In Kabir world the signal is too big to diffuse away: it stays ' +
    'on the surface whatever the flow does, the cells reach threshold at once, everywhere, and every surface in the ' +
    'body - teeth, gut, tubes and skin - grows a biofilm within hours. Because the count never falls, the census is ' +
    'meaningless. A signal that diffuses is a signal that measures, and a count that cannot be washed away is not a ' +
    'count.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Un-washable signal: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Un-washable signal: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'flow', label: 'Flow:', options: [
      { value: 'fast', label: 'fast' },
      { value: 'slow', label: 'slow' },
      { value: 'none', label: 'still' },
    ] },
    { type: 'button', id: 'run', label: 'Run 8 hours' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';                 // the host highlights the active dial button
    this._col = new Colony('fast');
    this._dialled = false;
    this._doneAt = -1;
    this._settle = 0;
    this._celebrated = false;
    this._shown = { signal: 0, crossed: 'no', slime: 0, sites: 0 };
    this._holdT = 0;     // seconds since the read-out was last re-read
  }

  // -- stage setup -----------------------------------------------------------------

  enter(stage) {
    this.mode = 'off';
    this._col.reset(stage === STEP_SETUP ? 'fast' : 'fast', false);
    this._dialled = false;
    this._doneAt = -1;
    this._settle = 0;
    this._holdT = 0;
    this._celebrated = false;
    this._shown = { signal: 0, crossed: 'no', slime: 0, sites: 0 };
    if (stage === STEP_NAILS) this._seedNails();
  }

  /**
   * The nails beat must read correctly when it is the first beat the scene
   * ever sees, so it arrives with both worlds already run.
   */
  _seedNails() {
    this.mode = 'on';
    this._dialled = true;
    this._col.reset('fast', true);
    Object.assign(this._col, {
      hour: HOURS, signal: 439, peak: 439, crossed: true, crossHour: 1.2, slime: 1, running: false, done: true,
    });
    this._shown = { signal: 439, crossed: 'yes', slime: 500, sites: 4 };
    this._holdT = 0;
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden() { return this.stage === STEP_SETUP; }

  isControlDisabled() { return this._col.running; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._col.reset(this._col.flow, id === 'on');
      this._col.start();
      this._doneAt = -1;
      this._settle = 0;
    } else if (id === 'flow') {
      this._col.reset(value, this.mode === 'on');
      this._doneAt = -1;
      this._settle = 0;
    } else if (id === 'run') {
      this._col.reset(this._col.flow, this.mode === 'on');
      this._col.start();
      this._doneAt = -1;
      this._settle = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    const ev = this._col.step(d);
    if (this._col.running && (this._holdT += d) > 0.6) this._hold();
    if (this._settle > 0) this._settle = Math.max(0, this._settle - d);
    if (ev === 'done' && this._doneAt < 0) {
      this._doneAt = this.clock;
      this._settle = 1.2;
      this._hold();
      if (this._shown.sites >= BODY_SITES.length && !this._celebrated) {
        this._celebrated = true;
        this.celebrate(BENCH.x + BENCH.w / 2, STONE - 20, 30);
      }
    }
  }

  /** How many of the body's surfaces have grown a mat, from the same run. */
  _sites() {
    return this._col.slime > 0.25 ? BODY_SITES.length : 0;
  }

  _hold() {
    const col = this._col;
    this._shown = {
      signal: Math.round(col.signal),
      crossed: col.crossed ? 'yes' : 'no',
      slime: col.slimeUm,
      sites: this._sites(),
    };
    this._holdT = 0;
  }

  busy() { return this._col.running || this._settle > 0; }

  // -- paint ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawBench(ctx, c, t);
    if (this.stage === STEP_SETUP) this._drawSetup(ctx, c, t);
    else this._drawReadout(ctx, c, t);
    this._drawBottom(ctx, c, t);
  }

  _drawBench(ctx, c, t) {
    const col = this._col;
    const on = this.mode === 'on';
    drawBench(ctx, c, { box: BENCH });
    drawHaze(ctx, c, BENCH, col.signal, col.arrowPx, t);
    drawFlow(ctx, c, BENCH, col.arrowPx, t);
    drawThreshold(ctx, c, BENCH);
    drawColony(ctx, c, BENCH, { cells: col.cells, crossed: col.crossed, t });
    drawSlime(ctx, c, BENCH, col.slime, t);
    if (this.stage === STEP_SETUP) return;
    pill(ctx, c, on ? "Kabir's world" : 'our world', BENCH.x + BENCH.w / 2, BENCH.y + 40,
      { bg: on ? c.warning : c.good, size: 15 });
    pill(ctx, c, on ? 'count never falls' : FLOW[col.flow].label, BENCH.x + BENCH.w / 2, STONE - 70,
      { bg: on ? c.warning : c.accent, size: 15 });
  }

  /**
   * Setup: the prediction question, Kabir and his rule, and the one change he
   * made - a signal too big to leave the surface. Nothing else is on offer
   * until the learner commits, so the dial stays hidden.
   */
  _drawSetup(ctx, c, t) {
    const q = popAt(this.age, 0.35);
    if (!q) return;
    drawCard(ctx, c, ASK.x, ASK.y, ASK.w, ASK.h);
    cardTitle(ctx, c, ASK.x + 16, ASK.y + 18, 'predict first');
    pill(ctx, c, 'in fast flow, does the count still rise?', ASK.x + ASK.w / 2, ASK.y + 52, {
      bg: c.warning, size: 15, ...q,
    });
    // Kabir, and the one thing he changed
    drawCard(ctx, c, RULE.x, RULE.y, RULE.w, RULE.h);
    drawKabir(ctx, c, KABIR.x, KABIR.y, 0.66, 'proud', t);
    pill(ctx, c, "Kabir's rule", RULE.x + 150, RULE.y + 32, { bg: c.flame, size: 15, ...q });
    // our signal: small, and the flow takes it past
    drawSignalRow(ctx, c, RULE.x + 14, RULE.y + 100, RULE.w - 28, 'our signal', false, t);
    // his signal: big, and it stays whatever the flow does
    drawSignalRow(ctx, c, RULE.x + 14, RULE.y + 152, RULE.w - 28, 'too big to diffuse', true, t);
    pill(ctx, c, 'the count can never fall', RULE.x + RULE.w / 2, RULE.y + 224, { bg: c.warning, size: 15, ...q });
    drawCard(ctx, c, NOTE.x, NOTE.y, NOTE.w, NOTE.h);
    cardTitle(ctx, c, NOTE.x + 16, NOTE.y + 16, 'he lets it diffuse again');
    pill(ctx, c, 'one surface, one mat', NOTE.x + NOTE.w / 2, NOTE.y + 58, { bg: c.labelMuted, size: 15, ...q });
  }

  /** The run beat's right column: the reading, and the four surfaces. */
  _drawReadout(ctx, c, t) {
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    cardTitle(ctx, c, READ.x + 16, READ.y + 16, 'the count at the surface');
    const rows = [
      ['signal', String(this._shown.signal), this._shown.signal >= THRESH ? c.good : c.label],
      ['crossed', this._shown.crossed, this._shown.crossed === 'yes' ? c.good : c.label],
      ['matted', `${this._shown.sites} of 4`, this._shown.sites > 0 ? c.broth : c.label],
    ];
    rows.forEach((r, i) => {
      const y = READ.y + 52 + i * 38;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r[0], READ.x + 16, y);
      ctx.fillStyle = r[2];
      ctx.font = font(c, 800, 24, true);
      ctx.textAlign = 'right';
      ctx.fillText(r[1], READ.x + READ.w - 16, y);
    });
    // the four surfaces the slide names, each a patch that mats or does not
    const matted = this._shown.sites > 0;
    BODY_SITES.forEach((site, i) => {
      const gx = GRID.x + (i % 2) * GRID.dx;
      const gy = GRID.y + Math.floor(i / 2) * GRID.dy;
      const q = popAt(this.age, 0.6 + i * 0.16);
      if (!q) return;
      drawCard(ctx, c, gx, gy, GRID.w, GRID.h, q.alpha);
      const bx = gx + 12, bw = GRID.w - 24, by = gy + 62;
      rr(ctx, bx, by, bw, 18, 8);
      ctx.fillStyle = mix(c.bgSurface, c.waste, 0.7);
      ctx.fill();
      if (matted) {
        const h = 20 + 20 * Math.min(1, this._col.slime);
        ctx.beginPath();
        ctx.moveTo(bx - 3, by + 2);
        ctx.lineTo(bx - 3, by - h + 4);
        for (let k = 0; k <= 5; k++) {
          const px = bx - 3 + (k / 5) * (bw + 6);
          ctx.quadraticCurveTo(px - (bw + 6) / 10, by - h - 3 + 2 * Math.sin(t * 1.6 + k), px, by - h);
        }
        ctx.lineTo(bx + bw + 3, by + 2);
        ctx.closePath();
        ctx.fillStyle = alpha(c.broth, 0.8);
        ctx.fill();
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.arc(bx + 16 + k * ((bw - 32) / 3), by - h + 12 + (k % 2) * 8, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = c.mold;
          ctx.fill();
        }
      } else {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(bx + 22 + k * ((bw - 44) / 2), by - 6, 4, 0, Math.PI * 2);
          ctx.fillStyle = c.mold;
          ctx.fill();
        }
      }
      pill(ctx, c, site.label, gx + GRID.w / 2, gy + 90, { bg: matted ? c.broth : c.labelMuted, size: 15, ...q });
    });
    pill(ctx, c, matted ? 'all four, within hours' : 'nothing has matted yet',
      GRID.x + GRID.dx / 2 + GRID.w / 2, GRID.y + 2 * GRID.dy + 2, {
        bg: matted ? c.good : c.raised, ink: matted ? undefined : c.label, size: 15,
      });
  }

  /**
   * The band under the bench: the run's own numbers, or on the nails beat the
   * two worlds side by side with a tick and a cross.
   */
  _drawBottom(ctx, c, t) {
    if (this.stage !== STEP_NAILS) { this._drawRunLog(ctx, c, t); return; }
    const cards = [
      { head: 'our world', val: 'washed away', mark: true, markCol: c.good, at: 0.3, peak: '11 units' },
      { head: "Kabir's world", val: 'never falls', mark: false, markCol: c.bad, at: 0.9, peak: '439 units' },
    ];
    cards.forEach((k, i) => {
      const q = popAt(this.age, k.at);
      if (!q) return;
      const x = BOTTOM.x + 8 + i * 182;
      const w = 174;
      drawCard(ctx, c, x, BOTTOM.y, w, 76);
      cardTitle(ctx, c, x + 14, BOTTOM.y + 16, k.head, i ? c.warning : c.s1);
      pill(ctx, c, k.peak, x + w / 2, BOTTOM.y + 46, { bg: c.raised, ink: c.label, size: 15, ...q });
      markBadge(ctx, c, x + w - 22, BOTTOM.y + 46, k.mark, k.markCol, { r: 11, ...q });
    });
    const q1 = popAt(this.age, 1.6);
    if (!q1) return;
    pill(ctx, c, 'a signal that diffuses measures', BOTTOM.x + BOTTOM.w / 2, BOTTOM.y + 90, { bg: c.accent, size: 15, ...q1 });
    pill(ctx, c, 'a count that never falls is not a count', BOTTOM.x + BOTTOM.w / 2, BOTTOM.y + 112, { bg: c.raised, ink: c.label, size: 14, ...q1 });
  }

  /** The run's own record, so the numbers are comparable across the two worlds. */
  _drawRunLog(ctx, c, t) {
    const col = this._col;
    const running = col.running;
    drawCard(ctx, c, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h);
    cardTitle(ctx, c, BOTTOM.x + 16, BOTTOM.y + 16, this.stage === STEP_SETUP ? "Kabir's sim-self" : 'this run');
    if (this.stage === STEP_SETUP) {
      const q = popAt(this.age, 0.9);
      if (!q) return;
      pill(ctx, c, 'four surfaces, all still clean', BOTTOM.x + BOTTOM.w / 2, BOTTOM.y + 52, { bg: c.labelMuted, size: 15, ...q });
      pill(ctx, c, 'turn the dial, then run', BOTTOM.x + BOTTOM.w / 2, BOTTOM.y + 84, { bg: c.accent, size: 15, ...q });
      pill(ctx, c, 'predict first, then turn the dial', BOTTOM.x + BOTTOM.w / 2, BOTTOM.y + 110, { bg: c.raised, ink: c.label, size: 14, ...q });
      return;
    }
    const rows = [
      ['hours', running ? `${col.hour.toFixed(1)} of ${HOURS}` : `${HOURS}`, c.label],
      ['peak signal', `${Math.round(col.peak)} units`, col.peak >= THRESH ? c.good : c.label],
      ['threshold', col.crossed ? `crossed at ${col.crossHour.toFixed(1)} h` : 'never crossed',
        col.crossed ? c.good : c.labelMuted],
    ];
    rows.forEach((r, i) => {
      const y = BOTTOM.y + 46 + i * 26;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r[0], BOTTOM.x + 18, y);
      ctx.fillStyle = r[2];
      ctx.font = font(c, 800, 15);
      ctx.fillText(r[1], BOTTOM.x + 130, y);
    });
    if (this._doneAt < 0 && !this._dialled) {
      pill(ctx, c, 'turn the dial, then run', BOTTOM.x + BOTTOM.w - 16, BOTTOM.y + 16, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }
}

/** A signal molecule row: ours drifts off with the flow, his never leaves. */
function drawSignalRow(ctx, c, x, y, w, label, stuck, t) {
  rr(ctx, x, y, w, 46, 9);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 12, y + 14);
  // the flow, always the same, so the only difference is the molecule
  const ly = y + 32;
  ctx.save();
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 14, ly);
  ctx.lineTo(x + w - 16, ly);
  ctx.moveTo(x + w - 24, ly - 5);
  ctx.lineTo(x + w - 16, ly);
  ctx.lineTo(x + w - 24, ly + 5);
  ctx.stroke();
  if (stuck) {
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 22, ly - 9);
    ctx.lineTo(x + 22, ly + 9);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const drift = stuck ? 0 : ((t * 22 + i * 20) % 92);
    const px = x + 28 + (stuck ? i * 22 : drift);
    ctx.beginPath();
    ctx.arc(px, ly, stuck ? 6.5 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s5, stuck ? 0.9 : 0.7);
    ctx.fill();
  }
}
