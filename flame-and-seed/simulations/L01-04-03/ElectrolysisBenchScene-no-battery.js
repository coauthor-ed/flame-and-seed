/**
 * ElectrolysisBenchScene-no-battery - blk-l01-04-03-s05 (what-if). Kabir takes
 * the battery out of the circuit and leaves the leads in the water. The sim
 * runs a whole year in ten seconds, and the tubes stay empty.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the leads stand in the water, the battery is out and the wires
 *             hang loose; "predict: do the tubes fill?". Controls hidden.
 *   1 run   - the battery dial. Turning it runs the year: with the battery out
 *             not one bubble appears and the counter stays on 0 mL; with it in,
 *             the tubes fill 2 : 1. Turning it again waits another year.
 *   2 nails - the year is up and the result stands; a spark joins hydrogen and
 *             oxygen back into water (downhill), beside the two takeaway chips.
 *
 * Canvas: a year clock racing, gas columns that never grow, and the reverse
 * reaction making a drop of water. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawFlame, mix, darken, lighten, ellipse } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  RIG, TUBES, YearWaiter, drawRigRoom, drawBowl, drawLead, drawLeadSigns, drawWire, drawLooseWire,
  drawBattery, drawTube, drawBubbles, panel, rpath, gasCol, drawBall, drawDrop,
} from './ElectrolysisKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const P = RIG.PANEL;
const KABIR_X = 104;   // Kabir, leaning on the bench, watching the leads

export class ElectrolysisBenchSceneNoBattery extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The battery is out of the circuit and the wires hang loose, but the two leads still stand in the bowl. ' +
    'Predict, then turn the dial. With the battery out, a whole year of sim-time goes by in ten seconds and not ' +
    'one bubble appears: the tubes stay empty and the gas collected stays at zero millilitres. With the battery in, ' +
    'the same year fills the tubes two to one. Water does not come apart by itself; splitting it is uphill and ' +
    'the battery is what pushes. The reverse, hydrogen burning in oxygen to make water, is downhill and needs ' +
    'only a spark.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Battery in circuit: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Battery in circuit: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'wait', label: 'Wait another year' },
  ];

  constructor(container, config) {
    super(container, config);
    this._waiter = new YearWaiter();
    this._replayAt = -1;
    this._gas = 0;
    this._shownDay = -1;
    this._shownMl = -1;
    this._doneAt = -1;
    this._latched = false;
    this._celebrated = false;
  }

  get _on() { return this.mode === 'on'; }
  /** Seconds into the nails beat's replay, for the reverse reaction. */
  _seq() { return this._replayAt < 0 ? this.age : this.clock - this._replayAt; }

  enter(stage) {
    this._waiter.reset();
    this._gas = 0;
    this._shownDay = -1;
    this._shownMl = -1;
    this._shownText = 'a year, unstarted';
    this._shownGas = '0 mL';
    this._doneAt = -1;
    this._replayAt = -1;
    this._latched = false;
    this._celebrated = false;
    this._dialled = stage !== S_SETUP;
    this.mode = stage === S_SETUP ? 'off' : 'off';
    if (stage === S_NAILS) {
      this._waiter.start();
      this._waiter.u = 1;
      this._doneAt = -10;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._waiter.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._gas = 0;
      this._shownMl = -1;
      this._shownDay = -1;
      this._doneAt = -1;
      this._latched = false;
      this._waiter.start();
    } else if (id === 'wait') {
      this._gas = 0;
      this._shownMl = -1;
      this._shownDay = -1;
      this._doneAt = -1;
      this._latched = false;
      this._waiter.start();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._waiter.busy && this._on) this._gas = Math.min(1, this._waiter.u * 1.6);
    if (this._waiter.step(d) === 'year') this._doneAt = this.clock;
    if (this.stage === S_NAILS && this._seq() > 1.5 && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(P.x + P.w / 2, 200, 30);
    }
  }

  busy() { return this._waiter.busy || (this._doneAt >= 0 && this.clock - this._doneAt < 0.9); }

  draw(ctx, c, t) {
    const st = this.stage;
    drawRigRoom(ctx, c, false);
    drawBowl(ctx, c, { on: this._on && this._waiter.u > 0 });
    if (this._on) { drawWire(ctx, c, false); drawWire(ctx, c, true); }
    else { drawLooseWire(ctx, c, false, t); drawLooseWire(ctx, c, true, t); }
    drawBattery(ctx, c, this._on, t);
    drawLead(ctx, c, RIG.LEAD.xL);
    drawLead(ctx, c, RIG.LEAD.xR);
    drawLeadSigns(ctx, c);
    drawTube(ctx, c, TUBES[0].x, this._gas * RIG.TUBE.len, 'H');
    drawTube(ctx, c, TUBES[1].x, this._gas * RIG.TUBE.len * 0.5, 'O');
    if (this._gas > 0.01) {
      drawBubbles(ctx, c, TUBES[0].x, RIG.TUBE.top + this._gas * RIG.TUBE.len, RIG.LEAD.yBot, TUBES[0].rate, gasCol(c, 'H'), t);
      drawBubbles(ctx, c, TUBES[1].x, RIG.TUBE.top + this._gas * RIG.TUBE.len * 0.5, RIG.LEAD.yBot, TUBES[1].rate, gasCol(c, 'O'), t);
    }
    pill(ctx, c, 'big tube', TUBES[0].x, 452, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'small tube', TUBES[1].x, 452, { bg: c.labelMuted, size: 14 });
    if (st === S_SETUP) this._drawKabir(ctx, c, t);
    if (st !== S_SETUP) { panel(ctx, c, P, ['a year goes by', 'what this nails'][st - 1], 1, c.labelMuted); this._drawPanel(ctx, c, t); }
    this._drawHints(ctx, c, t);
  }

  _drawKabir(ctx, c, t) {
    drawKabir(ctx, c, KABIR_X, 470, 1.2, 'proud', t);
    const q = popAt(this.age, 0.35);
    if (!q) return;
    rpath(ctx, KABIR_X - 84, 268, 168, 58, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = mix(c.stroke, c.bgSurface, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(KABIR_X - 6, 324); ctx.lineTo(KABIR_X + 6, 348); ctx.lineTo(KABIR_X + 28, 322);
    ctx.closePath();
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    ctx.fillStyle = c.label;
    ctx.font = `800 15px ${c.fontBody}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('the battery is', KABIR_X, 288);
    ctx.fillText('doing the work', KABIR_X, 310);
    ctx.restore();
  }

  // -- The panel ------------------------------------------------------------------------

  _dayText() {
    if (!this._waiter.on) return 'a year, unstarted';
    if (this._waiter.done) return '1 year';
    return `day ${this._waiter.days}`;
  }

  /** Both tube readings, big first, so the 2 : 1 is in the number and not only
   *  in the glass. The chip used to report the big tube alone under the label
   *  "collected", which read as the total and sat under "it splits: 2 : 1". */
  _gasText() {
    const big = Math.round(this._gas * RIG.ML_FULL);
    if (!big) return '0 mL';
    return `${big} + ${Math.round(big * 0.5)} mL`;
  }

  /**
   * The day counter and the gas reading, throttled to about one refresh a second
   * while the year runs. The last throttled refresh can land up to 0.9 s short of
   * the end, so the frame the year finishes on is latched: without it the chip holds
   * "day 334" in the colour of a finished run, directly above a line that says a
   * whole year went by, and _dayText()'s "1 year" is never reached.
   */
  _latchReadouts() {
    if (this._latched) return;
    if (this._waiter.busy) {
      if (this.clock - this._shownDay > 0.9 || this._shownDay < 0) {
        this._shownDay = this.clock;
        this._shownText = this._dayText();
      }
      if (this.clock - this._shownMl > 0.9 || this._shownMl < 0) {
        this._shownMl = this.clock;
        this._shownGas = this._gasText();
      }
      return;
    }
    if (this._doneAt < 0) return;          // the dial has not been turned yet
    this._latched = true;
    this._shownDay = this.clock;
    this._shownText = this._dayText();
    this._shownGas = this._gasText();
  }

  _bigClock(ctx, c, x, y, r, t) {
    const spin = this._waiter.on ? 3 + this._waiter.u * 26 : 0;
    ctx.beginPath();
    ctx.arc(x, y + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.raised, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = mix(c.raised, c.s2, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
      ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
      ctx.lineWidth = 2;
      ctx.strokeStyle = mix(c.raised, c.labelMuted, 0.6);
      ctx.stroke();
    }
    ctx.strokeStyle = c.s2;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(t * spin) * (r - 14), y + Math.sin(t * spin) * (r - 14));
    ctx.stroke();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(t * spin * 0.16) * (r - 24), y + Math.sin(t * spin * 0.16) * (r - 24));
    ctx.stroke();
  }

  _drawPanel(ctx, c, t) {
    if (this.stage === S_RUN) this._panelRun(ctx, c, t);
    else this._panelNails(ctx, c, t);
  }

  _panelRun(ctx, c, t) {
    const cx = P.x + P.w / 2;
    this._bigClock(ctx, c, cx, 150, 38, t);
    this._latchReadouts();
    pill(ctx, c, this._shownText, cx, 214, { bg: this._waiter.done ? c.good : c.s2, size: 16 });
    // The label sits on its own line: the reading is two numbers wide now, and
    // left/right on one row put the two pills' edges through each other.
    pill(ctx, c, 'collected', cx, 252, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, this._shownGas, cx, 288, { bg: c.labelMuted, size: 15 });
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', cx, 330, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._waiter.busy) {
      pill(ctx, c, this._on ? 'a current runs' : 'nothing happens', cx, 330, { bg: c.raised, size: 14 });
    } else {
      const q = popAt(this.clock - this._doneAt, 0);
      if (q) pill(ctx, c, this._on ? 'it splits: 2 : 1' : 'nothing. not a bubble', cx, 330,
        { bg: this._on ? c.good : c.bad, size: 15, ...q });
      if (q) pill(ctx, c, this._on ? 'the battery pushed' : 'a whole year', cx, 372,
        { bg: c.labelMuted, size: 14, ...q });
    }
  }

  _panelNails(ctx, c, t) {
    const cx = P.x + P.w / 2;
    const k = Math.min(1.35, this._seq() / 1.6);
    // The reverse: hydrogen and oxygen meet a spark, and water comes back.
    if (k < 0.42) {
      const e = Math.min(1, k / 0.42);
      drawBall(ctx, c, 'H', cx - 26 - 40 * (1 - e), 170, 13, { t });
      drawBall(ctx, c, 'O', cx + 26 + 40 * (1 - e), 170, 15, { t });
    } else if (k < 0.6) {
      drawFlame(ctx, c, cx, 178, 1.1, t);
    } else {
      const e = Math.min(1, (k - 0.6) / 0.4);
      drawDrop(ctx, c, cx, 164, 9 + 9 * e);
    }
    if (k > 0.3) pill(ctx, c, 'hydrogen + oxygen', cx, 230, { bg: c.labelMuted, size: 14 });
    if (k > 0.75) pill(ctx, c, 'downhill: a spark', cx, 264, { bg: c.s2, size: 15 });
    const q = popAt(this._seq(), 0.9);
    if (q) pill(ctx, c, 'no battery, no split', cx, 340, { bg: c.bad, size: 16, ...q });
    const q2 = popAt(this._seq(), 1.3);
    if (q2) pill(ctx, c, 'the battery pushes', cx, 384, { bg: c.good, size: 16, ...q2 });
  }

  _drawHints(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.8);
      if (q) pill(ctx, c, 'predict: do the tubes fill?', 300, 60, { bg: c.warning, size: 15, ...q });
    }
    if (this.stage === S_RUN && this._dialled && !this._waiter.busy) {
      pill(ctx, c, 'wait again', 250, 60, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
