/**
 * ElectronSeaScene-frozen-sea - blk-l02-01-04-s05 (what-if). Kabir's world, in
 * which every copper atom keeps its own outer electron: there is no sea. Turn
 * the dial and watch both of a metal's famous properties go at once - the bar
 * breaks into pieces and the LED stays dark.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup  - the real world on the bench, and the question the learner must
 *               answer before the dial appears.
 *   1 run    - the dial. OFF: the sea drifts, the bar dents, the LED lights.
 *              ON: no sea, the bar falls into four pieces, the LED is dark.
 *   2 nails  - the dial stays live; the two properties are one property.
 *
 * Canvas: the sea drifting, the bound electrons orbiting, the bar coming apart;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, outBack, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Sea, RIG, I_ROOM, current, drawSea, drawZoomPanel, drawBench, drawRig,
  drawCuBar, drawHammer, drawGripDial, drawCardRows,
} from './SeaKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CARD = { x: 448, y: 12, w: 220, h: 116 };
const ZOOM = { x: 448, y: 140, w: 220, h: 304 };
const DIAL = { x: 180, y: 424, r: 42 };
const BAR = RIG.BAR;
/** Where the bar cracks, as fractions of its length. */
const CUTS = [0, 0.3, 0.52, 0.76, 1];
const BREAK_S = 1.5;

export class ElectronSeaSceneFrozenSea extends StoryScene {
  static CONTINUOUS = true;   // the sea drifts, or every bound electron orbits: never still
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = true;    // the learner taps the dial and hits the bar
  static ARIA_LABEL =
    'A copper bar in a circuit, with a close-up of the bar beside it. On the real-world dial a shared sea of loose ' +
    'electrons drifts between the positive copper ions: hammering only dents the bar and the LED stays lit. On ' +
    "Kabir's dial each atom keeps its own electron, so there is no sea: the bar cracks into pieces and the LED " +
    'stays dark. Bending and conducting are the same property, and both come from the pooled electrons.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Frozen sea: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Frozen sea: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'blow', label: 'Hit the bar' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._found = -1;
    this._ang = -Math.PI / 2;
    this._angTo = -Math.PI / 2;
    this._brk = 0;              // 0 whole, 1 in pieces
    this._breaking = false;
    this._swingT = -1;
    this._hitX = RIG.HAMMER.x;
    this._hitN = 0;
    this._dents = [];
    this._sparks = [];
    this._shake = 0;
    this._blowT = 0;
    this._sea = null;
  }

  get _frozen() { return this.mode === 'on'; }

  enter(stage) {
    this.mode = 'off';
    this._dialled = false;
    this._found = -1;
    this._angTo = -Math.PI / 2;
    this._ang = -Math.PI / 2;
    this._brk = 0;
    this._breaking = false;
    this._swingT = -1;
    this._hitX = RIG.HAMMER.x;
    this._hitN = 0;
    this._shake = 0;
    this._sparks = [];
    this._dents = [
      { x: BAR.x + 40, k: 0.6 }, { x: BAR.x + 96, k: 0.75 },
      { x: BAR.x + 150, k: 0.5 }, { x: BAR.x + 180, k: 0.62 },
    ];
    this._sea = new Sea({
      cols: 4, rows: 4, sx: 42, sy: 54, seed: 5,
      box: { x0: ZOOM.x + 14, y0: ZOOM.y + 46, x1: ZOOM.x + ZOOM.w - 14, y1: ZOOM.y + ZOOM.h - 16 },
    });
    this.requestUiUpdate?.();
  }

  // -- Controls -----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  // In Kabir's world the bar is already in pieces, so a blow has nothing left
  // to do; the button greys out rather than sitting there taking taps.
  isControlDisabled(id) { return id === 'blow' && (this._swingT >= 0 || this._frozen); }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setWorld(id);
    else if (id === 'blow') this._hit();
    this.requestUiUpdate?.();
  }

  _setWorld(m) {
    if (this.mode === m) return;
    this.mode = m;
    this._dialled = true;
    this._angTo = m === 'on' ? Math.PI / 2 : -Math.PI / 2;
    if (m === 'on' && !this._breaking) {
      this._breaking = true;
      this._found = -1;
      for (let i = 1; i < CUTS.length - 1; i++) this._spark(BAR.x + CUTS[i] * BAR.w, BAR.y + 14, i);
    }
  }

  _hit() {
    if (this._swingT >= 0) return;
    this._swingT = 0;
    this._hitX = BAR.x + 30 + ((this._hitN = (this._hitN ?? 0) + 1) % 5) * 32;
    this._shake = this._frozen ? 1 : 0;
    this._spark(this._hitX, BAR.y + 4, 0);
  }

  _spark(x, y, k) {
    for (let i = 0; i < 4; i++) this._sparks.push({ x, y, a: 1, r: (k + i) * 0.7 });
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) < DIAL.r + 26) {
      const a = Math.atan2(p.y - DIAL.y, p.x - DIAL.x);
      const gap = (u, v) => Math.abs((((u - v + Math.PI * 3) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
      this._setWorld(gap(a, -Math.PI / 2) <= gap(a, Math.PI / 2) ? 'off' : 'on');
      return;
    }
    if (p.x > BAR.x - 6 && p.x < BAR.x + BAR.w + 6 && p.y > BAR.y - 30 && p.y < BAR.y + BAR.h + 6) {
      this._hit();
      this.requestUiUpdate?.();
    }
  }

  // -- Model -------------------------------------------------------------------------

  update(d) {
    this._sea.advance(d);
    this._sea.push = this._frozen ? 0 : 1;
    this._sea.frozen = this._frozen;
    this._ang += (this._angTo - this._ang) * Math.min(1, d * 7);
    if (this._swingT >= 0) {
      const before = this._swingT;
      this._swingT += d;
      if (before < 0.12 && this._swingT >= 0.12 && !this._frozen) {
        const near = this._dents.find((q) => Math.abs(q.x - this._hitX) < 12);
        if (near) near.k = Math.min(1, near.k + 0.2);
        else this._dents.push({ x: this._hitX, k: 0.45 });
        this._sea.slip(this._dents.length);
      }
      if (this._swingT >= 0.3) this._swingT = -1;
    }
    if (this._frozen) {
      this._brk = Math.min(1, this._brk + d / BREAK_S);
      if (this._brk >= 0.72 && this._found < 0) {
        this._found = 0;
        this.celebrate(240, 250, 30);
        this.requestUiUpdate?.();
      }
    } else if (this._brk > 0) {
      // The world switched back: the pieces slide home again.
      this._brk = Math.max(0, this._brk - d / (BREAK_S * 0.6));
      if (this._brk <= 0) this._breaking = false;
    }
    if (this._shake > 0) this._shake = Math.max(0, this._shake - d / 0.5);
    for (const s of this._sparks) s.a -= d / 0.5;
    this._sparks = this._sparks.filter((s) => s.a > 0);
    if (this._found >= 0) this._found += d;
  }

  /** 0 while the bar is whole, 1 once it is fully in pieces. */
  get _broken() { return Math.max(0, Math.min(1, this._brk)); }

  /** The bar: whole, or four pieces easing apart. */
  _drawBar(ctx, c) {
    const u = this._broken;
    if (u <= 0) {
      drawCuBar(ctx, c, { dents: this._dents, hot: 0 });
      return;
    }
    const e = outBack(u);
    const jit = this._shake * Math.sin(this.clock * 40) * 2.5;
    for (let i = 0; i < CUTS.length - 1; i++) {
      const x0 = BAR.x + CUTS[i] * BAR.w;
      const w = (CUTS[i + 1] - CUTS[i]) * BAR.w - 2.5;
      const push = (i - (CUTS.length - 2) / 2) * 19 * e;
      drawCuBar(ctx, c, {
        box: { x: x0 + push + jit, y: BAR.y + 15 * e, w, h: BAR.h },
        rot: (i - (CUTS.length - 2) / 2) * 0.2 * e,
        hot: 0,
      });
    }
  }

  // -- Drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c);
    const lit = this._frozen ? 0 : Math.min(1, current(1, 25, this._dents.length) / I_ROOM);
    drawRig(ctx, c, { push: this._frozen ? 0 : 1, lit, t, off: this._frozen });
    this._drawBar(ctx, c);
    this._drawHammer(ctx, c, t);
    this._drawSparks(ctx, c);
    this._drawStateCard(ctx, c);
    this._drawZoom(ctx, c, t);
    this._drawDial(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  _drawHammer(ctx, c, t) {
    const s = this._swingT;
    const sw = s < 0 ? 0 : s < 0.12 ? s / 0.12 : 1 - (s - 0.12) / 0.18;
    const u = Math.max(0, Math.min(1, sw));
    const x = this._hitX ?? RIG.HAMMER.x;
    const y = RIG.HAMMER.up + (RIG.HAMMER.hit - RIG.HAMMER.up) * u;
    drawHammer(ctx, c, x, y, -0.46 * (1 - u), t);
  }

  _drawSparks(ctx, c) {
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of this._sparks) {
      ctx.globalAlpha = s.a;
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI / 2 + (i - 1.5) * 0.7 + s.r;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + Math.cos(a) * 16 * s.a, s.y + Math.sin(a) * 16 * s.a);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawStateCard(ctx, c) {
    const f = this._frozen;
    const dead = this._broken > 0.05;
    drawCardRows(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, f ? "Kabir's world" : 'the real world', [
      { label: 'LED', text: f || dead ? 'dark' : 'lit', col: f || dead ? c.bad : c.good },
      { label: 'bar', text: dead ? 'in pieces' : f ? 'whole' : 'dented', col: dead ? c.bad : c.warning },
      { label: 'sea', text: f ? 'none' : 'drifting', col: f ? c.bad : c.s1 },
    ]);
  }

  _drawZoom(ctx, c, t) {
    drawZoomPanel(ctx, c, ZOOM.x, ZOOM.y, ZOOM.w, ZOOM.h);
    const q = popAt(this.age, 0.15);
    if (q) pill(ctx, c, this._frozen ? 'no sea at all' : 'a sea between them', 558, 162, {
      bg: this._frozen ? c.bad : c.s1, size: 14, ...q,
    });
    drawSea(ctx, c, this._sea, t, {
      ionR: 17, elR: 5, streak: !this._frozen, rings: this._frozen,
      mood: this._frozen ? 'worried' : 'calm',
    });
  }

  _drawDial(ctx, c, t) {
    const live = this.stage !== S_SETUP;
    ctx.save();
    if (!live) ctx.globalAlpha = 0.45;
    drawGripDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this._ang, t, c.accent, 2);
    pill(ctx, c, 'OFF', DIAL.x, DIAL.y - DIAL.r - 24, { bg: this._frozen ? c.labelMuted : c.good, size: 14 });
    pill(ctx, c, 'ON', DIAL.x, DIAL.y + DIAL.r + 24, { bg: this._frozen ? c.bad : c.labelMuted, size: 14 });
    ctx.restore();
    drawKabir(ctx, c, 62, 502, 0.58, this._frozen && this._broken > 0.4 ? 'oops' : this._dialled ? 'proud' : 'think', t);
  }

  _drawChips(ctx, c, t) {
    const top = this.stage === S_SETUP
      ? ['predict: hammer and battery?', c.warning]
      : !this._dialled
        ? ['turn the dial', c.accent]
        : null;
    if (top) {
      const pulse = this.stage === S_SETUP ? 1 : 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, top[0], 200, 48, { bg: top[1], size: 15, scale: pulse });
    }
    if (this._found >= 0) {
      const q = popAt(this._found, 0.2);
      if (q) pill(ctx, c, 'one change, two losses', 200, 48, { bg: c.good, size: 15, ...q });
    }
    if (this.stage === S_RUN && this._dialled) {
      const a = this._frozen ? 'the bar cracks' : 'the bar dents';
      const b = this._frozen ? 'the LED stays dark' : 'the LED still lights';
      pill(ctx, c, a, 352, 400, { bg: this._frozen ? c.bad : c.warning, size: 15 });
      pill(ctx, c, b, 352, 456, { bg: this._frozen ? c.bad : c.good, size: 15 });
    } else if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'bends and conducts', 352, 372, { bg: c.good, size: 15, ...q });
      if (q) pill(ctx, c, 'one property', 352, 420, { bg: c.warning, size: 15, ...q });
      if (q) pill(ctx, c, 'from the pooled sea', 352, 468, { bg: c.s1, size: 15, ...q });
    }
  }
}
