/**
 * FeedbackFactoryScene-pepsin-awake - blk-l05-04-05-s05 (what-if). Kabir wakes
 * pepsin inside the cell that makes it and expects the cell to eat itself. It
 * does not: the inside of a cell is at about pH 7, and pepsin cuts only in acid
 * (L05-04-04: "does nothing at pH 7"). Acid is pepsin's second lock.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - pepsin asleep in the cell, its blocking tail over the pocket, the
 *             three things it would cut named beside it; predict first, and
 *             every control hidden.
 *   1 run   - the dial. ON: the tail is gone the moment the chain folds and
 *             the pocket is open, but at the cell's pH 7 pepsin cuts nothing.
 *             OFF: nothing at all moves either.
 *   2 nails - the takeaway chips: born asleep, works only in acid. The dial
 *             stays live.
 *
 * Canvas: a cell eaten from the inside, bits flying off the parts and the
 * neighbours going the same way; labels are chips and readings only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, darken, alpha, rr, ellipse, leader, drawWall, drawShelf } from '../shared/StoryKit.js';
import { CELLBOX, drawStomach, drawNeighbour, drawPart, drawBit, drawEnzyme, ball } from './FeedbackKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const DIGEST_S = 13;          // the cell comes apart, scaled to 13 s
// The slide says "in minutes". Nothing times a mammalian cell's self-digestion in
// minutes - lysosomal and autophagic turnover is a matter of hours - so the clock
// on screen counts the sim's own 13 seconds and says so, rather than printing a
// two-minute figure as though it had been measured.
const CLOCK_S = 13;
const PARTS = [
  { label: 'its own maker', x: 300, y: 212, kind: 'maker', at: 2.2 },
  { label: 'the wall pumps', x: 300, y: 280, kind: 'pump', at: 4.6 },
  { label: 'the workshop floor', x: 300, y: 348, kind: 'floor', at: 7 },
];
const NEIGHBOURS = [
  { x: 556, y: 218, at: 9.2 },
  { x: 604, y: 286, at: 10.4 },
  { x: 546, y: 344, at: 11.4 },
];
const PEP = { x: 398, y: 262, r: 40 };
/** The model: pepsin cuts only below about pH 5, and the inside of a cell is at pH 7. */
const CELL_PH = 7;
const CUTS_BELOW_PH = 5;
const CUTS = CELL_PH < CUTS_BELOW_PH;     // false: awake pepsin sits idle in the cell

export class FeedbackFactoryScenePepsinAwake extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A stomach-lining cell with pepsin asleep inside it, a blocking tail over its pocket, and beside it the three ' +
    'things pepsin would cut: the enzyme that made it, the pumps in the wall and the workshop floor. With pepsin ' +
    'made active inside the cell, the tail is gone the moment the chain folds and the pocket is open, but the ' +
    'inside of the cell is at pH 7, and pepsin does nothing at pH 7. Over the thirteen seconds on screen nothing ' +
    'is cut and the cell stays whole. Left asleep, nothing happens either. Pepsin has two locks: it is born ' +
    'asleep, and it works only in acid.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Pepsin awake in the cell: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Pepsin awake in the cell: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Wake it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._t = 0;
    this._awake = false;
    this._done = false;
    this._won = false;
    this._pop = -1;
  }

  enter(stage) {
    // the nails beat keeps the result the learner just made, and the dial with it
    if (stage === STEP_NAILS && this._done && this._awake) {
      this._dialled = true;
      return;
    }
    this.mode = 'off';
    this._awake = false;
    this._dialled = stage !== STEP_RUN;
    this._stop();
  }

  isControlHidden() { return this.stage === STEP_SETUP; }
  isControlDisabled(id) { return id === 'run' && this._t > 0 && this._t < DIGEST_S; }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._stop();
    } else if (id === 'run') {
      this._t = 0.001;
      this._awake = this.mode === 'on';
      this._done = false;
      this._won = false;
      this._pop = -1;
    }
    this.requestUiUpdate?.();
  }

  _stop() {
    this._t = 0;
    this._done = false;
    this._won = false;
    this._pop = -1;
  }

  update(d) {
    if (this._pop >= 0 && this._pop < 1) this._pop += d;
    if (this._t <= 0) return;
    this._t += d;
    if (this._t >= DIGEST_S && !this._done) {
      this._done = true;
      this._pop = 0;
      if (this._awake && !this._won) {
        this._won = true;
        this.celebrate(CELLBOX.x + CELLBOX.w / 2, CELLBOX.y + CELLBOX.h / 2, 30);
      }
    }
  }

  busy() { return this._t > 0 && this._t < DIGEST_S; }

  draw(ctx, c, t) {
    const box = CELLBOX;
    const on = this._awake;
    const run = this._t > 0;
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 100);
    // the stomach wall the cell sits in
    rr(ctx, 30, 118, 620, 306, 18);
    ctx.fillStyle = mix(c.bgDeep, c.s6, 0.14);
    ctx.fill();
    ctx.strokeStyle = alpha(c.s6, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    const eaten = CUTS && on && run ? Math.min(1, Math.max(0, (this._t - 1.4) / (DIGEST_S - 2.4))) : 0;
    drawStomach(ctx, c, { eaten });

    // the hole the cell leaves behind, under everything still inside it
    if (eaten > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, eaten);
      hole(ctx, c, box, eaten, t);
      ctx.restore();
    }
    // the three things inside, each named on the left with a leader
    for (const p of PARTS) {
      const dead = CUTS && on && run ? Math.min(1, Math.max(0, (this._t - p.at) / (DIGEST_S - p.at - 1))) : 0;
      drawPart(ctx, c, p.x, p.y, p.kind, { dead });
      if (dead > 0.08 && dead < 0.95) {
        for (let i = 0; i < 2; i++) drawBit(ctx, c, p.x, p.y, 4, c.waste, t, p.y + i * 2.3);
      }
      const col = dead > 0.5 ? c.bad : c.labelMuted;
      leader(ctx, 200, p.y, p.x - 30, p.y, col, 0.85);
      pill(ctx, c, p.label, 188, p.y, { bg: dead > 0.5 ? c.bad : c.labelMuted, size: 14, align: 'right' });
    }
    // the neighbours on the right, going the same way
    for (const nb of NEIGHBOURS) {
      const dead = CUTS && on && run ? Math.min(1, Math.max(0, (this._t - nb.at) / (DIGEST_S - nb.at - 0.6))) : 0;
      ctx.save();
      ctx.globalAlpha = 1 - dead * 0.5;
      drawNeighbour(ctx, c, nb.x, nb.y, 40, dead);
      ctx.restore();
      if (dead > 0.08 && dead < 0.95) drawBit(ctx, c, nb.x, nb.y, 4, c.waste, t, nb.x);
    }
    pill(ctx, c, 'the cells beside it', 578, 176, { bg: c.labelMuted, size: 14 });

    // pepsin: asleep with its tail over the pocket, or awake and cutting
    drawEnzyme(ctx, c, PEP.x, PEP.y, PEP.r, {
      col: c.s6, ph: 1.1, asleep: !on,
      face: !on ? 'sleep' : CUTS && this._done ? 'happy' : 'idle',
    });
    pill(ctx, c, 'pepsin', PEP.x, PEP.y + PEP.r + 24, { bg: c.s6, size: 14 });
    if (CUTS && on && run) {
      const n = Math.min(8, Math.floor((this._t - 1.2) * 1.7));
      for (let i = 0; i < n; i++) {
        const p = PARTS[i % PARTS.length];
        const u = (this._t * 1.7 - i) % 1;
        ball(ctx, p.x + Math.sin(u * 6 + i) * 24, p.y - 18 - u * 34, 5, c.s6, { alpha: 1 - u });
      }
    }
    // the cell's own face, until there is nothing left to frown with
    if (eaten < 0.8) {
      const cx = box.x + 38, cy = box.y + 96;
      ctx.save();
      ctx.globalAlpha = 1 - eaten;
      ellipse(ctx, cx, cy + 20, 18, 5.5, 0);
      ctx.fillStyle = alpha(c.labelMuted, 0.5);
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 8 - 5, cy - 6 - 5); ctx.lineTo(cx + s * 8 + 5, cy - 6 + 5);
        ctx.moveTo(cx + s * 8 + 5, cy - 6 - 5); ctx.lineTo(cx + s * 8 - 5, cy - 6 + 5);
        ctx.strokeStyle = darken(c.glass, 0.3);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    // the clock, and where the dial is
    const u = run ? Math.min(1, this._t / DIGEST_S) : 0;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (run) ctx.fillText(`${(u * CLOCK_S).toFixed(1)} s`, 56, 452);
    pill(ctx, c, run ? (on ? 'pepsin awake' : 'pepsin asleep') : 'not woken yet', 56, 482,
      { bg: run && on ? c.warning : c.good, size: 15, align: 'left' });
    pill(ctx, c, `inside the cell: pH ${CELL_PH}`, 340, 136, { bg: c.s1, size: 14 });
    if (run) pill(ctx, c, `the sim's clock: ${CLOCK_S} s`, 200, 482,
      { bg: c.labelMuted, size: 14, align: 'left' });
    drawMiniDial(ctx, c, 616, 462, this.mode === 'on');

    if (this.stage === STEP_SETUP) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'predict: what happens to the cell?', 340, 70, { bg: c.warning, size: 15, ...p });
    }
    if (this.stage === STEP_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then wake it', 340, 70, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._done && on) {
      const p = popAt(this._pop, 0);
      if (p) {
        pill(ctx, c, CUTS ? 'the stomach lining: a hole' : `pH ${CELL_PH}: nothing is cut`, 340, 452,
          { bg: CUTS ? c.bad : c.good, size: 15, ...p });
      }
    }
    if (this.stage === STEP_NAILS) {
      const a = popAt(this.age, 0.3);
      if (a) pill(ctx, c, 'born asleep', 150, 74, { bg: c.good, size: 15, ...a });
      const b = popAt(this.age, 1.1);
      if (b) pill(ctx, c, 'works only in acid', 404, 74, { bg: c.good, size: 15, ...b });
    }
  }
}

/**
 * The hole the cell leaves: a ragged gap of the stomach wall's own colour,
 * growing from the middle, with a raw red edge, so the cell wears away.
 */
function hole(ctx, c, box, k, t) {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  ctx.beginPath();
  for (let i = 0; i <= 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const r = (0.5 + 0.14 * Math.sin(a * 3 + t * 0.8) + 0.08 * Math.sin(a * 5 - t)) * k;
    const px = cx + Math.cos(a) * (box.w / 2 - 8) * r;
    const py = cy + Math.sin(a) * (box.h / 2 - 8) * r;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, c.s6, 0.3);
  ctx.fill();
  ctx.strokeStyle = c.s6;
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A visible OFF/ON dial, so the learner can see where the bar's buttons are. */
function drawMiniDial(ctx, c, x, y, on) {
  ctx.beginPath();
  ctx.arc(x, y + 3, 28, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  const a = on ? 1.1 : -1.1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19);
  ctx.strokeStyle = on ? c.accent : c.labelMuted;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = on ? c.accent : c.labelMuted;
  ctx.fill();
  pill(ctx, c, on ? 'ON' : 'OFF', x, y + 42, { bg: on ? c.accent : c.labelMuted, size: 14 });
}
