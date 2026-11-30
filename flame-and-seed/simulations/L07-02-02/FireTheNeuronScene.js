/**
 * FireTheNeuronScene - blk-l07-02-02-s03 (observe). Poke the nerve cable, watch
 * the voltage at the probe, watch the sodium gates, and find the poke that
 * starts something travelling. Then poke much harder and see that the wave does
 * not get bigger, only more often. Then watch one spot in slow motion.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the honesty card: the wall drawn flat, gates as shapes that
 *              flip, time slowed a thousand times, 4 mm of nerve magnified.
 *   1 Gently  - one small poke. The voltage bumps and fades at the probe, the
 *              gates stay shut, and a chip says nothing travels.
 *   2 Step    - the learner walks the poke up notch by notch. The notch that
 *              reaches -55 mV starts a full wave down the whole cable, and the
 *              voltage it started at goes into the log.
 *   3 Harder  - the same cable, a train of waves. Every wave is 110 mV, the
 *              same as the first; only the rate changes with the poke.
 *   4 Slow    - one spot, magnified, with the five steps in the order the
 *              model actually does them.
 *
 * Canvas: the voltage profile, the gates standing and folding, the ions
 * streaming and the little stadium all move, so this is canvas. Labels are
 * chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawCard, pill, drawClockIcon, mix, alpha, font, rr,
} from '../shared/StoryKit.js';
import {
  Nerve, LAY, REST, THRESH, PEAK, CABLE_MM, N_SPOT, STIM_MAX, STIM_STEP,
  NA_COL, K_COL, spotX, vY, mv, drawNerve, drawProbe, drawPlot, drawRuler,
  axisLabels, drawStadium, drawBigGate, drawIon, rpath, leaf, drawProbePanel, drawRateStrip,
} from './FireTheNeuronKit.js';

const S_LENS = 0, S_GENTLY = 1, S_STEP = 2, S_HARDER = 3, S_SLOW = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_GENTLY, dwellMs: null }],
  [{ idx: S_STEP, dwellMs: null }],
  [{ idx: S_HARDER, dwellMs: null }],
  [{ idx: S_SLOW, dwellMs: null }],
];
const SPOT = 6;            // the spot the slow-motion beat magnifies
const SLOW_STEPS = [
  'sodium gates open',
  'voltage flips to +40',
  'potassium gates open',
  'sodium gates shut',
  'voltage back to rest',
];

export class FireTheNeuronScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A magnified nerve cable, 4 millimetres long, drawn flat with its voltage-gated gates in the wall. Poke it and '
    + 'watch the voltage at the probe. A poke of 10 millivolts only bumps the voltage to minus 60 and fades, and the '
    + 'sodium gates stay shut. A 15 millivolt poke reaches minus 55, the gates snap open, and a full wave of 110 '
    + 'millivolts runs the whole 4 millimetres at about 1 metre per second. A much bigger poke makes a wave of '
    + 'exactly the same size, only more of them per second. In slow motion one spot shows the sodium gates open, the '
    + 'voltage flip, the potassium gates open, the sodium gates shut, and the voltage fall back to rest.';

  static CONTROLS = [
    { type: 'slider', id: 'strength', label: 'Poke (mV over rest):', min: 0, max: STIM_MAX, step: STIM_STEP, value: 5 },
    { type: 'button', id: 'poke', label: 'Poke' },
    { type: 'button', id: 'harder', label: 'Poke harder' },
    { type: 'button', id: 'again', label: 'Watch it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._nerve = new Nerve(true);
    this._strength = 5;
    this._log = [];
    this._rate = 0;
    this._won = false;
    this._poked = false;
    this._rung = -1;
    this._spotOpen = false;
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._nerve = new Nerve(true);
    this._log = [];
    this._rate = 0;
    this._won = false;
    this._poked = false;
    this._rung = -1;
    this._spotOpen = false;
    this._strength = stage === S_GENTLY ? 5 : stage === S_STEP ? 10 : stage === S_HARDER ? STIM_MAX : 20;
    if (stage === S_SLOW) this._nerve.poke(20);
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_SLOW) return id !== 'again';
    return id === 'again';
  }

  isControlDisabled() { return this._nerve.busy; }

  getControlValue(id) { return id === 'strength' ? this._strength : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'strength') { this._strength = value; this.requestUiUpdate?.(); return; }
    if (this.stage === S_SLOW) { if (id === 'again') { this._rung = -1; this._spotOpen = false; this._nerve.poke(20); } return; }
    if (id === 'poke') this._poke();
    else if (id === 'harder') {
      this._strength = Math.min(STIM_MAX, this._strength + STIM_STEP);
      this._poke();
    }
    this.requestUiUpdate?.();
  }

  /**
   * A real wave needs 4.4 s of screen time to cross the cable, so a live train
   * of waves is minutes long. Beat 3 runs ONE wave and draws the rate instead:
   * the beads on a tenth-of-a-second ruler are spaced by the wave's real
   * period, so a bigger poke visibly crams more of them in.
   */
  _poke() {
    this._rate = this.stage === S_HARDER ? Math.round(1000 / this._period()) : 0;
    this._rung = -1;
    this._spotOpen = false;
    this._nerve.poke(this._strength);
    this._poked = true;
  }

  _period() { return Math.max(4, 17 - 0.32 * this._strength); }

  update(d) {
    const wasBusy = this._nerve.busy;
    this._nerve.step(d);
    if (wasBusy && !this._nerve.busy) {
      this._writeLog();
      this.requestUiUpdate?.();
    }
    if (!this._won && this.stage !== S_LENS && this.stage !== S_SLOW
        && this._nerve.arrived && this._nerve.done) {
      this._won = true;
      this.celebrate(LAY.cable.x1 - 30, LAY.cable.top + 20, 30);
    }
  }

  busy() { return this._nerve.busy; }

  _writeLog() {
    const n = this._nerve;
    if (this.stage === S_HARDER) this._log.push({ mv: this._strength, text: `${this._rate}/s`, good: true });
    else if (n.fired) this._log.push({ mv: this._strength, text: n.arrived ? 'ran' : 'fired', good: true });
    else this._log.push({ mv: this._strength, text: 'nothing', good: false });
    if (this._log.length > 4) this._log.shift();
  }

  lensRows() {
    const c = this.colors;
    return [
      {
        icon: (g, x, y) => {
          g.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
          rpath(g, x - 17, y - 5, 34, 10, 4); g.fill();
          g.fillStyle = c.s2;
          leaf(g, x + 2, y - 5, 12, 3, -Math.PI / 2.6); g.fill();
        },
        text: 'the wall drawn flat',
        sub: 'a real nerve is a tube',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = c.s5;
          leaf(g, x - 6, y + 6, 14, 4, -Math.PI / 2.2); g.fill();
          g.fillStyle = c.s2;
          leaf(g, x - 6, y + 6, 14, 4, -Math.PI / 2.6); g.fill();
        },
        text: 'gates drawn as shapes that flip',
        sub: 'real ones are protein folds',
      },
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'time slowed 1000x',
        sub: 'a spike really lasts 1 ms',
      },
    ];
  }

  // -- the frame -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SLOW) this._drawSlow(ctx, c, t);
    else this._drawCable(ctx, c, t);
    this._drawLog(ctx, c);
    this._drawHint(ctx, c, t);
  }

  /** Beats 1-3: the plot, the cable, the ruler, the stadium, the gauge panel. */
  _drawCable(ctx, c, t) {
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

    drawNerve(ctx, c, n, { t: n.t });
    drawProbe(ctx, c, LAY.cable.x0 - 12, LAY.cable.top + LAY.cable.wall, LAY.cable.bot,
      { t, live: n.holdT > 0 ? Math.min(1, n.holdT) : 0 });
    drawRuler(ctx, c, n);

    drawCard(ctx, c, LAY.stad.x, LAY.stad.y, LAY.stad.w, LAY.stad.h);
    if (this.stage === S_HARDER) drawRateStrip(ctx, c, this._period());
    else {
      drawStadium(ctx, c, n, { t: n.t });
      pill(ctx, c, 'the same thing, as a stadium', LAY.stad.x + LAY.stad.w / 2, LAY.stad.y + LAY.stad.h - 16,
        { bg: c.labelMuted, size: 14 });
    }

    pill(ctx, c, 'the poke', LAY.cable.x0 - 6, LAY.tag.y, { bg: c.s6, size: 14, align: 'left' });
    pill(ctx, c, `${CABLE_MM} mm shown`, 253, LAY.tag.y, { bg: c.accent, size: 14 });
    pill(ctx, c, 'to the spine', LAY.cable.x1 + 6, LAY.tag.y, { bg: c.s5, size: 14, align: 'right' });

    drawProbePanel(ctx, c, n);
  }

  /** The learner's record: one row per poke, ticked or crossed. */
  _drawLog(ctx, c) {
    const L = LAY.log;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('your pokes', L.x + 16, L.y + 20);
    this._log.forEach((row, i) => {
      const y = L.y + 46 + i * 26;
      const a = pill(ctx, c, `${row.mv} mV`, L.x + 16, y, { bg: c.labelMuted, size: 14, align: 'left' });
      const b = pill(ctx, c, row.text, a.x0 + a.w + 8, y, { bg: row.good ? c.good : c.bad, size: 14, align: 'left' });
      ctx.save();
      ctx.strokeStyle = row.good ? c.good : c.bad;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const tx = b.x0 + b.w + 8;
      if (row.good) {
        ctx.moveTo(tx, y);
        ctx.lineTo(tx + 5, y + 5);
        ctx.lineTo(tx + 15, y - 6);
      } else {
        ctx.moveTo(tx, y - 5);
        ctx.lineTo(tx + 15, y + 5);
        ctx.moveTo(tx + 15, y - 5);
        ctx.lineTo(tx, y + 5);
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_LENS || this.stage === S_SLOW) return;
    let txt = null, col = c.accent, pulse = false;
    if (this._nerve.busy) {
      pill(ctx, c, this.stage === S_GENTLY ? 'watch the voltage at the probe' : 'watch the gates', 253, LAY.hint.y,
        { bg: c.labelMuted, size: 15 });
      return;
    }
    if (!this._poked) {
      txt = this.stage === S_GENTLY ? 'poke gently' : this.stage === S_STEP ? 'poke harder, step by step' : 'poke much harder';
      pulse = true;
    } else if (this.stage === S_STEP) {
      if (!this._nerve.fired) { txt = 'still short of the threshold'; col = c.warning; }
      else { txt = `it started at ${mv(this._nerve.pokePeak)}`; col = c.good; }
    } else if (this.stage === S_HARDER) {
      txt = `same size, ${this._rate} a second`;
      col = c.good;
    } else {
      txt = this._nerve.fired ? 'a wave ran the whole cable' : 'nothing travelled';
      col = this._nerve.fired ? c.good : c.warning;
    }
    pill(ctx, c, txt, 253, LAY.hint.y, { bg: col, size: 15, scale: pulse ? 1 + 0.05 * Math.sin(t * 5) : 1 });
  }

  // -- beat 4: one spot, magnified, in slow motion --------------------------------

  /**
   * Which rung of the "order" ladder this spot has reached. Read off the model
   * rather than assumed: the potassium conductance is driven by the same
   * threshold as the sodium one, so the potassium gates are already opening
   * while the sodium gates are still open, and the sodium gates latch shut a
   * millisecond later. That is the order the slides now list. The rung only
   * ever climbs, so a step that is already past cannot be seen to go back.
   */
  _slowStep() {
    const n = this._nerve;
    const v = n.v[SPOT], oNa = n.na[SPOT], oK = n.k[SPOT];
    // "the sodium gates have opened HERE", not anywhere on the cable: the wave
    // has not reached this spot yet when the ladder is first looked at
    if (oNa > 0.05) this._spotOpen = true;
    let r = -1;
    if (this._spotOpen) {
      // each rung needs the ones above it, so a slow or coarse frame cannot
      // skip a step: at 20 mV the model reaches them at 0.89, 0.98, 1.09, 2.23
      // and 4.25 ms, in that order
      if (v > 0 && this._rung >= 0) r = 1;
      if (oK > 0.5 && this._rung >= 1) r = 2;
      if (oNa <= 0.05 && this._rung >= 2) r = 3;
      if (v < -66 && this._rung >= 3) r = 4;
      if (r < 0) r = 0;
    }
    if (r > this._rung) this._rung = r;
    return this._rung;
  }

  _drawSlow(ctx, c, t) {
    const n = this._nerve;
    const card = { x: 46, y: 44, w: 414, h: 300 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    pill(ctx, c, 'one spot, 1000x slower', card.x + card.w / 2, card.y + 24, { bg: c.accent, size: 15 });

    const gx = 253, gy = 152, len = 300;
    ctx.fillStyle = mix(c.bgDeep, c.glass, 0.05);
    rr(ctx, card.x + 20, gy - 76, card.w - 40, 76, 8); ctx.fill();
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.14);
    rr(ctx, card.x + 20, gy + 26, card.w - 40, 104, 8); ctx.fill();
    pill(ctx, c, 'outside', card.x + 54, gy - 54, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'inside', card.x + 54, gy + 64, { bg: c.labelMuted, size: 14 });
    drawBigGate(ctx, c, { x: gx, y: gy, len, open: n.na[SPOT], col: c[NA_COL], up: true });

    const oNa = n.na[SPOT], oK = n.k[SPOT];
    for (let j = 0; j < 3; j++) {
      const u = (n.t * 0.9 + j / 3) % 1;
      if (oNa > 0.15) drawIon(ctx, c, gx + (j - 1) * 15, gy - 6 - (1 - u) * 44, 9, 'na');
      if (oK > 0.15) drawIon(ctx, c, gx + (j - 1) * 15, gy + 40 + u * 44, 9, 'k');
    }

    // the two gate bars: they move, but they never carry changing text
    [{ u: oNa, col: c[NA_COL], name: 'sodium gates' }, { u: oK, col: c[K_COL], name: 'potassium gates' }]
      .forEach((b, i) => {
        const y = 264 + i * 32;
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 700, 14);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.name, gx - 8, y);
        ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
        rr(ctx, gx + 4, y - 7, 150, 14, 7); ctx.fill();
        ctx.fillStyle = b.col;
        rr(ctx, gx + 4, y - 7, Math.max(2, 150 * b.u), 14, 7); ctx.fill();
      });

    // where this spot sits on the cable, and how far the wave has got
    const sx0 = 66, sx1 = 440, sy = 372;
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
    rpath(ctx, sx0, sy, sx1 - sx0, 10, 5); ctx.fill();
    ctx.fillStyle = c.warning;
    rpath(ctx, spotX(SPOT) - 4, sy - 6, 8, 22, 4); ctx.fill();
    if (n.reached >= 0 && !n.done) {
      ctx.fillStyle = c.s2;
      ctx.beginPath();
      ctx.arc(spotX(Math.min(N_SPOT - 1, n.reached)), sy - 10, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    pill(ctx, c, 'the spot under the Lens', 66, 406, { bg: c.warning, size: 14, align: 'left' });
    pill(ctx, c, `spot 6 of ${N_SPOT}`, 440, 406, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, 'every spot does this in turn', 253, 452, { bg: c.s5, size: 15 });

    // the ladder of the five steps, in the order the model does them
    const L = LAY.panel;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    const cur = this._slowStep();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('the order', L.x + 16, L.y + 22);
    SLOW_STEPS.forEach((s, i) => {
      const y = L.y + 60 + i * 46;
      const done = cur > i;
      const now = cur === i;
      // the not-yet-reached step is grey, so it needs the label ink: the pill
      // default (bgDeep) is 1.3:1 on that grey and cannot be read at all
      pill(ctx, c, s, L.x + L.w / 2, y, {
        bg: now ? c.warning : done ? c.good : mix(c.bgSurface, c.stroke, 0.45),
        ink: now || done ? undefined : c.label,
        size: 14,
      });
    });
  }
}
