/**
 * BurnOMeterScene-push-back - blk-l04-02-04-s04 (explain). The other half of
 * the score: carbon dioxide, water, sand and rust sit on the valley floor of the
 * Hill, the seed pushes carbon back up it, and the push-back panel turns carbon
 * dioxide and water back into a sugar. Everything uphill costs; everything
 * downhill pays.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Floor  - the four things a fire leaves behind, each with the score its
 *               atom already sits at, and the fuels waiting up on the shelf.
 *   1 Push   - to make a fuel, take the oxygens away and give hydrogens: the ball
 *               climbs, the oxygens lift off, the hydrogens arrive, the cost ticks.
 *   2 Panel  - the push-back panel: carbon dioxide and water in, a sugar out with
 *               its carbons at zero, oxygen released.
 *   3 Cost   - the takeaway: the bottom of the Hill, and pushing it back up is not free.
 *   4 Cycle  - the whole living world runs between the two: the seed pushes up,
 *               everything else lets it fall back down.
 *
 * Canvas: the Hill, the ball climbing and rolling, and the panel's running arrow
 * are the model, so they move; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, font, alpha, darken, drawCard,
  drawHillBackdrop, drawMarble, arrow,
  LADDER, HillRun, drawValleyHill, drawScoreStrip, drawPushPanel, drawHeatLines,
  drawSprout, drawFlame,
} from './BurnOMeterKit.js';

const S_FLOOR = 0, S_PUSH = 1, S_PANEL = 2, S_COST = 3, S_CYCLE = 4;

/**
 * Where the ball is parked at the start of each beat: the bottom everywhere
 * except the two beats that are about part way up the Hill.
 */
const BEAT_U = { [S_PUSH]: 0.3, [S_COST]: 0.46 };

const BEAT_STEP_MAP = [
  [{ idx: S_FLOOR, dwellMs: null }],
  [{ idx: S_PUSH, dwellMs: null }],
  [{ idx: S_PANEL, dwellMs: null }],
  [{ idx: S_COST, dwellMs: null }],
  [{ idx: S_CYCLE, dwellMs: null }],
];

// -- Layout ---------------------------------------------------------------------------
const HX0 = 30, HX1 = 654;
const VALLEY_Y = 404, RISE = 112;
const SHELF_Y = VALLEY_Y - RISE;
const BALL_X0 = 62, BALL_X1 = 600;
const FUEL_CHIP_Y = 178;
const LIST = { x: 24, y: 56, w: 246, h: 208 };
const FUEL_XS = [500, 616];
const PANEL = { x: 24, y: 132, w: 632, h: 224 };
const STRIP = { x: 24, y: 368, w: 632, h: 66 };
const HINT_Y = 494;

// the four things a fire leaves behind, and the score each atom already sits at
const FLOOR_SET = [
  { key: 'co2', formula: 'CO2', atom: 'C', score: 4, note: 'ash' },
  { key: 'water', formula: 'H2O', atom: 'H', score: 1, note: 'ash' },
  { key: 'sand', formula: 'SiO2', atom: 'Si', score: 4, note: 'rock' },
  { key: 'rust', formula: 'Fe2O3', atom: 'Fe', score: 3, note: 'rock' },
];
// the fuels, up on the shelf
const FUEL_SET = [
  { formula: 'wax', atom: 'C', score: -2 },
  { formula: 'sugar', atom: 'C', score: 0 },
];

const MINUS = String.fromCharCode(0x2212);
const sign = (v) => (v === 0 ? '0' : v > 0 ? `+${v}` : `${MINUS}${-v}`);
const scoreText = (atom, v) => `${atom} ${sign(v)}`;

export class BurnOMeterScenePushBack extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every push and fall is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives this scene no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The free-energy Hill with the push-back panel. Carbon dioxide and water are what a fire leaves behind: carbon ' +
    'at plus 4, hydrogen at plus 1. Sand and rust are the same dead end reached from rock rather than from burning: ' +
    'silicon at plus 4, with nothing above it, and iron at plus 3, which is where nearly all of it stays. All four ' +
    'sit on the valley floor. The fuels wait up on the shelf, wax at minus 2 and sugar at 0. Push the ball up and the ' +
    'oxygens lift off and the hydrogens arrive, and the climb costs energy. The push-back panel then takes carbon ' +
    'dioxide and water with energy in and gives a sugar with its carbons at zero, plus released oxygen. Let the ball ' +
    'go and it rolls back down by itself, giving heat out.';

  static CONTROLS = [
    { type: 'button', id: 'up', label: 'Push it up' },
    { type: 'button', id: 'down', label: 'Let it fall' },
    { type: 'button', id: 'energy', label: 'Put energy in' },
    { type: 'button', id: 'cycle', label: 'Run the cycle' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hill = new HillRun();
    this._pan = 0;          // the panel's run, 0..1
    this._hold = -1;        // the pause between the two halves of the cycle; -1 when idle
    this._vAge = -1;
    this._cycle = false;
  }

  enter(stage) {
    this._hill.halt();
    // The ball's start on the Hill belongs to the beat, not to however the
    // learner got here: a beat mounted straight on showed the ball at the
    // bottom while the same beat reached by stepping on held it part way up.
    this._hill.u = BEAT_U[stage] ?? 0;
    this._pan = 0;
    this._hold = -1;
    this._vAge = -1;
    this._cycle = false;
  }

  isControlHidden(id) {
    if (id === 'energy') return this.stage !== S_PANEL;
    if (id === 'cycle') return this.stage !== S_CYCLE;
    if (id === 'down') return this.stage === S_PANEL;
    return false;            // 'up'
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'up') { if (this._hill.up()) { this._vAge = 0; this._cycle = false; } }
    else if (id === 'down') { if (this._hill.down()) { this._vAge = 0; this._cycle = false; } }
    else if (id === 'energy') { if (this._pan === 0) { this._pan = 0.0001; this._vAge = 0; } }
    else if (id === 'cycle') { this._cycle = this._hill.up(2.4); if (this._cycle) this._vAge = 0; }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._vAge >= 0) this._vAge += d;
    const ended = this._hill.step(d);
    if (ended === 'up' && this._cycle) this._hold = 0;
    else if (ended) this._vAge = 0;
    if (this._pan > 0 && this._pan < 1) {
      this._pan = Math.min(1, this._pan + d / 2.8);
      if (this._pan >= 1) { this._vAge = 0; this.celebrate(W / 2, 250, 22); }
    }
    if (this._hold >= 0) {
      this._hold += d;
      if (this._hold >= 0.7) { this._hold = -1; this._hill.down(1.9); }
    }
  }

  busy() {
    return this._hill.busy || (this._pan > 0 && this._pan < 1) || this._hold >= 0;
  }

  pointerUp(p) {
    if (this.busy()) return;
    if (this.stage === S_PANEL) {
      if (this._pan === 0) { this._pan = 0.0001; this._vAge = 0; }
      return;
    }
    // tapping the shelf pushes the ball up it; tapping the valley lets it fall
    if (p.x > 380 && p.y < SHELF_Y + 60) { if (this._hill.up()) { this._vAge = 0; this._cycle = false; } }
    else if (p.x < 340 && p.y > VALLEY_Y - 90) { if (this._hill.down()) { this._vAge = 0; this._cycle = false; } }
  }

  // -- Draw ---------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    if (this.stage === S_PANEL) this._drawPanel(ctx, c, t);
    else {
      this._drawHill(ctx, c, t);
      this._drawList(ctx, c, t);
      this._drawHint(ctx, c, t);
    }
  }

  /** The Hill, the ball on it, and the fuels waiting on the shelf. */
  _drawHill(ctx, c, t) {
    const y = drawValleyHill(ctx, c, HX0, HX1, VALLEY_Y, RISE, { bottom: H, col: c.s3 });
    if (this.stage === S_FLOOR) {
      ctx.save();
      ctx.strokeStyle = alpha(c.s6, 0.75);
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(272, SHELF_Y - 8);
      ctx.lineTo(272, VALLEY_Y - 8);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, 'as far as it can fall', 272, 344, { bg: c.s6, size: 14 });
    }
    pill(ctx, c, 'fuels', 386, FUEL_CHIP_Y, { bg: c.s3, size: 15, align: 'left' });
    FUEL_SET.forEach((f, i) => {
      // a leader down to the shelf, so the chips are not floating in the sky
      ctx.save();
      ctx.strokeStyle = alpha(c.s3, 0.6);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(FUEL_XS[i], FUEL_CHIP_Y + 16);
      ctx.lineTo(FUEL_XS[i], SHELF_Y - 4);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, `${f.formula} ${scoreText(f.atom, f.score)}`, FUEL_XS[i], FUEL_CHIP_Y, {
        bg: c.good, size: 15,
      });
    });
    this._drawBall(ctx, c, t, y);
  }

  /** The record of what a fire leaves behind, with the score each atom sits at. */
  _drawList(ctx, c, t) {
    const { x, y, w } = LIST;
    drawCard(ctx, c, x, y, w, LIST.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('valley floor', x + 14, y + 22);
    pill(ctx, c, 'not fuels', x + w - 14, y + 22, { bg: c.s6, size: 14, align: 'right' });
    FLOOR_SET.forEach((s, i) => {
      const ry = y + 56 + i * 36;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.fillText(s.formula, x + 16, ry);
      ctx.font = font(c, 700, 15);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.fillText(scoreText(s.atom, s.score), x + w - 74, ry);
      pill(ctx, c, s.note, x + w - 14, ry, { bg: s.note === 'ash' ? c.s6 : c.labelMuted, size: 14, align: 'right' });
    });
  }

  /** The ball, what is pushing it, and what it gives off. */
  _drawBall(ctx, c, t, y) {
    const h = this._hill;
    const bx = BALL_X0 + (BALL_X1 - BALL_X0) * h.u;
    const by = y(bx) - 18;
    const climbing = h.phase === 'up' || h.res === 'up';
    if (climbing) {
      // the oxygens lift off the carbon, the hydrogens arrive in their place
      for (let i = 0; i < 3; i++) {
        const u = ((t * 0.7 + i / 3) % 1);
        const ox = bx + 22 + u * 46, oy = by - 12 - u * 46;
        ctx.beginPath();
        ctx.arc(ox, oy, 8, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.s6, 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ox, oy - 2, 8, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.s6, 1 - u * 0.8);
        ctx.fill();
        const hx2 = bx - 24 - u * 42, hy2 = by + 18 - u * 42;
        ctx.beginPath();
        ctx.arc(hx2, hy2, 7, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.s7, 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx2, hy2 - 2, 7, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.s7, 0.3 + u * 0.65);
        ctx.fill();
      }
      drawSprout(ctx, c, bx - 62, by + 26, 0.58, t);
      arrow(ctx, bx - 62, by + 44, bx - 62, by + 4, c.warning, 4);
      pill(ctx, c, 'energy in', Math.max(70, bx - 62), by + 64, { bg: c.warning, size: 14 });
    }
    if (h.heat > 0.02) {
      drawFlame(ctx, c, bx + 32, by - 4, 0.4 + 0.5 * h.heat, t);
      drawHeatLines(ctx, c, bx, by - 24, h.heat, t);
    }
    const marbleCol = h.phase === 'down' || h.res === 'down' ? c.flame : c.s4;
    drawMarble(ctx, c, bx, by, 20, marbleCol, { face: true });
    pill(ctx, c, climbing ? 'carbons: rising' : 'a carbon', Math.max(96, Math.min(584, bx)), by - 46, {
      bg: c.s5, size: 14,
    });
  }

  /** The one chip that says what to do, or what just happened. */
  _drawHint(ctx, c, t) {
    const h = this._hill;
    const st = this.stage;
    const q = this._vAge >= 0 ? popAt(this._vAge, 0.15) : null;
    let text = null, bg = c.accent, scale = 1;
    if (h.phase === 'up') { text = 'pushing it up the Hill'; bg = c.warning; }
    else if (h.phase === 'down') { text = 'falling: heat out'; bg = c.good; }
    else if (h.res === 'up') { text = 'a fuel again, and it cost energy'; bg = c.warning; scale = q ? q.scale : 1; }
    else if (h.res === 'down') { text = 'back at the bottom: heat out'; bg = c.good; scale = q ? q.scale : 1; }
    else if (st === S_CYCLE) { text = this._cycle ? 'the seed pushes, the fire lets go' : 'run the cycle'; scale = 1 + 0.05 * Math.sin(t * 5); }
    else { text = st === S_COST ? 'uphill costs energy' : 'push it up the Hill'; scale = 1 + 0.05 * Math.sin(t * 5); }
    if (text) pill(ctx, c, text, W / 2, HINT_Y, { bg, size: 16, display: true, scale });
    if (st === S_COST) {
      const a = popAt(this.age, 0.3);
      pill(ctx, c, 'nothing left to lose', 400, 104, { bg: c.s6, size: 16, display: true, ...(a || {}) });
    }
    if (st === S_PUSH && h.res === 'up') {
      const a = popAt(this._vAge, 0.2);
      // right-aligned at the usual 656 margin: the strings are long, and centred
      // at 430 they ran back under the valley-floor card on the left.
      pill(ctx, c, 'the burn gave out 46 kJ per gram', 656, 96, { bg: c.good, size: 15, align: 'right', ...(a || {}) });
      pill(ctx, c, 'pushing back: 46 kJ per gram, plus losses', 656, 140, { bg: c.warning, size: 15, align: 'right', ...(a || {}) });
    }
  }

  /** The panel beat: the same push, drawn as a machine. */
  _drawPanel(ctx, c, t) {
    pill(ctx, c, 'the push-back panel', 24, 32, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'CO2 + H2O', 24, 70, { bg: c.s7, size: 15, align: 'left' });
    const done = this._pan >= 1;
    pill(ctx, c, done ? 'sugar and oxygen' : 'nothing yet', 656, 32, {
      bg: done ? c.good : c.labelMuted, size: 15, align: 'right',
    });
    drawPushPanel(ctx, c, PANEL, this._pan, t, {});
    drawScoreStrip(ctx, c, STRIP.x, STRIP.y, STRIP.w, LADDER.hi, 0, this._pan, t);
    if (!done) {
      pill(ctx, c, 'put energy in', W / 2, 494, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const q = popAt(this._vAge, 0.1);
      if (q) pill(ctx, c, 'the carbons are back at 0', W / 2, 494, { bg: c.good, size: 16, ...q });
    }
  }
}
