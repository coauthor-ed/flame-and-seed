/**
 * GrowTheColonyScene-preview-flow - blk-l07-03-01-s05 (what-if). Kabir turns on
 * the flow through the pouch and asks the learner to wait. Commit to a
 * prediction, then turn the dial: with the water still the colony reaches the
 * threshold and the glow comes on; with the flow held on, the signal is carried
 * away faster than the cells make it and the glow never starts, however long you
 * wait.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the flow is on and the pouch is small. All controls hidden; the
 *             question and the two guesses are on the canvas, so the learner
 *             commits before the dial unlocks.
 *   1 run   - the flow dial and Hold appear. Turn it, hold, and watch the signal
 *             peak below the threshold line.
 *   2 nails - the pouch resets and the dial stays live, so the run is made again
 *             on this beat; the two takeaway chips then pop in, reading off
 *             whichever dial that run used.
 *
 * Canvas: the pouch filling, the signal washing out through the ducts. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, darken, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Colony, CellCloud, POUCH, PANEL, RATES, RATE_ARROWS, METER_MAX, THRESH_NM,
  cellCount, hoursStr, drawSeaBackdrop, drawMantle, drawPouch, drawDuct, drawReadoutCard,
  drawMeter, drawLogCard, genesOn,
} from './GrowTheColonyKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const RUN_H = 30;               // "two lessons' time", in the pouch's own hours
const RUN_SPEED = 2.6;          // pouch hours per second
const START_CELLS = 1000;
const DIAL = { yes: 130, no: 330, y: 492 };

export class GrowTheColonyScenePreviewFlow extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The squid\'s pouch with a flow of water running through it. Predict whether the colony ever reaches the ' +
    'threshold, then turn the flow dial. With the water still, the signal builds up to 150 nanomolar, a ' +
    'little after 28,000 cells, and the glow comes on. With the flow held on, the signal is carried away ' +
    'faster than the cells make it: it peaks near 120 nanomolar, below the threshold, so however long the flow is held ' +
    'the glow never starts. The squid\'s nightly flush is the same thing, and that is how the glow is switched off and ' +
    'then made to start again each night.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Water flow: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Water flow: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'hold', label: 'Hold the flow and wait' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';              // read by the host to light the active dial button
    this._pred = null;
    this._dialled = false;
    this._peak = 0;
    this._doneAge = -1;
    this._ended = null;
    this._log = [];
    this._t = 0;
    this._shown = { n: '1,000', nm: '0 nM', h: '0 h' };
    this._colony = new Colony({
      start: START_CELLS, rate: RATES.flush, speed: RUN_SPEED, capH: RUN_H,
      cloud: new CellCloud({ max: 260, seed: 23 }),
    });
    this._refresh();
  }

  enter(stage) {
    if (stage === S_SETUP) { this._pred = null; this._dialled = false; this._log = []; }
    this._colony.setRate(RATES[this.mode === 'on' ? 'flush' : 'none']);
    this._colony.reset(START_CELLS);
    this._ended = null;
    this._doneAge = -1;
    this._peak = this._colony.nm;
    this._t = 0;
    this._refresh();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._colony.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      const was = this.mode;
      this.mode = id;
      this._dialled = true;
      this._colony.setRate(RATES[id === 'on' ? 'flush' : 'none']);
      if (!this._colony.running) this._colony.nm = this._colony.target();
      // A finished run belongs to the dial it was run on, so it cannot be left
      // standing next to the new one.
      if (was !== id && this._ended) { this._ended = null; this._doneAge = -1; }
    } else if (id === 'hold') {
      this._colony.run();
      this._ended = null;
      this._doneAge = -1;
      this._peak = this._colony.nm;
    }
    this._refresh();
    this.requestUiUpdate?.();
  }

  // -- Pointer: the two guesses on the setup beat --------------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pred) return;
    if (Math.abs(p.y - DIAL.y) > 22) return;
    if (Math.abs(p.x - DIAL.yes) < 90) this._pred = 'yes';
    else if (Math.abs(p.x - DIAL.no) < 90) this._pred = 'no';
    else return;
    this._refresh();
    this.requestUiUpdate?.();
  }

  // -- Model -----------------------------------------------------------------

  busy() { return this._colony.running; }

  update(d) {
    const ev = this._colony.step(d);
    this._peak = Math.max(this._peak, this._colony.nm);
    if (ev && !this._colony.running) this._finish();
    if (this._doneAge >= 0) this._doneAge += d;
    this._t += d;
    if (this._t > 1) { this._t = 0; this._refresh(); }
  }

  _finish() {
    const k = this._colony;
    const on = this.mode === 'on';
    this._ended = { on, peak: Math.round(this._peak), lit: k.lit, n: Math.round(k.N), h: Math.round(k.t) };
    this._log.push({
      text: on ? 'flow on' : 'flow off',
      tag: k.lit ? 'glow' : 'no glow',
      key: k.lit ? 'good' : 'bad',
    });
    if (this._log.length > 2) this._log.shift();
    this._doneAge = 0;
    if (!k.lit) this.celebrate(POUCH.x, POUCH.y - 10, 24);
    this._refresh();
    this.requestUiUpdate?.();
  }

  _refresh() {
    const k = this._colony;
    this._shown.n = cellCount(k.N);
    this._shown.nm = `${Math.round(k.nm)} nM`;
    this._shown.h = hoursStr(k.t);
  }

  _logRows(c) {
    return this._log.map((r) => ({ text: r.text, tag: r.tag, col: c[r.key] ?? c.good }));
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawSeaBackdrop(ctx, c, t);
    const k = this._colony;
    const on = this.mode === 'on';
    drawMantle(ctx, c, { t });
    const inner = drawPouch(ctx, c, POUCH, { nm: k.nm, lit: k.lit, glowT: k.glowT, t });
    k.cloud.draw(ctx, c, inner, k.N, k.lit, k.t);
    const arrows = on ? RATE_ARROWS.flush : 0;
    if (arrows > 0) {
      drawDuct(ctx, c, 58, 292, 104, 292, arrows, t);
      drawDuct(ctx, c, 330, 292, 398, 292, arrows, t);
    }
    this._drawPanel(ctx, c, t);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawRun(ctx, c, t);
  }

  _drawSetup(ctx, c, t) {
    pill(ctx, c, 'the flow through the pouch', 264, 40, { bg: c.s5, size: 15 });
    drawKabir(ctx, c, 88, 150, 0.72, 'proud', t);
    pill(ctx, c, 'Kabir waits', 158, 96, { bg: c.warning, size: 15, align: 'left' });
    pill(ctx, c, 'flow on', 366, 96, { bg: c.s1, size: 15 });
    const q = popAt(this.age, 0.4);
    pill(ctx, c, 'does the glow ever start?', POUCH.x, 452,
      { bg: c.warning, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...(q || {}) });
    pill(ctx, c, 'yes, it will glow', DIAL.yes, DIAL.y, { bg: this._pred === 'yes' ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'no, it never will', DIAL.no, DIAL.y, { bg: this._pred === 'no' ? c.good : c.accent, size: 15 });
    if (this._pred) pill(ctx, c, 'prediction locked', POUCH.x, 420, { bg: c.good, size: 14 });
  }

  _drawRun(ctx, c, t) {
    const k = this._colony;
    const nails = this.stage === S_NAILS;
    const on = this.mode === 'on';
    pill(ctx, c, nails ? 'the plaque lesson' : 'the flow through the pouch', 264, 40,
      { bg: c.s5, size: 15 });
    pill(ctx, c, on ? 'flow on' : 'flow off', 336, 96, { bg: on ? c.s1 : c.labelMuted, size: 15 });
    if (k.running) {
      pill(ctx, c, `held \u00b7 ${this._shown.h}`, 336, 134, { bg: c.accent, size: 15 });
    }
    if (!this._ended) {
      pill(ctx, c, this._dialled ? 'hold the flow and wait' : 'turn the dial, then hold', POUCH.x, 452,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const p = popAt(Math.max(0, this._doneAge), 0.1);
      const e = this._ended;
      const txt = e.lit ? `glow at ${THRESH_NM} nM` : `peaked at ${e.peak} nM`;
      // On the nails beat the two takeaway chips take the rows under the pouch, so
      // the reading moves across to the free half of the dial row, by the verdict.
      pill(ctx, c, txt, nails ? DIAL.no : POUCH.x, nails ? DIAL.y : 452,
        { bg: e.lit ? c.good : c.warning, size: 16, ...(p || {}) });
      if (this._pred) {
        const right = (this._pred === 'no') === !e.lit;
        pill(ctx, c, right ? 'your guess: right' : 'your guess: the other way', DIAL.yes, DIAL.y,
          { bg: right ? c.good : c.bad, size: 15 });
      } else {
        pill(ctx, c, 'no guess made', DIAL.yes, DIAL.y, { bg: c.labelMuted, size: 15 });
      }
      // The takeaway is read off the run that is on screen, so the two chips can
      // never deny a result the learner has earned.
      if (nails) {
        const a = popAt(this._doneAge, 0.45);
        if (a) {
          pill(ctx, c, e.on ? 'flow washes the signal away' : 'the signal is never washed away',
            POUCH.x, 420, { bg: c.s2, size: 16, ...a });
        }
        const b = popAt(this._doneAge, 0.9);
        if (b) {
          pill(ctx, c, e.on ? 'the glow never starts' : 'the glow comes on',
            POUCH.x, 452, { bg: e.on ? c.accent : c.good, size: 16, ...b });
        }
      }
    }
  }

  _drawPanel(ctx, c, t) {
    const k = this._colony;
    const x = PANEL.x, w = PANEL.w;
    drawReadoutCard(ctx, c, x, 46, w, 132, 'the pouch now', [
      { label: 'cells', value: this._shown.n },
      { label: 'signal', value: this._shown.nm, col: genesOn(k.nm) ? c.s2 : c.label },
    ]);
    rr(ctx, x, 194, w, 112, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, 190, w, 112, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.fillText('threshold', x + 14, 212);
    ctx.textAlign = 'right';
    ctx.fillStyle = genesOn(k.nm) ? c.good : c.labelMuted;
    ctx.fillText(`${THRESH_NM} nM`, x + w - 14, 212);
    const m = drawMeter(ctx, c, x + 14, 232, w - 28, k.nm);
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText('0', x + 14, 276);
    ctx.textAlign = 'right';
    ctx.fillText(`${METER_MAX} nM`, x + w - 14, 276);
    drawLogCard(ctx, c, x, 314, w, 168, 'the runs', this._logRows(c), { empty: 'hold the flow to begin' });
  }
}
