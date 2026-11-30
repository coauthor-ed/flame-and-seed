/**
 * ElectronSeaScene-labelled - blk-l02-01-04-s03 (explain). One wide close-up
 * of a slice of copper carries all eight paragraphs: the loose electron, the
 * sea, the metallic bond, the row that slides, the sea that drifts, the heat
 * that gets in its way, the one-property punchline, and the dial that joins
 * steal, share and pool.
 *
 * Beats (the slide's eight paragraphs, splitSteps() counts 8):
 *   0 Loose   - Cu has 29 electrons: 28 in inner shells, 1 drifting one.
 *   1 Bond    - the pull between the ions and the sea is a metallic bond; no
 *               ion is bonded to one neighbour.
 *   2 Dent    - slide a row of ions along: the same sea, so it dents.
 *   3 Conduct - a push makes the whole sea drift one way: that is the current.
 *   4 Heat    - hot ions jiggle in the way, so a hot wire carries less; salt
 *               water does the opposite.
 *   5 Nails   - ions slide and electrons flow: metals bend and conduct.
 *   6 Dial    - all three grips on one dial: the difference in pull.
 *   7 Three   - steal, share and pool, and what each one makes.
 *
 * Canvas: the sea drifts and the rows slip; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, font, alpha, mix, darken, rr, leader, drawWall,
} from '../shared/StoryKit.js';
import {
  Sea, TEMPS, GRIPS, I_ROOM, current, resistance, drawSea, drawZoomPanel, drawCuBar,
  drawHammer, drawLed, drawBar, drawGripCard, drawGripDial,
} from './SeaKit.js';

const S_LOOSE = 0, S_BOND = 1, S_DENT = 2, S_CONDUCT = 3, S_HEAT = 4,
  S_NAILS = 5, S_DIAL = 6, S_THREE = 7;
const BEAT_STEP_MAP = [
  [{ idx: S_LOOSE, dwellMs: null }],
  [{ idx: S_BOND, dwellMs: null }],
  [{ idx: S_DENT, dwellMs: null }],
  [{ idx: S_CONDUCT, dwellMs: null }],
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
  [{ idx: S_DIAL, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
];

const SLICE = { x: 24, y: 44, w: 632, h: 252 };
const SEA_BOX = { x0: 44, y0: 76, x1: 636, y1: 282 };
const HEAD = ['inside one copper bar', 'the whole sea holds', 'the hammer cannot break it', 'the sea drifts one way',
  'hot: less current', 'ions slide, electrons flow', 'difference in pull', 'steal, share, pool'];
const DIAL = { x: 170, y: 400, r: 48 };
/** Salt water carries about 1.2 % more current per degree above 25 C. */
const SALT_ALPHA = 0.012;
const saltFactor = (tempC) => 1 + SALT_ALPHA * (tempC - 25);

export class ElectronSeaSceneLabelled extends StoryScene {
  static CONTINUOUS = true;   // the sea never stops drifting, in every beat
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;    // the learner taps the dial's sectors
  static ARIA_LABEL =
    'A close-up of a slice of copper: positive copper ions in a drifting sea of loose electrons. One loose ' +
    'electron per atom makes a metallic bond, so no ion is bonded to one neighbour and a row of ions can slide ' +
    'along while the bar only dents. A push makes the whole sea drift one way, and that drift is the current. ' +
    'Heat makes the ions jiggle in the way, so a hot wire carries less current, the opposite of salt water. A ' +
    'dial on the difference in pull sorts every solid into steal, share or pool.';

  static CONTROLS = [
    { type: 'button', id: 'blow', label: 'Slide a row' },
    { type: 'button', id: 'push', label: 'Push the current' },
    { type: 'select', id: 'heat', label: 'Heat:', options: [
      { value: 'cool', label: 'cool, 25 \u00b0C' }, { value: 'warm', label: 'warm, 100 \u00b0C' },
      { value: 'hot', label: 'hot, 250 \u00b0C' },
    ] },
    { type: 'select', id: 'grip', label: 'Grip:', options: [
      { value: 'steal', label: 'steal' }, { value: 'share', label: 'share' }, { value: 'pool', label: 'pool' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._heat = 'warm';
    this._grip = 'pool';
    this._push = 0;
    this._pushTo = 0;
    this._seq = null;
    this._dents = [];
    this._found = -1;
    this._didBlow = false;
    this._didPush = false;
    this._ang = -Math.PI / 2;
    this._angTo = -Math.PI / 2;
    this._sea = null;
    this._pool = null;
  }

  enter(stage) {
    this._heat = stage === S_HEAT ? 'warm' : 'cool';
    this._grip = stage === S_DIAL ? 'pool' : this._grip;
    this._seq = null;
    this._dents = [];
    this._found = -1;
    this._push = this._pushTo = stage >= S_CONDUCT && stage <= S_NAILS ? 1 : 0;
    this._sea = new Sea({ cols: 8, rows: 3, sx: 72, sy: 64, seed: 5, box: SEA_BOX });
    this._pool = new Sea({ cols: 5, rows: 3, sx: 40, sy: 30, seed: 9 });
    this._angTo = -Math.PI / 2 + GRIPS.indexOf(this._grip) * ((Math.PI * 2) / 3);
    this._ang = this._angTo;
    if (stage === S_NAILS) this._recap();
    // The bar re-reads getControlValue after every beat, so a select the scene
    // has just reset cannot keep showing what the learner picked last time.
    this.requestUiUpdate?.();
  }

  /** The punchline beat: replay the two halves, then pop the chips. */
  _recap() {
    if (this._didBlow && this._didPush) {
      this._found = 0;
      this._push = this._pushTo = 1;
      this.celebrate(340, 400, 30);
      return;
    }
    this._seq = { t: 0, row: 0 };
  }

  get _tempC() { return TEMPS[this._heat]; }
  get _jig() { return (this._tempC - 25) / 225; }

  isControlHidden(id) {
    if (id === 'blow') return this.stage < S_DENT;
    if (id === 'push') return this.stage < S_CONDUCT || this.stage > S_NAILS;
    if (id === 'heat') return this.stage !== S_HEAT;
    if (id === 'grip') return this.stage < S_DIAL;
    return true;
  }
  isControlDisabled(id) { return id === 'blow' && this._seq != null; }
  getControlValue(id) {
    if (id === 'heat') return this._heat;
    if (id === 'grip') return this._grip;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'blow') this._slide();
    else if (id === 'push') {
      this._pushTo = this._push > 0.5 ? 0 : 1;
      if (this._pushTo) this._didPush = true;
    } else if (id === 'heat') this._heat = value;
    else if (id === 'grip' && GRIPS.includes(value)) this._grip = value;
    this._angTo = -Math.PI / 2 + GRIPS.indexOf(this._grip) * ((Math.PI * 2) / 3);
    this.requestUiUpdate?.();
  }

  /** Slide one row at a time, 0.22 s apart, denting the mini bar as it goes. */
  _slide() {
    if (this._seq) return;
    this._seq = { t: 0, row: 0 };
    this._didBlow = true;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_DIAL) return;
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) > DIAL.r + 30) return;
    const a = Math.atan2(p.y - DIAL.y, p.x - DIAL.x);
    let best = 0, bd = 9;
    GRIPS.forEach((g, i) => {
      const ga = -Math.PI / 2 + i * ((Math.PI * 2) / 3);
      const dd = Math.abs(((a - ga + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (dd < bd) { bd = dd; best = i; }
    });
    this.onControlChange('grip', GRIPS[best]);
  }

  update(d) {
    this._sea.advance(d);
    this._push += (this._pushTo - this._push) * Math.min(1, d * 4);
    this._sea.push = this._push;
    // The sea drifts as fast as the current runs, so the hot ions really do get
    // in its way: the drift slows by exactly the factor the current falls by.
    this._sea.drag = 1 / resistance(this._tempC, 0);
    this._sea.jig = this._jig;
    this._ang += (this._angTo - this._ang) * Math.min(1, d * 8);
    for (const dnt of this._dents) if (dnt.k < 1) dnt.k = Math.min(1, dnt.k + d / 0.3);
    if (this._seq) this._runSeq(d);
    if (this._found >= 0) this._found += d;
  }

  _runSeq(d) {
    const s = this._seq;
    s.t += d;
    const n = this._sea.rows;
    if (this.stage === S_NAILS) {
      if (s.row < n && s.t >= 0.4 + s.row * 0.24) { this._sea.slip(s.row * 3); s.row += 1; }
      if (s.row >= n && s.t >= 0.5 + n * 0.24) {
        this._push = this._pushTo = 1;
        this._found = 0;
        this._seq = null;
        this.celebrate(340, 400, 30);
      }
    } else if (this.stage === S_DENT) {
      if (s.row < n && s.t >= s.row * 0.22) {
        this._sea.slip(s.row * 2);
        this._dents.push({ x: 214 + s.row * 34, k: 0.6 });
        s.row += 1;
      } else if (s.row >= n) this._seq = null;
    } else this._seq = null;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawZoomPanel(ctx, c, SLICE.x, SLICE.y, SLICE.w, SLICE.h);
    const q = popAt(this.age, 0.15);
    if (q) pill(ctx, c, HEAD[this.stage], 340, 28, { bg: c.accent, size: 15, ...q });
    this._drawSlice(ctx, c, t);
    this._bottom(ctx, c, t);
  }

  _drawSlice(ctx, c, t) {
    const o = {
      ionR: 20, elR: 5.5, streak: this._push > 0.05,
      mood: this.stage === S_NAILS ? 'happy' : this._jig > 0.5 ? 'worried' : 'calm',
    };
    drawSea(ctx, c, this._sea, t, o);
    if (this.stage === S_BOND) this._drawBondWeb(ctx, c);
    if (this.stage === S_LOOSE) this._drawLooseTags(ctx, c);
    if (this.stage >= S_CONDUCT && this._push > 0.05) this._drawDrift(ctx, c, t);
    if (this.stage === S_DENT && this._dents.length) this._drawSlip(ctx, c);
  }

  /** The one loose electron of one atom, and the 28 that stay inside. */
  _drawLooseTags(ctx, c) {
    const a = pill(ctx, c, '1 loose', 96, SLICE.y + SLICE.h - 16, { bg: c.s1, size: 14 });
    let near = this._sea.el[0], bd = 1e9;
    for (const e of this._sea.el) {
      const dd = (e.x - a.x0) ** 2 + (e.y - a.y0 - a.h) ** 2;
      if (dd < bd) { bd = dd; near = e; }
    }
    leader(ctx, a.x0 + a.w / 2, a.y0, near.x, near.y, c.s1, 0.9);
    const b = pill(ctx, c, '28 inside', 636, SLICE.y + 20, { bg: c.s8, size: 14, align: 'right' });
    let host = this._sea.ion[0], hd = 1e9;
    for (const q of this._sea.ion) {
      const p = this._sea.ionPos(q);
      const dd = (p.x - b.x0) ** 2 + (p.y - b.y0 - b.h / 2) ** 2;
      if (dd < hd) { hd = dd; host = q; }
    }
    const hp = this._sea.ionPos(host);
    leader(ctx, b.x0, b.y0 + b.h / 2, hp.x, hp.y, c.s8, 0.9);
  }

  /** Every sea electron near one ion, and no line at all to a neighbouring ion. */
  _drawBondWeb(ctx, c) {
    const host = this._sea.ion[11];
    const p = this._sea.ionPos(host);
    const near = this._sea.el
      .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.y - p.y) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 7);
    ctx.save();
    ctx.strokeStyle = alpha(c.s1, 0.75);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (const n of near) {
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(n.e.x, n.e.y);
    }
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'pulled by all of them', p.x, p.y - 34, { bg: c.s1, size: 14 });
  }

  _drawDrift(ctx, c, t) {
    ctx.save();
    ctx.strokeStyle = mix(c.s1, c.label, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 5; i++) {
      const x = 74 + i * 86;
      const y = SLICE.y + 20;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 7);
      ctx.lineTo(x + 2, y);
      ctx.lineTo(x - 9, y + 7);
      ctx.stroke();
    }
    ctx.restore();
    pill(ctx, c, "a battery's push", 636, SLICE.y + 20, { bg: c.s1, size: 14, align: 'right' });
  }

  _drawSlip(ctx, c) {
    const row = Math.min(this._dents.length - 1, this._sea.rows - 1);
    const mid = this._sea.ionPos(this._sea.ion[row * this._sea.cols + 3]);
    const y = mid.y + 30;
    ctx.save();
    ctx.strokeStyle = c.s8;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mid.x - 96, y);
    ctx.quadraticCurveTo(mid.x, y + 16, mid.x + 96, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mid.x + 96, y);
    ctx.lineTo(mid.x + 84, y - 7);
    ctx.moveTo(mid.x + 96, y);
    ctx.lineTo(mid.x + 83, y + 5);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'this way', mid.x + 130, y, { bg: c.s8, size: 14 });
  }

  // -- The lower half: one picture per paragraph ---------------------------------

  _bottom(ctx, c, t) {
    if (this.stage === S_LOOSE) this._beatLoose(ctx, c, t);
    else if (this.stage === S_BOND) this._beatBond(ctx, c, t);
    else if (this.stage === S_DENT) this._beatDent(ctx, c, t);
    else if (this.stage === S_CONDUCT) this._beatConduct(ctx, c, t);
    else if (this.stage === S_HEAT) this._beatHeat(ctx, c, t);
    else if (this.stage === S_NAILS) this._beatNails(ctx, c, t);
    else if (this.stage === S_DIAL) this._beatDial(ctx, c, t);
    else this._beatThree(ctx, c, t);
  }

  _beatLoose(ctx, c, t) {
    let x = 96;
    for (const [label, bg] of [
      ['Cu: 29 electrons', c.s8], ['28 in inner shells', c.labelMuted], ['1 loose electron', c.s1],
    ]) x += pill(ctx, c, label, x, 336, { bg, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, 'positive Cu ions sit in a lattice', 340, 398, { bg: c.accent, size: 15 });
    pill(ctx, c, 'sitting in a shared sea of loose electrons', 340, 444, { bg: c.s1, size: 15 });
    rr(ctx, 40, 466, 600, 44, 12);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.24);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const x = 78 + i * 76;
      const y = 488 + Math.sin(t * 1.6 + i) * 2;
      ctx.beginPath();
      ctx.arc(x, y + 2, 9, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s8, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = c.s8;
      ctx.fill();
      if (i < 7) {
        for (let k = 0; k < 3; k++) {
          const u = (t * 0.25 + k / 3 + i / 7) % 1;
          ctx.beginPath();
          ctx.arc(x + 14 + u * 48, y - 11 + Math.sin(t * 2 + k + i) * 4, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = c.s1;
          ctx.fill();
        }
      }
    }
  }

  _beatBond(ctx, c) {
    const p = popAt(this.age, 0.2);
    if (!p) return;
    pill(ctx, c, 'metallic bond', 340, 340, { bg: c.warning, size: 15, ...p });
    pill(ctx, c, 'no ion is bonded to one neighbour', 340, 392, { bg: c.labelMuted, size: 15, ...p });
    pill(ctx, c, 'the whole lump is held by the whole sea', 340, 442, { bg: c.s1, size: 15, ...p });
    pill(ctx, c, 'held by all of it, at once', 340, 492, { bg: c.accent, size: 15, ...p });
  }

  _beatDent(ctx, c, t) {
    const p = popAt(this.age, 0.2);
    if (p) pill(ctx, c, 'slide a row of ions along', 340, 316, { bg: c.s8, size: 15, ...p });
    drawCuBar(ctx, c, { box: { x: 176, y: 386, w: 328, h: 42 }, dents: this._dents, hot: 0 });
    const sw = this._seq ? Math.max(0, 1 - ((this._seq.t % 0.22) / 0.22)) : 0;
    drawHammer(ctx, c, 340, 380 - sw * 26, -0.4 * sw, t, 32);
    ctx.save();
    ctx.strokeStyle = c.s8;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(210, 452);
    ctx.lineTo(470, 452);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(470, 452);
    ctx.lineTo(457, 445);
    ctx.moveTo(470, 452);
    ctx.lineTo(456, 456);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'still the same sea', 220, 494, { bg: c.s1, size: 15 });
    pill(ctx, c, 'so it dents', 460, 494, { bg: c.warning, size: 15 });
  }

  _beatConduct(ctx, c, t) {
    const p = popAt(this.age, 0.2);
    rr(ctx, 56, 350, 480, 76, 12);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.24);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    const B = { x: 68, y: 364, w: 40, h: 48 };
    rr(ctx, B.x, B.y + 4, B.w, B.h, 6);
    ctx.fillStyle = darken(c.s8, 0.4);
    ctx.fill();
    rr(ctx, B.x, B.y, B.w, B.h, 6);
    ctx.fillStyle = mix(c.s8, c.waste, 0.3);
    ctx.fill();
    ctx.strokeStyle = darken(c.s8, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = darken(c.s8, 0.6);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(B.x + 12, B.y + 35);
    ctx.lineTo(B.x + 28, B.y + 35);
    ctx.moveTo(B.x + 20, B.y + 27);
    ctx.lineTo(B.x + 20, B.y + 43);
    ctx.moveTo(B.x + 12, B.y + 13);
    ctx.lineTo(B.x + 28, B.y + 13);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(534, 388);
    ctx.lineTo(570, 388);
    ctx.stroke();
    ctx.restore();
    drawLed(ctx, c, 594, 400, 26, Math.min(1, current(this._push, 25, 0) / I_ROOM), t);
    ctx.save();
    ctx.strokeStyle = mix(c.s1, c.label, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 8; i++) {
      const x = 124 + ((t * 0.45 + i / 8) % 1) * 380;
      ctx.beginPath();
      ctx.moveTo(x - 9, 382);
      ctx.lineTo(x + 2, 388);
      ctx.lineTo(x - 9, 394);
      ctx.stroke();
    }
    ctx.restore();
    if (p) pill(ctx, c, 'the sea drifts one way', 340, 458, { bg: c.s1, size: 15, ...p });
    if (p) pill(ctx, c, 'that drift is the current', 340, 502, { bg: c.good, size: 15, ...p });
  }

  _beatHeat(ctx, c, t) {
    const p = popAt(this.age, 0.2);
    if (p) pill(ctx, c, 'the opposite', 340, 322, { bg: c.warning, size: 15, ...p });
    this._heatCard(ctx, c, 24, 340, 312, 172, 'copper', c.s8, 2, current(1, this._tempC, 0) / I_ROOM, 'less current', c.bad, p);
    this._heatCard(ctx, c, 344, 340, 312, 172, 'salt water', c.s1, 4, saltFactor(this._tempC), 'more current', c.good, p);
  }

  _heatCard(ctx, c, x, y, w, h, title, col, max, val, verdict, vcol, p) {
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (p) pill(ctx, c, title, x + w / 2, y + 24, { bg: col, size: 15, ...p });
    const row = (yy, label, frac, text, ncol) => {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + 16, yy);
      drawBar(ctx, c, x + 84, yy - 7, w - 180, 14, frac, ncol);
      ctx.fillStyle = ncol;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'right';
      ctx.fillText(text, x + w - 16, yy);
    };
    row(y + 62, '25 \u00b0C', 1 / max, 'x1.00', c.label);
    row(y + 100, `${this._tempC} \u00b0C`, val / max, `x${val.toFixed(2)}`, val < 1 ? c.bad : c.good);
    pill(ctx, c, verdict, x + w / 2, y + 134, { bg: vcol, size: 15 });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`bar scale: 0 to x${max}`, x + w / 2, y + 158);
  }

  _beatNails(ctx, c, t) {
    if (this._found < 0) {
      pill(ctx, c, 'slide a row, then push the current', 340, 496, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const a = popAt(this._found, 0.1);
    const b = popAt(this._found, 0.4);
    if (a) pill(ctx, c, 'ions slide', 200, 340, { bg: c.s8, size: 15, ...a });
    if (a) pill(ctx, c, 'electrons flow', 480, 340, { bg: c.s1, size: 15, ...a });
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const x of [200, 480]) {
      ctx.beginPath();
      ctx.moveTo(x, 366);
      ctx.lineTo(x, 400);
      ctx.moveTo(x - 8, 388);
      ctx.lineTo(x, 400);
      ctx.lineTo(x + 8, 388);
      ctx.stroke();
    }
    ctx.restore();
    if (b) pill(ctx, c, 'bends', 200, 424, { bg: c.good, size: 15, ...b });
    if (b) pill(ctx, c, 'conducts', 480, 424, { bg: c.good, size: 15, ...b });
    if (b) pill(ctx, c, 'one property: the pooled electrons', 340, 496, { bg: c.warning, size: 15, ...b });
  }

  _beatDial(ctx, c, t) {
    drawGripDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this._ang, t, c.accent);
    GRIPS.forEach((g, i) => {
      const a = -Math.PI / 2 + i * ((Math.PI * 2) / 3);
      const on = GRIPS[i] === this._grip;
      pill(ctx, c, g, DIAL.x + Math.cos(a) * (DIAL.r + 44), DIAL.y + Math.sin(a) * (DIAL.r + 44), {
        bg: on ? c.accent : c.labelMuted, size: 15,
      });
    });
    drawGripCard(ctx, c, this._grip, 336, 300, 320, 212, t, this._pool, true);
    pill(ctx, c, 'tap a sector', 656, 28, { bg: c.accent, size: 14, align: 'right' });
  }

  _beatThree(ctx, c, t) {
    GRIPS.forEach((g, i) => drawGripCard(ctx, c, g, 28 + i * 212, 300, 204, 212, t, this._pool, g === this._grip));
    pill(ctx, c, 'the dial picks one', 656, 28, { bg: c.accent, size: 14, align: 'right' });
  }
}
