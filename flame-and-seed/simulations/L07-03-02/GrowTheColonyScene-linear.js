/**
 * GrowTheColonyScene (preset: linear) - blk-l07-03-02-s05 (what-if). Kabir's
 * colony with the self-reinforcing loop taken out: over one night the glow
 * climbs slowly and never arrives anywhere. Put the loop back and the flip
 * returns. The squid above casts the shadow the glow is there to cancel.
 *
 * Beats (splitSteps counts 3, STEP ids setup / run / nails):
 *   0 setup - night, a dim half-lit colony, a half-shadow. Controls hidden:
 *              the learner must commit to "is there still a threshold?" first.
 *   1 run   - the feedback-loop dial, then Run the night. OFF: a slow ramp to
 *              62% and no moment when the colony acts together. ON: nothing
 *              until 27 minutes, then full. Both curves stay on the card.
 *   2 nails - the verdict stays up, the dial stays live, and the takeaway
 *              lands beneath: do nothing, then everything.
 *
 * Canvas: a colony growing and lighting, a squid and the shadow it casts, a
 * curve being drawn across the night. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard, mix } from '../shared/StoryKit.js';
import {
  Colony, NIGHT, POUCH, NIGHT_PLOT, NIGHT_PX, NIGHT_SHADOW, NIGHT_MIN, nightGlow, nightCells,
  drawNight, drawSquid, drawLensRing, drawColony,
} from './ColonyKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const VERDICT_Y = 470;
const NAILS_Y = 504;
const LIGHT = { x: NIGHT.squid.x, y: NIGHT.squid.y + 26 };
const SHADOW_CHIP = { x: 604, y: 138 };

export class GrowTheColonySceneLinear extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The glowing squid at night above a magnified window on its pouch. With the self-reinforcing feedback loop ' +
    'removed, the colony grows all night and its glow climbs slowly and steadily from near nothing to about 62 ' +
    'per cent, dark for most of the night and never fully lit, so there is no moment when the colony acts ' +
    'together: the squid casts a full shadow while the colony is dark, then a ragged half-shadow once it is ' +
    'dimly lit. Put the loop back and nothing happens until 27 minutes, when the glow snaps from nothing to full, ' +
    'the shadow goes, and the colony acts together.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Feedback loop: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Feedback loop: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the night' },
  ];

  constructor(container, config) {
    super(container, config);
    this._colony = null;
    this.mode = 'off';
  }

  enter(stage) {
    if (!this._colony) {
      this._colony = new Colony(false);
      this._dialled = false;
      this._peak = { off: 0, on: 0 };
      this._ran = { off: false, on: false };
      this._doneAt = -1;
    }
  }

  // -- controls ----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._colony.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._colony.reset(id === 'on');
    } else if (id === 'run') {
      this._colony.start();
    }
    this.requestUiUpdate?.();
  }

  // -- model ------------------------------------------------------------------

  update(d) {
    const ev = this._colony.step(d);
    if (!ev) return;
    this._peak[this.mode] = 1;
    this._ran[this.mode] = true;
    this._doneAt = this.clock;
    if (this.mode === 'on') this.celebrate(POUCH.x, POUCH.y - 20, 30);
    this.requestUiUpdate?.();
  }

  busy() { return this._colony.busy; }

  // -- drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    const col = this._colony;
    const glow = this.stage === S_SETUP ? 0.3 : col.glow;
    drawNight(ctx, c, t, {});
    if (glow < 0.97) {
      drawSquid(ctx, c, t, { flat: true, at: NIGHT_SHADOW, squash: [0.5, 0.24], alpha: 0.7 * (1 - glow) });
    }
    drawSquid(ctx, c, t, { glow });
    drawLensRing(ctx, c, POUCH.x, POUCH.y, POUCH.r, LIGHT.x, LIGHT.y, t);
    drawColony(ctx, c, t, { box: POUCH, glow, grown: this.stage === S_SETUP ? 0.3 : col.u });
    pill(ctx, c, '60 min in 10 s', 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'loop: out', 16, 30, { bg: c.warning, size: 14, align: 'left' });
    } else {
      pill(ctx, c, this.mode === 'on' ? 'loop: in' : 'loop: out', 16, 30, {
        bg: this.mode === 'on' ? c.good : c.warning, size: 14, align: 'left',
      });
    }
    // the shadow the squid casts: none when the glow matches the moon
    const shadowWord = glow < 0.15 ? 'full shadow' : glow > 0.85 ? 'no shadow' : 'half-shadow';
    pill(ctx, c, shadowWord, SHADOW_CHIP.x, SHADOW_CHIP.y, {
      bg: glow > 0.85 ? c.good : glow < 0.15 ? c.labelMuted : c.warning, size: 15,
    });
    this._drawCard(ctx, c, t);
    this._drawVerdict(ctx, c, t);
  }

  _nightX(min) { return NIGHT_PX.x0 + ((NIGHT_PX.x1 - NIGHT_PX.x0) * Math.max(0, Math.min(NIGHT_MIN, min))) / NIGHT_MIN; }
  _nightY(g) { return NIGHT_PX.y1 - (NIGHT_PX.y1 - NIGHT_PX.y0) * Math.max(0, Math.min(1, g)); }

  _curve(ctx, c, loop, toU, style) {
    const pts = [];
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * toU;
      pts.push({ u, g: nightGlow(u, loop) });
    }
    ctx.save();
    if (style === 'ghost') {
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.75);
      ctx.lineWidth = 2.5;
    } else {
      ctx.strokeStyle = loop ? c.good : c.s1;
      ctx.lineWidth = 3;
    }
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = this._nightX(p.u * NIGHT_MIN), py = this._nightY(p.g);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  _drawCard(ctx, c, t) {
    const { x, y, w, h } = NIGHT_PLOT;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, 'the night', x + 12, y + 17, { bg: c.labelMuted, size: 14, align: 'left' });
    const cells = this.stage === S_SETUP ? 200 : nightCells(this._colony.u).toLocaleString('en-IN');
    pill(ctx, c, `cells ${cells}`, x + w - 12, y + 17, { bg: c.accent, size: 14, align: 'right' });
    // the axes, drawn as strokes so no label is swallowed
    ctx.save();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    for (let i = 0; i <= 2; i++) {
      const py = NIGHT_PX.y0 + ((NIGHT_PX.y1 - NIGHT_PX.y0) * i) / 2;
      ctx.beginPath(); ctx.moveTo(NIGHT_PX.x0, py); ctx.lineTo(NIGHT_PX.x1, py); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(NIGHT_PX.x0, NIGHT_PX.y0); ctx.lineTo(NIGHT_PX.x0, NIGHT_PX.y1);
    ctx.lineTo(NIGHT_PX.x1, NIGHT_PX.y1);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('60 min', NIGHT_PX.x1, NIGHT_PX.y1 + 16);
    // both nights, so the two shapes can be compared
    const other = this.mode === 'on' ? 'off' : 'on';
    if (this._peak[other] > 0) this._curve(ctx, c, other === 'on', this._peak[other], 'ghost');
    if (this.stage === S_SETUP) return;
    this._curve(ctx, c, this.mode === 'on', this._colony.u, 'solid');
    // where the loop's world snaps over
    if (this.mode === 'on' && (this._colony.u > 0.4 || this._ran.on)) {
      const cross = this._colony.halfAt > 0 ? this._colony.halfAt : 0.455;
      const px = this._nightX(cross * NIGHT_MIN);
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px, NIGHT_PX.y0); ctx.lineTo(px, NIGHT_PX.y1);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawVerdict(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.45);
      if (q) pill(ctx, c, 'predict: still a threshold?', 24, VERDICT_Y, { bg: c.accent, size: 15, align: 'left', ...q });
      return;
    }
    const q = this._doneAt >= 0 ? popAt(this.clock - this._doneAt, 0.2) : null;
    let px = 24;
    if (this._ran[this.mode] && q) {
      const on = this.mode === 'on';
      const a = pill(ctx, c, on ? 'the flip returns' : 'no flip', px, VERDICT_Y, {
        bg: on ? c.good : c.bad, size: 15, align: 'left', ...q,
      });
      px += a.w + 8;
      const b = pill(ctx, c, on ? 'shadow: gone' : 'dark, then dim', px, VERDICT_Y, {
        bg: on ? c.good : c.warning, size: 15, align: 'left', ...q,
      });
      px += b.w + 8;
      pill(ctx, c, on ? 'matches the moon' : 'worst of both', px, VERDICT_Y, {
        bg: c.labelMuted, size: 15, align: 'left', ...q,
      });
    } else if (!this._dialled) {
      const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
      pill(ctx, c, 'turn the dial, then run', 24, VERDICT_Y, { bg: c.accent, size: 15, align: 'left', ...pulse });
    }
    if (this.stage !== S_NAILS) return;
    const n = popAt(this.age, 0.3);
    if (!n) return;
    const a = pill(ctx, c, 'do nothing', 30, NAILS_Y, { bg: c.labelMuted, size: 15, align: 'left', ...n });
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x0 + a.w + 8, NAILS_Y);
    ctx.lineTo(a.x0 + a.w + 34, NAILS_Y);
    ctx.moveTo(a.x0 + a.w + 26, NAILS_Y - 6);
    ctx.lineTo(a.x0 + a.w + 34, NAILS_Y);
    ctx.lineTo(a.x0 + a.w + 26, NAILS_Y + 6);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'everything', a.x0 + a.w + 42, NAILS_Y, { bg: c.good, size: 15, align: 'left', ...n });
  }
}
