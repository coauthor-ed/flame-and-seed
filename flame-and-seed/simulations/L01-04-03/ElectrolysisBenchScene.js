/**
 * ElectrolysisBenchScene - blk-l01-04-03-s02 (observe). Ajji's bowl of water
 * with a pinch of baking soda and two sharpened pencil leads. Put the tubes
 * over the leads, collect the gases, measure both, run the two tests, then do
 * it three times and call the ratio right each time.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens    - bubbles 10x too big; the gases are coloured though neither has a
 *               colour; the tubes fill in seconds, not minutes.
 *   1 Collect - the learner lowers the tubes; the current runs. Nothing happens
 *               until they act.
 *   2 Water   - the gas pushes the water down as it arrives. A learner who
 *               skipped the lowering gets it lowered here.
 *   3 Measure - both tubes are full and waiting to be read: 20 mL and 10 mL.
 *               The learner calls the ratio.
 *   4 Test    - the fuller tube to a flame (the pop test), the other to a
 *               glowing splint. Both tests are the learner's to run.
 *   5 Three   - three runs in the record card; confetti when all three are right.
 *
 * Canvas: tubes swinging onto the leads, bubbles streaming, gas columns rising,
 * a tube carried to a flame, a splint bursting back into flame. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawClockIcon, drawFlame, mix, lighten, outBack } from '../shared/StoryKit.js';
import {
  RIG, TUBES, ElectrolysisBench, drawRigRoom, drawBowl, drawLead, drawLeadSigns,
  drawWire, drawBattery, drawTube, drawTubeLying, drawBubbles, drawCandle, drawSplint, drawPop,
  panel, runRows, gasCol, rpath, tubeFlight, drawMark,
} from './ElectrolysisKit.js';

const S_LENS = 0, S_COLLECT = 1, S_WATER = 2, S_MEASURE = 3, S_TEST = 4, S_THREE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_COLLECT, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_MEASURE, dwellMs: null }],
  [{ idx: S_TEST, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
];
// The panel's heading, one per stage from S_COLLECT up.
const PANEL_TITLES = ['the two tubes', 'the water drops', 'measure both tubes', 'test the gases', 'three runs'];

const P = RIG.PANEL;
const POP_S = 2.9, SPLINT_S = 2.7;
const CANDLE = { x: 100, y: 458 };
const POP_TUBE = { x: 100, y: 386 };
const RATIOS = [
  { value: '2:1', label: '2 : 1' },
  { value: '1:2', label: '1 : 2' },
  { value: '1:1', label: '1 : 1' },
];

export class ElectrolysisBenchScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two pencil leads stand in a bowl of water with a pinch of baking soda, wired to a battery. Lower the tubes ' +
    'over the leads and a current splits the water: bubbles stream off both leads, twice as many off the negative ' +
    'one, and the tube over it fills to 20 millilitres while the other reaches 10. The fuller tube squeaks and ' +
    'pops at a flame; the smaller one relights a glowing splint. Call the ratio 2 to 1, three runs in a row, to win.';

  static CONTROLS = [
    { type: 'button', id: 'tubes', label: 'Lower the tubes' },
    { type: 'select', id: 'ratio', label: 'Ratio:', options: RATIOS },
    { type: 'button', id: 'pop', label: 'Pop test' },
    { type: 'button', id: 'splint', label: 'Splint test' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new ElectrolysisBench();
    this._freshRuns();
  }

  _freshRuns() {
    this._runs = [{ name: 'run 1', pick: null }, { name: 'run 2', pick: null }, { name: 'run 3', pick: null }];
    this._cur = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'tubes fill in seconds',
        sub: 'really: many minutes',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, dy, r] of [[-6, 4, 6], [6, -4, 8], [-3, -9, 4]]) {
            g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
            g.fillStyle = mix(c.bgSurface, c.glass, 0.65); g.fill();
          }
        },
        text: 'bubbles: 10\u00d7 too big',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 7, y, 8, 0, Math.PI * 2);
          g.fillStyle = lighten(c.labelMuted, 0.7); g.fill();
          g.beginPath(); g.arc(x + 8, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s6; g.fill();
        },
        text: 'gases given colours',
        sub: 'neither has one in life',
      },
    ];
  }

  enter(stage) {
    // Arriving at the collecting beat with the tubes already on the leads: this is
    // the learner being one beat on from their own lowering, so the run carries on
    // where it is. Rewinding it here would undo something they just watched.
    if (stage === S_WATER && this._bench.phase !== 'idle') return;
    this._bench.reset();
    this._fullAt = -1;
    this._pop = -1;
    this._splint = -1;
    this._popDone = false;
    this._splintDone = false;
    this._verdictAt = -1;
    this._allAt = -1;
    this._freshRuns();
    // A beat reached directly lands already collected: the tubes are in place and full.
    if (stage >= S_MEASURE) {
      this._bench.phase = 'full';
      this._bench.u = 1;
      this._bench.fly = 1;
      this._fullAt = -10;                 // already collected when the beat is reached directly
    } else if (stage === S_WATER) {
      // Skipped the lowering: the beat is about the gas arriving, so it arrives.
      this._bench.start();
    }
  }

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'tubes') return s !== S_COLLECT;
    if (id === 'ratio') return s !== S_MEASURE && s !== S_THREE;
    if (id === 'pop' || id === 'splint') return s !== S_TEST;
    return s !== S_THREE;                       // 'again'
  }

  isControlDisabled(id) {
    if (this.busy()) return true;
    if (id === 'tubes') return this._bench.placed;
    if (id === 'ratio') return !this._bench.full;
    // Once a run has finished it is over, called or not: the tubes can always be
    // refilled. Tying this to the ratio would strand a learner who watched the
    // whole collection and then decided to move on.
    if (id === 'again') return !this._bench.full;
    return false;
  }

  getControlValue(id) { return id === 'ratio' ? this._runs[this._cur].pick : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'tubes') this._bench.start();
    else if (id === 'ratio') this._call(value);
    else if (id === 'pop') this._pop = 0;
    else if (id === 'splint') this._splint = 0;
    else if (id === 'again') {
      this._cur = Math.min(2, this._cur + 1);
      this._bench.start();
    }
    this.requestUiUpdate?.();
  }

  /** The learner calls the ratio for the run on the bench; they may change it. */
  _call(v) {
    if (!this._bench.full) return;
    this._runs[this._cur].pick = v;
    this._verdictAt = v === '2:1' ? this.clock : -1;
    if (v === '2:1' && this._cur === 2 && this._allAt < 0) {
      this._allAt = this.clock;
      this.celebrate(P.x + P.w / 2, 300, 30);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.busy()) return;
    if (this.stage === S_COLLECT && !this._bench.placed) {
      if (p.x > 20 && p.x < 280 && p.y > 230 && p.y < 400) this.onControlChange('tubes');
      return;
    }
    if (this.stage === S_TEST && this._pop < 0 && !this._popDone &&
        (Math.hypot(p.x - CANDLE.x, p.y - CANDLE.y) < 46 || (p.x > 196 && p.x < 284 && p.y > 250 && p.y < 380))) {
      this._pop = 0;
      return;
    }
    if (this.stage === S_TEST && this._splint < 0 && !this._splintDone &&
        Math.hypot(p.x - TUBES[1].x, p.y - RIG.TUBE.mouth) < 48) {
      this._splint = 0;
    }
  }

  update(d) {
    // _fullAt counts from the start of the fill, not from the mount, so a learner
    // who sat on the lowering beat for half a minute sees the same pop as one who
    // walked straight to this beat.
    if (this._bench.step(d) === 'full') { this._fullAt = this._bench.tu - RIG.LOWER_S; this.requestUiUpdate?.(); }
    if (this._pop >= 0) {
      this._pop += d;
      if (this._pop > POP_S) { this._pop = -1; this._popDone = true; this.requestUiUpdate?.(); }
    }
    if (this._splint >= 0) {
      this._splint += d;
      if (this._splint > SPLINT_S) { this._splint = -1; this._splintDone = true; this.requestUiUpdate?.(); }
    }
  }

  busy() {
    if (this._bench.busy || this._pop >= 0 || this._splint >= 0) return true;
    return this._verdictAt >= 0 && this.clock - this._verdictAt < 0.8;
  }

  draw(ctx, c, t) {
    const b = this._bench, st = this.stage;
    drawRigRoom(ctx, c, !b.placed);   // the spare shelves go once the tubes are on
    drawBowl(ctx, c, { on: b.lit });
    drawWire(ctx, c, false);
    drawWire(ctx, c, true);
    drawBattery(ctx, c, b.lit, t);
    drawLead(ctx, c, RIG.LEAD.xL);
    drawLead(ctx, c, RIG.LEAD.xR);
    if (b.placed) drawLeadSigns(ctx, c);

    // The tubes: on the cradle, in the air, or on the leads.
    this._drawTubes(ctx, c, t);
    if (st === S_TEST) drawCandle(ctx, c, CANDLE.x, CANDLE.y, t);
    if (this._pop >= 0) this._drawFlash(ctx, c);
    if (this._splint >= 0) this._drawSplintTest(ctx, c, t);
    else if (this._splintDone) drawSplint(ctx, c, TUBES[1].x, 404, TUBES[1].x, 356, 0.15, t);

    if (st === S_LENS) return;
    if (b.placed) {
      pill(ctx, c, 'big tube', TUBES[0].x, 452, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'small tube', TUBES[1].x, 452, { bg: c.labelMuted, size: 14 });
    }
    this._drawPanel(ctx, c, t);
    this._drawHints(ctx, c, t);
  }

  /** A tube drawn about its own centre, so it can be flown, turned and lifted. */
  _drawHeldTube(ctx, c, x, y, rot, sc, gas, el) {
    const cy = RIG.TUBE.len / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    drawTube(ctx, c, 0, gas, el, { top: -cy, mouth: cy });
    ctx.restore();
  }

  _drawTubes(ctx, c, t) {
    const b = this._bench;
    if (b.phase === 'lowering') {
      for (let i = 0; i < 2; i++) {
        const f = tubeFlight(b.fly, i);
        this._drawHeldTube(ctx, c, f.x, f.y, f.rot, f.s, 0, TUBES[i].el);
      }
      return;
    }
    if (!b.placed) {
      const q = RIG.CRADLE;
      drawTubeLying(ctx, c, q.x + q.len / 2 + 4, q.y, 'H');
      drawTubeLying(ctx, c, q.x + q.len / 2 + 4, q.y + q.dy, 'O');
      return;
    }
    drawTube(ctx, c, TUBES[1].x, b.smallGas, 'O');
    this._drawBigTube(ctx, c, t);
    if (b.lit && this._pop < 0) {
      drawBubbles(ctx, c, TUBES[0].x, RIG.TUBE.top + b.bigGas, RIG.LEAD.yBot, TUBES[0].rate, gasCol(c, 'H'), t);
      drawBubbles(ctx, c, TUBES[1].x, RIG.TUBE.top + b.smallGas, RIG.LEAD.yBot, TUBES[1].rate, gasCol(c, 'O'), t);
    }
  }

  /** The big tube, wherever the pop test has carried it. */
  _drawBigTube(ctx, c, t) {
    const b = this._bench;
    if (this._pop < 0) { drawTube(ctx, c, TUBES[0].x, b.bigGas, 'H'); return; }
    const k = this._pop;
    const go = Math.min(1, k / 0.5);
    const back = Math.max(0, Math.min(1, (k - 1.9) / 0.8));
    const e = go * (1 - back);
    const x = TUBES[0].x + (POP_TUBE.x - TUBES[0].x) * e;
    const y = RIG.TUBE.top + RIG.TUBE.len / 2 + (POP_TUBE.y - (RIG.TUBE.top + RIG.TUBE.len / 2)) * e;
    this._drawHeldTube(ctx, c, x, y, 0.24 * e, 1 - 0.06 * e, RIG.TUBE.len * 0.9, 'H');
  }

  _drawFlash(ctx, c) {
    const flash = (this._pop - 0.62) / 0.7;
    drawPop(ctx, c, POP_TUBE.x, POP_TUBE.y + RIG.TUBE.len / 2 * 0.94, flash);
    if (flash > 0.05 && flash < 0.95) pill(ctx, c, 'squeak: pop', POP_TUBE.x, POP_TUBE.y - 84, { bg: c.warning, size: 15 });
  }

  _drawSplintTest(ctx, c, t) {
    const k = this._splint;
    const up = Math.min(1, k / 0.45);
    const down = Math.max(0, Math.min(1, (k - 2.0) / 0.5));
    const e = up * (1 - down);
    const y0 = 404, y1 = 352;
    const y = y0 + (y1 - y0) * outBack(Math.min(1, e));
    const lit = k > 0.5 && k < 2.0 ? 1 : k > 0.3 ? 0.4 : 0;
    drawSplint(ctx, c, TUBES[1].x, y, TUBES[1].x, y - 52, lit, t);
    if (lit > 0.8) {
      drawFlame(ctx, c, TUBES[1].x, y - 52, 0.8, t);
      // Called out from the open water between the two leads: the bench line
      // below already carries the tube names, and a second chip there would
      // land on top of them.
      const box = pill(ctx, c, 'splint burns', 320, 418, { bg: c.good, size: 15 });
      leader(ctx, box.x0 + 6, 418, 388, y - 4, c.good, 0.85);
    }
  }

  // -- The panel on the right --------------------------------------------------------

  _drawPanel(ctx, c, t) {
    const st = this.stage;
    panel(ctx, c, P, PANEL_TITLES[st - 1], 1,
      st === S_TEST ? c.s6 : c.labelMuted);
    if (st === S_COLLECT) this._panelCollect(ctx, c, t);
    else if (st === S_WATER) this._panelWater(ctx, c, t);
    else if (st === S_MEASURE) this._panelMeasure(ctx, c);
    else if (st === S_TEST) this._panelTest(ctx, c, t);
    else this._panelThree(ctx, c, t);
  }

  _bar(ctx, c, x, y, w, k, col) {
    rpath(ctx, x, y + 3, w, 18, 9);
    ctx.fillStyle = c.raised;
    ctx.fill();
    const kk = Math.max(0, Math.min(1, k));
    if (kk > 0.02) {
      rpath(ctx, x, y + 3, Math.max(16, w * kk), 18, 9);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }

  _panelCollect(ctx, c, t) {
    const b = this._bench;
    pill(ctx, c, 'big tube', P.x + 14, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    this._bar(ctx, c, P.x + 122, 108, 70, b.u, gasCol(c, 'H'));
    pill(ctx, c, 'small tube', P.x + 14, 158, { bg: c.labelMuted, size: 14, align: 'left' });
    this._bar(ctx, c, P.x + 122, 150, 70, b.u * 0.5, gasCol(c, 'O'));
    if (b.phase === 'idle') {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'nothing yet', P.x + P.w / 2, 250, { bg: c.labelMuted, size: 15, ...q });
    } else if (b.phase === 'lowering' || b.phase === 'filling') {
      pill(ctx, c, 'current on', P.x + P.w / 2, 250, { bg: c.accent, size: 15 });
    } else {
      const q = popAt(this._fullAt, 0);
      pill(ctx, c, 'big tube full', P.x + P.w / 2, 250, { bg: c.good, size: 15, ...(q || { scale: 1, alpha: 1 }) });
    }
    pill(ctx, c, 'more off the - side', P.x + P.w / 2, 300, { bg: c.labelMuted, size: 14 });
    if (b.phase === 'idle') pill(ctx, c, 'tap the tubes', 250, 60, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    else if (!b.full) pill(ctx, c, 'wait for the big tube', 250, 60, { bg: c.labelMuted, size: 14 });
  }

  /**
   * The collecting beat: the gas arrives and pushes the water down. The two bars
   * are the gas columns rising, and the water is what they are pushing.
   */
  _panelWater(ctx, c, t) {
    const b = this._bench;
    pill(ctx, c, 'big tube', P.x + 14, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    this._bar(ctx, c, P.x + 122, 108, 70, b.u, gasCol(c, 'H'));
    pill(ctx, c, 'small tube', P.x + 14, 158, { bg: c.labelMuted, size: 14, align: 'left' });
    this._bar(ctx, c, P.x + 122, 150, 70, b.u * 0.5, gasCol(c, 'O'));
    pill(ctx, c, 'water, not air', P.x + P.w / 2, 250, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'the gas pushes it down', P.x + P.w / 2, 296, { bg: c.labelMuted, size: 14 });
    if (b.phase === 'full') {
      const q = popAt(this._fullAt, 0);
      pill(ctx, c, 'big tube full', P.x + P.w / 2, 344, { bg: c.good, size: 15, ...(q || { scale: 1, alpha: 1 }) });
    } else if (!this.busy()) {
      pill(ctx, c, 'watch the water drop', P.x + P.w / 2, 344,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _panelMeasure(ctx, c) {
    const big = Math.round(RIG.ML_FULL * this._bench.u);
    const small = Math.round((RIG.ML_FULL / 2) * this._bench.u);
    pill(ctx, c, 'big tube', P.x + 14, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${big} mL`, P.x + P.w - 14, 116, { bg: gasCol(c, 'H'), size: 16, align: 'right' });
    pill(ctx, c, 'small tube', P.x + 14, 158, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${small} mL`, P.x + P.w - 14, 158, { bg: gasCol(c, 'O'), size: 16, align: 'right' });
    const r = this._runs[this._cur];
    if (r.pick == null) {
      pill(ctx, c, 'what is the ratio?', P.x + P.w / 2, 230, { bg: c.warning, size: 15 });
      return;
    }
    if (r.pick === '2:1') {
      const q = popAt(this.clock - this._verdictAt, 0);
      if (q) pill(ctx, c, '2 : 1', P.x + P.w / 2, 300, { bg: c.good, size: 26, display: true, ...q });
      if (q) pill(ctx, c, 'twice the gas', P.x + P.w / 2, 348, { bg: c.labelMuted, size: 14, ...q });
    } else {
      const box = pill(ctx, c, r.pick.replace(':', ' : '), P.x + P.w / 2, 300, { bg: c.bad, size: 18 });
      drawMark(ctx, c, false, box.x0 + box.w + 18, 300, 0.9);
      pill(ctx, c, 'read it again', P.x + P.w / 2, 348, { bg: c.labelMuted, size: 14 });
    }
  }

  _panelTest(ctx, c, t) {
    pill(ctx, c, 'big tube', P.x + 14, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._popDone) {
      const box = pill(ctx, c, 'squeak: pop', P.x + P.w / 2, 168, { bg: c.good, size: 15 });
      drawMark(ctx, c, true, box.x0 + box.w + 16, 168, 0.9);
    } else pill(ctx, c, 'not tested', P.x + P.w / 2, 168, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'small tube', P.x + 14, 218, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._splintDone) {
      const box = pill(ctx, c, 'splint burns', P.x + P.w / 2, 270, { bg: c.good, size: 15 });
      drawMark(ctx, c, true, box.x0 + box.w + 16, 270, 0.9);
    } else pill(ctx, c, 'not tested', P.x + P.w / 2, 270, { bg: c.labelMuted, size: 14 });
    if (this._popDone && this._splintDone) {
      pill(ctx, c, 'two gases', P.x + P.w / 2, 340, { bg: c.accent, size: 16 });
    } else {
      pill(ctx, c, this._popDone ? 'now the small tube' : 'take it to a flame',
        P.x + P.w / 2, 340, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _panelThree(ctx, c, t) {
    runRows(ctx, c, P.x + 14, 130, this._runs);
    if (this._allAt >= 0) {
      const q = popAt(this.clock - this._allAt, 0.2);
      if (q) pill(ctx, c, '2 : 1 every time', P.x + P.w / 2, 300, { bg: c.good, size: 16, ...q });
    } else if (!this.busy()) {
      const need = this._runs[this._cur].pick == null;
      pill(ctx, c, need ? 'call the ratio' : 'now run it again', P.x + P.w / 2, 300,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- Chips over the bench ------------------------------------------------------------

  _drawHints(ctx, c, t) {
    const st = this.stage;
    if (st === S_WATER && this._bench.phase !== 'full') {
      pill(ctx, c, 'the water level drops', 250, 60, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_MEASURE && this._runs[this._cur].pick == null) {
      pill(ctx, c, 'call the ratio', 250, 60, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_TEST && !this._popDone) {
      pill(ctx, c, 'to the flame', CANDLE.x, 300, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_TEST && this._popDone && !this._splintDone) {
      const box = pill(ctx, c, 'a glowing splint', 320, 360, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
      leader(ctx, box.x0 + 6, 360, 388, 380, c.accent, 0.75);
    }
  }
}
