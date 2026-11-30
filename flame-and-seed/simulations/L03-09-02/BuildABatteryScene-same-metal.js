/**
 * BuildABatteryScene (preset: same-metal) - blk-l03-09-02-s05 (what-if). The
 * same metal on both sides: zero volts, whatever the metal, because a battery
 * is a difference. Then the dial swaps the one thing that can be different - the
 * liquid - and a small voltage turns up out of nothing but strength.
 *
 * Beats (the slide's three STEP paragraphs, splitSteps() counts 3):
 *   0 setup - two copper strips, two beakers, a meter reading nothing, and the
 *             predict question. Every control hidden, so the guess comes first.
 *   1 run   - the dial. OFF: one liquid at the same strength in both beakers,
 *             0.00 V, no electrons on the wire, the lamp dark. ON: the right
 *             beaker a hundred times weaker, and a small push appears. The metal
 *             select is live, because the claim is "zero, for every metal".
 *   2 nails - the result held, three takeaway chips, the dial still live.
 *
 * Canvas: two beakers, a bridge, a meter counting up and electrons walking the
 * wire. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, darken, ellipse, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  METAL_OPTIONS, metalById, metalCol, cellVolts, fmtVolts,
  drawBeaker, drawStrip, drawVoltmeter, drawSaltBridge, drawLamp, lampBrightness, wire, drawProbe,
} from './BatteryKit.js';

const W_SETUP = 0, W_RUN = 1, W_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

// Two beakers, a wick bridge between them, one meter under. The geometry never
// changes: only the liquid does, which is the whole point of the dial.
const RIG = {
  beakerX: 200, lx: 120, rx: 280, bw: 112, bh: 170, rim: 126, base: 296,
  stripTop: 100, stripBot: 288, meterY: 336, meterW: 186, meterH: 80,
  kabirX: 78, kabirY: 498,
};
const CARD = { x: 380, y: 84, w: 288, h: 174 };
const SWEEP_S = 0.7;
// The circuit, right strip to left strip, for the electrons that walk it: the
// same two leads the eye can see, so the dots always sit on the wire.
const CIRCUIT = [
  [RIG.rx, 88], [RIG.rx + 32, 116], [RIG.rx + 32, 320], [RIG.beakerX + 46, 320],
  [RIG.beakerX - 46, 320], [RIG.lx - 32, 320], [RIG.lx - 32, 116], [RIG.lx, 88],
];
const LEAD = (sx, side) => [
  [sx, RIG.meterY - 16], [sx, 320], [RIG.beakerX + side * 112, 320],
  [RIG.beakerX + side * 112, 116], [RIG.beakerX + side * 80, 88],
];
const OFF_CHIPS = ['no push', 'no current', 'no lamp'];
const ON_CHIPS = ['the liquids differ', 'a small push'];
const NAILS = ['a battery is a difference', 'no difference, no volts', 'ions can do it too'];

function pointAlong(pts, u) {
  let total = 0;
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(d);
    total += d;
  }
  let want = Math.max(0, Math.min(0.9999, u)) * total;
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i] || i === segs.length - 1) {
      const f = segs[i] ? want / segs[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    }
    want -= segs[i];
  }
  return pts[pts.length - 1];
}

export class BuildABatterySceneSameMetal extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only the meter's count-up moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // the stub gives this preset no Lens card
  static ARIA_LABEL =
    'Two beakers joined by a wick bridge, the same metal strip in each and a voltmeter across them. Copper ' +
    'against copper in the same liquid reads zero, and so does every other metal: no difference, no push, no ' +
    'current, the lamp stays dark. Turn the dial and one beaker holds a liquid a hundred times stronger than ' +
    'the other; the meter then reads about 0.06 volts for copper, zinc, iron, lead and magnesium, and 0.12 ' +
    'volts for silver, which hands over one electron where the others hand over two. The liquids made the ' +
    'difference where the metals did not.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Same liquid: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Two liquids: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'metal', label: 'Both strips:', options: METAL_OPTIONS },
  ];

  constructor(container, config) {
    super(container, config);
    this._metal = 'copper';
    this._on = false;
    this._dialled = false;
    this._tried = {};
    this._sweepT = -1;
    this._shown = '0.00';
    this.mode = 'off';
  }

  // -- Beats -------------------------------------------------------------------
  enter(stage) {
    this._sweepT = -1;
    this._shown = '0.00';
    if (stage === W_SETUP) {
      this._metal = 'copper';
      this._on = false;
      this._dialled = false;
      this._tried = {};
      this.mode = 'off';
    } else if (stage === W_RUN) {
      this._on = false;
      this._dialled = false;
      this._tried = {};
      this.mode = 'off';
    } else {
      // the nails beat holds the result the dial found
      this._on = true;
      this._dialled = true;
      this.mode = 'on';
      this._shown = fmtVolts(cellVolts(this._metal, true), 2);
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------
  isControlHidden() { return this.stage === W_SETUP; }

  isControlDisabled() { return this._sweepT >= 0 && this._sweepT < SWEEP_S; }

  getControlValue(id) { return id === 'metal' ? this._metal : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      const wasOn = this._on;
      this._on = id === 'on';
      this.mode = id;
      this._dialled = true;
      // the find: the liquids, not the metals, made the volts
      if (this._on && !wasOn) this.celebrate(524, 150, 30);
      this._tried[this._metal] = true;
      this._sweepT = 0;
    } else if (id === 'metal') {
      this._metal = value;
      this._tried[value] = true;
      this._sweepT = 0;
      this.requestUiUpdate?.();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame --------------------------------------------------------------------
  update(d) {
    if (this._sweepT >= 0 && this._sweepT < SWEEP_S) {
      this._sweepT = Math.min(SWEEP_S, this._sweepT + d);
      this._shown = fmtVolts(cellVolts(this._metal, this._on) * Math.min(1, this._sweepT / SWEEP_S), 2);
      if (this._sweepT >= SWEEP_S) {
        this._shown = fmtVolts(cellVolts(this._metal, this._on), 2);
        this._sweepT = -1;
        this.requestUiUpdate?.();
      }
    }
  }

  busy() { return this._sweepT >= 0 && this._sweepT < SWEEP_S; }

  // -- Drawing ------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._rig(ctx, c, t);
    this._panel(ctx, c, t);
    drawKabir(ctx, c, RIG.kabirX, RIG.kabirY, 0.66, this._mood(), t);
  }

  _mood() {
    if (this._on) return 'oops';
    if (this.stage === W_NAILS) return 'think';
    return 'proud';
  }

  /** Two beakers, one bridge, two strips, the leads, the meter. */
  _rig(ctx, c, t) {
    const m = metalById(this._metal);
    const aTint = this._on ? mix(c.bgSurface, c.water, 0.75) : mix(c.bgSurface, c.water, 0.4);
    const bTint = this._on ? mix(c.bgSurface, c.water, 0.12) : mix(c.bgSurface, c.water, 0.4);
    drawShelf(ctx, c, 44, 356, RIG.base);
    const la = drawBeaker(ctx, c, { x: RIG.lx, y: RIG.base, w: RIG.bw, h: RIG.bh, tint: aTint });
    const lb = drawBeaker(ctx, c, { x: RIG.rx, y: RIG.base, w: RIG.bw, h: RIG.bh, tint: bTint });
    drawSaltBridge(ctx, c, { x: RIG.beakerX, yTop: 158, yBot: 286, half: 22 });
    // the two leads come off the meter, cross the front of a beaker, and end at
    // the probe on the strip: a wire on a bench, not a frame round the glass
    wire(ctx, c, LEAD(RIG.beakerX - 46, -1), c.stroke, 3);
    wire(ctx, c, LEAD(RIG.beakerX + 46, 1), c.stroke, 3);
    drawStrip(ctx, c, RIG.lx, RIG.stripTop, RIG.stripBot, this._metal, { wet: la.liqTop });
    drawStrip(ctx, c, RIG.rx, RIG.stripTop, RIG.stripBot, this._metal, { wet: lb.liqTop });
    drawProbe(ctx, c, RIG.lx, 98, metalCol(c, this._metal));
    drawProbe(ctx, c, RIG.rx, 98, metalCol(c, this._metal));
    pill(ctx, c, this._on ? '100x' : '1x', RIG.lx, 318, { bg: this._on ? c.s1 : c.labelMuted, size: 14 });
    pill(ctx, c, '1x', RIG.rx, 318, { bg: this._on ? c.labelMuted : c.labelMuted, size: 14 });
    drawVoltmeter(ctx, c, RIG.beakerX, RIG.meterY, this._shown, {
      w: RIG.meterW, h: RIG.meterH, pulse: this.stage === W_SETUP ? t : 0,
    });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText(`${m.name} on both sides`, RIG.beakerX, 444);
    if (this._on) this._electrons(ctx, c, t);
  }

  /** Electrons walking the wire, only while there is something to push. */
  _electrons(ctx, c, t) {
    const fade = this._sweepT < 0 ? 1 : Math.max(0, Math.min(1, (SWEEP_S - this._sweepT) / 0.2));
    const u = this._sweepT < 0 ? (t * 0.25) % 1 : Math.min(0.999, this._sweepT * 1.4);
    ctx.save();
    ctx.globalAlpha *= fade;
    for (let i = 0; i < 5; i++) {
      const [x, y] = pointAlong(CIRCUIT, (u + i / 5) % 1);
      ellipse(ctx, x, y + 2, 5.5, 5.5);
      ctx.fillStyle = darken(c.s1, 0.4);
      ctx.fill();
      ellipse(ctx, x, y, 5.5, 5.5);
      ctx.fillStyle = c.s1;
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Chips laid out by their measured width and wrapped to a new row before they
   * run past the card, so a long label can never push one off the canvas.
   */
  _chipRow(ctx, c, chips, y, bg, o = {}) {
    const room = CARD.w - 20;
    ctx.font = font(c, 800, 15);
    const widths = chips.map((ch) => ctx.measureText(ch).width + 24);
    const rows = [[]];
    widths.forEach((w, i) => {
      const row = rows[rows.length - 1];
      const used = row.reduce((a, j) => a + widths[j] + 8, 0) - (row.length ? 8 : 0);
      if (row.length && used + 8 + w > room) rows.push([i]);
      else row.push(i);
    });
    rows.forEach((row, r) => {
      const total = row.reduce((a, i) => a + widths[i] + 8, 0) - 8;
      let px = CARD.x + CARD.w / 2 - total / 2;
      for (const i of row) {
        pill(ctx, c, chips[i], px, y + r * 40, { bg, size: 15, align: 'left', ...(o.pulse ? { scale: o.pulse } : {}) });
        px += widths[i] + 8;
      }
    });
    return y + rows.length * 40;
  }

  /** The reading, the lamp, and what this beat wants the learner to do. */
  _panel(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'the meter', CARD.x + 24, CARD.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 46, true);
    ctx.fillText(this._shown, CARD.x + 24, CARD.y + 78);
    const nw = ctx.measureText(this._shown).width;
    ctx.font = font(c, 800, 20);
    ctx.fillText('V', CARD.x + 30 + nw, CARD.y + 84);
    // 0.06 V cannot light a lamp, and the chip says so rather than faking a glow
    drawLamp(ctx, c, CARD.x + CARD.w - 68, CARD.y + 70, lampBrightness(cellVolts(this._metal, this._on)), t);
    pill(ctx, c, 'lamp: dark', CARD.x + CARD.w - 68, CARD.y + 118, { bg: c.bad, size: 14 });

    const y = 300;
    if (this.stage === W_NAILS) {
      NAILS.forEach((n, i) => {
        const q = popAt(this.age, 0.15 + i * 0.3);
        if (q) pill(ctx, c, n, CARD.x + CARD.w / 2, y + i * 52, { bg: c.good, size: 15, ...q });
      });
      return;
    }
    if (this.stage === W_SETUP) {
      this._chipRow(ctx, c, ['predict: the reading?'], y + 26, c.warning, { pulse: 1 + 0.05 * Math.sin(t * 5) });
      this._chipRow(ctx, c, ['then the dial opens'], y + 78, c.labelMuted);
      return;
    }
    this._chipRow(ctx, c, this._on ? ON_CHIPS : OFF_CHIPS, y, this._on ? c.accent : c.bad);
    if (!this._on && !this._dialled) {
      pill(ctx, c, 'turn the dial', CARD.x + CARD.w / 2, y + 84, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    const n = Object.keys(this._tried).length;
    pill(ctx, c, `metals tried: ${n} of 6`, CARD.x + CARD.w / 2, y + 128, { bg: c.labelMuted, size: 15 });
    if (n >= 6 && !this._on) {
      const q = popAt(this.age, 0.1);
      pill(ctx, c, 'every one: 0.00 V', CARD.x + CARD.w / 2, y + 172, { bg: c.good, size: 15, ...(q || {}) });
    }
  }
}
