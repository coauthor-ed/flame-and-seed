/**
 * SprintMarathonScene-unlimited-oxygen - blk-l05-08-03-s05 (what-if). Kabir's
 * world where the oxygen never runs short. Predict first, then turn the dial:
 * the powerhouse's rate is then capped only by how fast its own enzymes turn -
 * still slower than the short pipeline - so a sprinter still ferments a little,
 * no root drowns in its own alcohol, and the batter has no souring culture in
 * that world at all. What plenty of oxygen does end is its alcohol.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - the prediction card; every control hidden, so the learner commits.
 *   1 run   - the OFF/ON dial, the two rates side by side, and a 100 m in that
 *             world. A sprinter, a waterlogged root and a pot of batter, each
 *             with a face, change with the dial.
 *   2 nails - the result stays on screen and two takeaway chips pop in.
 *
 * Canvas: the rates bar race, a glucose walking the two chutes, bubbles rising
 * from the batter and from the roots; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, font, mix, darken, alpha, rr } from '../shared/StoryKit.js';
import {
  Race, ANA_RATE, AER_RATE, AER_UNL, RUN_S, STALL, timeShort,
  drawRunner, drawSeedlingPot, drawPot, drawGauge, spotlight,
} from './SprintKit.js';
import { drawKabir } from '../shared/CastKit.js';

const DOT = String.fromCharCode(0x00b7);
const TAU = Math.PI * 2;

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const TOP = { x: 16, y: 40, w: 648, h: 218 };      // the two rates and the race
const WORLD = { x: 16, y: 270, w: 648, h: 246 };   // the three witnesses

// The race the dial changes: a 100 m at a sprinter's own 70/30 mix, so the
// short pipeline still has to make up the difference even with oxygen to spare.
const SPRINT = { ev: 'sprint', mix: 0.7 };

export class SprintMarathonSceneUnlimitedOxygen extends StoryScene {
  static CONTINUOUS = false;      // every race is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A world where oxygen is never short. Predict first whether fermentation still happens there, then turn the ' +
    'dial. With oxygen to spare the powerhouse makes ten point four coins a second instead of eight, because it ' +
    'is then limited by its own enzymes rather than by breathing - and ten point four is still slower than the ' +
    'short pipeline\'s fourteen, so a sprinter still ferments a little. In that world no root drowns in its own ' +
    'alcohol, and a pot of batter never sours, because the dahi\'s bacteria that sour it are not in that world; ' +
    'what plenty of oxygen does end is the alcohol in it, the same sugar burned clean to gas and water.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Unlimited oxygen: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Unlimited oxygen: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'race', label: 'Run a 100 m here' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._race = new Race();
    this._stride = 0;
    this._landT = -1;
  }

  enter() {
    this._race.reset(SPRINT.ev, SPRINT.mix, this.mode === 'on' ? 'free' : 'real');
    this._stride = 0;
    this._landT = -1;
  }

  // -- controls -----------------------------------------------------------------
  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'race' && this._race.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._race.reset(SPRINT.ev, SPRINT.mix, id === 'on' ? 'free' : 'real');
      this._landT = -1;
    } else if (id === 'race') {
      this._race.start();
      this._stride = 0;
      this._landT = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._landT >= 0) this._landT = Math.min(1.4, this._landT + d);
    if (this._race.busy) this._stride += d * 8;
    if (this._race.step(d) === 'done') this._landT = 0;
  }

  busy() { return this._race.busy; }

  // -- draw --------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 508);
    const free = this.mode === 'on';
    const k = this._race.frame();
    const res = this._race.result;

    this._rates(ctx, c, t, free, k);
    this._world(ctx, c, t, free);
    if (this.stage === S_SETUP) {
      this._setupVeil(ctx, c, t);
      return;
    }
    this._band(ctx, c, t, res);
  }

  /** The two pipelines' rates, side by side, and the race under them. */
  _rates(ctx, c, t, free, k) {
    const { x, y, w, h } = TOP;
    rr(ctx, x, y + 5, w, h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'coins per second', x + 14, y + 20, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, free ? 'oxygen never short' : 'oxygen as it comes', x + w - 14, y + 20,
      { bg: free ? c.accent : c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, free ? 'the long one rises, the short one does not' : 'both capped', x + w / 2, y + 52,
      { bg: free ? c.warning : c.labelMuted, size: 15 });

    // the two bars: the long one rises when the dial is on, the short one does not
    const bars = [
      { label: 'long', col: c.s7, v: free ? AER_UNL : AER_RATE, live: k ? k.aer : 0, by: y + 88 },
      { label: 'short', col: c.s8, v: ANA_RATE, live: k ? k.ana : 0, by: y + 124 },
    ];
    const top = Math.max(AER_UNL, ANA_RATE) * 1.15;
    for (const b of bars) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.fillText(b.label, x + 18, b.by);
      const bx = x + 78, bw = w - 220;
      rr(ctx, bx, b.by - 11, bw, 22, 11);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
      ctx.fill();
      const kk = Math.max(0, Math.min(1, b.v / top));
      rr(ctx, bx, b.by - 11, Math.max(22, bw * kk), 22, 11);
      ctx.fillStyle = b.col;
      ctx.fill();
      // the marker: what this pipeline is delivering right now
      if (b.live > 0) {
        const lk = Math.max(0, Math.min(1, b.live / top));
        ctx.beginPath();
        ctx.arc(bx + Math.max(14, bw * lk), b.by, 7, 0, TAU);
        ctx.fillStyle = c.bgDeep;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + Math.max(14, bw * lk), b.by, 4.5, 0, TAU);
        ctx.fillStyle = c.label;
        ctx.fill();
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = b.col;
      ctx.font = font(c, 800, 20, true);
      ctx.fillText(b.v.toFixed(1), x + w - 18, b.by + 1);
    }
    pill(ctx, c, free ? 'still slower than the short one' : 'the long one is blood-limited', x + w / 2, y + 158,
      { bg: c.good, size: 14 });

    // the race, on its own short lane
    const ly = y + 192;
    rr(ctx, x + 24, ly - 6, w - 48, 14, 7);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.28);
    ctx.fill();
    const u = k ? Math.min(1, k.d / 100) : 0;
    const rx = x + 40 + (w - 80) * u;
    drawRunner(ctx, c, rx, ly + 8, 0.42, this._stride, t, { mood: this._landT >= 0 ? 'happy' : 'run' });
    const res = this._race.result;
    if (res) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = res.ok ? c.good : c.bad;
      ctx.font = font(c, 800, 18, true);
      ctx.textAlign = 'center';
      ctx.fillText(`${timeShort(res.t)} ${DOT} ${res.coinS.toFixed(1)} coins/s`, x + w / 2, y + 200);
    } else {
      pill(ctx, c, 'a 100 m at 70% long', x + 168, y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    }
    if (this.stage === S_RUN || this.stage === S_NAILS) spotlight(ctx, c, x + 60, y + 40, w - 80, 90, t);
  }

  /** The three things the unlimited oxygen changes: a sprinter, a root, a pot. */
  _world(ctx, c, t, free) {
    const { x, y, w, h } = WORLD;
    rr(ctx, x, y + 5, w, h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = mix(c.bgSurface, c.waste, 0.08);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, free ? 'in the unlimited-oxygen world' : 'in our world', x + 14, y + 20,
      { bg: free ? c.accent : c.labelMuted, size: 15, align: 'left' });
    const soilY = y + 160;

    // the soil both plants stand in: dry on the left, waterlogged on the right
    rr(ctx, x + 40, soilY, 250, 64, 10);
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.4);
    ctx.fill();
    rr(ctx, x + 358, soilY, 250, 64, 10);
    ctx.fillStyle = mix(c.waste, c.water, 0.35);
    ctx.fill();

    // 1. the sprinter: still a little lactate, less of it with oxygen to spare.
    // This is the witness's own all-out 100 m, not the dial's 100 m at 70%
    // long: the band chip below prints that race's real peak lactate, and the
    // two must not be read as one number. "lactate piles up" is 0.54, the
    // model's own peak for an all-fermentation 100 m (10.73 of LACT_MAX 20);
    // the tick is the ceiling. The free-world figure is lower still, but the
    // model's lactate channel barely moves with the dial (0.39 vs 0.36 of the
    // ceiling at 70% long), so the contrast is a drawing, not a read-out.
    const sx = x + 108;
    const latt = free ? 0.18 : 0.54;
    pill(ctx, c, 'a sprinter at full effort', sx, y + 48, { bg: c.s3, size: 15 });
    pill(ctx, c, free ? 'a little, and it clears' : 'lactate piles up', sx, y + 80,
      { bg: free ? c.warning : c.bad, size: 14 });
    drawRunner(ctx, c, sx, soilY - 14, 0.55, t * 5, t, { mood: free ? 'wow' : 'tired' });
    drawGauge(ctx, c, sx - 52, soilY - 34, 104, 12, latt, c.s4, 1, c.bad);

    // 2. the waterlogged root: fine with oxygen to spare, drowning without it
    const px = x + 322;
    pill(ctx, c, 'a waterlogged root', px, y + 48, { bg: c.s4, size: 15 });
    pill(ctx, c, free ? 'no alcohol' : 'drowning in alcohol', px, y + 80,
      { bg: free ? c.good : c.bad, size: 14 });
    drawSeedlingPot(ctx, c, px, soilY + 50, t, { flood: 1, drunk: free ? 0 : 1 });

    // 3. the pot of batter: sours without oxygen, clean to gas and water with it
    const bx = x + 536;
    pill(ctx, c, 'a pot of batter', bx, y + 48, { bg: c.s2, size: 15 });
    pill(ctx, c, free ? 'gas and water, no sour' : 'it sours', bx, y + 80,
      { bg: free ? c.good : c.bad, size: 14 });
    drawPot(ctx, c, bx, soilY - 6, t, { bubbly: free ? 1 : 0, sour: free ? 0 : 1, body: c.broth });
    if (!free) {
      pill(ctx, c, 'no oxygen reaches the root', x + w / 2, y + h - 14, { bg: c.bad, size: 15 });
    } else {
      pill(ctx, c, 'oxygen reaches the root', x + w / 2, y + h - 14, { bg: c.good, size: 15 });
    }
  }

  /**
   * The prediction, before the dial is allowed. The world behind is dimmed
   * almost out (it is what the prediction is about, not what the beat is for)
   * and the question sits on its own solid card, so no chip ever lands on the
   * rates bar or the witness labels underneath it.
   */
  _setupVeil(ctx, c, t) {
    ctx.fillStyle = alpha(c.bgDeep, 0.93);
    ctx.fillRect(0, 0, W, 520);
    const card = { x: 152, y: 96, w: 376, h: 214 };
    rr(ctx, card.x, card.y + 5, card.w, card.h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.42);
    ctx.fill();
    rr(ctx, card.x, card.y, card.w, card.h, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    drawKabir(ctx, c, 56, 302, 0.56, 'think', t);
    const cx = card.x + card.w / 2;
    const q = popAt(this.age, 0.35);
    if (q) {
      pill(ctx, c, 'predict first', cx, 132, { bg: c.accent, size: 16, ...q });
      pill(ctx, c, 'oxygen never short:', cx, 174, { bg: c.labelMuted, size: 15, ...popAt(this.age, 0.6) });
      pill(ctx, c, 'does anything still ferment?', cx, 214, { bg: c.warning, size: 16, ...popAt(this.age, 0.8) });
    }
    pill(ctx, c, 'no dahi in this world', cx, 266, { bg: c.s2, size: 15, ...popAt(this.age, 1.0) });
  }

  /** The band: what the dial is asking, then what the world did. */
  _band(ctx, c, t, res) {
    if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.2);
      if (a) pill(ctx, c, 'fermentation is a burst lane', 214, 34, { bg: c.s8, size: 15, ...a });
      const b = popAt(this.age, 0.5);
      if (b) pill(ctx, c, 'the short one turns over faster', 486, 34, { bg: c.warning, size: 15, ...b });
      return;
    }
    if (res && this._landT >= 0) {
      const q = popAt(this._landT, 0.1);
      if (q) {
        const txt = res.ok ? `${timeShort(res.t)} ${DOT} lactate ${res.peakLact.toFixed(1)}` : (STALL[res.cause] || STALL.none);
        pill(ctx, c, txt, 340, 34, { bg: res.ok ? c.good : c.bad, size: 15, ...q });
      }
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run a 100 m', 340, 34,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'now run a 100 m in this world', 340, 34,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
