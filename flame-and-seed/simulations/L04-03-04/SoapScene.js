/**
 * SoapScene - blk-l04-03-04-s02 (observe). A cut-away pan of water on the
 * kitchen counter, with a magnifier over it. The learner pours in a soap, adds
 * a drop of grease, stirs, and then swaps the soap for Kabir's two-oily and
 * two-watery ones and does it again.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens card - soap and water are drawn a hundred million times over; the
 *                 micelle's cross-section is real, its perfect roundness is not.
 *   1 Real soap - add the soap: the tails find each other, the heads ring the
 *                 outside, and the micelle shows up in the cut-away.
 *   2 Add grease- drop in the grease and stir. The tails burrow into it, the
 *                 drop gets a watery coat, and the water carries it off.
 *   3 Two oily - swap the soap. No water end anywhere, so the tank pushes every
 *                 molecule out of it and they float as a scum on the surface.
 *   4 Two watery- swap again. Two water ends and no tail, so the grease is not
 *                 touched at all.
 *
 * Canvas: the tank, the gathering micelle, the drifting water and the stir are
 * all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, leader, drawWall, mix, lighten, alpha } from '../shared/StoryKit.js';
import {
  COUNTER_Y, SOAPS, SOAP_ORDER, VERDICT, SoapRig, drawCounter, drawCutaway,
  drawBottle, drawJar, drawSpoon, drawRecord, greaseCol, tick, cross,
} from './SoapKit.js';

const S_LENS = 0, S_REAL = 1, S_GREASE = 2, S_OILY = 3, S_WATERY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_REAL, dwellMs: null }],
  [{ idx: S_GREASE, dwellMs: null }],
  [{ idx: S_OILY, dwellMs: null }],
  [{ idx: S_WATERY, dwellMs: null }],
];

const TANK = { x0: 34, y0: 120, x1: 352, y1: COUNTER_Y, surf: 150 };
const CUT = { x: 516, y: 166, r: 96 };
const CUT_K = 2.15;                // the cut-away's magnification, once there is a ball to look at
const CUT_K_WIDE = 1.5;            // and further out when there is nothing to magnify
const BOTTLE_X = 424, JAR_X = 520, SPOON_X = 616;
const CHIP_Y = 418;
const REC = { x: 24, y: 444, w: 632, h: 62 };
const RESULT_BG = { micelle: 'good', carried: 'good', scum: 'bad', bigger: 'bad', untouched: 'bad' };

export class SoapScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - a pour, a stir, a carry
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A magnified pan of water with soap molecules in it. Add real soap and the oily tails pull together into a ' +
    'ball with the charged heads facing the water: that is a micelle. Add a drop of grease and stir, and the tails ' +
    'burrow into it, giving the drop a watery coat that the water carries off. Swap in the two-oily soap, which ' +
    'has no water end at all, and the tank pushes every molecule out so they float as scum and the grease only ' +
    'grows. Swap in the two-watery soap, which has no oily tail, and the grease is left untouched.';

  static CONTROLS = [
    { type: 'button', id: 'soap', label: 'Add the soap' },
    { type: 'button', id: 'grease', label: 'Add the grease' },
    { type: 'button', id: 'stir', label: 'Stir' },
    { type: 'button', id: 'real', label: 'Real soap', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'oily', label: 'Two oily ends', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'watery', label: 'Two watery ends', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new SoapRig(TANK, { seed: 404 });
    this._tried = { real: null, oily: null, watery: null };
    this._cheered = false;
    this.mode = 'real';
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._tried = { real: null, oily: null, watery: null };
    this._cheered = false;
    if (stage === S_GREASE) {
      this.mode = 'real';
      this._rig.place('real', false);        // the learner walks in on a finished micelle
    } else if (stage === S_WATERY) {
      this.mode = 'watery';
      this._rig.fill('watery', true);        // the grease is already floating there
    } else {
      this.mode = stage === S_OILY ? 'oily' : 'real';
      this._rig.fill(this.mode, false);
    }
    this.requestUiUpdate?.();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.glass, 0.25); g.fill();
          g.strokeStyle = c.glass; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.moveTo(x + 10, y + 10); g.lineTo(x + 19, y + 19);
          g.strokeStyle = c.glass; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
        },
        text: '100 million times too big',
        sub: 'soap, water and grease alike',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 3, y, 10, 0, Math.PI * 2);
          g.fillStyle = greaseCol(c); g.fill();
          g.beginPath(); g.arc(x + 6, y + 4, 8, 0, Math.PI * 2);
          g.fillStyle = lighten(greaseCol(c), 0.3); g.fill();
        },
        text: 'the grease is one blob of fat',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            g.beginPath(); g.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 2.4, 0, Math.PI * 2);
            g.fillStyle = c.water; g.fill();
          }
        },
        text: 'the water is the Crowd again',
        sub: 'the same dots as Book II',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            g.beginPath();
            g.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
            g.lineTo(x, y);
            g.strokeStyle = i % 2 ? lighten(c.s1, 0.2) : c.waste; g.lineWidth = 2.5; g.lineCap = 'round';
            g.stroke();
          }
        },
        text: 'the cross-section is real',
        sub: 'its perfect roundness is not',
      },
    ];
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'soap') return this._rig.soapIn || this._rig.phase === 'carried';
    if (id === 'grease') return this._rig.greaseIn || this._rig.phase === 'carried';
    if (id === 'stir') return !this._rig.soapIn || !this._rig.greaseIn || this._rig.phase === 'carried';
    return false;
  }

  isControlDisabled() { return this._rig.busy || !this._rig.rest; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'soap') this._rig.addSoap();
    else if (id === 'grease') this._rig.addGrease();
    else if (id === 'stir') this._rig.stir();
    else this._swap(id);
    this.requestUiUpdate?.();
  }

  _swap(id) {
    this.mode = id;
    const grease = this.stage === S_WATERY;
    if (id === 'real' && this.stage === S_GREASE) this._rig.place('real', false);
    else this._rig.fill(id, grease);
    this.requestUiUpdate?.();
  }

  // -- Pointer ---------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this.isControlDisabled()) return;
    if (p.x > BOTTLE_X - 30 && p.x < BOTTLE_X + 30 && p.y > 320 && p.y < 400) this._rig.addSoap();
    else if (p.x > JAR_X - 32 && p.x < JAR_X + 32 && p.y > 330 && p.y < 400) this._rig.addGrease();
    else if (p.x > SPOON_X - 34 && p.x < SPOON_X + 34 && p.y > 356 && p.y < 400) this._rig.stir();
    else return;
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------

  update(d) {
    this._rig.step(d);
    const res = this._rig.result;
    if (res && this._tried[this.mode]?.word !== VERDICT[res]) {
      this._tried[this.mode] = { word: VERDICT[res], bg: this.colors[RESULT_BG[res]] };
      this.requestUiUpdate?.();
    }
    if (!this._cheered && SOAP_ORDER.every((k) => this._tried[k])) {
      this._cheered = true;
      this.celebrate(CUT.x, CUT.y, 30);
    }
  }

  busy() { return this._rig.busy || !this._rig.rest; }

  // -- Draw --------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCounter(ctx, c);
    this._rig.draw(ctx, c, t);
    this._cutaway(ctx, c, t);
    if (this.stage === S_LENS) return;      // the card covers the rest
    this._props(ctx, c, t);
    this._chips(ctx, c, t);
    pill(ctx, c, `soap: ${SOAPS[this.mode].label}`, 16, 30, { bg: c.accent, size: 15, align: 'left' });
    drawRecord(ctx, c, REC.x, REC.y, REC.w, this._tried);
  }

  _cutaway(ctx, c, t) {
    const f = this._rig.focus();
    const ball = ['micelle', 'carried', 'scum', 'bigger'].includes(this._rig.result);
    drawCutaway(ctx, c, CUT, { ...this._rig.view(), cx: f.x, cy: f.y, k: ball ? CUT_K : CUT_K_WIDE, t });
    pill(ctx, c, 'cut-away', CUT.x - CUT.r + 34, CUT.y - CUT.r + 8, { bg: c.glass, size: 14, ink: c.bgDeep });
  }

  _props(ctx, c, t) {
    const poured = this._rig.soapIn;
    const used = this._rig.greaseIn;
    drawBottle(ctx, c, BOTTLE_X, COUNTER_Y, 1, {
      face: true,
      mood: poured ? 'happy' : 'ok',
      tilt: this._rig.pourT >= 0 ? Math.sin(this._rig.pourT * 9) * 5 : 0,
    });
    drawJar(ctx, c, JAR_X, COUNTER_Y, 1, { face: true, alpha: used ? 0.55 : 1 });
    drawSpoon(ctx, c, SPOON_X, COUNTER_Y, 1, { alpha: this._rig.stirT > 0 ? 1 : 0.9 });
    pill(ctx, c, 'soap', BOTTLE_X, CHIP_Y, { bg: poured ? c.labelMuted : c.s1, size: 14 });
    pill(ctx, c, 'grease', JAR_X, CHIP_Y, { bg: used ? c.labelMuted : c.s2, size: 14 });
    pill(ctx, c, 'stir', SPOON_X, CHIP_Y, { bg: this._rig.stirT > 0 ? c.warning : c.s3, size: 14 });
  }

  /** The cut-away's caption, then the one chip that says what to do next. */
  _chips(ctx, c, t) {
    const rig = this._rig;
    let cap = 'plain water';
    let capBg = c.labelMuted;
    if (rig.result === 'carried') { cap = 'the water carried it'; capBg = c.good; }
    else if (rig.core) { cap = 'oily core, heads outside'; capBg = c.good; }
    else if (rig.result === 'scum') { cap = 'a scum on the surface'; capBg = c.bad; }
    else if (rig.result === 'bigger') { cap = 'the soap joined it'; capBg = c.bad; }
    else if (rig.result === 'untouched') { cap = 'the grease, untouched'; capBg = c.bad; }
    else if (rig.kind === 'oily' && rig.soapIn) { cap = 'pushed out of the water'; capBg = c.warning; }
    else if (rig.grease.on) { cap = 'a drop of grease'; capBg = c.s2; }
    else if (rig.soapIn) { cap = 'soap in the water'; capBg = c.s1; }
    pill(ctx, c, cap, CUT.x, 284, { bg: capBg, size: 15 });

    // one chip, one job: what to do next, or what happened
    let text = null, bg = c.accent, target = null, mark = 0;
    if (rig.result) {
      mark = RESULT_BG[rig.result] === 'good' ? 1 : -1;
      text = VERDICT[rig.result];
      bg = mark > 0 ? c.good : c.bad;
    } else if (!rig.soapIn) {
      text = 'tap the bottle: add the soap';
      target = { x: BOTTLE_X, y: 356 };
    } else if (!rig.greaseIn) {
      text = 'now the grease';
      target = { x: JAR_X, y: 360 };
    } else if (rig.stirT <= 0) {
      text = 'stir it';
      target = { x: SPOON_X, y: 376 };
    } else {
      text = 'watch the tails';
      bg = c.warning;
    }
    if (text) {
      const pulse = target ? 1 + 0.05 * Math.sin(t * 5) : 1;
      const p = pill(ctx, c, text, CUT.x, 314, { bg, size: 15, scale: pulse });
      if (mark) (mark > 0 ? tick : cross)(ctx, p.x0 - 16, 314, 8, bg);
      if (target) leader(ctx, CUT.x - 40, 330, target.x, target.y - 6, alpha(c.accent, 0.75), 0.9);
    }
    // the name of the big picture, over the pan itself
    pill(ctx, c, 'a pan of plain water', TANK.x0 + 159, 100, { bg: c.labelMuted, size: 14 });
  }
}
