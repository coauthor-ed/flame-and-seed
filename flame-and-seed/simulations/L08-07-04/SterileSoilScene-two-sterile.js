/**
 * SterileSoilScene-two-sterile - blk-l08-07-04-s06 (what-if). The sterile-soil
 * moong of VIII.7 L01 and the sterile-gut person of VIII.7 L02 side by side,
 * then the deepest partner taken away as well.
 *
 * Beats (splitSteps() counts 3):
 *   0 Setup   - Kabir lifts the mitochondrion out of the cell; the coins per
 *               glucose fall from thirty to two, and the chip asks the
 *               question. Every control is hidden: predict first.
 *   1 Run    - "Partnerships: ON / OFF". ON: both organisms alive and both
 *               poorer, the moong pale for want of nitrogen, the person short
 *               of vitamins and with an untrained defence. OFF: the deepest
 *               partner goes too, and the cell falls back on fermentation.
 *   2 Nails   - a nest of partnerships, shallow on the outside and the deepest
 *               at the core, and what removing each one does.
 *
 * Canvas: the coins draining out of the meter, the lifted organelle, and the
 * two organisms changing face are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, alpha, darken, lighten, leader } from '../shared/StoryKit.js';
import {
  COINS_AIR, COINS_NO_AIR, drawMito, drawHost, drawNucleus, drawCoinMeter, drawMoong,
  drawPerson, drawSpecks, drawMark, drawChloro,
} from './SterileSoilKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

// -- Layout ---------------------------------------------------------------------------

const PANEL = { x: 32, y: 96, w: 300, h: 200 };
const PANEL2 = { x: 348, y: 96, w: 300, h: 200 };
const CELL = { x: 340, y: 356, rx: 160, ry: 48 };
const METER = { x: 56, y: 452, w: 568, h: 58 };
const LIFT_S = 2.0;              // s: the organelle leaving the cell
const DRAIN_S = 2.4;             // s: the coins draining out of the meter

export class SterileSoilSceneTwoSterile extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two organisms side by side: a moong grown in sterile soil, pale for want of nitrogen, and a person with no gut ' +
    'microbes, short of vitamins and with an untrained defence. Both are alive; both are poorer. Inside each cell the ' +
    'power plant is still there. Turning the partnerships dial to off lifts the mitochondrion out as well: the cell can ' +
    'no longer burn sugar with oxygen, so it falls back on fermentation and makes two coins a glucose instead of ' +
    'thirty, and neither a plant nor a person runs at all.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Partnerships: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Partnerships: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the lift again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._dialled = false;
    this._lift = 0;             // 0..1 the mitochondrion leaving the cell
    this._coins = COINS_AIR;    // the meter reading
    this._target = COINS_AIR;
  }

  enter(stage) {
    if (stage === S_SETUP) { this._dialled = false; this.mode = 'on'; }
    if (stage === S_NAILS && !this._dialled) { this._dialled = true; this.mode = 'on'; }
    this._lift = 0;
    this._coins = COINS_AIR;
    this._target = this.mode === 'off' ? COINS_NO_AIR : COINS_AIR;
    if (this.stage !== S_SETUP) this._dialled = true;
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) { return this.stage === S_SETUP; }
  isControlDisabled() { return this.mode === 'off' && this._lift > 0.02 && this._lift < 1; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._lift = 0;
      this._target = id === 'off' ? COINS_NO_AIR : COINS_AIR;
    } else if (id === 'again') {
      this._lift = 0;
      this._target = this.mode === 'off' ? COINS_NO_AIR : COINS_AIR;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.y > 390 && p.x > 100 && p.x < 580) {
      this.mode = this.mode === 'on' ? 'off' : 'on';
      this._dialled = true;
      this._lift = 0;
      this._target = this.mode === 'off' ? COINS_NO_AIR : COINS_AIR;
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    // the lift only runs when the deepest partner is actually being taken out
    if (this.mode === 'off' && this._lift < 1) this._lift = Math.min(1, this._lift + d / LIFT_S);
    if (this._coins !== this._target) {
      const step = (COINS_AIR - COINS_NO_AIR) / DRAIN_S * d;
      this._coins += Math.sign(this._target - this._coins) * Math.min(step, Math.abs(this._target - this._coins));
      this.requestUiUpdate?.();
    }
  }

  busy() { return (this.mode === 'off' && this._lift < 1) || this._coins !== this._target; }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_NAILS) { this._nails(ctx, c, t); return; }
    drawShelf(ctx, c, 20, 660, 292);
    this._organisms(ctx, c, t);
    this._cell(ctx, c, t);
    this._meter(ctx, c, t);
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else this._run(ctx, c, t);
  }

  /** The moong in sterile soil, and the person with no gut microbes. */
  _organisms(ctx, c, t) {
    const off = this.mode === 'off';
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 1);
    drawMoong(ctx, c, PANEL.x + PANEL.w / 2, PANEL.y + 160, 1.05, t, { pale: true, pods: off ? 0 : 1, cross: off });
    pill(ctx, c, 'sterile soil', PANEL.x + PANEL.w / 2, PANEL.y + 26, { bg: c.s5, size: 15 });
    pill(ctx, c, off ? 'no pods at all' : 'one pod, pale', PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 22,
      { bg: off ? c.bad : c.warning, size: 14 });

    drawCard(ctx, c, PANEL2.x, PANEL2.y, PANEL2.w, PANEL2.h, 1);
    drawPerson(ctx, c, PANEL2.x + PANEL2.w / 2, PANEL2.y + 174, 0.76, t,
      { cross: off, shield: !off, faint: off });
    pill(ctx, c, 'sterile gut', PANEL2.x + PANEL2.w / 2, PANEL2.y + 26, { bg: c.s5, size: 15 });
    pill(ctx, c, off ? 'defence down' : 'few vitamins', PANEL2.x + PANEL2.w / 2, PANEL2.y + PANEL2.h - 22,
      { bg: off ? c.bad : c.warning, size: 14 });
  }

  /** The cell inside each of them, and the mitochondrion being lifted out. */
  _cell(ctx, c, t) {
    drawSpecks(ctx, c, CELL.x, CELL.y, CELL.rx - 24, CELL.ry - 14, 16, t, 5);
    drawHost(ctx, c, CELL.x, CELL.y, CELL.rx, CELL.ry, t, {
      face: this.mode === 'off' ? 'hunt' : 'full',
      faceAt: { x: CELL.x - 4, y: CELL.y - 6 }, faceScale: 26,
    });
    drawNucleus(ctx, c, CELL.x - 76, CELL.y - 4, 26, t, {});
    pill(ctx, c, 'the nucleus', CELL.x - 76, CELL.y + 34, { bg: c.s5, size: 13 });
    // the deepest partner goes: the power plant shrinks away in place and its
    // genes walk out, rather than flying over the panels beside it
    const u = this.mode === 'off' ? this._lift : 0;
    const mx = CELL.x + 40, my = CELL.y - 4;
    const k = 1 - 0.86 * u;
    drawMito(ctx, c, mx, my, 30 * k, t, { ang: -0.3 });
    for (let i = 0; i < 9; i++) {
      const g = Math.max(0, Math.min(1, u * 1.4 - i * 0.08));
      if (g <= 0) continue;
      const a = -2.5 + i * 0.62;
      const d = 34 + g * 62;
      ctx.beginPath();
      ctx.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d * 0.5, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s2, 1 - g * 0.5);
      ctx.fill();
    }
    if (u > 0.04 && u < 0.96) pill(ctx, c, 'taking it out', mx, my - 56, { bg: c.accent, size: 14 });
    pill(ctx, c, 'the cell inside each of them', CELL.x, CELL.y + CELL.ry + 32, { bg: c.s5, size: 15 });
  }

  _meter(ctx, c, t) {
    const shown = Math.round(this._coins);
    const air = shown > 5;
    drawCard(ctx, c, METER.x, METER.y, METER.w, METER.h, 1);
    drawCoinMeter(ctx, c, 236, METER.y + 30, 260, shown, {});
    pill(ctx, c, 'coins a glucose', 120, METER.y + 30, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, air ? 'with air: 30' : 'without air: 2', 580, METER.y + 30,
      { bg: air ? c.good : c.bad, size: 17, display: true });
    void t;
  }

  _setup(ctx, c, t) {
    // Kabir's line: the lift, and the question nobody has answered yet.
    const pulse = 1 + 0.04 * Math.sin(t * 5);
    pill(ctx, c, 'what do both cases have in common?', 340, 42, { bg: c.warning, size: 17, scale: pulse, display: true });
    pill(ctx, c, 'thirty coins, then two', 340, 76, { bg: c.labelMuted, size: 13 });
  }

  _run(ctx, c, t) {
    const off = this.mode === 'off';
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 42, { bg: c.accent, size: 17, scale: 1 + 0.04 * Math.sin(t * 5), display: true });
    } else if (off) {
      const q = popAt(this._lift - 0.9, 0);
      if (q) pill(ctx, c, 'no complex life', 340, 42, { bg: c.bad, size: 17, display: true, ...q });
    } else {
      pill(ctx, c, 'both alive, both poorer', 340, 42, { bg: c.warning, size: 17, display: true });
    }
    // the two readings of the dial, mirrored on the canvas and in the bar
    pill(ctx, c, 'dial', 30, 318, { bg: c.labelMuted, size: 13, align: 'left' });
    pill(ctx, c, 'OFF', 106, 318, { bg: this.mode === 'off' ? c.accent : c.labelMuted, size: 15 });
    pill(ctx, c, 'ON', 168, 318, { bg: this.mode === 'on' ? c.accent : c.labelMuted, size: 15 });
  }

  _nails(ctx, c, t) {
    const off = this.mode === 'off';
    // the nest: the deepest partner at the core, the shallower ones around it
    const cx = 250, cy = 250;
    const rings = [
      { r: 150, col: 's3' },
      { r: 104, col: 's7' },
      { r: 54, col: 's5' },
    ];
    rings.forEach((rg) => {
      ctx.beginPath();
      ctx.arc(cx, cy + 5, rg.r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c[rg.col], 0.55);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c[rg.col], 0.32);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c[rg.col], 0.9);
      ctx.lineWidth = 3;
      ctx.stroke();
    });
    // the shallow partners themselves, as dots in the outer band
    for (let i = 0; i < 14; i++) {
      const a = -2.7 + (i / 13) * 5.4;
      const px = cx + Math.cos(a) * 127, py = cy + Math.sin(a) * 127;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.s3, c.bgDeep, 0.15);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 1.6, py - 1.8, 2, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(c.s3, 0.55), 0.8);
      ctx.fill();
    }
    drawMito(ctx, c, cx, cy, 28, t, { ang: -0.3 });
    // each ring named inside itself, so no chip ever sits on a ring
    pill(ctx, c, 'every plant and animal', cx, cy - 116, { bg: c.s3, size: 14 });
    pill(ctx, c, 'the shallow partnerships', cx, cy - 74, { bg: c.s7, size: 14 });
    pill(ctx, c, 'mitochondria', cx, cy + 78, { bg: c.s5, size: 14 });

    // what removing each one does
    const x0 = 452;
    pill(ctx, c, 'remove one', x0, 172, { bg: c.labelMuted, size: 15, align: 'left' });
    drawMark(ctx, c, x0 + 12, 232, 'cross', 11);
    pill(ctx, c, 'the shallower ones', x0 + 30, 232, { bg: c.warning, size: 15, align: 'left' });
    pill(ctx, c, 'life is poorer', x0 + 30, 268, { bg: c.warning, size: 15, align: 'left' });
    drawMark(ctx, c, x0 + 12, 330, 'cross', 11);
    pill(ctx, c, 'the deepest one', x0 + 30, 330, { bg: c.bad, size: 15, align: 'left' });
    pill(ctx, c, 'no complex life', x0 + 30, 366, { bg: c.bad, size: 15, align: 'left' });
    pill(ctx, c, 'a partnership first', 340, 486, { bg: c.good, size: 16, display: true });
    pill(ctx, c, off ? 'the deepest one is out' : 'turn the dial to see it go', 340, 58, { bg: c.labelMuted, size: 14 });
  }
}
