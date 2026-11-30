/**
 * GlycolysisPipelineScene-labelled - blk-l05-06-03-s03 (explain). The same ten
 * wheels, replayed one paragraph at a time: the room it runs in, the two coins
 * spent at the start, the split at step four, the buckets and coins earned on the
 * way out, the net for one glucose, and then the live dial that shows the pipeline
 * only keeps flowing while something takes the pyruvate away.
 *
 * Beats (splitSteps counts 7):
 *   0 Open    - the ten wheels in the cytosol: sugar splitting, in every cell.
 *   1 Invest  - steps one to three: two coins spent, the sugar tagged at both ends.
 *   2 Split   - step four: the six-carbon sugar breaks into two three-carbon pieces.
 *   3 Earn    - steps six to ten on each piece: two buckets filled, four coins.
 *   4 Net     - one whole glucose: two spent, four earned, two buckets, two out.
 *   5 Sum     - the sentence of the slide as chips: ten steps, spend two, earn
 *               four, fill two, no oxygen, invest before you earn.
 *   6 Flow    - the dial: with the pyruvate taken away the wheels keep turning;
 *               leave it where it falls and the pieces pile up and stop.
 *
 * Canvas: the same moving pipeline, plus a pile that grows at the outlet. Labels
 * are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill } from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';
import {
  Pipeline, STEPS, ROOM, RACK, RECORD, RAIL_Y, LANE_Y, POCKET_D, wheelX,
  drawRoom, drawTrack, drawSugar, drawPiece, drawOutlet, drawRecord, drawPanel,
  drawBucket, drawReading, chipRows, popScale, flightU, drawFlight, tagK,
  wheelStates, wheelSpin,
} from './GlycolysisKit.js';

const S_OPEN = 0, S_INVEST = 1, S_SPLIT = 2, S_EARN = 3, S_NET = 4, S_SUM = 5, S_FLOW = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_INVEST, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_EARN, dwellMs: null }],
  [{ idx: S_NET, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
  [{ idx: S_FLOW, dwellMs: null }],
];

const TILL = { x: 16, y: 316, w: 180, h: 84 };
const SPOT = { x: 16, y: 316, w: 388, h: 184 };
const OUTLET = { x: 30, y: 384, w: 200, h: 100 };
const TILL_IN = { x: TILL.x + 30, y: TILL.y + 56 };
const RACK_IN = { x: RACK.x + 30, y: RACK.y + 56 };
const FOOT_Y = 478;                     // the replay chip, inside the spot panel
const CYCLE = 2.2;                      // seconds one glucose takes across the track
const CYCLES = 4;                       // how many the flow beat runs before it rests
const PILE_AT = 4;                      // pyruvates that fill the outlet tray

export class GlycolysisPipelineSceneLabelled extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The ten-step glycolysis pipeline replayed one paragraph at a time. It runs in the cytosol, the open water ' +
    'outside the organelles, and almost every cell runs it. Steps one to three spend two ATP coins to tag the glucose at ' +
    'both ends. Step four breaks the six-carbon sugar into two three-carbon pieces. On each piece step six fills a ' +
    'bucket with NADH and steps seven and ten hand a tag to ADP, so two coins per piece and four in all, leaving ' +
    'two pyruvate. For one glucose that is two coins spent, four earned, two buckets filled and no oxygen ' +
    'touched. The last beat has a dial: with the pyruvate taken away the wheels keep turning, and left where it ' +
    'falls the pieces pile up at the outlet and the pipeline backs up and stops.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
    { type: 'button', id: 'off', label: 'Take pyruvate away: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Take pyruvate away: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._dialled = false;
    this._pipe = new Pipeline();
    this._flow = { t: 0, out: 0, stopped: false };
    this._netAge = -1;
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._netAge = -1;
    this._dialled = false;
    this._flow = { t: 0, out: 0, stopped: false };
    const k = this._pipe;
    if (stage === S_SUM) k.reset({ supply: 1 }).finish();
    else k.reset(this._recipe(stage));
    if ([S_INVEST, S_SPLIT, S_EARN, S_NET].includes(stage)) k.go();
    this.requestUiUpdate?.();
  }

  /** The run this beat shows, so the replay button can show it again. */
  _recipe(stage) {
    if (stage === S_INVEST) return { supply: 1, stopAt: 3 };
    if (stage === S_SPLIT) return { supply: 1, from: 4, state: { carb: 6, tags: 2 } };
    if (stage === S_EARN) return { supply: 1, from: 5, state: { split: true, tags: 1 } };
    if (stage === S_NET) return { supply: 1, stepS: 0.42 };
    return { supply: 1 };
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'off' || id === 'on') return this.stage !== S_FLOW;
    return ![S_INVEST, S_SPLIT, S_EARN, S_NET].includes(this.stage);
  }
  isControlDisabled() { return this._pipe.busy; }
  getControlValue(id) { return id === 'on' || id === 'off' ? this.mode : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._pipe.reset(this._recipe(this.stage));
      this._pipe.go();
    } else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._flow = { t: 0, out: 0, stopped: false };
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the track replays the beat ---------------------------------------

  pointerUp(p) {
    if (this.stage === S_FLOW || this.stage === S_OPEN || this.stage === S_SUM) return;
    if (p.x < ROOM.x || p.x > ROOM.x + ROOM.w || p.y < ROOM.y || p.y > ROOM.y + ROOM.h) return;
    this._pipe.reset(this._recipe(this.stage));
    this._pipe.go();
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this._netAge >= 0) this._netAge += d;
    if (this.stage === S_FLOW) { this._stepFlow(d); return; }
    const was = this._pipe.phase;
    this._pipe.step(d);
    if (was !== 'done' && this._pipe.phase === 'done' && this.stage === S_NET) {
      this._netAge = 0;
      this.celebrate(wheelX(6), RAIL_Y - 40, 28);
      this.requestUiUpdate?.();
    }
  }

  _stepFlow(d) {
    const f = this._flow;
    if (f.stopped) return;
    f.t += d;
    while (f.t >= CYCLE) {
      f.t -= CYCLE;
      f.out += 1;
      if (f.out >= CYCLES || (this.mode === 'off' && f.out >= PILE_AT)) {
        f.stopped = true;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  busy() {
    if (this.stage === S_FLOW) return !this._flow.stopped;
    return this._pipe.busy;
  }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawRoom(ctx, c, ROOM, { t });
    pill(ctx, c, 'cytosol: the open water', ROOM.x + 18, 78, { bg: c.s1, size: 14, align: 'left' });
    drawShelf(ctx, c, 12, 668, 308);
    if (this.stage === S_FLOW) { this._flowBeat(ctx, c, t); return; }
    this._watched(ctx, c, t);
    if (this.stage === S_NET) this._net(ctx, c);
    else this._spot(ctx, c, t);
    this._foot(ctx, c, t);
  }

  // Beats 0 to 5: the pipeline, watched.
  _watched(ctx, c, t) {
    const k = this._pipe;
    this._stepChip(ctx, c, t);
    drawTrack(ctx, c, { states: wheelStates(k), spin: wheelSpin(k, t) });
    this._hero(ctx, c, k, t);
    this._flights(ctx, c, k);
  }

  _stepChip(ctx, c, t) {
    const k = this._pipe;
    if (k.phase === 'idle') { pill(ctx, c, 'ten wheels, one glucose', 400, 78, { bg: c.s5, size: 15 }); return; }
    if (k.phase === 'done' && k.mol.done) { pill(ctx, c, 'ten steps done', 400, 78, { bg: c.good, size: 15 }); return; }
    const n = Math.max(1, Math.min(10, k.stepN));
    pill(ctx, c, `step ${n} of 10 \u00b7 ${STEPS[n - 1]}`, 400, 78,
      { bg: k.phase === 'run' ? c.accent : c.s5, size: 15, scale: k.phase === 'run' ? 1 + 0.03 * Math.sin(t * 6) : 1 });
  }

  _hero(ctx, c, k, t) {
    if (k.phase === 'idle') {
      drawSugar(ctx, c, wheelX(0) + POCKET_D, RAIL_Y, 15, { tags: 0, pop: [1, 1] });
      return;
    }
    const n = Math.max(1, Math.min(10, k.stepN));
    const u = k.phase === 'run' ? k.u : 1;
    const x = wheelX(n - 1) + POCKET_D - (1 - u) * 34;
    const pop = k.mol.split ? [1, tagK(k.t, k.at.fill)] : [tagK(k.t, k.at.spend0), tagK(k.t, k.at.spend1)];
    if (k.mol.split) {
      drawPiece(ctx, c, x, RAIL_Y - 17, 12, { col: c.s1, tags: k.mol.tags, pop, up: k.mol.done });
      drawPiece(ctx, c, x, RAIL_Y + 17, 12, { col: c.s4, tags: k.mol.tags, pop, up: k.mol.done });
    } else {
      drawSugar(ctx, c, x, RAIL_Y, 15, { tags: k.mol.tags ?? 0, pop });
    }
    if (k.phase === 'done' && k.mol.done && k.at.out != null && t - k.at.out < 1) {
      pill(ctx, c, 'pyruvate out', x, RAIL_Y - 64, { bg: c.s4, size: 14, ...(popScale(t - k.at.out) ?? {}) });
    }
  }

  _flights(ctx, c, k) {
    const kx = wheelX(Math.max(1, Math.min(10, k.stepN)) - 1) + POCKET_D;
    for (const at of [k.at.spend0, k.at.spend1]) {
      const u = flightU(k.t, at);
      if (u >= 0 && u < 1) {
        drawFlight(ctx, (x, y) => drawCoin(ctx, c, x, y, 8, true), TILL_IN.x, TILL_IN.y, kx, RAIL_Y, u);
      }
    }
    const fill = flightU(k.t, k.at.fill);
    if (fill >= 0 && fill < 1) {
      drawFlight(ctx, (x, y) => drawBucket(ctx, c, x, y, 16, false), RACK_IN.x, RACK_IN.y, kx, RAIL_Y, fill);
    }
    for (const at of [k.at.earn1, k.at.earn2]) {
      const u = flightU(k.t, at);
      if (u >= 0 && u < 1) {
        for (let i = 0; i < 2; i++) {
          const off = (i - 0.5) * 16;
          drawFlight(ctx, (x, y) => drawCoin(ctx, c, x, y, 8, false),
            kx - 22 + off, RAIL_Y + 26, TILL_IN.x + 40 + off, TILL_IN.y, u);
        }
      }
    }
  }

  // Beats 0 to 3 and 5: what the paragraph says, as chips.
  _spot(ctx, c) {
    const k = this._pipe;
    if (this.stage === S_OPEN) {
      drawPanel(ctx, c, SPOT, 'glycolysis', c.s5);
      chipRows(ctx, c, SPOT, [
        { text: 'sugar splitting', bg: c.s2 },
        { text: 'in the cytosol', bg: c.s1 },
        { text: 'ten enzymes', bg: c.s5 },
        { text: 'every cell runs it', bg: c.accent },
        { text: 'bacteria too', bg: c.mold },
        { text: 'the oldest part', bg: c.warning },
      ]);
      return;
    }
    if (this.stage === S_INVEST) {
      drawPanel(ctx, c, SPOT, 'steps one to three', c.warning);
      chipRows(ctx, c, SPOT, [
        { text: 'invest first', bg: c.warning },
        { text: '2 coins spent', bg: c.warning },
        { text: 'tagged at both ends', bg: c.s2 },
        { text: (k.mol.tags ?? 0) >= 2 ? 'both tags on' : 'one tag so far', bg: c.s2 },
      ]);
      return;
    }
    if (this.stage === S_SPLIT) {
      drawPanel(ctx, c, SPOT, 'step four', c.s4);
      chipRows(ctx, c, SPOT, [
        { text: '6 carbons \u2192 2 \u00d7 3', bg: c.s4 },
        { text: k.mol.split ? 'two pieces' : 'still one piece', bg: k.mol.split ? c.good : c.s4 },
        { text: 'one tag each', bg: c.s2 },
      ]);
      return;
    }
    if (this.stage === S_EARN) {
      drawPanel(ctx, c, SPOT, 'steps six to ten', c.good);
      chipRows(ctx, c, SPOT, [
        { text: 'on each piece', bg: c.s5 },
        { text: '2 buckets full', bg: c.s1 },
        { text: '2 coins each', bg: c.good },
        { text: '4 coins in all', bg: c.good },
      ]);
      return;
    }
    if (this.stage === S_SUM) {
      drawPanel(ctx, c, SPOT, 'one glucose, start to finish', c.accent);
      chipRows(ctx, c, SPOT, [
        { text: '10 steps', bg: c.s5 },
        { text: 'spend 2', bg: c.warning },
        { text: 'earn 4', bg: c.good },
        { text: 'fill 2 buckets', bg: c.s1 },
        { text: '2 pyruvate out', bg: c.s4 },
        { text: 'no oxygen', bg: c.mold },
        { text: 'invest before you earn', bg: c.accent },
      ], { top: 52 });
    }
  }

  _net(ctx, c) {
    const k = this._pipe;
    const s = k.shown;
    drawPanel(ctx, c, SPOT, 'one glucose, end to end', c.good);
    drawRecord(ctx, c, RECORD, { shown: s, title: 'the record' });
    const items = [{ text: 'no oxygen needed', bg: c.mold }];
    if (s.spent >= 2) items.push({ text: '2 coins spent', bg: c.warning });
    if (s.full >= 2) items.push({ text: '2 buckets full', bg: c.s1 });
    if (s.earned >= 4) items.push({ text: '4 coins earned', bg: c.good });
    if (s.pyr >= 2) items.push({ text: '2 pyruvate out', bg: c.s4 });
    if (this._netAge >= 0) items.push({ text: 'carbons scored higher', bg: c.s4 });
    chipRows(ctx, c, SPOT, items, { top: 50 });
  }

  /** Beat 6's right panel: the two worlds the dial chooses between. */
  _dialPanel(ctx, c) {
    const on = this.mode === 'on';
    const f = this._flow;
    drawPanel(ctx, c, RECORD, 'the dial', c.accent);
    const rows = [
      ['taken away', 'flow', on ? c.good : c.labelMuted],
      ['left behind', 'back up', on ? c.labelMuted : c.bad],
    ];
    rows.forEach(([label, value, col], i) => {
      const y = RECORD.y + 56 + i * 32;
      pill(ctx, c, label, RECORD.x + 14, y, { bg: c.s5, size: 14, align: 'left' });
      pill(ctx, c, value, RECORD.x + RECORD.w - 14, y, { bg: col, size: 15, align: 'right' });
    });
    const say = f.stopped ? (on ? 'flowed, then rested' : 'stopped') : 'flowing';
    drawReading(ctx, c, RECORD.x + 16, RECORD.y + 104, RECORD.w - 32, 38, say,
      f.stopped && !on ? c.bad : c.good, { size: 20 });
    const q = popScale(f.out * 0.3, 0.2);
    if (f.stopped && !on && q) {
      pill(ctx, c, 'nothing takes it away', RECORD.x + RECORD.w / 2, RECORD.y + 162,
        { bg: c.warning, size: 14, ...q });
    }
  }

  _foot(ctx, c, t) {
    const k = this._pipe;
    if (this.stage === S_NET) {
      pill(ctx, c, k.busy ? 'running' : 'one glucose, done', 210, FOOT_Y,
        { bg: k.busy ? c.accent : c.good, size: 15 });
      return;
    }
    if (this.stage === S_SUM) {
      pill(ctx, c, 'the oldest part of the staircase', 210, FOOT_Y, { bg: c.warning, size: 15 });
      return;
    }
    if (k.busy) { pill(ctx, c, 'running', 210, FOOT_Y, { bg: c.accent, size: 15 }); return; }
    pill(ctx, c, 'play it again', 210, FOOT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // Beat 6: the flow, and the dial that keeps it going.
  _flowBeat(ctx, c, t) {
    const f = this._flow;
    const states = new Array(10).fill('done');
    // Only the OFF side backs up. On the ON side the run simply comes to rest
    // after its cycles, and a wheel marked stopped would say the opposite of
    // what the panel reads.
    if (f.stopped && this.mode === 'off') states[4] = 'stop';
    const say = !this._dialled ? 'turn the dial'
      : f.stopped ? (this.mode === 'on' ? 'it flowed, then rested' : 'it backs up') : 'the pipeline keeps flowing';
    pill(ctx, c, say, 400, 78, {
      bg: f.stopped && this.mode === 'off' ? c.bad : c.accent,
      size: 15, scale: this._dialled ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    drawTrack(ctx, c, { states, spin: new Array(10).fill(0) });
    for (let i = 0; i < 3; i++) {
      const u = ((f.t / CYCLE + i / 3) % 1) * 9;
      const x = wheelX(Math.min(9, Math.floor(u))) + POCKET_D;
      if (u < 4) drawSugar(ctx, c, x, RAIL_Y, 12, { tags: u > 3 ? 2 : u > 1 ? 1 : 0, pop: [1, 1] });
      else {
        drawPiece(ctx, c, x, RAIL_Y - 14, 10, { col: c.s1, tags: u > 7 ? 1 : 2, pop: [1, 1] });
        drawPiece(ctx, c, x, RAIL_Y + 14, 10, { col: c.s4, tags: u > 7 ? 1 : 2, pop: [1, 1] });
      }
    }
    if (f.stopped && this.mode === 'off') {
      for (let i = 0; i < Math.min(3, f.out); i++) {
        drawPiece(ctx, c, wheelX(4) - 34 - i * 22, LANE_Y, 11,
          { col: i % 2 ? c.s4 : c.s1, tags: 1, pop: [1, 1] });
      }
      pill(ctx, c, 'backs up and stops', 400, LANE_Y - 24, { bg: c.bad, size: 15 });
    }
    drawPanel(ctx, c, SPOT, 'the outlet', c.accent);
    drawOutlet(ctx, c, OUTLET, { pile: this.mode === 'off' ? f.out : 0, t });
    pill(ctx, c, this.mode === 'on' ? 'off it goes' : 'piling up', OUTLET.x + OUTLET.w / 2, 366,
      { bg: this.mode === 'on' ? c.good : c.warning, size: 14 });
    pill(ctx, c, this.mode === 'on' ? 'keeps turning' : 'a piece waits', 320, 404,
      { bg: this.mode === 'on' ? c.good : c.warning, size: 15 });
    pill(ctx, c, this.mode === 'on' ? 'no pile grows' : 'the pile grows', 320, 440,
      { bg: this.mode === 'on' ? c.accent : c.bad, size: 15 });
    pill(ctx, c, 'pyruvate out', 320, 476, { bg: c.s4, size: 14 });
    this._dialPanel(ctx, c);
  }
}
