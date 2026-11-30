/**
 * FireTheNeuronScene-labelled - blk-l07-02-02-s04 (explain). Walks the five
 * paragraphs of the slide over one magnified gate, then over the whole cable,
 * one step at a time, so each claim lands on something the learner can see.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Gate    - the close-up. The learner moves the voltage across the wall
 *               with a dial; the sodium gate is shut at -70 and snaps open at
 *               -55, with sodium coming through the pore.
 *   1 Wave    - a scripted run on the whole cable: a poke too small to reach
 *               -55 fades at the probe; a poke that does reach it flips that
 *               spot to +40; the flip sets off the next spot and the wave runs
 *               the whole 4 mm without weakening.
 *   2 Recover - the same wave again with the quiet strip it leaves behind
 *               shaded: sodium shut, potassium open, voltage back to rest.
 *   3 All or none - the same cable at a light poke and at a hard one. Below
 *               threshold: nothing. Above it: the same 110 mV every time, only
 *               more of them per second.
 *   4 Takeaway - the cable with a wave on it, and the three halves of the bold
 *               sentence as chips.
 *
 * Canvas: the gates fold, the ions stream and the wave runs, so this is
 * canvas. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, mix, font, rr } from '../shared/StoryKit.js';
import {
  Nerve, LAY, CABLE_MM, NA_COL, K_COL,
  drawNerve, drawProbe, drawPlot, drawRuler, axisLabels, drawBigGate, drawIon,
  drawProbePanel, drawRateStrip, drawRecoveryBand,
} from './FireTheNeuronKit.js';

const S_GATE = 0, S_WAVE = 1, S_RECOVER = 2, S_ALLORNONE = 3, S_TAKEAWAY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_GATE, dwellMs: null }],
  [{ idx: S_WAVE, dwellMs: null }],
  [{ idx: S_RECOVER, dwellMs: null }],
  [{ idx: S_ALLORNONE, dwellMs: null }],
  [{ idx: S_TAKEAWAY, dwellMs: null }],
];
const DIAL = [
  { value: '-70', label: '-70 mV, resting', open: 0, state: 'shut' },
  { value: '-60', label: '-60 mV, nearly there', open: 0, state: 'still shut' },
  { value: '-55', label: '-55 mV, the threshold', open: 1, state: 'snaps open' },
  { value: '40', label: '+40 mV, after the flip', open: 1, state: 'wide open' },
];
const RECOVER_LEGEND = [
  { t: 'sodium shut, potassium open' },
  { t: 'voltage back to rest' },
];
const TAKEAWAY = ['a wave of gates, opening in turn', 'below threshold: nothing', 'above it: full size, every time'];

export class FireTheNeuronSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The sodium gate in the wall of a nerve, magnified. At minus 70 millivolts it is shut. At minus 55 it snaps open '
    + 'and sodium comes through. On the whole cable, a poke that stops short of minus 55 fades and nothing travels; a '
    + 'poke that reaches it flips that spot to plus 40 in a millisecond and sets off the next spot, so a full wave '
    + 'runs the whole 4 millimetres without weakening. Behind the wave the sodium gates shut by themselves and the '
    + 'potassium gates open, and the voltage falls back to rest. A light poke gives nothing, and a hard poke gives the '
    + 'same 110 millivolt wave, only more often.';

  static CONTROLS = [
    {
      type: 'select', id: 'volts', label: 'Voltage across the wall:',
      options: DIAL.map((d) => ({ value: d.value, label: d.label })),
    },
    { type: 'select', id: 'poke', label: 'The poke:', options: [
      { value: '10', label: 'a light one (10 mV)' },
      { value: '20', label: 'a hard one (20 mV)' },
      { value: '40', label: 'a much harder one (40 mV)' },
    ] },
    { type: 'button', id: 'run', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._nerve = new Nerve(true);
    this._volts = 0;
    this._poke = 10;
    this._step = 0;
    this._ticked = 0;
  }

  // -- beats -------------------------------------------------------------------

  enter(stage) {
    this._nerve = new Nerve(true);
    this._step = 0;
    this._ticked = 0;
    // the all-or-none beat waits for the learner: the choice of poke is the point
    if (stage === S_RECOVER || stage === S_TAKEAWAY) this._nerve.poke(20);
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_GATE) return id !== 'volts';
    if (this.stage === S_TAKEAWAY) return id !== 'run';
    return id === 'volts';
  }

  isControlDisabled() { return this._nerve.busy || this._scripting(); }

  getControlValue(id) {
    if (id === 'volts') return DIAL[this._volts].value;
    if (id === 'poke') return String(this._poke);
    return undefined;
  }

  /** The scripted beat keeps the loop alive for its whole length (S7). */
  _scripting() { return this.stage === S_WAVE && this._step < 2; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'volts') this._volts = Math.max(0, DIAL.findIndex((d) => d.value === value));
    else if (id === 'poke') this._poke = Number(value);
    else if (id === 'run') this._run();
    this.requestUiUpdate?.();
  }

  _run() {
    if (this.stage === S_WAVE) { this._step = 0; this._nerve.poke(10); }
    else if (this.stage === S_RECOVER) this._nerve.poke(20);
    else if (this.stage === S_ALLORNONE) this._nerve.poke(this._poke);
    else if (this.stage === S_TAKEAWAY) this._nerve.poke(20);
  }

  update(d) {
    if (this.stage === S_WAVE) {
      // a poke too small to reach the threshold, then one that does
      if (this._step === 0 && this.age > 0.05) { this._step = 1; this._nerve.poke(10); }
      if (this._step === 1 && this.age > 3.0) { this._step = 2; this._nerve.poke(20); }
    }
    this._nerve.step(d);
    if (!this._ticked && this._nerve.arrived && this._nerve.done
        && (this.stage === S_WAVE || this.stage === S_TAKEAWAY)) {
      this._ticked = 1;
      this.celebrate(LAY.cable.x1 - 30, LAY.cable.top + 20, 28);
    }
  }

  busy() { return this._nerve.busy || this._scripting(); }

  // -- the frame -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_GATE) this._drawGate(ctx, c, t);
    else {
      this._apparatus(ctx, c, t);
      if (this.stage === S_TAKEAWAY) this._drawTakeaway(ctx, c);
    }
    this._drawState(ctx, c);
  }

  /** The shared cable: the plot, the cable, the ruler, the probe panel. */
  _apparatus(ctx, c, t) {
    const n = this._nerve;
    const p = LAY.plot;
    drawCard(ctx, c, p.x, p.y, p.w, p.h);
    axisLabels(ctx, c);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('voltage along the cable', 253, 26);
    drawPlot(ctx, c, n);
    if (this.stage === S_RECOVER) drawRecoveryBand(ctx, c, n);
    drawNerve(ctx, c, n, { t: n.t });
    drawProbe(ctx, c, LAY.cable.x0 - 12, LAY.cable.top + LAY.cable.wall, LAY.cable.bot,
      { t, live: n.holdT > 0 ? Math.min(1, n.holdT) : 0 });
    drawRuler(ctx, c, n);
    drawProbePanel(ctx, c, n);
    pill(ctx, c, 'the poke', LAY.cable.x0 - 6, LAY.tag.y, { bg: c.s6, size: 14, align: 'left' });
    pill(ctx, c, `${CABLE_MM} mm shown`, 253, LAY.tag.y, { bg: c.accent, size: 14 });
    pill(ctx, c, 'to the spine', LAY.cable.x1 + 6, LAY.tag.y, { bg: c.s5, size: 14, align: 'right' });
    if (this.stage === S_WAVE) this._drawWaveClaims(ctx, c);
    if (this.stage === S_RECOVER) this._drawRecoverCard(ctx, c);
    if (this.stage === S_ALLORNONE) {
      drawCard(ctx, c, LAY.stad.x, LAY.stad.y, LAY.stad.w, LAY.stad.h);
      // A rate strip is a claim that waves are coming, so it is gated on the
      // same threshold the chip above it is gated on. Below it the ruler stays
      // and the beads do not: that contrast is the whole point of this beat.
      drawRateStrip(ctx, c, this._poke < 15 ? 0 : this._period());
    }
  }

  /**
   * Beat 1's three claims each get their own slot and pop in when the run
   * reaches them, so no label ever has to change its own wording in place.
   */
  _drawWaveClaims(ctx, c) {
    const s = LAY.stad;
    drawCard(ctx, c, s.x, s.y, s.w, s.h);
    const claims = [
      { t: 'the poke stops short of -55 mV', bg: c.warning, at: 0.4 },
      { t: 'so the nudge fades at the probe', bg: c.warning, at: 1.5 },
      { t: 'each spot sets off the next one', bg: c.good, at: 4.6 },
    ];
    claims.forEach((r, i) => {
      const p = popAt(this.age, r.at);
      if (p) pill(ctx, c, r.t, s.x + s.w / 2, s.y + 24 + i * 28, { bg: r.bg, size: 15, ...p });
    });
  }

  _drawRecoverCard(ctx, c) {
    const s = LAY.stad;
    drawCard(ctx, c, s.x, s.y, s.w, s.h);
    pill(ctx, c, 'behind the wave: quiet again', s.x + s.w / 2, s.y + 14, { bg: c.labelMuted, size: 14 });
    const tints = [c.s5, c[K_COL]];
    RECOVER_LEGEND.forEach((r, i) => {
      pill(ctx, c, r.t, s.x + s.w / 2, s.y + 42 + i * 28, { bg: tints[i], size: 15 });
    });
  }

  _period() { return Math.max(4, 17 - 0.32 * this._poke); }

  /** Beat 0: one gate, magnified, and the voltage across it. */
  _drawGate(ctx, c, t) {
    const d = DIAL[this._volts];
    const card = { x: 46, y: 44, w: 414, h: 300 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    pill(ctx, c, 'one gate, in the wall', card.x + card.w / 2, card.y + 24, { bg: c.accent, size: 15 });
    this._wall(ctx, c, card.x + 20, card.w - 40, 150);
    pill(ctx, c, 'outside', card.x + 54, 132, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'inside', card.x + 54, 202, { bg: c.labelMuted, size: 14 });
    for (let j = 0; j < 7; j++) {
      const x = card.x + 60 + ((j * 61) % 360) + Math.sin(t * 0.9 + j) * 5;
      const y = 196 + ((j * 37) % 66) + Math.cos(t * 0.8 + j * 1.7) * 4;
      drawIon(ctx, c, x, y, 6, 'k');
    }
    drawBigGate(ctx, c, { x: 253, y: 150, len: 320, open: d.open, col: c[NA_COL], up: true });
    for (let j = 0; j < 3 && d.open; j++) {
      const u = (t * 0.9 + j / 3) % 1;
      drawIon(ctx, c, 253 + (j - 1) * 15, 144 - (1 - u) * 44, 9, 'na');
    }
    pill(ctx, c, d.label, 253, 288, { bg: c.s1, size: 15 });
    pill(ctx, c, d.state, 253, 318, { bg: d.open ? c.good : c.labelMuted, size: 15 });
    this._drawRail(ctx, c);

    const card2 = { x: 472, y: 44, w: 192, h: 300 };
    drawCard(ctx, c, card2.x, card2.y, card2.w, card2.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('the wall has two kinds', card2.x + 16, card2.y + 22);
    const rows = [
      { name: 'sodium', col: c[NA_COL], way: 'in, above -55 mV' },
      { name: 'potassium', col: c[K_COL], way: 'out, once it is up' },
    ];
    rows.forEach((r, i) => {
      const y = card2.y + 76 + i * 116;
      this._wall(ctx, c, card2.x + 16, card2.w - 32, y, 30);
      drawBigGate(ctx, c, { x: card2.x + card2.w / 2, y, len: card2.w - 44, open: i === 0 ? d.open : 0, col: r.col, up: true });
      pill(ctx, c, r.name, card2.x + card2.w / 2, y + 46, { bg: r.col, size: 15 });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'center';
      ctx.fillText(r.way, card2.x + card2.w / 2, y + 72);
    });
  }

  /** The three voltages the slide names, as three fixed cards. */
  _drawRail(ctx, c) {
    const s = LAY.stad;
    drawCard(ctx, c, s.x, s.y, s.w, s.h);
    pill(ctx, c, 'the three voltages the slide names', s.x + s.w / 2, s.y + 14, { bg: c.labelMuted, size: 14 });
    const steps = [
      { key: '-70', v: '-70 mV', st: 'shut', bg: c.labelMuted },
      { key: '-55', v: '-55 mV', st: 'snaps open', bg: c.warning },
      { key: '40', v: '+40 mV', st: 'wide open', bg: c.good },
    ];
    steps.forEach((r, i) => {
      const x = s.x + 12 + i * 138;
      const on = DIAL[this._volts].value === r.key;
      drawCard(ctx, c, x, s.y + 28, 126, 48);
      pill(ctx, c, r.v, x + 63, s.y + 42, { bg: on ? r.bg : c.bgSurface, ink: on ? c.bgDeep : c.labelMuted, size: 14 });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.st, x + 63, s.y + 64);
      if (on) {
        ctx.fillStyle = r.bg;
        rr(ctx, x + 44, s.y + 78, 38, 4, 2);
        ctx.fill();
      }
    });
  }

  /** The wall a magnified gate sits in: outside above, inside below. */
  _wall(ctx, c, x, w, y, deep = 100) {
    ctx.fillStyle = mix(c.bgDeep, c.glass, 0.22);
    rr(ctx, x, y - 34, w, 34, 8); ctx.fill();
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.2);
    rr(ctx, x, y + 26, w, deep, 8); ctx.fill();
  }

  /** The three halves of the bold sentence, as chips under the cable. */
  _drawTakeaway(ctx, c) {
    const s = LAY.stad;
    drawCard(ctx, c, s.x, s.y, s.w, s.h);
    TAKEAWAY.forEach((txt, i) => {
      const p = popAt(this.age, 0.3 + i * 0.35);
      pill(ctx, c, txt, s.x + s.w / 2, s.y + 24 + i * 28,
        { bg: [c.accent, c.warning, c.good][i], size: 15, ...(p || {}) });
    });
  }

  /** A short label for what the cable is doing right now. */
  _drawState(ctx, c) {
    if (this.stage === S_GATE) {
      pill(ctx, c, 'turn the dial to move the voltage', 253, LAY.hint.y, { bg: c.accent, size: 15 });
      return;
    }
    const n = this._nerve;
    // One fixed line per beat. The live state is carried by the plot, the cable
    // and the panel bars, so no chip here ever changes its own wording.
    const line = {
      [S_WAVE]: ['watch the gates open one after another', c.accent],
      [S_RECOVER]: ['run it: the wave leaves the cable quiet behind it', c.s5],
      [S_ALLORNONE]: [this._poke < 15
        ? 'below threshold: nothing at all happens'
        : `the same 110 mV wave, ${Math.round(1000 / this._period())} a second`, c.good],
      [S_TAKEAWAY]: ['an action potential', c.good],
    }[this.stage];
    if (!line) return;
    const p = popAt(this.age, 0.3);
    pill(ctx, c, line[0], 253, LAY.hint.y, { bg: line[1], size: 15, ...(p || {}) });
  }
}
