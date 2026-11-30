/**
 * SprintMarathonScene-labelled - blk-l05-08-03-s03 (explain). The two
 * pipelines, one at a time: the powerhouse makes thirty coins per glucose and
 * needs oxygen at the bottom of every staircase; fermentation makes two, needs
 * no oxygen, costs fifteen times the glucose per coin and is capped by the
 * sugar store and the acid. Then the sprint and the long run, the rule in
 * one line, and the seedling whose roots ferment when the soil is waterlogged.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Powerhouse - a long staircase, oxygen at the bottom of each, 30 coins a glucose.
 *   1 Ferment    - ten steps, no oxygen, 2 coins, 15x the glucose, lactate.
 *   2 Distances  - 100 m on the short one, 10 km on the long one, 400 m on a mix.
 *   3 The rule   - both lanes lit, and the two-line summary.
 *   4 Seedling   - air reaches a leaf cell; waterlogged roots on the short one.
 *
 * Canvas: each lane is a staircase that a glucose walks while its coins count
 * up; the labels are chips only. One live control sends a glucose down either
 * lane or both, so no beat is a still picture.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, font, mix, darken, alpha, rr } from '../shared/StoryKit.js';
import {
  SHORT_STEPS, LONG_STEPS, SHORT_COINS, LONG_COINS, GLUCOSE_RATIO,
  ANA_RATE, AER_RATE, AER_RAMP, BANK, LACT_MAX,
  drawStep, drawGauge, drawCoin, drawGlucose, drawRunner, drawSeedlingPot,
  spotlight,
} from './SprintKit.js';
import { drawCO2 } from '../L05-07-01/MitoKit.js';

const DOT = String.fromCharCode(0x00b7);
const ARROW = String.fromCharCode(0x2192);
const TAU = Math.PI * 2;

const S_POWER = 0, S_FERMENT = 1, S_DISTANCES = 2, S_RULE = 3, S_SEEDLING = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_POWER, dwellMs: null }],
  [{ idx: S_FERMENT, dwellMs: null }],
  [{ idx: S_DISTANCES, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_SEEDLING, dwellMs: null }],
];

const LONG_P = { x: 16, y: 40, w: 322, h: 300 };
const SHORT_P = { x: 342, y: 40, w: 322, h: 300 };
const BELOW = { x: 16, y: 352, w: 648, h: 164 };
const RUN_S = 4.6;      // one glucose all the way down a lane

export class SprintMarathonSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // the lane run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two pipelines in a muscle cell, one at a time. The long one, a staircase of many more steps through the ' +
    'powerhouse, makes thirty coins for each glucose but needs oxygen at the bottom of every step, so its rate is ' +
    'capped by how fast the blood brings oxygen: eight coins a second. The short one, ten steps of glycolysis and ' +
    'fermentation, needs no oxygen and runs at fourteen coins a second, but it makes only two coins for each glucose, ' +
    'fifteen times the glucose, and it stops when the sugar store runs out and the acid it makes has piled up. So a ' +
    'sprint runs on the short pipeline, a long run on the long one, and the middle distances on a mix. Every cell of ' +
    'a seedling runs the long one, because air reaches a leaf cell directly, except its roots in waterlogged soil, ' +
    'which ferment and drown in their own alcohol.';

  static CONTROLS = [
    { type: 'select', id: 'lane', label: 'Send one glucose down:', options: [
      { value: 'both', label: 'both lanes' },
      { value: 'long', label: 'the long one' },
      { value: 'short', label: 'the short one' },
    ] },
    { type: 'button', id: 'go', label: 'Send it down' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lane = 'both';
    this._u = 0;            // 0..1 through the lane run
    this._going = false;
    this._landedAt = -1;
  }

  enter() {
    this._u = 0;
    this._going = false;
    this._landedAt = -1;
  }

  isControlHidden() { return this.stage === S_SEEDLING; }
  isControlDisabled() { return this._going; }
  getControlValue(id) { return id === 'lane' ? this._lane : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'lane') this._lane = value;
    else if (id === 'go') { this._u = 0; this._going = true; this._landedAt = -1; }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._going) {
      this._u = Math.min(1, this._u + d / RUN_S);
      if (this._u >= 1) { this._going = false; this._landedAt = 0; }
    } else if (this._landedAt >= 0) {
      this._landedAt = Math.min(1.4, this._landedAt + d);
    }
  }

  busy() { return this._going; }

  // -- draw --------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 508);
    const st = this.stage;
    if (st === S_SEEDLING) { this._drawSeedling(ctx, c, t); return; }

    this._panel(ctx, c, t, LONG_P, {
      title: 'the long pipeline', sub: 'powerhouse', col: c.s7,
      steps: LONG_STEPS, coins: LONG_COINS, rate: AER_RATE, side: 'long',
      lit: st === S_POWER || st === S_RULE || st === S_DISTANCES,
      on: this._lane !== 'short',
    });
    this._panel(ctx, c, t, SHORT_P, {
      title: 'the short pipeline', sub: 'fermentation', col: c.s8,
      steps: SHORT_STEPS, coins: SHORT_COINS, rate: ANA_RATE, side: 'short',
      lit: st === S_FERMENT || st === S_RULE || st === S_DISTANCES,
      on: this._lane !== 'long',
    });
    if (st === S_POWER) spotlight(ctx, c, LONG_P.x, LONG_P.y, LONG_P.w, LONG_P.h, t);
    if (st === S_FERMENT) spotlight(ctx, c, SHORT_P.x, SHORT_P.y, SHORT_P.w, SHORT_P.h, t);
    this._below(ctx, c, t);
  }

  /** One pipeline: a staircase of steps, a glucose walking it, the coins it makes. */
  _panel(ctx, c, t, p, o) {
    rr(ctx, p.x, p.y + 5, p.w, p.h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, p.x, p.y, p.w, p.h, 14);
    ctx.fillStyle = o.lit ? mix(c.bgSurface, o.col, 0.12) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, o.title, p.x + 14, p.y + 20, { bg: o.col, size: 15, align: 'left' });
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(o.sub, p.x + p.w - 14, p.y + 20);

    // the staircase: one step per enzyme, stepping down across the panel
    const n = o.steps;
    const x0 = p.x + 30, x1 = p.x + p.w - 34;
    const y0 = p.y + 62, y1 = p.y + 196;
    const dx = (x1 - x0) / (n - 1);
    const dy = (y1 - y0) / (n - 1);
    const r = n > 20 ? 4.2 : 10;
    const at = (i) => ({ x: x0 + i * dx, y: y0 + i * dy });
    // the rail under the steps, drawn as a stroke so it is never a panel
    ctx.save();
    ctx.globalAlpha *= o.lit ? 1 : 0.55;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + r + 9);
    ctx.lineTo(x1, y1 + r + 9);
    ctx.strokeStyle = darken(o.col, 0.42);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const q = at(i);
      drawStep(ctx, c, q.x, q.y, r, this._going ? t * 1.4 * (i % 2 ? -1 : 1) : 0, o.col, o.lit ? 1 : 0, t);
    }
    if (o.side === 'long') {
      // oxygen arriving at the bottom of every step, from the blood below
      for (let i = 0; i < n; i += 2) {
        const q = at(i);
        const u = (t * 0.5 + i * 0.13) % 1;
        ctx.beginPath();
        ctx.arc(q.x, q.y + r + 14 - u * 12, 2.6, 0, TAU);
        ctx.fillStyle = alpha(c.water, 0.9 * (1 - u));
        ctx.fill();
      }
    }
    // the glucose, on the rail
    const running = this._going && o.on;
    const showIdle = !this._going && o.lit;
    if (o.lit && (running || showIdle)) {
      const i = running ? this._u * (n - 1) : ((t * 0.13) % 1) * (n - 1);
      const q = at(i);
      drawGlucose(ctx, c, q.x, q.y - 2, false, {});
    }
    if (o.lit) {
      const made = (running || this._landedAt >= 0)
        ? Math.min(o.coins, Math.round(this._u * o.coins * 1.15))
        : o.coins;
      for (let i = 0; i < Math.min(6, made); i++) {
        drawCoin(ctx, c, p.x + p.w - 30 - (i % 2) * 17, p.y + 244 - Math.floor(i / 2) * 14, 6.6, false);
      }
      if (o.side === 'long') drawCO2(ctx, c, x1 + 16, y1 - 12, 0.6, { t });
    }
    ctx.restore();

    pill(ctx, c, `${o.coins} coins per glucose`, p.x + 14, p.y + p.h - 20, { bg: c.warning, size: 14, align: 'left' });
    pill(ctx, c, `${o.rate.toFixed(1)} coins/s`, p.x + p.w - 14, p.y + p.h - 20,
      { bg: o.lit ? c.good : mix(c.good, c.bgSurface, 0.25), size: 14, align: 'right' });
  }

  // -- the bottom half -----------------------------------------------------------
  _below(ctx, c, t) {
    const { x, y, w, h } = BELOW;
    rr(ctx, x, y + 5, w, h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    const st = this.stage;
    if (st === S_DISTANCES) this._distances(ctx, c, t);
    else if (st === S_RULE) this._rule(ctx, c, t);
    else if (st === S_POWER) this._powerNote(ctx, c, t);
    else this._fermentNote(ctx, c, t);
  }

  /** Beat 0's note: the staircase needs oxygen at every step. */
  _powerNote(ctx, c, t) {
    pill(ctx, c, 'aerobic', 62, BELOW.y + 24, { bg: c.s7, size: 15 });
    pill(ctx, c, 'with air', 168, BELOW.y + 24, { bg: c.labelMuted, size: 14 });
    const by = BELOW.y + 74;
    stadiumLine(ctx, c, 40, by, 230, 24, c.s6);
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.4 + i / 6) % 1;
      ctx.beginPath();
      ctx.arc(54 + u * 202, by + 4 - u * 20, 3.4, 0, TAU);
      ctx.fillStyle = alpha(c.water, 0.9);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText('oxygen at every step', 300, by + 12);
    pill(ctx, c, 'capped by how fast you breathe', 340, BELOW.y + 132, { bg: c.warning, size: 15 });
  }

  /** Beat 1's note: no oxygen, but the store and the acid run out. */
  _fermentNote(ctx, c, t) {
    pill(ctx, c, 'anaerobic', 62, BELOW.y + 24, { bg: c.s8, size: 15 });
    pill(ctx, c, 'without air', 182, BELOW.y + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `${GLUCOSE_RATIO}x the glucose a coin`, 460, BELOW.y + 24, { bg: c.broth, size: 15 });
    const gy = BELOW.y + 72;
    pill(ctx, c, 'sugar store', 40, gy, { bg: c.broth, size: 14, align: 'left' });
    const ran = this._going || this._landedAt >= 0;
    drawGauge(ctx, c, 40, gy + 18, 250, 14, ran ? 1 - this._u * 0.85 : 1, c.broth);
    pill(ctx, c, 'lactate', 348, gy, { bg: c.s4, size: 14, align: 'left' });
    drawGauge(ctx, c, 348, gy + 18, 266, 14, ran ? this._u : 0, c.s4, 1, c.bad);
    pill(ctx, c, 'the sugar and the acid stop the burn', 340, BELOW.y + 136, { bg: c.bad, size: 15 });
  }

  /** Beat 2: the three events, each on its own pipeline. */
  _distances(ctx, c, t) {
    pill(ctx, c, 'which pipeline', 32, BELOW.y + 24, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'shorter race, more of the short one', 640, BELOW.y + 24, { bg: c.labelMuted, size: 14, align: 'right' });
    const rows = [
      { ev: '100 m', col: c.s8, note: 'the short one', k: 0.86, mix: 0 },
      { ev: '400 m', col: c.s2, note: 'a mix of the two', k: 0.56, mix: 0.55 },
      { ev: '10 km', col: c.s7, note: 'the long one', k: 0.98, mix: 0 },
    ];
    rows.forEach((r, i) => {
      const ry = BELOW.y + 58 + i * 36;
      const x0 = 130, laneW = 330;
      rr(ctx, x0, ry - 8, laneW, 16, 8);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
      ctx.fill();
      const k = 0.24 + 0.76 * r.k;
      if (r.mix > 0) {
        rr(ctx, x0, ry - 8, laneW * k * r.mix, 16, 8);
        ctx.fillStyle = c.s8;
        ctx.fill();
        rr(ctx, x0 + laneW * k * r.mix, ry - 8, laneW * k * (1 - r.mix), 16, 8);
        ctx.fillStyle = c.s7;
        ctx.fill();
      } else {
        rr(ctx, x0, ry - 8, laneW * k, 16, 8);
        ctx.fillStyle = r.col;
        ctx.fill();
      }
      drawRunner(ctx, c, x0 + laneW * k, ry + 18, 0.36, t * 5 + i * 2, t, { col: r.col, mood: 'run' });
      pill(ctx, c, r.ev, 32, ry, { bg: r.col, size: 15, align: 'left' });
      pill(ctx, c, r.note, 486, ry, { bg: c.labelMuted, size: 14, align: 'left' });
    });
  }

  /** Beat 3: the rule, in two lines and two chips. */
  _rule(ctx, c, t) {
    const rows = [
      { a: 'aerobic', b: '30 coins per glucose', d: 'capped by oxygen', col: c.s7, y: BELOW.y + 44 },
      { a: 'anaerobic', b: '2 coins per glucose', d: 'capped by sugar and acid', col: c.s8, y: BELOW.y + 92 },
    ];
    for (const r of rows) {
      rr(ctx, 40, r.y - 19, 600, 38, 10);
      ctx.fillStyle = mix(c.bgSurface, r.col, 0.14);
      ctx.fill();
      pill(ctx, c, r.a, 56, r.y, { bg: r.col, size: 15, align: 'left' });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.fillText(r.b, 190, r.y);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.fillText(r.d, 624, r.y);
    }
    const a = popAt(this.age, 0.4);
    if (a) pill(ctx, c, 'sprint: the short pipeline', 214, BELOW.y + 140, { bg: c.s8, size: 15, ...a });
    const b = popAt(this.age, 0.6);
    if (b) pill(ctx, c, 'long run: the long one', 478, BELOW.y + 140, { bg: c.s7, size: 15, ...b });
  }

  /** Beat 4: a leaf cell and a waterlogged root, then the plant they are in. */
  _drawSeedling(ctx, c, t) {
    this._miniLane(ctx, c, t, 16, 'a leaf cell', 'the long one', c.s7, 16, 6.5, true);
    this._miniLane(ctx, c, t, 342, 'a root in wet soil', 'the short one', c.s8, 10, 10, false);

    // the soil the two plants stand in
    const soilY = 402;
    rr(ctx, 16, soilY + 5, 648, 114, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, 16, soilY, 324, 114, 12);
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.4);
    ctx.fill();
    rr(ctx, 340, soilY, 324, 114, 12);
    ctx.fillStyle = mix(c.waste, c.water, 0.35);
    ctx.fill();
    pill(ctx, c, 'dry soil', 32, soilY + 18, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'waterlogged', 356, soilY + 18, { bg: c.s1, size: 14, align: 'left' });
    drawSeedlingPot(ctx, c, 178, soilY + 58, t, { flood: 0, drunk: 0 });
    drawSeedlingPot(ctx, c, 502, soilY + 58, t, { flood: 1, drunk: 1 });
    pill(ctx, c, 'air reaches a leaf cell', 178, 502, { bg: c.mold, size: 15 });
    pill(ctx, c, 'roots drown in their own alcohol', 502, 502, { bg: c.bad, size: 15 });
  }

  /**
   * A compact staircase panel for the seedling beat: a leaf cell's long
   * pipeline on the left, a waterlogged root's short one on the right.
   */
  _miniLane(ctx, c, t, x, title, sub, col, steps, r, long) {
    const w = 322, h = 260;
    rr(ctx, x, 45, w, h, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, title, x + 14, 65, { bg: col, size: 15, align: 'left' });
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(sub, x + w - 14, 65);
    const x0 = x + 30, x1 = x + w - 34, y0 = 108, y1 = 216;
    const dx = (x1 - x0) / (steps - 1);
    const dy = (y1 - y0) / (steps - 1);
    ctx.beginPath();
    ctx.moveTo(x0, y0 + r + 8);
    ctx.lineTo(x1, y1 + r + 8);
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 0; i < steps; i++) {
      drawStep(ctx, c, x0 + i * dx, y0 + i * dy, r, t * 1.2 * (i % 2 ? -1 : 1), col, 1, t);
    }
    const u = (t * 0.16) % 1;
    drawGlucose(ctx, c, x0 + u * (x1 - x0), y0 + u * (y1 - y0) - 2, false, {});
    if (long) {
      for (let i = 0; i < 4; i++) {
        const v = (t * 0.45 + i / 4) % 1;
        ctx.beginPath();
        ctx.arc(x0 + v * (x1 - x0), y0 + v * (y1 - y0) + r + 14 - v * 10, 2.6, 0, TAU);
        ctx.fillStyle = alpha(c.water, 0.9 * (1 - v));
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const v = (t * 0.4 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(x1 + 18, y1 - v * 40, 3 + i * 0.6, 0, TAU);
        ctx.fillStyle = alpha(c.s5, 0.85 * (1 - v));
        ctx.fill();
      }
    }
    pill(ctx, c, long ? '30 coins per glucose' : '2 coins per glucose', x + 14, 260, { bg: c.warning, size: 14, align: 'left' });
    pill(ctx, c, long ? 'aerobic' : 'anaerobic', x + w - 14, 260, { bg: col, size: 14, align: 'right' });
  }
}

/** A horizontal capsule, used for the blood vessel. */
function stadiumLine(ctx, c, x, y, w, h, col) {
  ctx.beginPath();
  ctx.moveTo(x + h / 2, y);
  ctx.arcTo(x + w, y, x + w, y + h, h / 2);
  ctx.arcTo(x + w, y + h, x, y + h, h / 2);
  ctx.arcTo(x, y + h, x, y, h / 2);
  ctx.arcTo(x, y, x + w, y, h / 2);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}
