/**
 * FireTheNeuronScene-graded - blk-l07-02-02-s06 (what-if). Kabir's nerve has no
 * threshold: its gates open in proportion to the voltage and never latch, so a
 * poke is only a bump that spreads and dies. Ajji puts the threshold and the
 * all-or-none flip back, and the wave runs the length of the cable.
 *
 * Beats (the slide's three STEP paragraphs, splitSteps() counts 3):
 *   0 setup  - Kabir's cable, the spine a metre away, and the question. No
 *              control is live yet: the learner has to commit first.
 *   1 run    - the OFF/ON dial. OFF is a full wave that runs the whole 4 mm and
 *              on to the spine. ON is a ripple that spreads a few tenths of a
 *              millimetre and is gone; a bigger poke makes a bigger ripple that
 *              also dies. The dial says which world is running.
 *   2 nails  - the result held open, with the two takeaways as chips and a
 *              cross on Kabir's rule. The dial stays live.
 *
 * Canvas: the ripple spreading and dying, or the wave running, is the whole
 * point, so this is canvas. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, mix, font, alpha } from '../shared/StoryKit.js';
import {
  Nerve, LAY, REST, THRESH, CABLE_MM, SPINE_MM, STIM_MAX, STIM_STEP,
  drawNerve, drawProbe, drawPlot, drawRuler, axisLabels, drawProbePanel, rpath,
} from './FireTheNeuronKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const NAILS = [
  { t: 'every spot refires it, at full strength', bg: 'good' },
  { t: 'a nerve is relays, not a wire', bg: 'accent' },
];
const CARD = { x: LAY.stad.x, y: 348, w: LAY.stad.w, h: 112 };

export class FireTheNeuronSceneGraded extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's thresholdless nerve against Ajji's real one, on the same 4 millimetre cable. With Kabir's rule off, a "
    + 'poke that reaches minus 55 millivolts sets off a full 110 millivolt wave that runs the whole cable and would '
    + 'carry on the metre to the spine. With Kabir\'s rule on, the gates only open in proportion to the voltage, so a '
    + '10 millivolt poke makes a 9 millivolt bump that is gone after 0.6 millimetres, and even a 40 millivolt poke '
    + 'makes a 38 millivolt bump that is gone after 1 millimetre. Nothing reaches the spine either way, and the '
    + 'threshold and the all-or-none flip are what let a message cross a metre at all.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Threshold and all-or-none: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's graded wire: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'slider', id: 'strength', label: 'Poke (mV over rest):', min: 5, max: STIM_MAX, step: STIM_STEP, value: 20 },
    { type: 'button', id: 'poke', label: 'Poke' },
  ];

  constructor(container, config) {
    super(container, config);
    this._nerve = new Nerve(true);
    this._graded = new Nerve(false);
    this._strength = 20;
    this._dialled = false;
    this._poked = false;
    this._won = false;
    this.mode = 'off';
  }

  // -- beats -------------------------------------------------------------------

  enter(stage) {
    this._nerve = new Nerve(true);
    this._graded = new Nerve(false);
    this._dialled = false;
    this._poked = false;
    this._won = false;
    if (stage === S_NAILS) {
      // the nails are about Kabir's rule being wrong, so the world card opens
      // in his world; the dial stays live and can be turned back
      this.mode = 'on';
      this._dialled = true;
      this._poke();
    }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    return id === 'strength' && this.mode === 'off';
  }

  isControlDisabled() { return this.busy(); }

  getControlValue(id) { return id === 'strength' ? this._strength : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._poked = false;
      this._graded = new Nerve(false);
      this._nerve = new Nerve(true);
    } else if (id === 'strength') {
      this._strength = value;
    } else if (id === 'poke') {
      this._poke();
    }
    this.requestUiUpdate?.();
  }

  _poke() {
    if (this.mode === 'on') this._graded.poke(this._strength);
    else this._nerve.poke(this._strength);
    this._poked = true;
  }

  get nerve() { return this.mode === 'on' ? this._graded : this._nerve; }

  update(d) {
    this._nerve.step(d);
    this._graded.step(d);
    if (!this._won && this.stage !== S_SETUP && this.mode === 'off'
        && this._nerve.arrived && this._nerve.done) {
      this._won = true;
      this.celebrate(LAY.cable.x1 - 30, LAY.cable.top + 20, 30);
    }
  }

  busy() { return this._nerve.busy || this._graded.busy; }

  // -- the frame -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const n = this.nerve;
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
    drawProbePanel(ctx, c, n, { verdict: this.stage !== S_SETUP });
    pill(ctx, c, 'the poke', LAY.cable.x0 - 6, LAY.tag.y, { bg: c.s6, size: 14, align: 'left' });
    pill(ctx, c, `${CABLE_MM} mm shown`, 253, LAY.tag.y, { bg: c.accent, size: 14 });
    pill(ctx, c, 'to the spine', LAY.cable.x1 + 6, LAY.tag.y, { bg: c.s5, size: 14, align: 'right' });

    this._drawWorldCard(ctx, c, t);
    this._drawResult(ctx, c);
    this._drawHint(ctx, c, t);
  }

  /**
   * The bottom-left card. Four fixed slots, and every slot keeps the same words
   * for the whole beat, so no label has to re-word itself while the nerve runs.
   */
  _drawWorldCard(ctx, c, t) {
    const s = CARD;
    const n = this.nerve;
    const on = this.mode === 'on';
    const cx = s.x + s.w / 2;
    drawCard(ctx, c, s.x, s.y, s.w, s.h);
    const slot = (i) => s.y + 16 + i * 26;
    pill(ctx, c, on ? "Kabir's rule: no threshold" : 'the real nerve: threshold and all-or-none',
      cx, slot(0), { bg: on ? c.s4 : c.good, size: 15 });
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.3);
      pill(ctx, c, 'predict: does a message get there?', cx, slot(1), { bg: c.warning, size: 15, ...(p || {}) });
      pill(ctx, c, `${SPINE_MM / 1000} m of nerve to the spine`, cx, slot(2), { bg: c.s5, size: 14 });
      return;
    }
    if (this.stage === S_NAILS) {
      NAILS.forEach((r, i) => {
        const p = popAt(this.age, 1.2 + i * 0.4);
        if (p) pill(ctx, c, r.t, cx, slot(1 + i), { bg: c[r.bg], size: 15, ...p });
      });
      const p = popAt(this.age, 2.0);
      if (p) pill(ctx, c, 'a cross on Kabir\'s rule', cx, slot(3), { bg: c.bad, size: 15, ...p });
      return;
    }
    if (!n.done) {
      pill(ctx, c, on ? 'a bump, spreading and fading' : 'a wave, running the cable', cx, slot(1),
        { bg: c.accent, size: 15 });
      return;
    }
    const far = n.distanceMm();
    pill(ctx, c, on ? `gone after ${far.toFixed(1)} mm` : `ran the whole ${CABLE_MM} mm`, cx, slot(2),
      { bg: on ? c.bad : c.good, size: 15 });
    pill(ctx, c, on
      ? `a metre is ${Math.round(SPINE_MM / Math.max(0.1, far))}\u00d7 too far`
      : `and on: ${SPINE_MM / 1000} m to the spine`, cx, slot(3), { bg: on ? c.s4 : c.good, size: 14 });
  }

  /** The two sides of the comparison, side by side under the log. */
  _drawResult(ctx, c) {
    const L = LAY.log;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('one poke, two worlds', L.x + 16, L.y + 20);
    // The numbers only appear once that world has settled, so a readout never
    // re-writes itself while its cable is still running.
    const rows = [
      { t: 'no threshold', n: this._graded, v: `${Math.round(this._graded.pokePeak - REST)} mV, ${this._graded.distanceMm().toFixed(1)} mm` },
      { t: 'threshold', n: this._nerve, v: this._nerve.fired ? `${Math.round(this._nerve.size)} mV, ${CABLE_MM} mm` : 'nothing' },
    ];
    rows.forEach((r, i) => {
      const y = L.y + 44 + i * 50;
      pill(ctx, c, r.t, L.x + 16, y, { bg: i ? c.good : c.s4, size: 14, align: 'left' });
      if (!r.n.done) return;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.fillText(r.v, L.x + 16, y + 20);
    });
    // the spine, and what each world can reach
    const y = L.y + 128;
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.x + 16, y); ctx.lineTo(L.x + L.w - 16, y);
    ctx.stroke();
    pill(ctx, c, 'the spine, 1 m away', L.x + L.w / 2, y + 18, { bg: c.s5, size: 14 });
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_SETUP) return;
    const on = this.mode === 'on';
    let txt, col = c.accent, pulse = false;
    if (this.stage === S_NAILS) { txt = 'turn the dial back and compare'; col = c.s5; }
    else if (!this._dialled) { txt = 'turn the dial, then poke'; pulse = true; }
    else if (!this._poked) { txt = 'poke it'; pulse = true; }
    else if (this.busy()) txt = on ? 'watch the bump fade' : 'watch the wave run';
    else txt = on ? 'a bigger ripple, and it still dies' : 'a full wave, at every spot';
    if (!this.busy() && this._poked && this.stage === S_RUN) col = on ? c.s4 : c.good;
    pill(ctx, c, txt, 253, CARD.y + CARD.h + 22, { bg: col, size: 15, scale: pulse ? 1 + 0.05 * Math.sin(t * 5) : 1 });
  }
}
