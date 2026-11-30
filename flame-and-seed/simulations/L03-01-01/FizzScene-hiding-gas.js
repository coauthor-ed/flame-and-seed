/**
 * FizzScene-hiding-gas - blk-l03-01-01-s06 (what-if). Kabir's stored-gas model:
 * the gas was hiding inside the soda all along, waiting for water. Switch the
 * model ON and the glass of plain water fizzes, because the model says the gas
 * is already in there. Switch it OFF (the real world) and the same glass gives
 * one slow bubble and stops, while soda in nimbu goes off like a rocket.
 *
 * Beats (the three STEPs, splitSteps() counts 3):
 *   0 setup - Kabir's glass of plain water and a spoon of soda, three sad
 *              bubbles, and the question he cannot answer. The dial is hidden
 *              until the learner has committed.
 *   1 run   - the dial. OFF is what really happens; ON is Kabir's model, and
 *              every result is marked against the real one.
 *   2 nails - the result stays up; two short takeaway chips name what moved.
 *
 * Canvas: three glasses fizzing or not, a cut-away of the powder with grey gas
 * trapped in it or none, and bubbles are all continuous motion; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawWall, drawShelf, rr, ellipse, mix, darken, lighten, alpha, mulberry32,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawBall, ballR } from './FizzKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CHIP_Y = 20;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const SHELF_Y = 386;
const GLASS_X = [126, 340, 554];
const GLASS = { w: 116, h: 146, top: 228 };
const POWDER = { x: 12, y: 44, w: 656, h: 140 };
const TALL = 5.4;            // seconds for one glass to play out
/** The bicarbonate group of baking soda, laid out flat. */
const SODA = [
  { s: 'C', x: 0, y: 0 }, { s: 'O', x: 0, y: -38 }, { s: 'O', x: 30, y: 22 },
  { s: 'O', x: -30, y: 22 }, { s: 'H', x: 48, y: 44 },
];
const BONDS = [{ a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }, { a: 2, b: 4, n: 1 }];
const SAD_S = 2.2;              // seconds a sad bubble takes to give up

export class FizzSceneHidingGas extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's stored-gas model says the gas was hiding in the baking soda, so soda should fizz in plain water. Switch " +
    'the model off and that is the real world: a spoon of soda in plain water gives one slow bubble and then nothing, ' +
    'while soda in nimbu fizzes violently, because the acid supplies the hydrogen that makes the gas. Switch the ' +
    'model on and the plain water fizzes, because the model has the gas already inside - and it cannot say why the ' +
    'acid matters. Every result is marked against what really happens.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's stored gas: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's stored gas: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'try', label: 'Try the glasses' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._rnd = mulberry32(11);
    this._t = 0;
    this._tryAt = 0;
    this._go = false;
    this._tried = false;
    this._won = -1;
  }

  enter(stage) {
    if (stage !== S_SETUP) return;
    this.mode = 'off';
    this._dialled = false;
    this._tried = false;
    this._tryAt = 0;
    this._go = false;
    this._won = -1;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    if (id === 'try') return false;
    return false;
  }

  isControlDisabled() { return this._go && this._t - this._tryAt < 1.2; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._tried = false;
      this._tryAt = this._t;
      this._go = false;
    } else if (id === 'try') {
      this._tryAt = this._t;
      this._go = true;
      this._tried = true;
      this._rnd = mulberry32(11);
      if (this._won < 0) this._won = this._t;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this.isControlDisabled()) return;
    // Tapping a glass tries it again, like the control-bar button.
    if (p.y > GLASS.top - 40 && p.y < SHELF_Y + 20) this.onControlChange('try');
  }

  update(d) {
    this._t += d;
    // The chips have all popped by 1.2 s, so the clock stops there: a counter
    // that never stops is a scene that never rests.
    if (this._won >= 0 && this._won < 1.2) this._won += d;
  }

  busy() { return this._go && this._t - this._tryAt < TALL + 1.8; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, W - 12, SHELF_Y);
    if (this.stage === S_SETUP) return this._drawSetup(ctx, c, t);
    this._drawPowder(ctx, c, t);
    this._drawGlass(ctx, c, t, 0);
    this._drawGlass(ctx, c, t, 1);
    this._drawGlass(ctx, c, t, 2);
    drawKabir(ctx, c, 447, SHELF_Y, 0.32, this._mood(), t);
    this._chips(ctx, c, t);
  }

  _mood() {
    if (this._won >= 0) return 'oops';
    return this.mode === 'on' ? 'proud' : 'think';
  }

  // -- beat 0: the question, asked before anything can be switched --------------
  _drawSetup(ctx, c, t) {
    this._glass(ctx, c, t, 230, { wild: false, u: 0, age: this.age, model: false });
    this._spoon(ctx, c, t, 372, 318);
    drawKabir(ctx, c, 566, SHELF_Y, 0.36, 'oops', t);
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'predict: a fizz in plain water?', W / 2, 80, { bg: c.warning, size: 18, ...q });
    const a = popAt(this.age, 1.2);
    if (a) pill(ctx, c, "Kabir's model says yes", W / 2, 132, { bg: c.s5, size: 16, ...a });
    const b = popAt(this.age, 2.1);
    if (b) {
      pill(ctx, c, 'plain water', 230, 430, { bg: c.labelMuted, size: 15, ...b });
      pill(ctx, c, 'a spoon of soda', 430, 430, { bg: c.labelMuted, size: 15, ...b });
    }
    const d = popAt(this.age, 2.8);
    if (d) pill(ctx, c, 'three sad bubbles', 230, 468, { bg: c.warning, size: 15, ...d });
  }

  /** A heaped spoon of baking soda, tilted, waiting to go in. */
  _spoon(ctx, c, t, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);
    rr(ctx, -46, -8, 66, 15, 7);
    ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.15), 0.35);
    ctx.fill();
    rr(ctx, -46, -12, 66, 15, 7);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.15);
    ctx.fill();
    ctx.fillStyle = lighten(c.label, 0.55);
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-38 + i * 9, -16 - Math.sin(i) * 2, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lighten(c.label, 0.55);
    ctx.beginPath();
    ctx.ellipse(-13, -17, 24, 9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Three bubbles that rise, stop, and give up. */
  _sadBubbles(ctx, c, t, cx, age, n = 3) {
    for (let i = 0; i < n; i++) {
      const u = Math.max(0, Math.min(1, (age - 0.4 - i * 0.9) / SAD_S));
      if (u <= 0 || u >= 1) continue;
      const y = GLASS.top + GLASS.h * 0.52 - u * 56;
      const x = cx - 14 + i * 14 + Math.sin(u * 6 + i) * 3;
      ctx.save();
      ctx.globalAlpha *= 1 - u * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, 4 + u * 3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.label, 0.55);
      ctx.fill();
      ctx.strokeStyle = alpha(darken(c.water, 0.35), 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // -- the cut-away of the powder: the model's heart ----------------------------
  _drawPowder(ctx, c, t) {
    const { x, y, w, h } = POWDER;
    const model = this.mode === 'on';
    rr(ctx, x + 4, y + 6, w, h, 12);
    ctx.fillStyle = darken(mix(c.bgDeep, c.raised, 0.5), 0.4);
    ctx.fill();
    rr(ctx, x, y + 3, w, h, 12);
    ctx.fillStyle = mix(c.bgDeep, c.raised, 0.5);
    ctx.fill();
    ctx.strokeStyle = alpha(model ? c.s5 : c.accent, 0.55);
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, model ? 'the model: the gas is inside, waiting' : 'really: no gas inside the soda',
      x + 14, y + 16, { bg: model ? c.s5 : c.accent, size: 15, align: 'left' });
    if (this._dialled) {
      pill(ctx, c, model ? "Kabir's world" : 'the real world', x + w - 14, y + 16,
        { bg: model ? c.s5 : c.accent, size: 15, align: 'right' });
    }
    // A heap of soda: the bicarbonate group, small and plain, and - in Kabir's
    // world only - grey gas already sitting in the powder.
    const cy = y + 80;
    const sx = x + w * 0.28, gx = x + w * 0.72;
    const k = 0.62;
    const P = SODA.map((a) => ({ x: sx + a.x * k, y: cy + a.y * k, s: a.s }));
    if (this.mode === 'on') {
      ctx.save();
      ctx.strokeStyle = alpha(c.s5, 0.5);
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(sx + 40, cy);
      ctx.lineTo(gx - 46, cy);
      ctx.stroke();
      ctx.restore();
    }
    for (const bd of BONDS) {
      const A = P[bd.a], B = P[bd.b];
      const L = Math.hypot(B.x - A.x, B.y - A.y) || 1;
      const nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L;
      ctx.strokeStyle = darken(c.wood, 0.3);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let p = 0; p < bd.n; p++) {
        const off = (p - (bd.n - 1) / 2) * 8;
        ctx.beginPath();
        ctx.moveTo(A.x + nx * off, A.y + ny * off);
        ctx.lineTo(B.x + nx * off, B.y + ny * off);
        ctx.stroke();
      }
    }
    P.forEach((a) => drawBall(ctx, c, a.s, a.x, a.y, ballR(a.s) * k, t, {}));
    pill(ctx, c, 'baking soda', sx, y + h - 12, { bg: c.labelMuted, size: 14 });
    const born = this.mode === 'on' ? clamp01((this._t - this._tryAt) / 1.4) : 0;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      ctx.save();
      ctx.globalAlpha *= born * 0.9;
      const bx = gx + Math.cos(a) * 32 + Math.sin(t * 1.3 + i) * 3;
      const by = cy + Math.sin(a) * 20 + Math.cos(t * 1.1 + i) * 3;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.label, 0.6);
      ctx.fill();
      ctx.strokeStyle = alpha(darken(c.bgSurface, 0.15), 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    const q = model ? popAt((this._t - this._tryAt) / 0.35, 0.1) : null;
    if (q) pill(ctx, c, 'the gas: hiding, waiting', gx, y + h - 12, { bg: c.labelMuted, size: 14, ...q });
  }

  // -- the three glasses --------------------------------------------------------
  _drawGlass(ctx, c, t, i) {
    const age = this._t - this._tryAt;
    const u = Math.max(0, Math.min(1, age / TALL));
    const model = this.mode === 'on' && i === 1;
    // Glass 0 is always the real plain water. Glass 1 is the same glass, in
    // whichever world the dial says. Glass 2 is soda in nimbu, real either way.
    const wild = i === 2 || model;
    this._glass(ctx, c, t, GLASS_X[i], { wild, u, age, model, juice: i === 2 });
    pill(ctx, c, i === 2 ? 'soda + nimbu' : 'soda + water', GLASS_X[i], 206, { bg: c.labelMuted, size: 14 });
    const q = popAt((this._t - this._tryAt) / 0.3, 0);
    if (q) {
      const world = i === 1 && this.mode === 'on' ? ["Kabir's world", c.s5] : ['the real world', c.accent];
      pill(ctx, c, world[0], GLASS_X[i], 408, { bg: world[1], size: 14, ...q });
    }

  }

  _glass(ctx, c, t, cx, o) {
    const { w, h, top } = GLASS;
    const x0 = cx - w / 2, x1 = cx + w / 2, bottom = SHELF_Y - 12;
    const fill = 0.62;
    const ly = bottom - h * fill;
    ctx.save();
    ellipse(ctx, cx, bottom + 6, w * 0.5, 7);
    ctx.fillStyle = darken(c.bgSurface, 0.5);
    ctx.fill();
    // Water, and the fizz head on it.
    const liq = o.juice ? mix(c.s2, c.bgSurface, 0.34) : mix(c.water, c.bgSurface, 0.5);
    rr(ctx, x0 + 5, ly, w - 10, bottom - ly - 4, 7);
    ctx.fillStyle = liq;
    ctx.fill();
    // The spoon of soda, sitting on the bottom.
    ctx.fillStyle = mix(c.label, c.bgSurface, 0.28);
    for (let i = 0; i < 9; i++) {
      const gx = x0 + 14 + ((i * 41) % (w - 30));
      const gy = bottom - 12 - ((i * 29) % 24);
      ctx.beginPath();
      ctx.arc(gx, gy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (o.wild && o.u > 0.01) {
      // A real violent fizz: more bubbles the higher u climbs, and a foam head.
      const n = 5 + Math.round(o.u * 6);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, o.u * 2.5);
      for (let i = 0; i < n; i++) {
        const u2 = ((t * (0.5 + o.u * 1.6) + i / n) % 1);
        const br = 5 + u2 * 8;
        const bx = x0 + 12 + ((i * 37) % (w - 24));
        const by = bottom - 6 - u2 * (bottom - ly - 10);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.label, 0.55);
        ctx.fill();
        ctx.strokeStyle = alpha(darken(liq, 0.3), 0.8);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      if (o.u > 0.5) {
        ctx.save();
        ctx.globalAlpha *= (o.u - 0.5) / 0.5;
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.arc(x0 + 9 + i * ((w - 18) / 8), ly - 4 + Math.sin(i * 1.7 + t * 3) * 3, 7, 0, Math.PI * 2);
          ctx.fillStyle = lighten(c.label, 0.6);
          ctx.fill();
          ctx.strokeStyle = alpha(darken(liq, 0.3), 0.8);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    } else {
      // Real soda in plain water: one slow bubble, then nothing at all.
      this._sadBubbles(ctx, c, t, cx, o.age, 3);
    }
    // Glass.
    ctx.beginPath();
    ctx.moveTo(x0, bottom - 6);
    ctx.lineTo(x0, top + 14);
    ctx.quadraticCurveTo(x0, top, cx - w * 0.16, top);
    ctx.lineTo(cx + w * 0.16, top);
    ctx.quadraticCurveTo(x1, top, x1, top + 14);
    ctx.lineTo(x1, bottom - 6);
    ctx.closePath();
    ctx.fillStyle = alpha(c.glass, 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0 + 12, bottom - 24);
    ctx.lineTo(x0 + 12, top + 40);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.7), 0.75);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    rr(ctx, x0 - 5, bottom - 10, w + 10, 11, 5);
    ctx.fillStyle = alpha(c.glass, 0.9);
    ctx.fill();
    ctx.restore();
  }

  _chips(ctx, c, t) {
    let px = 12;
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then try the glasses', px, CHIP_Y, { bg: c.accent, size: 16, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const age = this._t - this._tryAt;
    // Every result is marked against what really happens.
    const res = this.mode === 'on'
      ? [{ at: 1.2, text: 'real: one bubble', bg: c.bad },
        { at: 2.0, text: 'the model: fizz, not real', bg: c.bad },
        { at: 1.0, text: 'nimbu: a violent fizz', bg: c.good }]
      : [{ at: 1.2, text: 'real: one bubble', bg: c.good },
        { at: 2.0, text: 'nimbu: a violent fizz', bg: c.good }];
    for (let i = 0; i < res.length; i++) {
      const q = popAt(age, res[i].at);
      if (!q) continue;
      px += pill(ctx, c, res[i].text, px, CHIP_Y, { bg: res[i].bg, size: 14, align: 'left', ...q }).w + 8;
    }
    if (this.stage === S_RUN) return;
    const at = this._won;
    const q = popAt(at, 0.1);
    if (q) pill(ctx, c, 'made in the reaction', 320, 446, { bg: c.good, size: 16, ...q });
    const q2 = popAt(at, 0.8);
    if (q2) pill(ctx, c, 'the acid gives the hydrogen', 320, 488, { bg: c.accent, size: 16, ...q2 });
  }
}
