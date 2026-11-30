/**
 * GateBuilderScene-no-bend - blk-l05-02-02-s05 (what-if). Kabir's rigid
 * carrier: a glucose pocket that grips and never gives. Switch the rigid lock
 * on and the glucose sits in the pocket facing outwards for ever, nothing
 * crosses, and the cell starves in a bath of sugar. Switch it off and the fit
 * bends the piece, so it flips and the glucose comes in.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the trap and the prediction; the dial is hidden until the learner
 *              has committed.
 *   1 run   - the dial; glucose crosses, or the pocket grips and the cell starves.
 *   2 nails - the fit bends the piece; a rigid lock would only ever grip.
 *
 * Canvas: a pocket travelling across the wall, glucose walking into a cell; the
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, font, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { BOX, GateRig, MAX_IN, drawPips } from './GateKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const CARD = { x: 456, y: 168, w: 200, h: 240 };

export class GateBuilderSceneNoBend extends StoryScene {
  static CONTINUOUS = false;      // the watch is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's glucose carrier with a rigid lock. In our world the fit of the glucose bends the piece, so the carrier " +
    'flips and the glucose crosses into the cell. In Kabir\'s rigid world the pocket grips the glucose and never gives: ' +
    'nothing crosses, the cell runs its store down, and it starves in a bath of sugar.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'A rigid lock: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'A rigid lock: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._rig = new GateRig({ mode: 'carrier', outside: ['glu'], useCell: true });
    this._dialled = false;
    this._done = false;
    this._shownIn = 0;
    this._readT = -1;
  }

  enter(stage) {
    this.mode = 'off';
    this._rig = new GateRig({ mode: 'carrier', outside: ['glu'], useCell: true, rigid: false });
    this._dialled = false;
    this._done = false;
    this._shownIn = 0;
    this._readT = -1;
    // the run beat waits for the learner to turn the dial; the nails beat shows the result
    if (stage === S_NAILS) { this._dialled = true; this._watch(); }
  }

  _watch() {
    this._rig.rigid = this.mode === 'on';
    this._rig.startRun(6);
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }   // turning the dial again restarts the watch

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._done = false;
      this._watch();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'runEnd') this._settle();
    if (this.clock - this._readT > 0.5) {
      this._readT = this.clock;
      this._shownIn = this._rig.inN.glu;
    }
    void d;
  }

  _settle() {
    if (this._done) return;
    this._done = true;
    this.celebrate(BOX.x1 - 90, 250, 22);
  }

  busy() { return this._rig.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    r.draw(ctx, c, t);
    drawPips(ctx, c, BOX.x1 - 134, BOX.y1 - 22, MAX_IN, MAX_IN - r.store, c.s2);
    pill(ctx, c, 'outside, full of sugar', BOX.x0 + 4, BOX.y0 - 16, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'the cell', BOX.x1 - 4, BOX.y0 - 16, { bg: c.labelMuted, size: 14, align: 'right' });

    // before the dial is turned the scene must not give the answer away
    const on = this.mode === 'on';
    const world = this.stage === S_SETUP ? "Kabir's trap"
      : on ? "Kabir's rigid carrier" : 'our world: the fit bends it';
    pill(ctx, c, world, 18, 32, { bg: on || this.stage === S_SETUP ? c.s2 : c.good, size: 15, align: 'left' });
    this._drawKabir(ctx, c, t);
    this._drawCard(ctx, c);
    this._drawChips(ctx, c, t);
  }

  _drawKabir(ctx, c, t) {
    const mood = this.stage === S_SETUP || this.stage === S_NAILS ? 'think' : this.mode === 'on' ? 'proud' : 'oops';
    drawKabir(ctx, c, 500, CARD.y - 12, 0.95, mood, t);
  }

  _drawCard(ctx, c) {
    const r = this._rig;
    const on = this.mode === 'on';
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    this._text(ctx, c, 'the trap', CARD.x + 14, CARD.y + 26, c.labelMuted, 14, 'left');
    const rows = [
      ['pocket', 'fits glucose'],
      ['bends on fit', on ? 'no' : 'yes'],
      ['flips', on ? 'never' : 'yes'],
      ['glucose in', on ? '0' : `${this._shownIn} of ${MAX_IN}`],
      ['the cell', r.store <= 0 ? 'starving' : r.store < MAX_IN ? 'low' : 'fine'],
    ];
    rows.forEach((row, i) => {
      const y = CARD.y + 70 + i * 36;
      this._text(ctx, c, row[0], CARD.x + 14, y, c.labelMuted, 14, 'left');
      const col = i === 1 || i === 2 ? (on ? c.bad : c.good)
        : i === 3 ? (on ? c.bad : c.good) : i === 4 ? (r.store <= 0 ? c.bad : c.label) : c.label;
      this._text(ctx, c, row[1], CARD.x + CARD.w - 14, y, col, 15, 'right');
    });
  }

  _drawChips(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    const pop = (at, text, bg, x, y) => {
      const q = popAt(this.age, at);
      if (q) pill(ctx, c, text, x, y, { bg, size: 15, ...q });
    };
    if (st === S_SETUP) {
      pill(ctx, c, 'predict: does it move glucose?', 340, 442, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'a pocket that fits glucose', 340, 478, { bg: c.s5, size: 15 });
      return;
    }
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 450, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const on = this.mode === 'on';
    if (st === S_NAILS) {
      // the nails beat runs the watch too, so the live step chip and the
      // takeaway chip would land on the same two lines. The takeaway wins.
      pop(0.3, 'the fit bends the piece', c.s5, 340, 442);
      pop(1.1, 'a rigid lock only grips', c.warning, 340, 478);
      return;
    }
    const step = on ? null : {
      wait: 'the pocket waits', bind: 'glucose fits', bend: 'the fit bends it',
      flip: 'it flips', open: 'glucose falls out', back: 'and flips back',
    }[r.car.phase];
    if (r.busy && step) pill(ctx, c, step, 340, 442, { bg: c.accent, size: 15 });
    if (r.busy) return;
    if (on) {
      pop(0.1, 'nothing crossed', c.bad, 340, 442);
      pill(ctx, c, 'our world: the fit bends it', 340, 478, { bg: c.good, size: 15 });
    } else {
      pop(0.1, `glucose in: ${this._shownIn}`, c.good, 340, 442);
      pop(0.9, 'a fit, not a lock', c.s5, 340, 478);
    }
  }

  _text(ctx, c, text, x, y, col, size, align, display) {
    ctx.fillStyle = col;
    ctx.font = font(c, 800, size, display);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }
}
