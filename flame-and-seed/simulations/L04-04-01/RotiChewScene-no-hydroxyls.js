/**
 * RotiChewScene (no-hydroxyls) - blk-l04-04-01-s06 (what-if). Kabir strips the
 * oxygens off the glucose in his roti. With them back, the sugar dissolves in
 * the water and the tongue lights up. Stripped, six carbons and hydrogens only
 * is hexane: it floats on the water like petrol, has no sweetness, and the roti
 * turns to candle wax.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the glass, the roti and the molecule, with the controls hidden so
 *              the learner commits to a prediction first.
 *   1 run   - the dial. OFF: dissolves at once, the tongue says it fits. ON: the
 *              oxygens fly off, the molecule sits on the water, the tongue is dark.
 *   2 nails - the result stays; soluble, sweet and chainable are the hydroxyls' work.
 *
 * Canvas: oxygens peeling off, a molecule sinking or floating, a tongue lighting
 * up; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix, darken, lighten, drawWall, drawShelf } from '../shared/StoryKit.js';
import { drawSugar, drawBead, drawBud, drawGlass, drawSweetBar, drawRecord } from './RotiChewKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const GLASS = { x: 40, y: 440, w: 200, h: 240 };
const CARD = { x: 280, y: 40, w: 200 };
const ROTI = { x: 600, y: 380, r: 54 };
const SPILL = 1;                 // seconds the strip-then-settle takes

export class RotiChewSceneNoHydroxyls extends StoryScene {
  static CONTINUOUS = false;     // the dial move is 1 s; then it rests
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'With the oxygens on, the glucose dissolves in the water at once and the tongue lights up: it is sweet. ' +
    'Turn the dial and Kabir strips them off. Six carbons with hydrogens only is hexane, a hydrocarbon: it floats ' +
    'on the water like petrol, it has no sweetness, the tongue ignores it, and the roti becomes a piece of wax.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's strip: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's strip: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._t = 0;              // seconds since the dial was last turned
    this._moving = 0;
    this._done = -1;
    this._settled = null;     // the state the last strip finished on, kept so the
                              // nails beat can open on the result instead of a
                              // half-played strip
  }

  /**
   * A beat change must not rewind the dial. The run beat's result is the whole
   * point of the nails beat that follows it, so once the strip has settled that
   * state carries in; only the setup and the run itself start from nothing.
   */
  enter(stage) {
    if (stage !== S_SETUP && this._dialled && this._settled) {
      this._t = this._settled.t;
      this._moving = 0;
      this._done = 0;
      return;
    }
    this._t = 0;
    this._moving = 0;
    this._done = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._t = 0;
      this._moving = 1;
      this._done = -1;
      this._settled = null;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._moving > 0) {
      this._t += d;
      this._moving = Math.max(0, 1 - this._t / SPILL);
      if (this._moving === 0 && this._done < 0) {
        this._done = 0;
        this._settled = { t: this._t };
        if (this.mode === 'on') this.celebrate(GLASS.x + GLASS.w / 2, 214, 26);
      }
    }
    if (this._done >= 0) this._done = Math.min(2.6, this._done + d);
  }

  /** Busy while the strip plays, and while the nails chips are still popping. */
  busy() { return this._moving > 0 || (this._done >= 0 && this._done < 1.85); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 18, 662, 448);
    const on = this.mode === 'on';
    const k = on ? Math.min(1, this._t / (SPILL * 0.55)) : 0;   // 0 = the oxygens are still on
    this._drawGlassAndWater(ctx, c, t, on, k);
    this._drawRoti(ctx, c, t, on, k);
    this._drawTongue(ctx, c, t, on, k);
    this._drawChips(ctx, c, t, on, k);
  }

  // -- the water, and the molecule's fate in it -------------------------------------------

  _drawGlassAndWater(ctx, c, t, on, k) {
    const waterTop = GLASS.y - GLASS.h + (1 - 0.64) * GLASS.h;
    drawGlass(ctx, c, GLASS.x, GLASS.y, GLASS.w, GLASS.h, {
      level: 0.64, film: on ? 1 : 0, filmCol: c.s2,
    });
    const mid = GLASS.x + GLASS.w / 2;
    if (this.stage === S_SETUP) {
      drawSugar(ctx, c, { cx: mid, cy: 168 + Math.sin(t * 1.6) * 5, s: 1.35, ring: 0.4, kind: 'glucose' });
      return;
    }
    // Stripped: the molecule comes to rest floating on the surface. Intact: it
    // sinks in and is gone.
    const restY = on ? waterTop - 46 : waterTop + 86;
    const dropY = 156;
    const u = Math.min(1, this._t / (SPILL * 0.7));
    const cy = dropY + (restY - dropY) * (u * u * (3 - 2 * u));
    const rot = on ? 0.5 * u : this._t * 0.9;
    const fade = on ? 1 : Math.max(0, 1 - (u - 0.45) * 2.6);
    if (fade > 0.02) {
      drawSugar(ctx, c, { cx: mid, cy, s: 1.45, rot, ring: on ? 0.35 : 0, kind: on ? 'hexane' : 'glucose', alpha: fade });
    }
    if (!on && fade < 0.6) {
      // the dissolved sugar, adrift where the molecule used to be
      for (let i = 0; i < 7; i++) {
        const dx = GLASS.x + 22 + ((i * 47) % (GLASS.w - 44));
        const dy = waterTop + 18 + ((i * 29) % 96) + Math.sin(t * 0.8 + i) * 4;
        drawBead(ctx, c, dx, dy, 7, { alpha: 0.9 });
      }
    }
    if (on) {
      // the six oxygens, on their way off: five hydroxyls and the one on C1,
      // which goes bare because it is the carbonyl and carries no hydrogen
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - k * 1.5);
      for (let i = 0; i < 6; i++) {
        const bare = i === 0;
        const a = 1.1 + i * 0.88;
        const dd = Math.min(1, k / 0.8) * (46 + i * 12);
        const hx = mid + Math.cos(a) * dd * 1.6;
        const hy = cy - 30 + Math.sin(a) * dd * 0.9;
        if (!bare) {
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + Math.cos(a) * 9, hy + Math.sin(a) * 9);
          ctx.strokeStyle = c.labelMuted;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(hx, hy, 5, 0, Math.PI * 2);
        ctx.fillStyle = c.s6;
        ctx.fill();
        if (bare) continue;
        ctx.beginPath();
        ctx.arc(hx + Math.cos(a) * 9, hy + Math.sin(a) * 9, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.labelMuted, 0.7);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // -- the roti, and what it becomes ------------------------------------------------------

  _drawRoti(ctx, c, t, on, k) {
    const x = ROTI.x, y = ROTI.y, r = ROTI.r;
    const wax = Math.min(1, k);
    const col = lighten(c.broth, wax * 0.45);   // roti -> candle wax
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const rr2 = r * (1 + 0.07 * Math.sin(a * 3 + 1) * (1 - wax * 0.8));
      const px = x + Math.cos(a) * rr2 * 1.22, py = y + Math.sin(a) * rr2 * 0.78;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const rr2 = r * (1 + 0.07 * Math.sin(a * 3 + 1) * (1 - wax * 0.8));
      const px = x + Math.cos(a) * rr2 * 1.22, py = y - 4 + Math.sin(a) * rr2 * 0.78;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    // scorch marks, fading as the roti turns to wax
    ctx.save();
    ctx.globalAlpha *= 1 - wax * 0.9;
    ctx.strokeStyle = alpha(darken(col, 0.4), 0.7);
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 30 + i * 22, y - 4 + (i % 2 ? 12 : -10), 16, 7, 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    pill(ctx, c, on ? 'wax' : 'roti', x, y - 62, { bg: on ? c.s5 : c.wood, size: 16 });
  }

  // -- the tongue, and whether it lights up ------------------------------------------------

  _drawTongue(ctx, c, t, on, k) {
    const lit = on ? 0 : Math.max(0, Math.min(1, (this._t - 0.5) / 0.9));
    const crest = (x) => 312 - 44 * Math.exp(-(((x - 404) / 116) ** 2));
    const tongue = (dy, col) => {
      ctx.beginPath();
      ctx.moveTo(288, 316 + dy);
      for (let x = 288; x <= 522; x += 8) ctx.lineTo(x, crest(x) + dy);
      ctx.lineTo(522, 316 + dy);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    tongue(6, mix(c.meat, c.bgDeep, 0.42));
    tongue(0, mix(c.meat, c.bgSurface, 0.12));
    ctx.beginPath();
    for (let x = 294; x <= 516; x += 8) {
      if (x === 294) ctx.moveTo(x, crest(x) + 3); else ctx.lineTo(x, crest(x) + 3);
    }
    ctx.strokeStyle = alpha(lighten(c.meat, 0.42), 0.55);
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const x = 322 + i * 30;
      drawBud(ctx, c, x, crest(x) + 20, i / 7 < lit, t, i);
    }
    pill(ctx, c, on ? 'no fit' : 'a fit', 404, 352, { bg: on ? c.bad : c.good, size: 15 });
  }

  // -- chips and the record ----------------------------------------------------------------

  _drawChips(ctx, c, t, on, k) {
    pill(ctx, c, on ? "Kabir's strip: ON" : "Kabir's strip: OFF", 20, 40,
      { bg: on ? c.bad : c.good, size: 15, align: 'left' });
    drawRecord(ctx, c, CARD, 'the molecule', [
      { label: on ? 'now' : 'glucose', text: on ? 'C6H14' : 'C6H12O6', col: on ? c.warning : c.good },
      { label: 'oxygen', text: on ? 'none' : '6', col: on ? c.bad : c.good },
      { label: 'hydroxyls', text: on ? '0' : '5', col: on ? c.bad : c.good },
    ]);
    drawSweetBar(ctx, c, 500, 90, 130, on ? 0 : 6.5, { title: 'sweetness' });
    pill(ctx, c, on ? '0' : '6.5', 660, 92, { bg: on ? c.bad : c.good, size: 15, align: 'right' });

    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'predict: in water?', 190, 496, { bg: c.warning, size: 16, ...p });
      const q = popAt(this.age, 1.4);
      if (q) pill(ctx, c, 'on the tongue?', 470, 496, { bg: c.warning, size: 16, ...q });
      return;
    }
    if ((this.stage === S_RUN || this.stage === S_NAILS) && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 496, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this._moving > 0) return;
    const p = this._done >= 0 ? popAt(this._done, 0) : null;
    if (!p) return;
    if (on) {
      pill(ctx, c, 'floats on the water', 170, 178, { bg: c.warning, size: 15, ...p });
      pill(ctx, c, 'no sweetness', 600, 178, { bg: c.bad, size: 15, ...p });
    } else {
      pill(ctx, c, 'dissolves at once', 170, 178, { bg: c.good, size: 15, ...p });
      pill(ctx, c, 'sweet', 600, 178, { bg: c.good, size: 15, ...p });
    }
    if (this.stage === S_NAILS) {
      const a = popAt(this._done, 0.5);
      if (a) pill(ctx, c, 'hydroxyls: soluble', 150, 496, { bg: c.s6, size: 15, ...a });
      const b = popAt(this._done, 1.0);
      if (b) pill(ctx, c, 'hydroxyls: sweet', 350, 496, { bg: c.s6, size: 15, ...b });
      const d = popAt(this._done, 1.5);
      if (d) pill(ctx, c, 'hydroxyls: chainable', 560, 496, { bg: c.s6, size: 15, ...d });
    }
  }
}
