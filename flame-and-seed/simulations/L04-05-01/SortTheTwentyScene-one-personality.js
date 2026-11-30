/**
 * SortTheTwentyScene-one-personality - blk-l04-05-01-s05 (what-if). Kabir's
 * world, where all twenty side chains are oily. Turn the dial: the chains of
 * beads are squeezed out of the water at once, the milk is a layer of grease
 * on water, nothing comes out of the water and no paneer forms, because the
 * white was never dissolved. Previewed: nothing folds either, because folding
 * needs beads that differ. The real world is measured beside it, and the two
 * never agree.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the predict question; the dial is hidden so the learner commits first.
 *   1 run   - the dial. OFF: the real pot, the nimbu, paneer. ON: a grease layer
 *             on clear water, no curd, and a chain of one letter that cannot fold.
 *   2 nails - the twenty are the alphabet; one letter has no shape and no job. Dial live.
 *
 * Canvas: chains float up out of the water, the layer thickens, the fold preview
 * refuses to bend; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, rr, drawCard, drawWall, drawShelf, mix, darken, lighten, ellipse, alpha,
  drawBead, drawSideChain, clsOf, classInfo,
} from './AminoKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// Two pots side by side: Kabir's all-oily world on the left, the real one on the right.
const GLASS = { x: 44, y: 186, w: 250, h: 210 };
const REAL = { x: 386, y: 186, w: 250, h: 210 };

export class SortTheTwentySceneOnePersonality extends StoryScene {
  static CONTINUOUS = true;   // this is a what-if: the grease layer keeps rising, forever
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A world in which all twenty side chains are oily. With that dial on, the chains of beads are squeezed out ' +
    'of the water at once, like oil: the milk is a layer of grease floating on clear water, nothing comes out ' +
    'of the water, and squeezing in a nimbu makes no paneer, because the white was never dissolved to begin ' +
    'with. A chain written in one letter stays a straight rod and cannot fold. The twenty personalities are the ' +
    'alphabet: a chain written in one letter has no shape and no job.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'All side chains oily: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'All side chains oily: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._squeezeT = -1;
    this._oilT = 0;
  }

  lensRows() { return []; }

  enter() {
    this._oilT = 0;
    this._squeezeT = -1;
    if (this.stage !== S_SETUP) this._dialled = false;
  }

  isControlHidden() {
    return this.stage === S_SETUP;
  }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id !== 'off' && id !== 'on') return;
    this.mode = id;
    this._dialled = true;
    this._squeezeT = -1;
    this._oilT = 0;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const box = this.mode === 'on' ? GLASS : REAL;
    if (p.x > box.x && p.x < box.x + box.w && p.y > box.y && p.y < box.y + box.h) {
      if (this._squeezeT < 0) this._squeezeT = 0;
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    this._oilT = Math.min(1, this._oilT + d * 0.42);
    if (this._squeezeT >= 0) this._squeezeT = Math.min(1, this._squeezeT + d / 2.2);
  }

  // -- paint ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, 424);
    pill(ctx, c, this.mode === 'on' ? "Kabir's rule: every side chain oily" : 'the real twenty', W / 2, 40, {
      bg: this.mode === 'on' ? c.warning : c.accent, size: 15,
    });
    this._drawPot(ctx, c, GLASS, true, t);
    this._drawPot(ctx, c, REAL, false, t);
    if (this.stage === S_SETUP) {
      // the glasses recede while the learner is still making up their mind
      ctx.fillStyle = alpha(c.bgDeep, 0.62);
      ctx.fillRect(0, 0, W, H);
    }
    this._drawFoot(ctx, c, t);
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
  }

  /** A glass of milk. oily: every bead is hydrocarbon. */
  _drawPot(ctx, c, box, oily, t) {
    const k = this._oilT;
    // the glass the dial is not pointing at recedes
    const live = (oily && this.mode === 'on') || (!oily && this.mode === 'off');
    ctx.save();
    if (!live) ctx.globalAlpha *= 0.45;
    // the glass
    rr(ctx, box.x, box.y + 6, box.w, box.h, 14);
    ctx.fillStyle = darken(c.glass, 0.4);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.26);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    // the liquid: milk is a pale cream, and the oily world is a flat grey-blue
    const lx = box.x + 12, ly = box.y + 14, lw = box.w - 24, lh = box.h - 28;
    rr(ctx, lx, ly, lw, lh, 10);
    ctx.fillStyle = oily
      ? mix(c.bgSurface, c.glass, 0.3)
      : lighten(mix(c.bgSurface, c.broth, 0.5), 0.28);
    ctx.fill();
    rr(ctx, lx + 5, ly + 5, lw - 10, 8, 4);
    ctx.fillStyle = lighten(oily ? c.glass : c.broth, 0.3);
    ctx.fill();
    // the grease layer on top, in the all-oily world only
    if (oily) {
      const gh = lh * 0.42 * k;
      ctx.save();
      rr(ctx, lx, ly, lw, lh, 10);
      ctx.clip();
      ctx.fillStyle = mix(c.s2, c.bgSurface, 0.2);
      ctx.fillRect(lx, ly, lw, gh);
      ctx.fillStyle = lighten(c.s2, 0.35);
      ctx.fillRect(lx, ly + gh - 4, lw, 4);
      ctx.restore();
    }
    // the chains: they ride up into the layer when the world is all-oily
    const codes = oily
      ? ['A', 'V', 'L', 'I', 'F', 'P', 'W', 'M']
      : ['A', 'S', 'K', 'D', 'C', 'L', 'G', 'R'];
    codes.forEach((code, i) => {
      const cx = box.x + 34 + (i % 4) * 60;
      const rest = box.y + 104 + Math.floor(i / 4) * 48;
      const up = box.y + 44 + Math.floor(i / 4) * 18;
      const bob = Math.sin(t * 1.8 + i * 0.9) * 2.4;
      const y = rest + (up - rest) * k + bob;
      const sunk = !oily && this._squeezeT > 0.35 ? 0.72 : 1;
      ctx.save();
      ctx.globalAlpha = sunk;
      drawBead(ctx, c, cx, y, 14, {
        t, ph: i, flap: 1, bob: false, face: oily && k > 0.4 ? 'squint' : 'happy',
        charge: 0, col: oily ? c.s2 : c[classInfo(clsOf(code)).col],
      });
      drawSideChain(ctx, c, cx, y + 32, 16, code, { t });
      ctx.restore();
    });
    // paneer, only in the real world after the squeeze
    if (!oily && this._squeezeT > 0.45) {
      const g = Math.min(1, (this._squeezeT - 0.45) / 0.45);
      const bw = 96 * outBackLocal(g), bh = 58 * outBackLocal(g);
      const bx = box.x + box.w / 2 - bw / 2, by = box.y + box.h - 36 - bh;
      rr(ctx, bx, by + 5, bw, bh, 8);
      ctx.fillStyle = darken(c.broth, 0.32);
      ctx.fill();
      rr(ctx, bx, by, bw, bh, 8);
      ctx.fillStyle = c.broth;
      ctx.fill();
      ellipse(ctx, bx + bw * 0.3, by + bh * 0.26, bw * 0.18, bh * 0.1, -0.4);
      ctx.fillStyle = lighten(c.broth, 0.5);
      ctx.fill();
      const ink = darken(c.broth, 0.55);
      for (const s of [-1, 1]) {
        ellipse(ctx, bx + bw * 0.5 + s * bw * 0.15, by + bh * 0.45, 3.5, 4.5);
        ctx.fillStyle = ink;
        ctx.fill();
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(bx + bw * 0.5, by + bh * 0.6, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    // the rim label
    if (this.stage !== S_SETUP) {
      pill(ctx, c, oily ? 'a layer of grease' : this._squeezeT > 0.45 ? 'paneer' : 'milk', box.x + box.w / 2, box.y - 16, {
        bg: oily ? c.s2 : this._squeezeT > 0.45 ? c.broth : c.labelMuted,
        size: 15, ink: c.bgDeep,
      });
    }
    ctx.restore();
  }

  _drawFoot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      // the predict question; the dial is hidden until the learner has committed
      drawCard(ctx, c, 150, 118, 380, 300);
      pill(ctx, c, "Kabir's all-oily milk", W / 2, 152, { bg: c.warning, size: 15 });
      // a puddle of grease, not a milk glass
      rr(ctx, 200, 200, 280, 96, 16);
      ctx.fillStyle = darken(c.s2, 0.3);
      ctx.fill();
      rr(ctx, 200, 194, 280, 96, 16);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ellipse(ctx, 300, 224, 46, 16, 0);
      ctx.fillStyle = lighten(c.s2, 0.4);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        drawBead(ctx, c, 234 + i * 54, 190, 12, { t, ph: i, flap: 1, bob: false, col: c.s2, face: 'squint' });
      }
      pill(ctx, c, 'a puddle of grease, not milk', W / 2, 328, { bg: c.s2, size: 15 });
      const p = popAt(this.age, 0.5);
      pill(ctx, c, 'predict: what happens to the white?', W / 2, 372, {
        bg: c.warning, size: 15, scale: p ? p.scale : 1 + 0.05 * Math.sin(t * 4), ...(p ? { alpha: p.alpha } : {}),
      });
      return;
    }
    // setup, run and nails share the foot: the dial hint, then what each world shows
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', W / 2, 462, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (this.mode === 'on') {
      pill(ctx, c, 'nothing comes out of the water', GLASS.x + GLASS.w / 2, 460, { bg: c.bad, size: 15 });
      pill(ctx, c, 'no paneer: it never dissolved', REAL.x + REAL.w / 2, 492, {
        bg: c.bgSurface, size: 14, ink: c.label,
      });
      return;
    }
    pill(ctx, c, 'the real measurement: paneer', W / 2, 460, { bg: c.good, size: 15 });
    pill(ctx, c, this._squeezeT < 0 ? 'tap the milk: squeeze in a nimbu' : 'squeezed in', REAL.x + REAL.w / 2, 492, {
      bg: this._squeezeT < 0 ? c.accent : c.raised, size: 15,
      ink: this._squeezeT < 0 ? c.bgDeep : c.labelMuted, scale: this._squeezeT < 0 ? 1 + 0.04 * Math.sin(t * 4) : 1,
    });
  }

  /** Nails: the twenty are the alphabet. A chain written in one letter is a
   *  straight rod with no job; a chain of many letters bends into a shape. */
  _drawNails(ctx, c, t) {
    const on = this.mode === 'on';
    const y0 = 100, x0 = 176, x1 = 504, n = 9;
    const codes = on ? ['V', 'V', 'V', 'V', 'V', 'V', 'V', 'V', 'V']
      : ['A', 'S', 'K', 'D', 'L', 'C', 'T', 'W', 'E'];
    ctx.save();
    ctx.strokeStyle = alpha(on ? c.s2 : c.s3, 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const px = x0 + (x1 - x0) * u;
      const py = y0 + (on ? 0 : Math.sin(u * Math.PI * 2.2) * 22);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const px = x0 + (x1 - x0) * u;
      const py = y0 + (on ? 0 : Math.sin(u * Math.PI * 2.2) * 22);
      drawBead(ctx, c, px, py, 13, {
        t, ph: i, flap: 1, bob: false, face: on ? 'squint' : 'happy',
        col: on ? c.s2 : c[classInfo(clsOf(codes[i])).col],
      });
    }
    ctx.restore();
    if (on) {
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1 + 34, y0 - 12);
      ctx.lineTo(x1 + 58, y0 + 12);
      ctx.moveTo(x1 + 58, y0 - 12);
      ctx.lineTo(x1 + 34, y0 + 12);
      ctx.stroke();
      pill(ctx, c, 'one letter: it will not fold', (x0 + x1) / 2, y0 + 38, { bg: c.bad, size: 15 });
    } else {
      pill(ctx, c, 'many letters: it takes a shape', (x0 + x1) / 2, y0 + 38, { bg: c.good, size: 15 });
    }
    pill(ctx, c, 'the twenty are the alphabet', W / 2, 66, { bg: c.accent, size: 15 });
  }
}

function outBackLocal(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, xv = u - 1;
  return 1 + (s + 1) * xv * xv * xv + s * xv * xv;
}
